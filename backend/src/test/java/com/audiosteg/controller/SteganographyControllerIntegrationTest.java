package com.audiosteg.controller;

import com.audiosteg.dsp.WavAudioHelper;
import com.audiosteg.dto.*;
import com.audiosteg.entity.JobStatus;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
public class SteganographyControllerIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Test
    void testEndToEndEmbeddingDecodingAttacksAndExplainabilityFlow() throws Exception {
        String baseUrl = "http://localhost:" + port + "/api/v1";

        // 1. Create synthetic WAV audio (3 seconds, 44.1kHz)
        byte[] wavBytes = WavAudioHelper.createSyntheticWav(44100, 3.0, 440.0);
        ByteArrayResource audioResource = new ByteArrayResource(wavBytes) {
            @Override
            public String getFilename() {
                return "test_cover.wav";
            }
        };

        // 2. Prepare POST /api/v1/embed multipart request
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("coverAudio", audioResource);
        body.add("secretType", "TEXT");
        body.add("secretText", "Top Secret Defense Grade Intelligence 2026");
        body.add("password", "AgentKey#2026");
        body.add("method", "BOTH");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

        ResponseEntity<EmbedJobInitResponse> embedResponse = restTemplate.postForEntity(
                baseUrl + "/embed", requestEntity, EmbedJobInitResponse.class);

        assertEquals(HttpStatus.OK, embedResponse.getStatusCode());
        assertNotNull(embedResponse.getBody());
        String jobId = embedResponse.getBody().jobId();
        assertNotNull(jobId);

        // 3. Poll status until COMPLETED (up to 15 seconds)
        JobStatus finalStatus = JobStatus.QUEUED;
        for (int i = 0; i < 30; i++) {
            Thread.sleep(500);
            ResponseEntity<JobStatusResponse> statusRes = restTemplate.getForEntity(
                    baseUrl + "/embed/" + jobId + "/status", JobStatusResponse.class);
            if (statusRes.getStatusCode() == HttpStatus.OK && statusRes.getBody() != null) {
                finalStatus = statusRes.getBody().status();
                if (finalStatus == JobStatus.COMPLETED || finalStatus == JobStatus.FAILED) {
                    break;
                }
            }
        }
        assertEquals(JobStatus.COMPLETED, finalStatus, "Job should complete successfully");

        // 4. Query GET /api/v1/embed/{jobId}/result
        ResponseEntity<EmbeddingJobResultResponse> resultRes = restTemplate.getForEntity(
                baseUrl + "/embed/" + jobId + "/result", EmbeddingJobResultResponse.class);
        assertEquals(HttpStatus.OK, resultRes.getStatusCode());
        EmbeddingJobResultResponse resultData = resultRes.getBody();
        assertNotNull(resultData);
        assertEquals(2, resultData.results().size(), "Should have results for both RL_ADAPTIVE and FIXED_LSB");
        assertFalse(resultData.frameActions().isEmpty(), "Frame actions timeline should be populated");

        // Verify PSNR and BER on non-attacked stego
        EmbeddingJobResultResponse.MethodResultDto rlMetric = resultData.results().stream()
                .filter(r -> "RL_ADAPTIVE".equals(r.method().name())).findFirst().orElseThrow();
        assertEquals(0.0, rlMetric.ber());
        assertTrue(rlMetric.psnr() > 40.0, "PSNR should be high quality (> 40 dB)");

        // 5. Download stego audio
        ResponseEntity<byte[]> downloadRes = restTemplate.getForEntity(
                baseUrl + "/embed/" + jobId + "/download/RL_ADAPTIVE", byte[].class);
        assertEquals(HttpStatus.OK, downloadRes.getStatusCode());
        assertNotNull(downloadRes.getBody());
        byte[] downloadedWav = downloadRes.getBody();
        assertTrue(downloadedWav.length > 1000);

        // 6. Test POST /api/v1/decode with downloaded stego audio
        ByteArrayResource stegoResource = new ByteArrayResource(downloadedWav) {
            @Override
            public String getFilename() {
                return "stego.wav";
            }
        };

        MultiValueMap<String, Object> decodeBody = new LinkedMultiValueMap<>();
        decodeBody.add("stegoAudio", stegoResource);
        decodeBody.add("password", "AgentKey#2026");
        decodeBody.add("method", "RL_ADAPTIVE");

        HttpEntity<MultiValueMap<String, Object>> decodeRequest = new HttpEntity<>(decodeBody, headers);
        ResponseEntity<DecodeResponse> decodeRes = restTemplate.postForEntity(
                baseUrl + "/decode", decodeRequest, DecodeResponse.class);

        assertEquals(HttpStatus.OK, decodeRes.getStatusCode());
        assertNotNull(decodeRes.getBody());
        assertTrue(decodeRes.getBody().success());
        assertEquals("Top Secret Defense Grade Intelligence 2026", decodeRes.getBody().textPayload());

        // 7. Test POST /api/v1/embed/{jobId}/attacks
        ResponseEntity<AttackComparisonResponse> attacksRes = restTemplate.postForEntity(
                baseUrl + "/embed/" + jobId + "/attacks", null, AttackComparisonResponse.class);
        assertEquals(HttpStatus.OK, attacksRes.getStatusCode());
        assertNotNull(attacksRes.getBody());
        assertEquals(5, attacksRes.getBody().attacks().size(), "Should run all 5 attacks");

        // 8. Test GET /api/v1/embed/{jobId}/explainability
        ResponseEntity<ExplainabilityResponse> explainRes = restTemplate.getForEntity(
                baseUrl + "/embed/" + jobId + "/explainability", ExplainabilityResponse.class);
        assertEquals(HttpStatus.OK, explainRes.getStatusCode());
        assertNotNull(explainRes.getBody());
        assertNotNull(explainRes.getBody().naturalLanguageSummary());
        assertNotNull(explainRes.getBody().featureImportances());
        assertNotNull(explainRes.getBody().policyDistribution());

        // 9. Test GET /api/v1/embed/{jobId}/attacks (persisted attacks) & re-run deduplication
        ResponseEntity<AttackComparisonResponse> persistedAttacksRes = restTemplate.getForEntity(
                baseUrl + "/embed/" + jobId + "/attacks", AttackComparisonResponse.class);
        assertEquals(HttpStatus.OK, persistedAttacksRes.getStatusCode());
        assertNotNull(persistedAttacksRes.getBody());
        assertEquals(5, persistedAttacksRes.getBody().attacks().size());

        // 10. Test GET /api/v1/embed/{jobId}/download/COVER & GET /api/v1/embed/jobs
        ResponseEntity<byte[]> coverDownloadRes = restTemplate.getForEntity(
                baseUrl + "/embed/" + jobId + "/download/COVER", byte[].class);
        assertEquals(HttpStatus.OK, coverDownloadRes.getStatusCode());
        assertNotNull(coverDownloadRes.getBody());
        assertTrue(coverDownloadRes.getBody().length > 1000);

        ResponseEntity<JobSummaryDto[]> jobsRes = restTemplate.getForEntity(
                baseUrl + "/embed/jobs", JobSummaryDto[].class);
        assertEquals(HttpStatus.OK, jobsRes.getStatusCode());
        assertNotNull(jobsRes.getBody());
        assertTrue(java.util.Arrays.stream(jobsRes.getBody()).anyMatch(j -> jobId.equals(j.jobId()) && j.hasCoverAudio() && j.hasAttacks()));

        // 11. Test DELETE /api/v1/embed/{jobId}
        restTemplate.delete(baseUrl + "/embed/" + jobId);
        ResponseEntity<JobSummaryDto[]> jobsAfterDelete = restTemplate.getForEntity(
                baseUrl + "/embed/jobs", JobSummaryDto[].class);
        assertEquals(HttpStatus.OK, jobsAfterDelete.getStatusCode());
        assertNotNull(jobsAfterDelete.getBody());
        assertTrue(java.util.Arrays.stream(jobsAfterDelete.getBody()).noneMatch(j -> jobId.equals(j.jobId())));
    }
}

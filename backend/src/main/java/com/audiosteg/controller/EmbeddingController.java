package com.audiosteg.controller;

import com.audiosteg.dto.*;
import com.audiosteg.entity.EmbeddingMethod;
import com.audiosteg.entity.SecretType;
import com.audiosteg.service.AttackSimulationService;
import com.audiosteg.service.AudioSteganographyService;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/embed")
public class EmbeddingController {

    private final AudioSteganographyService steganographyService;
    private final AttackSimulationService attackService;

    public EmbeddingController(AudioSteganographyService steganographyService, AttackSimulationService attackService) {
        this.steganographyService = steganographyService;
        this.attackService = attackService;
    }

    @GetMapping("/jobs")
    public ResponseEntity<List<JobSummaryDto>> listRecentJobs() {
        return ResponseEntity.ok(steganographyService.getRecentJobs());
    }

    @DeleteMapping("/{jobId}")
    public ResponseEntity<Map<String, Object>> deleteJob(@PathVariable("jobId") String jobId) {
        steganographyService.deleteJob(jobId);
        return ResponseEntity.ok(Map.of("deleted", true, "jobId", jobId));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<EmbedJobInitResponse> createEmbeddingJob(
            @RequestParam("coverAudio") MultipartFile coverAudio,
            @RequestParam("secretType") SecretType secretType,
            @RequestParam(value = "secretText", required = false) String secretText,
            @RequestParam(value = "secretImage", required = false) MultipartFile secretImage,
            @RequestParam("password") String password,
            @RequestParam(value = "method", defaultValue = "BOTH") EmbeddingMethod method
    ) throws Exception {
        EmbedJobInitResponse response = steganographyService.createEmbeddingJob(
                coverAudio, secretType, secretText, secretImage, password, method
        );
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{jobId}/status")
    public ResponseEntity<JobStatusResponse> getJobStatus(@PathVariable("jobId") String jobId) {
        return ResponseEntity.ok(steganographyService.getJobStatus(jobId));
    }

    @GetMapping("/{jobId}/result")
    public ResponseEntity<EmbeddingJobResultResponse> getJobResult(@PathVariable("jobId") String jobId) {
        return ResponseEntity.ok(steganographyService.getJobResult(jobId));
    }

    @GetMapping("/{jobId}/download/{method}")
    public ResponseEntity<Resource> downloadStegoAudio(
            @PathVariable("jobId") String jobId,
            @PathVariable("method") String method
    ) {
        File file = steganographyService.getStegoAudioFile(jobId, method);
        Resource resource = new FileSystemResource(file);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + file.getName() + "\"")
                .contentType(MediaType.parseMediaType("audio/wav"))
                .body(resource);
    }

    @GetMapping("/{jobId}/attacks")
    public ResponseEntity<AttackComparisonResponse> getAttacks(@PathVariable("jobId") String jobId) {
        return ResponseEntity.ok(attackService.getAttacksForJob(jobId));
    }

    @PostMapping("/{jobId}/attacks")
    public ResponseEntity<AttackComparisonResponse> runAttacks(@PathVariable("jobId") String jobId) {
        return ResponseEntity.ok(attackService.runAttacksForJob(jobId));
    }

    @GetMapping("/{jobId}/explainability")
    public ResponseEntity<ExplainabilityResponse> getExplainability(@PathVariable("jobId") String jobId) {
        return ResponseEntity.ok(steganographyService.getExplainability(jobId));
    }
}

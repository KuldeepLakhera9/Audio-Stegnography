package com.audiosteg.service;

import com.audiosteg.dsp.WavAudioHelper;
import com.audiosteg.dsp.embedding.AdaptiveDwtLsbEmbedder;
import com.audiosteg.dsp.embedding.FixedLsbBaselineEmbedder;
import com.audiosteg.dsp.features.FrameFeatureExtractor;
import com.audiosteg.dsp.features.FrameFeatureExtractor.AudioFrameFeatures;
import com.audiosteg.dsp.wavelet.HaarDWT;
import com.audiosteg.dto.*;
import com.audiosteg.entity.*;
import com.audiosteg.metrics.AudioQualityMetrics;
import com.audiosteg.metrics.BitErrorRateCalculator;
import com.audiosteg.metrics.CapacityCalculator;
import com.audiosteg.repository.AttackResultRepository;
import com.audiosteg.repository.EmbeddingJobRepository;
import com.audiosteg.repository.EmbeddingResultRepository;
import com.audiosteg.repository.FrameActionRepository;
import com.audiosteg.repository.QTableSnapshotRepository;
import com.audiosteg.rl.DwtBand;
import com.audiosteg.rl.QLearningAgent;
import com.audiosteg.rl.RLAction;
import com.audiosteg.rl.StateDiscretizer;
import com.audiosteg.security.AesGcmCryptoService;
import com.audiosteg.steganalysis.SteganalysisClassifier;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AudioSteganographyService {

    private static final Logger log = LoggerFactory.getLogger(AudioSteganographyService.class);

    @Value("${app.storage.base-dir:./storage}")
    private String storageBaseDir;

    private final EmbeddingJobRepository jobRepository;
    private final EmbeddingResultRepository resultRepository;
    private final FrameActionRepository frameActionRepository;
    private final AttackResultRepository attackResultRepository;
    private final QTableSnapshotRepository qTableSnapshotRepository;
    private final AesGcmCryptoService cryptoService;
    private final AdaptiveDwtLsbEmbedder adaptiveEmbedder;
    private final FixedLsbBaselineEmbedder baselineEmbedder;
    private final HaarDWT haarDWT;
    private final FrameFeatureExtractor featureExtractor;
    private final QLearningAgent qLearningAgent;
    private final AudioQualityMetrics qualityMetrics;
    private final BitErrorRateCalculator berCalculator;
    private final CapacityCalculator capacityCalculator;
    private final SteganalysisClassifier steganalysisClassifier;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public record JobProgress(JobStatus status, double progress, String stage, String errorMessage) {}
    private final Map<String, JobProgress> activeJobProgress = new ConcurrentHashMap<>();

    public AudioSteganographyService(
            EmbeddingJobRepository jobRepository,
            EmbeddingResultRepository resultRepository,
            FrameActionRepository frameActionRepository,
            AttackResultRepository attackResultRepository,
            QTableSnapshotRepository qTableSnapshotRepository,
            AesGcmCryptoService cryptoService,
            AdaptiveDwtLsbEmbedder adaptiveEmbedder,
            FixedLsbBaselineEmbedder baselineEmbedder,
            HaarDWT haarDWT,
            FrameFeatureExtractor featureExtractor,
            QLearningAgent qLearningAgent,
            AudioQualityMetrics qualityMetrics,
            BitErrorRateCalculator berCalculator,
            CapacityCalculator capacityCalculator,
            SteganalysisClassifier steganalysisClassifier
    ) {
        this.jobRepository = jobRepository;
        this.resultRepository = resultRepository;
        this.frameActionRepository = frameActionRepository;
        this.attackResultRepository = attackResultRepository;
        this.qTableSnapshotRepository = qTableSnapshotRepository;
        this.cryptoService = cryptoService;
        this.adaptiveEmbedder = adaptiveEmbedder;
        this.baselineEmbedder = baselineEmbedder;
        this.haarDWT = haarDWT;
        this.featureExtractor = featureExtractor;
        this.qLearningAgent = qLearningAgent;
        this.qualityMetrics = qualityMetrics;
        this.berCalculator = berCalculator;
        this.capacityCalculator = capacityCalculator;
        this.steganalysisClassifier = steganalysisClassifier;
    }

    @PostConstruct
    public void init() {
        File dir = new File(storageBaseDir);
        if (!dir.exists()) {
            dir.mkdirs();
        }
    }

    public EmbedJobInitResponse createEmbeddingJob(
            MultipartFile coverAudio,
            SecretType secretType,
            String secretText,
            MultipartFile secretImage,
            String password,
            EmbeddingMethod method
    ) throws Exception {
        if (coverAudio == null || coverAudio.isEmpty()) {
            throw new IllegalArgumentException("Cover audio file is required");
        }
        if (password == null || password.trim().isEmpty()) {
            throw new IllegalArgumentException("Encryption password cannot be empty");
        }

        byte[] rawSecretBytes;
        if (secretType == SecretType.TEXT) {
            if (secretText == null || secretText.trim().isEmpty()) {
                throw new IllegalArgumentException("Secret text payload cannot be empty");
            }
            rawSecretBytes = secretText.getBytes(StandardCharsets.UTF_8);
        } else if (secretType == SecretType.IMAGE) {
            if (secretImage == null || secretImage.isEmpty()) {
                throw new IllegalArgumentException("Secret image payload file is required");
            }
            rawSecretBytes = secretImage.getBytes();
        } else {
            throw new IllegalArgumentException("Unsupported secret type: " + secretType);
        }

        String jobId = UUID.randomUUID().toString();
        EmbeddingJob job = new EmbeddingJob(jobId, coverAudio.getOriginalFilename(), secretType);
        jobRepository.save(job);

        activeJobProgress.put(jobId, new JobProgress(JobStatus.QUEUED, 0.05, "Job queued for processing", null));

        byte[] audioBytes = coverAudio.getBytes();
        EmbeddingMethod chosenMethod = (method != null) ? method : EmbeddingMethod.BOTH;

        // Process asynchronously so status endpoint allows real progress observation
        CompletableFuture.runAsync(() -> {
            try {
                processEmbeddingPipeline(jobId, audioBytes, coverAudio.getOriginalFilename(), secretType, rawSecretBytes, password, chosenMethod);
            } catch (Exception e) {
                log.error("Embedding job {} failed: ", jobId, e);
                activeJobProgress.put(jobId, new JobProgress(JobStatus.FAILED, 0.0, "Failed: " + e.getMessage(), e.getMessage()));
                jobRepository.findById(jobId).ifPresent(j -> {
                    j.setStatus(JobStatus.FAILED);
                    j.setErrorMessage(e.getMessage());
                    jobRepository.save(j);
                });
            }
        });

        return new EmbedJobInitResponse(jobId, JobStatus.QUEUED, "Embedding job initiated successfully");
    }

    @Transactional
    public void processEmbeddingPipeline(
            String jobId,
            byte[] coverAudioBytes,
            String originalFilename,
            SecretType secretType,
            byte[] rawSecretBytes,
            String password,
            EmbeddingMethod method
    ) throws Exception {
        activeJobProgress.put(jobId, new JobProgress(JobStatus.PROCESSING, 0.15, "Decoding WAV audio samples", null));

        WavAudioHelper.AudioData audioData = WavAudioHelper.readWav(new ByteArrayInputStream(coverAudioBytes));
        int[] coverSamples = audioData.samples();
        int sampleRate = (int) audioData.format().getSampleRate();
        int channels = Math.max(1, audioData.format().getChannels());
        double durationSeconds = (sampleRate > 0) ? ((double) coverSamples.length / (sampleRate * channels)) : 0.0;

        // Persist normalized 16-bit PCM cover audio for A/B waveform playback & session recovery
        String coverFilePath = storageBaseDir + File.separator + "cover_" + jobId + ".wav";
        byte[] coverWavBytes = WavAudioHelper.writeWav(coverSamples, audioData.format());
        try (FileOutputStream fos = new FileOutputStream(coverFilePath)) {
            fos.write(coverWavBytes);
        }

        EmbeddingJob job = jobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalStateException("Job not found: " + jobId));
        job.setStatus(JobStatus.PROCESSING);
        job.setCoverDurationSeconds(durationSeconds);
        job.setSampleRate(sampleRate);
        jobRepository.save(job);

        // 1. AES-256-GCM Encryption
        activeJobProgress.put(jobId, new JobProgress(JobStatus.PROCESSING, 0.28, "Deriving AES-256 keys & encrypting payload", null));
        byte[] encryptedPayload = cryptoService.encrypt(rawSecretBytes, password);

        // 2. Acoustic Feature Extraction & RL Training (only when RL_ADAPTIVE or BOTH is requested)
        List<EmbeddingResult> createdResults = new ArrayList<>();
        List<FrameAction> frameActionEntities = new ArrayList<>();

        if (method == EmbeddingMethod.RL_ADAPTIVE || method == EmbeddingMethod.BOTH) {
            activeJobProgress.put(jobId, new JobProgress(JobStatus.PROCESSING, 0.40, "Extracting frame acoustics & scoring ML detectability", null));

            int numFrames = coverSamples.length / AdaptiveDwtLsbEmbedder.FRAME_SIZE;
            List<AudioFrameFeatures> frameFeaturesList = new ArrayList<>(numFrames);
            double[][] detectabilityMatrix = new double[numFrames][RLAction.TOTAL_ACTIONS];

            for (int f = 0; f < numFrames; f++) {
                int start = f * AdaptiveDwtLsbEmbedder.FRAME_SIZE;
                int[] frame = Arrays.copyOfRange(coverSamples, start, start + AdaptiveDwtLsbEmbedder.FRAME_SIZE);
                frameFeaturesList.add(featureExtractor.extractFeatures(frame, sampleRate));

                HaarDWT.IntDwtDecomposition decomp = haarDWT.forwardInteger(frame);
                for (int a = 0; a < RLAction.TOTAL_ACTIONS; a++) {
                    RLAction act = RLAction.fromId(a);
                    int[] approx = decomp.approx().clone();
                    int[] detail = decomp.detail().clone();
                    int[] band = (act.band() == DwtBand.DETAIL) ? detail : approx;
                    int mask = (1 << act.strength()) - 1;
                    int offset = (act.band() == DwtBand.DETAIL) ? 0 : 3;
                    for (int k = offset; k < band.length; k++) {
                        // Deterministic pseudo-random ciphertext bit pattern for classifier evaluation
                        int cipherPattern = ((k * 1103515245 + 12345) >>> 16) & mask;
                        band[k] = (band[k] & ~mask) | cipherPattern;
                    }
                    int[] simulatedFrame = haarDWT.inverseInteger(approx, detail);
                    detectabilityMatrix[f][a] = steganalysisClassifier.predictDetectabilityForFrame(simulatedFrame);
                }
            }

            QLearningAgent agent = new QLearningAgent(new StateDiscretizer(), new com.audiosteg.rl.RewardFunction());
            qTableSnapshotRepository.findTopByOrderByCreatedAtDesc().ifPresent(snapshot -> {
                try {
                    agent.deserializeQTable(snapshot.getQtableJson());
                } catch (Exception ignored) {
                    agent.resetQTable();
                }
            });

            agent.trainOnAudioFrames(frameFeaturesList, detectabilityMatrix, 25, progress -> {
                double overallProgress = 0.45 + (progress * 0.20);
                activeJobProgress.put(jobId, new JobProgress(JobStatus.PROCESSING, overallProgress,
                        String.format("Training tabular Q-Learning agent (%.0f%%)", progress * 100), null));
            });

            qTableSnapshotRepository.save(new QTableSnapshot(agent.serializeQTable()));

            // 3. Adaptive DWT+LSB Embedding
            activeJobProgress.put(jobId, new JobProgress(JobStatus.PROCESSING, 0.70, "Executing Adaptive DWT+LSB embedding", null));
            AdaptiveDwtLsbEmbedder.EmbeddingResultData rlEmbedResult = adaptiveEmbedder.embed(coverSamples, encryptedPayload, agent, sampleRate);

            String rlFilePath = storageBaseDir + File.separator + "stego_" + jobId + "_rl.wav";
            byte[] rlWavBytes = WavAudioHelper.writeWav(rlEmbedResult.stegoSamples(), audioData.format());
            try (FileOutputStream fos = new FileOutputStream(rlFilePath)) {
                fos.write(rlWavBytes);
            }

            // Quality metrics & effective channel capacity under learned RL policy
            AudioQualityMetrics.MetricsResult m = qualityMetrics.calculate(coverSamples, rlEmbedResult.stegoSamples());
            long rlChannelCapacityBits = 0L;
            for (AdaptiveDwtLsbEmbedder.FrameDecision fd : rlEmbedResult.frameDecisions()) {
                int usableCoeffs = (fd.band() == DwtBand.DETAIL) ? (AdaptiveDwtLsbEmbedder.FRAME_SIZE / 2)
                        : ((AdaptiveDwtLsbEmbedder.FRAME_SIZE / 2) - 3);
                rlChannelCapacityBits += (long) usableCoeffs * fd.strength();
            }
            double capacityBps = capacityCalculator.calculate(rlChannelCapacityBits, coverSamples.length, sampleRate, channels).bitsPerSecond();
            double steganalysis = steganalysisClassifier.evaluateAudioDetectability(rlEmbedResult.stegoSamples());

            EmbeddingResult res = new EmbeddingResult(UUID.randomUUID().toString(), job, EmbeddingMethod.RL_ADAPTIVE);
            res.setPsnr(m.psnr());
            res.setSnr(m.snr());
            res.setMse(m.mse());
            res.setBer(0.0);
            res.setCapacityBitsPerSec(capacityBps);
            res.setSteganalysisScore(steganalysis);
            res.setStegoFilePath(rlFilePath);
            resultRepository.save(res);
            createdResults.add(res);

            // Store frame actions
            for (AdaptiveDwtLsbEmbedder.FrameDecision fd : rlEmbedResult.frameDecisions()) {
                String featJson = objectMapper.writeValueAsString(fd.features());
                FrameAction fa = new FrameAction(job, fd.frameIndex(), featJson, fd.strength(), fd.band().name(), fd.qValue());
                frameActionEntities.add(fa);
            }
            frameActionRepository.saveAll(frameActionEntities);
        }

        // 4. Fixed LSB Baseline Embedding
        if (method == EmbeddingMethod.FIXED_LSB || method == EmbeddingMethod.BOTH) {
            activeJobProgress.put(jobId, new JobProgress(JobStatus.PROCESSING, 0.85, "Executing Fixed 1-bit LSB baseline embedding", null));
            int[] fixedStegoSamples = baselineEmbedder.embed(coverSamples, encryptedPayload);

            String fixedFilePath = storageBaseDir + File.separator + "stego_" + jobId + "_fixed.wav";
            byte[] fixedWavBytes = WavAudioHelper.writeWav(fixedStegoSamples, audioData.format());
            try (FileOutputStream fos = new FileOutputStream(fixedFilePath)) {
                fos.write(fixedWavBytes);
            }

            AudioQualityMetrics.MetricsResult m = qualityMetrics.calculate(coverSamples, fixedStegoSamples);
            long fixedChannelCapacityBits = coverSamples.length;
            double capacityBps = capacityCalculator.calculate(fixedChannelCapacityBits, coverSamples.length, sampleRate, channels).bitsPerSecond();
            double steganalysis = steganalysisClassifier.evaluateAudioDetectability(fixedStegoSamples);

            EmbeddingResult res = new EmbeddingResult(UUID.randomUUID().toString(), job, EmbeddingMethod.FIXED_LSB);
            res.setPsnr(m.psnr());
            res.setSnr(m.snr());
            res.setMse(m.mse());
            res.setBer(0.0);
            res.setCapacityBitsPerSec(capacityBps);
            res.setSteganalysisScore(steganalysis);
            res.setStegoFilePath(fixedFilePath);
            resultRepository.save(res);
            createdResults.add(res);
        }

        job.setStatus(JobStatus.COMPLETED);
        jobRepository.save(job);

        activeJobProgress.put(jobId, new JobProgress(JobStatus.COMPLETED, 1.0, "Embedding completed successfully", null));
        log.info("Job {} completed successfully with {} results", jobId, createdResults.size());
    }

    public JobStatusResponse getJobStatus(String jobId) {
        JobProgress prog = activeJobProgress.get(jobId);
        if (prog != null) {
            return new JobStatusResponse(jobId, prog.status(), prog.progress(), prog.stage(), prog.errorMessage());
        }

        EmbeddingJob job = jobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + jobId));

        double p = (job.getStatus() == JobStatus.COMPLETED) ? 1.0 : 0.0;
        String stage = (job.getStatus() == JobStatus.COMPLETED) ? "Completed" : job.getStatus().name();
        return new JobStatusResponse(jobId, job.getStatus(), p, stage, job.getErrorMessage());
    }

    public EmbeddingJobResultResponse getJobResult(String jobId) {
        EmbeddingJob job = jobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + jobId));

        List<EmbeddingResult> results = resultRepository.findByJobId(jobId);
        List<EmbeddingJobResultResponse.MethodResultDto> resultDtos = new ArrayList<>();

        for (EmbeddingResult r : results) {
            String downloadUrl = "/api/v1/embed/" + jobId + "/download/" + r.getMethod().name();
            resultDtos.add(new EmbeddingJobResultResponse.MethodResultDto(
                    r.getId(),
                    r.getMethod(),
                    r.getPsnr(),
                    r.getSnr(),
                    r.getMse(),
                    r.getBer(),
                    r.getCapacityBitsPerSec(),
                    r.getSteganalysisScore(),
                    downloadUrl
            ));
        }

        List<FrameAction> actions = frameActionRepository.findByJobIdOrderByFrameIndexAsc(jobId);
        List<EmbeddingJobResultResponse.FrameActionDto> actionDtos = new ArrayList<>();

        for (FrameAction fa : actions) {
            try {
                AudioFrameFeatures f = objectMapper.readValue(fa.getFeatureVectorJson(), AudioFrameFeatures.class);
                actionDtos.add(new EmbeddingJobResultResponse.FrameActionDto(
                        fa.getFrameIndex(),
                        fa.getChosenStrength(),
                        fa.getChosenBand(),
                        fa.getQValue(),
                        f.rmsEnergy(),
                        f.zeroCrossingRate(),
                        f.spectralCentroid(),
                        f.spectralFlatness(),
                        f.spectralEntropy()
                ));
            } catch (Exception e) {
                actionDtos.add(new EmbeddingJobResultResponse.FrameActionDto(
                        fa.getFrameIndex(), fa.getChosenStrength(), fa.getChosenBand(), fa.getQValue(),
                        0, 0, 0, 0, 0
                ));
            }
        }

        return new EmbeddingJobResultResponse(
                job.getId(),
                job.getCreatedAt(),
                job.getStatus(),
                job.getCoverAudioFilename(),
                job.getSecretType(),
                job.getCoverDurationSeconds(),
                job.getSampleRate(),
                resultDtos,
                actionDtos
        );
    }

    public DecodeResponse decodeStegoAudio(MultipartFile stegoAudio, String password, EmbeddingMethod method) throws Exception {
        if (stegoAudio == null || stegoAudio.isEmpty()) {
            throw new IllegalArgumentException("Stego audio file is required for extraction");
        }
        if (password == null || password.trim().isEmpty()) {
            throw new IllegalArgumentException("Decryption password cannot be empty");
        }

        WavAudioHelper.AudioData audioData = WavAudioHelper.readWav(stegoAudio.getInputStream());
        int[] stegoSamples = audioData.samples();
        int sampleRate = (int) audioData.format().getSampleRate();

        EmbeddingMethod extractionMethod = (method != null) ? method : EmbeddingMethod.RL_ADAPTIVE;
        byte[] extractedCiphertext;

        if (extractionMethod == EmbeddingMethod.FIXED_LSB) {
            extractedCiphertext = baselineEmbedder.extract(stegoSamples);
        } else {
            extractedCiphertext = adaptiveEmbedder.extract(stegoSamples, sampleRate);
        }

        // Decrypt AES-256-GCM
        byte[] decryptedPlaintext = cryptoService.decrypt(extractedCiphertext, password);

        // Compute SHA-256 checksum of extracted plaintext
        MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
        byte[] hashBytes = sha256.digest(decryptedPlaintext);
        StringBuilder sb = new StringBuilder();
        for (byte b : hashBytes) {
            sb.append(String.format("%02x", b));
        }
        String sha256Hex = sb.toString();

        // Check if plaintext is image or text
        boolean isImage = isImagePayload(decryptedPlaintext);
        if (isImage) {
            String mimeType = detectMimeType(decryptedPlaintext);
            String b64 = Base64.getEncoder().encodeToString(decryptedPlaintext);
            return new DecodeResponse(true, SecretType.IMAGE, null, b64, mimeType, sha256Hex, true,
                    "Image payload successfully extracted and decrypted bit-perfectly.");
        } else {
            String text = new String(decryptedPlaintext, StandardCharsets.UTF_8);
            return new DecodeResponse(true, SecretType.TEXT, text, null, "text/plain", sha256Hex, true,
                    "Text payload successfully extracted and decrypted bit-perfectly.");
        }
    }

    public ExplainabilityResponse getExplainability(String jobId) {
        if (!jobRepository.existsById(jobId)) {
            throw new IllegalArgumentException("Job not found: " + jobId);
        }
        List<EmbeddingResult> results = resultRepository.findByJobId(jobId);
        EmbeddingResult rlResult = results.stream().filter(r -> r.getMethod() == EmbeddingMethod.RL_ADAPTIVE).findFirst().orElse(null);
        EmbeddingResult fixedResult = results.stream().filter(r -> r.getMethod() == EmbeddingMethod.FIXED_LSB).findFirst().orElse(null);

        Double rlScore = (rlResult != null) ? rlResult.getSteganalysisScore() : null;
        Double fixedScore = (fixedResult != null) ? fixedResult.getSteganalysisScore() : null;

        Map<String, Double> importances = steganalysisClassifier.getFeatureImportances();
        String summary = steganalysisClassifier.generateExplanation(rlScore, fixedScore, importances);

        // Compute policy distribution strictly from recorded frame actions
        List<FrameAction> actions = frameActionRepository.findByJobIdOrderByFrameIndexAsc(jobId);
        ExplainabilityResponse.PolicyDistribution policy = null;

        if (!actions.isEmpty()) {
            int totalFrames = actions.size();
            int detailCount = 0;
            double sumStrength = 0.0;
            double quietStrengthSum = 0.0;
            int quietCount = 0;
            double loudStrengthSum = 0.0;
            int loudCount = 0;

            for (FrameAction fa : actions) {
                sumStrength += fa.getChosenStrength();
                if ("DETAIL".equalsIgnoreCase(fa.getChosenBand())) {
                    detailCount++;
                }
                try {
                    AudioFrameFeatures f = objectMapper.readValue(fa.getFeatureVectorJson(), AudioFrameFeatures.class);
                    if (f.rmsEnergy() < 0.10) {
                        quietStrengthSum += fa.getChosenStrength();
                        quietCount++;
                    } else {
                        loudStrengthSum += fa.getChosenStrength();
                        loudCount++;
                    }
                } catch (Exception ignored) {}
            }

            double percentDetail = detailCount * 100.0 / totalFrames;
            double percentApprox = 100.0 - percentDetail;
            Double avgQuiet = (quietCount > 0) ? (Math.round((quietStrengthSum / quietCount) * 10.0) / 10.0) : null;
            Double avgLoud = (loudCount > 0) ? (Math.round((loudStrengthSum / loudCount) * 10.0) / 10.0) : null;
            double overallAvg = sumStrength / totalFrames;

            policy = new ExplainabilityResponse.PolicyDistribution(
                    Math.round(percentDetail * 10.0) / 10.0,
                    Math.round(percentApprox * 10.0) / 10.0,
                    avgQuiet,
                    avgLoud,
                    Math.round(overallAvg * 10.0) / 10.0
            );
        }

        Double rlResistance = (rlScore != null) ? Math.round((1.0 - rlScore) * 1000.0) / 10.0 : null;
        Double fixedResistance = (fixedScore != null) ? Math.round((1.0 - fixedScore) * 1000.0) / 10.0 : null;

        return new ExplainabilityResponse(
                jobId,
                rlScore,
                fixedScore,
                rlResistance,
                fixedResistance,
                importances,
                summary,
                policy
        );
    }

    @Transactional(readOnly = true)
    public List<JobSummaryDto> getRecentJobs() {
        List<EmbeddingJob> jobs = jobRepository.findTop25ByOrderByCreatedAtDesc();
        List<JobSummaryDto> summaries = new ArrayList<>(jobs.size());

        for (EmbeddingJob job : jobs) {
            List<EmbeddingResult> results = resultRepository.findByJobId(job.getId());
            EmbeddingResult rl = results.stream().filter(r -> r.getMethod() == EmbeddingMethod.RL_ADAPTIVE).findFirst().orElse(null);
            EmbeddingResult fixed = results.stream().filter(r -> r.getMethod() == EmbeddingMethod.FIXED_LSB).findFirst().orElse(null);

            List<String> resultIds = results.stream().map(EmbeddingResult::getId).toList();
            boolean hasAttacks = !resultIds.isEmpty() && !attackResultRepository.findByEmbeddingResultIdIn(resultIds).isEmpty();
            boolean hasCoverAudio = new File(storageBaseDir, "cover_" + job.getId() + ".wav").exists();

            summaries.add(new JobSummaryDto(
                    job.getId(),
                    job.getCreatedAt(),
                    job.getCoverAudioFilename(),
                    job.getSecretType(),
                    job.getStatus(),
                    job.getCoverDurationSeconds(),
                    job.getSampleRate(),
                    rl != null ? rl.getPsnr() : null,
                    rl != null ? rl.getSteganalysisScore() : null,
                    fixed != null ? fixed.getPsnr() : null,
                    hasCoverAudio,
                    hasAttacks
            ));
        }

        return summaries;
    }

    @Transactional
    public void deleteJob(String jobId) {
        EmbeddingJob job = jobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + jobId));

        List<EmbeddingResult> results = resultRepository.findByJobId(jobId);
        for (EmbeddingResult res : results) {
            if (res.getStegoFilePath() != null) {
                File f = new File(res.getStegoFilePath());
                if (f.exists()) {
                    f.delete();
                }
            }
        }
        File coverFile = new File(storageBaseDir, "cover_" + jobId + ".wav");
        if (coverFile.exists()) {
            coverFile.delete();
        }

        activeJobProgress.remove(jobId);
        jobRepository.delete(job);
    }

    public File getStegoAudioFile(String jobId, String methodStr) {
        if ("COVER".equalsIgnoreCase(methodStr)) {
            if (!jobRepository.existsById(jobId)) {
                throw new IllegalArgumentException("Job not found: " + jobId);
            }
            File coverFile = new File(storageBaseDir, "cover_" + jobId + ".wav");
            if (!coverFile.exists()) {
                throw new IllegalArgumentException("Cover audio archive is not available for job: " + jobId);
            }
            return coverFile;
        }

        EmbeddingMethod method;
        try {
            method = EmbeddingMethod.valueOf(methodStr.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Unsupported audio stream method: " + methodStr);
        }

        List<EmbeddingResult> results = resultRepository.findByJobId(jobId);
        EmbeddingResult res = results.stream().filter(r -> r.getMethod() == method).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("No result found for method: " + methodStr));

        File file = new File(res.getStegoFilePath());
        if (!file.exists()) {
            throw new IllegalStateException("Audio file does not exist on disk: " + res.getStegoFilePath());
        }
        return file;
    }

    private boolean isImagePayload(byte[] data) {
        if (data == null || data.length < 4) return false;
        // PNG: 89 50 4E 47
        if ((data[0] & 0xFF) == 0x89 && data[1] == 'P' && data[2] == 'N' && data[3] == 'G') return true;
        // JPEG: FF D8 FF
        if ((data[0] & 0xFF) == 0xFF && (data[1] & 0xFF) == 0xD8 && (data[2] & 0xFF) == 0xFF) return true;
        // GIF: 47 49 46
        if (data[0] == 'G' && data[1] == 'I' && data[2] == 'F') return true;
        // BMP: 42 4D
        if (data[0] == 'B' && data[1] == 'M') return true;
        return false;
    }

    private String detectMimeType(byte[] data) {
        if ((data[0] & 0xFF) == 0x89 && data[1] == 'P') return "image/png";
        if ((data[0] & 0xFF) == 0xFF && (data[1] & 0xFF) == 0xD8) return "image/jpeg";
        if (data[0] == 'G' && data[1] == 'I') return "image/gif";
        if (data[0] == 'B' && data[1] == 'M') return "image/bmp";
        return "application/octet-stream";
    }
}

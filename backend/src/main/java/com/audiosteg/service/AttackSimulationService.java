package com.audiosteg.service;

import com.audiosteg.attack.AudioAttack;
import com.audiosteg.dsp.WavAudioHelper;
import com.audiosteg.dsp.embedding.AdaptiveDwtLsbEmbedder;
import com.audiosteg.dsp.embedding.FixedLsbBaselineEmbedder;
import com.audiosteg.dsp.embedding.StegoPayloadProtocol;
import com.audiosteg.dsp.wavelet.HaarDWT;
import com.audiosteg.dto.AttackComparisonResponse;
import com.audiosteg.dto.AttackComparisonResponse.AttackMetricRow;
import com.audiosteg.entity.AttackResult;
import com.audiosteg.entity.EmbeddingJob;
import com.audiosteg.entity.EmbeddingMethod;
import com.audiosteg.entity.EmbeddingResult;
import com.audiosteg.metrics.BitErrorRateCalculator;
import com.audiosteg.repository.AttackResultRepository;
import com.audiosteg.repository.EmbeddingJobRepository;
import com.audiosteg.repository.EmbeddingResultRepository;
import com.audiosteg.rl.DwtBand;
import com.audiosteg.rl.RLAction;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.File;
import java.io.FileInputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

@Service
public class AttackSimulationService {

    private static final Logger log = LoggerFactory.getLogger(AttackSimulationService.class);

    private final EmbeddingJobRepository jobRepository;
    private final EmbeddingResultRepository resultRepository;
    private final AttackResultRepository attackResultRepository;
    private final AdaptiveDwtLsbEmbedder adaptiveEmbedder;
    private final FixedLsbBaselineEmbedder baselineEmbedder;
    private final HaarDWT haarDWT;
    private final BitErrorRateCalculator berCalculator;
    private final List<AudioAttack> attacks;

    public AttackSimulationService(
            EmbeddingJobRepository jobRepository,
            EmbeddingResultRepository resultRepository,
            AttackResultRepository attackResultRepository,
            AdaptiveDwtLsbEmbedder adaptiveEmbedder,
            FixedLsbBaselineEmbedder baselineEmbedder,
            HaarDWT haarDWT,
            BitErrorRateCalculator berCalculator,
            List<AudioAttack> attacks
    ) {
        this.jobRepository = jobRepository;
        this.resultRepository = resultRepository;
        this.attackResultRepository = attackResultRepository;
        this.adaptiveEmbedder = adaptiveEmbedder;
        this.baselineEmbedder = baselineEmbedder;
        this.haarDWT = haarDWT;
        this.berCalculator = berCalculator;
        this.attacks = attacks;
    }

    @Transactional(readOnly = true)
    public AttackComparisonResponse getAttacksForJob(String jobId) {
        if (!jobRepository.existsById(jobId)) {
            throw new IllegalArgumentException("Job not found: " + jobId);
        }

        List<EmbeddingResult> results = resultRepository.findByJobId(jobId);
        if (results.isEmpty()) {
            return new AttackComparisonResponse(jobId, List.of());
        }

        EmbeddingResult rlResult = results.stream()
                .filter(r -> r.getMethod() == EmbeddingMethod.RL_ADAPTIVE)
                .findFirst().orElse(null);
        EmbeddingResult fixedResult = results.stream()
                .filter(r -> r.getMethod() == EmbeddingMethod.FIXED_LSB)
                .findFirst().orElse(null);

        Map<String, Double> rlMap = new java.util.HashMap<>();
        if (rlResult != null) {
            for (AttackResult ar : attackResultRepository.findByEmbeddingResultId(rlResult.getId())) {
                rlMap.put(ar.getAttackType(), ar.getBerAfterAttack());
            }
        }

        Map<String, Double> fixedMap = new java.util.HashMap<>();
        if (fixedResult != null) {
            for (AttackResult ar : attackResultRepository.findByEmbeddingResultId(fixedResult.getId())) {
                fixedMap.put(ar.getAttackType(), ar.getBerAfterAttack());
            }
        }

        if (rlMap.isEmpty() && fixedMap.isEmpty()) {
            return new AttackComparisonResponse(jobId, List.of());
        }

        List<AttackMetricRow> rows = new ArrayList<>();
        for (AudioAttack attack : attacks) {
            String name = attack.getAttackName();
            rows.add(new AttackMetricRow(name, rlMap.get(name), fixedMap.get(name)));
        }
        return new AttackComparisonResponse(jobId, rows);
    }

    @Transactional
    public AttackComparisonResponse runAttacksForJob(String jobId) {
        EmbeddingJob job = jobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + jobId));

        List<EmbeddingResult> results = resultRepository.findByJobId(jobId);
        if (results.isEmpty()) {
            throw new IllegalStateException("No embedding results found for job: " + jobId);
        }

        List<String> resultIds = results.stream().map(EmbeddingResult::getId).toList();
        attackResultRepository.deleteByEmbeddingResultIdIn(resultIds);

        EmbeddingResult rlResult = results.stream()
                .filter(r -> r.getMethod() == EmbeddingMethod.RL_ADAPTIVE)
                .findFirst().orElse(null);

        EmbeddingResult fixedResult = results.stream()
                .filter(r -> r.getMethod() == EmbeddingMethod.FIXED_LSB)
                .findFirst().orElse(null);

        List<AttackMetricRow> rows = new ArrayList<>();

        for (AudioAttack attack : attacks) {
            String attackName = attack.getAttackName();
            Double rlBer = null;
            Double fixedBer = null;

            if (rlResult != null && rlResult.getStegoFilePath() != null) {
                rlBer = evaluateAttackOnResult(job, rlResult, attack, true);
                attackResultRepository.save(new AttackResult(rlResult, attackName, rlBer));
            }

            if (fixedResult != null && fixedResult.getStegoFilePath() != null) {
                fixedBer = evaluateAttackOnResult(job, fixedResult, attack, false);
                attackResultRepository.save(new AttackResult(fixedResult, attackName, fixedBer));
            }

            rows.add(new AttackMetricRow(attackName, rlBer, fixedBer));
        }

        return new AttackComparisonResponse(jobId, rows);
    }

    private double evaluateAttackOnResult(EmbeddingJob job, EmbeddingResult result, AudioAttack attack, boolean isAdaptive) {
        try {
            File stegoFile = new File(result.getStegoFilePath());
            if (!stegoFile.exists()) {
                throw new IllegalStateException("Stego file missing on disk: " + result.getStegoFilePath());
            }

            WavAudioHelper.AudioData audioData = WavAudioHelper.readWav(new FileInputStream(stegoFile));
            int[] cleanStegoSamples = audioData.samples();
            int sampleRate = (job.getSampleRate() != null && job.getSampleRate() > 0) ? job.getSampleRate() : 44100;

            // Extract ground-truth encrypted payload & packet length from clean stego file
            byte[] groundTruthPayload = isAdaptive
                    ? adaptiveEmbedder.extract(cleanStegoSamples, sampleRate)
                    : baselineEmbedder.extract(cleanStegoSamples);
            int totalPacketBits = (StegoPayloadProtocol.HEADER_OVERHEAD_BYTES + groundTruthPayload.length) * 8;

            int[] attackedSamples = attack.apply(cleanStegoSamples, sampleRate);

            // Attempt full protocol extraction from attacked signal
            try {
                byte[] extractedPayload = isAdaptive
                        ? adaptiveEmbedder.extract(attackedSamples, sampleRate)
                        : baselineEmbedder.extract(attackedSamples);
                return Math.round(berCalculator.calculateBer(groundTruthPayload, extractedPayload) * 10000.0) / 10000.0;
            } catch (Exception framingDegraded) {
                // Measure exact bit-level error rate across the embedded bit positions in the appropriate domain
                return isAdaptive
                        ? computeDwtDomainBer(cleanStegoSamples, attackedSamples, totalPacketBits)
                        : computeTimeDomainLsbBer(cleanStegoSamples, attackedSamples, totalPacketBits);
            }
        } catch (Exception e) {
            log.warn("Error evaluating attack {} on result {}: {}", attack.getAttackName(), result.getId(), e.getMessage());
            throw new IllegalStateException("Attack evaluation failed for " + attack.getAttackName(), e);
        }
    }

    private double computeTimeDomainLsbBer(int[] unattackedStego, int[] attacked, int totalPacketBits) {
        int testLen = Math.min(totalPacketBits, Math.min(unattackedStego.length, attacked.length));
        if (testLen <= 0) return 1.0;

        int[] origBits = new int[testLen];
        int[] attackedBits = new int[testLen];
        for (int i = 0; i < testLen; i++) {
            origBits[i] = unattackedStego[i] & 1;
            attackedBits[i] = attacked[i] & 1;
        }
        double ber = berCalculator.calculateBerBits(origBits, attackedBits);
        return Math.round(ber * 10000.0) / 10000.0;
    }

    private double computeDwtDomainBer(int[] unattackedStego, int[] attacked, int totalPacketBits) {
        int frameSize = AdaptiveDwtLsbEmbedder.FRAME_SIZE;
        int numFrames = Math.min(unattackedStego.length, attacked.length) / frameSize;
        if (numFrames <= 0 || totalPacketBits <= 0) return 1.0;

        int[] origBits = new int[totalPacketBits];
        int[] attackedBits = new int[totalPacketBits];
        int bitIdx = 0;

        for (int f = 0; f < numFrames && bitIdx < totalPacketBits; f++) {
            int start = f * frameSize;
            int[] cleanFrame = Arrays.copyOfRange(unattackedStego, start, start + frameSize);
            int[] attackedFrame = Arrays.copyOfRange(attacked, start, start + frameSize);

            HaarDWT.IntDwtDecomposition cleanDecomp = haarDWT.forwardInteger(cleanFrame);
            HaarDWT.IntDwtDecomposition atkDecomp = haarDWT.forwardInteger(attackedFrame);

            int[] cleanApprox = cleanDecomp.approx();
            int[] cleanDetail = cleanDecomp.detail();
            int[] atkApprox = atkDecomp.approx();
            int[] atkDetail = atkDecomp.detail();

            int actionId = ((cleanApprox[0] & 1) << 2) | ((cleanApprox[1] & 1) << 1) | (cleanApprox[2] & 1);
            RLAction action = RLAction.fromId(actionId);
            int strength = action.strength();
            boolean isDetail = action.band() == DwtBand.DETAIL;

            int[] cleanBand = isDetail ? cleanDetail : cleanApprox;
            int[] atkBand = isDetail ? atkDetail : atkApprox;
            int startIndex = isDetail ? 0 : 3;

            for (int k = startIndex; k < cleanBand.length && bitIdx < totalPacketBits; k++) {
                int bitsInSample = Math.min(strength, totalPacketBits - bitIdx);
                for (int b = bitsInSample - 1; b >= 0; b--) {
                    origBits[bitIdx] = (cleanBand[k] >> b) & 1;
                    attackedBits[bitIdx] = (atkBand[k] >> b) & 1;
                    bitIdx++;
                }
            }
        }

        if (bitIdx < totalPacketBits) {
            for (int i = bitIdx; i < totalPacketBits; i++) {
                origBits[i] = 1;
                attackedBits[i] = 0;
            }
        }

        double ber = berCalculator.calculateBerBits(origBits, attackedBits);
        return Math.round(ber * 10000.0) / 10000.0;
    }
}

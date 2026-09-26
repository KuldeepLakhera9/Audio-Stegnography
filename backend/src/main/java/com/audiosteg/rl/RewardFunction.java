package com.audiosteg.rl;

import com.audiosteg.dsp.features.FrameFeatureExtractor.AudioFrameFeatures;
import org.springframework.stereotype.Component;

/**
 * Multi-objective reward function for reinforcement learning audio steganography.
 * Reward = w1 * Imperceptibility + w2 * Capacity - w3 * DetectabilityPenalty
 */
@Component
public class RewardFunction {

    private static final double W_IMPERCEPTIBILITY = 0.50;
    private static final double W_CAPACITY = 0.35;
    private static final double W_DETECTABILITY = 0.15;

    public double calculateReward(AudioFrameFeatures features, RLAction action, double classifierDetectabilityProxy) {
        int strength = action.strength();
        DwtBand band = action.band();

        // 1. Capacity Reward (higher LSB strength yields higher throughput)
        double capacityScore = (double) strength / 4.0;

        // 2. Imperceptibility Reward (Psychoacoustic Masking)
        // Detail band (high-frequency) has superior masking over approximation band (low-frequency)
        double bandMaskingFactor = (band == DwtBand.DETAIL) ? 1.35 : 0.85;

        // Higher energy and higher spectral flatness (noise-like texture) provide psychoacoustic masking
        double perceptualMasking = 1.0 + (features.rmsEnergy() * 2.5) + (features.spectralFlatness() * 1.5) + (features.spectralEntropy() * 0.8);
        perceptualMasking *= bandMaskingFactor;

        // Theoretical MSE for k LSBs = (2^(2k) - 1) / 12
        double mseNoise = ((1 << (2 * strength)) - 1) / 12.0;
        double effectiveMse = mseNoise / Math.max(0.2, perceptualMasking);

        // Frame PSNR proxy normalized in [0, 1]
        double psnrProxy = 10.0 * Math.log10(32767.0 * 32767.0 / Math.max(1.0, effectiveMse));
        double imperceptibilityScore = Math.min(1.0, Math.max(0.0, (psnrProxy - 40.0) / 50.0));

        // 3. Detectability Penalty (higher strength in low-energy or tonal frames is easily flagged by steganalysis)
        double detectability = classifierDetectabilityProxy;
        if (detectability <= 0.0) {
            // Stand-in heuristic proxy if classifier is not yet invoked for this exact frame
            double vulnerability = 1.0 / (1.0 + 4.0 * features.rmsEnergy() + 2.0 * features.spectralFlatness());
            detectability = (strength / 4.0) * vulnerability * ((band == DwtBand.APPROXIMATION) ? 1.4 : 0.8);
            detectability = Math.min(1.0, Math.max(0.0, detectability));
        }

        // Composite Reward
        return (W_IMPERCEPTIBILITY * imperceptibilityScore) +
               (W_CAPACITY * capacityScore) -
               (W_DETECTABILITY * detectability);
    }
}

package com.audiosteg.rl;

import com.audiosteg.dsp.features.FrameFeatureExtractor.AudioFrameFeatures;
import org.springframework.stereotype.Component;

/**
 * Discretizes continuous acoustic features into a finite state space for tabular Q-learning.
 * Features:
 * - RMS Energy (3 bins: Low, Medium, High)
 * - Zero Crossing Rate (3 bins)
 * - Spectral Flatness (3 bins)
 * - Spectral Centroid (3 bins)
 *
 * Total states = 3^4 = 81 discrete states.
 */
@Component
public class StateDiscretizer {

    public static final int BINS_PER_FEATURE = 3;
    public static final int TOTAL_STATES = 81;

    // Thresholds calibrated for normalized 16-bit audio
    private static final double[] ENERGY_THRESHOLDS = {0.04, 0.18};
    private static final double[] ZCR_THRESHOLDS = {0.06, 0.20};
    private static final double[] FLATNESS_THRESHOLDS = {0.05, 0.25};
    private static final double[] CENTROID_THRESHOLDS = {0.08, 0.28};

    public int discretize(AudioFrameFeatures features) {
        int eBin = getBin(features.rmsEnergy(), ENERGY_THRESHOLDS);
        int zBin = getBin(features.zeroCrossingRate(), ZCR_THRESHOLDS);
        int fBin = getBin(features.spectralFlatness(), FLATNESS_THRESHOLDS);
        int cBin = getBin(features.spectralCentroid(), CENTROID_THRESHOLDS);

        return (eBin * 27) + (zBin * 9) + (fBin * 3) + cBin;
    }

    private int getBin(double value, double[] thresholds) {
        if (value < thresholds[0]) {
            return 0; // Low
        } else if (value < thresholds[1]) {
            return 1; // Medium
        } else {
            return 2; // High
        }
    }
}

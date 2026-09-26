package com.audiosteg.attack;

import org.springframework.stereotype.Component;

/**
 * Simulates sample-rate conversion attack:
 * Decimates the signal (downsampling by 2x) and reconstructs via linear interpolation.
 */
@Component
public class ResampleAttack implements AudioAttack {

    @Override
    public String getAttackName() {
        return "Resample (Down-and-Up Sampling)";
    }

    @Override
    public int[] apply(int[] samples, int sampleRate) {
        if (samples == null || samples.length < 4) return samples;
        int n = samples.length;

        // Downsample by factor of 2
        int downsampledLen = n / 2;
        double[] downsampled = new double[downsampledLen];
        for (int i = 0; i < downsampledLen; i++) {
            downsampled[i] = (samples[2 * i] + samples[2 * i + 1]) / 2.0;
        }

        // Upsample back to original length via linear interpolation
        int[] reconstructed = new int[n];
        for (int i = 0; i < n; i++) {
            double origIndex = (double) i / 2.0;
            int idx0 = (int) Math.floor(origIndex);
            int idx1 = Math.min(downsampledLen - 1, idx0 + 1);
            double frac = origIndex - idx0;

            double interp = (1.0 - frac) * downsampled[idx0] + frac * downsampled[idx1];
            int val = (int) Math.round(interp);
            reconstructed[i] = Math.max(-32768, Math.min(32767, val));
        }

        return reconstructed;
    }
}

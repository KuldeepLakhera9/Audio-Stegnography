package com.audiosteg.metrics;

import org.springframework.stereotype.Component;

/**
 * Calculates standard objective audio quality metrics between original cover audio
 * and stego audio:
 * - MSE (Mean Squared Error)
 * - PSNR (Peak Signal-to-Noise Ratio) in dB
 * - SNR (Signal-to-Noise Ratio) in dB
 */
@Component
public class AudioQualityMetrics {

    public static final double PEAK_SAMPLE_VALUE_16BIT = 32767.0;
    public static final double PERFECT_PSNR_DB = 100.0;

    public record MetricsResult(double mse, double psnr, double snr) {}

    public MetricsResult calculate(int[] original, int[] modified) {
        if (original == null || modified == null || original.length == 0 || original.length != modified.length) {
            throw new IllegalArgumentException("Original and modified signals must have equal non-zero lengths");
        }

        int n = original.length;
        double sumSqDiff = 0.0;
        double sumSqOriginal = 0.0;

        for (int i = 0; i < n; i++) {
            double diff = (double) original[i] - (double) modified[i];
            sumSqDiff += diff * diff;
            sumSqOriginal += (double) original[i] * (double) original[i];
        }

        double mse = sumSqDiff / n;

        double psnr;
        if (mse <= 1e-12) {
            psnr = PERFECT_PSNR_DB;
        } else {
            psnr = 10.0 * Math.log10((PEAK_SAMPLE_VALUE_16BIT * PEAK_SAMPLE_VALUE_16BIT) / mse);
        }

        double snr;
        if (sumSqDiff <= 1e-12) {
            snr = PERFECT_PSNR_DB;
        } else if (sumSqOriginal <= 1e-12) {
            snr = 0.0;
        } else {
            snr = 10.0 * Math.log10(sumSqOriginal / sumSqDiff);
        }

        return new MetricsResult(mse, psnr, snr);
    }
}

package com.audiosteg.metrics;

import org.springframework.stereotype.Component;

/**
 * Calculates steganographic capacity metrics:
 * - Total bits embedded
 * - Capacity in bits per second (bps)
 * - Embedding efficiency (bits per audio sample)
 */
@Component
public class CapacityCalculator {

    public record CapacityReport(
            int totalBitsEmbedded,
            double durationSeconds,
            double bitsPerSecond,
            double bitsPerSample
    ) {}

    public CapacityReport calculate(int totalBitsEmbedded, int totalAudioSamples, int sampleRate) {
        double durationSeconds = (sampleRate > 0) ? ((double) totalAudioSamples / sampleRate) : 0.0;
        double bps = (durationSeconds > 0) ? (totalBitsEmbedded / durationSeconds) : 0.0;
        double bpp = (totalAudioSamples > 0) ? ((double) totalBitsEmbedded / totalAudioSamples) : 0.0;

        return new CapacityReport(totalBitsEmbedded, durationSeconds, bps, bpp);
    }
}

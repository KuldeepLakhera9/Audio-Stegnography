package com.audiosteg.metrics;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

public class AudioQualityMetricsTest {

    private AudioQualityMetrics metrics;
    private BitErrorRateCalculator berCalculator;
    private CapacityCalculator capacityCalculator;

    @BeforeEach
    void setUp() {
        metrics = new AudioQualityMetrics();
        berCalculator = new BitErrorRateCalculator();
        capacityCalculator = new CapacityCalculator();
    }

    @Test
    void testIdentitySignalYieldsZeroMseAndHighPsnr() {
        int[] original = new int[]{100, 200, -300, 400, -500};
        int[] modified = new int[]{100, 200, -300, 400, -500};

        AudioQualityMetrics.MetricsResult res = metrics.calculate(original, modified);
        assertEquals(0.0, res.mse());
        assertEquals(AudioQualityMetrics.PERFECT_PSNR_DB, res.psnr());
        assertEquals(AudioQualityMetrics.PERFECT_PSNR_DB, res.snr());
    }

    @Test
    void testKnownNoisePerturbationMseAndPsnr() {
        int n = 1000;
        int[] original = new int[n];
        int[] modified = new int[n];

        // Constant error of delta = 2 on every sample
        // Expected MSE = 2^2 = 4.0
        // Expected PSNR = 10 * log10(32767^2 / 4) ~= 10 * log10(1073676289 / 4) ~= 84.288 dB
        for (int i = 0; i < n; i++) {
            original[i] = 1000;
            modified[i] = 1002;
        }

        AudioQualityMetrics.MetricsResult res = metrics.calculate(original, modified);
        assertEquals(4.0, res.mse(), 1e-9);
        double expectedPsnr = 10.0 * Math.log10((32767.0 * 32767.0) / 4.0);
        assertEquals(expectedPsnr, res.psnr(), 1e-6);
        assertTrue(res.psnr() > 84.0 && res.psnr() < 85.0);
    }

    @Test
    void testBitErrorRateCalculator() {
        byte[] original = new byte[]{(byte) 0b11110000, (byte) 0b10101010};
        byte[] exact = new byte[]{(byte) 0b11110000, (byte) 0b10101010};
        assertEquals(0.0, berCalculator.calculateBer(original, exact));

        // Flip 1 bit in 16 bits -> BER = 1/16 = 0.0625
        byte[] oneBitFlipped = new byte[]{(byte) 0b11110001, (byte) 0b10101010};
        assertEquals(1.0 / 16.0, berCalculator.calculateBer(original, oneBitFlipped), 1e-9);

        // Completely inverted bytes -> 16 bits flipped -> BER = 1.0
        byte[] inverted = new byte[]{(byte) 0b00001111, (byte) 0b01010101};
        assertEquals(1.0, berCalculator.calculateBer(original, inverted), 1e-9);
    }

    @Test
    void testCapacityCalculator() {
        int totalBits = 44100;
        int totalSamples = 88200;
        int sampleRate = 44100;

        CapacityCalculator.CapacityReport report = capacityCalculator.calculate(totalBits, totalSamples, sampleRate);
        assertEquals(2.0, report.durationSeconds());
        assertEquals(22050.0, report.bitsPerSecond());
        assertEquals(0.5, report.bitsPerSample());
    }
}

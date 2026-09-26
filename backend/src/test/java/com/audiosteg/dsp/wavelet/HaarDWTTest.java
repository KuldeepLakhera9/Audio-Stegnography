package com.audiosteg.dsp.wavelet;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Random;

import static org.junit.jupiter.api.Assertions.*;

public class HaarDWTTest {

    private HaarDWT haarDWT;

    @BeforeEach
    void setUp() {
        haarDWT = new HaarDWT();
    }

    @Test
    void testStandardHaarIdentityRoundTripOnSyntheticSineWave() {
        int length = 1024;
        double[] original = new double[length];
        for (int i = 0; i < length; i++) {
            original[i] = Math.sin(2 * Math.PI * 440 * i / 44100.0) * 0.8;
        }

        HaarDWT.DwtDecomposition decomp = haarDWT.forward(original);
        assertEquals(length / 2, decomp.approx().length);
        assertEquals(length / 2, decomp.detail().length);

        double[] reconstructed = haarDWT.inverse(decomp.approx(), decomp.detail());
        assertEquals(length, reconstructed.length);

        for (int i = 0; i < length; i++) {
            assertEquals(original[i], reconstructed[i], 1e-12, "Sample mismatch at index " + i);
        }
    }

    @Test
    void testLosslessIntegerHaarExactIdentityRoundTrip() {
        int length = 2048;
        int[] original = new int[length];
        Random random = new Random(12345);
        for (int i = 0; i < length; i++) {
            // 16-bit PCM integer range [-32768, 32767]
            original[i] = random.nextInt(65536) - 32768;
        }

        HaarDWT.IntDwtDecomposition decomp = haarDWT.forwardInteger(original);
        int[] reconstructed = haarDWT.inverseInteger(decomp.approx(), decomp.detail());

        assertArrayEquals(original, reconstructed, "Integer Haar reconstructed signal must match original exactly");
    }

    @Test
    void testLosslessIntegerHaarSubBandBitModificationsPreserved() {
        int length = 512;
        int[] signal = new int[length];
        for (int i = 0; i < length; i++) {
            signal[i] = (i * 37) % 1000 - 500;
        }

        HaarDWT.IntDwtDecomposition decomp = haarDWT.forwardInteger(signal);
        int[] approxModified = decomp.approx().clone();
        int[] detailModified = decomp.detail().clone();

        // Embed bit modifications into detail band
        for (int i = 0; i < detailModified.length; i++) {
            detailModified[i] = (detailModified[i] & ~0x03) | (i & 0x03);
        }

        // Run inverse to obtain stego time-domain signal
        int[] stegoSignal = haarDWT.inverseInteger(approxModified, detailModified);

        // Forward transform stego signal again (receiver side)
        HaarDWT.IntDwtDecomposition decompReceiver = haarDWT.forwardInteger(stegoSignal);

        // Assert that the exact modified detail and approx bands are recovered bit-perfectly
        assertArrayEquals(detailModified, decompReceiver.detail(), "Receiver detail band must match embedded detail band exactly");
        assertArrayEquals(approxModified, decompReceiver.approx(), "Receiver approx band must match embedded approx band exactly");
    }
}

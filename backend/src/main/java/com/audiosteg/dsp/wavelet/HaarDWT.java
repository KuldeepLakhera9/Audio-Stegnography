package com.audiosteg.dsp.wavelet;

import org.springframework.stereotype.Component;
import java.util.Arrays;

/**
 * Hand-written implementation of the Haar Discrete Wavelet Transform (DWT).
 * Includes:
 * 1) Standard normalized forward & inverse transform for floating point signal analysis.
 * 2) Lossless Integer Haar Wavelet Transform (Lifting Scheme / S-Transform) for bit-perfect
 *    steganographic embedding and extraction in PCM audio without quantization artifacts.
 */
@Component
public class HaarDWT {

    private static final double INV_SQRT2 = 1.0 / Math.sqrt(2.0);

    /**
     * Standard 1D Haar forward transform on double array (length must be even).
     * Returns DwtDecomposition containing approximation and detail coefficients.
     */
    public DwtDecomposition forward(double[] input) {
        if (input == null || input.length == 0) {
            throw new IllegalArgumentException("Input signal cannot be empty");
        }
        int n = input.length;
        int half = n / 2;
        double[] approx = new double[half];
        double[] detail = new double[half];

        for (int i = 0; i < half; i++) {
            double x0 = input[2 * i];
            double x1 = input[2 * i + 1];
            approx[i] = (x0 + x1) * INV_SQRT2;
            detail[i] = (x0 - x1) * INV_SQRT2;
        }

        return new DwtDecomposition(approx, detail);
    }

    /**
     * Standard 1D Haar inverse transform to reconstruct original signal from approx and detail.
     */
    public double[] inverse(double[] approx, double[] detail) {
        if (approx == null || detail == null || approx.length != detail.length) {
            throw new IllegalArgumentException("Approximation and detail sub-bands must have equal non-null lengths");
        }
        int half = approx.length;
        double[] reconstructed = new double[half * 2];

        for (int i = 0; i < half; i++) {
            double a = approx[i];
            double d = detail[i];
            reconstructed[2 * i] = (a + d) * INV_SQRT2;
            reconstructed[2 * i + 1] = (a - d) * INV_SQRT2;
        }

        return reconstructed;
    }

    /**
     * Lossless Integer Haar DWT forward transform using the integer lifting scheme:
     * D[i] = x[2*i] - x[2*i + 1]
     * A[i] = x[2*i + 1] + floor(D[i] / 2)
     */
    public IntDwtDecomposition forwardInteger(int[] input) {
        if (input == null || input.length == 0) {
            throw new IllegalArgumentException("Input signal cannot be empty");
        }
        int n = input.length;
        int half = n / 2;
        int[] approx = new int[half];
        int[] detail = new int[half];

        for (int i = 0; i < half; i++) {
            int x0 = input[2 * i];
            int x1 = input[2 * i + 1];
            int d = x0 - x1;
            int a = x1 + Math.floorDiv(d, 2);
            approx[i] = a;
            detail[i] = d;
        }

        return new IntDwtDecomposition(approx, detail);
    }

    /**
     * Lossless Integer Haar DWT inverse transform:
     * x[2*i + 1] = A[i] - floor(D[i] / 2)
     * x[2*i] = D[i] + x[2*i + 1]
     */
    public int[] inverseInteger(int[] approx, int[] detail) {
        if (approx == null || detail == null || approx.length != detail.length) {
            throw new IllegalArgumentException("Approximation and detail sub-bands must have equal non-null lengths");
        }
        int half = approx.length;
        int[] reconstructed = new int[half * 2];

        for (int i = 0; i < half; i++) {
            int a = approx[i];
            int d = detail[i];
            int x1 = a - Math.floorDiv(d, 2);
            int x0 = d + x1;
            reconstructed[2 * i] = x0;
            reconstructed[2 * i + 1] = x1;
        }

        return reconstructed;
    }

    public record DwtDecomposition(double[] approx, double[] detail) {
        @Override
        public String toString() {
            return "DwtDecomposition[approxSize=" + (approx != null ? approx.length : 0) +
                    ", detailSize=" + (detail != null ? detail.length : 0) + "]";
        }
    }

    public record IntDwtDecomposition(int[] approx, int[] detail) {
        @Override
        public String toString() {
            return "IntDwtDecomposition[approxSize=" + (approx != null ? approx.length : 0) +
                    ", detailSize=" + (detail != null ? detail.length : 0) + "]";
        }
    }
}

package com.audiosteg.dsp.features;

import org.springframework.stereotype.Component;

import java.util.Arrays;

/**
 * Extracts acoustic and spectral features per frame:
 * 1. RMS Energy
 * 2. Zero Crossing Rate (ZCR)
 * 3. Spectral Centroid
 * 4. Spectral Flatness (Wiener entropy)
 * 5. Spectral Entropy
 */
@Component
public class FrameFeatureExtractor {

    public record AudioFrameFeatures(
            double rmsEnergy,
            double zeroCrossingRate,
            double spectralCentroid,
            double spectralFlatness,
            double spectralEntropy
    ) {
        public double[] toArray() {
            return new double[]{rmsEnergy, zeroCrossingRate, spectralCentroid, spectralFlatness, spectralEntropy};
        }
    }

    public AudioFrameFeatures extractFeatures(int[] frameSamples, int sampleRate) {
        if (frameSamples == null || frameSamples.length == 0) {
            return new AudioFrameFeatures(0, 0, 0, 0, 0);
        }

        int n = frameSamples.length;
        double[] normalized = new double[n];
        for (int i = 0; i < n; i++) {
            normalized[i] = frameSamples[i] / 32768.0;
        }

        // 1. RMS Energy
        double sumSq = 0.0;
        for (double v : normalized) {
            sumSq += v * v;
        }
        double rms = Math.sqrt(sumSq / n);

        // 2. Zero Crossing Rate
        int zeroCrossings = 0;
        for (int i = 1; i < n; i++) {
            if ((normalized[i] >= 0 && normalized[i - 1] < 0) || (normalized[i] < 0 && normalized[i - 1] >= 0)) {
                zeroCrossings++;
            }
        }
        double zcr = (double) zeroCrossings / (n - 1);

        // 3-5. Spectral features via FFT
        int fftSize = 1;
        while (fftSize < n) {
            fftSize <<= 1;
        }

        double[] real = new double[fftSize];
        double[] imag = new double[fftSize];

        // Apply Hann window
        for (int i = 0; i < n; i++) {
            double window = 0.5 * (1.0 - Math.cos(2.0 * Math.PI * i / (n - 1)));
            real[i] = normalized[i] * window;
        }

        fft(real, imag);

        int halfFft = fftSize / 2;
        double[] powerSpectrum = new double[halfFft];
        double totalPower = 0.0;
        double eps = 1e-12;

        for (int i = 0; i < halfFft; i++) {
            powerSpectrum[i] = (real[i] * real[i] + imag[i] * imag[i]) / fftSize;
            totalPower += powerSpectrum[i];
        }

        // 3. Spectral Centroid
        double weightedFreqSum = 0.0;
        double freqBinResolution = (double) sampleRate / fftSize;
        double nyquist = sampleRate / 2.0;

        for (int i = 0; i < halfFft; i++) {
            double freq = i * freqBinResolution;
            weightedFreqSum += freq * powerSpectrum[i];
        }
        double centroidHz = (totalPower > eps) ? (weightedFreqSum / totalPower) : 0.0;
        double normalizedCentroid = Math.min(1.0, Math.max(0.0, centroidHz / nyquist));

        // 4. Spectral Flatness: Geometric Mean / Arithmetic Mean of spectrum
        double logSum = 0.0;
        for (int i = 0; i < halfFft; i++) {
            logSum += Math.log(powerSpectrum[i] + eps);
        }
        double geometricMean = Math.exp(logSum / halfFft);
        double arithmeticMean = (totalPower + eps * halfFft) / halfFft;
        double flatness = Math.min(1.0, Math.max(0.0, geometricMean / (arithmeticMean + eps)));

        // 5. Spectral Entropy: Normalized Shannon entropy of spectral distribution
        double entropy = 0.0;
        if (totalPower > eps) {
            for (int i = 0; i < halfFft; i++) {
                double p = powerSpectrum[i] / totalPower;
                if (p > eps) {
                    entropy -= p * (Math.log(p) / Math.log(2.0));
                }
            }
            double maxEntropy = Math.log(halfFft) / Math.log(2.0);
            entropy = Math.min(1.0, Math.max(0.0, entropy / maxEntropy));
        }

        return new AudioFrameFeatures(
                Math.min(1.0, Math.max(0.0, rms)),
                Math.min(1.0, Math.max(0.0, zcr)),
                normalizedCentroid,
                flatness,
                entropy
        );
    }

    /**
     * In-place Radix-2 Cooley-Tukey FFT.
     */
    private void fft(double[] real, double[] imag) {
        int n = real.length;
        int j = 0;
        for (int i = 0; i < n - 1; i++) {
            if (i < j) {
                double tr = real[i];
                real[i] = real[j];
                real[j] = tr;
                double ti = imag[i];
                imag[i] = imag[j];
                imag[j] = ti;
            }
            int k = n >> 1;
            while (k <= j) {
                j -= k;
                k >>= 1;
            }
            j += k;
        }

        for (int len = 2; len <= n; len <<= 1) {
            double angle = -2.0 * Math.PI / len;
            double wlenReal = Math.cos(angle);
            double wlenImag = Math.sin(angle);
            int half = len >> 1;

            for (int i = 0; i < n; i += len) {
                double wReal = 1.0;
                double wImag = 0.0;
                for (int k = 0; k < half; k++) {
                    double uReal = real[i + k];
                    double uImag = imag[i + k];
                    double vReal = real[i + k + half] * wReal - imag[i + k + half] * wImag;
                    double vImag = real[i + k + half] * wImag + imag[i + k + half] * wReal;

                    real[i + k] = uReal + vReal;
                    imag[i + k] = uImag + vImag;
                    real[i + k + half] = uReal - vReal;
                    imag[i + k + half] = uImag - vImag;

                    double nextWReal = wReal * wlenReal - wImag * wlenImag;
                    wImag = wReal * wlenImag + wImag * wlenReal;
                    wReal = nextWReal;
                }
            }
        }
    }
}

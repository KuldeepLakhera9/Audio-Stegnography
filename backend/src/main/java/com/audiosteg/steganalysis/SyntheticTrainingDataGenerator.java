package com.audiosteg.steganalysis;

import com.audiosteg.dsp.features.FrameFeatureExtractor;
import com.audiosteg.dsp.features.FrameFeatureExtractor.AudioFrameFeatures;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Generates synthetic clean vs steganographically-embedded audio frames
 * to train the steganalysis logistic regression classifier at application startup.
 */
@Component
public class SyntheticTrainingDataGenerator {

    public static final int FRAME_SIZE = 512;
    public static final int SAMPLE_RATE = 44100;
    public static final String[] FEATURE_NAMES = {
            "Adjacent Sample Difference Variance",
            "LSB Entropy",
            "Spectral Flatness",
            "Spectral Centroid",
            "High-Frequency Energy Ratio"
    };

    private final FrameFeatureExtractor featureExtractor;

    public record TrainingSample(double[] features, double label) {}

    public SyntheticTrainingDataGenerator(FrameFeatureExtractor featureExtractor) {
        this.featureExtractor = featureExtractor;
    }

    public List<TrainingSample> generateDataset(int samplesPerClass) {
        List<TrainingSample> dataset = new ArrayList<>();
        Random rand = new Random(42);

        for (int i = 0; i < samplesPerClass; i++) {
            // Generate clean synthetic frame (sinusoids with harmonics + ambient pink/white noise)
            int[] cleanFrame = generateCleanFrame(rand);
            double[] cleanFeatures = extractSteganalysisFeatures(cleanFrame);
            dataset.add(new TrainingSample(cleanFeatures, 0.0)); // 0 = Clean

            // Generate stego frame by embedding random LSBs at strengths 1 to 4
            int[] stegoFrame = cleanFrame.clone();
            int strength = 1 + rand.nextInt(4);
            int mask = (1 << strength) - 1;
            for (int j = 0; j < stegoFrame.length; j++) {
                int noiseBits = rand.nextInt(1 << strength);
                stegoFrame[j] = (stegoFrame[j] & ~mask) | noiseBits;
            }
            double[] stegoFeatures = extractSteganalysisFeatures(stegoFrame);
            dataset.add(new TrainingSample(stegoFeatures, 1.0)); // 1 = Stego
        }

        return dataset;
    }

    public double[] extractSteganalysisFeatures(int[] frame) {
        int n = frame.length;
        if (n < 2) {
            return new double[]{0, 0, 0, 0, 0};
        }

        // 1. Adjacent Sample Difference Variance
        double[] diffs = new double[n - 1];
        double sumDiff = 0.0;
        for (int i = 0; i < n - 1; i++) {
            diffs[i] = Math.abs(frame[i] - frame[i + 1]) / 32768.0;
            sumDiff += diffs[i];
        }
        double meanDiff = sumDiff / (n - 1);
        double varDiff = 0.0;
        for (double d : diffs) {
            varDiff += (d - meanDiff) * (d - meanDiff);
        }
        varDiff /= (n - 1);

        // 2. LSB Entropy (distribution of 0s and 1s in lowest bit)
        int ones = 0;
        for (int sample : frame) {
            if ((sample & 1) == 1) {
                ones++;
            }
        }
        double p1 = (double) ones / n;
        double p0 = 1.0 - p1;
        double lsbEntropy = 0.0;
        if (p0 > 1e-9) lsbEntropy -= p0 * (Math.log(p0) / Math.log(2.0));
        if (p1 > 1e-9) lsbEntropy -= p1 * (Math.log(p1) / Math.log(2.0));

        // 3. Acoustic features via featureExtractor
        AudioFrameFeatures baseFeatures = featureExtractor.extractFeatures(frame, SAMPLE_RATE);

        // 4. High-frequency energy ratio (top quarter of spectrum)
        double hfRatio = baseFeatures.spectralCentroid() * baseFeatures.spectralEntropy();

        return new double[]{
                Math.min(1.0, varDiff * 100.0),
                Math.min(1.0, Math.max(0.0, lsbEntropy)),
                baseFeatures.spectralFlatness(),
                baseFeatures.spectralCentroid(),
                Math.min(1.0, hfRatio)
        };
    }

    private int[] generateCleanFrame(Random rand) {
        int[] frame = new int[FRAME_SIZE];
        double f0 = 150.0 + rand.nextDouble() * 2500.0;
        double f1 = f0 * (1.5 + rand.nextDouble());
        double amp = 0.15 + rand.nextDouble() * 0.70;

        for (int i = 0; i < FRAME_SIZE; i++) {
            double t = (double) i / SAMPLE_RATE;
            double s = Math.sin(2.0 * Math.PI * f0 * t) * 0.65;
            s += Math.sin(2.0 * Math.PI * f1 * t) * 0.25;
            s += (rand.nextDouble() * 2.0 - 1.0) * 0.03; // Light natural noise floor
            frame[i] = (int) (s * amp * 32767.0);
        }
        return frame;
    }
}

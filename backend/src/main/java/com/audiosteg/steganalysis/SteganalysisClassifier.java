package com.audiosteg.steganalysis;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.*;

/**
 * Lightweight, from-scratch Logistic Regression Steganalysis Classifier.
 * Trained at application startup on synthetically generated clean vs stego audio feature vectors.
 * Exposes detectability scores [0, 1], steganalysis resistance scores, and feature importance explanations.
 */
@Component
public class SteganalysisClassifier {

    private static final Logger log = LoggerFactory.getLogger(SteganalysisClassifier.class);

    private final SyntheticTrainingDataGenerator dataGenerator;

    private double[] weights;
    private double bias;
    private boolean trained = false;

    public SteganalysisClassifier(SyntheticTrainingDataGenerator dataGenerator) {
        this.dataGenerator = dataGenerator;
    }

    @PostConstruct
    public void init() {
        trainModel(300, 200, 0.05);
    }

    public synchronized void trainModel(int samplesPerClass, int epochs, double learningRate) {
        log.info("Generating synthetic audio training dataset ({} samples/class)...", samplesPerClass);
        List<SyntheticTrainingDataGenerator.TrainingSample> dataset = dataGenerator.generateDataset(samplesPerClass);

        int numFeatures = SyntheticTrainingDataGenerator.FEATURE_NAMES.length;
        this.weights = new double[numFeatures];
        this.bias = 0.0;

        // Gradient Descent with L2 regularization
        double lambda = 0.001;
        int m = dataset.size();

        for (int ep = 0; ep < epochs; ep++) {
            double[] dWeights = new double[numFeatures];
            double dBias = 0.0;

            for (SyntheticTrainingDataGenerator.TrainingSample sample : dataset) {
                double linear = bias;
                for (int j = 0; j < numFeatures; j++) {
                    linear += weights[j] * sample.features()[j];
                }
                double pred = sigmoid(linear);
                double error = pred - sample.label();

                for (int j = 0; j < numFeatures; j++) {
                    dWeights[j] += error * sample.features()[j];
                }
                dBias += error;
            }

            for (int j = 0; j < numFeatures; j++) {
                weights[j] -= learningRate * ((dWeights[j] / m) + lambda * weights[j]);
            }
            bias -= learningRate * (dBias / m);
        }

        this.trained = true;
        log.info("Steganalysis Logistic Regression trained successfully. Bias={}, Weights={}", bias, Arrays.toString(weights));
    }

    public double predictDetectabilityForFrame(int[] frame) {
        if (!trained) {
            return 0.5;
        }
        double[] features = dataGenerator.extractSteganalysisFeatures(frame);
        return predictDetectabilityFromFeatures(features);
    }

    public double predictDetectabilityFromFeatures(double[] features) {
        double z = bias;
        for (int i = 0; i < weights.length && i < features.length; i++) {
            z += weights[i] * features[i];
        }
        return sigmoid(z);
    }

    /**
     * Evaluates full audio stream across all frames and computes average detectability score.
     */
    public double evaluateAudioDetectability(int[] audioSamples) {
        if (audioSamples == null || audioSamples.length < SyntheticTrainingDataGenerator.FRAME_SIZE) {
            return 0.5;
        }

        int frameSize = SyntheticTrainingDataGenerator.FRAME_SIZE;
        int numFrames = audioSamples.length / frameSize;
        double sumDetectability = 0.0;

        for (int f = 0; f < numFrames; f++) {
            int start = f * frameSize;
            int[] frame = Arrays.copyOfRange(audioSamples, start, start + frameSize);
            sumDetectability += predictDetectabilityForFrame(frame);
        }

        return Math.min(1.0, Math.max(0.0, sumDetectability / numFrames));
    }

    public Map<String, Double> getFeatureImportances() {
        Map<String, Double> importances = new LinkedHashMap<>();
        if (weights == null) {
            return importances;
        }

        double sumAbs = 0.0;
        for (double w : weights) {
            sumAbs += Math.abs(w);
        }
        if (sumAbs < 1e-9) sumAbs = 1.0;

        String[] names = SyntheticTrainingDataGenerator.FEATURE_NAMES;
        for (int i = 0; i < names.length; i++) {
            double relativeImportance = (Math.abs(weights[i]) / sumAbs) * 100.0;
            importances.put(names[i], Math.round(relativeImportance * 10.0) / 10.0);
        }
        return importances;
    }

    public String generateExplanation(double rlScore, double fixedScore, Map<String, Double> importances) {
        return generateExplanation(Double.valueOf(rlScore), Double.valueOf(fixedScore), importances);
    }

    public String generateExplanation(Double rlScore, Double fixedScore, Map<String, Double> importances) {
        StringBuilder sb = new StringBuilder();

        if (rlScore != null && fixedScore != null) {
            double resistanceRL = Math.round((1.0 - rlScore) * 1000.0) / 10.0;
            double resistanceFixed = Math.round((1.0 - fixedScore) * 1000.0) / 10.0;
            sb.append(String.format("The Q-Learning agent achieved a Steganalysis Resistance Score of %.1f%% ", resistanceRL));
            sb.append(String.format("(detectability index: %.3f), compared against the fixed 1-bit LSB baseline (%.1f%% resistance, detectability index: %.3f).\n\n",
                    rlScore, resistanceFixed, fixedScore));
        } else if (rlScore != null) {
            double resistanceRL = Math.round((1.0 - rlScore) * 1000.0) / 10.0;
            sb.append(String.format("The Q-Learning agent achieved a Steganalysis Resistance Score of %.1f%% (detectability index: %.3f).\n\n",
                    resistanceRL, rlScore));
        } else if (fixedScore != null) {
            double resistanceFixed = Math.round((1.0 - fixedScore) * 1000.0) / 10.0;
            sb.append(String.format("The fixed 1-bit LSB baseline achieved a Steganalysis Resistance Score of %.1f%% (detectability index: %.3f).\n\n",
                    resistanceFixed, fixedScore));
        }

        sb.append("Acoustic Feature Discrimination Weights:\n");
        for (Map.Entry<String, Double> entry : importances.entrySet()) {
            sb.append(String.format("• %s: %.1f%% relative weight.\n",
                    entry.getKey(), entry.getValue()));
        }

        if (rlScore != null) {
            sb.append("\nPolicy Behavior Summary:\n");
            sb.append("During Q-Learning training, the agent routes payload bits toward DWT Detail sub-band coefficients in high-energy or noise-textured frames while throttling bit depth or switching to Approximation coefficients in quiet tonal segments to limit LSB entropy shifts.");
        }

        return sb.toString();
    }

    private double sigmoid(double z) {
        if (z < -40.0) return 0.0;
        if (z > 40.0) return 1.0;
        return 1.0 / (1.0 + Math.exp(-z));
    }
}

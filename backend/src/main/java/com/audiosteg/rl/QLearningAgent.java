package com.audiosteg.rl;

import com.audiosteg.dsp.features.FrameFeatureExtractor.AudioFrameFeatures;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;
import java.util.Random;
import java.util.function.Consumer;

/**
 * Tabular Q-Learning Agent that learns the optimal embedding strength (1-4 LSBs)
 * and DWT sub-band (Approximation vs Detail) per frame based on acoustic features.
 */
@Component
public class QLearningAgent {

    private final StateDiscretizer stateDiscretizer;
    private final RewardFunction rewardFunction;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final Random random = new Random();

    // Q-Table dimensions: 81 states x 8 actions
    private double[][] qTable;

    // Hyperparameters
    private double learningRate = 0.15;
    private double discountFactor = 0.85;
    private double explorationRate = 0.25;

    public QLearningAgent(StateDiscretizer stateDiscretizer, RewardFunction rewardFunction) {
        this.stateDiscretizer = stateDiscretizer;
        this.rewardFunction = rewardFunction;
        resetQTable();
    }

    public synchronized void resetQTable() {
        this.qTable = new double[StateDiscretizer.TOTAL_STATES][RLAction.TOTAL_ACTIONS];
        // Initialize Q-values with slight domain heuristic (bias towards detail band and moderate strength)
        for (int s = 0; s < StateDiscretizer.TOTAL_STATES; s++) {
            for (int a = 0; a < RLAction.TOTAL_ACTIONS; a++) {
                RLAction action = RLAction.fromId(a);
                // Detail band starts with a subtle positive bias (psychoacoustic masking)
                double bandBias = (action.band() == DwtBand.DETAIL) ? 0.2 : 0.05;
                double strengthBias = (action.strength() <= 2) ? 0.3 : 0.15;
                this.qTable[s][a] = bandBias + strengthBias;
            }
        }
    }

    /**
     * Selects an action using epsilon-greedy policy.
     * When epsilon = 0.0, acts strictly greedily (exploitation).
     */
    public RLAction selectAction(AudioFrameFeatures features, double epsilon) {
        int state = stateDiscretizer.discretize(features);
        return selectActionForState(state, epsilon);
    }

    public RLAction selectActionForState(int state, double epsilon) {
        if (random.nextDouble() < epsilon) {
            return RLAction.fromId(random.nextInt(RLAction.TOTAL_ACTIONS));
        }

        int bestAction = 0;
        double maxQ = -Double.MAX_VALUE;
        for (int a = 0; a < RLAction.TOTAL_ACTIONS; a++) {
            if (qTable[state][a] > maxQ) {
                maxQ = qTable[state][a];
                bestAction = a;
            }
        }
        return RLAction.fromId(bestAction);
    }

    public double getQValue(int state, int actionId) {
        return qTable[state][actionId];
    }

    public double getQValue(AudioFrameFeatures features, RLAction action) {
        int state = stateDiscretizer.discretize(features);
        return qTable[state][action.actionId()];
    }

    /**
     * In-memory Q-Learning training on the frame features of the uploaded audio.
     * Runs episodes over the frame sequence with decaying epsilon exploration.
     */
    public synchronized void trainOnAudioFrames(List<AudioFrameFeatures> frames, int episodes, Consumer<Double> progressCallback) {
        trainOnAudioFrames(frames, null, episodes, progressCallback);
    }

    /**
     * In-memory Q-Learning training using precomputed steganalysis detectability scores
     * per (frame, action) pair when provided.
     */
    public synchronized void trainOnAudioFrames(
            List<AudioFrameFeatures> frames,
            double[][] classifierDetectabilityMatrix,
            int episodes,
            Consumer<Double> progressCallback
    ) {
        if (frames == null || frames.isEmpty()) {
            return;
        }

        int nFrames = frames.size();
        double currentEpsilon = this.explorationRate;
        double minEpsilon = 0.02;
        double decay = Math.pow(minEpsilon / Math.max(0.01, currentEpsilon), 1.0 / Math.max(1, episodes));

        for (int ep = 0; ep < episodes; ep++) {
            for (int t = 0; t < nFrames; t++) {
                AudioFrameFeatures currFeatures = frames.get(t);
                int s = stateDiscretizer.discretize(currFeatures);

                RLAction action = selectActionForState(s, currentEpsilon);
                int a = action.actionId();

                double detectability = (classifierDetectabilityMatrix != null
                        && t < classifierDetectabilityMatrix.length
                        && a < classifierDetectabilityMatrix[t].length)
                        ? classifierDetectabilityMatrix[t][a]
                        : -1.0;

                double reward = rewardFunction.calculateReward(currFeatures, action, detectability);

                // Next state
                int nextState = (t + 1 < nFrames) ? stateDiscretizer.discretize(frames.get(t + 1)) : s;

                // Max Q for next state
                double maxNextQ = -Double.MAX_VALUE;
                for (int nextA = 0; nextA < RLAction.TOTAL_ACTIONS; nextA++) {
                    if (qTable[nextState][nextA] > maxNextQ) {
                        maxNextQ = qTable[nextState][nextA];
                    }
                }

                // Bellman update: Q(s, a) = Q(s, a) + alpha * [reward + gamma * max(Q(s', a')) - Q(s, a)]
                qTable[s][a] += learningRate * (reward + (discountFactor * maxNextQ) - qTable[s][a]);
            }

            currentEpsilon = Math.max(minEpsilon, currentEpsilon * decay);

            if (progressCallback != null && (ep % 5 == 0 || ep == episodes - 1)) {
                progressCallback.accept((double) (ep + 1) / episodes);
            }
        }
    }

    /**
     * Serializes current Q-table to JSON string.
     */
    public synchronized String serializeQTable() {
        try {
            return objectMapper.writeValueAsString(qTable);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to serialize Q-Table: " + e.getMessage(), e);
        }
    }

    /**
     * Deserializes Q-table from JSON string.
     */
    public synchronized void deserializeQTable(String json) {
        try {
            this.qTable = objectMapper.readValue(json, double[][].class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to deserialize Q-Table: " + e.getMessage(), e);
        }
    }

    public double[][] getRawQTable() {
        return qTable;
    }
}

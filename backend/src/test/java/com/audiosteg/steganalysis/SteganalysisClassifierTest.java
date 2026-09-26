package com.audiosteg.steganalysis;

import com.audiosteg.dsp.features.FrameFeatureExtractor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

public class SteganalysisClassifierTest {

    private SteganalysisClassifier classifier;

    @BeforeEach
    void setUp() {
        FrameFeatureExtractor extractor = new FrameFeatureExtractor();
        SyntheticTrainingDataGenerator generator = new SyntheticTrainingDataGenerator(extractor);
        classifier = new SteganalysisClassifier(generator);
        classifier.init();
    }

    @Test
    void testClassifierTrainedAndGeneratesValidProbabilities() {
        int[] dummyFrame = new int[SyntheticTrainingDataGenerator.FRAME_SIZE];
        for (int i = 0; i < dummyFrame.length; i++) {
            dummyFrame[i] = (i % 2 == 0) ? 1000 : -1000;
        }

        double score = classifier.predictDetectabilityForFrame(dummyFrame);
        assertTrue(score >= 0.0 && score <= 1.0, "Detectability score must be a probability in [0, 1]");
    }

    @Test
    void testFeatureImportancesAndExplainability() {
        Map<String, Double> importances = classifier.getFeatureImportances();
        assertNotNull(importances);
        assertEquals(SyntheticTrainingDataGenerator.FEATURE_NAMES.length, importances.size());

        double sum = 0.0;
        for (double val : importances.values()) {
            sum += val;
        }
        assertEquals(100.0, sum, 1.0, "Relative feature importances must sum to approximately 100%");

        String explanation = classifier.generateExplanation(0.22, 0.48, importances);
        assertNotNull(explanation);
        assertTrue(explanation.contains("Steganalysis Resistance Score"));
        assertTrue(explanation.contains("Q-Learning"));
    }
}

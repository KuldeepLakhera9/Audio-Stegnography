package com.audiosteg.dsp.features;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

public class FrameFeatureExtractorTest {

    private FrameFeatureExtractor extractor;

    @BeforeEach
    void setUp() {
        extractor = new FrameFeatureExtractor();
    }

    @Test
    void testExtractFeaturesOnSineWave() {
        int sampleRate = 44100;
        int frameSize = 1024;
        int[] frame = new int[frameSize];

        for (int i = 0; i < frameSize; i++) {
            double v = Math.sin(2.0 * Math.PI * 1000.0 * i / sampleRate);
            frame[i] = (int) (v * 20000);
        }

        FrameFeatureExtractor.AudioFrameFeatures features = extractor.extractFeatures(frame, sampleRate);
        assertNotNull(features);

        // Sine wave RMS should be around 20000 / (sqrt(2) * 32768) ~= 0.43
        assertTrue(features.rmsEnergy() > 0.2 && features.rmsEnergy() < 0.6, "RMS should match sine wave amplitude");

        // Centroid around 1000Hz / (44100/2) ~= 0.045
        assertTrue(features.spectralCentroid() > 0.01 && features.spectralCentroid() < 0.15, "Centroid should be near 1000Hz");

        // Sine wave is tonal, so spectral flatness should be close to 0 (far less than white noise)
        assertTrue(features.spectralFlatness() < 0.25, "Sine wave flatness should be low (tonal)");

        // Spectral entropy should be bounded between 0 and 1
        assertTrue(features.spectralEntropy() >= 0.0 && features.spectralEntropy() <= 1.0);
    }

    @Test
    void testExtractFeaturesOnSilence() {
        int[] frame = new int[512]; // All zeros
        FrameFeatureExtractor.AudioFrameFeatures features = extractor.extractFeatures(frame, 44100);

        assertEquals(0.0, features.rmsEnergy());
        assertEquals(0.0, features.zeroCrossingRate());
    }
}

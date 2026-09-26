package com.audiosteg.dsp.embedding;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.*;

public class FixedLsbBaselineEmbedderTest {

    private FixedLsbBaselineEmbedder embedder;

    @BeforeEach
    void setUp() {
        embedder = new FixedLsbBaselineEmbedder();
    }

    @Test
    void testBaselineEmbedExtractBitPerfectTextPayload() {
        int sampleCount = 8000;
        int[] coverSamples = new int[sampleCount];
        Random rand = new Random(42);
        for (int i = 0; i < sampleCount; i++) {
            coverSamples[i] = rand.nextInt(30000) - 15000;
        }

        byte[] secret = "Final Year B.Tech Intelligent Audio Steganography Project".getBytes(StandardCharsets.UTF_8);

        int[] stegoSamples = embedder.embed(coverSamples, secret);
        assertNotNull(stegoSamples);
        assertEquals(coverSamples.length, stegoSamples.length);

        byte[] extracted = embedder.extract(stegoSamples);
        assertArrayEquals(secret, extracted, "Extracted secret must match original secret byte-for-byte");
        assertEquals("Final Year B.Tech Intelligent Audio Steganography Project", new String(extracted, StandardCharsets.UTF_8));
    }

    @Test
    void testBaselineEmbedExtractRandomBinaryPayload() {
        int sampleCount = 16000;
        int[] coverSamples = new int[sampleCount];
        Random rand = new Random(101);
        for (int i = 0; i < sampleCount; i++) {
            coverSamples[i] = rand.nextInt(40000) - 20000;
        }

        byte[] secret = new byte[256];
        rand.nextBytes(secret);

        int[] stegoSamples = embedder.embed(coverSamples, secret);
        byte[] extracted = embedder.extract(stegoSamples);

        assertArrayEquals(secret, extracted);
    }

    @Test
    void testCapacityCheckThrowsWhenAudioTooShort() {
        int[] coverSamples = new int[100]; // Can only hold 100 bits (~12 bytes total)
        byte[] secret = new byte[200]; // Needs > 1600 bits

        assertThrows(IllegalArgumentException.class, () -> {
            embedder.embed(coverSamples, secret);
        });
    }
}

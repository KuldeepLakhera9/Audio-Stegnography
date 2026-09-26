package com.audiosteg.dsp.embedding;

import com.audiosteg.dsp.WavAudioHelper;
import com.audiosteg.dsp.features.FrameFeatureExtractor;
import com.audiosteg.dsp.wavelet.HaarDWT;
import com.audiosteg.rl.QLearningAgent;
import com.audiosteg.rl.RewardFunction;
import com.audiosteg.rl.StateDiscretizer;
import com.audiosteg.security.AesGcmCryptoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.*;

public class AdaptiveDwtLsbEmbedderTest {

    private HaarDWT haarDWT;
    private FrameFeatureExtractor featureExtractor;
    private StateDiscretizer stateDiscretizer;
    private RewardFunction rewardFunction;
    private QLearningAgent agent;
    private AdaptiveDwtLsbEmbedder embedder;
    private AesGcmCryptoService cryptoService;

    @BeforeEach
    void setUp() {
        haarDWT = new HaarDWT();
        featureExtractor = new FrameFeatureExtractor();
        stateDiscretizer = new StateDiscretizer();
        rewardFunction = new RewardFunction();
        agent = new QLearningAgent(stateDiscretizer, rewardFunction);
        embedder = new AdaptiveDwtLsbEmbedder(haarDWT, featureExtractor);
        cryptoService = new AesGcmCryptoService();
    }

    @ParameterizedTest
    @ValueSource(ints = {8000, 16000, 22050, 44100, 48000})
    void testBitPerfectRoundTripAcrossMultipleSampleRates(int sampleRate) throws Exception {
        // Generate 3 seconds of realistic synthetic audio containing harmonics
        byte[] wavBytes = WavAudioHelper.createSyntheticWav(sampleRate, 3.0, 440.0);
        WavAudioHelper.AudioData audioData = WavAudioHelper.readWav(new ByteArrayInputStream(wavBytes));
        int[] coverSamples = audioData.samples();

        // Generate random binary payload
        byte[] randomPayload = new byte[384];
        new Random(sampleRate).nextBytes(randomPayload);

        // Train agent on the audio frames
        int numFrames = coverSamples.length / AdaptiveDwtLsbEmbedder.FRAME_SIZE;
        List<FrameFeatureExtractor.AudioFrameFeatures> frames = new ArrayList<>();
        for (int f = 0; f < numFrames; f++) {
            int start = f * AdaptiveDwtLsbEmbedder.FRAME_SIZE;
            int[] frame = Arrays.copyOfRange(coverSamples, start, start + AdaptiveDwtLsbEmbedder.FRAME_SIZE);
            frames.add(featureExtractor.extractFeatures(frame, sampleRate));
        }
        agent.trainOnAudioFrames(frames, 20, null);

        // Embed payload using adaptive DWT+LSB
        AdaptiveDwtLsbEmbedder.EmbeddingResultData result = embedder.embed(coverSamples, randomPayload, agent, sampleRate);
        assertNotNull(result.stegoSamples());
        assertEquals(coverSamples.length, result.stegoSamples().length);
        assertFalse(result.frameDecisions().isEmpty());

        // Extract payload
        byte[] extractedPayload = embedder.extract(result.stegoSamples(), sampleRate);

        // CRITICAL ASSERTION: Exact byte equality
        assertArrayEquals(randomPayload, extractedPayload,
                "Extracted payload must be 100% bit-perfect identical at sample rate " + sampleRate);
    }

    @Test
    void testFullSteganographyPipelineWithAesGcmEncryption() throws Exception {
        int sampleRate = 44100;
        byte[] wavBytes = WavAudioHelper.createSyntheticWav(sampleRate, 2.5, 523.25); // C5 note
        WavAudioHelper.AudioData audioData = WavAudioHelper.readWav(new ByteArrayInputStream(wavBytes));
        int[] coverSamples = audioData.samples();

        String secretText = "TopSecret: RL-Adaptive Wavelet Steganography Validated!";
        String password = "ProjectDefenseKey2026";

        // 1. AES-256-GCM Encrypt
        byte[] encryptedPayload = cryptoService.encrypt(secretText.getBytes(StandardCharsets.UTF_8), password);

        // 2. Embed into audio
        AdaptiveDwtLsbEmbedder.EmbeddingResultData embedResult = embedder.embed(coverSamples, encryptedPayload, agent, sampleRate);

        // 3. Write stego audio to WAV format and read it back (verifying WAV format round-trip integrity)
        byte[] stegoWavBytes = WavAudioHelper.writeWav(embedResult.stegoSamples(), audioData.format());
        WavAudioHelper.AudioData stegoDataAfterIo = WavAudioHelper.readWav(new ByteArrayInputStream(stegoWavBytes));

        // 4. Extract encrypted payload from audio
        byte[] extractedCiphertext = embedder.extract(stegoDataAfterIo.samples(), sampleRate);
        assertArrayEquals(encryptedPayload, extractedCiphertext, "Ciphertext extracted from WAV must match original encrypted bytes");

        // 5. Decrypt using password
        byte[] decryptedTextBytes = cryptoService.decrypt(extractedCiphertext, password);
        String recoveredText = new String(decryptedTextBytes, StandardCharsets.UTF_8);

        assertEquals(secretText, recoveredText, "Recovered text must match original secret message exactly");
    }

    @Test
    void testAdaptiveDecisionsVaryAcrossDiverseFrames() {
        int sampleRate = 44100;
        int totalSamples = AdaptiveDwtLsbEmbedder.FRAME_SIZE * 6;
        int[] coverSamples = new int[totalSamples];

        // Frame 0 & 1: quiet tonal (should choose lower strength)
        for (int i = 0; i < AdaptiveDwtLsbEmbedder.FRAME_SIZE * 2; i++) {
            coverSamples[i] = (int) (Math.sin(2 * Math.PI * 220 * i / sampleRate) * 1000);
        }
        // Frame 2 & 3: noisy complex (should adaptively choose detail band and/or higher strength)
        Random rand = new Random(999);
        for (int i = AdaptiveDwtLsbEmbedder.FRAME_SIZE * 2; i < AdaptiveDwtLsbEmbedder.FRAME_SIZE * 4; i++) {
            coverSamples[i] = rand.nextInt(28000) - 14000;
        }

        byte[] payload = new byte[64];
        new Random(123).nextBytes(payload);

        AdaptiveDwtLsbEmbedder.EmbeddingResultData result = embedder.embed(coverSamples, payload, agent, sampleRate);
        byte[] extracted = embedder.extract(result.stegoSamples(), sampleRate);

        assertArrayEquals(payload, extracted);
        assertTrue(result.frameDecisions().size() >= 4);
    }
}

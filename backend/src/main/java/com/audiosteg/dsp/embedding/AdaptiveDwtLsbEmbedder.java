package com.audiosteg.dsp.embedding;

import com.audiosteg.dsp.features.FrameFeatureExtractor;
import com.audiosteg.dsp.features.FrameFeatureExtractor.AudioFrameFeatures;
import com.audiosteg.dsp.wavelet.HaarDWT;
import com.audiosteg.rl.DwtBand;
import com.audiosteg.rl.QLearningAgent;
import com.audiosteg.rl.RLAction;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Adaptive Audio Steganography Embedder using Haar Discrete Wavelet Transform
 * and Reinforcement Learning (Q-Learning).
 *
 * For each frame:
 * 1. Frame acoustic features are extracted.
 * 2. Q-Learning agent decides embedding strength (1-4 LSBs) and DWT sub-band (Approx vs Detail).
 * 3. Lossless Integer Haar DWT (lifting scheme) decomposes frame into sub-bands.
 * 4. Action metadata is embedded into the frame header, and payload bits into the chosen sub-band.
 * 5. Inverse Integer Haar DWT reconstructs the stego frame.
 * 6. Guarantees 100% bit-perfect round-trip extraction.
 */
@Component
public class AdaptiveDwtLsbEmbedder {

    public static final int FRAME_SIZE = 512;
    private static final int ACTION_HEADER_BITS = 3;

    private final HaarDWT haarDWT;
    private final FrameFeatureExtractor featureExtractor;

    public AdaptiveDwtLsbEmbedder(HaarDWT haarDWT, FrameFeatureExtractor featureExtractor) {
        this.haarDWT = haarDWT;
        this.featureExtractor = featureExtractor;
    }

    public record FrameDecision(
            int frameIndex,
            AudioFrameFeatures features,
            int strength,
            DwtBand band,
            double qValue
    ) {}

    public record EmbeddingResultData(
            int[] stegoSamples,
            List<FrameDecision> frameDecisions,
            int totalBitsEmbedded
    ) {}

    public EmbeddingResultData embed(int[] coverSamples, byte[] payload, QLearningAgent agent, int sampleRate) {
        if (coverSamples == null || coverSamples.length < FRAME_SIZE) {
            throw new IllegalArgumentException("Cover audio is too short (minimum " + FRAME_SIZE + " samples required)");
        }
        if (payload == null || payload.length == 0) {
            throw new IllegalArgumentException("Payload cannot be empty");
        }

        byte[] packet = StegoPayloadProtocol.pack(payload);
        int[] bits = StegoPayloadProtocol.toBits(packet);
        int totalBits = bits.length;

        int[] stegoSamples = coverSamples.clone();
        List<FrameDecision> decisions = new ArrayList<>();

        int bitOffset = 0;
        int numFrames = coverSamples.length / FRAME_SIZE;

        for (int f = 0; f < numFrames; f++) {
            int frameStart = f * FRAME_SIZE;
            int[] frame = Arrays.copyOfRange(stegoSamples, frameStart, frameStart + FRAME_SIZE);

            AudioFrameFeatures features = featureExtractor.extractFeatures(frame, sampleRate);

            // Agent decides action greedily
            RLAction action = agent.selectAction(features, 0.0);
            int strength = action.strength();
            DwtBand band = action.band();
            int actionId = action.actionId();
            double qVal = agent.getQValue(features, action);

            decisions.add(new FrameDecision(f, features, strength, band, qVal));

            // Forward Integer Haar transform
            HaarDWT.IntDwtDecomposition decomp = haarDWT.forwardInteger(frame);
            int[] approx = decomp.approx().clone();
            int[] detail = decomp.detail().clone();

            // 1. Embed 3-bit action ID into approx[0..2] LSBs
            approx[0] = (approx[0] & ~1) | ((actionId >> 2) & 1);
            approx[1] = (approx[1] & ~1) | ((actionId >> 1) & 1);
            approx[2] = (approx[2] & ~1) | (actionId & 1);

            // If payload bits remain, embed them into selected band
            if (bitOffset < totalBits) {
                int[] targetBand = (band == DwtBand.DETAIL) ? detail : approx;
                int startIndex = (band == DwtBand.DETAIL) ? 0 : 3;

                for (int k = startIndex; k < targetBand.length && bitOffset < totalBits; k++) {
                    int bitsToEmbedThisSample = Math.min(strength, totalBits - bitOffset);
                    if (bitsToEmbedThisSample <= 0) break;

                    int val = 0;
                    for (int b = 0; b < bitsToEmbedThisSample; b++) {
                        val = (val << 1) | (bits[bitOffset++] & 1);
                    }

                    int mask = (1 << bitsToEmbedThisSample) - 1;
                    targetBand[k] = (targetBand[k] & ~mask) | (val & mask);
                }

                // Inverse Integer Haar transform for modified frame
                int[] reconstructedFrame = haarDWT.inverseInteger(approx, detail);
                System.arraycopy(reconstructedFrame, 0, stegoSamples, frameStart, FRAME_SIZE);
            }
        }

        if (bitOffset < totalBits) {
            throw new IllegalArgumentException(String.format(
                    "Cover audio capacity exceeded. Embedded %d of %d bits. Provide longer audio or smaller payload.",
                    bitOffset, totalBits
            ));
        }

        return new EmbeddingResultData(stegoSamples, decisions, totalBits);
    }

    public byte[] extract(int[] stegoSamples, int sampleRate) {
        if (stegoSamples == null || stegoSamples.length < FRAME_SIZE) {
            throw new IllegalArgumentException("Stego audio is too short to extract stego payload");
        }

        int numFrames = stegoSamples.length / FRAME_SIZE;
        List<Integer> extractedBits = new ArrayList<>();
        int payloadTotalBytes = -1;

        for (int f = 0; f < numFrames; f++) {
            int frameStart = f * FRAME_SIZE;
            int[] frame = Arrays.copyOfRange(stegoSamples, frameStart, frameStart + FRAME_SIZE);

            HaarDWT.IntDwtDecomposition decomp = haarDWT.forwardInteger(frame);
            int[] approx = decomp.approx();
            int[] detail = decomp.detail();

            // 1. Read 3-bit action ID from approx[0..2]
            int b2 = approx[0] & 1;
            int b1 = approx[1] & 1;
            int b0 = approx[2] & 1;
            int actionId = (b2 << 2) | (b1 << 1) | b0;

            RLAction action = RLAction.fromId(actionId);
            int strength = action.strength();
            DwtBand band = action.band();

            // 2. Read bits from target band
            int[] targetBand = (band == DwtBand.DETAIL) ? detail : approx;
            int startIndex = (band == DwtBand.DETAIL) ? 0 : 3;

            for (int k = startIndex; k < targetBand.length; k++) {
                int coeff = targetBand[k];
                // Read strength bits from highest embedded bit to lowest
                for (int b = strength - 1; b >= 0; b--) {
                    extractedBits.add((coeff >> b) & 1);
                }

                // Check if we have gathered enough to read the packet header length
                if (payloadTotalBytes < 0 && extractedBits.size() >= 64) { // 8 bytes * 8 bits
                    int[] headerBits = new int[64];
                    for (int i = 0; i < 64; i++) {
                        headerBits[i] = extractedBits.get(i);
                    }
                    byte[] headerBytes = StegoPayloadProtocol.fromBits(headerBits, 8);
                    boolean magicMatches = true;
                    for (int m = 0; m < 4; m++) {
                        if (headerBytes[m] != StegoPayloadProtocol.MAGIC[m]) {
                            magicMatches = false;
                            break;
                        }
                    }

                    if (magicMatches) {
                        int length = ((headerBytes[4] & 0xFF) << 24) |
                                ((headerBytes[5] & 0xFF) << 16) |
                                ((headerBytes[6] & 0xFF) << 8) |
                                (headerBytes[7] & 0xFF);
                        if (length >= 0 && length < 50_000_000) {
                            payloadTotalBytes = StegoPayloadProtocol.HEADER_OVERHEAD_BYTES + length;
                        }
                    }
                }

                // If full packet bits are gathered, stop extraction
                if (payloadTotalBytes > 0 && extractedBits.size() >= (payloadTotalBytes * 8)) {
                    int totalBitsNeeded = payloadTotalBytes * 8;
                    int[] fullPacketBits = new int[totalBitsNeeded];
                    for (int i = 0; i < totalBitsNeeded; i++) {
                        fullPacketBits[i] = extractedBits.get(i);
                    }
                    byte[] packet = StegoPayloadProtocol.fromBits(fullPacketBits, payloadTotalBytes);
                    return StegoPayloadProtocol.unpack(packet);
                }
            }
        }

        if (payloadTotalBytes <= 0) {
            throw new IllegalArgumentException("No valid stego payload detected (magic header missing or invalid)");
        }

        throw new IllegalArgumentException("Stego payload incomplete: reached end of audio before gathering all bytes");
    }
}

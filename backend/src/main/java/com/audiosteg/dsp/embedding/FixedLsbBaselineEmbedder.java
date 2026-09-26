package com.audiosteg.dsp.embedding;

import org.springframework.stereotype.Component;

import java.util.Arrays;

/**
 * Baseline steganography embedder using fixed 1-bit LSB replacement directly
 * in the time-domain audio samples (no DWT, no RL adaptation).
 * Serves as an honest benchmark comparison.
 */
@Component
public class FixedLsbBaselineEmbedder {

    public int[] embed(int[] coverSamples, byte[] payload) {
        if (coverSamples == null || coverSamples.length == 0) {
            throw new IllegalArgumentException("Cover samples cannot be empty");
        }
        if (payload == null || payload.length == 0) {
            throw new IllegalArgumentException("Payload cannot be empty");
        }

        byte[] packet = StegoPayloadProtocol.pack(payload);
        int[] bits = StegoPayloadProtocol.toBits(packet);

        if (bits.length > coverSamples.length) {
            throw new IllegalArgumentException(String.format(
                    "Cover audio too short for baseline 1-bit LSB. Capacity: %d bits (%d bytes), required: %d bits (%d bytes)",
                    coverSamples.length, coverSamples.length / 8, bits.length, packet.length
            ));
        }

        int[] stegoSamples = coverSamples.clone();
        for (int i = 0; i < bits.length; i++) {
            stegoSamples[i] = (stegoSamples[i] & ~1) | (bits[i] & 1);
        }

        return stegoSamples;
    }

    public byte[] extract(int[] stegoSamples) {
        if (stegoSamples == null || stegoSamples.length < StegoPayloadProtocol.HEADER_OVERHEAD_BYTES * 8) {
            throw new IllegalArgumentException("Stego audio is too short to contain stego payload");
        }

        // 1. Read header (MAGIC: 4 bytes + LENGTH: 4 bytes = 8 bytes = 64 bits)
        int headerBytesCount = 8;
        int headerBitsCount = headerBytesCount * 8;
        int[] headerBits = new int[headerBitsCount];
        for (int i = 0; i < headerBitsCount; i++) {
            headerBits[i] = stegoSamples[i] & 1;
        }

        byte[] headerBytes = StegoPayloadProtocol.fromBits(headerBits, headerBytesCount);
        for (int i = 0; i < 4; i++) {
            if (headerBytes[i] != StegoPayloadProtocol.MAGIC[i]) {
                throw new IllegalArgumentException("No baseline stego payload found: magic marker mismatch");
            }
        }

        int length = ((headerBytes[4] & 0xFF) << 24) |
                ((headerBytes[5] & 0xFF) << 16) |
                ((headerBytes[6] & 0xFF) << 8) |
                (headerBytes[7] & 0xFF);

        int totalPacketBytes = StegoPayloadProtocol.HEADER_OVERHEAD_BYTES + length;
        int totalBitsRequired = totalPacketBytes * 8;

        if (totalBitsRequired > stegoSamples.length) {
            throw new IllegalArgumentException("Corrupted stego header: declared payload length exceeds sample count");
        }

        int[] allBits = new int[totalBitsRequired];
        for (int i = 0; i < totalBitsRequired; i++) {
            allBits[i] = stegoSamples[i] & 1;
        }

        byte[] packet = StegoPayloadProtocol.fromBits(allBits, totalPacketBytes);
        return StegoPayloadProtocol.unpack(packet);
    }
}

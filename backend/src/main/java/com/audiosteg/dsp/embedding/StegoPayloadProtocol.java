package com.audiosteg.dsp.embedding;

import java.nio.ByteBuffer;
import java.util.zip.CRC32;

/**
 * Protocol wrapper for embedding and extracting binary payload packets.
 * Format:
 * [4 bytes MAGIC "STEG"] [4 bytes Length (L)] [L bytes Payload] [4 bytes CRC32]
 */
public class StegoPayloadProtocol {

    public static final byte[] MAGIC = new byte[]{'S', 'T', 'E', 'G'};
    public static final int HEADER_OVERHEAD_BYTES = 4 + 4 + 4; // MAGIC + LEN + CRC32

    public static byte[] pack(byte[] payload) {
        if (payload == null) {
            throw new IllegalArgumentException("Payload cannot be null");
        }
        CRC32 crc = new CRC32();
        crc.update(payload);
        long crcValue = crc.getValue();

        ByteBuffer bb = ByteBuffer.allocate(HEADER_OVERHEAD_BYTES + payload.length);
        bb.put(MAGIC);
        bb.putInt(payload.length);
        bb.put(payload);
        bb.putInt((int) crcValue);

        return bb.array();
    }

    public static byte[] unpack(byte[] packet) {
        if (packet == null || packet.length < HEADER_OVERHEAD_BYTES) {
            throw new IllegalArgumentException("Invalid packet data: too short");
        }
        ByteBuffer bb = ByteBuffer.wrap(packet);

        byte[] magic = new byte[4];
        bb.get(magic);
        for (int i = 0; i < 4; i++) {
            if (magic[i] != MAGIC[i]) {
                throw new IllegalArgumentException("Invalid stego magic marker: corrupted or missing payload");
            }
        }

        int length = bb.getInt();
        if (length < 0 || length > (packet.length - HEADER_OVERHEAD_BYTES)) {
            throw new IllegalArgumentException("Invalid packet length descriptor: " + length);
        }

        byte[] payload = new byte[length];
        bb.get(payload);

        int expectedCrc = bb.getInt();
        CRC32 crc = new CRC32();
        crc.update(payload);
        int computedCrc = (int) crc.getValue();

        if (expectedCrc != computedCrc) {
            throw new IllegalStateException("Stego payload CRC32 checksum mismatch: corrupted data");
        }

        return payload;
    }

    public static int[] toBits(byte[] bytes) {
        int totalBits = bytes.length * 8;
        int[] bits = new int[totalBits];
        for (int i = 0; i < bytes.length; i++) {
            int b = bytes[i] & 0xFF;
            for (int bit = 7; bit >= 0; bit--) {
                bits[i * 8 + (7 - bit)] = (b >> bit) & 1;
            }
        }
        return bits;
    }

    public static byte[] fromBits(int[] bits, int byteCount) {
        byte[] bytes = new byte[byteCount];
        int bitIdx = 0;
        for (int i = 0; i < byteCount; i++) {
            int b = 0;
            for (int bit = 7; bit >= 0; bit--) {
                if (bitIdx < bits.length) {
                    b |= (bits[bitIdx++] & 1) << bit;
                }
            }
            bytes[i] = (byte) b;
        }
        return bytes;
    }
}

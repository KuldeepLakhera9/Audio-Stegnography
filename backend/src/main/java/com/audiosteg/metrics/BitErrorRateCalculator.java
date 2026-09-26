package com.audiosteg.metrics;

import org.springframework.stereotype.Component;

/**
 * Calculates Bit Error Rate (BER) between original secret bit sequence and extracted sequence.
 * Range: [0.0, 1.0], where 0.0 denotes 100% bit-perfect recovery.
 */
@Component
public class BitErrorRateCalculator {

    public double calculateBer(byte[] original, byte[] extracted) {
        if (original == null || original.length == 0) {
            return (extracted == null || extracted.length == 0) ? 0.0 : 1.0;
        }
        if (extracted == null || extracted.length == 0) {
            return 1.0;
        }

        int minLen = Math.min(original.length, extracted.length);
        int maxLen = Math.max(original.length, extracted.length);

        long bitErrors = 0;
        long totalBits = (long) maxLen * 8;

        for (int i = 0; i < minLen; i++) {
            int xor = (original[i] ^ extracted[i]) & 0xFF;
            bitErrors += Integer.bitCount(xor);
        }

        // Any missing or extra bytes are treated as all bit errors
        if (maxLen > minLen) {
            bitErrors += (long) (maxLen - minLen) * 8;
        }

        return (double) bitErrors / (double) totalBits;
    }

    public double calculateBerBits(int[] originalBits, int[] extractedBits) {
        if (originalBits == null || originalBits.length == 0) {
            return (extractedBits == null || extractedBits.length == 0) ? 0.0 : 1.0;
        }
        if (extractedBits == null || extractedBits.length == 0) {
            return 1.0;
        }

        int minLen = Math.min(originalBits.length, extractedBits.length);
        int maxLen = Math.max(originalBits.length, extractedBits.length);
        long bitErrors = 0;

        for (int i = 0; i < minLen; i++) {
            if ((originalBits[i] & 1) != (extractedBits[i] & 1)) {
                bitErrors++;
            }
        }
        bitErrors += (maxLen - minLen);

        return (double) bitErrors / (double) maxLen;
    }
}

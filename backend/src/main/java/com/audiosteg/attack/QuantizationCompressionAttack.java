package com.audiosteg.attack;

import org.springframework.stereotype.Component;

/**
 * Quantization-based lossy compression proxy attack.
 *
 * NOTE & ARCHITECTURAL RATIONALE:
 * Standard Java runtimes and the Java Sound API (javax.sound.sampled) do not bundle
 * a native MP3 or AAC perceptual lossy audio codec encoder out-of-the-box.
 * This class serves as a deterministic, mathematically transparent stand-in proxy for
 * perceptual lossy quantization compression. It quantizes 16-bit linear PCM audio into
 * a reduced bit-depth representation (e.g., 8-bit or 10-bit uniform quantization bins)
 * and reconstructs it back to 16-bit PCM, simulating the severe quantization noise
 * introduced by lossy sub-band psychoacoustic codecs.
 */
@Component
public class QuantizationCompressionAttack implements AudioAttack {

    private final int targetBitDepth;

    public QuantizationCompressionAttack() {
        this(8); // Requantize down to 8-bit resolution (256 discrete levels)
    }

    public QuantizationCompressionAttack(int targetBitDepth) {
        this.targetBitDepth = targetBitDepth;
    }

    @Override
    public String getAttackName() {
        return "Quantization Compression Proxy (" + targetBitDepth + "-bit MP3 stand-in)";
    }

    @Override
    public int[] apply(int[] samples, int sampleRate) {
        if (samples == null) return new int[0];
        int[] attacked = new int[samples.length];

        int shift = 16 - targetBitDepth;
        int halfStep = (1 << (shift - 1));

        for (int i = 0; i < samples.length; i++) {
            // Quantize to reduced bit-depth and re-expand with mid-tread rounding
            int quantized = samples[i] >> shift;
            int restored = (quantized << shift) + halfStep;
            attacked[i] = Math.max(-32768, Math.min(32767, restored));
        }

        return attacked;
    }
}

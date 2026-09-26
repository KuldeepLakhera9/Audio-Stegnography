package com.audiosteg.attack;

import org.springframework.stereotype.Component;

import java.util.Random;

/**
 * Simulates additive Gaussian white noise (AWGN) channel degradation.
 */
@Component
public class NoiseAttack implements AudioAttack {

    private final double noiseStdDev;

    public NoiseAttack() {
        this(12.0); // Default subtle noise floor (standard deviation 12 in 16-bit integer scale)
    }

    public NoiseAttack(double noiseStdDev) {
        this.noiseStdDev = noiseStdDev;
    }

    @Override
    public String getAttackName() {
        return "Additive Gaussian Noise (AWGN)";
    }

    @Override
    public int[] apply(int[] samples, int sampleRate) {
        if (samples == null) return new int[0];
        int[] attacked = new int[samples.length];
        Random rand = new Random(42);

        for (int i = 0; i < samples.length; i++) {
            double noise = rand.nextGaussian() * noiseStdDev;
            int val = (int) Math.round(samples[i] + noise);
            attacked[i] = Math.max(-32768, Math.min(32767, val));
        }

        return attacked;
    }
}

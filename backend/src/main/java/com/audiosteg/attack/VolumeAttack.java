package com.audiosteg.attack;

import org.springframework.stereotype.Component;

/**
 * Simulates amplitude scaling / volume change attack (e.g. gain adjustment by +10% or -15%).
 */
@Component
public class VolumeAttack implements AudioAttack {

    private final double scaleFactor;

    public VolumeAttack() {
        this(0.90); // 10% volume reduction
    }

    public VolumeAttack(double scaleFactor) {
        this.scaleFactor = scaleFactor;
    }

    @Override
    public String getAttackName() {
        return "Volume Scaling (" + (int)(scaleFactor * 100) + "%)";
    }

    @Override
    public int[] apply(int[] samples, int sampleRate) {
        if (samples == null) return new int[0];
        int[] attacked = new int[samples.length];

        for (int i = 0; i < samples.length; i++) {
            int val = (int) Math.round(samples[i] * scaleFactor);
            attacked[i] = Math.max(-32768, Math.min(32767, val));
        }

        return attacked;
    }
}

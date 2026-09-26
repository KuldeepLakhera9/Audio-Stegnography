package com.audiosteg.attack;

import org.springframework.stereotype.Component;

import java.util.Random;

/**
 * Simulates temporal packet-loss or cropping attack:
 * Sets a small percentage of samples in the middle or random window to silence/zero.
 */
@Component
public class CropAttack implements AudioAttack {

    private final double cropPercentage;

    public CropAttack() {
        this(0.03); // 3% sample drop/silence window
    }

    public CropAttack(double cropPercentage) {
        this.cropPercentage = cropPercentage;
    }

    @Override
    public String getAttackName() {
        return "Audio Cropping / Packet Loss";
    }

    @Override
    public int[] apply(int[] samples, int sampleRate) {
        if (samples == null || samples.length == 0) return samples;
        int[] attacked = samples.clone();

        int cropLen = (int) (samples.length * cropPercentage);
        if (cropLen <= 0) cropLen = 1;

        // Zero out a window towards the second half of the track
        int start = Math.max(0, samples.length / 2);
        int end = Math.min(samples.length, start + cropLen);

        for (int i = start; i < end; i++) {
            attacked[i] = 0;
        }

        return attacked;
    }
}

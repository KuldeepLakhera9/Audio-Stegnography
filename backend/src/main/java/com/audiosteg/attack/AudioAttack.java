package com.audiosteg.attack;

/**
 * Interface for audio signal attacks to evaluate steganographic robustness and survivability.
 */
public interface AudioAttack {
    String getAttackName();
    int[] apply(int[] samples, int sampleRate);
}

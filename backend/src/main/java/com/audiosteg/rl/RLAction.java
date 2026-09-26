package com.audiosteg.rl;

/**
 * Representation of an RL decision for an audio frame:
 * actionId in [0..7]:
 * - strength: 1, 2, 3, or 4 LSBs
 * - band: APPROXIMATION (0) or DETAIL (1)
 */
public record RLAction(int actionId, int strength, DwtBand band) {

    public static final int TOTAL_ACTIONS = 8;

    public static RLAction fromId(int actionId) {
        if (actionId < 0 || actionId >= TOTAL_ACTIONS) {
            throw new IllegalArgumentException("Action ID must be between 0 and " + (TOTAL_ACTIONS - 1));
        }
        int strength = (actionId / 2) + 1;
        DwtBand band = (actionId % 2 == 1) ? DwtBand.DETAIL : DwtBand.APPROXIMATION;
        return new RLAction(actionId, strength, band);
    }

    public static RLAction fromParams(int strength, DwtBand band) {
        if (strength < 1 || strength > 4) {
            throw new IllegalArgumentException("Strength must be between 1 and 4 LSBs");
        }
        int actionId = (strength - 1) * 2 + (band == DwtBand.DETAIL ? 1 : 0);
        return new RLAction(actionId, strength, band);
    }
}

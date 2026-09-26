package com.audiosteg.dto;

import java.util.Map;

public record ExplainabilityResponse(
        String jobId,
        Double rlSteganalysisScore,
        Double fixedSteganalysisScore,
        Double rlResistanceScore,
        Double fixedResistanceScore,
        Map<String, Double> featureImportances,
        String naturalLanguageSummary,
        PolicyDistribution policyDistribution
) {
    public record PolicyDistribution(
            double percentDetailBand,
            double percentApproxBand,
            double avgStrengthQuietFrames,
            double avgStrengthNoisyFrames,
            double overallAvgStrength
    ) {}
}

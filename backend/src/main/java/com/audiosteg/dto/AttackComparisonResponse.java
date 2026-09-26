package com.audiosteg.dto;

import java.util.List;

public record AttackComparisonResponse(
        String jobId,
        List<AttackMetricRow> attacks
) {
    public record AttackMetricRow(
            String attackName,
            Double rlAdaptiveBer,
            Double fixedLsbBer
    ) {}
}

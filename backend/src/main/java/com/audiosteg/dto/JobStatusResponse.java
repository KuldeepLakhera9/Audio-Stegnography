package com.audiosteg.dto;

import com.audiosteg.entity.JobStatus;

public record JobStatusResponse(
        String jobId,
        JobStatus status,
        double progress,
        String currentStage,
        String errorMessage
) {}

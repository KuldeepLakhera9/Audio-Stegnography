package com.audiosteg.dto;

import com.audiosteg.entity.JobStatus;

public record EmbedJobInitResponse(
        String jobId,
        JobStatus status,
        String message
) {}

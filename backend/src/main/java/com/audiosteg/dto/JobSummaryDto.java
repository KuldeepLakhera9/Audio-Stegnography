package com.audiosteg.dto;

import com.audiosteg.entity.JobStatus;
import com.audiosteg.entity.SecretType;

import java.time.Instant;

public record JobSummaryDto(
        String jobId,
        Instant createdAt,
        String coverAudioFilename,
        SecretType secretType,
        JobStatus status,
        Double coverDurationSeconds,
        Integer sampleRate,
        Double rlPsnr,
        Double rlSteganalysisScore,
        Double fixedPsnr,
        boolean hasCoverAudio,
        boolean hasAttacks
) {}

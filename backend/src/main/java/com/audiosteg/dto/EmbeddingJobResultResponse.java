package com.audiosteg.dto;

import com.audiosteg.entity.EmbeddingMethod;
import com.audiosteg.entity.JobStatus;
import com.audiosteg.entity.SecretType;

import java.time.Instant;
import java.util.List;

public record EmbeddingJobResultResponse(
        String jobId,
        Instant createdAt,
        JobStatus status,
        String coverAudioFilename,
        SecretType secretType,
        Double coverDurationSeconds,
        Integer sampleRate,
        List<MethodResultDto> results,
        List<FrameActionDto> frameActions
) {
    public record MethodResultDto(
            String id,
            EmbeddingMethod method,
            Double psnr,
            Double snr,
            Double mse,
            Double ber,
            Double capacityBitsPerSec,
            Double steganalysisScore,
            String downloadUrl
    ) {}

    public record FrameActionDto(
            int frameIndex,
            int chosenStrength,
            String chosenBand,
            double qValue,
            double rmsEnergy,
            double zeroCrossingRate,
            double spectralCentroid,
            double spectralFlatness,
            double spectralEntropy
    ) {}
}

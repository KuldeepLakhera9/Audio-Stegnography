package com.audiosteg.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "embedding_jobs")
public class EmbeddingJob {

    @Id
    @Column(name = "id", length = 36, nullable = false)
    private String id;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "cover_audio_filename", nullable = false)
    private String coverAudioFilename;

    @Enumerated(EnumType.STRING)
    @Column(name = "secret_type", length = 32, nullable = false)
    private SecretType secretType;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 32, nullable = false)
    private JobStatus status = JobStatus.QUEUED;

    @Column(name = "cover_duration_seconds")
    private Double coverDurationSeconds;

    @Column(name = "sample_rate")
    private Integer sampleRate;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @OneToMany(mappedBy = "job", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<EmbeddingResult> results = new ArrayList<>();

    @OneToMany(mappedBy = "job", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<FrameAction> frameActions = new ArrayList<>();

    public EmbeddingJob() {}

    public EmbeddingJob(String id, String coverAudioFilename, SecretType secretType) {
        this.id = id;
        this.coverAudioFilename = coverAudioFilename;
        this.secretType = secretType;
        this.createdAt = Instant.now();
        this.status = JobStatus.QUEUED;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public String getCoverAudioFilename() {
        return coverAudioFilename;
    }

    public void setCoverAudioFilename(String coverAudioFilename) {
        this.coverAudioFilename = coverAudioFilename;
    }

    public SecretType getSecretType() {
        return secretType;
    }

    public void setSecretType(SecretType secretType) {
        this.secretType = secretType;
    }

    public JobStatus getStatus() {
        return status;
    }

    public void setStatus(JobStatus status) {
        this.status = status;
    }

    public Double getCoverDurationSeconds() {
        return coverDurationSeconds;
    }

    public void setCoverDurationSeconds(Double coverDurationSeconds) {
        this.coverDurationSeconds = coverDurationSeconds;
    }

    public Integer getSampleRate() {
        return sampleRate;
    }

    public void setSampleRate(Integer sampleRate) {
        this.sampleRate = sampleRate;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
    }

    public List<EmbeddingResult> getResults() {
        return results;
    }

    public void setResults(List<EmbeddingResult> results) {
        this.results = results;
    }

    public List<FrameAction> getFrameActions() {
        return frameActions;
    }

    public void setFrameActions(List<FrameAction> frameActions) {
        this.frameActions = frameActions;
    }
}

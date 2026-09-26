package com.audiosteg.entity;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "embedding_results")
public class EmbeddingResult {

    @Id
    @Column(name = "id", length = 36, nullable = false)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "job_id", nullable = false)
    private EmbeddingJob job;

    @Enumerated(EnumType.STRING)
    @Column(name = "method", length = 32, nullable = false)
    private EmbeddingMethod method;

    @Column(name = "psnr")
    private Double psnr;

    @Column(name = "snr")
    private Double snr;

    @Column(name = "mse")
    private Double mse;

    @Column(name = "ber")
    private Double ber;

    @Column(name = "capacity_bits_per_sec")
    private Double capacityBitsPerSec;

    @Column(name = "steganalysis_score")
    private Double steganalysisScore;

    @Column(name = "stego_file_path", length = 512)
    private String stegoFilePath;

    @OneToMany(mappedBy = "embeddingResult", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<AttackResult> attackResults = new ArrayList<>();

    public EmbeddingResult() {}

    public EmbeddingResult(String id, EmbeddingJob job, EmbeddingMethod method) {
        this.id = id;
        this.job = job;
        this.method = method;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public EmbeddingJob getJob() {
        return job;
    }

    public void setJob(EmbeddingJob job) {
        this.job = job;
    }

    public EmbeddingMethod getMethod() {
        return method;
    }

    public void setMethod(EmbeddingMethod method) {
        this.method = method;
    }

    public Double getPsnr() {
        return psnr;
    }

    public void setPsnr(Double psnr) {
        this.psnr = psnr;
    }

    public Double getSnr() {
        return snr;
    }

    public void setSnr(Double snr) {
        this.snr = snr;
    }

    public Double getMse() {
        return mse;
    }

    public void setMse(Double mse) {
        this.mse = mse;
    }

    public Double getBer() {
        return ber;
    }

    public void setBer(Double ber) {
        this.ber = ber;
    }

    public Double getCapacityBitsPerSec() {
        return capacityBitsPerSec;
    }

    public void setCapacityBitsPerSec(Double capacityBitsPerSec) {
        this.capacityBitsPerSec = capacityBitsPerSec;
    }

    public Double getSteganalysisScore() {
        return steganalysisScore;
    }

    public void setSteganalysisScore(Double steganalysisScore) {
        this.steganalysisScore = steganalysisScore;
    }

    public String getStegoFilePath() {
        return stegoFilePath;
    }

    public void setStegoFilePath(String stegoFilePath) {
        this.stegoFilePath = stegoFilePath;
    }

    public List<AttackResult> getAttackResults() {
        return attackResults;
    }

    public void setAttackResults(List<AttackResult> attackResults) {
        this.attackResults = attackResults;
    }
}

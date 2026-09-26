package com.audiosteg.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "frame_actions")
public class FrameAction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "job_id", nullable = false)
    private EmbeddingJob job;

    @Column(name = "frame_index", nullable = false)
    private Integer frameIndex;

    @Column(name = "feature_vector_json", nullable = false, columnDefinition = "LONGTEXT")
    private String featureVectorJson;

    @Column(name = "chosen_strength", nullable = false)
    private Integer chosenStrength;

    @Column(name = "chosen_band", length = 32, nullable = false)
    private String chosenBand;

    @Column(name = "q_value", nullable = false)
    private Double qValue;

    public FrameAction() {}

    public FrameAction(EmbeddingJob job, Integer frameIndex, String featureVectorJson,
                       Integer chosenStrength, String chosenBand, Double qValue) {
        this.job = job;
        this.frameIndex = frameIndex;
        this.featureVectorJson = featureVectorJson;
        this.chosenStrength = chosenStrength;
        this.chosenBand = chosenBand;
        this.qValue = qValue;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public EmbeddingJob getJob() {
        return job;
    }

    public void setJob(EmbeddingJob job) {
        this.job = job;
    }

    public Integer getFrameIndex() {
        return frameIndex;
    }

    public void setFrameIndex(Integer frameIndex) {
        this.frameIndex = frameIndex;
    }

    public String getFeatureVectorJson() {
        return featureVectorJson;
    }

    public void setFeatureVectorJson(String featureVectorJson) {
        this.featureVectorJson = featureVectorJson;
    }

    public Integer getChosenStrength() {
        return chosenStrength;
    }

    public void setChosenStrength(Integer chosenStrength) {
        this.chosenStrength = chosenStrength;
    }

    public String getChosenBand() {
        return chosenBand;
    }

    public void setChosenBand(String chosenBand) {
        this.chosenBand = chosenBand;
    }

    public Double getQValue() {
        return qValue;
    }

    public void setQValue(Double qValue) {
        this.qValue = qValue;
    }
}

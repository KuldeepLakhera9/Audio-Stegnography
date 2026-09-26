package com.audiosteg.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "attack_results")
public class AttackResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "embedding_result_id", nullable = false)
    private EmbeddingResult embeddingResult;

    @Column(name = "attack_type", length = 64, nullable = false)
    private String attackType;

    @Column(name = "ber_after_attack", nullable = false)
    private Double berAfterAttack;

    public AttackResult() {}

    public AttackResult(EmbeddingResult embeddingResult, String attackType, Double berAfterAttack) {
        this.embeddingResult = embeddingResult;
        this.attackType = attackType;
        this.berAfterAttack = berAfterAttack;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public EmbeddingResult getEmbeddingResult() {
        return embeddingResult;
    }

    public void setEmbeddingResult(EmbeddingResult embeddingResult) {
        this.embeddingResult = embeddingResult;
    }

    public String getAttackType() {
        return attackType;
    }

    public void setAttackType(String attackType) {
        this.attackType = attackType;
    }

    public Double getBerAfterAttack() {
        return berAfterAttack;
    }

    public void setBerAfterAttack(Double berAfterAttack) {
        this.berAfterAttack = berAfterAttack;
    }
}

package com.audiosteg.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "qtable_snapshots")
public class QTableSnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "qtable_json", nullable = false, columnDefinition = "LONGTEXT")
    private String qtableJson;

    public QTableSnapshot() {}

    public QTableSnapshot(String qtableJson) {
        this.qtableJson = qtableJson;
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public String getQtableJson() {
        return qtableJson;
    }

    public void setQtableJson(String qtableJson) {
        this.qtableJson = qtableJson;
    }
}

package com.audiosteg.repository;

import com.audiosteg.entity.AttackResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AttackResultRepository extends JpaRepository<AttackResult, Long> {
    List<AttackResult> findByEmbeddingResultId(String embeddingResultId);
    List<AttackResult> findByEmbeddingResultIdIn(List<String> embeddingResultIds);
    void deleteByEmbeddingResultIdIn(List<String> embeddingResultIds);
}

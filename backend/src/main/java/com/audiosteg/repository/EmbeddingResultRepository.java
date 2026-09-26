package com.audiosteg.repository;

import com.audiosteg.entity.EmbeddingResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EmbeddingResultRepository extends JpaRepository<EmbeddingResult, String> {
    List<EmbeddingResult> findByJobId(String jobId);
}

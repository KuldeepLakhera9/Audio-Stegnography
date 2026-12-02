package com.audiosteg.repository;

import com.audiosteg.entity.EmbeddingJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EmbeddingJobRepository extends JpaRepository<EmbeddingJob, String> {
    List<EmbeddingJob> findTop25ByOrderByCreatedAtDesc();
}

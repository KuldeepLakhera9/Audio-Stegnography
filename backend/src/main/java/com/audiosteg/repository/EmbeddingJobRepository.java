package com.audiosteg.repository;

import com.audiosteg.entity.EmbeddingJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface EmbeddingJobRepository extends JpaRepository<EmbeddingJob, String> {
}

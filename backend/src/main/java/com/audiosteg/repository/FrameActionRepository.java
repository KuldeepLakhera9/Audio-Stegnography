package com.audiosteg.repository;

import com.audiosteg.entity.FrameAction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FrameActionRepository extends JpaRepository<FrameAction, Long> {
    List<FrameAction> findByJobIdOrderByFrameIndexAsc(String jobId);
}

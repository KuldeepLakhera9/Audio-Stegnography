package com.audiosteg.repository;

import com.audiosteg.entity.QTableSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface QTableSnapshotRepository extends JpaRepository<QTableSnapshot, Long> {
    Optional<QTableSnapshot> findTopByOrderByCreatedAtDesc();
}

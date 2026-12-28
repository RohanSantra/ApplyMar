package com.applymar.features.application.repository;

import com.applymar.features.application.entity.Application;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long>, JpaSpecificationExecutor<Application> {
    List<Application> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<Application> findByIdAndUserId(Long id, Long userId);
    boolean existsByUserIdAndJobId(Long userId, Long jobId);
    Optional<Application> findByUserIdAndJobId(Long userId, Long jobId);
    long countByUserIdAndArchivedFalse(Long userId);
}
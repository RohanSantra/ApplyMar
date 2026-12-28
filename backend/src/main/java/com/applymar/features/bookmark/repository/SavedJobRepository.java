package com.applymar.features.bookmark.repository;
import com.applymar.features.bookmark.entity.SavedJob; import org.springframework.data.domain.*; import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface SavedJobRepository extends JpaRepository<SavedJob,Long>{
 boolean existsByUserIdAndJobId(Long userId,Long jobId);
 Optional<SavedJob> findByUserIdAndJobId(Long userId,Long jobId);
 Page<SavedJob> findByUserIdOrderBySavedAtDesc(Long userId,Pageable pageable);
}

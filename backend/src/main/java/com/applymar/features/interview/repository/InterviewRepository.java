package com.applymar.features.interview.repository;
import com.applymar.features.interview.entity.Interview; import org.springframework.data.jpa.repository.JpaRepository; import java.util.*;
public interface InterviewRepository extends JpaRepository<Interview,Long> { List<Interview> findByApplicationIdOrderByScheduledAtAsc(Long applicationId); List<Interview> findByApplicationUserIdOrderByScheduledAtAsc(Long userId); Optional<Interview> findByIdAndApplicationUserId(Long id,Long userId); void deleteByApplicationId(Long applicationId); }

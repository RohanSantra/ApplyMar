package com.applymar.features.job.repository;
import com.applymar.features.job.entity.Job; import com.applymar.features.job.enums.JobStatus;
import org.springframework.data.domain.*; import org.springframework.data.jpa.repository.*; import java.time.LocalDate;
public interface JobRepository extends JpaRepository<Job,Long>,JpaSpecificationExecutor<Job> {
 Page<Job> findByStatusAndApplicationDeadlineGreaterThanEqual(JobStatus status,LocalDate today,Pageable pageable);
}

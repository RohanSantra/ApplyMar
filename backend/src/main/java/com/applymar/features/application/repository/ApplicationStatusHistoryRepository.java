package com.applymar.features.application.repository;
import com.applymar.features.application.entity.ApplicationStatusHistory; import org.springframework.data.jpa.repository.JpaRepository; import java.util.List;
public interface ApplicationStatusHistoryRepository extends JpaRepository<ApplicationStatusHistory,Long> { List<ApplicationStatusHistory> findByApplicationIdOrderByChangedAtAsc(Long applicationId); void deleteByApplicationId(Long applicationId); }

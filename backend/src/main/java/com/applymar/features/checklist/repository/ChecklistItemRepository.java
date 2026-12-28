package com.applymar.features.checklist.repository;
import com.applymar.features.checklist.entity.ChecklistItem; import org.springframework.data.jpa.repository.JpaRepository; import java.util.*;
public interface ChecklistItemRepository extends JpaRepository<ChecklistItem,Long> { List<ChecklistItem> findByApplicationIdOrderByCreatedAtAsc(Long applicationId); Optional<ChecklistItem> findByIdAndApplicationUserId(Long id,Long userId); void deleteByApplicationId(Long applicationId); }

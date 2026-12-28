package com.applymar.features.checklist.dto;

import com.applymar.features.application.enums.Priority; import com.applymar.features.checklist.enums.*;
import jakarta.validation.constraints.*; import java.time.*; import java.util.List;
public class ChecklistDtos {
 public record ItemRequest(@NotBlank @Size(max=180) String title,@NotNull ChecklistCategory category,@NotNull Priority priority,Instant dueAt) {}
 public record ItemResponse(Long id,String title,ChecklistCategory category,Priority priority,boolean completed,Instant dueAt,Instant completedAt) {}
 public record ChecklistResponse(Long applicationId,int totalTasks,int completedTasks,int pendingTasks,int progress,ReadinessStatus readiness,List<ItemResponse> items) {}
 public record CompleteRequest(@NotNull Boolean completed) {}
}

package com.applymar.features.reminder.dto;

import com.applymar.features.reminder.enums.*; import jakarta.validation.constraints.*; import java.time.*;
public class ReminderDtos {
 public record CreateRequest(@NotBlank @Size(max=180) String title,@Size(max=1000) String description,@NotNull ReminderType type,@NotNull Instant remindAt,@NotNull Boolean inAppEnabled,@NotNull Boolean emailEnabled) {}
 public record UpdateRequest(@NotBlank @Size(max=180) String title,@Size(max=1000) String description,@NotNull ReminderType type,@NotNull Instant remindAt,@NotNull Boolean inAppEnabled,@NotNull Boolean emailEnabled) {}
 public record SnoozeRequest(@Min(1) Integer minutes) {}
 public record ReminderResponse(Long id,Long applicationId,Long interviewId,String companyName,String jobTitle,String title,String description,ReminderType type,Instant remindAt,Integer minutesBefore,ReminderStatus status,boolean inAppEnabled,boolean emailEnabled,EmailStatus emailStatus,Instant emailSentAt,boolean automatic,boolean completed,Instant completedAt) {}
 public record SummaryResponse(long total,long overdue,long today,long upcoming,long completed,long notificationCount) {}
}

package com.applymar.features.interview.dto;

import com.applymar.features.interview.enums.*;
import jakarta.validation.constraints.*;
import java.time.Instant; import java.util.List;

public class InterviewDtos {
 public record ReminderOffsetRequest(@NotNull @Min(1) Integer minutesBefore,@NotNull Boolean inAppEnabled,@NotNull Boolean emailEnabled) {}
 public record CreateRequest(@NotNull InterviewRound roundName,@NotNull Instant scheduledAt,@NotNull InterviewMode mode,@Size(max=1000) String venue,@Size(max=120) String interviewer,@Size(max=3000) String notes,List<ReminderOffsetRequest> reminders) {}
 public record UpdateRequest(@NotNull InterviewRound roundName,@NotNull Instant scheduledAt,@NotNull InterviewMode mode,@Size(max=1000) String venue,@Size(max=120) String interviewer,@Size(max=3000) String notes,@Size(max=3000) String feedback,@Min(1) @Max(5) Integer selfRating,@Size(max=3000) String improvementAreas,InterviewResult result,List<ReminderOffsetRequest> reminders) {}
 public record InterviewResponse(Long id,Long applicationId,String companyName,String jobTitle,InterviewRound roundName,Instant scheduledAt,InterviewMode mode,String venue,String interviewer,InterviewResult result,String notes,String feedback,Integer selfRating,String improvementAreas,long questionCount,List<Long> reminderIds,Instant createdAt,Instant updatedAt) {}
 public record QuestionRequest(@NotBlank @Size(max=1000) String question,@Size(max=5000) String answer,@Size(max=5000) String improvedAnswer,@Size(max=50) String category) {}
 public record QuestionResponse(Long id,Long interviewId,String question,String answer,String improvedAnswer,String category,Instant createdAt,String companyName,String jobTitle) {}
}

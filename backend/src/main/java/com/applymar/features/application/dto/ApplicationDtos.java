package com.applymar.features.application.dto;

import com.applymar.features.application.enums.*;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.List;

public class ApplicationDtos {
 public record CreateRequest(@NotBlank @Size(max=150) String companyName,@NotBlank @Size(max=180) String jobTitle,JobType jobType,WorkMode workMode,@Size(max=200) String location,@Size(max=100) String salary,@Size(max=1000) String jobUrl,@Size(max=5000) String jobDescription,@Size(max=120) String recruiterName,@Email @Size(max=180) String recruiterEmail,@Size(max=30) String recruiterPhone,Priority priority,@NotNull LocalDate appliedDate,LocalDate deadline) {}
 public record UpdateRequest(@NotBlank @Size(max=150) String companyName,@NotBlank @Size(max=180) String jobTitle,JobType jobType,WorkMode workMode,@Size(max=200) String location,@Size(max=100) String salary,@Size(max=1000) String jobUrl,@Size(max=5000) String jobDescription,@Size(max=120) String recruiterName,@Email @Size(max=180) String recruiterEmail,@Size(max=30) String recruiterPhone,ApplicationStatus status,Priority priority,Boolean favourite,Boolean archived,@NotNull LocalDate appliedDate,LocalDate deadline) {}
 public record StatusRequest(@NotNull ApplicationStatus status,@Size(max=1000) String notes) {}
 public record BooleanRequest(@NotNull Boolean value) {}
 public record HistoryResponse(Long id,ApplicationStatus previousStatus,ApplicationStatus newStatus,String notes,Instant changedAt) {}
 public record ApplicationResponse(Long id,String companyName,String jobTitle,JobType jobType,WorkMode workMode,String location,String salary,String jobUrl,String jobDescription,String recruiterName,String recruiterEmail,String recruiterPhone,ApplicationStatus status,Priority priority,boolean favourite,boolean archived,LocalDate appliedDate,LocalDate deadline,long interviewCount,long checklistProgress,long pendingReminderCount,long daysInCurrentStage,boolean stale,Instant createdAt,Instant updatedAt,Instant statusUpdatedAt,ApplicationSource source,String candidateName,String candidateEmail) {}
 public record ApplicationListItem(Long id,String companyName,String jobTitle,ApplicationStatus status,Priority priority,JobType jobType,WorkMode workMode,String location,LocalDate appliedDate,boolean favourite,boolean archived,long checklistProgress,long interviewCount,long daysInCurrentStage,boolean stale,ApplicationSource source,String candidateName,String candidateEmail) {}
 public record PipelineApplication(Long id,String companyName,String jobTitle,Priority priority,long daysInCurrentStage,boolean favourite,boolean stale) {}
 public record PipelineStage(ApplicationStatus status,long count,List<PipelineApplication> applications) {}
 public record PipelineResponse(long totalApplications,List<PipelineStage> stages) {}
}

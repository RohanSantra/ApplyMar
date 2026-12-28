package com.applymar.features.dashboard.dto;
import com.applymar.features.application.enums.ApplicationStatus; import java.time.*; import java.util.*;
public class DashboardDtos {
 public record Stats(long totalApplications,long activeApplications,long selectedApplications,long rejectedApplications,long interviewsScheduled,long pendingReminders,long overdueReminders,long emailsSent){}
 public record Conversion(double selectionRate,double rejectionRate,double interviewRate){}
 public record StatusCount(ApplicationStatus status,long count){}
 public record Activity(LocalDate date,long count){}
 public record RecentApplication(Long id,String companyName,String jobTitle,ApplicationStatus status,Instant updatedAt){}
 public record UpcomingInterview(Long id,Long applicationId,String companyName,String jobTitle,String roundName,Instant scheduledAt,String mode){}
 public record UpcomingReminder(Long id,Long applicationId,String title,Instant remindAt,String status){}
 public record Suggestion(String type,String title,String message,Long applicationId){}
 public record DashboardResponse(Stats stats,Conversion conversion,List<StatusCount> statusDistribution,List<Activity> applicationActivity,List<RecentApplication> recentApplications,List<UpcomingInterview> upcomingInterviews,List<UpcomingReminder> upcomingReminders,List<Suggestion> actionRequired){}
}

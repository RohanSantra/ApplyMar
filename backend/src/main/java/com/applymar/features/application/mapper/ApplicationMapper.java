package com.applymar.features.application.mapper;

import com.applymar.features.application.dto.ApplicationDtos.*;
import com.applymar.features.application.entity.Application;
import com.applymar.features.checklist.repository.ChecklistItemRepository;
import com.applymar.features.interview.repository.InterviewRepository;
import com.applymar.features.reminder.repository.ReminderRepository;
import org.springframework.stereotype.Component;
import java.time.*;

@Component
public class ApplicationMapper {
 private final ChecklistItemRepository checklist; private final InterviewRepository interviews; private final ReminderRepository reminders;
 public ApplicationMapper(ChecklistItemRepository checklist,InterviewRepository interviews,ReminderRepository reminders){this.checklist=checklist;this.interviews=interviews;this.reminders=reminders;}
 public ApplicationResponse toResponse(Application a){
  long total=checklist.findByApplicationIdOrderByCreatedAtAsc(a.getId()).size(); long done=checklist.findByApplicationIdOrderByCreatedAtAsc(a.getId()).stream().filter(i->i.isCompleted()).count(); long progress=total==0?0:Math.round(done*100.0/total);
  long days=days(a); boolean stale=!a.isArchived()&&a.getStatus()!=com.applymar.features.application.enums.ApplicationStatus.SELECTED&&a.getStatus()!=com.applymar.features.application.enums.ApplicationStatus.REJECTED&&days>=7;
  long interviewCount=interviews.findByApplicationIdOrderByScheduledAtAsc(a.getId()).size();
  long pending=reminders.findByApplicationUserIdOrderByRemindAtAsc(a.getUser().getId()).stream().filter(r->r.getApplication().getId().equals(a.getId())&&!r.isCompleted()).count();
  return new ApplicationResponse(a.getId(),a.getCompanyName(),a.getJobTitle(),a.getJobType(),a.getWorkMode(),a.getLocation(),a.getSalary(),a.getJobUrl(),a.getJobDescription(),a.getRecruiterName(),a.getRecruiterEmail(),a.getRecruiterPhone(),a.getStatus(),a.getPriority(),a.isFavourite(),a.isArchived(),a.getAppliedDate(),a.getDeadline(),interviewCount,progress,pending,days,stale,a.getCreatedAt(),a.getUpdatedAt(),a.getStatusUpdatedAt(),a.getApplicationSource(),a.getUser().getName(),a.getUser().getEmail());
 }
 public ApplicationListItem toListItem(Application a){var r=toResponse(a);return new ApplicationListItem(r.id(),r.companyName(),r.jobTitle(),r.status(),r.priority(),r.jobType(),r.workMode(),r.location(),r.appliedDate(),r.favourite(),r.archived(),r.checklistProgress(),r.interviewCount(),r.daysInCurrentStage(),r.stale(),r.source(),r.candidateName(),r.candidateEmail());}
 public PipelineApplication toPipeline(Application a){var r=toResponse(a);return new PipelineApplication(r.id(),r.companyName(),r.jobTitle(),r.priority(),r.daysInCurrentStage(),r.favourite(),r.stale());}
 public long days(Application a){Instant now=Instant.now(); Instant start=a.getStatusUpdatedAt()==null?a.getCreatedAt():a.getStatusUpdatedAt();return Math.max(0,Duration.between(start,now).toDays());}
}

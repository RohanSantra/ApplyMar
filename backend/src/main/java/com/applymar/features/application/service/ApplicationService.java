package com.applymar.features.application.service;

import com.applymar.common.exception.*;
import com.applymar.common.response.PaginatedResponse;
import com.applymar.common.util.SecurityUtils;
import com.applymar.features.application.dto.ApplicationDtos.*;
import com.applymar.features.application.entity.*;
import com.applymar.features.application.enums.*;
import com.applymar.features.application.mapper.ApplicationMapper;
import com.applymar.features.application.repository.*;
import com.applymar.features.checklist.entity.ChecklistItem;
import com.applymar.features.checklist.enums.ChecklistCategory;
import com.applymar.features.checklist.repository.ChecklistItemRepository;
import com.applymar.features.company.enums.CompanyVerificationStatus;
import com.applymar.features.interview.repository.*;
import com.applymar.features.job.entity.Job;
import com.applymar.features.job.enums.JobStatus;
import com.applymar.features.job.repository.JobRepository;
import com.applymar.features.reminder.repository.ReminderRepository;
import com.applymar.features.user.entity.User;
import com.applymar.features.user.repository.UserRepository;
import com.applymar.features.notification.service.NotificationService;
import com.applymar.features.notification.enums.NotificationType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.time.*;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class ApplicationService {
    private final UserRepository users;
    private final ApplicationRepository applications;
    private final ApplicationStatusHistoryRepository history;
    private final ChecklistItemRepository checklist;
    private final ApplicationMapper mapper;
    private final InterviewRepository interviews;
    private final InterviewQuestionRepository questions;
    private final ReminderRepository reminders;
    private final JobRepository jobs;
    private final NotificationService notifications;

    public ApplicationService(UserRepository users, ApplicationRepository applications,
                              ApplicationStatusHistoryRepository history, ChecklistItemRepository checklist,
                              ApplicationMapper mapper, InterviewRepository interviews,
                              InterviewQuestionRepository questions, ReminderRepository reminders,
                              JobRepository jobs, NotificationService notifications) {
        this.users = users;
        this.applications = applications;
        this.history = history;
        this.checklist = checklist;
        this.mapper = mapper;
        this.interviews = interviews;
        this.questions = questions;
        this.reminders = reminders;
        this.jobs = jobs;
        this.notifications = notifications;
    }

    private User current() {
        Long id = SecurityUtils.currentUserId();
        if (id == null) throw new UnauthorizedException("Not authenticated");
        return users.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private Application owned(Long id) {
        Long uid = current().getId();
        return applications.findByIdAndUserId(id, uid)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
    }

    private void validateUrl(String url) {
        if (url != null && !url.isBlank()) {
            try {
                URI u = URI.create(url);
                if (!u.isAbsolute() || !("http".equalsIgnoreCase(u.getScheme()) || "https".equalsIgnoreCase(u.getScheme()))) {
                    throw new BadRequestException("Invalid job URL");
                }
            } catch (IllegalArgumentException e) {
                throw new BadRequestException("Invalid job URL");
            }
        }
    }

    private void validateDeadline(CreateRequest r) {
        if (r.deadline() != null && r.deadline().isBefore(r.appliedDate())) {
            throw new BadRequestException("Deadline cannot be earlier than application date");
        }
    }

    @Transactional
    public ApplicationResponse create(CreateRequest r) {
        validateUrl(r.jobUrl());
        validateDeadline(r);
        User u = current();
        Application a = new Application();
        a.setUser(u);
        a.setApplicationSource(ApplicationSource.EXTERNAL);
        a.setCompanyName(r.companyName().trim());
        a.setJobTitle(r.jobTitle().trim());
        a.setJobType(r.jobType());
        a.setWorkMode(r.workMode());
        a.setLocation(r.location());
        a.setSalary(r.salary());
        a.setJobUrl(r.jobUrl());
        a.setJobDescription(r.jobDescription());
        a.setRecruiterName(r.recruiterName());
        a.setRecruiterEmail(r.recruiterEmail());
        a.setRecruiterPhone(r.recruiterPhone());
        a.setPriority(r.priority() == null ? Priority.MEDIUM : r.priority());
        a.setAppliedDate(r.appliedDate());
        a.setDeadline(r.deadline());
        applications.save(a);
        ApplicationStatusHistory h = new ApplicationStatusHistory();
        h.setApplication(a);
        h.setNewStatus(ApplicationStatus.APPLIED);
        h.setNotes("Initial status");
        history.save(h);
        createDefaultChecklist(a);
        return mapper.toResponse(a);
    }

    @Transactional
    public ApplicationResponse applyToInternalJob(Long jobId) {
        User candidate = current();
        if (candidate.getAccountStatus() != com.applymar.features.user.enums.AccountStatus.ACTIVE) {
            throw new UnauthorizedException("Candidate account is not active");
        }
        Job job = jobs.findById(jobId).orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        if (job.getStatus() != JobStatus.PUBLISHED
                || job.getCompany().getVerificationStatus() != CompanyVerificationStatus.VERIFIED
                || (job.getApplicationDeadline() != null && job.getApplicationDeadline().isBefore(LocalDate.now()))) {
            throw new BadRequestException("This job is not available for applications");
        }
        if (applications.existsByUserIdAndJobId(candidate.getId(), jobId)) {
            throw new DuplicateResourceException("You have already applied to this job");
        }

        Application application = new Application();
        application.setUser(candidate);
        application.setApplicationSource(ApplicationSource.INTERNAL);
        application.setJob(job);
        application.setCompany(job.getCompany());
        application.setSnapshotCompanyName(job.getCompany().getName());
        application.setSnapshotJobTitle(job.getTitle());
        application.setSnapshotJobDescription(job.getDescription());
        application.setCompanyName(job.getCompany().getName());
        application.setJobTitle(job.getTitle());
        application.setJobType(job.getJobType());
        application.setWorkMode(job.getWorkMode());
        application.setLocation(job.getLocation());
        application.setJobDescription(job.getDescription());
        application.setDeadline(job.getApplicationDeadline());
        application.setPriority(Priority.MEDIUM);
        application.setAppliedDate(LocalDate.now());
        applications.save(application);

        ApplicationStatusHistory historyRecord = new ApplicationStatusHistory();
        historyRecord.setApplication(application);
        historyRecord.setNewStatus(ApplicationStatus.APPLIED);
        historyRecord.setNotes("Internal job application submitted");
        history.save(historyRecord);
        createDefaultChecklist(application);
        notifications.send(job.getCreatedBy(), NotificationType.APPLICATION_RECEIVED, "New application received",
                candidate.getName() + " applied for " + job.getTitle() + ".", "APPLICATION", application.getId());
        notifications.send(candidate, NotificationType.APPLICATION_RECEIVED, "Application submitted",
                "Your application for " + job.getTitle() + " at " + job.getCompany().getName() + " is on its way.", "APPLICATION", application.getId());
        return mapper.toResponse(application);
    }

    private void createDefaultChecklist(Application a) {
        Object[][] tasks = {{"Research the company", ChecklistCategory.COMPANY_RESEARCH, Priority.HIGH},
                {"Review the job description", ChecklistCategory.TECHNICAL, Priority.HIGH},
                {"Update the resume", ChecklistCategory.DOCUMENTS, Priority.HIGH},
                {"Prepare self-introduction", ChecklistCategory.COMMUNICATION, Priority.MEDIUM},
                {"Revise relevant technical concepts", ChecklistCategory.TECHNICAL, Priority.HIGH},
                {"Practice common interview questions", ChecklistCategory.COMMUNICATION, Priority.MEDIUM},
                {"Prepare questions for the interviewer", ChecklistCategory.COMMUNICATION, Priority.MEDIUM},
                {"Verify interview venue or meeting link", ChecklistCategory.LOGISTICS, Priority.HIGH}};
        for (Object[] t : tasks) {
            ChecklistItem i = new ChecklistItem();
            i.setApplication(a);
            i.setTitle((String) t[0]);
            i.setCategory((ChecklistCategory) t[1]);
            i.setPriority((Priority) t[2]);
            i.setCompleted(false);
            checklist.save(i);
        }
    }

    public PaginatedResponse<ApplicationListItem> list(int page, int size, String search, ApplicationStatus status, JobType jobType, WorkMode workMode, Priority priority, Boolean favourite, Boolean archived, String sort, String direction) {
        if (size < 1 || size > 100) throw new BadRequestException("Page size must be between 1 and 100");
        Set<String> allowed = Set.of("appliedDate", "companyName", "createdAt", "updatedAt");
        String field = allowed.contains(sort) ? sort : "createdAt";
        Sort.Direction dir = direction != null && direction.equalsIgnoreCase("asc") ? Sort.Direction.ASC : Sort.Direction.DESC;
        Specification<Application> spec = (root, q, cb) -> {
            List<Predicate> p = new ArrayList<>();
            p.add(cb.equal(root.get("user").get("id"), current().getId()));
            if (search != null && !search.isBlank()) {
                String s = "%" + search.trim().toLowerCase() + "%";
                p.add(cb.or(cb.like(cb.lower(root.get("companyName")), s), cb.like(cb.lower(root.get("jobTitle")), s)));
            }
            if (status != null) p.add(cb.equal(root.get("status"), status));
            if (jobType != null) p.add(cb.equal(root.get("jobType"), jobType));
            if (workMode != null) p.add(cb.equal(root.get("workMode"), workMode));
            if (priority != null) p.add(cb.equal(root.get("priority"), priority));
            if (favourite != null) p.add(cb.equal(root.get("favourite"), favourite));
            if (archived != null) p.add(cb.equal(root.get("archived"), archived));
            else p.add(cb.equal(root.get("archived"), false));
            return cb.and(p.toArray(Predicate[]::new));
        };
        var result = applications.findAll(spec, PageRequest.of(page, size, Sort.by(dir, field)));
        var items = result.getContent().stream().map(mapper::toListItem).toList();
        return new PaginatedResponse<>(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    public ApplicationResponse get(Long id) {
        return mapper.toResponse(owned(id));
    }

    @Transactional
    public ApplicationResponse update(Long id, UpdateRequest r) {
        Application a = owned(id);
        if (a.getApplicationSource() == ApplicationSource.INTERNAL) {
            throw new BadRequestException("Internal recruitment applications cannot be edited by candidates");
        }
        validateUrl(r.jobUrl());
        if (r.deadline() != null && r.deadline().isBefore(r.appliedDate()))
            throw new BadRequestException("Deadline cannot be earlier than application date");
        boolean interviewInvalid = interviews.findByApplicationIdOrderByScheduledAtAsc(id).stream().anyMatch(i -> i.getScheduledAt().atZone(ZoneId.of(a.getUser().getTimezone())).toLocalDate().isBefore(r.appliedDate()));
        if (interviewInvalid) throw new BadRequestException("Application date cannot be changed after an earlier interview date");
        a.setCompanyName(r.companyName().trim());
        a.setJobTitle(r.jobTitle().trim());
        a.setJobType(r.jobType());
        a.setWorkMode(r.workMode());
        a.setLocation(r.location());
        a.setSalary(r.salary());
        a.setJobUrl(r.jobUrl());
        a.setJobDescription(r.jobDescription());
        a.setRecruiterName(r.recruiterName());
        a.setRecruiterEmail(r.recruiterEmail());
        a.setRecruiterPhone(r.recruiterPhone());
        a.setPriority(r.priority() == null ? a.getPriority() : r.priority());
        a.setAppliedDate(r.appliedDate());
        a.setDeadline(r.deadline());
        if (r.status() != null && r.status() != a.getStatus()) changeStatusInternal(a, r.status(), null);
        if (r.favourite() != null) a.setFavourite(r.favourite());
        if (r.archived() != null) a.setArchived(r.archived());
        return mapper.toResponse(applications.save(a));
    }

    @Transactional
    public void delete(Long id) {
        Application a = owned(id);
        reminders.deleteByApplicationId(id);
        checklist.deleteByApplicationId(id);
        history.deleteByApplicationId(id);
        List<com.applymar.features.interview.entity.Interview> ints = interviews.findByApplicationIdOrderByScheduledAtAsc(id);
        for (var i : ints) {
            reminders.deleteByInterviewId(i.getId());
            questions.deleteByInterviewId(i.getId());
        }
        interviews.deleteByApplicationId(id);
        applications.delete(a);
    }

    @Transactional
    public ApplicationResponse status(Long id, StatusRequest r) {
        Application a = owned(id);
        if (a.getApplicationSource() == ApplicationSource.INTERNAL) {
            throw new BadRequestException("Internal hiring status can only be changed by recruiters or administrators");
        }
        if (r.status() == a.getStatus()) return mapper.toResponse(a);
        changeStatusInternal(a, r.status(), r.notes());
        return mapper.toResponse(applications.save(a));
    }

    private void changeStatusInternal(Application a, ApplicationStatus newStatus, String notes) {
        ApplicationStatus previous = a.getStatus();
        a.setStatus(newStatus);
        a.setStatusUpdatedAt(Instant.now());
        ApplicationStatusHistory h = new ApplicationStatusHistory();
        h.setApplication(a);
        h.setPreviousStatus(previous);
        h.setNewStatus(newStatus);
        h.setNotes(notes);
        history.save(h);
    }

    @Transactional
    public ApplicationResponse favourite(Long id, BooleanRequest r) {
        Application a = owned(id);
        a.setFavourite(r.value());
        return mapper.toResponse(applications.save(a));
    }

    @Transactional
    public ApplicationResponse archive(Long id, BooleanRequest r) {
        Application a = owned(id);
        a.setArchived(r.value());
        return mapper.toResponse(applications.save(a));
    }

    @Transactional
    public ApplicationResponse duplicate(Long id) {
        Application source = owned(id);
        Application a = new Application();
        a.setUser(source.getUser());
        a.setCompanyName(source.getCompanyName());
        a.setJobTitle(source.getJobTitle());
        a.setJobType(source.getJobType());
        a.setWorkMode(source.getWorkMode());
        a.setLocation(source.getLocation());
        a.setSalary(source.getSalary());
        a.setJobUrl(source.getJobUrl());
        a.setJobDescription(source.getJobDescription());
        a.setRecruiterName(source.getRecruiterName());
        a.setRecruiterEmail(source.getRecruiterEmail());
        a.setRecruiterPhone(source.getRecruiterPhone());
        a.setStatus(ApplicationStatus.APPLIED);
        a.setPriority(source.getPriority());
        a.setFavourite(false);
        a.setArchived(false);
        a.setAppliedDate(LocalDate.now());
        applications.save(a);
        ApplicationStatusHistory h = new ApplicationStatusHistory();
        h.setApplication(a);
        h.setNewStatus(ApplicationStatus.APPLIED);
        h.setNotes("Duplicated application");
        history.save(h);
        createDefaultChecklist(a);
        return mapper.toResponse(a);
    }

    public List<HistoryResponse> history(Long id) {
        owned(id);
        return history.findByApplicationIdOrderByChangedAtAsc(id).stream().map(h -> new HistoryResponse(h.getId(), h.getPreviousStatus(), h.getNewStatus(), h.getNotes(), h.getChangedAt())).toList();
    }

    public PipelineResponse pipeline() {
        User u = current();
        List<Application> active = applications.findByUserIdOrderByCreatedAtDesc(u.getId()).stream().filter(a -> !a.isArchived()).toList();
        List<PipelineStage> stages = new ArrayList<>();
        for (ApplicationStatus status : ApplicationStatus.values()) {
            List<Application> group = active.stream().filter(a -> a.getStatus() == status).toList();
            stages.add(new PipelineStage(status, group.size(), group.stream().map(mapper::toPipeline).toList()));
        }
        return new PipelineResponse(active.size(), stages);
    }
}

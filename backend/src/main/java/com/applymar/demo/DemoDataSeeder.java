package com.applymar.demo;

import com.applymar.features.application.entity.Application;
import com.applymar.features.application.entity.ApplicationStatusHistory;
import com.applymar.features.application.enums.*;
import com.applymar.features.audit.entity.AuditLog;
import com.applymar.features.bookmark.entity.SavedJob;
import com.applymar.features.candidate.entity.CandidateProfile;
import com.applymar.features.checklist.entity.ChecklistItem;
import com.applymar.features.checklist.enums.ChecklistCategory;
import com.applymar.features.company.entity.*;
import com.applymar.features.company.enums.*;
import com.applymar.features.interview.entity.*;
import com.applymar.features.interview.enums.*;
import com.applymar.features.job.entity.Job;
import com.applymar.features.job.enums.JobStatus;
import com.applymar.features.notification.entity.Notification;
import com.applymar.features.notification.enums.NotificationType;
import com.applymar.features.recruiter.entity.RecruiterProfile;
import com.applymar.features.reminder.entity.Reminder;
import com.applymar.features.reminder.enums.ReminderType;
import com.applymar.features.user.entity.*;
import com.applymar.features.user.enums.*;
import com.applymar.features.user.repository.*;
import jakarta.persistence.EntityManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.*;
import java.util.List;

@Component
@Profile("(dev | render) & !prod")
@ConditionalOnProperty(name = "applymar.demo.enabled", havingValue = "true")
@Order(10)
public class DemoDataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    private final EntityManager em;
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;

    public DemoDataSeeder(EntityManager em, UserRepository users, RoleRepository roles, PasswordEncoder encoder) {
        this.em = em;
        this.users = users;
        this.roles = roles;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public boolean isSeeded() {
        return em.createQuery("select count(a) from AuditLog a where a.action = :action", Long.class)
                .setParameter("action", DemoAccounts.SEED_ACTION).getSingleResult() > 0;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (isSeeded()) return;
        List<String> emails = new java.util.ArrayList<>(DemoAccounts.ACCOUNTS.stream()
                .map(DemoAccounts.Account::email).toList());
        emails.addAll(List.of("sam@demo.applymar.test", "priya@demo.applymar.test"));
        if (emails.stream().anyMatch(users::existsByEmail)) {
            log.warn("Demo seed skipped: a reserved demo email already exists. Existing accounts were preserved.");
            return;
        }

        // The entire graph and its completion marker commit together. Restarts preserve edits.
        Instant now = Instant.now();
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        User candidate = account(DemoAccounts.ACCOUNTS.get(0), PlatformRole.CANDIDATE, false);
        User recruiter = account(DemoAccounts.ACCOUNTS.get(1), PlatformRole.RECRUITER, false);
        User admin = account(DemoAccounts.ACCOUNTS.get(2), PlatformRole.ADMIN, false);
        User pending = account(DemoAccounts.ACCOUNTS.get(3), PlatformRole.RECRUITER, true);
        User sam = account(new DemoAccounts.Account("CANDIDATE", "Candidate", "Sam Rivera", emails.get(4)), PlatformRole.CANDIDATE, false);
        User priya = account(new DemoAccounts.Account("CANDIDATE", "Candidate", "Priya Shah", emails.get(5)), PlatformRole.CANDIDATE, false);
        recruiterProfile(recruiter, admin, false);
        recruiterProfile(pending, admin, true);

        Company northstar = company("Northstar Labs", "Bengaluru, India", CompanyVerificationStatus.VERIFIED, admin);
        Company cedar = company("Cedar Health", "Pune, India", CompanyVerificationStatus.PENDING, admin);
        member(northstar, recruiter);
        member(cedar, pending);

        Job frontend = job(northstar, recruiter, "Frontend Engineer", JobStatus.PUBLISHED, WorkMode.REMOTE, today, 0);
        Job backend = job(northstar, recruiter, "Java Backend Developer", JobStatus.PUBLISHED, WorkMode.HYBRID, today, 1);
        Job designer = job(northstar, recruiter, "Product Designer", JobStatus.PUBLISHED, WorkMode.HYBRID, today, 2);
        job(northstar, recruiter, "QA Engineer", JobStatus.PUBLISHED, WorkMode.REMOTE, today, 3);
        job(northstar, recruiter, "Engineering Intern", JobStatus.DRAFT, WorkMode.ONSITE, today, 4);
        job(northstar, recruiter, "Platform Engineer", JobStatus.CLOSED, WorkMode.HYBRID, today, 5);

        Application interviewApp = application(candidate, frontend, null, ApplicationStatus.INTERVIEW, today.minusDays(8));
        Application shortlisted = application(candidate, backend, null, ApplicationStatus.SHORTLISTED, today.minusDays(5));
        Application offer = application(candidate, null, "Harbour Studio", ApplicationStatus.SELECTED, today.minusDays(15));
        Application applied = application(candidate, null, "CloudPeak Systems", ApplicationStatus.APPLIED, today.minusDays(3));
        application(candidate, null, "BrightPath Digital", ApplicationStatus.REJECTED, today.minusDays(18));
        application(sam, frontend, null, ApplicationStatus.APPLIED, today.minusDays(2));
        application(priya, frontend, null, ApplicationStatus.SHORTLISTED, today.minusDays(4));
        application(sam, backend, null, ApplicationStatus.SELECTED, today.minusDays(9));
        application(priya, designer, null, ApplicationStatus.REJECTED, today.minusDays(10));

        Interview upcoming = interview(interviewApp, InterviewRound.TECHNICAL, now.plus(Duration.ofDays(3)), InterviewResult.SCHEDULED);
        Interview completed = interview(interviewApp, InterviewRound.SCREENING, now.minus(Duration.ofDays(2)), InterviewResult.PASSED);
        completed.setFeedback("Clear communication and strong React fundamentals.");
        completed.setSelfRating(4);
        interview(offer, InterviewRound.FINAL, now.minus(Duration.ofDays(5)), InterviewResult.PASSED);
        question(completed, "How do you keep a React application responsive?", "Measure renders, split expensive work, and paginate large datasets.", "Technical");
        question(completed, "Tell us about a difficult team decision.", "I compared the options with the team using user feedback and delivery constraints.", "Behavioral");
        question(upcoming, "How would you design an accessible application dashboard?", "Start with semantic navigation, keyboard access, and clear loading states.", "System design");
        for (Application app : List.of(interviewApp, shortlisted, applied, offer)) {
            checklist(app, "Research the company and role", ChecklistCategory.COMPANY_RESEARCH, true);
            checklist(app, "Prepare project examples", ChecklistCategory.TECHNICAL, false);
            checklist(app, "Review resume and documents", ChecklistCategory.DOCUMENTS, true);
            checklist(app, "Confirm interview logistics", ChecklistCategory.LOGISTICS, false);
        }
        reminder(interviewApp, upcoming, "Prepare for technical interview", ReminderType.INTERVIEW, now.plus(Duration.ofDays(2)), false);
        reminder(applied, null, "Follow up with CloudPeak recruiter", ReminderType.FOLLOW_UP, now.minus(Duration.ofDays(1)), false);
        reminder(shortlisted, null, "Review the backend role", ReminderType.ASSESSMENT, now.plus(Duration.ofHours(4)), false);
        reminder(offer, null, "Review offer details", ReminderType.DEADLINE, now.minus(Duration.ofDays(1)), true);

        SavedJob saved = new SavedJob();
        saved.setUser(candidate);
        saved.setJob(designer);
        em.persist(saved);
        notification(candidate, NotificationType.INTERVIEW_SCHEDULED, "Technical interview scheduled", "Your Frontend Engineer interview is coming up. Review your preparation checklist.", "APPLICATION", interviewApp.getId());
        notification(candidate, NotificationType.APPLICATION_SHORTLISTED, "Application shortlisted", "Northstar Labs shortlisted your Java Backend Developer application.", "APPLICATION", shortlisted.getId());
        notification(recruiter, NotificationType.APPLICATION_RECEIVED, "New applications received", "Your published jobs have candidates ready for review.", "JOB", frontend.getId());
        notification(admin, NotificationType.SYSTEM_ANNOUNCEMENT, "Recruiter approval pending", "Taylor Quinn is awaiting recruiter approval. Cedar Health also needs company verification.", "USER", pending.getId());
        notification(pending, NotificationType.SYSTEM_ANNOUNCEMENT, "Approval requested", "Your recruiter account is awaiting review by an administrator.", "USER", pending.getId());
        audit(admin, "RECRUITER_APPROVED", "USER", recruiter.getId(), "Demo recruiter approved for Northstar Labs.");
        audit(admin, "COMPANY_VERIFIED", "COMPANY", northstar.getId(), "Demo company verification completed.");
        audit(admin, DemoAccounts.SEED_ACTION, "DEMO_DATA", null, "Development dataset v1 created.");
        log.info("Demo data seeded: 6 users, 2 companies, 6 jobs, 9 applications. Demo sign-in is available.");
    }

    @Transactional
    public void expand() {
        String marker = "DEMO_DATA_EXPANDED_V2";
        if (!isSeeded() || em.createQuery("select count(a) from AuditLog a where a.action = :action", Long.class)
                .setParameter("action", marker).getSingleResult() > 0) return;
        String[] names = {"Arjun Mehta", "Meera Nair", "Ishaan Patel", "Zoya Khan", "Lucas Chen", "Sofia Martinez", "Riley Park", "Dev Kapoor"};
        String[] emails = {"arjun", "meera", "ishaan", "zoya", "lucas", "sofia", "riley", "dev"};
        if (java.util.Arrays.stream(emails).anyMatch(email -> users.existsByEmail(email + "@demo.applymar.test"))) {
            log.warn("Demo expansion skipped because a reserved expansion email already exists.");
            return;
        }
        User admin = users.findByEmail(DemoAccounts.ACCOUNTS.get(2).email()).orElseThrow();
        User main = users.findByEmail(DemoAccounts.ACCOUNTS.get(0).email()).orElseThrow();
        User recruiter = users.findByEmail(DemoAccounts.ACCOUNTS.get(1).email()).orElseThrow();
        Company northstar = em.createQuery("select m.company from CompanyMember m where m.user = :user and m.active = true", Company.class)
                .setParameter("user", recruiter).getResultStream().findFirst().orElse(null);
        if (northstar == null) { log.warn("Demo expansion skipped because the original company membership was removed."); return; }
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        Instant now = Instant.now();
        Company orbit = company("OrbitPay", "Mumbai, India", CompanyVerificationStatus.VERIFIED, admin);
        orbit.setIndustry("Financial Technology");
        orbit.setDescription("Making everyday payments feel effortless. A fictional fintech team building clear, dependable financial tools.");
        Company forma = company("Forma Studio", "Remote, India", CompanyVerificationStatus.VERIFIED, admin);
        forma.setIndustry("Design and Technology");
        forma.setDescription("A fictional independent studio bringing thoughtful design and dependable engineering to ambitious ideas.");
        User riley = account(new DemoAccounts.Account("RECRUITER", "Recruiter", names[6], emails[6] + "@demo.applymar.test"), PlatformRole.RECRUITER, false);
        User dev = account(new DemoAccounts.Account("RECRUITER", "Recruiter", names[7], emails[7] + "@demo.applymar.test"), PlatformRole.RECRUITER, false);
        recruiterProfile(riley, admin, false); recruiterProfile(dev, admin, false);
        member(orbit, riley); member(forma, dev);
        Job[] northstarJobs = {
                job(northstar, recruiter, "Data Analyst", JobStatus.PUBLISHED, WorkMode.HYBRID, today, 1),
                job(northstar, recruiter, "Mobile Developer", JobStatus.PUBLISHED, WorkMode.REMOTE, today, 2),
                job(northstar, recruiter, "DevOps Engineer", JobStatus.PUBLISHED, WorkMode.REMOTE, today, 3)
        };
        Job[] orbitJobs = new Job[4];
        Job[] formaJobs = new Job[4];
        String[] orbitTitles = {"Full Stack Engineer", "Product Manager", "Security Engineer", "Customer Success Lead"};
        String[] formaTitles = {"UI/UX Designer", "Creative Developer", "Design Systems Engineer", "Content Strategist"};
        for (int i = 0; i < 4; i++) {
            orbitJobs[i] = job(orbit, riley, orbitTitles[i], JobStatus.PUBLISHED, i % 2 == 0 ? WorkMode.REMOTE : WorkMode.HYBRID, today, i);
            formaJobs[i] = job(forma, dev, formaTitles[i], JobStatus.PUBLISHED, WorkMode.REMOTE, today, i);
        }
        ApplicationStatus[] stages = {ApplicationStatus.APPLIED, ApplicationStatus.SHORTLISTED, ApplicationStatus.INTERVIEW, ApplicationStatus.SELECTED, ApplicationStatus.REJECTED};
        for (int i = 0; i < 6; i++) {
            User candidate = account(new DemoAccounts.Account("CANDIDATE", "Candidate", names[i], emails[i] + "@demo.applymar.test"), PlatformRole.CANDIDATE, false);
            candidate.setEducation(i % 2 == 0 ? "B.Tech, Computer Science" : "M.Sc, Information Technology");
            for (int j = 0; j < northstarJobs.length; j++) {
                Application app = application(candidate, northstarJobs[j], null, stages[(i + j) % stages.length], today.minusDays(5 + i));
                if (app.getStatus() == ApplicationStatus.INTERVIEW) {
                    interview(app, InterviewRound.TECHNICAL, now.plus(Duration.ofDays(2 + j)), InterviewResult.SCHEDULED);
                }
            }
        }
        Application fullstack = application(main, orbitJobs[0], null, ApplicationStatus.INTERVIEW, today.minusDays(6));
        Application design = application(main, formaJobs[2], null, ApplicationStatus.APPLIED, today.minusDays(2));
        Application product = application(main, orbitJobs[1], null, ApplicationStatus.SHORTLISTED, today.minusDays(4));
        Interview upcoming = interview(fullstack, InterviewRound.HR, now.plus(Duration.ofDays(5)), InterviewResult.SCHEDULED);
        question(upcoming, "What would you improve in an everyday payment experience?", "Start with user research, remove unclear steps, and make payment status easy to understand.", "Product thinking");
        for (Application app : List.of(fullstack, design, product)) {
            checklist(app, "Read the team and product overview", ChecklistCategory.COMPANY_RESEARCH, true);
            checklist(app, "Practice a project walkthrough", ChecklistCategory.COMMUNICATION, false);
            checklist(app, "Prepare questions for the hiring team", ChecklistCategory.OTHER, false);
            reminder(app, null, "Prepare for " + app.getCompanyName(), ReminderType.FOLLOW_UP, now.plus(Duration.ofDays(2)), false);
        }
        for (Job job : List.of(orbitJobs[2], formaJobs[0])) {
            SavedJob saved = new SavedJob(); saved.setUser(main); saved.setJob(job); em.persist(saved);
        }
        notification(main, NotificationType.INTERVIEW_SCHEDULED, "A new conversation with OrbitPay", "Your HR interview is scheduled. Your preparation checklist is ready.", "INTERVIEW", upcoming.getId());
        notification(recruiter, NotificationType.APPLICATION_RECEIVED, "Your talent pipeline is growing", "New demo candidates have applied to Data Analyst, Mobile Developer, and DevOps Engineer roles.", "JOB", northstarJobs[0].getId());
        audit(admin, marker, "DEMO_DATA", null, "Added eight users, two employers, eleven jobs, and twenty-one applications. Existing demo edits preserved.");
        log.info("Expanded demo data with 8 users, 2 companies, 11 jobs, and 21 applications.");
    }

    private User account(DemoAccounts.Account account, PlatformRole role, boolean pending) {
        User user = new User();
        user.setName(account.name());
        user.setEmail(account.email());
        user.setPassword(encoder.encode(DemoAccounts.PASSWORD));
        user.setEmailVerified(true);
        user.setProfileCompleted(!pending);
        user.setAccountStatus(pending ? AccountStatus.PENDING_APPROVAL : AccountStatus.ACTIVE);
        user.getRoles().add(roles.findByName(role).orElseThrow());
        if (role == PlatformRole.RECRUITER) user.setRecruiterApprovalStatus(pending ? RecruiterApprovalStatus.PENDING_APPROVAL : RecruiterApprovalStatus.APPROVED);
        user.setPhone("+91 90000 00000");
        user.setEducation("B.Tech in Computer Science");
        user.setSkills(role == PlatformRole.CANDIDATE ? "Java, Spring Boot, React, SQL" : "Recruitment, Communication, Hiring operations");
        user.setBio("Fictional ApplyMar demo profile for exploring the " + role.name().toLowerCase() + " workspace.");
        users.save(user);
        if (role == PlatformRole.CANDIDATE) {
            CandidateProfile profile = new CandidateProfile();
            profile.setUser(user);
            profile.setExperienceYears(3);
            profile.setPreferredJobRoles("Frontend Engineer, Java Backend Developer");
            profile.setPreferredLocations("Bengaluru, Remote");
            profile.setWorkModePreferences("REMOTE,HYBRID");
            profile.setPortfolioUrl("https://example.test/portfolio");
            em.persist(profile);
        }
        return user;
    }

    private void recruiterProfile(User user, User admin, boolean pending) {
        RecruiterProfile profile = new RecruiterProfile();
        profile.setUser(user);
        profile.setJobTitle("Talent Acquisition Lead");
        profile.setDepartment("People and Culture");
        profile.setApprovalStatus(user.getRecruiterApprovalStatus());
        if (!pending) { profile.setApprovedBy(admin); profile.setApprovedAt(Instant.now()); }
        em.persist(profile);
    }

    private Company company(String name, String location, CompanyVerificationStatus status, User admin) {
        Company company = new Company();
        company.setName(name);
        company.setIndustry("Technology");
        company.setDescription("A fictional demo company building accessible digital products and supporting growing teams.");
        company.setWebsite("https://example.test/" + name.toLowerCase().replace(' ', '-'));
        company.setCompanySize("51-200");
        company.setLocation(location);
        company.setVerificationStatus(status);
        if (status == CompanyVerificationStatus.VERIFIED) { company.setVerifiedBy(admin); company.setVerifiedAt(Instant.now()); }
        em.persist(company);
        return company;
    }

    private void member(Company company, User user) {
        CompanyMember member = new CompanyMember();
        member.setCompany(company);
        member.setUser(user);
        member.setPermission(CompanyMemberPermission.OWNER);
        em.persist(member);
    }

    private Job job(Company company, User recruiter, String title, JobStatus status, WorkMode mode, LocalDate today, int offset) {
        Job job = new Job();
        job.setCompany(company);
        job.setCreatedBy(recruiter);
        job.setTitle(title);
        job.setDepartment("Engineering and Product");
        job.setCategory("Software and Design");
        job.setDescription("Join " + company.getName() + " as a " + title + " and help build reliable, accessible products for growing teams.");
        job.setResponsibilities("Collaborate with product and engineering; deliver maintainable work; review and improve team practices.");
        job.setRequirements("Strong fundamentals, clear communication, and experience delivering collaborative projects.");
        job.setBenefits("Flexible hours, learning budget, health coverage, and paid leave.");
        job.setQualification("Degree or equivalent practical experience");
        job.setExperienceMin(1);
        job.setExperienceMax(5);
        job.setJobType(JobType.FULL_TIME);
        job.setWorkMode(mode);
        job.setLocation(company.getLocation());
        job.setCurrency("INR");
        job.setSalaryMin(BigDecimal.valueOf(800000 + offset * 100000L));
        job.setSalaryMax(BigDecimal.valueOf(1600000 + offset * 100000L));
        job.setVacancies(2);
        job.setApplicationDeadline(today.plusDays(30 + offset));
        job.setExpectedJoiningDate(today.plusDays(60));
        job.setStatus(status);
        job.setCreatedAt(Instant.now().minus(Duration.ofDays(12 - offset)));
        if (status != JobStatus.DRAFT) job.setPublishedAt(Instant.now().minus(Duration.ofDays(10 - offset)));
        em.persist(job);
        return job;
    }

    private Application application(User candidate, Job job, String externalCompany, ApplicationStatus status, LocalDate applied) {
        Application app = new Application();
        app.setUser(candidate);
        app.setJob(job);
        app.setApplicationSource(job == null ? ApplicationSource.EXTERNAL : ApplicationSource.INTERNAL);
        app.setCompany(job == null ? null : job.getCompany());
        app.setCompanyName(job == null ? externalCompany : job.getCompany().getName());
        app.setJobTitle(job == null ? "Software Engineer" : job.getTitle());
        app.setJobDescription(job == null ? "Build and maintain web applications in a collaborative product team." : job.getDescription());
        app.setSnapshotCompanyName(app.getCompanyName());
        app.setSnapshotJobTitle(app.getJobTitle());
        app.setSnapshotJobDescription(app.getJobDescription());
        app.setJobType(JobType.FULL_TIME);
        app.setWorkMode(job == null ? WorkMode.REMOTE : job.getWorkMode());
        app.setLocation(job == null ? "Remote, India" : job.getLocation());
        app.setSalary("INR 8,00,000 - 16,00,000");
        app.setRecruiterName("Jordan Lee");
        app.setRecruiterEmail(DemoAccounts.ACCOUNTS.get(1).email());
        if (job == null) app.setJobUrl("https://example.test/jobs/software-engineer");
        app.setPriority(status == ApplicationStatus.INTERVIEW ? Priority.HIGH : Priority.MEDIUM);
        app.setFavourite(status == ApplicationStatus.INTERVIEW);
        app.setAppliedDate(applied);
        app.setDeadline(job == null ? applied.plusDays(45) : job.getApplicationDeadline());
        app.setCreatedAt(applied.atTime(9, 0).atZone(ZoneId.of("Asia/Kolkata")).toInstant());
        app.setUpdatedAt(Instant.now().minus(Duration.ofDays(1)));
        app.setStatusUpdatedAt(app.getCreatedAt());
        app.setStatus(status);
        em.persist(app);
        history(app, null, ApplicationStatus.APPLIED, app.getCreatedAt());
        if (status == ApplicationStatus.INTERVIEW || status == ApplicationStatus.SELECTED) {
            history(app, ApplicationStatus.APPLIED, ApplicationStatus.SHORTLISTED, app.getCreatedAt().plus(Duration.ofDays(1)));
            history(app, ApplicationStatus.SHORTLISTED, ApplicationStatus.INTERVIEW, app.getCreatedAt().plus(Duration.ofDays(2)));
            if (status == ApplicationStatus.SELECTED) history(app, ApplicationStatus.INTERVIEW, status, app.getCreatedAt().plus(Duration.ofDays(3)));
        } else if (status != ApplicationStatus.APPLIED) {
            history(app, ApplicationStatus.APPLIED, status, app.getCreatedAt().plus(Duration.ofDays(1)));
        }
        return app;
    }

    private void history(Application app, ApplicationStatus previous, ApplicationStatus next, Instant at) {
        ApplicationStatusHistory history = new ApplicationStatusHistory();
        history.setApplication(app);
        history.setPreviousStatus(previous);
        history.setNewStatus(next);
        history.setChangedAt(at);
        history.setNotes(previous == null ? "Application submitted" : "Demo hiring stage updated");
        app.setStatusUpdatedAt(at);
        em.persist(history);
    }

    private Interview interview(Application app, InterviewRound round, Instant at, InterviewResult result) {
        Interview interview = new Interview();
        interview.setApplication(app);
        interview.setRoundName(round);
        interview.setScheduledAt(at);
        interview.setMode(InterviewMode.ONLINE);
        interview.setVenue("https://example.test/demo-interview");
        interview.setInterviewer("Jordan Lee");
        interview.setResult(result);
        interview.setNotes("Prepare project examples and questions about the team.");
        em.persist(interview);
        return interview;
    }

    private void question(Interview interview, String text, String answer, String category) {
        InterviewQuestion question = new InterviewQuestion();
        question.setInterview(interview);
        question.setQuestion(text);
        question.setAnswer(answer);
        question.setCategory(category);
        em.persist(question);
    }

    private void checklist(Application app, String title, ChecklistCategory category, boolean completed) {
        ChecklistItem item = new ChecklistItem();
        item.setApplication(app);
        item.setTitle(title);
        item.setCategory(category);
        item.setCompleted(completed);
        if (completed) item.setCompletedAt(Instant.now().minus(Duration.ofDays(1)));
        em.persist(item);
    }

    private void reminder(Application app, Interview interview, String title, ReminderType type, Instant at, boolean completed) {
        Reminder reminder = new Reminder();
        reminder.setApplication(app);
        reminder.setInterview(interview);
        reminder.setTitle(title);
        reminder.setDescription("Demo task for " + app.getCompanyName() + ".");
        reminder.setType(type);
        reminder.setRemindAt(at);
        reminder.setCompleted(completed);
        if (completed) reminder.setCompletedAt(Instant.now());
        em.persist(reminder);
    }

    private void notification(User user, NotificationType type, String title, String message, String reference, Long id) {
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setReferenceType(reference);
        notification.setReferenceId(id);
        em.persist(notification);
    }

    private void audit(User actor, String action, String type, Long id, String reason) {
        AuditLog audit = new AuditLog();
        audit.setActor(actor);
        audit.setAction(action);
        audit.setEntityType(type);
        audit.setEntityId(id);
        audit.setReason(reason);
        em.persist(audit);
    }
}

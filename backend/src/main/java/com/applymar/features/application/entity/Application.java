package com.applymar.features.application.entity;

import com.applymar.features.application.enums.*;
import com.applymar.features.company.entity.Company;
import com.applymar.features.job.entity.Job;
import com.applymar.features.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.*;

@Entity
@Table(name = "applications",
        uniqueConstraints = @UniqueConstraint(name = "uk_application_candidate_job", columnNames = {"user_id", "job_id"}),
        indexes = {
        @Index(name = "idx_app_user", columnList = "user_id"),
        @Index(name = "idx_app_status", columnList = "status"),
        @Index(name = "idx_app_source", columnList = "application_source"),
        @Index(name = "idx_app_job", columnList = "job_id")
})
@Getter
@Setter
@NoArgsConstructor
public class Application {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "application_source", nullable = false, length = 20)
    private ApplicationSource applicationSource = ApplicationSource.EXTERNAL;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "job_id")
    private Job job;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id")
    private Company company;

    @Column(name = "snapshot_company_name", length = 150)
    private String snapshotCompanyName;

    @Column(name = "snapshot_job_title", length = 180)
    private String snapshotJobTitle;

    @Column(name = "snapshot_job_description", length = 5000)
    private String snapshotJobDescription;

    @Column(nullable = false)
    private boolean withdrawn;

    @Column(name = "company_name", nullable = false, length = 150)
    private String companyName;

    @Column(name = "job_title", nullable = false, length = 180)
    private String jobTitle;

    @Enumerated(EnumType.STRING)
    @Column(name = "job_type", length = 20)
    private JobType jobType;

    @Enumerated(EnumType.STRING)
    @Column(name = "work_mode", length = 20)
    private WorkMode workMode;

    @Column(length = 200)
    private String location;

    @Column(length = 100)
    private String salary;

    @Column(name = "job_url", length = 1000)
    private String jobUrl;

    @Column(name = "job_description", length = 5000)
    private String jobDescription;

    @Column(name = "recruiter_name", length = 120)
    private String recruiterName;

    @Column(name = "recruiter_email", length = 180)
    private String recruiterEmail;

    @Column(name = "recruiter_phone", length = 30)
    private String recruiterPhone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApplicationStatus status = ApplicationStatus.APPLIED;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Priority priority = Priority.MEDIUM;

    @Column(nullable = false)
    private boolean favourite;

    @Column(nullable = false)
    private boolean archived;

    @Column(name = "applied_date", nullable = false)
    private LocalDate appliedDate;

    private LocalDate deadline;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Column(name = "status_updated_at", nullable = false)
    private Instant statusUpdatedAt = Instant.now();

    @Version
    private Long version;

    @PreUpdate
    void touched() {
        updatedAt = Instant.now();
    }
}
package com.applymar.features.job.entity;
import com.applymar.features.application.enums.JobType; import com.applymar.features.application.enums.WorkMode;
import com.applymar.features.company.entity.Company; import com.applymar.features.job.enums.JobStatus; import com.applymar.features.user.entity.User;
import jakarta.persistence.*; import lombok.*; import java.math.BigDecimal; import java.time.*;
@Entity @Table(name="jobs",indexes={@Index(name="idx_job_status",columnList="status"),@Index(name="idx_job_company_status",columnList="company_id,status"),@Index(name="idx_job_deadline",columnList="application_deadline")})
@Getter @Setter @NoArgsConstructor
public class Job {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="company_id",nullable=false) private Company company;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="created_by",nullable=false) private User createdBy;
 @Column(nullable=false,length=180) private String title;
 @Column(length=150) private String department;
 @Column(length=100) private String category;
 @Column(length=5000) private String description;
 @Column(length=5000) private String responsibilities;
 @Column(length=5000) private String requirements;
 @Column(length=3000) private String benefits;
 @Column(length=1000) private String qualification;
 @Column(name="experience_min") private Integer experienceMin;
 @Column(name="experience_max") private Integer experienceMax;
 @Enumerated(EnumType.STRING) @Column(name="job_type",length=20) private JobType jobType;
 @Enumerated(EnumType.STRING) @Column(name="work_mode",length=20) private WorkMode workMode;
 @Column(length=200) private String location;
 @Column(name="salary_min",precision=12,scale=2) private BigDecimal salaryMin;
 @Column(name="salary_max",precision=12,scale=2) private BigDecimal salaryMax;
 @Column(nullable=false,length=10) private String currency="USD";
 @Column(nullable=false) private Integer vacancies=1;
 @Column(name="application_deadline") private LocalDate applicationDeadline;
 @Column(name="expected_joining_date") private LocalDate expectedJoiningDate;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) private JobStatus status=JobStatus.DRAFT;
 @Column(name="published_at") private Instant publishedAt;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt=Instant.now();
 @Column(name="updated_at",nullable=false) private Instant updatedAt=Instant.now();
 @Version private Long version;
 @PreUpdate void touched(){updatedAt=Instant.now();}
}

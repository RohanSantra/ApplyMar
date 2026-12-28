package com.applymar.features.candidate.entity;
import com.applymar.features.user.entity.User;
import jakarta.persistence.*; import lombok.*;
import java.time.Instant;
@Entity @Table(name="candidate_profiles", uniqueConstraints=@UniqueConstraint(name="uk_candidate_user",columnNames="user_id"))
@Getter @Setter @NoArgsConstructor
public class CandidateProfile {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @OneToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="user_id",nullable=false) private User user;
 @Column(name="resume_url",length=1000) private String resumeUrl;
 @Column(name="portfolio_url",length=1000) private String portfolioUrl;
 @Column(name="github_url",length=1000) private String githubUrl;
 @Column(name="linkedin_url",length=1000) private String linkedinUrl;
 @Column(name="preferred_job_roles",length=1000) private String preferredJobRoles;
 @Column(name="preferred_locations",length=1000) private String preferredLocations;
 @Column(name="work_mode_preferences",length=100) private String workModePreferences;
 @Column(name="experience_years") private Integer experienceYears;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt=Instant.now();
 @Column(name="updated_at",nullable=false) private Instant updatedAt=Instant.now();
 @PreUpdate void touched(){updatedAt=Instant.now();}
}

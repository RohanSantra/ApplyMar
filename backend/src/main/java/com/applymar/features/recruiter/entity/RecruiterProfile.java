package com.applymar.features.recruiter.entity;
import com.applymar.features.user.entity.User; import com.applymar.features.user.enums.RecruiterApprovalStatus;
import jakarta.persistence.*; import lombok.*; import java.time.Instant;
@Entity @Table(name="recruiter_profiles", uniqueConstraints=@UniqueConstraint(name="uk_recruiter_user",columnNames="user_id"))
@Getter @Setter @NoArgsConstructor
public class RecruiterProfile {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @OneToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="user_id",nullable=false) private User user;
 @Column(name="job_title",length=150) private String jobTitle;
 @Column(length=150) private String department;
 @Enumerated(EnumType.STRING) @Column(name="approval_status",nullable=false,length=30) private RecruiterApprovalStatus approvalStatus=RecruiterApprovalStatus.PENDING_APPROVAL;
 @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="approved_by") private User approvedBy;
 @Column(name="approved_at") private Instant approvedAt;
 @Column(name="rejection_reason",length=1000) private String rejectionReason;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt=Instant.now();
 @Column(name="updated_at",nullable=false) private Instant updatedAt=Instant.now();
 @PreUpdate void touched(){updatedAt=Instant.now();}
}

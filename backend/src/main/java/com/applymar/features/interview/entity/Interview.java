package com.applymar.features.interview.entity;
import com.applymar.features.application.entity.Application; import com.applymar.features.interview.enums.*;
import jakarta.persistence.*; import lombok.*; import java.time.Instant;

@Entity @Table(name="interviews",indexes=@Index(name="idx_interview_app",columnList="application_id"))
@Getter @Setter @NoArgsConstructor
public class Interview {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="application_id",nullable=false) private Application application;
 @Enumerated(EnumType.STRING) @Column(name="round_name",nullable=false,length=20) private InterviewRound roundName;
 @Column(name="scheduled_at",nullable=false) private Instant scheduledAt;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) private InterviewMode mode;
 @Column(length=1000) private String venue;
 @Column(length=120) private String interviewer;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) private InterviewResult result=InterviewResult.SCHEDULED;
 @Column(length=3000) private String notes;
 @Column(length=3000) private String feedback;
 @Column(name="self_rating") private Integer selfRating;
 @Column(name="improvement_areas",length=3000) private String improvementAreas;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt=Instant.now();
 @Column(name="updated_at",nullable=false) private Instant updatedAt=Instant.now();
 @PreUpdate void touched(){updatedAt=Instant.now();}
}

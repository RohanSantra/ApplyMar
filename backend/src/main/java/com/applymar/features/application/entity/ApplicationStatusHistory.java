package com.applymar.features.application.entity;
import jakarta.persistence.*; import lombok.*; import java.time.Instant;
import com.applymar.features.application.enums.ApplicationStatus;

@Entity @Table(name="application_status_history",indexes=@Index(name="idx_history_app",columnList="application_id"))
@Getter @Setter @NoArgsConstructor
public class ApplicationStatusHistory {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="application_id",nullable=false) private Application application;
 @Enumerated(EnumType.STRING) @Column(name="previous_status",length=20) private ApplicationStatus previousStatus;
 @Enumerated(EnumType.STRING) @Column(name="new_status",nullable=false,length=20) private ApplicationStatus newStatus;
 @Column(length=1000) private String notes;
 @Column(name="changed_at",nullable=false) private Instant changedAt=Instant.now();
}

package com.applymar.features.reminder.entity;
import com.applymar.features.application.entity.Application; import com.applymar.features.interview.entity.Interview; import com.applymar.features.reminder.enums.*;
import jakarta.persistence.*; import lombok.*; import java.time.Instant;

@Entity @Table(name="reminders",uniqueConstraints=@UniqueConstraint(name="uk_auto_interview_offset",columnNames={"interview_id","minutes_before"}),indexes=@Index(name="idx_reminder_app",columnList="application_id"))
@Getter @Setter @NoArgsConstructor
public class Reminder {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="application_id",nullable=false) private Application application;
 @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="interview_id") private Interview interview;
 @Column(nullable=false,length=180) private String title;
 @Column(length=1000) private String description;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) private ReminderType type;
 @Column(name="remind_at",nullable=false) private Instant remindAt;
 @Column(name="minutes_before") private Integer minutesBefore;
 @Column(name="in_app_enabled",nullable=false) private boolean inAppEnabled=true;
 @Column(name="email_enabled",nullable=false) private boolean emailEnabled;
 @Enumerated(EnumType.STRING) @Column(name="email_status",nullable=false,length=20) private EmailStatus emailStatus=EmailStatus.NOT_REQUIRED;
 @Column(name="email_sent_at") private Instant emailSentAt;
 @Column(name="email_attempts",nullable=false) private int emailAttempts;
 @Column(name="next_retry_at") private Instant nextRetryAt;
 @Column(name="last_email_error",length=1000) private String lastEmailError;
 @Column(name="processing_started_at") private Instant processingStartedAt;
 @Column(nullable=false) private boolean completed;
 @Column(name="completed_at") private Instant completedAt;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt=Instant.now();
 @Column(name="updated_at",nullable=false) private Instant updatedAt=Instant.now();
 @PreUpdate void touched(){updatedAt=Instant.now();}
}

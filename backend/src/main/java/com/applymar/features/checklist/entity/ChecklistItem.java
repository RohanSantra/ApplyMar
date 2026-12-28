package com.applymar.features.checklist.entity;
import com.applymar.features.application.entity.Application; import com.applymar.features.application.enums.Priority; import com.applymar.features.checklist.enums.ChecklistCategory;
import jakarta.persistence.*; import lombok.*; import java.time.*;

@Entity @Table(name="checklist_items",indexes=@Index(name="idx_checklist_app",columnList="application_id"))
@Getter @Setter @NoArgsConstructor
public class ChecklistItem {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="application_id",nullable=false) private Application application;
 @Column(nullable=false,length=180) private String title;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=30) private ChecklistCategory category;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) private Priority priority=Priority.MEDIUM;
 @Column(nullable=false) private boolean completed;
 @Column(name="due_at") private Instant dueAt;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt=Instant.now();
 @Column(name="completed_at") private Instant completedAt;
}

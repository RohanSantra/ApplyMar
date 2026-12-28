package com.applymar.features.notification.entity;
import com.applymar.features.notification.enums.NotificationType; import com.applymar.features.user.entity.User;
import jakarta.persistence.*; import lombok.*; import java.time.Instant;
@Entity @Table(name="notifications",indexes={@Index(name="idx_notification_user_read",columnList="user_id,read_at"),@Index(name="idx_notification_created",columnList="created_at")})
@Getter @Setter @NoArgsConstructor
public class Notification {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="user_id",nullable=false) private User user;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=40) private NotificationType type;
 @Column(nullable=false,length=180) private String title;
 @Column(nullable=false,length=2000) private String message;
 @Column(name="reference_type",length=40) private String referenceType;
 @Column(name="reference_id") private Long referenceId;
 @Column(name="read_at") private Instant readAt;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt=Instant.now();
}

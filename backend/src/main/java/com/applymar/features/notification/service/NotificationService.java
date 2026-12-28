package com.applymar.features.notification.service;
import com.applymar.common.exception.*; import com.applymar.common.util.SecurityUtils;
import com.applymar.features.notification.dto.NotificationDtos.NotificationResponse; import com.applymar.features.notification.entity.Notification; import com.applymar.features.notification.repository.NotificationRepository;
import com.applymar.features.user.entity.User; import com.applymar.features.user.repository.UserRepository;
import org.springframework.data.domain.*; import org.springframework.stereotype.Service; import org.springframework.transaction.annotation.Transactional;
import java.time.Instant; import java.util.Map;
import com.applymar.features.notification.enums.NotificationType;
import com.applymar.features.user.enums.PlatformRole;
@Service
public class NotificationService {
 @Transactional public void send(User user, NotificationType type, String title, String message, String referenceType, Long referenceId) {
  Notification notification = new Notification(); notification.setUser(user); notification.setType(type);
  notification.setTitle(title); notification.setMessage(message); notification.setReferenceType(referenceType); notification.setReferenceId(referenceId);
  notifications.save(notification);
 }
 @Transactional public void administrators(String title, String message, String referenceType, Long referenceId) {
  users.findAll().stream().filter(user -> user.getRoles().stream().anyMatch(role -> role.getName() == PlatformRole.ADMIN))
   .forEach(user -> send(user, NotificationType.SYSTEM_ANNOUNCEMENT, title, message, referenceType, referenceId));
 }
 private final NotificationRepository notifications; private final UserRepository users;
 public NotificationService(NotificationRepository notifications,UserRepository users){this.notifications=notifications;this.users=users;}
 private User current(){Long id=SecurityUtils.currentUserId();if(id==null)throw new UnauthorizedException("Not authenticated");return users.findById(id).orElseThrow(()->new ResourceNotFoundException("User not found"));}
 public Page<NotificationResponse> list(int page,int size){if(size<1||size>100)throw new BadRequestException("Page size must be between 1 and 100");return notifications.findByUserIdOrderByCreatedAtDesc(current().getId(),PageRequest.of(page,size)).map(n->new NotificationResponse(n.getId(),n.getType(),n.getTitle(),n.getMessage(),n.getReferenceType(),n.getReferenceId(),n.getReadAt(),n.getCreatedAt()));}
 public Map<String,Long> unreadCount(){return Map.of("count",notifications.countByUserIdAndReadAtIsNull(current().getId()));}
 @Transactional public NotificationResponse read(Long id){User u=current();Notification n=notifications.findByIdAndUserId(id,u.getId()).orElseThrow(()->new ResourceNotFoundException("Notification not found"));if(n.getReadAt()==null){n.setReadAt(Instant.now());notifications.save(n);}return new NotificationResponse(n.getId(),n.getType(),n.getTitle(),n.getMessage(),n.getReferenceType(),n.getReferenceId(),n.getReadAt(),n.getCreatedAt());}
 @Transactional public void readAll(){notifications.markAllRead(current().getId(),Instant.now());}
}

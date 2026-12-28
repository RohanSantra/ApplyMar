package com.applymar.features.notification.dto;
import com.applymar.features.notification.enums.NotificationType; import java.time.Instant;
public class NotificationDtos { public record NotificationResponse(Long id,NotificationType type,String title,String message,String referenceType,Long referenceId,Instant readAt,Instant createdAt) {} }

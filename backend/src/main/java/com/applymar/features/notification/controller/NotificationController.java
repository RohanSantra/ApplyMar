package com.applymar.features.notification.controller;
import com.applymar.common.response.ApiResponse; import com.applymar.features.notification.dto.NotificationDtos.NotificationResponse; import com.applymar.features.notification.service.NotificationService;
import org.springframework.data.domain.Page; import org.springframework.web.bind.annotation.*; import java.util.Map;
@RestController @RequestMapping("/api/notifications")
public class NotificationController {
 private final NotificationService service; public NotificationController(NotificationService service){this.service=service;}
 @GetMapping public ApiResponse<Page<NotificationResponse>> list(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size){return ApiResponse.ok("Notifications retrieved",service.list(page,size));}
 @GetMapping("/unread-count") public ApiResponse<Map<String,Long>> unread(){return ApiResponse.ok("Unread notification count",service.unreadCount());}
 @PatchMapping("/{id}/read") public ApiResponse<NotificationResponse> read(@PathVariable Long id){return ApiResponse.ok("Notification marked as read",service.read(id));}
 @PatchMapping("/read-all") public ApiResponse<Void> readAll(){service.readAll();return ApiResponse.ok("Notifications marked as read",null);}
}

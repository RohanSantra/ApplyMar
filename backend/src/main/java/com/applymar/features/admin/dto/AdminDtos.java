package com.applymar.features.admin.dto;
import com.applymar.features.company.enums.CompanyVerificationStatus; import com.applymar.features.user.enums.AccountStatus;
import jakarta.validation.constraints.*;
public class AdminDtos {
 public record AuditActor(Long id, String name) {}
 public record AuditResponse(Long id, AuditActor actor, String action, String entityType, Long entityId,
                             String reason, String metadata, java.time.Instant createdAt) {}
 public record StatusRequest(@NotNull AccountStatus status,@Size(max=1000) String reason) {}
 public record RecruiterApprovalRequest(@NotNull Boolean approved,@Size(max=1000) String reason) {}
 public record CompanyVerificationRequest(@NotNull CompanyVerificationStatus status,@Size(max=1000) String reason) {}
}

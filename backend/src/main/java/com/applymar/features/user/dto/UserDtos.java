package com.applymar.features.user.dto;

import com.applymar.features.user.enums.AccountStatus;
import com.applymar.features.user.enums.AuthProvider;
import com.applymar.features.user.enums.PlatformRole;
import com.applymar.features.user.enums.RecruiterApprovalStatus;
import jakarta.validation.constraints.*;

import java.util.Set;

public class UserDtos {
    public record ProfileResponse(@com.fasterxml.jackson.annotation.JsonUnwrapped UserResponse account,
                                  String phone, String education, String skills, String bio, String timezone) {}
    public record UserResponse(
            Long id,
            String name,
            String email,
            String avatarUrl,
            AuthProvider authProvider,
            boolean emailVerified,
            boolean hasPassword,
            boolean googleConnected,
            boolean emailRemindersEnabled,
            Set<PlatformRole> roles,
            Set<String> effectivePermissions,
            AccountStatus accountStatus,
            RecruiterApprovalStatus approvalStatus,
            boolean profileCompleted
    ) {}

    public record ProfileUpdateRequest(@NotBlank @Size(max=120) String name,@Size(max=500) String avatarUrl,@Size(max=30) String phone,@Size(max=200) String education,@Size(max=500) String skills,@Size(max=2000) String bio,@NotBlank @Size(max=60) String timezone) {}
    public record PasswordUpdateRequest(@NotBlank String currentPassword,@NotBlank @Size(min=8,max=100) String newPassword) {}
    public record PreferencesUpdateRequest(boolean emailRemindersEnabled) {}
}

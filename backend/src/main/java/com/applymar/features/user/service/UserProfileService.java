package com.applymar.features.user.service;

import com.applymar.common.exception.*;
import com.applymar.common.util.SecurityUtils;
import com.applymar.features.user.dto.UserDtos.*;
import com.applymar.features.user.entity.Role;
import com.applymar.features.user.entity.User;
import com.applymar.features.user.enums.PlatformRole;
import com.applymar.features.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.stream.Collectors;

@Service
public class UserProfileService {
    private final UserRepository users;
    private final PasswordEncoder encoder;

    public UserProfileService(UserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    private User current() {
        Long id = SecurityUtils.currentUserId();
        if (id == null) throw new UnauthorizedException("Not authenticated");
        return users.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public ProfileResponse get() { return response(current()); }

    @Transactional
    public ProfileResponse update(ProfileUpdateRequest r) {
        try { java.time.ZoneId.of(r.timezone().trim()); }
        catch (java.time.DateTimeException exception) { throw new BadRequestException("Choose a valid time zone, such as Asia/Kolkata."); }
        User u = current();
        u.setName(r.name().trim());
        u.setAvatarUrl(r.avatarUrl());
        u.setPhone(r.phone());
        u.setEducation(r.education());
        u.setSkills(r.skills());
        u.setBio(r.bio());
        u.setTimezone(r.timezone().trim());
        u.setProfileCompleted(true);
        return response(users.save(u));
    }

    @Transactional
    public void password(PasswordUpdateRequest r) {
        User u = current();
        if (u.getPassword() == null || !encoder.matches(r.currentPassword(), u.getPassword())) {
            throw new BadRequestException("Current password is incorrect");
        }
        u.setPassword(encoder.encode(r.newPassword()));
        users.save(u);
    }

    @Transactional
    public ProfileResponse preferences(PreferencesUpdateRequest r) {
        User u = current();
        if (r.emailRemindersEnabled() && !u.isEmailVerified()) {
            throw new BadRequestException("Email verification is required for email reminders");
        }
        u.setEmailRemindersEnabled(r.emailRemindersEnabled());
        return response(users.save(u));
    }

    private ProfileResponse response(User u) {
        Set<PlatformRole> roles = u.getRoles().stream().map(Role::getName).collect(Collectors.toSet());
        if (roles.isEmpty()) roles = Set.of(PlatformRole.CANDIDATE);
        Set<String> permissions = roles.stream().flatMap(role -> switch (role) {
            case CANDIDATE -> Set.of("application:manage-own", "profile:manage-own", "job:discover").stream();
            case RECRUITER -> Set.of("job:manage-company", "applicant:review-company", "profile:manage-own").stream();
            case ADMIN -> Set.of("platform:administer", "user:suspend", "recruiter:approve").stream();
        }).collect(Collectors.toSet());

        return new ProfileResponse(new UserResponse(
                u.getId(), u.getName(), u.getEmail(), u.getAvatarUrl(), u.getAuthProvider(),
                u.isEmailVerified(), u.getPassword() != null, u.getGoogleId() != null,
                u.isEmailRemindersEnabled(), roles, permissions, u.getAccountStatus(),
                u.getRecruiterApprovalStatus(), u.isProfileCompleted()
        ), u.getPhone(), u.getEducation(), u.getSkills(), u.getBio(), u.getTimezone());
    }
}

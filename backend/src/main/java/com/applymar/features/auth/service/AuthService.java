package com.applymar.features.auth.service;

import com.applymar.features.auth.dto.AuthDtos.*;
import com.applymar.features.user.dto.UserDtos.UserResponse;
import com.applymar.features.user.entity.Role;
import com.applymar.features.user.entity.User;
import com.applymar.features.user.enums.AccountStatus;
import com.applymar.features.user.enums.AuthProvider;
import com.applymar.features.user.enums.PlatformRole;
import com.applymar.features.user.enums.RecruiterApprovalStatus;
import com.applymar.features.user.repository.RoleRepository;
import com.applymar.features.user.repository.UserRepository;
import com.applymar.integrations.captcha.CaptchaService;
import com.applymar.common.exception.*;
import com.applymar.security.CustomUserDetails;
import com.applymar.features.notification.service.NotificationService;
import com.applymar.features.notification.enums.NotificationType;
import com.applymar.features.candidate.entity.CandidateProfile;
import com.applymar.features.recruiter.entity.RecruiterProfile;
import com.applymar.features.company.entity.Company;
import com.applymar.features.company.entity.CompanyMember;
import com.applymar.features.company.enums.CompanyMemberPermission;
import jakarta.persistence.EntityManager;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Set;
import java.util.concurrent.*;
import java.util.stream.Collectors;

@Service
public class AuthService {
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;
    private final AuthenticationManager authManager;
    private final CaptchaService captcha;
    private final EntityManager em;
    private final NotificationService notifications;
    private final ConcurrentMap<String, ConcurrentLinkedQueue<Long>> attempts = new ConcurrentHashMap<>();

    public AuthService(UserRepository users, RoleRepository roles, PasswordEncoder encoder,
                       AuthenticationManager authManager, CaptchaService captcha, EntityManager em, NotificationService notifications) {
        this.users = users;
        this.roles = roles;
        this.encoder = encoder;
        this.authManager = authManager;
        this.captcha = captcha;
        this.em = em;
        this.notifications = notifications;
    }

    private void rateLimit(String key) {
        long now = System.currentTimeMillis();
        var queue = attempts.computeIfAbsent(key, k -> new ConcurrentLinkedQueue<>());
        queue.removeIf(time -> time < now - 600000);
        queue.add(now);
        if (queue.size() > 10) throw new DuplicateResourceException("Too many login attempts. Please try later.");
    }

    @Transactional
    public UserResponse register(RegisterRequest request, HttpServletRequest http) {
        captcha.verify(request.captchaToken(), http.getRemoteAddr(), http);
        String email = normalizeEmail(request.email());
        if (users.existsByEmail(email)) throw new DuplicateResourceException("Email already registered");

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPassword(encoder.encode(request.password()));
        user.setAuthProvider(AuthProvider.LOCAL);
        user.setEmailVerified(false);
        user.setEmailRemindersEnabled(false);
        user.setAccountStatus(AccountStatus.ACTIVE);
        user.setProfileCompleted(false);
        user.getRoles().add(requireRole(PlatformRole.CANDIDATE));
        users.save(user);
        CandidateProfile profile = new CandidateProfile();
        profile.setUser(user);
        em.persist(profile);
        notifications.send(user, NotificationType.SYSTEM_ANNOUNCEMENT, "Welcome to ApplyMar", "Your next chapter starts here. Complete your profile and explore open roles.", "PROFILE", user.getId());
        return toResponse(user);
    }

    @Transactional
    public UserResponse registerRecruiter(RecruiterRegisterRequest request, HttpServletRequest http) {
        captcha.verify(request.captchaToken(), http.getRemoteAddr(), http);
        String email = normalizeEmail(request.email());
        if (users.existsByEmail(email)) throw new DuplicateResourceException("Email already registered");

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPassword(encoder.encode(request.password()));
        user.setAuthProvider(AuthProvider.LOCAL);
        user.setEmailVerified(false);
        user.setEmailRemindersEnabled(false);
        user.setAccountStatus(AccountStatus.PENDING_APPROVAL);
        user.setRecruiterApprovalStatus(RecruiterApprovalStatus.PENDING_APPROVAL);
        user.setProfileCompleted(false);
        user.getRoles().add(requireRole(PlatformRole.RECRUITER));
        users.save(user);
        RecruiterProfile profile = new RecruiterProfile();
        profile.setUser(user);
        profile.setJobTitle(request.jobTitle());
        em.persist(profile);
        Company company = new Company();
        company.setName(request.companyName().trim());
        em.persist(company);
        CompanyMember member = new CompanyMember();
        member.setCompany(company);
        member.setUser(user);
        member.setPermission(CompanyMemberPermission.OWNER);
        em.persist(member);
        notifications.administrators("New recruiter request", user.getName() + " has requested recruiter access for " + company.getName() + ".", "USER", user.getId());
        notifications.send(user, NotificationType.SYSTEM_ANNOUNCEMENT, "Request received", "Your recruiter account and company have been submitted for review.", "PROFILE", user.getId());
        return toResponse(user);
    }

    private Role requireRole(PlatformRole role) {
        return roles.findByName(role).orElseThrow(() ->
                new ResourceNotFoundException("Required role " + role + " is not provisioned"));
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    public Authentication login(LoginRequest request, HttpServletRequest httpRequest, String ip) {
        captcha.verify(request.captchaToken(), ip, httpRequest);
        String email = normalizeEmail(request.email());
        rateLimit(email + ":" + ip);

        Authentication authentication;
        try {
            authentication = authManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.password()));
        } catch (BadCredentialsException | DisabledException | LockedException e) {
            throw new UnauthorizedException("Invalid email or password or account is not active");
        }

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        var session = httpRequest.getSession(true);
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        httpRequest.changeSessionId();
        session.setAttribute("SESSION_USER_ID", ((CustomUserDetails) authentication.getPrincipal()).getId());
        return authentication;
    }

    public UserResponse current() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof CustomUserDetails details)) {
            throw new UnauthorizedException("Not authenticated");
        }
        return toResponse(users.findById(details.getId()).orElseThrow(() -> new UnauthorizedException("Account no longer exists")));
    }

    private UserResponse toResponse(User user) {
        Set<PlatformRole> roleNames = user.getRoles().stream()
                .map(Role::getName)
                .collect(Collectors.toSet());
        if (roleNames.isEmpty()) roleNames = Set.of(PlatformRole.CANDIDATE);

        Set<String> permissions = roleNames.stream()
                .flatMap(role -> switch (role) {
                    case CANDIDATE -> Set.of("application:manage-own", "profile:manage-own", "job:discover").stream();
                    case RECRUITER -> Set.of("job:manage-company", "applicant:review-company", "profile:manage-own").stream();
                    case ADMIN -> Set.of("platform:administer", "user:suspend", "recruiter:approve").stream();
                })
                .collect(Collectors.toSet());

        return new UserResponse(
                user.getId(), user.getName(), user.getEmail(), user.getAvatarUrl(),
                user.getAuthProvider(), user.isEmailVerified(), user.getPassword() != null,
                !isBlank(user.getGoogleId()), user.isEmailRemindersEnabled(), roleNames,
                permissions, user.getAccountStatus(), user.getRecruiterApprovalStatus(),
                user.isProfileCompleted()
        );
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}

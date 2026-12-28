package com.applymar.config;

import com.applymar.features.user.entity.Role;
import com.applymar.features.user.entity.User;
import com.applymar.features.user.enums.AccountStatus;
import com.applymar.features.user.enums.AuthProvider;
import com.applymar.features.user.enums.PlatformRole;
import com.applymar.features.user.repository.RoleRepository;
import com.applymar.features.user.repository.UserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.core.annotation.Order;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(0)
@EnableConfigurationProperties(AdminBootstrapProperties.class)
public class RoleBootstrap implements ApplicationRunner {
    private final RoleRepository roles;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AdminBootstrapProperties bootstrap;

    public RoleBootstrap(RoleRepository roles, UserRepository users, PasswordEncoder passwordEncoder,
                         AdminBootstrapProperties bootstrap) {
        this.roles = roles;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.bootstrap = bootstrap;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (PlatformRole roleName : PlatformRole.values()) {
            roles.findByName(roleName).orElseGet(() -> {
                Role role = new Role();
                role.setName(roleName);
                return roles.save(role);
            });
        }

        if (bootstrap.getEmail() == null || bootstrap.getEmail().isBlank()
                || bootstrap.getPassword() == null || bootstrap.getPassword().isBlank()) {
            return;
        }

        if (bootstrap.getPassword().length() < 12) {
            throw new IllegalStateException("APPLYMAR_ADMIN_PASSWORD must contain at least 12 characters");
        }

        String email = bootstrap.getEmail().trim().toLowerCase();
        Role admin = roles.findByName(PlatformRole.ADMIN).orElseThrow();

        if (users.existsByEmail(email)) {
            users.findByEmail(email).ifPresent(user -> {
                boolean changed = false;

                if (user.getAccountStatus() == AccountStatus.ACTIVE
                        && user.getRoles().stream().noneMatch(role -> role.getName() == PlatformRole.ADMIN)) {
                    user.getRoles().add(admin);
                    changed = true;
                }

                if (user.getRoles().stream().noneMatch(role -> role.getName() == PlatformRole.CANDIDATE)) {
                    Role candidate = roles.findByName(PlatformRole.CANDIDATE).orElseThrow();
                    user.getRoles().add(candidate);
                    changed = true;
                }

                if (changed) {
                    users.save(user);
                }
            });
            return;
        }

        User user = new User();
        user.setName("ApplyMar Administrator");
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(bootstrap.getPassword()));
        user.setAuthProvider(AuthProvider.LOCAL);
        user.setEmailVerified(true);
        user.setAccountStatus(AccountStatus.ACTIVE);
        user.setProfileCompleted(true);
        user.getRoles().add(admin);
        users.save(user);
    }
}

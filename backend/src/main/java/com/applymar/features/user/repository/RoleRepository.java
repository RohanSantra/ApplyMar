package com.applymar.features.user.repository;

import com.applymar.features.user.entity.Role;
import com.applymar.features.user.enums.PlatformRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, Long> {
    Optional<Role> findByName(PlatformRole name);
}

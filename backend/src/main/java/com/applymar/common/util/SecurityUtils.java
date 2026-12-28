package com.applymar.common.util;

import com.applymar.security.CustomUserDetails;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {
    private SecurityUtils() {}
    public static CustomUserDetails currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof CustomUserDetails user)) return null;
        return user;
    }
    public static Long currentUserId() { CustomUserDetails u = currentUser(); return u == null ? null : u.getId(); }
}

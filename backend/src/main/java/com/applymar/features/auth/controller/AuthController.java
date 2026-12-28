package com.applymar.features.auth.controller;

import com.applymar.features.auth.dto.AuthDtos.*;
import com.applymar.features.auth.service.AuthService;
import com.applymar.common.response.*;
import com.applymar.features.user.dto.UserDtos.UserResponse;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @GetMapping("/csrf")
    public ApiResponse<Map<String, String>> csrf(HttpServletRequest r, HttpServletResponse s) {
        CsrfToken token = (CsrfToken) r.getAttribute(CsrfToken.class.getName());
        if (token == null) token = (CsrfToken) r.getAttribute("_csrf");
        return ApiResponse.ok("CSRF token initialized", token == null ? Map.of() :
                Map.of("headerName", token.getHeaderName(), "token", token.getToken()));
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserResponse>> register(@Valid @RequestBody RegisterRequest request,
                                                               HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                ApiResponse.created("Registration successful", auth.register(request, http)));
    }

    @PostMapping("/register/recruiter")
    public ResponseEntity<ApiResponse<UserResponse>> registerRecruiter(
            @Valid @RequestBody RecruiterRegisterRequest request, HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(
                "Recruiter registration submitted for approval",
                auth.registerRecruiter(request, http)));
    }

    @PostMapping("/login")
    public ApiResponse<UserResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        auth.login(request, http, http.getRemoteAddr());
        return ApiResponse.ok("Login successful", auth.current());
    }

    @GetMapping("/me")
    public ApiResponse<UserResponse> me() {
        return ApiResponse.ok("Authenticated session restored", auth.current());
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        org.springframework.security.core.context.SecurityContextHolder.clearContext();
        return ApiResponse.ok("Logout successful", null);
    }
}

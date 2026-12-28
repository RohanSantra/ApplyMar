package com.applymar.features.auth.dto;

import jakarta.validation.constraints.*;

public class AuthDtos {
    public record RegisterRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            String captchaToken
    ) {}

    public record RecruiterRegisterRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @NotBlank @Size(max = 200) String companyName,
            @Size(max = 150) String jobTitle,
            String captchaToken
    ) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password, String captchaToken) {}
}
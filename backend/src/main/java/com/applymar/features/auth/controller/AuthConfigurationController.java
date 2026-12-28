package com.applymar.features.auth.controller;

import com.applymar.common.response.ApiResponse;
import com.applymar.config.IntegrationProperties;
import com.applymar.integrations.captcha.LocalCaptchaService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AuthConfigurationController {
    private final IntegrationProperties properties;
    private final LocalCaptchaService local;

    public AuthConfigurationController(IntegrationProperties properties, LocalCaptchaService local) {
        this.properties = properties;
        this.local = local;
    }

    @GetMapping("/api/public/auth-config")
    public ResponseEntity<ApiResponse<Configuration>> configuration() {
        String provider = properties.isRecaptchaEnabled() ? "RECAPTCHA" : local.enabled() ? "LOCAL" : "NONE";
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.ok("Authentication configuration",
                new Configuration(properties.isGoogleEnabled(), provider, properties.isRecaptchaEnabled() ? properties.getRecaptchaSiteKey() : null)));
    }

    @GetMapping("/api/public/captcha")
    public ResponseEntity<ApiResponse<LocalCaptchaService.Challenge>> challenge(HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.ok("Verification challenge", local.create(request)));
    }

    public record Configuration(boolean googleEnabled, String captchaProvider, String recaptchaSiteKey) {}
}

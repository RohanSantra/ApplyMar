package com.applymar.integrations.captcha;

import com.applymar.config.IntegrationProperties;
import com.applymar.common.exception.BadRequestException;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;

@Service
public class CaptchaService {
    private final IntegrationProperties properties;
    private final LocalCaptchaService local;
    private final RestClient client;

    public CaptchaService(IntegrationProperties properties, LocalCaptchaService local, RestClient.Builder builder) {
        this.properties = properties;
        this.local = local;
        this.client = builder.baseUrl("https://www.google.com").build();
    }

    @PostConstruct
    void validateConfiguration() {
        if (properties.isRecaptchaEnabled() && (properties.getRecaptchaSecret().isBlank() || properties.getRecaptchaSiteKey().isBlank())) {
            throw new IllegalStateException("RECAPTCHA_SITE_KEY and RECAPTCHA_SECRET_KEY are required when reCAPTCHA is enabled.");
        }
    }

    public void verify(String token, String remoteIp, HttpServletRequest request) {
        if (local.enabled()) { local.verify(token, request); return; }
        if (!properties.isRecaptchaEnabled()) return;
        if (token == null || token.isBlank()) throw new BadRequestException("Complete the CAPTCHA verification first.");
        try {
            var form = new LinkedMultiValueMap<String, String>();
            form.add("secret", properties.getRecaptchaSecret());
            form.add("response", token);
            if (remoteIp != null) form.add("remoteip", remoteIp);
            var result = client.post().uri("/recaptcha/api/siteverify").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form).retrieve().body(CaptchaVerificationResponse.class);
            if (result == null || !result.success()) throw new BadRequestException("CAPTCHA verification failed. Please try again.");
            String allowed = properties.getRecaptchaHostnames();
            if (allowed != null && !allowed.isBlank() && (result.hostname() == null || Arrays.stream(allowed.split(","))
                    .noneMatch(host -> host.trim().equalsIgnoreCase(result.hostname())))) {
                throw new BadRequestException("Invalid CAPTCHA hostname");
            }
        } catch (BadRequestException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Verification is temporarily unavailable. Please try again.");
        }
    }
}

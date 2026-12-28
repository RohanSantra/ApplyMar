package com.applymar.integrations.captcha;

import com.applymar.common.exception.BadRequestException;
import com.applymar.common.exception.ResourceNotFoundException;
import com.applymar.config.IntegrationProperties;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Service;

import java.io.Serializable;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.Clock;
import java.util.UUID;

/** A session-bound arithmetic challenge for local demonstrations. */
@Service
public class LocalCaptchaService {
    private static final String SESSION_KEY = "APPLYMAR_CAPTCHA";
    private final SecureRandom random = new SecureRandom();
    private final IntegrationProperties properties;
    private final Environment environment;
    private final Clock clock;

    public LocalCaptchaService(IntegrationProperties properties, Environment environment, Clock clock) {
        this.properties = properties;
        this.environment = environment;
        this.clock = clock;
    }

    public boolean enabled() {
        return properties.isLocalCaptchaEnabled() && !properties.isRecaptchaEnabled()
                && environment.acceptsProfiles(Profiles.of("dev & !prod"));
    }

    public Challenge create(HttpServletRequest request) {
        if (!enabled()) throw new ResourceNotFoundException("Local verification is unavailable");
        int left = random.nextInt(8) + 2;
        int right = random.nextInt(8) + 2;
        String id = UUID.randomUUID().toString();
        Instant expiry = clock.instant().plusSeconds(300);
        request.getSession(true).setAttribute(SESSION_KEY, new Answer(id, left + right, expiry));
        return new Challenge(id, left + " + " + right, expiry);
    }

    public void verify(String token, HttpServletRequest request) {
        var session = request.getSession(false);
        if (session == null) throw new BadRequestException("Complete the verification challenge first.");
        synchronized (session) {
            Object value = session.getAttribute(SESSION_KEY);
            session.removeAttribute(SESSION_KEY);
            if (!(value instanceof Answer answer) || !answer.expiresAt().isAfter(clock.instant())) {
                throw new BadRequestException("Verification expired. Please try a new challenge.");
            }
            if (token == null || !token.equals(answer.id() + ":" + answer.value())) {
                throw new BadRequestException("That answer is incorrect. Please try a new challenge.");
            }
        }
    }

    public record Challenge(String id, String prompt, Instant expiresAt) {}
    private record Answer(String id, int value, Instant expiresAt) implements Serializable {}
}

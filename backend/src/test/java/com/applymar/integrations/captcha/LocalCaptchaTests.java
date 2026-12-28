package com.applymar.integrations.captcha;

import com.applymar.common.exception.BadRequestException;
import com.applymar.config.IntegrationProperties;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockHttpServletRequest;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.*;

class LocalCaptchaTests {
    private final IntegrationProperties properties = new IntegrationProperties();
    private final MockEnvironment environment = new MockEnvironment();
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-12T10:00:00Z"), ZoneOffset.UTC);

    private LocalCaptchaService service() {
        properties.setLocalCaptchaEnabled(true);
        environment.setActiveProfiles("dev");
        return new LocalCaptchaService(properties, environment, clock);
    }

    private String solve(LocalCaptchaService.Challenge challenge) {
        String[] parts = challenge.prompt().split(" ");
        return challenge.id() + ":" + (Integer.parseInt(parts[0]) + Integer.parseInt(parts[2]));
    }

    @Test void correctAnswerWorksExactlyOnce() {
        var service = service(); var request = new MockHttpServletRequest();
        var challenge = service.create(request);
        assertThat(challenge.expiresAt()).isEqualTo(clock.instant().plusSeconds(300));
        service.verify(solve(challenge), request);
        assertThatThrownBy(() -> service.verify(solve(challenge), request)).isInstanceOf(BadRequestException.class);
    }

    @Test void incorrectAnswersAndRefreshedChallengesCannotBeReused() {
        var service = service(); var request = new MockHttpServletRequest();
        var original = service.create(request);
        assertThatThrownBy(() -> service.verify(original.id() + ":999", request)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.verify(solve(original), request)).isInstanceOf(BadRequestException.class);
        service.create(request);
        assertThatThrownBy(() -> service.verify(solve(original), request)).isInstanceOf(BadRequestException.class);
    }

    @Test void challengeIsBoundToItsSessionAndExpires() {
        var service = service(); var request = new MockHttpServletRequest();
        var challenge = service.create(request);
        assertThatThrownBy(() -> service.verify(solve(challenge), new MockHttpServletRequest())).isInstanceOf(BadRequestException.class);
        var expired = new LocalCaptchaService(properties, environment, Clock.offset(clock, Duration.ofSeconds(300)));
        assertThatThrownBy(() -> expired.verify(solve(challenge), request)).isInstanceOf(BadRequestException.class).hasMessageContaining("expired");
    }

    @Test void productionCannotEnableTheLocalChallenge() {
        var service = service();
        environment.setActiveProfiles("dev", "prod");
        assertThat(service.enabled()).isFalse();
        environment.setActiveProfiles("prod");
        assertThat(service.enabled()).isFalse();
        environment.setActiveProfiles("dev"); properties.setRecaptchaEnabled(true);
        assertThat(service.enabled()).isFalse();
    }
}

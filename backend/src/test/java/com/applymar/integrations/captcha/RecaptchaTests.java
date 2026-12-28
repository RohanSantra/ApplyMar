package com.applymar.integrations.captcha;

import com.applymar.common.exception.BadRequestException;
import com.applymar.config.IntegrationProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class RecaptchaTests {
    private CaptchaService service;
    private MockRestServiceServer server;
    @BeforeEach void setup() {
        var properties = new IntegrationProperties();
        properties.setRecaptchaEnabled(true); properties.setRecaptchaSecret("test-secret");
        properties.setRecaptchaSiteKey("test-site"); properties.setRecaptchaHostnames("example.test");
        var builder = RestClient.builder(); server = MockRestServiceServer.bindTo(builder).build();
        service = new CaptchaService(properties, new LocalCaptchaService(properties, new MockEnvironment(), Clock.systemUTC()), builder);
        service.validateConfiguration();
    }
    @Test void verifiedHostnameIsAccepted() {
        server.expect(requestTo("https://www.google.com/recaptcha/api/siteverify")).andRespond(withSuccess("{\"success\":true,\"hostname\":\"example.test\"}", MediaType.APPLICATION_JSON));
        service.verify("test-token", "127.0.0.1", new MockHttpServletRequest()); server.verify();
    }
    @Test void missingHostnameIsRejectedWhenAllowlistIsConfigured() {
        server.expect(requestTo("https://www.google.com/recaptcha/api/siteverify")).andRespond(withSuccess("{\"success\":true}", MediaType.APPLICATION_JSON));
        assertThatThrownBy(() -> service.verify("test-token", null, new MockHttpServletRequest())).isInstanceOf(BadRequestException.class);
    }
    @Test void invalidTokenIsRejected() {
        server.expect(requestTo("https://www.google.com/recaptcha/api/siteverify")).andRespond(withSuccess("{\"success\":false}", MediaType.APPLICATION_JSON));
        assertThatThrownBy(() -> service.verify("invalid", null, new MockHttpServletRequest())).isInstanceOf(BadRequestException.class);
    }
    @Test void serviceOutageFailsClosed() {
        server.expect(requestTo("https://www.google.com/recaptcha/api/siteverify")).andRespond(withServerError());
        assertThatThrownBy(() -> service.verify("test-token", null, new MockHttpServletRequest())).isInstanceOf(ResponseStatusException.class);
    }
}

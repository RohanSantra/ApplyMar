package com.applymar.integrations.captcha;

import com.applymar.demo.DemoAccounts;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"applymar.integrations.local-captcha-enabled=true", "spring.datasource.url=jdbc:h2:mem:captcha_flow;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE"})
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
@Transactional
class CaptchaFlowTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;

    @Test void configurationExposesOnlyPublicSettings() throws Exception {
        mvc.perform(get("/api/public/auth-config")).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.captchaProvider").value("LOCAL"))
                .andExpect(jsonPath("$.data.recaptchaSecret").doesNotExist());
    }

    @Test void passwordLoginRequiresAValidSingleUseChallenge() throws Exception {
        var session = new MockHttpSession();
        var credentials = new java.util.HashMap<>(Map.of("email", DemoAccounts.ACCOUNTS.getFirst().email(), "password", DemoAccounts.PASSWORD));
        mvc.perform(post("/api/auth/login").session(session).with(csrf()).contentType("application/json").content(json.writeValueAsString(credentials))).andExpect(status().isBadRequest());
        credentials.put("captchaToken", token(session));
        mvc.perform(post("/api/auth/login").session(session).with(csrf()).contentType("application/json").content(json.writeValueAsString(credentials))).andExpect(status().isOk());
        mvc.perform(post("/api/auth/login").session(session).with(csrf()).contentType("application/json").content(json.writeValueAsString(credentials))).andExpect(status().isBadRequest());
    }

    @Test void registrationCreatesLinkedCompanyAndRecruiterProfile() throws Exception {
        var session = new MockHttpSession();
        var body = Map.of("name", "New Recruiter", "email", "new.recruiter@example.test", "password", "Test@12345678", "companyName", "New Demo Company", "jobTitle", "Hiring Manager", "captchaToken", token(session));
        mvc.perform(post("/api/auth/register/recruiter").session(session).with(csrf()).contentType("application/json").content(json.writeValueAsString(body)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.approvalStatus").value("PENDING_APPROVAL"));
        assertThat(jdbc.queryForObject("select count(*) from company_members m join users u on u.id=m.user_id join companies c on c.id=m.company_id where u.email='new.recruiter@example.test' and c.name='New Demo Company'", Integer.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject("select count(*) from recruiter_profiles p join users u on u.id=p.user_id where u.email='new.recruiter@example.test' and p.job_title='Hiring Manager'", Integer.class)).isEqualTo(1);
    }

    private String token(MockHttpSession session) throws Exception {
        var result = mvc.perform(get("/api/public/captcha").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.answer").doesNotExist()).andReturn();
        var data = json.readTree(result.getResponse().getContentAsString()).get("data");
        String[] sum = data.get("prompt").asText().split(" ");
        return data.get("id").asText() + ":" + (Integer.parseInt(sum[0]) + Integer.parseInt(sum[2]));
    }
}

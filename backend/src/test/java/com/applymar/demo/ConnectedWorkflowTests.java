package com.applymar.demo;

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

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
@Transactional
class ConnectedWorkflowTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;

    @Test void recruiterDecisionsNotifyCandidatesAndIncludeTheirIdentity() throws Exception {
        var recruiter = login("RECRUITER");
        Long applicationId = jdbc.queryForObject("select min(id) from applications where status='APPLIED' and application_source='INTERNAL'", Long.class);
        var application = mvc.perform(get("/api/recruiter/applications/" + applicationId).session(recruiter))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.candidateName").isNotEmpty())
                .andExpect(jsonPath("$.data.candidateEmail").isNotEmpty()).andReturn();
        mvc.perform(patch("/api/recruiter/applications/" + applicationId + "/status").session(recruiter).with(csrf())
                .contentType("application/json").content("{\"status\":\"SHORTLISTED\",\"notes\":\"Good experience\"}"))
                .andExpect(status().isOk());
        String email = json.readTree(application.getResponse().getContentAsString()).at("/data/candidateEmail").asText();
        assertThat(jdbc.queryForObject("select count(*) from notifications n join users u on n.user_id=u.id where u.email=? and n.type='APPLICATION_SHORTLISTED' and n.reference_id=?", Integer.class, email, applicationId)).isGreaterThan(0);
    }

    @Test void applicationSubmissionNotifiesBothSides() throws Exception {
        var candidate = login("CANDIDATE");
        Long jobId = jdbc.queryForObject("select id from jobs where title='QA Engineer'", Long.class);
        var response = mvc.perform(post("/api/candidate/jobs/" + jobId + "/apply").session(candidate).with(csrf()))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.source").value("INTERNAL")).andReturn();
        Long id = json.readTree(response.getResponse().getContentAsString()).at("/data/id").asLong();
        assertThat(jdbc.queryForObject("select count(*) from notifications where reference_type='APPLICATION' and reference_id=? and type='APPLICATION_RECEIVED'", Integer.class, id)).isEqualTo(2);
    }

    @Test void approvalsRefreshExistingSessionsAndNotifyRecruiters() throws Exception {
        var pending = login("PENDING_RECRUITER");
        Long id = jdbc.queryForObject("select id from users where email='pending@demo.applymar.test'", Long.class);
        var admin = login("ADMIN");
        mvc.perform(patch("/api/admin/recruiters/" + id + "/approval").session(admin).with(csrf()).contentType("application/json")
                .content("{\"approved\":true,\"reason\":\"Company identity reviewed\"}")).andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").session(pending)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.approvalStatus").value("APPROVED"));
        assertThat(jdbc.queryForObject("select count(*) from notifications where user_id=? and type='RECRUITER_APPROVED'", Integer.class, id)).isEqualTo(1);
    }

    @Test void profileFieldsRoundTripAndInvalidTimezonesAreRejected() throws Exception {
        var candidate = login("CANDIDATE");
        var body = Map.of("name", "Avery Morgan", "phone", "+91 91234 56789", "education", "B.Tech", "skills", "React, Java", "bio", "Building accessible products", "timezone", "Asia/Kolkata");
        mvc.perform(put("/api/profile").session(candidate).with(csrf()).contentType("application/json").content(json.writeValueAsString(body)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.phone").value(body.get("phone")));
        mvc.perform(get("/api/profile").session(candidate)).andExpect(status().isOk()).andExpect(jsonPath("$.data.skills").value("React, Java"))
                .andExpect(jsonPath("$.data.timezone").value("Asia/Kolkata")).andExpect(jsonPath("$.data.password").doesNotExist());
        var invalid = new java.util.HashMap<>(body); invalid.put("timezone", "not-a-timezone");
        mvc.perform(put("/api/profile").session(candidate).with(csrf()).contentType("application/json").content(json.writeValueAsString(invalid))).andExpect(status().isBadRequest());
    }

    @Test void filtersAndApplicantPaginationUseDatabaseResults() throws Exception {
        mvc.perform(get("/api/public/jobs").param("search", "OrbitPay").param("workMode", "REMOTE").param("jobType", "FULL_TIME"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(2));
        var admin = login("ADMIN");
        mvc.perform(get("/api/admin/users").param("search", "Avery").session(admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(get("/api/admin/recruiters").session(admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(4));
        var recruiter = login("RECRUITER");
        Long jobId = jdbc.queryForObject("select id from jobs where title='Data Analyst'", Long.class);
        mvc.perform(get("/api/recruiter/jobs/" + jobId + "/applicants").param("size", "2").param("page", "1").session(recruiter))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(6)).andExpect(jsonPath("$.data.content.length()").value(2));
        Long foreignJob = jdbc.queryForObject("select id from jobs where title='Full Stack Engineer'", Long.class);
        mvc.perform(get("/api/recruiter/jobs/" + foreignJob + "/applicants").session(recruiter)).andExpect(status().isUnauthorized());
    }

    @Test void logoutEndsTheSessionWithoutRedirecting() throws Exception {
        var candidate = login("CANDIDATE");
        mvc.perform(post("/api/auth/logout").session(candidate).with(csrf())).andExpect(status().isNoContent())
                .andExpect(header().doesNotExist("Location"));
        assertThat(candidate.isInvalid()).isTrue();
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test void recruitersCanManageTheirOwnProfiles() throws Exception {
        var recruiter = login("RECRUITER");
        mvc.perform(get("/api/auth/me").session(recruiter)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.effectivePermissions").value(org.hamcrest.Matchers.hasItem("profile:manage-own")));
    }

    private MockHttpSession login(String role) throws Exception {
        var account = DemoAccounts.ACCOUNTS.stream().filter(entry -> entry.role().equals(role)).findFirst().orElseThrow();
        return (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json")
                .content(json.writeValueAsString(Map.of("email", account.email(), "password", DemoAccounts.PASSWORD))))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }
}

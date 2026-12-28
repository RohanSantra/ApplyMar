package com.applymar.demo;

import com.applymar.features.user.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
class DemoAccessTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired UserRepository users;
    @Autowired DemoDataSeeder seeder;

    @Test
    void advertisesAllDemoShortcuts() throws Exception {
        mvc.perform(get("/api/public/demo-accounts"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.data.accounts.length()").value(4))
                .andExpect(jsonPath("$.data.password").value(DemoAccounts.PASSWORD));
    }

    @Test
    void seedingIsIdempotentAndPreservesUserEdits() {
        assertThat(jdbc.queryForObject("select count(*) from users", Integer.class)).isEqualTo(14);
        assertThat(jdbc.queryForObject("select count(*) from jobs", Integer.class)).isEqualTo(17);
        assertThat(jdbc.queryForObject("select count(*) from applications", Integer.class)).isEqualTo(30);
        var candidate = users.findByEmail(DemoAccounts.ACCOUNTS.getFirst().email()).orElseThrow();
        String originalName = candidate.getName();
        candidate.setName("Edited demo name");
        users.save(candidate);
        try {
            seeder.run(new DefaultApplicationArguments());
            seeder.expand();
            assertThat(users.findById(candidate.getId()).orElseThrow().getName()).isEqualTo("Edited demo name");
            assertThat(jdbc.queryForObject("select count(*) from users", Integer.class)).isEqualTo(14);
            assertThat(jdbc.queryForObject("select count(*) from jobs", Integer.class)).isEqualTo(17);
            assertThat(jdbc.queryForObject("select count(*) from applications", Integer.class)).isEqualTo(30);
        } finally {
            candidate.setName(originalName);
            users.save(candidate);
        }
    }

    @ParameterizedTest
    @CsvSource({"CANDIDATE,CANDIDATE", "RECRUITER,RECRUITER", "ADMIN,ADMIN", "PENDING_RECRUITER,RECRUITER"})
    void allDemoAccountsUseRealRestorableSessions(String shortcut, String role) throws Exception {
        MockHttpSession session = login(shortcut);
        mvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.roles[0]").value(role));
        mvc.perform(get("/api/profile").session(session)).andExpect(status().isOk());
    }

    @Test
    void candidateDataIsAvailableAndAdminAccessIsDenied() throws Exception {
        MockHttpSession session = login("CANDIDATE");
        for (String path : new String[]{"/api/dashboard", "/api/applications", "/api/pipeline", "/api/interviews",
                "/api/questions", "/api/reminders", "/api/candidate/saved-jobs", "/api/notifications"}) {
            mvc.perform(get(path).session(session)).andExpect(status().isOk());
        }
        mvc.perform(get("/api/admin/users").session(session)).andExpect(status().isForbidden());
        mvc.perform(get("/api/recruiter/jobs").session(session)).andExpect(status().isForbidden());
        mvc.perform(get("/api/calendar").param("month", java.time.YearMonth.now().toString()).session(session)).andExpect(status().isOk());
        Long applicationId = jdbc.queryForObject("select min(id) from applications where user_id = ? and status = 'INTERVIEW'", Long.class,
                users.findByEmail(DemoAccounts.ACCOUNTS.getFirst().email()).orElseThrow().getId());
        mvc.perform(get("/api/applications/" + applicationId + "/checklist").session(session)).andExpect(status().isOk());
    }

    @Test
    void recruiterCanReadSeededCompanyJobsAndApplicants() throws Exception {
        MockHttpSession session = login("RECRUITER");
        mvc.perform(get("/api/recruiter/company").session(session)).andExpect(status().isOk());
        mvc.perform(get("/api/recruiter/jobs").session(session)).andExpect(status().isOk());
        Long jobId = jdbc.queryForObject("select id from jobs where title = 'Frontend Engineer'", Long.class);
        mvc.perform(get("/api/recruiter/jobs/" + jobId + "/applicants").session(session)).andExpect(status().isOk());
        mvc.perform(get("/api/admin/users").session(session)).andExpect(status().isForbidden());
    }

    @Test
    void adminCanReadUsersCompaniesApprovalsAndAuditLogs() throws Exception {
        MockHttpSession session = login("ADMIN");
        for (String path : new String[]{"/api/admin/users", "/api/admin/recruiters", "/api/admin/companies", "/api/admin/audit-logs"}) {
            var result = mvc.perform(get(path).session(session)).andExpect(status().isOk()).andReturn();
            assertThat(result.getResponse().getContentAsString()).doesNotContain("\"password\"", "googleId");
        }
    }

    @Test
    void publicJobsArePopulated() throws Exception {
        mvc.perform(get("/api/public/jobs")).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(15));
    }

    @Test
    void pendingRecruiterIsAuthenticatedButCannotManageJobs() throws Exception {
        MockHttpSession session = login("PENDING_RECRUITER");
        mvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.approvalStatus").value("PENDING_APPROVAL"));
        mvc.perform(get("/api/recruiter/jobs").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void demoCredentialsStillRequireCsrfAndCorrectPassword() throws Exception {
        var credentials = Map.of("email", DemoAccounts.ACCOUNTS.getFirst().email(), "password", DemoAccounts.PASSWORD);
        mvc.perform(post("/api/auth/login").contentType("application/json").content(json.writeValueAsString(credentials)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json")
                .content(json.writeValueAsString(Map.of("email", credentials.get("email"), "password", "wrong-password"))))
                .andExpect(status().isUnauthorized());
    }

    private MockHttpSession login(String shortcut) throws Exception {
        var account = DemoAccounts.ACCOUNTS.stream().filter(entry -> entry.role().equals(shortcut)).findFirst().orElseThrow();
        var result = mvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json")
                        .content(json.writeValueAsString(Map.of("email", account.email(), "password", DemoAccounts.PASSWORD))))
                .andExpect(status().isOk()).andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }
}

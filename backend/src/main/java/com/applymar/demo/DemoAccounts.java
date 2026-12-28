package com.applymar.demo;

import java.util.List;

/** Public credentials for the isolated development dataset. */
public final class DemoAccounts {
    public static final String PASSWORD = "Demo@12345678";
    public static final String SEED_ACTION = "DEMO_DATA_SEEDED_V1";
    public static final List<Account> ACCOUNTS = List.of(
            new Account("CANDIDATE", "Candidate", "Avery Morgan", "candidate@demo.applymar.test"),
            new Account("RECRUITER", "Recruiter", "Jordan Lee", "recruiter@demo.applymar.test"),
            new Account("ADMIN", "Admin", "Morgan Ellis", "admin@demo.applymar.test"),
            new Account("PENDING_RECRUITER", "Pending recruiter", "Taylor Quinn", "pending@demo.applymar.test")
    );

    private DemoAccounts() {}

    public record Account(String role, String label, String name, String email) {}
    public record Access(String password, List<Account> accounts) {}
}

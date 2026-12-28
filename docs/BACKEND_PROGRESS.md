# ApplyMar 2.0 Backend Progress

## Baseline

- Original baseline: Java 21 / Spring Boot 3.5.7 / Maven; current runtime target: Java 25 (LTS).
- The existing 82-source-file implementation compiled successfully before refactoring.
- Existing trackers, sessions, OAuth, CAPTCHA, reminders, checklists, interviews, applications and dashboard features are preserved.
- Recruitment platform additions compile successfully at 127 Java sources.

## Implemented

- [x] Baseline compile and repository inventory.
- [x] Monorepo path audit.
- [x] Versioned recruitment migration and migration plan.
- [x] CANDIDATE, RECRUITER and ADMIN platform roles.
- [x] Account statuses and recruiter approval states.
- [x] Secure environment-backed administrator bootstrap.
- [x] Recruiter registration pending approval.
- [x] Role-based request authorization and method security support.
- [x] Suspended/disabled account session enforcement.
- [x] Candidate and recruiter profile domain models.
- [x] Company and company-membership entities.
- [x] Recruiter job draft, edit, publish, pause, close and archive operations.
- [x] Public published-job discovery and job detail routes.
- [x] Internal and external application source support.
- [x] Atomic internal application creation with initial history and default checklist.
- [x] Database duplicate application constraint and application optimistic locking.
- [x] Recruiter cross-company applicant protection.
- [x] Persistent notification entities and notification APIs.
- [x] Saved-job entities and candidate saved-job APIs.
- [x] Administrator account status, recruiter approval, company verification and audit APIs.

## Remaining follow-up

- Expand recruiter interview/evaluation endpoints beyond the existing tracker interview implementation.
- Add email delivery persistence/outbox and notification event listeners.
- Add H2-backed security/service integration tests and H2 is not a production database.
- Add complete mock response and Postman coverage for every new role namespace.
- Reconcile `database/schema.sql` with every JPA entity and run the versioned migration against a disposable MySQL database.
- Add recruiter profile creation and candidate profile CRUD endpoints for all requested profile fields.

## Validation

- Java 25 runtime migration: `mvnw.cmd clean verify` successful; 1 existing test passed.
- `mvnw.cmd clean compile`: successful.
- `mvnw.cmd test`: successful; 1 existing test passed.
- Final `mvnw.cmd clean package` is required after documentation and migration reconciliation.
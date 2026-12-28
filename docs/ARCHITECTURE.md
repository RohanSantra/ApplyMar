# Architecture

ApplyMar 2.0 is a feature-based modular monolith using Spring MVC, Spring Data JPA/Hibernate and HTTP-session Spring Security. The initial deployment remains one Spring Boot application.

## Module boundaries

- `auth`: session login, logout, CSRF, candidate/recruiter registration and OAuth session restoration.
- `user`, `candidate`, `recruiter`: profile and role data.
- `company`: company verification and recruiter membership.
- `job`: job lifecycle and public discovery.
- `application`: shared external tracker and internal recruitment application workflows.
- `pipeline`, `interview`, `checklist`, `reminder`: existing candidate and recruitment workflows.
- `notification`, `bookmark`, `calendar`: candidate-facing persistent features.
- `admin`, `audit`, `moderation`, `settings`: platform governance.

## Authorization

The platform uses `CANDIDATE`, `RECRUITER` and `ADMIN` roles in `roles` and `user_roles`. Account status is enforced by Spring Security and `AccountStatusFilter`. Recruiter operations also validate approval status and company membership. Public registration cannot create an administrator.

## Data consistency

Application creation creates application, initial history and default checklist inside one transaction. Internal applications use a database unique constraint on `(user_id, job_id)`, optimistic locking on applications/jobs, and a snapshot of key job details.

## Automation

Spring application events and scheduling support future decoupled workflows. External SMTP delivery and durable event delivery must use persisted delivery/outbox records; Spring events alone are not guaranteed across server crashes.

## Compatibility

Existing `/api/applications` routes remain the compatibility API for the original tracker. New role namespaces are `/api/candidate`, `/api/recruiter`, `/api/admin`, `/api/public`, `/api/notifications` and `/api/profile`.
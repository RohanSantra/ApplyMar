# API Contract

All successful JSON uses the existing `{success,message,data}` envelope. Errors use `{success,message,data,errors}`. IDs are numeric, enum values are uppercase strings, timestamps are ISO 8601 and page size is capped at 100.

## Authentication

- `GET /api/public/auth-config` returns public `googleEnabled`, `captchaProvider` (`NONE`, `LOCAL`, `RECAPTCHA`) and `recaptchaSiteKey`. Secrets are excluded.
- `GET /api/public/captcha` returns a development-only, session-bound `{id,prompt,expiresAt}` challenge. Send `captchaToken` as `id:answer` for local verification. Every attempt consumes the challenge; refresh after failed attempts. Local verification expires after five minutes and is unavailable with `prod` active.
- `GET /api/public/demo-accounts` exposes the intentional development demo credentials only when demo mode is enabled; it is excluded from production.

- `GET /api/auth/csrf` public — initialize CSRF and return `headerName` and `token`.
- `POST /api/auth/register` public candidate registration — request `{name,email,password,captchaToken}`.
- `POST /api/auth/register/recruiter` public recruiter registration — request `{name,email,password,companyName,jobTitle,captchaToken}`. Creates `PENDING_APPROVAL` account status and `PENDING_APPROVAL` recruiter approval.
- `POST /api/auth/login` public — `{email,password,captchaToken}`.
- `GET /api/auth/me` authenticated — role-aware current user response.
- `POST /api/auth/logout` authenticated, CSRF protected; returns 204 and invalidates the session without redirects.
- OAuth: `/oauth2/authorization/google`, `/login/oauth2/code/google`.

Role-aware responses include `roles`, `effectivePermissions`, `accountStatus`, `approvalStatus`, `profileCompleted`, `emailVerified`, `authProvider`, `hasPassword`, `googleConnected` and `emailRemindersEnabled`. Passwords and secrets are never returned.

## Candidate APIs

- `POST /api/candidate/jobs/{id}/apply` — apply internally to a published, verified-company job.
- `POST /api/candidate/applications/external` — retain the existing manual external application workflow.
- `GET /api/candidate/applications` compatibility route is implemented through existing application APIs under `/api/applications`.
- `GET /api/candidate/saved-jobs` — paginated saved jobs.
- `POST /api/candidate/saved-jobs/{jobId}` — save a job.
- `DELETE /api/candidate/saved-jobs/{jobId}` — remove a saved job.

Existing candidate-owned application, pipeline, checklist, interview, reminder and calendar routes remain available. Candidates cannot change hiring status or editing fields for internal applications.

## Public job discovery

- `GET /api/public/jobs?page=&size=&search=&sort=&workMode=&jobType=` — published, verified-company jobs whose deadline is valid. Search includes role, description, company and location. Optional enum filters combine with search.
- `GET /api/public/jobs/{id}` — public job details.

## Recruiter APIs

- `GET /api/recruiter/company`, `POST /api/recruiter/company`, `PUT /api/recruiter/company`.
- `GET /api/recruiter/jobs?page=&size=` — company jobs.
- `POST /api/recruiter/jobs` — create a DRAFT job.
- `GET /api/recruiter/jobs/{id}`, `PUT /api/recruiter/jobs/{id}`.
- `PATCH /api/recruiter/jobs/{id}/status` request `{status}` where status is DRAFT, PUBLISHED, PAUSED, CLOSED or ARCHIVED.
- `GET /api/recruiter/jobs/{jobId}/applicants?page=&size=`.
- `GET /api/recruiter/applications/{id}`.
- `PATCH /api/recruiter/applications/{id}/status` request `{status,notes}`.
- `GET /api/recruiter/jobs/{jobId}/pipeline?page=&size=`.

Recruiters require an active approved account and an active company membership. Cross-company resource access is forbidden.

## Notifications

- `GET /api/notifications?page=&size=`.
- `GET /api/notifications/unread-count` returns `{count}`.
- `PATCH /api/notifications/{id}/read`.
- `PATCH /api/notifications/read-all`.

## Administrator APIs

- `GET /api/admin/users?page=&size=&search=`.
- `GET /api/admin/users/{id}`.
- `PATCH /api/admin/users/{id}/status` request `{status,reason}`.
- `GET /api/admin/recruiters?page=&size=`.
- `PATCH /api/admin/recruiters/{id}/approval` request `{approved,reason}`.
- `GET /api/admin/companies?page=&size=`.
- `PATCH /api/admin/companies/{id}/verification` request `{status,reason}`.
- `GET /api/admin/audit-logs?page=&size=`.

Suspension and rejection require reasons. Administrator endpoints require `ROLE_ADMIN`.

## Existing tracker compatibility

- `GET/POST /api/applications`, `GET/PUT/DELETE /api/applications/{id}`.
- `PATCH /api/applications/{id}/status|favourite|archive`, `POST /api/applications/{id}/duplicate`, `GET /api/applications/{id}/history`.
- `GET /api/pipeline`; existing interview, question, checklist, reminder, dashboard and calendar endpoints remain compatible.

## Standard errors

- `400` validation or business-rule failure.
- `401` unauthenticated session.
- `403` forbidden role, account status, CSRF or cross-company access.
- `404` resource missing or inaccessible.
- `409` duplicate/conflict.
- `503` external integration unavailable.

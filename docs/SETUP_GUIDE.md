# Setup

Prerequisites: JDK 21 (LTS) and the included Maven wrapper. MySQL 8+ is required for production deployments.

## Database profiles

- Default/local runtime: the `dev` profile uses a file-backed H2 database in `backend/data/`.
- Development: H2 with `ddl-auto=update`; no MySQL server or credentials are required.
- Production: explicitly set `spring.profiles.active=prod` and configure MySQL with `ddl-auto=validate`.
- Tests: `spring.profiles.active=test` uses a dedicated in-memory H2 database.

## Demo data and role shortcuts

Starting the default `dev` backend fills its database with a complete demo dataset once, after roles have been provisioned. Existing records are preserved. The seed is transactional and records a completion event (`DEMO_DATA_SEEDED_V1`) in the audit log; subsequent starts preserve changes without duplicating or resetting the dataset. If a reserved demo email already exists before the first seed, seeding is skipped to preserve that account.

Run the frontend with `cd frontend` followed by `npm.cmd run dev` on Windows (`npm run dev` elsewhere). Open `http://localhost:5173/#/login` and use a demo role button. Candidate, Recruiter, Admin and Pending recruiter are available. The workspace also includes a **Demo as** account switcher. Shortcuts authenticate through the ordinary password login endpoint, including CSRF, account status checks and session creation. If reCAPTCHA is enabled, complete it on the login page first.

The shared demo password is `Demo@12345678`. Emails are `candidate@demo.applymar.test`, `recruiter@demo.applymar.test`, `admin@demo.applymar.test`, and `pending@demo.applymar.test`. Two additional candidates (`sam@demo.applymar.test` and `priya@demo.applymar.test`) populate recruiter applicant lists using the same password.

The seed includes verified Northstar Labs, OrbitPay and Forma Studio, pending Cedar Health, published/draft/closed jobs, internal and external applications in every hiring stage, upcoming and completed interviews, question answers, preparation checklists, reminders, saved jobs, notifications, and administrative audit events. The two seed stages total 14 demo users, 4 companies, 17 jobs and 30 applications. The `DEMO_DATA_EXPANDED_V2` audit marker records the additive second stage, including for databases seeded before this update. Dates are relative to each seed time. Demo email reminders are disabled.

## CAPTCHA and connected authentication

The default development profile enables a local arithmetic CAPTCHA. Challenges are tied to the browser session, expire after five minutes, and are consumed on every submission, including incorrect answers. Refreshing replaces the previous challenge. Both password sign-in and candidate/recruiter registration validate the answer on the server. Demo role switching uses the same flow. Set `LOCAL_CAPTCHA_ENABLED=false` to turn off the local challenge. It is never available when `prod` is active.

For Google reCAPTCHA v2 checkbox verification, register your domains with Google and provide:

```powershell
$env:RECAPTCHA_ENABLED="true"
$env:RECAPTCHA_SITE_KEY="<public-site-key>"
$env:RECAPTCHA_SECRET_KEY="<private-secret-key>"
$env:RECAPTCHA_ALLOWED_HOSTNAMES="localhost,your-domain.example"
```

Restart the backend after setting these variables. The frontend reads public authentication settings from `/api/public/auth-config`, including the site key; secrets stay on the backend. Google reCAPTCHA takes precedence over local verification. Startup fails if enabled reCAPTCHA is missing either key. Failed verification and verification-service outages prevent login/registration. Google sign-in appears only when its backend integration is enabled. SMTP and Google OAuth still require their own credentials.

Recruiter registration creates the pending recruiter profile, company and owner membership. Administrative approvals update existing sessions when refreshed. Application submission notifies the candidate and recruiter; recruiter decisions notify the candidate; recruiter approvals and company verification also create notifications. Applicant lists include candidate identity and paginate in the database. Profile fields persist across edits and reloads. Public search supports company names and combines `workMode` and `jobType` filters.

When an editor recompiles Lombok classes in `target/classes` during Maven commands, use `./mvnw.cmd -Pverification test` and `./mvnw.cmd -Pverification spring-boot:run`. This optional profile uses `target/verification` to isolate Maven output from editor builds.

`GET /api/public/demo-accounts` advertises the local demo credentials and shortcuts only when demo mode is enabled. Seeding and this endpoint require `dev` and exclude `prod`, even if both profiles are activated. Set `APPLYMAR_DEMO_ENABLED=false` before startup to disable demo mode. Disabling it preserves any records already seeded; keep the local demo database separate from production. The SQL in `database/sample-data.sql` provides read-only verification queries; no manual password hash replacement is needed.

For a production MySQL deployment, set these environment variables before starting the backend:

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/applymar_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="<dedicated-mysql-user>"
$env:DB_PASSWORD="<mysql-password>"
```

Do not use `root` for the application. The database user needs normal CRUD privileges on `applymar_db`, not administrative privileges.

1. For production, create or verify `applymar_db`; the application and migration scripts must not delete or reset existing data.
2. Apply `database/migrations/V2__applymar_recruitment_platform.sql` once to an existing ApplyMar database. Use the migration tool or DBA process appropriate for your environment.
3. Set `spring.profiles.active=prod` for production. Local runs default to `dev`.
4. Ensure the terminal is using JDK 21. If needed, set `JAVA_HOME` to the JDK 21 installation and prepend its `bin` directory to `PATH`.
5. Run backend commands from `backend/`:
   ```powershell
   cd backend
   .\mvnw.cmd clean compile
   .\mvnw.cmd test
   .\mvnw.cmd spring-boot:run
   ```

For production, activate the production profile and run with MySQL credentials configured. For test execution:

```powershell
cd backend
.\mvnw.cmd test -Dspring.profiles.active=test
```

Optional environment variables include `FRONTEND_URL`, `SESSION_COOKIE_SECURE`, `APPLYMAR_ADMIN_EMAIL`, `APPLYMAR_ADMIN_PASSWORD`, Google OAuth settings, reCAPTCHA settings and SMTP settings. Never place database or administrator passwords in source-controlled files.

For the React/Vite application in `frontend/`, proxy `/api`, `/oauth2` and `/login/oauth2` to `http://localhost:8080` and use Axios `withCredentials: true`.

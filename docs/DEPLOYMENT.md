# Deployment

## Render free preview

Live preview URL: [https://applymar.onrender.com](https://applymar.onrender.com) (health check: `/api/health`).

This repository includes a one-service deployment: Render builds the Vite frontend, packages it into the Spring Boot jar, and runs the jar as a Docker web service. The React app and API share a host, so session cookies stay same-origin.

### Setup

1. Push this project to a private GitHub repository. Keep `.env`, `backend/.env`, database files, and build output out of Git.
2. In Render, connect GitHub under **Account Settings → Git Deployment Credentials** and grant access to the private ApplyMar repository.
3. Create a Render Blueprint from the repository. Render reads `render.yaml` from the selected branch. Review the planned service and apply it.
4. Wait for the Docker build and deploy to finish. Check `/api/health` on the generated `onrender.com` URL.
5. To create an initial administrator, add `APPLYMAR_ADMIN_EMAIL` and `APPLYMAR_ADMIN_PASSWORD` in the service's private environment settings. The password must have at least 12 characters. Redeploy after adding them.

The included Blueprint selects the free web-service plan in Singapore. The service uses the `render` Spring profile, enables the seeded demo dataset and UI quick logins (`APPLYMAR_DEMO_ENABLED=true`) for testing, enables the local arithmetic CAPTCHA, and sets secure session cookies. Set `APPLYMAR_DEMO_ENABLED=false` in Render to disable demo data and quick logins.

### Database and free-tier limits

Without database environment variables, the service uses in-memory H2. Free Render web services sleep after 15 idle minutes; in-memory data is lost when the process stops, restarts, or redeploys. This makes the default configuration a preview only. Do not use it for real applicant information or persistent records.

To use a persistent external database, set these service variables in Render:

| Variable | Purpose |
| --- | --- |
| `DB_URL` | JDBC connection URL |
| `DB_USERNAME` | Database user |
| `DB_PASSWORD` | Database password |
| `DB_DRIVER` | JDBC driver class; defaults to `org.h2.Driver` |
| `DB_DIALECT` | Hibernate dialect; defaults to `org.hibernate.dialect.H2Dialect` |
| `DDL_AUTO` | Schema action; defaults to `update` in the Render profile |

For the existing MySQL driver, use `com.mysql.cj.jdbc.Driver` and `org.hibernate.dialect.MySQLDialect`. Store every credential in Render's environment settings, never in Git. Review the chosen database provider's free-tier retention and backup terms before storing real data.

### Optional integrations

- `APPLYMAR_ADMIN_EMAIL` and `APPLYMAR_ADMIN_PASSWORD`: create the first administrator on startup when no user with that email exists.
- `GOOGLE_LOGIN_ENABLED`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET`: configure Google OAuth and register the service URL plus `/login/oauth2/code/google` as the callback.
- `RECAPTCHA_ENABLED`, `RECAPTCHA_SITE_KEY`, and `RECAPTCHA_SECRET_KEY`: use Google reCAPTCHA instead of the local arithmetic challenge.
- `EMAIL_REMINDERS_ENABLED` and the `MAIL_*` variables: configure reminder email delivery.

## Build locally

```powershell
cd frontend
npm ci
npm run build
cd ..\backend
.\mvnw.cmd -DskipTests package
```

The Render Docker build uses Node 22 and JDK 21 and runs the frontend build before packaging the backend.

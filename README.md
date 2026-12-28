# ApplyMar — Job Application Tracker

ApplyMar is a job application and interview tracker with candidate, recruiter, and administrator workspaces. It uses a Spring Boot API and a React/Vite frontend.

## Project layout

- `backend/` — Spring Boot 3.x application
- `frontend/` — React/Vite application
- `database/` — schema and sample data
- `docs/` — setup, API, architecture, and deployment guides
- `postman/` — API collection and local environment

## Local development

### Backend

Use JDK 21 (LTS). From the repository root, run:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The default `dev` profile uses a local H2 database in `backend/data/` and seeds demo accounts once. The backend listens on `http://localhost:8080`.

### Frontend

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173/#/login`. The local demo accounts use `Demo@12345678`:

| Account | Email |
| --- | --- |
| Candidate | `candidate@demo.applymar.test` |
| Recruiter | `recruiter@demo.applymar.test` |
| Admin | `admin@demo.applymar.test` |
| Pending recruiter | `pending@demo.applymar.test` |

Development sign-in, registration, and demo role switching use a session-bound arithmetic CAPTCHA. Demo seeding and shortcuts are disabled outside the `dev` profile. Set `APPLYMAR_DEMO_ENABLED=false` to turn them off locally without deleting existing records.

## Render deployment

`render.yaml` and `Dockerfile` deploy the frontend and backend together as one Render web service. This keeps browser sessions same-origin. Push the repository to a **private GitHub repository**, connect that repository to Render, and create a Blueprint from `render.yaml`.

The source repository is [RohanSantra/ApplyMar](https://github.com/RohanSantra/ApplyMar) and is private.

The live Render preview is deployed at [https://applymar.onrender.com](https://applymar.onrender.com) (health check: [https://applymar.onrender.com/api/health](https://applymar.onrender.com/api/health)).

The Render preview uses the free web-service plan, Singapore region, HTTPS session cookies, and enables the seeded demo dataset and quick-login workspace switcher (`APPLYMAR_DEMO_ENABLED=true`) for testing. You can sign in with any of the quick demo role buttons on `/#/login` (password: `Demo@12345678`) or switch roles from the header **Demo as** menu. Set `APPLYMAR_DEMO_ENABLED=false` in Render environment variables to turn off demo seeding and quick logins. User registration is also available, and to bootstrap a custom administrator, set `APPLYMAR_ADMIN_EMAIL` and `APPLYMAR_ADMIN_PASSWORD` as private Render environment variables (at least 12 characters).

The free preview defaults to an in-memory H2 database. Render free web services sleep after 15 minutes without traffic, and their local state is lost when they restart or redeploy. **Do not use this preview for real applicant data or records that need to persist.** For persistent data, provide an external database through Render environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DRIVER`, `DB_DIALECT`, and optionally `DDL_AUTO`). Never commit database credentials or `.env` files.

The hosted source repository can be private while the Render app URL remains reachable from the internet; ApplyMar's login protects its workspaces, and registration is open. Render's free web-service plan does not make the public URL private. See [deployment details](docs/DEPLOYMENT.md) for setup and limitations.

## Configuration and API

See [the setup guide](docs/SETUP_GUIDE.md) for local configuration, [the API contract](docs/API_CONTRACT.md) for endpoints, and [the architecture guide](docs/ARCHITECTURE.md) for system structure. Google sign-in, email reminders, and Google reCAPTCHA are optional and disabled by default.

# ApplyMar Frontend Integration

## Local development

Requirements: Node.js 22 or newer and npm.

```powershell
Set-Location frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Vite listens on `http://localhost:5173` and uses a strict port. The Spring backend defaults to `http://localhost:8080`; its CORS configuration must allow the frontend origin and credentialed requests.

Configure `.env` as needed:

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Spring API origin; defaults to `http://localhost:8080`. |
| `VITE_USE_MOCK` | Set to `true` only for local Vite mock previews. Mocks are active only when `import.meta.env.DEV` is true. |
| `VITE_RECAPTCHA_SITE_KEY` | Optional public reCAPTCHA site key used by sign-in and registration. Leave empty to omit the CAPTCHA widget. |

Demo role workspaces are available in mock mode through the in-app role switcher. Mock users and records are defined in `frontend/src/mocks/store.js`; no demo password or account data is written to browser storage.

## Build and preview

```powershell
Set-Location frontend
npm run build
npm run preview
```

The production build uses the live API adapter; development mocks are not included as an active runtime mode.

## Authentication and request security

- The frontend sends credentialed requests to the Spring API.
- It calls `GET /api/auth/csrf` to obtain the backend-provided header name and token before every unsafe HTTP request.
- It restores sessions through `GET /api/auth/me`, signs in through `POST /api/auth/login`, and signs out through `POST /api/auth/logout`.
- Google sign-in starts at `/oauth2/authorization/google`. The backend redirects to the frontend’s `/oauth-success` or `/oauth-error` path; the router handles both direct paths.
- Registration success is not treated as an authenticated session. The user is directed to sign in, consistent with the backend registration contract.
- The backend is authoritative for authorization, recruiter approval, company membership and validation. The frontend displays server errors rather than silently treating failed requests as success.

## API coverage

The service layer uses the existing routes documented in `docs/API_CONTRACT.md`, including public job discovery, candidate applications and preparation tools, recruiter job and applicant workflows, administrator user/recruiter/company review, and notifications.

## Backend limitations surfaced in the UI

The current backend does not expose all capabilities described for a fully featured hiring portal. The frontend does not simulate these as live functionality:

- Resume upload/storage, cover-letter submission fields and complete candidate profiles on recruiter applicant responses.
- Recruiter interview scheduling/evaluation endpoints and aggregate analytics beyond existing dashboard/pipeline responses.
- Administrator job moderation, reports and email-delivery monitoring endpoints.
- Some application DTO fields (including source and resume/cover-letter references) needed for richer candidate/recruiter workflows.

Any additions to these areas require corresponding backend contracts and authorization rules first. The frontend can be extended through `frontend/src/api/services.js` and the relevant feature page once those contracts exist.


# ApplyMar Frontend Architecture

## Overview

The frontend is a React single-page application built with Vite. It consumes the existing Spring HTTP-session APIs; it does not introduce a second authentication system or persist session credentials in browser storage.

## Application structure

| Area | Responsibility |
| --- | --- |
| `frontend/src/main.jsx` | Mounts the app, authentication context, toast provider and global styles. |
| `frontend/src/app/App.jsx` | Hash/path route table, lazy feature loading, role and permission guard composition, not-found view. |
| `frontend/src/app/auth-context.jsx` | Restores the server session, initializes CSRF, handles sign-in/out and development mock-role changes. |
| `frontend/src/app/guards.jsx` | Enforces authenticated role access and recruiter approval before rendering protected workspaces. |
| `frontend/src/api/client.js` | Credentialed Axios client, API envelope handling, CSRF acquisition for unsafe requests, error extraction, development mock switch. |
| `frontend/src/api/services.js` | Named service methods mapped to the backend’s existing endpoints. |
| `frontend/src/features/` | Public, authentication, candidate, recruiter, administrator and notifications screens. |
| `frontend/src/components/` | Shared UI primitives, role-aware application shell, forms, toasts, CAPTCHA and notification center. |
| `frontend/src/mocks/` | In-memory API fixtures and handlers used only when Vite development mode and `VITE_USE_MOCK=true` are both active. |

## Navigation and access

Navigation uses hash routes so OAuth callbacks can land on `/oauth-success` or `/oauth-error` without requiring a production server-side SPA rewrite. The router also accepts those direct callback paths. Feature screens are loaded lazily.

The authenticated workspace is selected from the backend-provided role and effective permissions. Recruiter operations additionally require an active account and approved recruiter status. The backend remains the authorization boundary: client guards are for navigation and UX, not a substitute for server-side checks.

## State and data flow

Feature pages load through the shared `useResource` hook and service methods. Mutations call the matching API operation, report failures in the UI, and reload the affected resource. Authentication uses the server session and `GET /api/auth/me`; passwords, session identifiers and CSRF tokens are not stored in `localStorage` or `sessionStorage`. The only persisted browser preference is the selected theme.

The mock adapter returns a separate in-memory dataset and does not fall back to fabricated data when a live API request fails. It is disabled in production builds even if the environment variable is set.

## UI conventions

Shared controls and responsive layouts are defined centrally. Feature pages reuse these primitives for tables, forms, dialogs, status indicators, empty states, loading states and notifications. Where backend DTOs do not provide a requested capability or field, the UI identifies the limitation instead of displaying invented production data or controls.


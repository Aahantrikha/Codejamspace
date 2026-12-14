# Codejamspace deployment status

| Item | Current state |
|---|---|
| Preview source | `deployment/free-render` (draft PR #2) |
| Hosting | One Render Free web service for the Vite frontend, Express API, and WebSocket endpoint |
| Database | Fresh, isolated Neon database required before first deploy |
| Deployment | Prepared, not deployed or live-verified |

The canonical Blueprint creates no database and contains no database credentials. Render generates a unique JWT secret; provide a separate Neon demo connection string through the secret `DATABASE_URL` variable. The Blueprint applies checked-in Drizzle migrations during the build and fails the build if migration fails.

Do not point this preview at the database used by the existing app. Do not push or merge this preview to `main` as part of deployment. Google OAuth remains disabled until valid credentials are supplied.

See [`render-deploy.md`](render-deploy.md) for the current setup and verification steps. Older deployment claims and manual instructions have been removed.

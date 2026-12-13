# CodeJam — Student Collaboration Platform

CodeJam is a student collaboration platform prototype for discovering startup and hackathon opportunities, applying to teams, and coordinating workspaces.

## Implemented areas

- Email/password and Google sign-in endpoints.
- Startup and hackathon listings and management.
- Applications and team formation.
- Builder spaces with members, messages, shared links, and tasks.
- Screening chats and platform statistics.
- WebSocket service for selected broadcasts.
- Optional avatar uploads through Supabase Storage.

These are source-level capabilities; no end-to-end user workflow is claimed as tested.

## Architecture

- **Frontend:** React 19, TypeScript, Vite 7, React Router, Tailwind CSS, Radix UI, and Framer Motion.
- **Backend:** Node.js, Express 4, TypeScript, Drizzle ORM, and PostgreSQL.
- **Realtime:** WebSocket using `ws`.
- **Authentication:** JWT access tokens, refresh-token cookies, bcrypt password hashing, and optional Google OAuth.
- **Optional integrations:** Supabase Storage and SMTP email.

The backend uses PostgreSQL via Drizzle. It does not use MongoDB/Mongoose in the current checked-out source.

## Repository layout

```text
.
├── app/
│   ├── src/                  # React/Vite frontend
│   ├── package.json
│   └── server/
│       ├── src/routes/       # API route modules
│       ├── src/db/           # Drizzle schema and connection
│       ├── src/services/     # Backend services
│       ├── package.json
│       └── drizzle/          # SQL migration files
├── render.yaml
├── Dockerfile
└── README.md
```

## Local development

Prerequisites: Node.js 18 or later, npm, and a PostgreSQL database.

### Backend

From the repository root:

```bash
cd app/server
npm install
```

Copy `.env.example` to `.env` in `app/server/`. Set `DATABASE_URL` and a strong, private `JWT_SECRET`. Add Google OAuth, Supabase Storage, and SMTP settings only when you use those integrations. Never commit real credentials.

Then generate the Drizzle client metadata, apply the schema, and start the API:

```bash
npm run db:generate
npm run db:push
npm run dev
```

The API defaults to port 3001 and provides `GET /health`.

### Frontend

In a second terminal, from the repository root:

```bash
cd app
npm install
```

Copy `app/.env.example` to `app/.env` if you need to set `VITE_API_URL` or `VITE_GOOGLE_CLIENT_ID`. Vite is configured for port 5174 and proxies `/api` and `/ws` to the local backend.

Start the client:

```bash
npm run dev
```

Open `http://localhost:5174`.

## API areas

The backend mounts routes under `/api` for auth, startups, hackathons, applications, screening chats, builder spaces, teams, stats, and uploads. See `app/server/src/server.ts` and `app/server/src/routes/` for current route mounts and handlers.

## Tests

The backend package uses Vitest and includes unit, integration, and property-based tests. From `app/server/`, use `npm test`, `npm run test:watch`, `npm run test:ui`, or `npm run test:coverage`. These commands were not run for this documentation update.

## Deployment status

The repository includes Vercel, Render, Docker, and Cloud deployment notes/configuration. They are not a reliable statement of current provider state and have not been run or validated in this review. The documented Vercel frontend URL `https://app-nu-one-60.vercel.app` returned HTTP 200 with page title “CodeJam” on 2026-12-13. That confirms only that the frontend page was served; no backend URL or end-to-end workflow was verified. Review provider settings and replace all placeholders before deploying.

## License

See [LICENSE](LICENSE).

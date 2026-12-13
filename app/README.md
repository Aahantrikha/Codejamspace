# CodeJam frontend

This directory contains the React/Vite client for the CodeJam student collaboration platform. It uses React 19, TypeScript, React Router, Tailwind CSS, and Vite. API calls are implemented in `src/services/api.ts`; Vite proxies `/api` and `/ws` to the local backend during development.

## Run locally

From this directory:

```bash
npm install
npm run dev
```

The development server uses port 5174. Start the API separately from the sibling `server/` directory; see the repository root README for database and environment setup.

## Other commands

```bash
npm run build
npm run build:check
npm run lint
npm run preview
```

Deployment status and backend availability are not established by starting the frontend alone. See the root README for the latest read-only check and deployment limitations.

# Codejamspace preview deployment

`render.yaml` defines one free Render service in Singapore for the deployment branch. It builds and serves the frontend and API together, applies the checked-in Drizzle migrations, and asks Render to generate `JWT_SECRET`.

Before creating the service, create a **new, dedicated Neon demo database**. Do not point this preview at any database used by the existing app. In Render, connect this repository on `deployment/free-render`, choose **Blueprint**, and provide the Neon connection string as the secret `DATABASE_URL` when prompted. Keep it private and use Neon’s direct connection string so the migration can run without a transaction pooler.

The build runs the compiled Drizzle ORM migrator against checked-in SQL; migration CLI tools are pruned from the runtime dependencies afterward. The service does not start if the database or migration step fails. Google OAuth stays disabled until valid credentials are configured; email/password auth remains available.

This branch is a preview. Test account creation, login, data persistence, and WebSocket collaboration against the isolated database before directing users to it. Free service instances can sleep, so expect cold starts.

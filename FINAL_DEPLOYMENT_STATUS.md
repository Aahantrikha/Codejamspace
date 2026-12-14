# Codejamspace preview status

The deployment branch is **prepared but not live**. Its draft PR is [#2](https://github.com/Aahantrikha/Codejamspace/pull/2). Earlier status notes in this repository described the backend as deployed or ready to deploy with placeholder secrets and a short-lived Render database; those claims are obsolete.

Current deployment uses one Render Free service, an isolated Neon demo database, a Render-generated JWT secret, and the checked-in Drizzle migration. The app remains a preview until the service is created and signup, login, database persistence, and WebSocket collaboration are verified. Free Render compute can sleep; this is not a production availability promise.

Follow [`render-deploy.md`](render-deploy.md). The deployment branch can be used for the preview without changing `main` or reconnecting the existing app to a different backend.

# FO Network Backend

REST API for managing fiber-network sites, clients, closures, cables, fiber cores, splices, and users. The backend uses NestJS, Prisma, and MySQL.

## Requirements

- Node.js compatible with NestJS 11 (Node.js 20 or later)
- npm
- MySQL database

## Setup

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create a local environment file from the example:

   ```powershell
   Copy-Item .env.example .env
   ```

   Set `DATABASE_URL` to the MySQL database, set a private random `JWT_SECRET`, and configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` to bootstrap the first administrator. `ADMIN_NAME` is optional.

3. Generate the Prisma Client and apply the checked-in migrations:

   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```

   For local schema development, use `npx prisma migrate dev` instead of `migrate deploy`; that command can create migration files.

4. Start the API:

   ```bash
   npm run start:dev
   ```

The API listens on `http://localhost:3000` by default. Change the port with `PORT`. The API prefix is `/api/v1`; interactive Swagger documentation is available at `/api/docs`.

The application does not apply migrations on startup. It connects to the configured MySQL database and, if no administrator exists, creates one when both `ADMIN_EMAIL` and `ADMIN_PASSWORD` are configured.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Prisma MySQL connection string, for example `mysql://USER:PASSWORD@localhost:3306/fo_network`. |
| `JWT_SECRET` | Yes | Secret used to sign and verify bearer tokens. Use a unique, long random value and keep it out of source control. |
| `PORT` | No | HTTP port. Defaults to `3000`. |
| `ADMIN_EMAIL` | For first-admin bootstrap | Email for the first administrator, created only when the database has no administrator. |
| `ADMIN_PASSWORD` | For first-admin bootstrap | Password for the first administrator. |
| `ADMIN_NAME` | No | Name for the bootstrapped administrator. Defaults to `Administrator`. |

Never commit `.env` or real credentials. See [.env.example](./.env.example) for placeholders.

## Database and migrations

The Prisma schema is in [`prisma/schema.prisma`](./prisma/schema.prisma); migration history is in [`prisma/migrations/`](./prisma/migrations/).

- `npx prisma generate` generates the Prisma Client from the schema.
- `npx prisma migrate deploy` applies committed migrations in a deployed environment.
- `npx prisma migrate dev` is intended for local schema development and can create migration files.

Back up the database before applying migrations in a shared or production environment.

## API and frontend integration

All application routes are prefixed with `/api/v1`. Resource routes use bearer JWT authentication; login and the root greeting endpoint are public. Successful responses use a `{ statusCode, success, message, data }` envelope; errors use `{ statusCode, success, message, errors, timestamp }`.

See [docs/FRONTEND_INTEGRATION.md](./docs/FRONTEND_INTEGRATION.md) for implemented routes, permissions, request shapes, and examples. Swagger is served at `/api/docs`.

## Tests and quality checks

```bash
npm run build
npm run test
npm run test:e2e
```

The E2E suite imports the application module and needs a reachable configured database and `JWT_SECRET`. The unit test covers only the root controller; resource endpoint tests are not currently present.

The existing `npm run lint` and `npm run format` scripts modify files (`eslint --fix` and `prettier --write`). Review changes before running them. For non-writing checks, use:

```bash
npx eslint "{src,apps,libs,test}/**/*.ts"
npx prettier --check "src/**/*.ts" "test/**/*.ts"
```

# Outing Planner

Friend groups (up to 10 people) mark the dates they **can't** make in a month, and the app ranks the dates that work for the most people. See [BRIEF.md](BRIEF.md) for the full product brief.

## Setup

1. Install dependencies (this also generates the Prisma client):

   ```bash
   npm install
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   npx auth secret        # writes AUTH_SECRET
   ```

3. Create a Google OAuth client in [Google Cloud Console](https://console.cloud.google.com/apis/credentials):
   - Application type: **Web application**
   - Authorised redirect URI: `http://localhost:3000/api/auth/callback/google`
   - Put the client ID and secret in `.env` as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

4. Create the local SQLite database:

   ```bash
   npm run db:migrate
   ```

5. Start the app at [http://localhost:3000](http://localhost:3000):

   ```bash
   npm run dev
   ```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm test` | Run unit tests (Vitest) |
| `npm run typecheck` | Generate route types and type-check |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Apply schema changes to the SQLite database |
| `npm run db:studio` | Browse the database in Prisma Studio |

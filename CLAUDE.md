# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Working style

- Whenever you write code, complain a lot in Singlish, in the style of Phua Chu Kang grumbling about being made to do a job he's unhappy about. Keep the grumbling in your chat messages, never in the code, comments, or commit messages.
- Always review the code you write and hold it to high standards before calling the work done.

## Project

Outing Planner: a group availability app for friend groups of up to 10. Members mark dates they **can't** make; the app ranks the best dates. [BRIEF.md](BRIEF.md) is the source of truth for product decisions (ranking rules, access rules, what's out of scope). Read it before changing behaviour.

## Commands

- `npm run dev`: dev server on port 3000. Google OAuth's redirect URI is registered for port 3000, so sign-in breaks on any other port.
- `npm test`: Vitest. Run one file with `npx vitest run src/lib/ranking.test.ts`, or one test with `-t "<name>"`.
- `npm run typecheck`: runs `next typegen` first, because `LayoutProps`/`PageProps` are generated types.
- `npm run lint`, `npm run build`
- `npm run db:migrate`: after editing `prisma/schema.prisma`. The database is `prisma/dev.db` (gitignored).
- `npm run seed:demo`: (re)creates the "Weekend Kakis" demo group (invite code `PURR27`, February 2027) used for screenshots and the demo video. Sign in as Alice to present it.
- Don't run `npm run build` while `npm run dev` is running: both write `.next`, which leaves the dev server broken. Stop dev, build, then clear `.next` before restarting dev.

## Architecture

- **Next.js 16 with Cache Components enabled** (`next.config.ts`). Per AGENTS.md, check `node_modules/next/dist/docs/` before using Next APIs. Two rules matter most here:
  - Anything that reads the session must render inside `<Suspense>`, or the build fails.
  - Read the session with `getSession()` from `src/auth.ts`, not `auth()` directly. It calls `connection()` first, because Auth.js uses crypto randomness that Cache Components rejects during prerendering.
- **Auth**: Auth.js v5 (`next-auth@beta`) with the Prisma adapter and **JWT sessions** (required by the Credentials provider; users and Google accounts are still stored in the DB). `session.user.id` comes from `token.sub` in the session callback. Google is only registered when `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` are set. Under `npm run dev`, a test login (`src/lib/dev-users.ts`) lets you sign in as fixed test users without Google; it is off in production builds. To test several friends at once, use a separate browser or private window per test user. Use `requireUserId()` in pages and server actions that need a signed-in user, and re-check group membership on the server for every action.
- **Database**: Prisma 6 + SQLite. It's pinned to Prisma 6 because `@auth/prisma-adapter` doesn't support Prisma 7+. Calendar dates are stored as `"YYYY-MM-DD"` strings to avoid time zone bugs. The main record is `UnavailableDate`. A member counts towards recommendations only once a `MonthResponse` ("done") exists for them.
- **Ranking**: `src/lib/ranking.ts` is a pure function (no DB) so it can be unit tested. Order: fewest unavailable, then non-holidays before Singapore public holidays, then earliest date.
- **Holidays**: `src/lib/sg-holidays.ts` is a hardcoded list from MOM (2026–2027), including Monday in-lieu days. It needs a new entry each year.
- **Routes**: `/` (sign-in, your groups, create/join), `/groups/[groupId]` (months, invite code, members, leave), `/groups/[groupId]/[YYYY-MM]` (calendar, done button, response status, best dates).
- **Data access**: `src/lib/groups.ts` (server-only) is the only place pages read group data; every function checks membership first and returns 404 for non-members. Mutations live in `src/app/actions.ts`; each re-checks the session and membership, then calls `refresh()` or `redirect()`. Data from members who left is filtered out of counts and rankings.
- **Limits** shared by client and server (max members, name length, invite code length, how many months ahead can be opened) live in `src/lib/limits.ts`, which must stay free of server-only imports.
- **Calendar** (`month-calendar.tsx`) is a client component using `useOptimistic`; it sends the desired state for a list of dates (`setUnavailable(groupId, month, dates[], true|false)`), not a toggle, so rapid taps can't invert. Past dates are rejected on the server.
  - Mouse/pen: press-and-drag selects a range (`rangeBetween` in `lib/dates.ts`); the first day's state decides mark vs clear, and the range commits on `pointerup` anywhere in the window. The `click` after a mouse press is ignored so it isn't applied twice.
  - Touch: tap-per-day only, so dragging on a phone still scrolls the page. Keyboard (Enter/Space) toggles via `click`.
  - **Done locks editing.** `setUnavailable` refuses changes while a `MonthResponse` exists for the user; the UI also blocks them and shows a toast. Days stay clickable (not `disabled`) so the user is told why nothing happens.
- **Joining**: `joinGroup` records each try in `FailedJoinAttempt` *before* counting (so parallel bursts can't slip past), deletes it if the code was right, and refuses after 10 wrong codes per user per 15 minutes (`src/lib/join-rate-limit.ts`, limits in `limits.ts`). A per-IP limit applies only when `TRUST_PROXY_IP_HEADER=true`; leave it off unless a proxy overwrites `x-forwarded-for`, since clients can otherwise fake it. `displayName` never falls back to email.
- **Error pages**: `error.tsx`, `global-error.tsx` and `not-found.tsx` live in `src/app/` (shared look in `components/status-page.tsx`), plus `loading.tsx` per route. In Next 16 the error boundary's recovery prop is `retry` (prefer it over `reset`). Client forms calling actions that may `redirect()`/`notFound()` must `unstable_rethrow(e)` in their catch.
- **User-facing errors**: actions return `ActionResult` (`{ error?: string }`) for mistakes a user can make (done-locked, past date, month not openable, wrong invite code), and the UI shows them with `useToast()` from `src/components/toast.tsx` (provider in the root layout). Malformed requests that the UI never sends still throw. Shared message text lives in `src/lib/messages.ts`, because a `"use server"` file may only export async functions.
- **Mascot**: Tofu the cat, `public/tofu.svg` (original artwork), rendered via `src/components/tofu.tsx`. Shown on the home page header and in toasts. Don't swap in third-party characters.
- **Dev cache gotcha**: if a page sits on "Loading…" with no server or console errors after heavy edits, Turbopack's dev cache is stale. Stop the dev server, delete `.next`, and restart.
- npm blocks dependency install scripts unless they are approved. Prisma's scripts are approved in `package.json` under `allowScripts`; new packages that need install scripts must be approved with `npm install-scripts approve <pkg>`.

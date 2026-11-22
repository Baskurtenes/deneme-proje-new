# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> The previous full version of this file (with the audit / implementation / git workflow sections) is kept in `CLAUDE.full.md`.

## Commands

```bash
npm run build          # nest build
npm run start           # run once
npm run start:dev       # watch mode (use this while developing)
npm run start:prod      # run compiled dist/main.js
npm run lint            # eslint --fix over src, apps, libs
npm run format          # prettier --write over src
npm run seed            # resets the LOCAL database and fills it with demo data (scripts/seed.ts)
```

There are no automated tests in this project (they were removed on purpose). Verify changes with build, lint and manual requests (Postman / Swagger at `/api/docs`).

The app expects a local Postgres instance reachable at `localhost:5432` with user/password `postgres` and a database named `deneme_proje_new` (see "Database" below). Connection settings, `JWT_SECRET`, and `PORT` are read from environment variables (`DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `PORT`) with the values above as defaults — see `.env.example`. A local `.env` file is optional for development (the defaults already match local Postgres); it becomes required only when deploying somewhere the defaults don't apply.

## Architecture

This is a NestJS + TypeORM + PostgreSQL REST API. Feature modules, each following the same Controller → Service → Entity layering:

- `src/users` — user accounts, registration, `/users/me`, read history, profile photo; listing users is admin-only
- `src/news` — news articles (entity class is `NewsArticle`, table `news`); editorial workflow (`NewsStatus`: PENDING → PUBLISHED / REJECTED), ownership-aware update/delete, pagination/sort/filter/search, most-read, related news, slug-based `/haber/:slug` page with share-preview meta tags (`news-page.service.ts`)
- `src/categories` — news categories (one-to-many with news); full CRUD, admin-only writes
- `src/tags` — tags (many-to-many with news, join table `news_tags`)
- `src/authentication` — login/logout, forgot/reset password, JWT issuance, global guards, auth activity log
- `src/user-actions` — read/write/like activity log for news (logged synchronously — no queue/Redis is used)
- `src/likes` — one `Like` per (user, news) pair (`@Unique`), also logs a `LIKE` `UserAction`
- `src/comments` — comments on news, owner-or-admin delete
- `src/subscriptions` — subscription plans, payments (currently using the directly injected `MockPaymentProvider`), and premium News access
- `src/admin-stats` — admin-only totals (`GET /admin/stats`) + top-5-liked news (QueryBuilder GROUP BY)
- `src/images` — uploaded images (news covers, profile photos) stored in PostgreSQL (`bytea`), served by `GET /images/:id`. Render's disk is ephemeral, so nothing is written to disk.
- `src/mail` — SendGrid email provider (password reset, admin "send news to users")
- `src/market-data` — USD/EUR/gold rates from external APIs, cached in memory
- `src/common` — `ClientIpThrottlerGuard` (rate limiting by real client IP)

A static frontend (`public/`, plain HTML/CSS/JS) is served from the same server via `ServeStaticModule` (`renderPath: '/'`, so unknown paths return 404 instead of index.html). API docs: Swagger at `/api/docs`.

The source code has no comments on purpose: names (variables, private helper methods such as `assertCanModify`, `buildSearchConditions`, `sendBackToReview`) are meant to explain the code.

**Response shaping — never return entities with private fields to the public.** Public responses use `toPublicAuthor()` (`src/users/public-author.ts`) for authors/commenters (no email/role), and `NewsService.toResponse()` for news (premium body replaced by an excerpt in lists). Only PUBLISHED news is visible publicly; likes/comments are only allowed on PUBLISHED news.

**Convention: thin controllers, fat services.** Controllers only extract request data (via `@Body`/`@Param`/`@CurrentUser`) and call a single service method. All orchestration (calling into other services, deciding what to log, validating existence of related records) lives in the service layer.

### Authentication & authorization

- `JwtAuthGuard` and `RolesGuard` (in `src/authentication/guards/`) are registered globally via `APP_GUARD` in `authentication.module.ts`, in that order. This means **every route is protected by default** — there is no need (and no convention) to add `@UseGuards(...)` per-route.
- `@Public()` (`src/authentication/decorators/public.decorator.ts`) is the only way to exempt a route from JWT checking (login, registration, password reset, and read-only endpoints such as news/categories/tags/comments lists). On a `@Public()` route a valid token is still decoded into `request.user` (optional auth), an invalid one is ignored.
- Rate limiting: `ClientIpThrottlerGuard` (global, `src/common/guards/`) — 120 req/min per IP by default, stricter `@Throttle` on login/register/forgot/reset. It tracks the real client IP via Cloudflare's `cf-connecting-ip` header.
- `@CurrentUser()` / `@CurrentUser('userId')` (`src/authentication/decorators/current-user.decorator.ts`) reads the verified JWT payload off `request.user`, which `JwtAuthGuard` sets. Identity (author id, acting user id, etc.) must always come from this decorator, never from a client-supplied body/param field.
- `@Roles(UserRole.ADMIN)` + `RolesGuard` gate admin-only endpoints. Missing/invalid JWT → 401 (thrown by `JwtAuthGuard`); valid JWT but wrong role → 403 (default NestJS behavior when a guard returns `false`).
- JWT secret: `process.env.JWT_SECRET ?? 'dev-secret-key'` in `authentication.module.ts`. Logout does **not** invalidate the token (JWT is stateless here) — it only records a log entry.

### Two separate activity logs — do not merge them

1. **`AuthActivity`** (`src/authentication/entities/auth-activity.entity.ts`, table `auth_activities`) — records `LOGIN`/`LOGOUT` events only. Written by `AuthenticationService.recordAuthActivity()`, called from `login()` and `logout()`.
2. **`UserAction`** (`src/user-actions/entities/user-action.entity.ts`, table `user_actions`) — records `WRITE`/`READ`/`LIKE` events on news articles only. Written via `UserActionsService.create()`.

### Automatic action logging (no manual "create log" endpoint)

`UserActionsService.create()` is never called directly from an HTTP request. It is called as a side effect:

- `NewsService.findOneForReader()` → logs `READ` for logged-in readers of published news (used by `GET /news/:id`)
- `NewsService.create()` → logs `WRITE` (used by `POST /news`)
- `LikesService.like()` → logs `LIKE` (used by `POST /news/:id/like`)

`NewsService.findOne()` (plain lookup, no logging) is reused internally by `update()`/`remove()` so those don't create spurious `READ` entries. `NewsModule` imports `UserActionsModule`, `LikesModule` and `CommentsModule`; the reverse dependency does not exist — `LikesService`/`CommentsService` inject the `User`/`NewsArticle` repositories directly so there is no import cycle.

### Ownership checks (News, Comments, Users)

News `update()`/`remove()`, Comments `remove()` and `UsersService.update()` take the requesting user's id/role from `@CurrentUser()` and check `isOwner || isAdmin` before mutating; otherwise 403 (`ForbiddenException`). A non-admin author's edit sends the article back to PENDING review.

Unique columns (news title, user email, category name, plan name) are checked in the service before saving and raise `ConflictException` (409) — otherwise the Postgres unique violation surfaces as a meaningless 500.

### Database

- `TypeOrmModule.forRoot(...)` in `src/app.module.ts` has `autoLoadEntities: true`, so any entity registered via a module's `TypeOrmModule.forFeature([...])` is picked up automatically.
- `synchronize: true` — schema is auto-synced from entities on every boot (also in production). There is no migrations setup, so renaming an entity property/column can drop data.
- Password hashing: bcrypt, 10 rounds (`users.service.ts`). `User.password` has `select: false` on the entity, so any query that needs the hash (login) must explicitly `select: { password: true, ... }`.

## Study Mode

This repository is currently used for **learning**, not development. Follow `STUDY_PLAN.md`.

**Role:** teacher. Do not change source code, do not add features, do not commit or push. (Exception: only when the user explicitly asks for a code change outside of study mode.)

**Level:** treat the user as 1/10. Assume nothing is known: NestJS, TypeORM, SQL, HTTP, JWT and JS/TS syntax (class, async/await, Promise, decorator, generic, destructuring, arrow function). If you think a topic is known, ask 1–2 check questions first; if they can't answer, teach from the beginning.

**Goal:** the user can open a large NestJS project without getting lost, follow a request through its files, explain auth (hash, JWT, guard, decorator, 401/403), entity relations, repository methods, DTO/validation and DI — what they are, which problem they solve, and why this project uses them this way — and honestly say "I don't know, I would look here".

**Process:**
- Follow `STUDY_PLAN.md` day by day. Only work on the day the user starts; move to the next only after the user approves.
- Teach in Turkish; code, technical terms and error messages stay in English. Short, table-based, cause → effect. Give `file:line` so the user can follow along.
- If you notice the user stuck on a JS/TS syntax detail, stop there and teach it briefly.
- Break experiments happen only on the local `study-mode` branch and are undone with `git restore`; never committed.

**Teaching template for every concept (do not skip steps):**
1. Problem — what would go wrong without it? (everyday analogy)
2. Prerequisite — needed JS/TS/SQL/HTTP piece, 5–10 min with a tiny example
3. Simplest form — 5–10 line example outside the project
4. In this project — `file:line`, explained line by line
5. Why like this — why here, alternatives, what is common in industry
6. Try and break — Postman request + a deliberate break and its observed result
7. User explains — user explains in their own words, you correct
8. Questions — 3–5 questions; don't give the answer right away: user tries → hint → explanation

Do not move to the next concept until the user has done step 7.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run build          # nest build
npm run start           # run once
npm run start:dev       # watch mode (use this while developing)
npm run start:prod      # run compiled dist/main.js
npm run lint            # eslint --fix over src, apps, libs, test
npm run format          # prettier --write over src and test

npm run test            # jest unit tests (src/**/*.spec.ts — mocked repositories, no DB needed)
npm run test:watch
npm run test:cov
npm run test:e2e        # runs test/app.e2e-spec.ts via test/jest-e2e.json

# single test file or single test name
npx jest path/to/file.spec.ts
npx jest -t "test name substring"
npx jest --config ./test/jest-e2e.json -t "test name substring"   # for e2e
```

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

A static frontend (`public/`, plain HTML/CSS/JS) is served from the same server via `ServeStaticModule` (`renderPath: '/'`, so unknown paths return 404 instead of index.html). API docs: Swagger at `/api/docs`.

**Response shaping — never return entities with private fields to the public.** Public responses use `toPublicAuthor()` (`src/users/public-author.ts`) for authors/commenters (no email/role), and `NewsService.toResponse()` for news (premium body replaced by an excerpt in lists). Only PUBLISHED news is visible publicly; likes/comments are only allowed on PUBLISHED news.

**Convention: thin controllers, fat services.** Controllers only extract request data (via `@Body`/`@Param`/`@CurrentUser`) and call a single service method. All orchestration (calling into other services, deciding what to log, validating existence of related records) lives in the service layer. When adding a feature, put the logic in the `*.service.ts`, not the controller.

### Authentication & authorization

- `JwtAuthGuard` and `RolesGuard` (in `src/authentication/guards/`) are registered globally via `APP_GUARD` in `authentication.module.ts`, in that order. This means **every route is protected by default** — there is no need (and no convention) to add `@UseGuards(...)` per-route.
- `@Public()` (`src/authentication/decorators/public.decorator.ts`) is the only way to exempt a route from JWT checking (login, registration, password reset, and read-only endpoints such as news/categories/tags/comments lists). On a `@Public()` route a valid token is still decoded into `request.user` (optional auth), an invalid one is ignored.
- Rate limiting: `ClientIpThrottlerGuard` (global, `src/common/guards/`) — 120 req/min per IP by default, stricter `@Throttle` on login/register/forgot/reset. It tracks the real client IP via Cloudflare's `cf-connecting-ip` header.
- `@CurrentUser()` / `@CurrentUser('userId')` (`src/authentication/decorators/current-user.decorator.ts`) reads the verified JWT payload off `request.user`, which `JwtAuthGuard` sets. Identity (author id, acting user id, etc.) must always come from this decorator, never from a client-supplied body/param field.
- `@Roles(UserRole.ADMIN)` + `RolesGuard` gate admin-only endpoints (e.g. category creation, viewing another user's actions). Missing/invalid JWT → 401 (thrown by `JwtAuthGuard`); valid JWT but wrong role → 403 (default NestJS behavior when a guard returns `false`).
- JWT secret: `process.env.JWT_SECRET ?? 'dev-secret-key'` in `authentication.module.ts`. Logout does **not** invalidate the token (JWT is stateless here) — it only records a log entry.

### Two separate activity logs — do not merge them

There are two distinct, intentionally separate logging tables. A new contributor (or Claude instance) is likely to conflate them:

1. **`AuthActivity`** (`src/authentication/entities/auth-activity.entity.ts`, table `auth_activities`) — records `LOGIN`/`LOGOUT` events only. Written by `AuthenticationService.recordAuthActivity()`, called from `login()` and `logout()`.
2. **`UserAction`** (`src/user-actions/entities/user-action.entity.ts`, table `user_actions`) — records `WRITE`/`READ`/`LIKE` events on news articles only. Written via `UserActionsService.create()`.

These were deliberately split into separate entities/enums/modules because login activity has nothing to do with news activity. When adding a new kind of activity, decide which of the two categories it belongs to (or whether it needs a third) rather than adding it to the wrong table.

### Automatic action logging (no manual "create log" endpoint)

`UserActionsService.create()` is never called directly from an HTTP request. `NewsService` calls it internally as a side effect of its own methods:

- `NewsService.findOneForReader()` → logs `READ` for logged-in readers of published news (used by `GET /news/:id`)
- `NewsService.create()` → logs `WRITE` (used by `POST /news`)
- `LikesService.like()` → logs `LIKE` (used by `POST /news/:id/like`)

`NewsService.findOne()` (plain lookup, no logging) is reused internally by `update()`/`remove()` so those don't accidentally create spurious `READ` log entries — don't log inside `findOne()` itself.

`user-actions` module has no `POST` endpoint; its controller only exposes read endpoints (`GET /user-actions` admin-only, `/me`). `NewsModule` imports `UserActionsModule`, `LikesModule` and `CommentsModule` to get access to their services (for logging and for attaching `likeCount`/`commentCount`/`viewCount` to News responses); the reverse dependency does not exist — `LikesService`/`CommentsService` inject the `User`/`NewsArticle` repositories directly rather than depending on `NewsService`, specifically so `NewsModule` can safely import them without a cycle.

### Ownership checks (News, Comments)

News `update()`/`remove()` and Comments `remove()` follow the same pattern as `UsersService.update()`: the requesting user's id/role come from `@CurrentUser()`, never from the body/param, and `isOwner || isAdmin` is checked before mutating. Missing/invalid JWT → 401; valid JWT but neither owner nor admin → 403 (`ForbiddenException`). A non-admin author's edit sends the article back to PENDING review.

Unique columns (news title, user email, category name, plan name) are checked in the service before saving and raise `ConflictException` (409) — otherwise the Postgres unique violation surfaces as a meaningless 500.

### Database

- `TypeOrmModule.forRoot(...)` in `src/app.module.ts` has `autoLoadEntities: true`, so any entity registered via a module's `TypeOrmModule.forFeature([...])` is picked up automatically — entities don't need to be listed centrally.
- `synchronize: true` — schema is auto-synced from entities on every boot. This is dev-only behavior; there is no migrations setup.
- Password hashing: bcrypt, 10 rounds (`users.service.ts`). `User.password` has `select: false` on the entity, so any query that needs the hash (login) must explicitly `select: { password: true, ... }`.

## Project Audit and Phase Workflow

- Before implementing anything, compare the existing codebase with the requested change.
- Classify every phase as:
  - COMPLETE
  - PARTIAL
  - NOT STARTED
- Do not rewrite or refactor working code unnecessarily.
- Preserve the existing project architecture when it is correct.
- Fix only incorrect or missing parts.

## Learning and Implementation

For every phase:

1. First explain briefly what the phase is trying to accomplish.
2. Review the existing implementation.
3. If the phase is already complete, explain the important logic and verify it.
4. If it is partial, identify exactly what is missing.
5. If it is not started, explain the required concepts before implementation.
6. Let the user implement as much as practical themselves when they are studying the topic.
7. If the user asks for fast implementation, implement it in the simplest correct and beginner-friendly way.
8. Review the user's code before directly rewriting it whenever practical.
9. Do not move to the next phase until the user explicitly approves it.

## Verification

After relevant implementation:
- run build
- run lint
- run relevant tests if available
- suggest Postman and PostgreSQL/pgAdmin verification when appropriate
- do not consider a phase complete only because it compiles

## Git Workflow

After a stable phase:
- show the relevant `git diff`
- suggest a concise commit message
- do not commit or push until the user explicitly approves
- after approval, commit and push before moving to the next major phase

## Context Efficiency

- Read only files relevant to the current phase after the initial audit.
- Do not repeatedly rescan the whole repository.
- Reuse files already inspected in the current session unless they changed.
- Keep explanations concise for concepts the user already knows.
- Explain new or weak concepts more deeply.

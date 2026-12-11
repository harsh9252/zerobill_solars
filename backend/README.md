# ZBE Marketplace - Backend (Phases 1 + 2)

Node.js + Express + MySQL 8 (mysql2, no ORM). ESM, same as the React frontend.
Tested here: 13 migrations create 98 tables on an empty database, seeds are re-runnable, `/api/v1/health` returns `db: connected`.
(Tested on MariaDB 10.11; the SQL is plain InnoDB/utf8mb4 and uses nothing MariaDB-specific, but run it once on your MySQL 8.)

## Setup
```bash
cd zbe-backend
npm install
cp .env.example .env        # set DB_USER / DB_PASSWORD / JWT_SECRET
npm run db:setup            # create DB + run migrations + run seeds
npm run dev                 # http://localhost:5000/api/v1/health
```
Individual commands: `npm run db:create | migrate | seed`. `npm run seed -- 001` runs only seed files starting with `001`.

## What is here
| Path | Purpose |
|---|---|
| `server.js` | Express app: helmet, CORS (React dev URL), JSON, `/api/v1/health`, module mounting, error handler |
| `src/config` | `env.js` (validated env), `db.js` (pool, `query`, `queryOne`, `withTransaction`) |
| `src/middlewares` | `errorHandler`, `validate` (zod), `upload` (multer: random names, type + size limits, stored outside web root) |
| `src/utils` | `response.js` (`{ success, data, message, errors }` + HttpError), `projectCode.js`, `feeCalc.js` |
| `src/adapters` | `sms.js`, `email.js`, `paymentGateway.js` - DEV mode (OTP is printed in the console). Real providers plug in here |
| `src/modules/*` | One empty router per module, already mounted under `/api/v1` |
| `migrations/001-013` | Schema (see header comment of each file for the frontend screen it comes from) |
| `seeds/` | `001` roles/permissions/settings/milestones/master data, `002` super admin (from `.env`), `003` DEMO data mirroring the frontend mock |

## Auth Endpoints (Phase 3)

All endpoints return `{ success, data, message, errors }`. Base path: `/api/v1/auth`.

| Method | Path | Body | Response | Notes |
|--------|------|------|----------|-------|
| POST | `/send-otp` | `{phone}` | `{resendInSeconds}` | Phone 10 digits (regex: `/^[6-9]\d{9}$/`). Enforces `otp_resend_cooldown_seconds` per phone + rate limit per IP. Dev mode: set `DEV_FIXED_OTP=1111` to use fixed code (never in prod). |
| POST | `/verify-otp` | `{phone, otp}` | `{loginToken, isNewUser, roles:[]}` | Increments attempts on wrong code, locks after `otp_max_attempts`. Marks consumed on success. Returns 10-min JWT (purpose: role_select) for `/select-role`. Resets phone cooldown. |
| POST | `/select-role` | `{role: 'customer'\|'vendor'}` | `{accessToken, refreshToken, user, activeRole, nextStep}` | **Requires loginToken in Authorization header.** Inserts role if first-time. Creates session, issues 15-min access token + 30-day refresh token. `nextStep`: 'create_profile' \| 'vendor_onboarding' \| 'dashboard'. |
| POST | `/refresh` | `{refreshToken}` | `{accessToken, refreshToken}` | Revokes old session, issues new pair. No auth header needed. |
| POST | `/logout` | - | `null` | **Requires access token.** Revokes session. |
| GET | `/me` | - | `{user, roles, activeRole}` | **Requires access token.** User payload: id, phone, email, fullName, accountType, status, profileCompleted. |
| POST | `/switch-role` | `{role}` | `{accessToken, activeRole}` | **Requires access token.** Only if user already has role. Issues new session + tokens. |
| POST | `/admin/login` | `{email, password}` | `{accessToken, refreshToken, user, activeRole, permissions:[]}` | For users with `is_admin=1`. Checks `password_hash` via bcrypt. Returns permission codes for UI gating. |

**Rate limit:** 10 requests/min per IP (all auth endpoints).

**JWT payload (access token):** `{sub: userId, role: activeRole, sid: sessionId}`.

**Auth middleware:** `authenticate` (verify JWT, load user+session, reject suspended); `requireRole(...roles)` (check user roles); `requirePermission(code)` (admin only, via role_permissions).

## Notes
- Values marked `PLACEHOLDER` in `seeds/001_settings.sql` are not confirmed by the client (platform fee per kW, capacity fee, land-bank fee, AMC rates, review edit window, ...). Edit them in the Admin panel once Phase 4 is built.
- `seeds/003_demo_data.sql` is demo only. Delete it before go-live.
- Demo logins (phone + OTP): customer `9999900001`, vendors `9999900011` / `12` / `13`. Super admin: email + password from `.env`.
- Uploaded files are stored under `UPLOAD_DIR` and must only be served through authorised endpoints (Phase 9).
- DEV_FIXED_OTP: set in `.env` for dev testing (e.g., `DEV_FIXED_OTP=1111`). Never used in production.

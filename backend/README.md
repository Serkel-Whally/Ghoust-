# Ghoust API

Express + TypeScript + MongoDB API for the Ghoust marketplace.

## Local development

```bash
npm install
cp .env.example .env
# Set MONGODB_URI and a long, random JWT_SECRET (32+ characters)
npm run dev
```

The API listens on port 4000 by default.

## Endpoints

### Account

- `POST /api/auth/register` — create a buyer or creator account.
- `POST /api/auth/login` — authenticate and receive a seven-day bearer token.
- `GET /api/auth/me` — get the authenticated account (Bearer token required).
- `PATCH /api/auth/me` — update the authenticated account's name, bio, or avatar URL.

Registration requires a name, email, username, and password of at least 10 characters. Passwords are hashed with bcrypt before storage. The API never returns password hashes.

### Marketplace discovery

- `GET /api/listings` — active marketplace listings. Supports `q`, `category`, `kind`, `sort`, `page`, and `limit`.
- `GET /api/listings/categories` — categories currently represented by active listings.
- `GET /api/listings/:slug` — one active listing.

Listing kinds: `digital`, `physical`, `service`. Sort values: `newest`, `price_asc`, `price_desc`.

### Ghoust Spotlight

- `GET /api/spotlight` — editorial feed of featured active listings, currently live drops, published collections, and verified creators.
- `GET /api/spotlight/collections/:slug` — one published collection with its active listings.
- `GET /api/spotlight/admin/listings` — active listings for editorial selection (administrator Bearer token required).
- `PATCH /api/spotlight/admin/listings/:listingId/feature` — feature or unfeature an active listing (administrator Bearer token required).
- `GET /api/spotlight/admin/drops` — list scheduled drops (administrator Bearer token required).
- `POST /api/spotlight/admin/drops` — schedule a drop for an active listing; body includes `title`, `description`, `listingId`, `startsAt`, and `endsAt`.
- `PATCH /api/spotlight/admin/drops/:dropId` — pause or reactivate a drop.
- `GET /api/spotlight/admin/collections` — list editorial collections (administrator Bearer token required).
- `POST /api/spotlight/collections` — create a collection with a title, description, optional cover image, and unique active `listingIds`; choose `draft` or `published`.
- `PATCH /api/spotlight/admin/collections/:collectionId` — publish, return to draft, or archive a collection.

Spotlight administration uses the same comma-separated `ADMIN_EMAILS` allowlist as creator verification. Drops appear publicly only while their start and end times include the current time. Collection detail pages are public only while the collection is published; unavailable listings are omitted.

### Ghoust Connect (Bearer token required)

- `POST /api/connect/conversations` — start or retrieve a private conversation for an active listing; body: `{ "listingId": "..." }`.
- `GET /api/connect/conversations` — list conversations for the signed-in buyer or creator.
- `GET /api/connect/conversations/:conversationId/messages` — read messages, with optional `before` ISO timestamp and `limit` (1–100).
- `POST /api/connect/conversations/:conversationId/messages` — send a message; body: `{ "body": "..." }` (1–4,000 characters).

Only conversation participants can read or send messages. Conversations are tied to active listings, and creators cannot open conversations with themselves.

### Ghoust Verified (Bearer token required)

- `GET /api/verification/me` — current creator verification status and latest application.
- `POST /api/verification` — submit a creator application with a creator/studio name, an 80–1,500 character explanation, and 1–5 public HTTP(S) portfolio links.
- `GET /api/verification/admin/applications?status=pending` — list applications for authorised reviewers.
- `PATCH /api/verification/admin/applications/:applicationId` — approve or reject a pending application; body: `{ "status": "approved" | "rejected", "reviewNote": "..." }`.

Only creator accounts can apply. Approval is the only path that sets the account's `verified` flag. Reviewer endpoints require the signed-in account email to appear in the backend `ADMIN_EMAILS` environment variable (comma-separated).

### Ghoust Spotlight

Public:
- `GET /api/spotlight` — editor-selected active listings, active verified creators, currently live drops and upcoming drops.

Administrator endpoints (Bearer token required; account email must be listed in backend `ADMIN_EMAILS`):
- `GET /api/spotlight/admin/listings` — list active listings available for curation.
- `PATCH /api/spotlight/admin/listings/:listingId/feature` — set `{ "featured": true | false }`.
- `GET /api/spotlight/admin/drops` — list scheduled drops.
- `POST /api/spotlight/admin/drops` — schedule a drop with `title`, `description`, `listingId`, `startsAt`, and `endsAt` (ISO 8601 timestamps).
- `PATCH /api/spotlight/admin/drops/:dropId` — activate or pause a drop with `{ "active": true | false }`.

Only active listings can be featured or attached to drops. Public drop results are time-filtered: live drops have started and not ended; upcoming drops have not started yet. Pausing a drop immediately removes it from public results.

### Operations

- `GET /api/health` — service and database health.
- `GET /api` — API identity and version.

## Security and production notes

Set a unique, high-entropy `JWT_SECRET` in the deployment environment. Never commit `.env` or credentials. Tokens expire after seven days. Email verification, password reset, refresh-token rotation, rate limiting, listing moderation, and payments remain future work. Do not accept real payments until checkout, authorization, webhook verification, and dispute/refund handling are implemented.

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

Listing kinds: `digital`, `physical`, `service`.
Sort values: `newest`, `price_asc`, `price_desc`.

### Ghoust Connect (Bearer token required)

- `POST /api/connect/conversations` — start or retrieve a private conversation for an active listing; body: `{ "listingId": "..." }`.
- `GET /api/connect/conversations` — list conversations for the signed-in buyer or creator.
- `GET /api/connect/conversations/:conversationId/messages` — read messages, with optional `before` ISO timestamp and `limit` (1–100).
- `POST /api/connect/conversations/:conversationId/messages` — send a message; body: `{ "body": "..." }` (1–4,000 characters).

Only conversation participants can read or send messages. Conversations are tied to active listings, and creators cannot open conversations with themselves.

### Operations

- `GET /api/health` — service and database health.
- `GET /api` — API identity and version.

## Security and production notes

Set a unique, high-entropy `JWT_SECRET` in the deployment environment. Never commit `.env` or credentials. Tokens are signed with an issuer and audience and expire after seven days. Account registration and profile editing are implemented; email verification, password reset, refresh-token rotation, rate limiting, creator storefronts, listing management, moderation, and payments remain future work. Do not accept real payments until checkout, authorization, webhook verification, and dispute/refund handling are implemented.

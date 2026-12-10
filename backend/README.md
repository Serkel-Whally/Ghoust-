# Ghoust API

Express + TypeScript + MongoDB API for the Ghoust marketplace.

## Local development

```bash
npm install
cp .env.example .env
# Set MONGODB_URI to a MongoDB database connection string
npm run dev
```

The API listens on port 4000 by default.

## Endpoints

- `GET /api/health` — service and database health.
- `GET /api` — API identity and version.
- `GET /api/listings` — active marketplace listings. Supports `q`, `category`, `kind`, `sort`, `page`, and `limit`.
- `GET /api/listings/categories` — categories currently represented by active listings.
- `GET /api/listings/:slug` — one active listing.

Listing kinds: `digital`, `physical`, `service`.
Sort values: `newest`, `price_asc`, `price_desc`.

## Data and security notes

Listings are read-only through the public API at this stage. Listing creation, seller accounts, authentication, checkout, and payments must be added behind authorization and server-side validation before accepting real users or money. Do not commit environment files or credentials.

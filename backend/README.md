# Ghoust Backend

Independent Express API for Ghoust Marketplace.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

- Health check: `GET /api/health`
- API root: `GET /api`

MongoDB is optional for the initial scaffold. Set `MONGODB_URI` to enable the connection. Authentication, listings, orders, messaging and payment integrations will be added as their domain modules are implemented.

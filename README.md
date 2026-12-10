# Ghoust Marketplace

**Access Another Side of the Market.**

Ghoust is a discovery-led marketplace for niche products, independent creators, specialist services, and emerging businesses. The experience is designed around curated discovery, trusted listings, and a distinctive underground-inspired identity—not an illegal or unregulated marketplace.

## Repository structure

- `frontend/` — Next.js web application.
- `backend/` — Express API service.

The applications are intentionally separate and can be deployed independently.

## Development

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Backend
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

The backend exposes `GET /api/health`. Configure environment variables before enabling database-backed features.

## Product principles

- Make niche products and specialist services easier to discover.
- Give independent merchants and creators a professional presence.
- Build trust through transparent listings, merchant verification, reviews, and clear policies.
- Keep payments, messaging, and buyer protection safe and compliant.

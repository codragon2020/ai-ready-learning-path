# API (Learning Path Graph)

## Setup

1. Copy `.env.example` to `.env`
2. From repo root:

```bash
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev -w apps/api
```

## Endpoints

- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/me`
- `GET /api/goals`
- `POST /api/goals`
- `GET /api/goals/:goalId`
- `PATCH /api/goals/:goalId`
- `POST /api/goals/:goalId/paths/generate`
- `GET /api/goals/:goalId/paths`
- `GET /api/paths/:pathVersionId`
- `PUT /api/nodes/:nodeId/progress`
- `GET /api/artifacts`
- `POST /api/artifacts`

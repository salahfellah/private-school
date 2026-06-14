# Scolaris — School ERP

Enterprise-grade ERP for private schools / tutoring centers, implemented from the design
in [`/design`](./design) (canonical iteration: `design/Scolaris`, tenant "Lycée Al-Farabi").

**Stack**: Vite + React + TS + TanStack Query + Zustand + RHF/Zod + Tailwind + shadcn/ui ·
NestJS + Prisma + PostgreSQL + Redis + BullMQ · JWT + refresh rotation + configurable RBAC.

## Documentation (read in order)

| Doc | Content |
|---|---|
| [docs/01-design-analysis.md](docs/01-design-analysis.md) | Complete screen & business-rule extraction from the design folder |
| [docs/02-architecture.md](docs/02-architecture.md) | Clean Architecture / DDD system design, multi-tenancy, workflows |
| [docs/03-database-design.md](docs/03-database-design.md) | PostgreSQL design, constraints, indexes, denormalization strategy |
| [docs/04-api-design.md](docs/04-api-design.md) | REST `/api/v1` contract: every endpoint, envelope, list grammar |
| [docs/05-rbac-matrix.md](docs/05-rbac-matrix.md) | Permission catalog + 7-role matrix + configurability model |
| [docs/06-backend-structure.md](docs/06-backend-structure.md) | Full NestJS module tree (domain/application/infrastructure/presentation) |
| [docs/07-frontend-structure.md](docs/07-frontend-structure.md) | Full React feature tree, state/form/testing patterns |
| [docs/08-roadmap.md](docs/08-roadmap.md) | 12-week phased implementation plan |

## Key artifacts

- **Prisma schema (complete)**: [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma)
- **Permission catalog (shared FE/BE)**: [`packages/shared/src/permissions.ts`](packages/shared/src/permissions.ts)
- **Infrastructure**: [`docker-compose.yml`](docker-compose.yml) (PostgreSQL 16 + Redis 7)

## Getting started

```bash
docker compose up -d                 # postgres :5432, redis :6379
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm --filter api prisma migrate dev
pnpm --filter api prisma db seed     # permissions, roles, demo tenant
pnpm dev                             # api :3000 (/api/docs), web :5173
```

## Repository layout

```
apps/api        NestJS backend (Clean Architecture, feature modules)
apps/web        Vite React frontend (feature-based)
packages/shared permission codes, zod schemas, shared API types
design/         ← source-of-truth UI design (do not modify)
docs/           architecture package
```

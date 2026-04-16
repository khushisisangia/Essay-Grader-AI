# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

- `artifacts/api-server`: Shared Express API mounted at `/api`.
- `artifacts/essayai`: React + Vite web app mounted at `/`. EssayAI is an EdTech MVP for CBSE English teachers to upload essays, grade with Claude, review line-by-line feedback, override marks, view class insights, and export CSVs.
- `artifacts/mockup-sandbox`: Canvas/mockup preview environment.

## EssayAI Implementation Notes

- Frontend state is stored in `localStorage` under `essayai_assignments_v1`.
- API routes live in `artifacts/api-server/src/routes/essayai.ts`.
- OpenAPI contract for EssayAI lives in `lib/api-spec/openapi.yaml` and generated hooks are consumed from `@workspace/api-client-react`.
- Claude access is configured through Replit AI Integrations using `AI_INTEGRATIONS_ANTHROPIC_BASE_URL` and `AI_INTEGRATIONS_ANTHROPIC_API_KEY`.
- Demo data is available from `/api/essayai/demo-assignment`; default CBSE rubric is available from `/api/essayai/default-rubric`.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

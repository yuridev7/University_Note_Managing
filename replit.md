# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: In-memory store (arrays) — no database provisioned
- **Validation**: Zod (`zod/v4`), via orval-generated schemas
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui

## Application: Gestion des Notes

A university grade management web app for private universities (French language).

### Features
- Manage UEs (Unités d'Enseignement) — add, edit, delete — with cycle (Licence/Master) and course type (Jour/Soir)
- Manage students — add, edit, delete — with matricule, cycle, course type
- Grade entry — select student + UE, enter grade (0-20)
- Automatic calculation of averages per student and per UE
- Validated / Not validated status (configurable passing grade threshold, default 10/20)
- Dashboard with summary statistics (total students, UEs, grades, pass rate, overall average)
- Settings page to configure the passing grade threshold

### Routes
- `/` — Dashboard
- `/etudiants` — Student management
- `/ues` — UE management
- `/notes` — Grade entry and listing
- `/parametres` — Settings (passing grade threshold)

### API Endpoints (all under `/api`)
- `GET/POST /ues` — List/create UEs
- `GET/PUT/DELETE /ues/:id` — Get/update/delete a UE
- `GET/POST /students` — List/create students
- `GET/PUT/DELETE /students/:id` — Get/update/delete a student
- `GET/POST /grades` — List/create grades
- `DELETE /grades/:id` — Delete a grade
- `GET /stats/summary` — Overall statistics
- `GET /stats/students` — Per-student stats with averages
- `GET /stats/ues` — Per-UE stats with averages
- `GET/PUT /settings` — Get/update settings (passingGrade)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec (then manually fix `lib/api-zod/src/index.ts` to only export from `./generated/api`)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Notes

- After running codegen, manually fix `lib/api-zod/src/index.ts` to remove the `export * from "./generated/types"` line (orval generates a conflicting dual export)
- Data is stored in memory — restarting the API server resets all data to seed values

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

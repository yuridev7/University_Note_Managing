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
- Manage UEs (Unités d'Enseignement) — add, edit, delete — with cycle (Licence/Master), course type (Jour/Soir), niveau (L1/L2/L3/M1/M2), and crédit count
- Manage students — add, edit, delete — with matricule, cycle, course type, niveau (L1–M2), and parcours (CCA, Économie, Gestion, etc.; free-text with suggestions); filter by niveau + parcours
- Grade entry — UE-centric workflow: choose UE (left panel, filterable by cycle/type/niveau), then see all eligible students; checkbox to designate composants; inline devoir+examen inputs; filter composants by parcours (CCA, Économie, Gestion…); live note finale computation; color-coded rows (green=graded, amber=composant designated, grey=not composing); parcours column in the table
- Automatic calculation of averages per student and per UE
- Validated / Not validated status (configurable passing grade threshold, default 10/20)
- Dashboard with summary statistics (total students, UEs, grades, pass rate, overall average)
- Settings page to configure the passing grade threshold
- Export PDF — relevé de notes by UE with Devoir/Examen columns; composition view showing who composed and who didn't

### Routes
- `/` — Dashboard
- `/etudiants` — Student management (with niveau filter)
- `/ues` — UE management (with niveau filter and crédit field)
- `/notes` — Grade entry: devoir + examen fields, niveau badges
- `/export` — PDF export + composition view (ayant composé / n'ayant pas composé) per UE
- `/parametres` — Settings (passing grade threshold)

### Schema naming conventions
- `credit` (not `coefficient`) on UEs
- `devoir` (40%) and `examen` (60%) for grade components (not `note1`/`note2`)
- `niveau` enum: L1/L2/L3 → cycle=licence; M1/M2 → cycle=master
- `parcours` string on Student (free-text, suggestions in `PARCOURS_SUGGESTIONS`; examples: CCA, Économie, Gestion)
- Shared constants in `artifacts/grade-manager/src/lib/constants.ts`: `CYCLE_LABELS`, `TYPE_LABELS`, `NIVEAU_LABELS`, `getNiveauxForCycle()`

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

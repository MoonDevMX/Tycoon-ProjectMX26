# Moon Cinema Tycoon — PRD

## Origin
Continuation of `MoonDevMX/Tycoon-ProjectMX26` (branch **v9**) — React Native / Expo phone app for the Emergent platform. Friend ran out of credits mid-migration; this session resumed the **role-system migration** (Sprint 1, item 8/8).

## Architecture
- Expo Router (file-based routing under `/app/frontend/app/`)
- TypeScript strict, AsyncStorage-backed save (`mooncinema_save_v5`)
- All game logic in `/app/frontend/src/game/{types,data,sim,state}.ts(x)`
- Web preview served via Metro on port 3000 (`expo start --web --port 3000`) under supervisor

## What was completed in this session (May 2026)
**Role-system destructive migration** (saves intentionally invalidated):
- `Talent.role` collapsed to `'writer' | 'director' | 'actor' | 'actress'` (gender-derived)
- New `CastRole = 'lead_actor' | 'lead_actress' | 'support_actor' | 'support_actress'` introduced for movie cast slots (preserves Leading/Supporting in Movie Creator)
- `Movie.cast[].role` retyped from `Role` → `CastRole`
- **talent.tsx**: `matchRole` now matches the 4-role talent system; `prettyRole` cleaned up (Actor/Actress/Director/Writer)
- **sim.ts** AI cast pool: compiles cleanly with new `CastRole`; slot → talent mapping already routes `lead_actor`/`support_actor` → `talent.role='actor'`
- **create-movie.tsx**: `CastSlot` typed with `CastRole`; cast picker filter switched to `t.role === 'actor' || t.role === 'actress'`
- **state.tsx**: legacy migration `lead_/support_` → `actor/actress` retained as safety net; gender backfill applied
- **data.ts**: `genTalent` already routes gender by role (actor=male, actress=female; writer/director 50/50)

## Verified
- TypeScript: scope files (types/data/sim/state/talent/create-movie) compile without errors related to roles. Pre-existing unrelated TS warnings remain — out of scope.
- Talent DB UI loads 600/600 talents; "Actors" filter → 204 male actors; pretty role labels correct.
- AI cast pool: simulated 24 weeks, rival studios produced & released movies (e.g. "Phantom Hour: Origins", "Hidden Riddle 2") with no console/page errors.

## Sprint 1 status
8/8 quick wins reportedly done before. This session closed the last item (role migration + AI cast pool/seed).

## Backlog / Next (P1 pre-existing TS errors)
- movies.tsx Brand vs MovieType filter mismatch
- `colorBonus` field on Movie referenced in sim.ts:815 + movie/[id].tsx:61
- `hireTalent` return type missing `accepted?: boolean`
- (P2) Auto-switch `lead_actor` ↔ `lead_actress` in cast slot when picking an actress

## Files touched (this session)
- `/app/frontend/src/game/types.ts` (added `CastRole`, retyped `Movie.cast.role`)
- `/app/frontend/app/talent.tsx` (matchRole, prettyRole)
- `/app/frontend/app/create-movie.tsx` (CastSlot typing, cast picker filter)
- `/app/frontend/package.json` (web port 3000 for Emergent preview)

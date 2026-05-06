# Moon Cinema Tycoon — PRD

## Origin
Continuation of `MoonDevMX/Tycoon-ProjectMX26` (branch **v9**) — React Native / Expo phone app. Resumed mid-Sprint after friend ran out of credits.

## Architecture
- Expo Router (file-based routing under `/app/frontend/app/`)
- TypeScript strict, AsyncStorage-backed save (`mooncinema_save_v5`)
- All game logic in `/app/frontend/src/game/{types,data,sim,state,draft}.ts(x)`
- New `MovieDraftProvider` wraps the app to persist in-progress movie creation across navigation
- Web preview served via Metro on port 3000

## Sessions

### Session 1 (May 2026): Role-system migration
- `Talent.role` collapsed to `writer | director | actor | actress` (gender-derived)
- New `CastRole` type for movie cast slots (`lead_/support_actor/actress`)
- Migration in state.tsx for legacy saves
- AI cast pool & seed verified to produce releases without crashes

### Session 2 (May 2026): Movie/Streaming/Hold/Licensing overhaul
**Movie Creator UX**
- Replaced internal modal picker with **redirect to Talent Database** in selection mode
- New `MovieDraftProvider` context holds form state across navigation
- Talent DB recognises `?selectMode=writer|director|cast&castIdx=N&genre=X` query params
- "SELECT" button returns to create-movie with chosen talent
- Contracted-by-me talents always sorted first; in selection mode also sorted by genre-fit
- Cast slot Leading/Supporting toggle now respects talent gender (auto-picks `_actor` or `_actress`)

**Release Strategy + Streaming Choice**
- New 3-way strategy picker in Create Movie: **Theatrical / Streaming Only / Hybrid**
- "Streaming Only" requires picking target service + tiers at creation (auto-applied at release)
- Hybrid no longer auto-adds to streaming after window — player adds manually
- Theatrical never auto-adds

**On-Hold / Schedule controls**
- Movies created without a target date start with `onHold: true` and `weeksToRelease: ∞`
- New sim functions `setMovieReleaseDate(movieId, week, year)` and `holdMovie(movieId)`
- Exposed via `useGame()` hook

**Current Movies page (`/current-movies`)**
- 3 tabs: **Now Playing** (released ≤12 wks, theatrical/hybrid), **Coming Soon** (production with target date), **On Hold** (player's production without date)
- Per-row actions for player-owned: Reschedule, Hold, Schedule
- Inline calendar modal for scheduling/rescheduling

**Streaming licensing of external titles**
- New types: `LicensedMovie` on `StreamingService.licensedMovies[]`
- New sim function `licenseMovieToStreaming(serviceId, { movieId, yearsLicensed: 1|3|5|10, tierIds[] })`
- New `computeLicenseFee(movie, years, week, year)` — based on BO × critic × age-decay × years
- License fees deducted from cash; expiration tracked weekly in `simulateWeek`
- Expired licenses auto-remove movie from catalog + tier access map (with news entry)
- New "License External Titles" UI section in `streaming/[id].tsx` with browse list + duration/tier modal

**Tier content gating now functional**
- New `StreamingService.movieTierAccess: Record<movieId, tierIds[]>` for per-movie tier targeting
- `recomputeStreamingSubs` now computes accessible catalog count per tier (respecting `service.isExclusive`, `exclusiveMovieIds`, `tier.isExclusive`, and `movieTierAccess`)
- Tier draw factor now scales with accessible content fraction (0.2..1.0)
- Tiers with 0 accessible movies still draw a small base; tiers with full catalog draw fully

**Movie type extensions**
- `Movie.streamingTargetServiceId` / `streamingTargetTierIds` (player choice for streaming-only releases)
- `Movie.onHold` flag for held titles

## Verified
- Compilation clean (only pre-existing TS errors remain — all unrelated to these changes)
- Smoke-tested in web preview: dashboard, create-movie strategy picker, talent DB selection mode with SELECT button, current-movies tabs all render without console/page errors

## Backlog (deferred, P1+)
- P1: Pre-existing TS errors (`movies.tsx` Brand vs MovieType, `colorBonus`, `hireTalent.accepted`)
- P1: AI rivals don't auto-license each other's content (only player can license)
- P1: License renewal flow (currently must license fresh after expiry)
- P2: Master prompt gap analysis (full feature audit vs definitive prompt) — explicitly deferred per user request
- P2: Cinema-region distribution deals, festivals (Cannes-like), audience trend page
- P2: Merchandising income, External IP licensing
- P2: Crossover-as-shared-franchise mechanic
- P2: Marketing channels page (newspaper, TV, etc.)

## Files touched (this session)
- `/app/frontend/src/game/types.ts` — added `CastRole`, `LicensedMovie`, streaming-target fields, `onHold`
- `/app/frontend/src/game/draft.tsx` — NEW: MovieDraftProvider context
- `/app/frontend/src/game/sim.ts` — `licenseMovieToStreaming`, `computeLicenseFee`, `setMovieReleaseDate`, `holdMovie`, license expiration, removed hybrid auto-add, streaming-target-service auto-add at release
- `/app/frontend/src/game/data.ts` — `recomputeStreamingSubs` with per-tier catalog gating
- `/app/frontend/src/game/state.tsx` — exposes `licenseMovieToStreaming`, `setMovieReleaseDate`, `holdMovie`
- `/app/frontend/app/_layout.tsx` — wrap with `MovieDraftProvider`
- `/app/frontend/app/dashboard.tsx` — added Current Movies button; reset draft on Create New Movie
- `/app/frontend/app/talent.tsx` — selection mode (`?selectMode=...`), SELECT button, contracted-first sort
- `/app/frontend/app/create-movie.tsx` — full rewrite using draft context + Talent DB redirect picker + release strategy + streaming target
- `/app/frontend/app/streaming/[id].tsx` — License External Titles section + license modal
- `/app/frontend/app/current-movies.tsx` — NEW: 3-tab Current Movies page with hold/schedule controls

# Moon Cinema Tycoon v7 — PRD (Feb 2026 update)

## Source of truth
- Repo: `MoonDevMX/Tycoon-ProjectMX26` branch `v7`
- Working tree: `/app/frontend` (Expo Router) + `/app/backend` (FastAPI)
- Game engine: `/app/frontend/src/game/{types,data,sim,state}.ts`

## Reports generated
- `/app/REPORTE_COMPARATIVO_v7_vs_BOX_OFFICE_SIM.md` — deep gap analysis vs BOS PDF
- `/app/MATRIZ_TOP_PROMPT_vs_v7.md` — cross-matrix with the 15-section TOP PROMPT and friend's status report

## Sprint 1 + 2 implementation (Feb 2026)

### Sprint 1 — Friend's quick-wins (8 items)
1. ✅ **Removed Leading/Supporting** filter from Talent Database (now: All/Writers/Directors/Actors/Actresses + new **Status filter**: Available/Free Agent/My Roster/On Cooldown/Filming).
2. ✅ **Streaming services — rename service** (TextInput on header in edit mode).
3. ✅ **Streaming services — rename tiers** (TextInput per tier in edit mode).
4. ✅ **Streaming services — delete service** (red trash icon on header, confirm dialog, removes service refs from movies).
5. ✅ **Tier-level content gating** toggle (`isExclusive` per `SubscriptionTier`).
6. ✅ **Service-level content gating** toggle (`StreamingService.isExclusive` — gates ALL catalog).
7. ✅ **Per-movie exclusive flag** in catalog (`StreamingService.exclusiveMovieIds`) toggleable per-movie via star icon in edit mode.
8. ✅ **Edit UI = Creation UI** parity (same period chips, NumField, exclusivity toggle, add/remove tier buttons).

### Sprint 2 — Talent Skills granulares (BOS-style)
- ✅ Added `Talent.skills: TalentSkillBreakdown` with role-specific stats:
  - **Director**: directing + leadership + pacing + style
  - **Writer**: plot + dialogue + structure + originality
  - **Actor/Actress**: acting + range + presence + accents
  - + `starPower` universal
- ✅ Added `Talent.genreSkills: Record<Genre, number>` (10 genres, 2 strong + 2 weak + neutral spread).
- ✅ Updated `genTalent()` in `data.ts` to generate granular stats.
- ✅ New helper `effectiveSkillFor(t, genre)` = 60% craft + 40% genre fit.
- ✅ `simulateWeek` critic score now uses `effectiveSkillFor(...)` per cast/crew member with the movie's genre.
- ✅ `talent/[id].tsx` shows **Skill Breakdown** + **Genre Proficiencies** with progress bars (color-graded).
- ✅ Movie Creator picker shows **Genre fit + Effective skill** per row, sorted by effective skill.
- ✅ Migration helper `ensureGranularSkills()` in `state.tsx` backfills legacy saves.

### Extras (player-requested, beyond Sprint 1/2)
- ✅ **3-week cooldown post-filming**: Cast/crew get `availableFromWeek/Year` set to release-week + 3 when production wraps.
- ✅ **One active production at a time**: `Talent.inProductionMovieId` locks talent to a single in-production movie, cleared on release.
- ✅ **Unified hiring system DB↔Movie Creator**: Both flows use `talentAvailability()` — both exclude retired, in-production, on-cooldown, and other-studio-contracted talents. Star icon ⭐ marks "yours" in movie creator.
- ✅ **Release Calendar selector** in `create-movie.tsx`: Visual grid of 96 weeks (current year + next), holidays highlighted in yellow with multipliers. Tap-to-pick. "Earliest release" enforced (filming weeks).
- ✅ **AI rivals respect cooldown**: `aiProduceMovies()` filters its talent pool by availability and locks selected talents to its in-production movies.

## Architecture changes
- `STORAGE_KEY` bumped: `mooncinema_save_v4` → `mooncinema_save_v5`. v4 is in `LEGACY_KEYS` so old saves migrate automatically + receive backfilled granular skills.
- `aiProduceMovies(state, week, year, currentTalents)` now takes/returns `talents` to support locking AI cast/crew.
- New `state.tsx` actions: `deleteStreamingService(id)`. `updateStreamingService(id, patch)` patch type extended with `isExclusive` + `exclusiveMovieIds`.

## Known not-yet-implemented (deferred per friend's roadmap)
- **P1**: Cinemas & Distribution Deals (sec.7), Marketing Channels by demographic (sec.5), AI Business Deals between studios (sec.4)
- **P2**: Awards expansion (5 nominees/category, 4 regional festivals — sec.8), Merchandising (sec.10), External IP Licensing (sec.11)
- **P3**: Audience Evolution & Demographic Charts (sec.6)

## Testing notes
- Manual e2e Playwright validation passed for: New Studio creation, Talent DB filters (no leading/supporting; new Status filter present), Talent detail (Skill Breakdown + Genre Proficiencies render correctly with bars), Movie Creator (Genre fit shown in picker, Release Calendar opens with weeks tappable, holidays marked), Streaming Service launch + edit (name editable, service-wide exclusivity toggle works, tier exclusivity toggle works, delete button visible).
- React hooks bug fixed in `talent/[id].tsx` (early-return was before `useEffect` causing "Rendered more hooks than during the previous render" error).

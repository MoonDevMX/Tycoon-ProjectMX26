# Moon Cinema Tycoon — PRD

## Origin
Continuation of `MoonDevMX/Tycoon-ProjectMX26` (branch **v9**) — React Native / Expo phone app.

## Architecture
- Expo Router · TypeScript strict (0 errors) · AsyncStorage save (`mooncinema_save_v5`)
- Game logic in `/app/frontend/src/game/{types,data,sim,state,draft,marketing}.ts(x)`
- `MovieDraftProvider` for cross-screen movie creation state

## Sessions
- **S1**: Role-system migration → actor/actress
- **S2**: Movie/Streaming/Hold/Licensing overhaul + Talent DB redirect picker
- **S3**: TS cleanup + License renewal + Bidding war + Master Prompt audit
- **S4**: Per-category nominees + Audience evolution + Trends page
- **S5** (this): Marketing channels page

## Session 5 — Marketing channels ✅
**12 marketing channels with age-band reach**
- Newspapers, Magazines, Network TV, Cable TV, Own Streaming, Trailers (Tiny/Mid/Big theaters), Billboards, Radio, Internet & Social, Promotions
- Each channel has reach values for 4 age bands (18-29, 30-39, 40-59, 60+) and a cost-efficiency multiplier
- Internet & Social: highest reach for young; Newspapers: best for senior; Network TV: mass; Own Streaming: free + high efficiency

**Marketing Plan UI (`/marketing/[movieId]`)**
- Per-movie allocation page: split `marketingBudget` across 12 channels with +/- $1M buttons
- Live-computed Efficiency multiplier (0.85..1.15× opening BO) based on alloc match to audience age composition
- Reach by Age Band visualisation (4 bars showing achieved reach per age cohort)
- Per-channel mini-pills showing reach intensity per age band
- Auto-suggest sane defaults (TV/Cable/Internet/Trailers/Billboards/Radio split) when first opened
- Save button persists `Movie.marketingAllocation`

**Effect on simulation**
- New helper `computeMarketingEfficiency(allocation, audience)` returns multiplier 0.85-1.15
- Applied to opening BO formula in `simulateWeek` alongside existing marketing budget multiplier
- Higher efficiency when allocation matches the audience age mix (e.g., young-skewed audience + Internet/Big Trailers spend)

**Integration**
- "Marketing" button (megaphone icon) in `current-movies.tsx` for both "Coming Soon" and "On Hold" tabs (player movies only)
- New `setMarketingAllocation(movieId, allocation)` exposed via `useGame()`

**Bug fix during dev**
- React hook ordering bug fixed: moved `useMemo` BEFORE conditional return to comply with rules of hooks

## Verified (Session 5)
- TypeScript: **0 errors** ✅
- Live test: marketing page renders for Fallen Twilight: Origins with $42M budget, 12 channels visible, age band reach computed correctly, efficiency tracking
- No console/page errors after hook fix

## Remaining Backlog

### P0 (master prompt)
1. ~~Per-category awards~~ ✅
2. ~~Audience evolution~~ ✅
3. ~~Trends page~~ ✅
4. ~~Marketing channels~~ ✅
5. AI-to-AI streaming licensing in `simulateWeek`
6. Negotiation pull-and-push UI with counter-offers

### P1
7. Regional cinema distribution (Europe/NA/LATAM/Asia/Oceania/Africa, 5-10y deals)
8. Festivals (French/Asian/LATAM/NA) with indie auctions
9. Crossovers as shared franchises with shared revenue
10. Merchandising (independent revenue stream)
11. External IP licensing (books/games/toys)

### P2
12. Population ×5 scale multiplier
13. Reputation history + contract quality tracking
14. Awards Season Mode (campaign investments)

## Files touched (Session 5)
- `/app/frontend/src/game/types.ts` — `marketingAllocation?: Record<string, number>` on Movie
- `/app/frontend/src/game/marketing.ts` — NEW: 12 channels, age band reach, efficiency calc
- `/app/frontend/src/game/sim.ts` — efficiency multiplier in opening BO; `setMarketingAllocation`
- `/app/frontend/src/game/state.tsx` — exposes `setMarketingAllocation`
- `/app/frontend/app/marketing/[movieId].tsx` — NEW: full marketing plan UI with reach visualisation
- `/app/frontend/app/current-movies.tsx` — Marketing button per movie row

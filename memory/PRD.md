# Moon Cinema Tycoon — PRD

## Origin
Continuation of `MoonDevMX/Tycoon-ProjectMX26` (branch **v9**) — React Native / Expo phone app.

## Architecture
- Expo Router · TypeScript strict (0 errors) · AsyncStorage save (`mooncinema_save_v5`)
- Game logic in `/app/frontend/src/game/{types,data,sim,state,draft}.ts(x)`
- `MovieDraftProvider` wraps app for cross-screen movie creation state
- Web preview via Metro on port 3000

## Sessions

### Session 1: Role-system migration → actor/actress + AI cast pool
### Session 2: Movie/Streaming/Hold/Licensing overhaul + Talent DB redirect picker
### Session 3: TS cleanup + License renewal + Bidding war + Master Prompt audit
### Session 4 (this): Per-category nominees + Audience evolution + Trends page

## Session 4 — Awards & Trends ✅
**Per-category Awards (5 cat × 5 nominees + 1 winner per ceremony × 4 ceremonies)**
- New types: `AwardNomination`, `AwardCategory`, `AwardCeremony` (persisted in `state.awardsLog`)
- 5 categories: Best Picture, Best Director, Best Writer, Best Leading Performance, Best Supporting Performance
- Live nominees displayed during the year (before Wk 46 ceremony) via runtime computation; finalised winners stored after ceremony
- Talent winners get +5 fame and ×1.15 salary
- Per-talent news headlines: "Eli Ozawa wins Best Leading Performance for Chronicle 4"
- Year tabs in Awards UI to browse historical ceremonies

**Audience preference evolution**
- Each year-end (Wk 1 of new year), 60% chance per segment to swap weakest preferred genre for one of last year's top-3 BO genres
- News event: "📊 Audience trends shift: Action, Thriller, Drama dominated last year — preferences evolving."
- Snapshots stored in `state.audienceYearlySnapshot` for historical comparison

**Trends page (`/trends`)**
- Genre BO bars per year (last 5 years, top 6 genres each)
- Lifetime genre totals with % share
- Current audience demographic cards with preferred genres chips + color resonance dot
- Preference Evolution panel showing top genres per segment in past years
- News integration: hit films pull tastes toward their genre

**Tracking infrastructure**
- `state.genreYearlyBO: Record<year, Partial<Record<Genre, $M>>>` — populated weekly when movies release
- `state.audienceYearlySnapshot: Record<year, AudienceSegment[]>` — yearly snapshot
- `state.awardsLog: AwardCeremony[]` — full historical ceremonies

## Verified (Session 4)
- TypeScript: **0 errors** ✅
- Live test: simulated 96 weeks → 2 award ceremonies recorded with Y1/Y2/Y3 tabs functional, 5 categories × 5 nominees + winner per ceremony, audience evolution snapshots showing Y1 vs Y2 preferred genres
- Trends page renders: $31.6B lifetime BO across 11 genres, Action 18.3%, Thriller 13.3%, etc.
- No console/page errors

## Backlog (remaining from gap analysis)

### P0 — Still missing for "definitive prompt" feel
1. Marketing channels page (newspaper/TV/streaming/billboards × age groups)
2. AI-to-AI streaming licensing in `simulateWeek`
3. Negotiation pull-and-push UI with counter-offers

### P1 — Big depth additions
4. Regional cinema distribution (Europe/NA/LATAM/Asia/Oceania/Africa, 5-10y deals)
5. Festivals (French/Asian/LATAM/NA) with indie auctions
6. Crossovers as shared franchises with shared revenue
7. Merchandising (independent revenue stream)
8. External IP licensing (books/games/toys)

### P2 — Polish
9. Population ×5 scale multiplier (mentioned in master prompt)
10. Reputation history + contract quality tracking
11. Time-based staff contracts with renewal mechanics
12. Awards Season Mode (campaign investments to boost win probability)

## Files touched (Session 4)
- `/app/frontend/src/game/types.ts` — `AwardCeremony`, `AwardCategory`, `AwardNomination` types; `awardsLog`, `genreYearlyBO`, `audienceYearlySnapshot` on `GameState`
- `/app/frontend/src/game/sim.ts` — full per-category awards ceremony in Wk 46; genre BO weekly tracking; year-end audience evolution + snapshot
- `/app/frontend/app/awards.tsx` — full rewrite with year tabs + 5-category × 5-nominee display
- `/app/frontend/app/trends.tsx` — NEW page: genre BO history, lifetime totals, audience demographics, preference evolution
- `/app/frontend/app/dashboard.tsx` — added "Audience & Trends" button

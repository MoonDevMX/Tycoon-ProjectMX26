# Moon Cinema Tycoon — PRD

## Origin
Continuation of `MoonDevMX/Tycoon-ProjectMX26` (branch **v9**) — React Native / Expo phone app.

## Architecture
- Expo Router · TypeScript strict · AsyncStorage save (`mooncinema_save_v5`)
- Game logic in `/app/frontend/src/game/{types,data,sim,state,draft}.ts(x)`
- `MovieDraftProvider` wraps app for cross-screen movie creation state
- Web preview via Metro on port 3000

## Sessions

### Session 1 (May 2026): Role-system migration
- Talent.role collapsed to `writer | director | actor | actress`
- New `CastRole` for movie cast slots (`lead_/support_actor/actress`)
- AI cast pool & seed verified

### Session 2 (May 2026): Movie/Streaming/Hold/Licensing overhaul
- Movie Creator → Talent DB redirect (selection mode + SELECT button)
- Release Strategy picker (Theatrical/Streaming-only/Hybrid)
- Streaming-only auto-add to chosen service+tiers; Hybrid no longer auto-adds
- "On Hold" status when no release date chosen
- Current Movies page (3 tabs: Now Playing/Coming Soon/On Hold)
- Streaming licensing of external titles (1/3/5/10 yrs, tier targeting, fee = f(BO×critic×age×years))
- License expiration in `simulateWeek`
- Tier content gating now functional (per-movie tier access map, weighted subscriber math)

### Session 3 (May 2026): TS cleanup + Engagement features + Master Prompt audit
- ✅ **All preexisting TS errors fixed**: `colorBonus` typed on Movie, `movies.tsx` Brand filter, `hireTalent` returns `accepted`
- ✅ **License renewal** — `renewLicense(serviceId, movieId, additionalYears)`. 25% discount if renewed before half-life. UI button on each licensed title in streaming detail.
- ✅ **Bidding War events** — when rival's released hit crosses $200M BO, news event fires once (`m.biddingWarFired` flag). Verified live: "🔥 BIDDING WAR — First Chronicle 2 (Atlas Cinema, $238M BO) is now available to license."
- ✅ **Master Prompt Gap Analysis** documented in `/app/memory/MASTER_PROMPT_GAP_ANALYSIS.md` (15 sections, ✅/🟡/🔴 status, P0-P2 roadmap)

## Verified
- TypeScript: **0 errors** in entire codebase ✅
- Smoke test: 24 weeks simulated, bidding war news fires for rival hits, no console/page errors

## Backlog (from Master Prompt Gap Analysis — see /app/memory/MASTER_PROMPT_GAP_ANALYSIS.md)

### P0 — Must-have for "definitive prompt" feel
1. Per-category awards (leading actor/supporting/director/writer/best picture)
2. Marketing channels page (newspaper/TV/streaming/billboards × age groups)
3. AI-to-AI streaming licensing in `simulateWeek`
4. Negotiation pull-and-push UI with counter-offers

### P1 — Big depth
5. Regional cinema distribution (Europe/NA/LATAM/Asia/Oceania/Africa, 5-10y deals)
6. Festivals (French/Asian/LATAM/NA) with indie auctions
7. Crossovers as shared franchises with shared revenue
8. Merchandising (independent revenue stream)
9. External IP licensing (books/games/toys)

### P2 — Polish
10. Audience trend page (evolving genre popularity)
11. Population ×5 scale multiplier
12. Reputation history + contract quality tracking
13. Time-based staff contracts with renewal mechanics

## Files touched (Session 3)
- `/app/frontend/src/game/types.ts` — `colorBonus?` field, `biddingWarFired?` flag
- `/app/frontend/src/game/sim.ts` — `renewLicense`, bidding war news event in `simulateWeek`, `colorBonus` null-guard
- `/app/frontend/src/game/state.tsx` — exposes `renewLicense`; `hireTalent` return type adds `accepted`
- `/app/frontend/app/streaming/[id].tsx` — Renew (+3y) button per licensed title with early-renew discount badge
- `/app/frontend/app/movies.tsx` — Brand filter type fix
- `/app/frontend/app/movie/[id].tsx` — `m.colorBonus` null-guard
- `/app/memory/MASTER_PROMPT_GAP_ANALYSIS.md` — NEW: full audit doc

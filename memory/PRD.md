# Moon Cinema Tycoon — PRD

## Iteration 5 Updates (Latest — "Streaming Services")
- **Streaming service system**: Studios can now launch their own streaming platform for $200M one-time cost.
- **Subscription tiers**: Configure 1-4 tiers (Basic/Standard/Premium/Ultimate) with customizable pricing ($4.99-$24.99), billing period (Monthly/3-Month/6-Month/Yearly), screen limits (1-6), profile limits (1-8), and tier-exclusive content gating.
- **Subscriber growth simulation**: Weekly subscriber changes based on catalog size, reputation, and tier pricing. Services with more content and better reputation grow faster.
- **Monthly revenue tracking**: Revenue calculated from subscriber count × average tier pricing with churn modeling.
- **AI streaming services**: 4 rival studios randomly launch streaming platforms with procedurally generated names (e.g., "Apex Plus", "Vermillion On Demand") and compete for subscribers.
- **Industry leaderboard**: `/streaming` page shows all streaming services ranked by subscriber count with revenue per month.
- **Hybrid release strategy**: Movies can now be set to "theatrical", "streaming", or "hybrid" release strategy (future: affects box office vs streaming revenue split).
- **Streaming catalog management**: Released movies automatically become available for streaming on the studio's service.
- **Dashboard integration**: New "Streaming" button in My Studio section with service count indicator.

## Iteration 4 Updates ("Foundation Expansion")
- **15 studios industry-wide**: player + 14 named rivals. STUDIO_LOGOS expanded to 15 distinct entries; rival assignment skips the player's chosen logo.
- **Color spec compliance**: `gold` → `yellow`. ColorTrait set is now Red/Blue/Yellow/Purple/Green/Orange. Save migration translates legacy `gold` saves on load (STORAGE_KEY bumped to v4).
- **Balanced 600-talent pool**: 17 per role × 6 roles × 6 colors ≈ 612 talents. Age cohorts (30% young 22-32 / 50% mid 33-55 / 20% veteran 56-72), gender field on every talent, color quotas guarantee ≥100 per color. Yearly refresh tops up any color deficit and seeds 1 young + 1 mid per role.
- **Talent filters & sort**: filter strip on /talent (role: All/Writers/Directors/Leading/Supporting · gender: Any/Male/Female · color: Any+6 · age band · star power band · name search) plus sort chips (Skill ↓ / Fame ↓ / Salary ↓ / Age ↑) and a `shown / total` count badge.
- **Unified Studio detail page** at `/studio/[id]`: works for player AND every rival. Header (logo, name, ★, reputation), career stats, relationship pill+meter (vs. player), allies & rivals shortlists (player view), franchises owned, full chronology. Old `/studio-stats` redirects here.
- **Pairwise relationship system**: `GameState.relationships` map (key `relKey(idA,idB)`, score in [-100, +100]). `relLabel()` returns Friendship (≥+25) / Neutralship (-24..+24) / Rivalship (≤-25). Crossover releases nudge releasing studio ↔ franchise owner: +8 if critic≥80, +5 ≥65, +2 ≥50, -3 below.
- **Global Movie Database**: scope chip (My Studio / All Studios), filters (status, brand, genre, studio when scope=all), sort (Box Office ↓ / Newest / Critic ↓ / Title A-Z), and free-text search across title, franchise, writer, director and any cast member's name.

## Iteration 3 Updates
- **Color = TALENT CHEMISTRY** (not audience-tied). Color trait now scores pairwise matches across writer + director + cast — same color = chemistry bonus, up to +40% opening BO. Audience demographics still stored for future evolution but no longer drive the bonus.
- **All 4 brand types switchable**: brand selector chip row on /create-movie (Sequel / Prequel / Spinoff / Crossover) when a franchise is preset. Plus existing entry points: franchise screen has 4 buttons; movie detail Create Sequel; rivals screen License Crossover.
- **Procedural portraits**: Talents now have hairStyle (short/long/curly/wavy/buzz/bun/bald) + facialHair (none/mustache/goatee/beard/stubble) randomized at generation. Avatar component renders all variants offline.
- **Negotiation acceptance feedback**: each cast slot shows live probability + verbal reason (Eager / Will accept / Considering / Reluctant / Will reject) based on offer vs talent's expected pay and fame pickiness.
- **Contract types per cast**: Single (×1.0 cost) / 3-Pack (×2.6) / 5-Year (×4.5). Bigger contracts cost more upfront but lock the talent for future films.
- **Crossover own franchises**: crossover picker includes player's own + rivals'. Only rival licenses charge a fee (popularity × 0.5M).

## Vision
Box Office Sim-style movie studio simulator with deeper franchise, talent, and AI-rival mechanics. Inspired by Box Office Sim (Jaco), The Movies (Lionhead), Hollywood Animal.

## Platform
- Expo (React Native) + expo-router
- Single-player, AsyncStorage local save (key `tinseltown_save_v2`)

## Calendar
- 48 weeks/year, 12 months × 4 weeks ("Jan W1, Year 1")
- 7 holidays with BO multipliers (Valentines/Easter/Memorial Day/Summer/Halloween/Thanksgiving/Christmas)

## Studio Setup
- Studio name + logo (8 options) + starting treasury (500M / 1B / 2B / 5B / 10B with tier tags)

## Movie Creation
- 5 brands: Original / Sequel / Prequel / Spinoff / Crossover (with brand selector chips)
- Custom title + custom franchise name (optional, auto-generates otherwise)
- Type, Genre, Plot Arc (Vonnegut shapes), Rating, Runtime, Marketing budget
- Crew: Writer + Director + 4 Cast (Lead M/F + Support M/F)
- Per-cast: Deal type (Actor-favored / Middle / Studio-favored) + Contract kind (Single / 3-Pack / 5-Year)
- Live negotiation acceptance probability per cast
- Crossover picker (own franchises + licensed rivals')

## Talent Chemistry System
- 5 colors: red, blue, gold, purple, green
- Each talent has color trait randomly assigned
- Pairwise color matches across writer+director+cast → chemistry bonus
- Visualized as colored dots in compatibility panel

## Talent Portraits (Procedural)
- 7 hair styles, 9 hair colors, 7 skin tones, 5 facial-hair variants
- Renders entirely offline using React Native View shapes

## Franchise Mechanics
- Sequel ×1+pop·0.7 / Prequel ×0.55 / Spinoff ×0.4 / Crossover ×0.85
- Crossover stacks +0.35 per linked franchise's popularity
- Fatigue penalty: same-franchise release within 48 weeks → up to -30% BO + critic hit
- Popularity grows with critic score

## Talent Lifecycle
- Age, retirement (70-80) with auto-replacement
- Skill/fame/salary growth tied to box office success

## AI Rival Studios
- 5 rivals with their own franchises
- ~16% chance/week to start new productions
- Sequel-biased on owned franchises
- Compete in news feed

## Movie Detail Page
- Critic + total BO neon cards
- Modifier badges: +X% Cast Chemistry, +Y% Holiday, -Z% Fatigue
- Box Office Performance: Budget / Marketing / Total BO / Profit
- Weekly Run bar chart
- Cast cards with color dot, age, skill, fame

## Save
- AsyncStorage `tinseltown_save_v2` (auto-saves every state change)

## Known Deferred (future work)
- AI-to-AI/User trade deals (buy/sell franchises, distribution rights)
- Audience preference evolution over time
- Marketing strategy variants (festivals, social campaigns)

## Smart Business Enhancement
The talent-chemistry color system creates a hidden recruitment metagame: assembling a single-color cast is high-risk/high-reward, while diverse casts cap chemistry. Combined with multi-year contracts and franchise fatigue, it rewards long-term roster planning over chasing single-film hits — driving deep replay value and shareability.

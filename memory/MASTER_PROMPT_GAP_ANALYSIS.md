# Moon Cinema Tycoon — Master Prompt Gap Analysis

Audit of the **Definitive Emergent AI Prompt** vs current v9 implementation (May 2026, Session 3).

Legend: ✅ Done · 🟡 Partial · 🔴 Missing

---

## 1. Franchise & Movie Creation
- ✅ User and AI freely name movies and franchises
- ✅ Add actors freely from the whole pool (now via Talent DB redirect, with hired-first sort)
- ✅ Roles assigned during creation (Leading/Supporting toggle per cast slot)
- ✅ 6 cast slots per movie
- ✅ Custom role name + description per cast slot (UI in cast slot card)
- ✅ Continuity tracked across sequels/prequels/spinoffs/crossovers (`franchise.movieIds[]`)
- ✅ Franchise fatigue penalty if released within 1 year
- 🟡 Variation in plots/casts/teams: chemistry bonus exists, but no explicit "repetition penalty"
- ✅ Popularity/BO vary based on continuity & creative changes

## 2. Casting & Talent Dynamics
- ✅ Cast selection gender-neutral (slot toggle picks `_actor`/`_actress` based on talent gender)
- ✅ Talent stats (acting/directing/pacing/style/leadership/star_power)
- 🟡 Chemistry as a stat — currently chemistry is computed per-movie via colorTrait, not stored as a per-talent stat
- ✅ Talent evolves (fame/skill/salary update on each release)
- ✅ Retirement 70-80, auto-replacements
- ✅ Color-coded chemistry (Red/Blue/Yellow/Green/Orange/Purple)
- 🟡 Population demographics interaction: audience segments exist with `preferredColor`, but synergy not deeply factored into BO formula
- 🟡 Crossover/spinoff color-compatibility bonuses: chemistry applies; staff continuity bonus partial
- ✅ Annual talent pool refresh (all colors topped to 100, mix of ages)
- ✅ Filters: genre (effective skill), star power (fame band), role, gender ✅
- ✅ Min 15 studios (player + 14 rivals); 100/color/year retirements + new entries

## 3. Negotiations & Contracts
- 🟡 Negotiations dynamic: `negotiationAcceptance` exists but UI is fixed deal-type buttons, not range sliders
- ✅ User inputs salary % BO % (limited to deal type presets in cast slot; full range in Talent DB hire flow)
- 🔴 Merchandise % in cast contracts: not implemented
- 🟡 Actor-favored / studio-favored / balanced: ✅ implemented as deal types
- ✅ Single-movie / multi-movie packs (1-3 movies in Talent DB hire flow)
- 🔴 Time-based (years) staff contracts: pack3/hold5y exist as `ContractKind` but not broadly used in UI
- ✅ Combined upfront + BO % contracts in Talent DB hire flow
- 🔴 Reputation grows from contract fairness/continuity: not yet wired in

## 4. AI-to-AI & AI-to-User Business Deals
- 🟡 Streaming licensing player→AI: ✅ player can license AI movies for streaming (Session 2/3)
- 🔴 AI studios buying/selling/licensing between each other: not implemented
- 🔴 User selling/licensing IP to AI: not implemented (only player buys licenses for streaming)
- 🟡 Crossovers: ✅ player can pick crossover franchises with license fee
- 🔴 Crossovers as independent franchises with shared ownership: crossovers add bonuses but don't spawn new franchises
- 🔴 Spinoffs of entire franchises: spinoffs apply per-movie only

## 5. Marketing & Release Calendar
- ✅ Calendar accessible via dashboard (own page)
- ✅ 48-week year (4×12 months)
- ✅ Seasonal bonuses (Winter/Spring/Summer/Fall)
- ✅ Holidays (President's Day, Valentines, Easter, Memorial Day, Indep Day, Summer Peak, Halloween, Thanksgiving, Christmas)
- 🔴 Marketing as own page: not implemented (only "marketing budget" slider in Create Movie)
- 🔴 Channels (newspaper/magazine/TV/streaming/radio/billboards): not implemented
- 🔴 Channel reach by age group: not implemented
- ✅ Release page allows exact week selection — Current Movies + Create Movie inline calendar

## 6. Audience & Population
- ✅ Male/female demographics in audience segments
- 🟡 Audience preferences evolve: not dynamic, fixed `audience` array
- ✅ Color compatibility system (per-segment preferredColor)
- 🔴 Population ×5 multiplier per role: not implemented
- 🔴 Audience trend page: not implemented

## 7. Cinemas & Distribution
- 🔴 Regional cinemas (Europe/NA/LATAM/Asia/Oceania/Africa): not implemented
- 🔴 5-10 year distribution contracts: not implemented
- 🔴 Theater counts and regional reach: not implemented
- 🔴 Diminishing returns by week: BO decay exists but not split by cinema/studio
- 🔴 Reputation affecting distribution offers: not implemented

## 8. Awards & Festivals
- ✅ Ricardo's Awards (all movies)
- ✅ Big Picture Awards (≥$200M)
- ✅ Independent Awards (<$200M)
- ✅ Creative Guild Awards (BO%-financed)
- 🟡 5 nominees + 1 winner per category: top 5 selected, but only "Best Picture" announced in news
- 🔴 Per-category awards (leading actor, director, writer, etc.): collapsed into single "winner" + "+awards" buff
- 🔴 Festivals (French/Asian/LATAM/NA): not implemented
- 🔴 Independent movie auctions at festivals: not implemented

## 9. Reviews
- ✅ 5-star reviews per movie
- ✅ 6 sources (3 audience: CineCrowd/PopcornVote/StreamWatch + 3 critic: The Reel/Lens & Frame/Backlot Daily)
- ✅ Reviews affect popularity/BO/awards (`criticScore` factored throughout)

## 10. Merchandising
- 🔴 Merchandising independent of movies: not implemented
- 🔴 Revenue based on movie/franchise popularity: not implemented
- 🔴 Higher during release windows: not implemented
- 🔴 Merch splits in contracts: not implemented

## 11. External IP Licensing
- 🔴 External companies offering IP licenses: not implemented
- 🔴 Spin-off products (games/books/toys): not implemented
- 🔴 Licensing fees dynamic: only streaming licensing exists

## 12. Box Office & Movie Page
- ✅ Per-movie page with weekly/total earnings
- 🟡 Monthly: weekly only currently
- ✅ Budget vs profit
- ✅ Audience + critic scores (5-star)
- ✅ Franchise contribution (fatigue/bonuses)
- ✅ Talent growth/decline visible
- ✅ Marketing spend tracked
- 🔴 Distribution deal impact: no cinema-deal model
- ✅ Awards tracked per movie
- ✅ Search/sort movies by genre/BO/year/studio/actor/franchise (Movie Database)
- ✅ View any studio's movies in detail

## 13. Studio Stats, Relationships & Navigation
- ✅ Buttons functional
- ✅ "My Studio" → stats & chronology
- ✅ All studios accessible (Rivals page)
- 🟡 Friendship/Neutralship/Rivalship system: relationships array exists with relKey() and nudgeRelInPlace(), but UI surface limited
- ✅ Relationships evolve from crossovers (delta on critic score)
- 🔴 Reputation history / contract quality history: not surfaced

## 14. Streaming Services
- ✅ Studios open streaming services (player up to 3)
- ✅ Custom name + tiers (1-4)
- ✅ Tier periods: monthly/quarterly/biannual/yearly
- ✅ Tier benefits: screens, profiles, exclusive content
- ✅ Studios decide pricing + which movies in which tier (`movieTierAccess`)
- ✅ Own movies free on player service (or auto-add via streaming-only release)
- ✅ License from other studios with X-year contracts + tier targeting (Session 2)
- ✅ Renewal flow with early-renew 25% discount (Session 3)
- ✅ Streaming subscriber competition with leaderboard
- ✅ Theatrical / Streaming-only / Hybrid release strategies
- ✅ Bidding war news event when rival hit ≥$200M BO becomes licensable (Session 3)
- 🔴 AI studios licensing each other's content: only player-side currently
- 🟡 Sub growth tied to catalog quality/size, reputation: ✅ done; population segmentation: 🔴 not yet

## 15. Negotiation Flow Example
- 🟡 User proposes terms: deal type + BO% sliders in Talent hire flow
- 🟡 AI evaluates franchise popularity, reputation, chemistry colors — partial (acceptance probability simple)
- 🔴 Pull-and-push counter-offers: not implemented (single accept/reject roll)
- 🔴 Crossovers as shared franchises with permanent ties: not implemented
- 🔴 Rejected deals affect reputation: not implemented

---

## Priority Roadmap (recommended order)

### P0 — Must-have for "definitive prompt" feel
1. **Per-category awards** (leading actor, supporting, director, writer, best picture) — UI surface for nominees + winners
2. **Marketing channels page** with newspaper/TV/streaming/billboards + age-group reach
3. **AI-to-AI streaming licensing** in `simulateWeek` (rivals license each other's hit movies)
4. **Negotiation pull-and-push UI**: counter-offer flow with multiple rounds

### P1 — Big depth additions
5. **Regional cinema distribution** (5-10 yr contracts × Europe/NA/LATAM/Asia/Oceania/Africa)
6. **Festivals** (French/Asian/LATAM/NA) with indie auctions
7. **Crossovers as shared franchises** with shared ownership/revenue
8. **Merchandising** (independent revenue stream tied to franchise popularity)
9. **External IP licensing** (books/games/toys offering licenses; player can also license out)

### P2 — Polish / nice-to-have
10. **Audience trend page** with evolving genre popularity
11. **Population ×5 scale multiplier** for actors/directors/writers
12. **Reputation history + contract quality tracking**
13. **Time-based staff contracts** (years, with renewal mechanics like streaming)

---

## What's already excellent
- 600 talents balanced across 6 colors with age cohorts ✅
- Streaming wars with tier gating, licensing, expiration, renewal ✅
- 4 award systems with category-specific weighting ✅
- Holiday/seasonal calendar with multipliers ✅
- Color-coded chemistry as core differentiator ✅
- Movie creator → Talent DB unified hiring flow ✅
- Hold/Schedule/Release-strategy controls ✅

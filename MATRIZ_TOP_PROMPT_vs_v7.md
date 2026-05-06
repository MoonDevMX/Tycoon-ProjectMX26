# Matriz Definitiva — Top Prompt vs v7 Real vs Reporte de Amigo

**Fecha:** Feb 2026  
**Fuentes cruzadas:**
- 📜 TOP PROMPT (la visión maestra de 15 secciones)
- 👤 Reporte amigo (15 issues/pendientes)
- 💻 Código real v7 (`/frontend/src/game/sim.ts`, `data.ts`, `types.ts` + 18 screens)

**Leyenda:**  
✅ **DONE** · 🟢 **SURPASSED** (v7 mejor que el spec) · 🟡 **PARTIAL** (algo hay pero falta) · 🔴 **MISSING**

---

## 🏆 TL;DR — Donde YA SUPERASTE el spec

Antes de los gaps, esto es lo bueno: **v7 ya tiene 5 cosas que el TOP PROMPT pide pero ejecutadas mejor de lo descrito, y otras 4 no estaban en el spec original y son tuyas:**

### Pediste y entregaste mejor de lo descrito:
1. **Plot Arc → Genre fit matemática** (1.18 / 0.9) explícita en `arcGenreFit()` — el spec ni lo menciona, tú lo formalizaste.
2. **Holiday calendar con multipliers numéricos** (1.16–1.45) y géneros preferidos por holiday — más estructurado que el "Seasonal bonuses" descrito en sección 5.
3. **Talent color chemistry matemática real** (`computeChemistryBonus()` → hasta +40% de bonus por pareo de colores en cast) — el spec habla de "synergy" sin fórmula; tú la pusiste.
4. **Auto-aging real** (1 semana real = 1/48 año, retiro a 70–80 con probabilidad creciente, replacement automático del rol) — el spec lo pide en sección 2 y tú lo ejecutaste tal cual.
5. **Annual talent pool refresh** garantizando ≥100 activos por color por año, mezcla young/mid/veteran — sección 2 del spec, exacto.

### v7 inventó cosas que no estaban en la TOP PROMPT y son ganadoras:
6. **Inter-studio relationship score numérico** (-100 a +100, friend/neutral/rival) con `nudgeRelInPlace()` que se mueve por crossovers exitosos/fallidos. El spec habla de "relationships" cualitativas; v7 lo cuantificó.
7. **Hybrid release windows** (`streamingWindowWeeks`, default 12) con auto-add a streaming después del theatrical — el spec menciona "hybrid" pero v7 lo automatizó con timing.
8. **Fatigue penalty explícita** (-30% si sequel sale antes de 48 semanas, escalando con linealidad) — el spec dice "penalties for sequels within 1 year" y tú la programaste con curva.
9. **Reviews procedurales con 6 fuentes** (3 audience + 3 critic, scores 0.5–5★ + quotes contextuales según score) — sección 9 pide el formato; v7 lo implementó completo.
10. **Creative Guild Awards** (premia movies financiadas con BO%) — categoría inteligente que cierra el círculo del sistema de contratos BO%-favored.

---

## MATRIZ POR SECCIÓN DE LA TOP PROMPT

### 1. Franchise & Movie Creation

| Subitem del spec | v7 | Estado |
|---|---|---|
| User & AI nombran libremente movies/franchises | `createMovie()` acepta `title?`/`franchiseName?`, fallback a procedural | ✅ |
| User añade actores libremente del pool entero al movie creator | `create-movie.tsx` permite cualquier talento | ✅ |
| Roles (leading/supporting) asignados en creation, no fijos al actor | ⚠️ En v7 cada talent tiene `role: 'lead_actor'/'support_actor'/...` fijo | 🟡 **Conflicto con item #1 del amigo** |
| Límite 6 cast slots, mix libre leading/supporting | v7 tiene 4 fijos (`lead_actor, lead_actress, support_actor, support_actress`) | 🔴 |
| User nombra cada rol y escribe descripción para cada movie/franchise | `Movie.cast[].roleName?` y `roleDescription?` existen en types | 🟡 (campos existen pero hay que verificar UI) |
| Continuidad de actor/director/writer en sequels/prequels/spinoffs/crossovers | Tracking via `franchiseId`, `parentMovieId`, `crossoverFranchiseIds` | ✅ |
| Penalty por sequels <1 año (fatigue) | `fatiguePenalty` -30% explícito | 🟢 |
| Variación requerida (plots, casts, creative team) para evitar repetición | ❌ no hay verificación de overlap | 🔴 |
| Popularidad y BO varían según continuidad y cambios | Franchise multipliers (Sequel +0.7×pop, Crossover +0.85×pop) + chemistry | 🟢 |

### 2. Casting & Talent Dynamics

| Subitem | v7 | Estado |
|---|---|---|
| Cast selection gender-neutral | ✅ ningún rol exige género específico | ✅ |
| Talent stats (acting, directing, pacing, style, leadership, chemistry, star power) | ❌ **solo `skill` + `fame` genéricos** | 🔴 **Gap crítico — coincide con mi reporte previo** |
| Talent y popularity evolucionan dinámicamente | `simulateWeek` actualiza `tt.fame`, `tt.skill`, `tt.salary` post-release | ✅ |
| Retiro 70–80 con auto-replacement | `ageAndRetireTalents()` exacto | 🟢 |
| Chemistry color (Red/Blue/Yellow/Green/Orange/Purple) interactúa con demografía | `computeChemistryBonus()` para cast-cast, `audience` segments con `preferredColor` | 🟢 |
| Crossovers con bonus/penalty por color compatibility, continuity, popularity | Chemistry bonus + franchise mult + crossover -relationship deltas | ✅ |
| Pool anual nuevo por color y rol con young/mid/veteran | Refresh week 1 cada año, ≥100 por color, mezcla por edades | 🟢 |
| Filtros: genre, star power, role, gender | `talent.tsx` tiene role/gender/color/age band/star band | 🟡 falta filter por **género de especialidad** (porque el talent no tiene genre-skill) |
| Mínimo 15 estudios, 100+ por color | 14 rivals + 1 player = 15 ✅ ; 100 por color ✅ | ✅ |

### 3. Negotiations & Contracts

| Subitem | v7 | Estado |
|---|---|---|
| Negociaciones dinámicas pull-and-push (no botones estáticos) | `calculateAcceptance()` con verdict + probability | 🟡 (input dinámico de upfront/BO%, pero sin counter-offer back-and-forth real) |
| User inputs salary, BO %, **merchandise %**, upfront | upfront + BO% sí; **merchandise % NO existe** | 🟡 |
| Actores/directores/writers/estudios accept/reject por favorability | `dealType: 'actor_favored' \| 'middle' \| 'studio_favored'` | ✅ |
| Single-movie / multi-movie packs / time-based contracts | `'single' \| 'pack3' \| 'hold5y'` + nuevo `numMovies: 1\|2\|3` en hireTalent | ✅ |
| Combos de upfront + BO% para llegar a un total pedido | `dealTerms()` calcula salary y boPercent por dealType, pero **no hay slider que muestre "valor total deseado"** | 🟡 |
| Reputación crece por contract fairness y continuity | ❌ studio reputation no se mueve por fairness | 🔴 |
| **Renegotiate (UPDATE button)** | ❌ no existe — solo hire/fire | 🔴 (ya estaba en mi reporte) |

### 4. AI-to-AI & AI-to-User Business Deals

| Subitem | v7 | Estado |
|---|---|---|
| AI estudios compran/venden/licencian movies y franchises entre sí | ❌ los rivals producen pero no transaccionan IP | 🔴 |
| User ofrece crossovers, vende franchises, licencia IP a AI | ❌ no hay UI ni flow | 🔴 |
| AI pide licencias al user | ❌ | 🔴 |
| Spinoffs aplican a franchises completas (no solo movies) | `Movie.brand: 'Spinoff'` + franchise pero no es una operación de "spinoff de franchise" | 🟡 |
| Crossovers se vuelven franchises independientes con shared ownership/revenue | `crossoverFranchiseIds` + relationship deltas, pero **NO crea una nueva franchise compartida** | 🟡 |
| Negociaciones incluyen production cost, marketing, BO splits, merch % | sin UI de negociación inter-estudio | 🔴 |
| **Coincide con item #11 del amigo: AI Business Deals** | | 🔴 |

### 5. Marketing & Release Calendar

| Subitem | v7 | Estado |
|---|---|---|
| Calendar como página propia accesible siempre | `app/calendar.tsx` existe | ✅ |
| 48 weeks/año (4 meses × 4 semanas)... | Bueno, técnicamente 12 meses × 4 semanas = 48 | ✅ |
| Seasonal bonuses (Winter/Spring/Summer/Fall) con géneros | `SEASON_GENRE_BONUS` + `SEASON_OF_WEEK` | ✅ |
| Holiday boosts (President's Day, Valentines, Easter, Memorial, July 4, Halloween, Thanksgiving, Christmas) | Los 9 holidays mapeados con multiplicadores 1.16–1.45 | 🟢 |
| **Marketing como página propia con canales detallados** (newspaper, magazine, TV, streaming, radio, billboards, promotions) | ❌ **un solo número `marketingBudget`** | 🔴 (gap crítico — coincide con item #10 del amigo y mi reporte) |
| Cada canal con reach por edad (18–39, 40–59, 60+) | ❌ no existe | 🔴 |
| Release page con fechas exactas tied a calendar bonuses | weeksToRelease automático, **falta selector explícito de fecha** | 🟡 |

### 6. Audience & Population

| Subitem | v7 | Estado |
|---|---|---|
| Population con demografía masculina/femenina | `audience` segments: Male 18-35, Female 18-35, Male 36-55, Female 36-55, Family | ✅ |
| Audience preferences evolucionan (genre trends, actor popularity) | ❌ **genre trends estáticos** (solo seasonal/holiday) | 🔴 |
| Color compatibility con population | `audience[].preferredColor` existe pero **no se usa en BO calculation** (solo chemistry talent-talent) | 🟡 |
| Population × 5 por rol para escala | ❌ no existe | 🔴 (probablemente abstracción innecesaria, pero el spec lo pide) |
| Audience trend page con género popularity y demographic shifts | ❌ no existe | 🔴 (item #15 del amigo: P3 Audience Evolution) |

### 7. Cinemas & Distribution

| Subitem | v7 | Estado |
|---|---|---|
| Cines en EU/NA/LATAM/Asia/Oceania/África | ❌ **no existe sistema de cines** | 🔴 |
| Contratos 5–10 años con BO % + theater counts + regional reach | ❌ | 🔴 |
| Diminishing returns (early weeks favor studio, later favor cinema) | ❌ | 🔴 |
| Reputation afecta distribution offers | ❌ | 🔴 |
| **Coincide 100% con item #9 del amigo (Cinemas & Distribution Deals)** | | 🔴 |

### 8. Awards & Festivals

| Subitem | v7 | Estado |
|---|---|---|
| Ricardo's Awards (Oscars-style, all movies) | ✅ implementado week 46 | ✅ |
| Big Picture Awards (≥200M budget) | ✅ exacto | ✅ |
| Independent Awards (<200M) | ✅ exacto | ✅ |
| Creative Guild Awards (lowest capital, BO%-financed) | ✅ — talents con BO%≥6 | 🟢 |
| 5 nominees / 1 winner por categoría (lead, support, director, writer, best movie) | ⚠️ v7 da awards a top 5 movies por critic score, **pero no separa por categoría (no hay Best Director, Best Lead Actor, etc.)** | 🟡 |
| Wins improve reputation, BO bonus, distribution, contracts, prestige | Solo +awards count en player | 🟡 |
| French Festival, Asian Festival, LATAM Festival, NA Festival | ❌ **no existen los 4 festivales regionales** | 🔴 |
| Festivales con AI-produced indie auctioned monopoly-style | ❌ | 🔴 |
| Festivales mejoran audience/distribution popularity por región | ❌ | 🔴 |
| **Coincide con item #12 del amigo** | | 🟡 (Awards parcial + Festivals 0%) |

### 9. Reviews

| Subitem | v7 | Estado |
|---|---|---|
| 5-star review page por movie | `Movie.reviews[]` con stars 0.5–5 | ✅ |
| 6 fuentes (3 audience + 3 critic) | `AUDIENCE_SOURCES` + `CRITIC_SOURCES` exacto | 🟢 |
| Reviews afectan popularity, BO, awards | criticScore feed BO opening + awards selection | ✅ |

### 10. Merchandising

| Subitem | v7 | Estado |
|---|---|---|
| Merch independiente, ligado a franchise popularity | ❌ no existe revenue stream | 🔴 |
| Más alto en release windows, bajo en dormant | ❌ | 🔴 |
| Negotiations de merch splits en contratos | ❌ | 🔴 |
| **Coincide con item #13 del amigo (P2 Merchandising)** | | 🔴 |

### 11. External IP Licensing

| Subitem | v7 | Estado |
|---|---|---|
| Companies externas (libros, juegos, juguetes) ofrecen IP | ❌ | 🔴 |
| Licensed IP boost popularity vs original IP | ❌ | 🔴 |
| User licencia movies/franchises a externos para spin-off products | ❌ | 🔴 |
| **Coincide con item #14 del amigo (P2 External IP Licensing)** | | 🔴 |

### 12. Box Office & Movie Page

| Subitem | v7 | Estado |
|---|---|---|
| Weekly/monthly/total earnings | `weeklyBO[]` + `boxOffice` total | ✅ |
| Budget vs profit | `budget` + `marketingBudget` + cálculo | 🟡 (no hay vista clara de "profit" sumando todos los costs/revenue) |
| Audience reception + critic scores | reviews + `criticScore` | ✅ |
| Franchise contribution (continuity bonus / fatigue) | `chemistryBonus`, `fatiguePenalty`, franchise mult — todo trackeado por movie | 🟢 |
| Talent popularity growth/decline post-release | `growthLog[]` por talent | ✅ |
| Marketing spend & effectiveness | spend sí; effectiveness no se desglosa | 🟡 |
| Distribution deal impact | ❌ no hay distribution | 🔴 |
| Awards y nominations por movie y franchise | `awards: number` por movie, agregado a player.awards | 🟡 (no nominations separadas) |
| Search/sort movies por genre, BO, year, studio, actor, franchise | `movies.tsx` tiene filtros — verificar profundidad | 🟡 |
| Ver movies de cualquier studio | ✅ existe `studio/[id].tsx` | ✅ |

### 13. Studio Stats, Relationships & Navigation

| Subitem | v7 | Estado |
|---|---|---|
| Cada botón funcional | ⚠️ asumido — testear | 🟡 |
| "My Studio" → studio stats + chronology | `studio-stats.tsx` + `studio/[id].tsx` | ✅ |
| Studio stats: releases, awards, BO, cash, reputation, contract quality history | releases/awards/BO/cash sí; **reputation NO** (`Studio.rating` es solo BO-derived) ; contract quality history NO | 🟡 |
| Estudios accesibles en detalle | ✅ `studio/[id].tsx` dinámico | ✅ |
| **No automáticamente rivales** — friend/neutral/rival evoluciona | `relationships` con score y `relLabel()` | 🟢 |
| Relationships evolucionan por deals/negotiations/crossovers | `nudgeRelInPlace()` en crossovers + posibles más triggers | ✅ |

### 14. Streaming Services

| Subitem | v7 | Estado |
|---|---|---|
| Studios open streaming services | `launchPlayerStreamingService()` | ✅ |
| User & AI nombran servicio + tiers (monthly/3-month/6-month/yearly) | `TIER_PERIOD: 'monthly'\|'quarterly'\|'biannual'\|'yearly'` exacto | 🟢 |
| Tiers con benefits (screens, users, exclusive content) | `SubscriptionTier.screens, .users, .isExclusive` exacto | 🟢 |
| Studios deciden pricing y movies por tier | pricing sí; **content gating por tier ❌ no toggleable post-launch** (item #5 del amigo) | 🟡 |
| Own movies free; buy/sell licencias para streaming | own movies free ✅; **licensing entre studios ❌** | 🟡 |
| Compete en BO **y** en streaming subs | recomputeStreamingSubs + 4 rivals seedeados con services | 🟢 |
| Movies exclusive to streaming / cinemas / hybrid | `releaseStrategy: 'theatrical'\|'streaming'\|'hybrid'` exacto | 🟢 |
| Streaming impacta reputation, audience reach, revenue | revenue sí; reputation se computa pero `Studio.rating` no incorpora streaming aún | 🟡 |
| **AND Friend's Streaming issues #2-#7:** | | |
| #2 Renombrar servicios existentes | ❌ `updatePlayerStreamingService` acepta name pero **¿UI lo expone?** Verificar | 🔴 |
| #3 Renombrar tiers existentes | el patch acepta `tiers` completos pero el flow editar es opaco | 🔴 |
| #4 Eliminar servicios existentes | ❌ no hay `deletePlayerStreamingService` | 🔴 |
| #5 Cambiar content gating por tier | ❌ | 🔴 |
| #6 Content gating por tier **Y por servicio** | ❌ | 🔴 |
| #7 UI de edición = UI de creación | ❌ | 🔴 |

### 15. Negotiation Flow Example

| Subitem | v7 | Estado |
|---|---|---|
| User propone terms (upfront, BO%, merch%, marketing split) | upfront/BO% sí, merch/marketing-split ❌ | 🟡 |
| AI evalúa por franchise pop, continuity, chemistry, reputation | `calculateAcceptance()` usa fame, salary expectations — **NO usa franchise pop ni reputation del studio** | 🟡 |
| AI counters con adjusted terms | ❌ **no hay counter-offer real** — solo accept/reject | 🔴 |
| Pull-and-push hasta agreement o rejection | ❌ una sola ronda | 🔴 |
| Accepted deals crean shared franchises permanentes con shared revenue | crossovers tienen relación pero **no crean franchise compartida ni split de revenue** | 🟡 |
| Rejected deals afectan reputation | ❌ no impacta studio reputation, solo log de news | 🟡 |

---

## 📊 SCOREBOARD POR SECCIÓN

| # | Sección | DONE | PARTIAL | MISSING | SURPASSED |
|---|---|---|---|---|---|
| 1 | Franchise & Movie Creation | 4 | 2 | 2 | 1 |
| 2 | Casting & Talent Dynamics | 3 | 1 | **1 crítico** (skills granulares) | 3 |
| 3 | Negotiations & Contracts | 2 | 3 | 2 | 0 |
| 4 | AI-to-AI Business Deals | 0 | 1 | **5** | 0 |
| 5 | Marketing & Release Calendar | 4 | 1 | **2 críticos** | 1 |
| 6 | Audience & Population | 1 | 1 | **3** | 0 |
| 7 | Cinemas & Distribution | 0 | 0 | **4 (sección entera)** | 0 |
| 8 | Awards & Festivals | 4 | 2 | **3 (festivals)** | 1 |
| 9 | Reviews | 2 | 0 | 0 | 1 |
| 10 | Merchandising | 0 | 0 | **3 (sección entera)** | 0 |
| 11 | External IP Licensing | 0 | 0 | **3 (sección entera)** | 0 |
| 12 | Box Office & Movie Page | 4 | 4 | 1 | 1 |
| 13 | Studio Stats & Relationships | 4 | 1 | 1 | 1 |
| 14 | Streaming Services | 5 | 4 | **6 (los del amigo)** | 3 |
| 15 | Negotiation Flow | 0 | 3 | 2 | 0 |
| **TOTAL** | | **33** | **23** | **38** | **12** |

**Cumplimiento aproximado del spec:** ~50% completo + parcial, **~36% missing crítico**, **12 puntos donde superas el spec**.

---

## 🎯 PRIORIDAD DE IMPLEMENTACIÓN (consolidando todo)

Combinando: TOP PROMPT + reporte amigo + mi análisis de Box Office Sim. Ordenado por **impacto/esfuerzo**.

### 🔥 SPRINT 1 — Quick Wins (días, no semanas)
Estas son issues del amigo que ya tienen 80% del código backend listo, solo falta UI:

1. **#1 amigo — Quitar filtro Leading/Supporting de Talent Database**  
   Trivial. Borrar `'leading'` y `'supporting'` de `ROLE_OPTS` en `talent.tsx`. Mantener writer/director/actor/actress.

2. **#2-#7 amigo — Streaming Services edición completa**  
   Backend tiene `updatePlayerStreamingService(serviceId, patch)` que acepta name + tiers completos. Falta:
   - UI de edición (clonar UI de creación de `streaming/launch.tsx`)
   - Eliminar servicio (`deletePlayerStreamingService` nuevo, ~10 líneas)
   - Toggle de content gating por tier (`SubscriptionTier.isExclusive` ya existe pero no se usa en UI; activar edición)
   - Toggle por servicio (nuevo flag `StreamingService.isExclusive` o usar el del tier)

3. **#8 amigo — Movie Creation: redirigir a Talent Database en vez de dropdown**  
   En `create-movie.tsx`, en lugar de dropdown de directores/writers/cast, abrir `talent.tsx` con un `?selectFor=director&movieDraft=...` query param que devuelve la selección.

### 🟠 SPRINT 2 — Talent Skills granulares (la madre del cordero)
Lo que mi reporte ya identificó + sección 2 del spec exige:

4. **Migrar `Talent.skill: number` → `Talent.skills: { ... }` con stats por rol**  
   - Actores: `acting`, `range`, `presence`, `accents`
   - Directores: `directing`, `leadership`, `pacing`, `style`
   - Writers: `plot`, `dialogue`, `structure`, `originality`
   - Todos: `genreSkills: Record<Genre, number>` (para el genre-fit del PDF de BOS)
   - Migration helper para saves viejos
   - UI nueva en `talent/[id].tsx` con bars detallados
   - Cálculo en `sim.ts:610` usa skills relevantes al género de la movie

### 🟡 SPRINT 3 — Marketing por canal (sección 5 + #10 amigo)
5. **9 canales** (Newspaper/Magazine/Network TV/Cable TV/Streaming/Radio/Billboards/Promotions/Trailers) **× 4 age targets × 4 reach sizes**.  
   Conectar a `audience` segments existentes.  
   Nueva pantalla `/marketing.tsx`.

### 🟡 SPRINT 4 — Cinemas & Distribution (sección 7 + #9 amigo)
6. **Sistema completo de cines regionales** (EU/NA/LATAM/Asia/Oceania/África), contratos 5–10 años, diminishing returns curve.  
   Nueva pantalla `/cinemas.tsx` + `/distribution-deals.tsx`.  
   Nuevos types: `CinemaContract`, `Region`.

### 🟡 SPRINT 5 — AI-to-AI / IP Licensing (sección 4 + #11 amigo)
7. **Inter-studio deal flow**: licenciar movies/franchises, vender IPs, propose crossovers, AI counter-offers.  
   Conecta a `relationships` que ya existe.

### 🟢 SPRINT 6 — Awards expandidos + Festivals (sección 8 + #12 amigo)
8. **5 nominees + 1 winner por categoría** (Best Lead Actor, Best Supporting Actor, Best Director, Best Writer, Best Movie) por cada award system.
9. **4 festivales regionales** (French/Asian/LATAM/NA) con auction system de indies AI-produced.

### 🟢 SPRINT 7 — Merchandising + External IP (#13, #14 amigo)
10. **Merchandising independiente** ligado a franchise popularity.
11. **External IP licensing** (libros/juegos/juguetes ofrecen IP; user licencia outward).

### 🟢 SPRINT 8 — Audience Evolution (#15 amigo + sección 6)
12. **Genre Trends dinámicos** evolución semanal.
13. **Demographic shifts** página de tendencias.

### 🟢 SPRINT 9 — Negotiation Counter-offers (sección 15)
14. **Pull-and-push real**: AI contesta con counter-terms hasta convergencia o ruptura.
15. Studio reputation movible por contract fairness.

---

## ✨ Mi recomendación final

Tienes razón en celebrar — **v7 NO es una versión peor de Box Office Sim, es un híbrido que ya superó al original en streaming, relationships, plot arcs y awards niche**. Lo que falta NO es polish, son **3 sistemas grandes ausentes** (Cinemas, Merch, External IP) y **1 refactor crítico** (Talent skills granulares).

Si solo te diera 2 prioridades absolutas por bang-for-buck:

1. 🔥 **Sprint 1 entero (quick wins del amigo)** — limpiar las 7 issues abiertas en 1 sesión te deja listo para mostrar al user.
2. 🔥 **Sprint 2 (Talent skills granulares)** — esto solo transforma el feeling del juego al nivel BOS. Es el cambio MÁS alto-impacto del roadmap.

Después, abrir frente con Marketing channels (Sprint 3) o Cinemas (Sprint 4) — ambos son 1–2 días de trabajo cada uno y desbloquean mucha estrategia.

**Listo para arrancar Sprint 1 en cuanto me digas. ¿Quieres que ejecute los 8 quick wins del Sprint 1 ahora? (~1 sesión, todo testeable inmediatamente)**

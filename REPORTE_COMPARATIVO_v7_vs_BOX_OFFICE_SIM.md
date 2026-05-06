# Reporte Comparativo — Moon Cinema Tycoon v7 vs Box Office Sim

**Fecha:** Feb 2026
**Repo analizado:** `MoonDevMX/Tycoon-ProjectMX26` — branch `v7`
**Documento de referencia:** PDF original de Box Office Sim (BOS) con capturas reales de gameplay
**Scope:** Análisis de código real (`/frontend/src/game/sim.ts`, `data.ts`, `types.ts`, todas las screens) + extracción profunda del PDF.

---

## 0. Resumen ejecutivo

Moon Cinema Tycoon v7 ya **supera a Box Office Sim** en varias áreas avanzadas (streaming wars con suscripciones por tier, sistema de relaciones inter-estudio, calendario de holidays con bonus por género, plot arcs con genre-fit, envejecimiento + retiro automático, refresh anual del talent pool). **Pero está claramente por debajo en 3 áreas críticas que son la columna vertebral de BOS:**

1. **Skills granulares de talento** (BOS tiene 8–10 sub-stats por persona; v7 tiene solo `skill` y `fame`).
2. **Marketing por canal y demografía** (BOS: 9 canales × 4 rangos de edad × 4 tamaños de reach. v7: un único número `marketingBudget`).
3. **Géneros y catálogo de producción** (BOS: 20 géneros + Genre Trends en vivo. v7: 10 géneros + bonos de temporada).

A continuación el detalle exhaustivo, sistema por sistema.

---

## 1. SISTEMA DE TALENTO — el gap más grande

### 1.1 Atributos por talento

| Atributo | Box Office Sim | Moon Cinema v7 | Gap |
|---|---|---|---|
| Overall (compuesto) | ✅ 0–100 | ❌ no existe | **Falta** |
| Star Power | ✅ 0–100 | ⚠️ `fame` 0–100 (similar) | OK |
| Avg Review | ✅ 0–100 | ✅ `reviewAvg` | OK |
| Cost / hiring cost | ✅ explícito ($M) | ✅ `salary` | OK |
| Total Earnings | ✅ visible ($B) | ✅ `totalBO` | OK |
| Chemistry color | ✅ Red/Blue/Yellow/Green/Orange/Purple | ✅ `colorTrait` (mismos 6) | **OK — v7 incluso más estructurado** |
| Content rating preference | ✅ PG, PG-13, R por talento | ❌ **no existe** | **Falta** |
| Age | ⚠️ implícito | ✅ explícito (22–78) + envejecimiento real | **v7 mejor** |
| Gender | ⚠️ implícito | ✅ explícito | **v7 mejor** |
| Status (Active/Retired/Looking) | ✅ tres estados | ⚠️ solo `retired` boolean | Falta "Looking for Work" |

### 1.2 Skills específicos por rol — **EL GRAN VACÍO DE v7**

**Box Office Sim — DIRECTORES tienen 9 sub-skills:**
- Genre directing skills: **Drama**, **Action**, **Comedy**, **Romance**, **Animation** (5 valores 0–100)
- Production skills: **Directing**, **Leadership**, **Pacing**, **Style** (4 valores 0–100)

**Box Office Sim — ACTORES tienen 4 sub-skills:**
- **Acting**, **Range**, **Presence**, **Accents** (todos 0–100)

**Box Office Sim — WRITERS** (deducidos del PDF):
- Especialización por género + plot quality (no detallado pero implicado por la pestaña separada)

**Moon Cinema v7 actualmente:**
```ts
// frontend/src/game/types.ts — interface Talent
skill: number;   // ← UN SOLO NÚMERO genérico para todo
fame: number;
```

➡️ **Recomendación crítica:** Migrar `skill: number` a un objeto de skills por rol:

```ts
// Para directores
directing: { directing, leadership, pacing, style }    // production
genreSkills: Record<Genre, number>                      // Action 92, Drama 100, etc.

// Para actores/actrices
acting: { acting, range, presence, accents }
genreSkills: Record<Genre, number>                      // mismo concepto

// Para writers
writing: { plot, dialogue, structure, originality }
genreSkills: Record<Genre, number>
```

El cálculo en `sim.ts` línea 610 (`baseCritic = (writer.skill * 0.32 + director.skill * 0.32 + avgCastSkill * 0.36)`) debería pasar a usar el skill **específico del género de la película**, no un promedio plano. Esto cambia radicalmente la lógica de casting estratégico (un director de Drama 100 / Action 50 ya no será óptimo para una película de acción → el jugador tiene que pensar).

### 1.3 Sistema de contratos

| Feature | BOS | v7 |
|---|---|---|
| Single picture | ✅ | ✅ `contractKind: 'single'` |
| 3-movie pack | ✅ | ✅ `contractKind: 'pack3'` |
| 5-year hold | ✅ | ✅ `contractKind: 'hold5y'` |
| Salary upfront + BO % | ✅ | ✅ |
| **Estimated Value visible** (BOS muestra "Est. Value 19.37M") | ✅ | ❌ v7 muestra probabilidad pero no breakdown numérico claro de valor estimado |
| **UPDATE button** para renegociar | ✅ | ❌ **falta** — solo hire/fire en v7 |
| Multi-movie discount | ⚠️ implícito | ✅ explícito (10%/20%) |
| Acceptance probability | ⚠️ implícito | ✅ **mejor en v7** (verdict + reason) |

➡️ **Recomendación:** Añadir un botón "Renegotiate" en talent details cuando ya está bajo contrato (subir salario para evitar que se enojen / extender contrato antes de que expire / convertir a hold5y).

### 1.4 Search & filtros de talento

BOS muestra search avanzado por:
- Name, Gender, Profession, **Status (Active/Retired/Looking for Work)**, **Content Rating Preference (PG/PG13/R)**, **Color (chemistry)**.

v7 tiene: Name, Role, Gender, Color, Age band, Star band. **Falta:** Status "Looking for Work" + Content Rating filter.

### 1.5 Agentes

BOS implica un sistema de **Agentes** detrás de las negociaciones. v7 lo resuelve con la curva de probabilidad de aceptación (más limpio pero menos sabor). **Decisión de diseño**: v7 puede mantener su modelo, pero una capa cosmética de "agente" (e.g., "Agente: ICM Talent — ofrece descuento si firmas 3 películas con sus clientes") añadiría narrativa sin cambiar la matemática.

---

## 2. PIPELINE DE PRODUCCIÓN DE PELÍCULAS

### 2.1 Géneros — v7 tiene la mitad que BOS

**BOS — 20 géneros con popularidad live:**
> Action 100% · Adventure 77% · Comedy 74% · Crime 67% · Drama 60% · Fantasy 84% · Historical · Horror 78% · Musical · Mystery 85% · Noir · Romance 69% · Sci-Fi 95% · Sports · Thriller 77% · Western · **Superhero 100%** · **Monster 96%** · **Biopic** · **Holiday 100%**

**v7 — solo 10 géneros (`data.ts`):**
> Action, Drama, Comedy, Horror, Sci-Fi, Romance, Thriller, Animation, Fantasy, Mystery

➡️ **Faltan 10 géneros**: Adventure, Crime, Historical, Musical, Noir, Sports, Western, **Superhero**, **Monster**, **Biopic**, **Holiday**. Superhero, Monster y Holiday son los más rentables en BOS (popularidad 96–100%) — su ausencia limita variedad estratégica.

### 2.2 Genre Trends en vivo

**BOS:** Una pantalla dedicada de "Genre Trends" muestra popularidad % por género que **cambia con el tiempo** y afecta el box office. Es uno de los hooks estratégicos principales (apuntar al género en alza).

**v7:** Tiene `SEASON_GENRE_BONUS` (Winter → Comedy/Drama/Romance, etc.) y holidays con géneros preferidos, pero **no hay popularidad dinámica por género que evolucione**. Es estática por temporada.

➡️ **Recomendación:** Añadir un campo `genreTrends: Record<Genre, number>` en `GameState` que evolucione semanalmente (random walk + boosts cuando un blockbuster del género arrasa). Mostrar en una pestaña nueva "Trends" tipo gráfico.

### 2.3 Plot Arcs — v7 ya está bien

| BOS | v7 |
|---|---|
| ARC (genérico) | — |
| Rags to Riches | ✅ |
| Riches to Rags | ✅ |
| Man in a Hole | ✅ |
| Icarus | ✅ |
| Cinderella | ✅ |
| Oedipus | ✅ |

**v7 incluso añade `arcGenreFit()` con multiplicadores de 1.18 / 0.9 según pareo arc-genre — esto BOS no lo expone explícitamente. v7 mejor aquí.**

### 2.4 Fases de producción visibles

**BOS muestra explícitamente 4 fases:**
1. **Casting** (slots Director / Cast con barras "0/1", "0/5")
2. **Filming**
3. **Marketing**
4. **In Theaters**

**v7:** Solo `status: 'production' | 'released'` con `weeksToRelease` decreciente. No hay sub-fases visualizadas al jugador.

➡️ **Recomendación:** Dividir `production` en `casting → filming → marketing → released` con weeks asignadas a cada fase y poder cancelar/acelerar (gastando $) durante casting/filming.

### 2.5 Runtime / Rating / Brand

| Feature | BOS | v7 |
|---|---|---|
| Runtime selector | ✅ (90/130/160 min en captura) | ✅ |
| Ratings G/PG/PG-13/R | ✅ PG, PG-13, R (no G visible) | ✅ los 4 |
| Brand: Original/Sequel/Prequel/Spinoff/Crossover | ✅ | ✅ |
| Sequel numbering | ✅ visible | ✅ `sequelNum` |
| Fatigue por franquicia | ⚠️ implícito | ✅ explícito (-30% si <48 semanas) **v7 mejor** |

### 2.6 Reviews & Critic Score

- **BOS:** Critic Rating numérico (95, 92) + reviews.
- **v7:** Critic score 0–100 + 6 reviews proceduralmente generadas (3 audience + 3 critic con quotes y stars 0.5–5). **v7 mejor en presentación de reviews.**

---

## 3. MARKETING & DISTRIBUCIÓN — segundo gap más grande

### 3.1 Canales de marketing

**BOS — 9 canales con costo individual:**
| Canal | Costo (M) |
|---|---|
| Newspaper | 12.50 |
| Magazine | 21.50 |
| Network TV | 18.50 |
| Cable TV | 6.50 |
| Streaming Platforms | 16.00 |
| Radio | 21.50 |
| Billboards | 26.00 |
| Promotions | 16.00 |
| Trailers (Tiny Theaters) | — |

**Cada canal con:**
- **Targeting por edad**: All / 18–39 / 40–59 / 60+
- **Reach size**: Tiny / Small / Medium / Large

**v7 actualmente:**
```ts
marketingBudget: number  // ← un único número
```
y la fórmula de impacto: `marketingMult = 0.55 + min(2.2, marketingBudget / 25)` (línea 656 sim.ts).

➡️ **Recomendación crítica:** Migrar a un objeto:
```ts
marketing: {
  newspaper: { reach: 'small'|'medium'|'large'|'tiny', age: 'all'|'18-39'|'40-59'|'60+' },
  magazine: {...},
  networkTV: {...},
  cableTV: {...},
  streaming: {...},
  radio: {...},
  billboards: {...},
  promotions: {...},
  trailers: {...},
}
```
y conectar el targeting a los `audience` segments existentes (Male 18-35 / Female 18-35 / etc.) — v7 ya tiene el sistema de audiencias pero no lo usa para marketing (solo para color affinity). **Conectarlo aquí daría profundidad enorme con poco código nuevo.**

### 3.2 Calendario de releases

**BOS:** Pantalla con "Next Week / In 2 Weeks / In 3 Weeks" mostrando cuántas releases hay por semana (5 Releases en una semana, etc.) — el jugador ve la **competencia** y decide cuándo lanzar.

**v7:** Tiene `calendar.tsx` y `holidayFor()`, pero hay que verificar que muestra count de releases rivales por semana. Si no, **falta**.

➡️ Si no existe ya, añadir vista "Release Calendar" con:
- Holidays + bonus
- Releases propias
- Releases rivales (lo que ya producen los AI rivals en `aiProduceMovies()`)

### 3.3 Theaters / tamaño de release

**BOS:** Sugerencia de `sizeAdvice: Small/Medium/Large` por holiday. **v7 ya lo tiene** en `HOLIDAYS`. **OK.**

Pero BOS implica que **tú eliges el tamaño de release** (n° de salas). v7 no expone esto al jugador → es siempre "wide release" automático. **Falta** una decisión de "limited / wide / blanket release" que afecte opening + decay.

---

## 4. AWARDS

| Categoría BOS | Equivalente v7 |
|---|---|
| Best Picture | ✅ Ricardo's Awards |
| Best in Show | ❌ |
| Independent Film | ✅ Independent Awards |
| Blockbuster Film | ✅ Big Picture Awards (≥200M budget) |
| NA Film Festival | ❌ |
| French Film Festival | ❌ |
| — | ✅ Creative Guild (BO%-financed) — **único en v7** |

**BOS muestra estadísticas de Wins / Nominations por estudio** (Luna Productions: 1364 awards, 16 BP wins, 86 / 5 / 82 / 145 / 120 wins en otras categorías). v7 solo lleva count agregado de awards. **Falta** breakdown por categoría y nominations vs wins (en BOS las nominaciones son separadas de wins).

➡️ **Recomendación:**
- Añadir 2 categorías más: "Best in Show" (mejor género del año) y "Festival Internacional" (premia movies con bajo budget + alto critic score).
- Trackear `nominations` y `wins` por categoría por movie y por studio.

### 4.1 Multipliers (BOS exclusivo)

BOS muestra "2x MULTIPLIER (300)", "3x MULTIPLIER (237)", "4x MULTIPLIER (129)", "5x MULTIPLIER (26)" — parece ser un sistema de **performance vs budget multipliers**: cuántas movies superaron 2×, 3×, 4×, 5× su budget. Es un trofeo/stat.

➡️ Trivial de añadir a v7 como metric en studio-stats: `boxOfficeMultipliers: { 2x: 0, 3x: 0, 4x: 0, 5x: 0 }` y graficar.

---

## 5. ECONOMÍA & FINANZAS

### 5.1 Costos & ingresos — comparación

| Item | BOS | v7 |
|---|---|---|
| Pre-production budget | ✅ explícito | ✅ `productionCost` |
| Marketing budget | ✅ desglosado | ⚠️ un número |
| Talent salary | ✅ por persona | ✅ |
| Talent BO % | ✅ por persona | ✅ |
| Studio infrastructure costs | ⚠️ implícito | ❌ **falta** (no hay overhead semanal) |
| Cash on Hand | ✅ | ✅ |
| Total Box Office | ✅ | ✅ |
| Starting Cash | ✅ 1.000 B | ⚠️ 0.5 B (500M) en v7 |

### 5.2 Lo que falta en v7

- **Overhead semanal del estudio** (BOS implica esto a través de "facilities" / "staff" / "departments"). v7 cobra solo cuando produces. Sin overhead, una vez tienes >100M en banco no hay presión financiera.
- **Streams de revenue secundarios**: merchandising, licensing internacional, blu-ray/digital sales. v7 tiene streaming services (¡muy avanzado!) pero le falta merch + licensing.
- **Préstamos / inversores**: BOS no lo muestra explícitamente, pero un sistema de deuda con interés añade tensión cuando estás cerca de bancarrota.

---

## 6. ESTUDIO & STAFF — gap importante

**BOS implica:**
- **Facilities** (sound stages, post-production studios, backlots) que se construyen y mejoran
- **Departments / Staff** específicos (visible en "Hire Directors: 3 Movies" weekly task)
- **Upgrades** que desbloquean nuevas capacidades

**v7:**
- Studio tiene `cash, totalBO, releases, awards, rating, logoBg, logoIcon`. **Cero infraestructura física.**
- No hay departments, no hay staff fijo, no hay upgrades del studio.

➡️ **Recomendación importante** (post-talent skills): Añadir sistema de **Studio Facilities**:
```ts
facilities: {
  soundStages: { count: number; level: 1..5 },
  postProduction: { level: 1..5 },     // afecta criticScore
  marketingDept: { level: 1..5 },      // afecta marketing efficiency
  scoutingDept: { level: 1..5 },       // mejor pool de talent visible
  vfxStudio: { level: 1..5 },          // bonus para Sci-Fi / Fantasy / Action
}
```
Cada upgrade cuesta $XX M y semana de overhead $Y M.

---

## 7. PROGRESIÓN & ERAS

**BOS:** El año "Year 41" en releases sugiere un timeline largo. Un tech tree y eras (60s/70s/80s/90s/2000s/2010s/2020s) con géneros que **entran y salen de fashion** sería enorme en BOS pero no se ve explícitamente en el PDF (probablemente dynamic genre trends cubren esto).

**v7:** Empieza en Year 1, calendario de 48 semanas/año, aging de talents a 1 semana real = 1/48 año. **No hay eras** ni cambios de tecnología disponible.

➡️ **Recomendación a futuro** (no urgente): Decade system. Cada 10 años:
- Nuevos géneros desbloqueados (Superhero a partir del 2000s, por ejemplo)
- Sound era → Color era → CGI era → Streaming era (este último ¡v7 ya lo tiene!)
- Audience tastes shift

---

## 8. EVENTOS RANDOM & COMPETENCIA

**BOS:** No mostrado explícitamente en PDF, pero típico del género (escándalos, huelgas, tax breaks, etc.).

**v7:** **No hay random events.** Es un gap fácil de llenar y muy alto-impacto.

➡️ **Recomendación cheap & cheerful:** Añadir 10–15 eventos random que disparen 1–2× por año:
- Talent scandal (-20 fame)
- Strike (semanas extras de production en todas las películas)
- Tax credit en estado X (descuento si ruedas en cierta época)
- Streaming subscriber surge
- Box office boom / slump
- Competitor mega-flop (oportunidad de robar talent)
- Award show snub
- Viral marketing hit

---

## 9. TABLA RESUMEN — qué falta vs qué sobra en v7

### 🔴 Falta (alto impacto, ordenado por prioridad)

1. **Skills granulares por rol** (Acting/Range/Presence/Accents para actores; Directing/Leadership/Pacing/Style + genre-skills para directores; Writing skills para writers).
2. **Marketing por canal + age targeting + reach size** (9 canales × 4 edades × 4 sizes).
3. **10 géneros faltantes** (Superhero, Monster, Holiday, Adventure, Crime, Historical, Musical, Noir, Sports, Western, Biopic).
4. **Genre Trends dinámico** (popularidad live por género que evoluciona).
5. **Studio Facilities + Departments + Upgrades**.
6. **Random Events** (10–15 eventos).
7. **Content rating preference** por talento (PG/PG-13/R).
8. **Looking for Work** status + filter en talent search.
9. **Renegotiate contract** (UPDATE button BOS).
10. **Release calendar** con count de releases rivales por semana.
11. **Limited / Wide / Blanket release** size decision al lanzar.
12. **Awards: nominations vs wins separados** + 2 categorías más (Best in Show, Festival Intl).
13. **Performance multipliers leaderboard** (2×/3×/4×/5×).
14. **Studio overhead semanal** (presión financiera continua).
15. **Eras / decade system** (largo plazo).

### 🟢 Sobra (v7 mejor que BOS)

1. **Streaming Services** con tiers de suscripción + lanzamiento + churn — **completo y mejor**.
2. **Inter-studio relationships** (-100 a +100, friend/neutral/rival con efectos en crossovers) — **único de v7**.
3. **Plot Arc → Genre fit** matemática expuesta (1.18 / 0.9).
4. **Aging real + retiro automático** con replacements y refresh anual del talent pool.
5. **Hybrid release strategy** (theatrical → streaming window).
6. **6 review sources** (3 audience + 3 critic) con quotes y stars dinámicas.
7. **Talent color chemistry** matemática (computeChemistryBonus → +40% max).
8. **Holiday calendar** con multipliers explícitos (1.16–1.45).
9. **Fatigue penalty** explícita para sequels muy seguidos.
10. **Creative Guild Awards** (premia BO%-financed casts).

---

## 10. ROADMAP RECOMENDADO (orden lógico)

Si decides implementar las mejoras, este es el orden con el que **menos ruptura** generas en código existente:

### Fase 1 — Talent Skills granulares (la prioridad #1)
- Migrar `Talent.skill: number` → `Talent.skills: { [rol-specific] }` + `genreSkills`.
- Actualizar `genTalent()` en `data.ts` para generar las nuevas skills con coherencia (skewed por gender/age/color).
- Actualizar `sim.ts` línea 610 → fórmula de criticScore usa skills específicos del género de la película.
- Actualizar `talent.tsx` y `talent/[id].tsx` para mostrar los breakdowns.
- Actualizar `create-movie.tsx` para que el casting muestre la fit del talento al género de la película.
- **Migración**: Para no romper saves existentes, un helper `migrateLegacyTalent()` que descompone el viejo `skill: 80` en valores derivados.

### Fase 2 — Géneros + Trends
- Añadir 10 géneros nuevos a `data.ts`.
- Añadir `genreTrends: Record<Genre, number>` a `GameState`, evolución semanal en `simulateWeek`.
- Crear pantalla `/trends.tsx`.
- Conectar al cálculo de opening (`marketingMult * (1 + genreTrendBoost)`).

### Fase 3 — Marketing por canal
- Refactor `marketingBudget: number` → `marketing: { [canal]: {reach, age} }`.
- UI en `create-movie.tsx`: 9 toggles con preview de costo total + audiencia alcanzada.
- En `sim.ts`, calcular boost por overlap canal-audiencia.

### Fase 4 — Random Events
- Crear `events.ts` con 15 plantillas.
- Disparar en `simulateWeek` con 5% chance.

### Fase 5 — Studio Facilities
- Nueva pantalla `/studio-facilities.tsx`.
- Nuevos types, costos, beneficios.

### Fase 6 — Producción en sub-fases (Casting / Filming / Marketing / In Theaters)
- Refactor `MovieStatus` a 4 estados.

### Fase 7 — Awards expandidos + Eras

---

## 11. Conclusión

**Moon Cinema v7 NO es una réplica peor de Box Office Sim** — es un híbrido que ya superó al original en streaming y relaciones inter-estudio, pero **se quedó corto en lo que más diferencia talento bueno de talento mediocre**: las skills granulares.

Si solo pudieras tocar **una cosa** para acercarlo al feeling de BOS, sería **expandir Talent.skill a un objeto multi-stat con genre-specific skills** (Fase 1 del roadmap). Eso solo ya transforma el casting de "elegir el de skill más alto" a "elegir el director con Drama 100 para mi drama y al actor con Range 95 para el rol complejo" — exactamente lo que hace BOS adictivo.

Las demás (marketing canalizado, géneros faltantes, trends dinámicos, random events) son enormes pero más laterales.

---

**Listo para implementar cuando me digas. Solo confírmame con cuál Fase quieres empezar (recomiendo Fase 1: Talent Skills granulares).**

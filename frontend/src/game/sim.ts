import { GameState, Movie, Studio, Talent, Franchise, AudienceSegment, ColorTrait, DealType, Role } from './types';
import { GENRE_ICON, RIVAL_NAMES, STUDIO_LOGOS, arcGenreFit, computeChemistryBonus, contractTerms, dealTerms, generateReviews, genFranchiseName, genPlot, genTalent, genTitleSubtitle, holidayFor, pick, randInt, uid, GENRES, WEEKS_PER_YEAR, COLORS, relKey, nudgeRelInPlace } from './data';

// Per-color, per-role talent counts (yields ~100 per color, ~600 total)
const ROLE_COUNTS_PER_COLOR: Record<Role, number> = {
  writer: 16,
  director: 16,
  lead_actor: 17,
  lead_actress: 17,
  support_actor: 17,
  support_actress: 17,
};

function generateBalancedTalentPool(): Talent[] {
  const pool: Talent[] = [];
  COLORS.forEach(color => {
    (Object.keys(ROLE_COUNTS_PER_COLOR) as Role[]).forEach(role => {
      const n = ROLE_COUNTS_PER_COLOR[role];
      for (let i = 0; i < n; i++) {
        // Age cohorts: 30% young (22-32), 50% mid (33-55), 20% veteran (56-72)
        const r = Math.random();
        let ageMin: number, ageMax: number;
        if (r < 0.3) { ageMin = 22; ageMax = 32; }
        else if (r < 0.8) { ageMin = 33; ageMax = 55; }
        else { ageMin = 56; ageMax = 72; }
        // Skill skews by age (veterans tend to be more skilled, top stars exist at all ages)
        const baseSkill = ageMax > 55 ? 65 : ageMax > 32 ? 58 : 52;
        pool.push(genTalent(role, { ageMin, ageMax, color, skillMin: baseSkill, skillMax: 95 }) as Talent);
      }
    });
  });
  return pool;
}

function buildInitialRelationships(allStudioIds: string[]): Record<string, number> {
  const rels: Record<string, number> = {};
  for (let i = 0; i < allStudioIds.length; i++) {
    for (let j = i + 1; j < allStudioIds.length; j++) {
      // Start near neutral with light spread
      rels[relKey(allStudioIds[i], allStudioIds[j])] = randInt(-12, 12);
    }
  }
  return rels;
}

export function newGame(playerName: string, logoIdx: number): GameState {
  const player: Studio = {
    id: uid('s_'),
    name: playerName || 'Luna Productions',
    logoBg: STUDIO_LOGOS[logoIdx % STUDIO_LOGOS.length].bg,
    logoIcon: STUDIO_LOGOS[logoIdx % STUDIO_LOGOS.length].icon,
    cash: 0.5, totalBO: 0, releases: 0, awards: 0, rating: 1, isPlayer: true,
  };

  // 14 distinct AI studios → 15 total with the player.
  const rivals: Studio[] = RIVAL_NAMES.slice(0, 14).map((n, i) => {
    // Skip whichever logo the player picked when assigning rival logos so it stays distinctive.
    const playerLogo = logoIdx % STUDIO_LOGOS.length;
    let li = (i + 1) % STUDIO_LOGOS.length;
    if (li === playerLogo) li = (li + 1) % STUDIO_LOGOS.length;
    const logo = STUDIO_LOGOS[li];
    return {
      id: uid('s_'), name: n, logoBg: logo.bg, logoIcon: logo.icon,
      cash: randInt(50, 300), totalBO: randInt(80, 400),
      releases: randInt(40, 220), awards: randInt(60, 800),
      rating: randInt(2, 5), isPlayer: false,
    };
  });

  // Balanced talent pool: ~100 per color, ~600 total, mix of ages and genders.
  const talents: Talent[] = generateBalancedTalentPool();

  const franchises: Franchise[] = [];
  rivals.forEach(r => {
    const n = randInt(2, 4);
    for (let i = 0; i < n; i++) {
      const g = pick(GENRES);
      franchises.push({
        id: uid('f_'), name: genFranchiseName(), studioId: r.id,
        movieIds: [], popularity: randInt(40, 90),
        iconKey: GENRE_ICON[g].icon, iconBg: GENRE_ICON[g].bg,
        lastReleasedWeek: 0, lastReleasedYear: 0,
      });
    }
  });

  // Audience segments — population demographics with color preferences
  const audience: AudienceSegment[] = [
    { label: 'Male 18-35',   share: 0.22, preferredColor: 'red',    preferredGenres: ['Action', 'Sci-Fi', 'Thriller'] },
    { label: 'Female 18-35', share: 0.22, preferredColor: 'yellow', preferredGenres: ['Romance', 'Drama', 'Comedy'] },
    { label: 'Male 36-55',   share: 0.18, preferredColor: 'blue',   preferredGenres: ['Thriller', 'Drama', 'Mystery'] },
    { label: 'Female 36-55', share: 0.18, preferredColor: 'purple', preferredGenres: ['Drama', 'Mystery', 'Fantasy'] },
    { label: 'Family',       share: 0.20, preferredColor: 'green',  preferredGenres: ['Animation', 'Fantasy', 'Comedy'] },
  ];

  const allStudioIds = [player.id, ...rivals.map(r => r.id)];
  const relationships = buildInitialRelationships(allStudioIds);

  return {
    initialized: true, week: 1, year: 1, player, rivals,
    movies: [], talents, franchises, audience, relationships,
    newsLog: [{ week: 1, year: 1, text: `${player.name} opens its doors. The lights are on across 15 studios industry-wide.` }],
  };
}

// REMOVED audience-color logic — chemistry is now talent-to-talent, computed per release in simulateWeek.

export interface CreateMovieArgs {
  title?: string;
  franchiseName?: string;
  type: Movie['type']; genre: Movie['genre']; plotArc: Movie['plotArc'];
  rating: Movie['rating']; runtime: number; brand: Movie['brand'];
  franchiseId?: string; parentMovieId?: string; crossoverFranchiseIds?: string[];
  writerId: string; directorId: string;
  cast: { talentId: string; role: Movie['cast'][number]['role']; dealType: DealType; contractKind?: import('./types').ContractKind }[];
  marketingBudget: number;
}

export function createMovie(state: GameState, args: CreateMovieArgs): { state: GameState; movie?: Movie; error?: string } {
  const { player, talents } = state;
  const writer = talents.find(t => t.id === args.writerId);
  const director = talents.find(t => t.id === args.directorId);
  if (!writer || !director) return { state, error: 'Writer or director missing' };
  if (writer.retired || director.retired) return { state, error: 'Crew member is retired' };

  // Compute cast deal terms — apply contract multiplier to salary
  const enrichedCast = args.cast.map(c => {
    const t = talents.find(tt => tt.id === c.talentId);
    if (!t) return null;
    if (t.retired) return null;
    const terms = dealTerms(t.salary, c.dealType);
    const ck = c.contractKind || 'single';
    const cm = contractTerms(ck).multiplier;
    return { talentId: c.talentId, role: c.role, dealType: c.dealType, contractKind: ck, salary: +(terms.salary * cm).toFixed(2), boPercent: terms.boPercent };
  }).filter(Boolean) as Movie['cast'];
  if (enrichedCast.length !== args.cast.length) return { state, error: 'A cast member is no longer available (retired)' };

  const writerSalary = writer.salary;
  const directorSalary = director.salary;
  const castSalaries = enrichedCast.reduce((a, b) => a + b.salary, 0);
  const salaries = writerSalary + directorSalary + castSalaries;
  const runtimeFactor = args.runtime / 120;
  const productionCost = +(salaries * runtimeFactor + 8).toFixed(2);
  const totalBudget = +(productionCost + args.marketingBudget).toFixed(2);
  const totalBudgetB = totalBudget / 1000;
  if (player.cash < totalBudgetB) return { state, error: `Not enough cash. Need ${totalBudget.toFixed(1)}M (have ${(player.cash * 1000).toFixed(1)}M)` };

  let franchiseId = args.franchiseId;
  let franchiseName: string | undefined;
  let sequelNum = 1;
  if (args.brand === 'Original') {
    const fname = (args.franchiseName?.trim()) || genFranchiseName();
    const newFr: Franchise = {
      id: uid('f_'), name: fname, studioId: player.id, movieIds: [],
      popularity: 30, iconKey: GENRE_ICON[args.genre].icon, iconBg: GENRE_ICON[args.genre].bg,
      lastReleasedWeek: 0, lastReleasedYear: 0,
    };
    state = { ...state, franchises: [...state.franchises, newFr] };
    franchiseId = newFr.id; franchiseName = fname;
  } else {
    const fr = state.franchises.find(f => f.id === franchiseId);
    if (!fr) return { state, error: 'Franchise not found' };
    franchiseName = fr.name;
    sequelNum = (fr.movieIds.filter(mid => state.movies.find(m => m.id === mid && m.studioId === player.id)).length || 0) + 1;
  }

  const title = (args.title?.trim()) || genTitleSubtitle(franchiseName!, args.brand, sequelNum);
  const movie: Movie = {
    id: uid('m_'), title, type: args.type, genre: args.genre, plotArc: args.plotArc,
    rating: args.rating, runtime: args.runtime, brand: args.brand,
    franchiseId, parentMovieId: args.parentMovieId, crossoverFranchiseIds: args.crossoverFranchiseIds,
    studioId: player.id, writerId: args.writerId, directorId: args.directorId,
    cast: enrichedCast, budget: productionCost, marketingBudget: args.marketingBudget,
    weeksToRelease: Math.max(2, Math.round(args.runtime / 30) + 2),
    status: 'production', criticScore: 0, boxOffice: 0, weeklyBO: [],
    releaseWeek: 0, releaseYear: 0,
    iconKey: GENRE_ICON[args.genre].icon, iconBg: GENRE_ICON[args.genre].bg,
    awards: 0, plot: genPlot(),
    fatiguePenalty: 0, chemistryBonus: 0, holidayBonus: 0,
  };

  const updatedPlayer = { ...player, cash: +(player.cash - totalBudgetB).toFixed(3) };
  const updatedFranchises = state.franchises.map(f => f.id === franchiseId ? { ...f, movieIds: [...f.movieIds, movie.id] } : f);
  return { state: { ...state, player: updatedPlayer, movies: [...state.movies, movie], franchises: updatedFranchises }, movie };
}

function ageAndRetireTalents(talents: Talent[], weeks: number): { talents: Talent[]; retired: Talent[]; replacements: Talent[] } {
  const retired: Talent[] = []; const replacements: Talent[] = [];
  const updated = talents.map(t => {
    if (t.retired) return t;
    // Age advances by weeks/48 years
    const newAge = +(t.age + weeks / WEEKS_PER_YEAR).toFixed(2);
    let willRetire = false;
    if (newAge >= 70) {
      // chance of retirement increases each year past 70
      const chance = Math.min(0.9, (newAge - 69) * 0.18) * (weeks / WEEKS_PER_YEAR);
      if (Math.random() < chance || newAge >= 80) willRetire = true;
    }
    if (willRetire) {
      const replacement = genTalent(t.role, { ageMin: 24, ageMax: 32 });
      retired.push({ ...t, age: newAge, retired: true });
      replacements.push(replacement);
      return { ...t, age: newAge, retired: true };
    }
    return { ...t, age: newAge };
  });
  return { talents: [...updated, ...replacements], retired, replacements };
}

function aiProduceMovies(state: GameState, currentWeek: number, currentYear: number): { state: GameState; news: { week: number; year: number; text: string }[] } {
  const news: { week: number; year: number; text: string }[] = [];
  let movies = [...state.movies];
  let franchises = [...state.franchises];
  let rivals = [...state.rivals];

  rivals.forEach((r, ri) => {
    // Each rival has ~20% chance per week of starting a movie if they have <=4 in production
    const inProd = movies.filter(m => m.studioId === r.id && m.status === 'production').length;
    if (inProd >= 4) return;
    if (Math.random() > 0.16) return;
    const ownFranchises = franchises.filter(f => f.studioId === r.id);
    let franchiseId: string | undefined;
    let brand: Movie['brand'] = 'Original';
    if (ownFranchises.length && Math.random() < 0.6) {
      const fr = pick(ownFranchises);
      franchiseId = fr.id;
      brand = pick(['Sequel', 'Sequel', 'Prequel', 'Spinoff'] as Movie['brand'][]);
    }
    const genre = pick(GENRES);
    const runtime = randInt(95, 165);
    // Pick 4 random non-retired talents matching role
    const pool = state.talents.filter(t => !t.retired);
    const writer = pool.filter(t => t.role === 'writer')[Math.floor(Math.random() * pool.filter(t => t.role === 'writer').length)];
    const director = pool.filter(t => t.role === 'director')[Math.floor(Math.random() * pool.filter(t => t.role === 'director').length)];
    if (!writer || !director) return;
    const castRoles: Movie['cast'][number]['role'][] = ['lead_actor', 'lead_actress', 'support_actor', 'support_actress'];
    const cast = castRoles.map(role => {
      const opts = pool.filter(t => t.role === role);
      if (!opts.length) return null;
      const t = opts[Math.floor(Math.random() * opts.length)];
      const terms = dealTerms(t.salary, pick(['middle', 'studio_favored', 'middle']));
      return { talentId: t.id, role, dealType: 'middle' as DealType, contractKind: 'single' as const, salary: terms.salary, boPercent: terms.boPercent };
    }).filter(Boolean) as Movie['cast'];

    let franchiseName = '';
    if (franchiseId) {
      const fr = franchises.find(f => f.id === franchiseId)!;
      franchiseName = fr.name;
    } else {
      // create new franchise
      const fname = genFranchiseName();
      const newFr: Franchise = {
        id: uid('f_'), name: fname, studioId: r.id, movieIds: [],
        popularity: randInt(20, 50), iconKey: GENRE_ICON[genre].icon, iconBg: GENRE_ICON[genre].bg,
        lastReleasedWeek: 0, lastReleasedYear: 0,
      };
      franchises.push(newFr);
      franchiseId = newFr.id; franchiseName = fname;
    }
    const sequelNum = (franchises.find(f => f.id === franchiseId)?.movieIds.length || 0) + 1;
    const title = genTitleSubtitle(franchiseName, brand, sequelNum);
    const movie: Movie = {
      id: uid('m_'), title, type: genre as any, genre,
      plotArc: pick(['Man in a Hole', 'Icarus', 'Cinderella'] as any),
      rating: pick(['PG-13', 'PG', 'R'] as any), runtime, brand,
      franchiseId, studioId: r.id, writerId: writer.id, directorId: director.id,
      cast, budget: 50, marketingBudget: randInt(15, 60),
      weeksToRelease: Math.max(2, Math.round(runtime / 30) + 2),
      status: 'production', criticScore: 0, boxOffice: 0, weeklyBO: [],
      releaseWeek: 0, releaseYear: 0,
      iconKey: GENRE_ICON[genre].icon, iconBg: GENRE_ICON[genre].bg,
      awards: 0, plot: genPlot(),
      fatiguePenalty: 0, chemistryBonus: 0, holidayBonus: 0,
    };
    movies.push(movie);
    franchises = franchises.map(f => f.id === franchiseId ? { ...f, movieIds: [...f.movieIds, movie.id] } : f);
  });

  return { state: { ...state, movies, franchises, rivals }, news };
}

export function simulateWeek(state: GameState): GameState {
  let newWeek = state.week + 1;
  let newYear = state.year;
  if (newWeek > WEEKS_PER_YEAR) { newWeek = 1; newYear += 1; }

  const news: typeof state.newsLog = [];
  let movies = state.movies.map(m => ({ ...m, weeklyBO: [...m.weeklyBO] }));
  let player = { ...state.player };
  let franchises = state.franchises.map(f => ({ ...f }));
  let talents = state.talents.map(t => ({ ...t, growthLog: [...t.growthLog] }));
  const relationships: Record<string, number> = { ...(state.relationships || {}) };

  const holiday = holidayFor(newWeek);

  movies.forEach(m => {
    if (m.status === 'production') {
      m.weeksToRelease -= 1;
      if (m.weeksToRelease <= 0) {
        const writer = talents.find(t => t.id === m.writerId)!;
        const director = talents.find(t => t.id === m.directorId)!;
        const castT = m.cast.map(c => talents.find(t => t.id === c.talentId)!).filter(Boolean);
        const avgCastSkill = castT.length ? castT.reduce((a, b) => a + b.skill, 0) / castT.length : 60;
        const avgCastFame = castT.length ? castT.reduce((a, b) => a + b.fame, 0) / castT.length : 30;
        const fit = arcGenreFit(m.plotArc, m.genre);
        const runtimeFit = m.runtime >= 90 && m.runtime <= 170 ? 1 : 0.85;
        const baseCritic = (writer.skill * 0.32 + director.skill * 0.32 + avgCastSkill * 0.36) * fit * runtimeFit;
        m.criticScore = Math.max(20, Math.min(100, Math.round(baseCritic + (Math.random() * 14 - 7))));

        // Cast Chemistry — talent-to-talent color matching across writer + director + cast
        const chemColors = [writer.colorTrait, director.colorTrait, ...castT.map(t => t.colorTrait)].filter(Boolean) as ColorTrait[];
        const chemBonus = computeChemistryBonus(chemColors);
        m.chemistryBonus = +(chemBonus * 100).toFixed(1);
        m.colorBonus = m.chemistryBonus;

        // Franchise multipliers + fatigue
        const franchise = franchises.find(f => f.id === m.franchiseId);
        let franchiseMult = 1;
        if (franchise) {
          if (m.brand === 'Sequel') franchiseMult = 1 + (franchise.popularity / 100) * 0.7;
          if (m.brand === 'Prequel') franchiseMult = 1 + (franchise.popularity / 100) * 0.55;
          if (m.brand === 'Spinoff') franchiseMult = 1 + (franchise.popularity / 100) * 0.4;
          if (m.brand === 'Crossover') franchiseMult = 1 + (franchise.popularity / 100) * 0.85;
          // Fatigue: if franchise had a release within the past full year (48 weeks) and this is sequel/prequel
          if (m.brand !== 'Original' && franchise.lastReleasedYear > 0) {
            const weeksSince = (newYear - franchise.lastReleasedYear) * WEEKS_PER_YEAR + (newWeek - franchise.lastReleasedWeek);
            if (weeksSince < WEEKS_PER_YEAR) {
              const fatigue = 1 - (weeksSince / WEEKS_PER_YEAR);
              const penalty = 0.30 * fatigue;
              m.fatiguePenalty = +(penalty * 100).toFixed(1);
              franchiseMult *= (1 - penalty);
              m.criticScore = Math.max(15, Math.round(m.criticScore - 8 * fatigue));
            }
          }
        }
        if (m.crossoverFranchiseIds?.length) {
          m.crossoverFranchiseIds.forEach(fid => {
            const cf = franchises.find(f => f.id === fid);
            if (cf) franchiseMult += (cf.popularity / 100) * 0.35;
            // Relationship event — releasing studio collaborates with the franchise's owner
            if (cf && cf.studioId !== m.studioId) {
              const delta = m.criticScore >= 80 ? 8 : m.criticScore >= 65 ? 5 : m.criticScore >= 50 ? 2 : -3;
              nudgeRelInPlace(relationships, m.studioId, cf.studioId, delta);
            }
          });
        }
        // Holiday bonus
        let holidayMult = 1;
        if (holiday && (!holiday.genres || holiday.genres.includes(m.genre))) {
          holidayMult = holiday.mult;
          m.holidayBonus = +((holiday.mult - 1) * 100).toFixed(1);
        }
        const marketingMult = 0.55 + Math.min(2.2, m.marketingBudget / 25);
        const fameMult = 0.7 + (avgCastFame / 100) * 0.7;
        const criticMult = m.criticScore >= 90 ? 1.6 : m.criticScore >= 80 ? 1.3 : m.criticScore >= 70 ? 1.05 : m.criticScore >= 55 ? 0.8 : 0.5;
        const opening = (40 + Math.random() * 30) * marketingMult * fameMult * criticMult * franchiseMult * fit * (1 + chemBonus) * holidayMult;
        const openingB = +(opening / 1000).toFixed(4);
        m.weeklyBO.push(openingB);
        m.boxOffice = openingB;
        m.status = 'released';
        m.releaseWeek = newWeek; m.releaseYear = newYear;
        m.reviews = generateReviews(m.criticScore);

        // Studio gets BO minus cast BO percentages
        const castCutFraction = m.cast.reduce((a, c) => a + (c.boPercent || 0), 0) / 100;
        const studioCut = openingB * (1 - castCutFraction);
        // Cast members earn the BO cut
        m.cast.forEach(c => {
          const t = talents.find(tt => tt.id === c.talentId);
          if (t && c.boPercent) {
            // talent doesn't accumulate cash but it impacts studio cut
          }
        });

        // Update studio (player or rival)
        if (m.studioId === player.id) {
          player = { ...player, releases: player.releases + 1, totalBO: +(player.totalBO + openingB).toFixed(3), cash: +(player.cash + studioCut).toFixed(3) };
        }

        if (franchise) {
          franchise.lastReleasedWeek = newWeek; franchise.lastReleasedYear = newYear;
          const popDelta = m.criticScore >= 80 ? 6 : m.criticScore >= 65 ? 3 : -2;
          franchise.popularity = Math.max(5, Math.min(100, franchise.popularity + popDelta));
        }

        // Talent dynamic evolution
        [writer, director, ...castT].forEach(t => {
          const idx = talents.findIndex(tt => tt.id === t.id);
          if (idx < 0) return;
          const tt = talents[idx];
          const newCount = tt.movies + 1;
          tt.reviewAvg = +(((tt.reviewAvg * tt.movies) + m.criticScore) / newCount).toFixed(1);
          tt.totalBO = +(tt.totalBO + openingB).toFixed(3);
          tt.movies = newCount;
          // Fame growth/decline
          const fameDelta = m.criticScore >= 85 ? 4 : m.criticScore >= 70 ? 2 : m.criticScore >= 55 ? 0 : -2;
          tt.fame = Math.max(5, Math.min(100, tt.fame + fameDelta));
          // Skill grows slowly with experience and big hits
          if (m.criticScore >= 80) tt.skill = Math.min(100, tt.skill + 1);
          // Salary recalibrates upward with fame, especially in franchises
          const inFranchiseBoost = m.brand !== 'Original' ? 1.05 : 1.0;
          const targetSalary = (tt.role === 'writer' ? 4 : tt.role === 'director' ? 7 : 6) + (tt.skill - 55) * 0.18 + (tt.fame - 10) * 0.14;
          tt.salary = +Math.max(tt.salary, targetSalary * inFranchiseBoost).toFixed(2);
          tt.growthLog.push(fameDelta);
          if (tt.growthLog.length > 6) tt.growthLog.shift();
        });

        const studioName = m.studioId === player.id ? player.name : (state.rivals.find(r => r.id === m.studioId)?.name || 'A studio');
        const tags = [];
        if (m.fatiguePenalty > 0) tags.push(`-${m.fatiguePenalty.toFixed(0)}% fatigue`);
        if (m.holidayBonus > 0) tags.push(`+${m.holidayBonus.toFixed(0)}% ${holiday?.name}`);
        if (m.colorBonus > 5 || m.chemistryBonus > 5) tags.push(`+${(m.chemistryBonus || (m as any).colorBonus || 0).toFixed(0)}% chemistry`);
        news.push({ week: newWeek, year: newYear, text: `${studioName}: ${m.title} opens ${m.criticScore}/100, ${(openingB * 1000).toFixed(0)}M${tags.length ? ' (' + tags.join(', ') + ')' : ''}.` });
      }
    } else if (m.status === 'released') {
      const lastWk = m.weeklyBO[m.weeklyBO.length - 1] || 0;
      if (m.weeklyBO.length < 12 && lastWk > 0.001) {
        const decayed = +(lastWk * (0.42 + Math.random() * 0.18)).toFixed(4);
        m.weeklyBO.push(decayed);
        m.boxOffice = +(m.boxOffice + decayed).toFixed(4);
        const castCutFraction = m.cast.reduce((a, c) => a + (c.boPercent || 0), 0) / 100;
        const studioCut = decayed * (1 - castCutFraction);
        if (m.studioId === player.id) {
          player = { ...player, totalBO: +(player.totalBO + decayed).toFixed(3), cash: +(player.cash + studioCut).toFixed(3) };
        }
      }
    }
  });

  // Awards season (week 46): 4 award systems — Ricardo's (all), Big Picture (≥200M budget), Independent (<200M), Creative Guild (lowest capital, BO%-financed)
  if (newWeek === 46) {
    const yearMovies = movies.filter(mm => mm.releaseYear === newYear && mm.status === 'released');
    const giveTop = (pool: Movie[], poolName: string, weight: number) => {
      const top = [...pool].sort((a, b) => b.criticScore - a.criticScore).slice(0, 5);
      top.forEach((mm, idx) => {
        const a = idx === 0 ? Math.round(5 * weight) : idx === 1 ? Math.round(3 * weight) : idx === 2 ? 2 : 1;
        mm.awards += a;
        if (mm.studioId === player.id) player.awards += a;
        if (idx === 0) news.push({ week: newWeek, year: newYear, text: `${poolName}: ${mm.title} wins Best Picture (+${a}).` });
      });
    };
    giveTop(yearMovies, "Ricardo's Awards", 1);
    giveTop(yearMovies.filter(mm => mm.budget >= 200), 'Big Picture Awards', 1.2);
    giveTop(yearMovies.filter(mm => mm.budget < 200), 'Independent Awards', 0.9);
    giveTop(
      yearMovies.filter(mm => mm.cast.some(c => c.boPercent >= 6)),
      'Creative Guild Awards',
      0.8,
    );
  }

  // Annual talent pool refresh (week 1 of new year): top up each color back to ~100 active talents,
  // and add a guaranteed mix of young/mid/veteran new faces across all roles.
  if (newWeek === 1 && state.year !== newYear) {
    const roles: Talent['role'][] = ['writer', 'director', 'lead_actor', 'lead_actress', 'support_actor', 'support_actress'];
    // Top up per color
    let added = 0;
    COLORS.forEach(color => {
      const active = talents.filter(t => !t.retired && t.colorTrait === color).length;
      const deficit = 100 - active;
      if (deficit > 0) {
        for (let i = 0; i < deficit; i++) {
          const role = pick(roles);
          const r = Math.random();
          const ageMin = r < 0.5 ? 22 : r < 0.85 ? 30 : 45;
          const ageMax = r < 0.5 ? 30 : r < 0.85 ? 45 : 60;
          talents.push(genTalent(role, { ageMin, ageMax, color }) as Talent);
          added++;
        }
      }
    });
    // Always add 1 prime young + 1 mid per role for fresh-blood feel
    roles.forEach(r => {
      talents.push(genTalent(r, { ageMin: 22, ageMax: 30 }) as Talent);
      talents.push(genTalent(r, { ageMin: 35, ageMax: 50 }) as Talent);
      added += 2;
    });
    news.push({ week: newWeek, year: newYear, text: `New season: ${added} fresh names enter the industry across all colors.` });
  }

  // Aging & retirement (1 week of aging per simulated week)
  const aged = ageAndRetireTalents(talents, 1);
  talents = aged.talents;
  aged.retired.forEach(t => news.push({ week: newWeek, year: newYear, text: `${t.name} retires after ${t.movies} films. A new face emerges.` }));

  // AI rivals attempt to start new productions
  const aiResult = aiProduceMovies({ ...state, movies, franchises, talents, player }, newWeek, newYear);
  movies = aiResult.state.movies;
  franchises = aiResult.state.franchises;

  // Update player rating
  const stars = player.totalBO >= 200 ? 5 : player.totalBO >= 80 ? 4 : player.totalBO >= 30 ? 3 : player.totalBO >= 8 ? 2 : 1;
  player.rating = stars;

  return {
    ...state, week: newWeek, year: newYear, player, movies, talents, franchises, relationships,
    newsLog: [...news, ...state.newsLog].slice(0, 100),
  };
}

export function simulateMultiple(state: GameState, weeks: number): GameState {
  let s = state;
  for (let i = 0; i < weeks; i++) s = simulateWeek(s);
  return s;
}

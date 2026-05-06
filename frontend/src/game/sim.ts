import { GameState, Movie, Studio, Talent, Franchise, AudienceSegment, ColorTrait, DealType, Role, StreamingService, ReleaseStrategy, Genre } from './types';
import { GENRE_ICON, RIVAL_NAMES, STUDIO_LOGOS, arcGenreFit, computeChemistryBonus, contractTerms, dealTerms, generateReviews, genFranchiseName, genPlot, genTalent, genTitleSubtitle, holidayFor, pick, randInt, uid, GENRES, WEEKS_PER_YEAR, COLORS, relKey, nudgeRelInPlace, defaultTiers, genServiceName, recomputeStreamingSubs, effectiveSkillFor } from './data';
import { computeMarketingEfficiency } from './marketing';

export const POST_PRODUCTION_COOLDOWN_WEEKS = 3;

// Talent is available for casting in a NEW movie when:
//  - not retired
//  - not currently locked in another in-production movie
//  - past their post-release cooldown (3 weeks from last release)
export function talentAvailability(t: Talent, currentWeek: number, currentYear: number): { available: boolean; reason?: string; cooldownWeeksLeft?: number } {
  if (t.retired) return { available: false, reason: 'Retired' };
  if (t.inProductionMovieId) return { available: false, reason: 'In production' };
  const fromY = t.availableFromYear ?? 0;
  const fromW = t.availableFromWeek ?? 0;
  if (fromY > currentYear || (fromY === currentYear && fromW > currentWeek)) {
    const weeksLeft = (fromY - currentYear) * WEEKS_PER_YEAR + (fromW - currentWeek);
    return { available: false, reason: 'Cooldown', cooldownWeeksLeft: weeksLeft };
  }
  return { available: true };
}

// Per-color, per-role talent counts (yields ~100 per color, ~600 total)
const ROLE_COUNTS_PER_COLOR: Record<Role, number> = {
  writer: 16,
  director: 16,
  actor: 34,
  actress: 34,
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

  // Seed 4 rivals with active streaming services so the player has competitors on Day 1.
  const seededRivalIdxs = [0, 3, 6, 9].map(i => i % rivals.length);
  const streamingServices: StreamingService[] = seededRivalIdxs.map(i => {
    const r = rivals[i];
    const tiers = defaultTiers().map(t => ({ ...t, price: +(t.price * (0.85 + Math.random() * 0.4)).toFixed(2) }));
    const subscribers = randInt(2_000_000, 18_000_000);
    const tierSubs: Record<string, number> = {};
    tiers.forEach((t, ix) => { tierSubs[t.id] = Math.round(subscribers * [0.5, 0.35, 0.15][ix]); });
    return {
      id: uid('ss_'),
      studioId: r.id,
      name: genServiceName(r.name),
      tiers,
      subscribers,
      tierSubscribers: tierSubs,
      monthlyRevenue: +(subscribers * 12 / 1_000_000).toFixed(2),
      reputation: randInt(40, 75),
      catalogMovieIds: [],
      launchedYear: 0,
      launchedWeek: 1,
      history: [],
    };
  });

  return {
    initialized: true, week: 1, year: 1, player, rivals,
    movies: [], talents, franchises, audience, relationships, streamingServices,
    newsLog: [{ week: 1, year: 1, text: `${player.name} opens its doors. The lights are on across 15 studios industry-wide. ${streamingServices.length} streaming rivals are already broadcasting.` }],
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
  cast: { talentId: string; role: Movie['cast'][number]['role']; dealType: DealType; contractKind?: import('./types').ContractKind; roleName?: string; roleDescription?: string }[];
  marketingBudget: number;
  releaseStrategy?: ReleaseStrategy;
  streamingWindowWeeks?: number;
  // For streaming-only releases: target service + tiers (player picks at creation)
  streamingTargetServiceId?: string;
  streamingTargetTierIds?: string[];
  // Player-chosen release date. If absent, default to filming + 0 (release as soon as production wraps).
  targetReleaseWeek?: number;
  targetReleaseYear?: number;
}

export function createMovie(state: GameState, args: CreateMovieArgs): { state: GameState; movie?: Movie; error?: string } {
  const { player, talents } = state;
  const writer = talents.find(t => t.id === args.writerId);
  const director = talents.find(t => t.id === args.directorId);
  if (!writer || !director) return { state, error: 'Writer or director missing' };
  if (writer.retired || director.retired) return { state, error: 'Crew member is retired' };

  // Availability check — writer/director/cast cannot be in another in-production movie or in cooldown
  const allTalentIds = [args.writerId, args.directorId, ...args.cast.map(c => c.talentId)];
  for (const tid of allTalentIds) {
    const tt = talents.find(x => x.id === tid);
    if (!tt) return { state, error: 'A selected talent is unavailable.' };
    const av = talentAvailability(tt, state.week, state.year);
    if (!av.available) {
      if (av.reason === 'Cooldown') return { state, error: `${tt.name} is in cooldown for ${av.cooldownWeeksLeft} more week(s).` };
      if (av.reason === 'In production') return { state, error: `${tt.name} is already locked in another production.` };
      return { state, error: `${tt.name} is unavailable: ${av.reason}.` };
    }
  }

  // Compute cast deal terms — apply contract multiplier to salary
  const enrichedCast = args.cast.map(c => {
    const t = talents.find(tt => tt.id === c.talentId);
    if (!t) return null;
    if (t.retired) return null;
    const terms = dealTerms(t.salary, c.dealType);
    const ck = c.contractKind || 'single';
    const cm = contractTerms(ck).multiplier;
    return { talentId: c.talentId, role: c.role, dealType: c.dealType, contractKind: ck, salary: +(terms.salary * cm).toFixed(2), boPercent: terms.boPercent, roleName: c.roleName, roleDescription: c.roleDescription };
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

  // Compute filming weeks (minimum production time)
  const filmingWeeks = Math.max(2, Math.round(args.runtime / 30) + 2);
  // If player picked a target release date, weeksToRelease respects it (clamped to >= filmingWeeks).
  // If onHold (no target), weeksToRelease is sentinel-large; the player must explicitly schedule later.
  const onHold = !args.targetReleaseWeek || !args.targetReleaseYear;
  let weeksToRelease = filmingWeeks;
  if (!onHold) {
    const totalWeeks = (args.targetReleaseYear! - state.year) * WEEKS_PER_YEAR + (args.targetReleaseWeek! - state.week);
    weeksToRelease = Math.max(filmingWeeks, totalWeeks);
  } else {
    weeksToRelease = 999999; // effectively infinite — user must schedule later via setMovieReleaseDate
  }

  const title = (args.title?.trim()) || genTitleSubtitle(franchiseName!, args.brand, sequelNum);
  const movie: Movie = {
    id: uid('m_'), title, type: args.type, genre: args.genre, plotArc: args.plotArc,
    rating: args.rating, runtime: args.runtime, brand: args.brand,
    franchiseId, parentMovieId: args.parentMovieId, crossoverFranchiseIds: args.crossoverFranchiseIds,
    studioId: player.id, writerId: args.writerId, directorId: args.directorId,
    cast: enrichedCast, budget: productionCost, marketingBudget: args.marketingBudget,
    weeksToRelease,
    status: 'production', criticScore: 0, boxOffice: 0, weeklyBO: [],
    releaseWeek: 0, releaseYear: 0,
    iconKey: GENRE_ICON[args.genre].icon, iconBg: GENRE_ICON[args.genre].bg,
    awards: 0, plot: genPlot(),
    fatiguePenalty: 0, chemistryBonus: 0, holidayBonus: 0,
    releaseStrategy: args.releaseStrategy || 'theatrical',
    streamingWindowWeeks: args.streamingWindowWeeks ?? (args.releaseStrategy === 'hybrid' ? 12 : undefined),
    inStreamingServiceIds: [],
    streamingTargetServiceId: args.streamingTargetServiceId,
    streamingTargetTierIds: args.streamingTargetTierIds,
    onHold,
    targetReleaseWeek: args.targetReleaseWeek,
    targetReleaseYear: args.targetReleaseYear,
  };

  // Lock all cast/crew to this in-production movie
  const updatedTalents = state.talents.map(t => {
    if (allTalentIds.includes(t.id)) return { ...t, inProductionMovieId: movie.id };
    return t;
  });

  const updatedPlayer = { ...player, cash: +(player.cash - totalBudgetB).toFixed(3) };
  const updatedFranchises = state.franchises.map(f => f.id === franchiseId ? { ...f, movieIds: [...f.movieIds, movie.id] } : f);
  return { state: { ...state, player: updatedPlayer, talents: updatedTalents, movies: [...state.movies, movie], franchises: updatedFranchises }, movie };
}

// ---------- Player streaming service operations ----------

export interface LaunchStreamingArgs { name: string; tiers: import('./types').SubscriptionTier[]; }

export const MAX_PLAYER_STREAMING_SERVICES = 3;

export function launchPlayerStreamingService(state: GameState, args: LaunchStreamingArgs): { state: GameState; service?: StreamingService; error?: string } {
  const playerServices = (state.streamingServices || []).filter(s => s.studioId === state.player.id);
  if (playerServices.length >= MAX_PLAYER_STREAMING_SERVICES) {
    return { state, error: `You can only operate up to ${MAX_PLAYER_STREAMING_SERVICES} streaming services.` };
  }
  const cost = 0.2; // $200M (in $B)
  if (state.player.cash < cost) return { state, error: `Need $${(cost * 1000).toFixed(0)}M to launch (have $${(state.player.cash * 1000).toFixed(0)}M).` };
  if (!args.name.trim()) return { state, error: 'Service needs a name.' };
  if (!args.tiers.length) return { state, error: 'At least one subscription tier is required.' };

  const service: StreamingService = {
    id: uid('ss_'),
    studioId: state.player.id,
    name: args.name.trim(),
    tiers: args.tiers.map(t => ({ ...t })),
    subscribers: 0,
    tierSubscribers: Object.fromEntries(args.tiers.map(t => [t.id, 0])),
    monthlyRevenue: 0,
    reputation: 30,
    catalogMovieIds: state.movies.filter(m => m.studioId === state.player.id && m.status === 'released').map(m => m.id),
    launchedYear: state.year,
    launchedWeek: state.week,
    history: [],
  };
  // Mark already-released player titles as carried by the new service
  const updatedMovies = state.movies.map(m => {
    if (m.studioId !== state.player.id || m.status !== 'released') return m;
    return { ...m, inStreamingServiceIds: [...(m.inStreamingServiceIds || []), service.id] };
  });
  const updatedPlayer = { ...state.player, cash: +(state.player.cash - cost).toFixed(3) };
  const newsLog = [{ week: state.week, year: state.year, text: `${service.name} launches — ${state.player.name} enters the streaming wars.` }, ...state.newsLog].slice(0, 100);
  return {
    state: { ...state, player: updatedPlayer, movies: updatedMovies, streamingServices: [...(state.streamingServices || []), service], newsLog },
    service,
  };
}

export function updatePlayerStreamingService(state: GameState, serviceId: string, patch: Partial<Pick<StreamingService, 'name' | 'tiers' | 'isExclusive' | 'exclusiveMovieIds'>>): { state: GameState; error?: string } {
  const idx = (state.streamingServices || []).findIndex(s => s.id === serviceId && s.studioId === state.player.id);
  if (idx < 0) return { state, error: 'Service not found.' };
  const services = state.streamingServices.slice();
  const cur = services[idx];
  const next: StreamingService = { ...cur };
  if (patch.name !== undefined) next.name = patch.name.trim() || cur.name;
  if (patch.isExclusive !== undefined) next.isExclusive = !!patch.isExclusive;
  if (patch.exclusiveMovieIds !== undefined) next.exclusiveMovieIds = [...patch.exclusiveMovieIds];
  if (patch.tiers !== undefined) {
    next.tiers = patch.tiers.map(t => ({ ...t }));
    // Reset tier subscribers for any new tiers
    const newTierSubs: Record<string, number> = {};
    next.tiers.forEach(t => { newTierSubs[t.id] = cur.tierSubscribers?.[t.id] ?? 0; });
    next.tierSubscribers = newTierSubs;
  }
  services[idx] = next;
  return { state: { ...state, streamingServices: services } };
}

export function deletePlayerStreamingService(state: GameState, serviceId: string): { state: GameState; error?: string } {
  const svc = (state.streamingServices || []).find(s => s.id === serviceId && s.studioId === state.player.id);
  if (!svc) return { state, error: 'Service not found.' };
  // Remove the service-id from any movies that referenced it
  const movies = state.movies.map(m => {
    if (!m.inStreamingServiceIds?.includes(serviceId)) return m;
    return { ...m, inStreamingServiceIds: m.inStreamingServiceIds.filter(id => id !== serviceId) };
  });
  const services = state.streamingServices.filter(s => s.id !== serviceId);
  const newsLog = [{ week: state.week, year: state.year, text: `${svc.name} shuts down. ${state.player.name} retires the service.` }, ...state.newsLog].slice(0, 100);
  return { state: { ...state, streamingServices: services, movies, newsLog } };
}

// Set marketing allocation for a movie. Total allocation cannot exceed movie.marketingBudget.
export function setMarketingAllocation(state: GameState, movieId: string, allocation: Record<string, number>): { state: GameState; error?: string } {
  const movie = state.movies.find(m => m.id === movieId);
  if (!movie) return { state, error: 'Movie not found.' };
  if (movie.studioId !== state.player.id) return { state, error: 'Not your movie.' };
  if (movie.status === 'released') return { state, error: 'Movie already released.' };
  const total = Object.values(allocation).reduce((a, b) => a + (b || 0), 0);
  if (total > movie.marketingBudget + 0.01) return { state, error: `Allocation $${total.toFixed(1)}M exceeds budget $${movie.marketingBudget}M.` };
  const movies = state.movies.map(m => m.id === movieId ? { ...m, marketingAllocation: { ...allocation } } : m);
  return { state: { ...state, movies } };
}

// Renew an existing license — must be done before expiry. Renewal fee discounted 25% if renewed before half-life.
export function renewLicense(state: GameState, serviceId: string, movieId: string, additionalYears: 1 | 3 | 5 | 10): { state: GameState; error?: string; fee?: number } {
  const svcIdx = (state.streamingServices || []).findIndex(s => s.id === serviceId && s.studioId === state.player.id);
  if (svcIdx < 0) return { state, error: 'Service not found.' };
  const svc = state.streamingServices[svcIdx];
  const license = (svc.licensedMovies || []).find(l => l.movieId === movieId);
  if (!license) return { state, error: 'No active license to renew.' };
  const movie = state.movies.find(m => m.id === movieId);
  if (!movie) return { state, error: 'Movie not found.' };

  // Discount if renewed early (more than 50% of original term remaining)
  const wksLeft = (license.expiresYear - state.year) * WEEKS_PER_YEAR + (license.expiresWeek - state.week);
  const totalWks = license.yearsLicensed * WEEKS_PER_YEAR;
  const isEarly = wksLeft > totalWks / 2;
  const baseFee = computeLicenseFee(movie, additionalYears, state.week, state.year);
  const fee = +(baseFee * (isEarly ? 0.75 : 1.0)).toFixed(2);
  const feeB = fee / 1000;
  if (state.player.cash < feeB) return { state, error: `Need $${fee.toFixed(1)}M renewal fee.`, fee };

  // Extend expiration from CURRENT expiry forward (not from now)
  let expW = license.expiresWeek + additionalYears * WEEKS_PER_YEAR;
  let expY = license.expiresYear;
  while (expW > WEEKS_PER_YEAR) { expW -= WEEKS_PER_YEAR; expY += 1; }

  const services = state.streamingServices.slice();
  services[svcIdx] = {
    ...svc,
    licensedMovies: (svc.licensedMovies || []).map(l => l.movieId === movieId
      ? { ...l, expiresWeek: expW, expiresYear: expY, yearsLicensed: l.yearsLicensed + additionalYears, feePaid: l.feePaid + fee }
      : l),
  };
  const updatedPlayer = { ...state.player, cash: +(state.player.cash - feeB).toFixed(3) };
  const newsLog = [{ week: state.week, year: state.year, text: `${state.player.name} renews ${movie.title} on ${svc.name} for ${additionalYears}y${isEarly ? ' (early-renewal -25%)' : ''} ($${fee.toFixed(1)}M).` }, ...state.newsLog].slice(0, 100);
  return { state: { ...state, player: updatedPlayer, streamingServices: services, newsLog }, fee };
}

// License fee calculation for licensing other studios' movies into your streaming service
// Based on movie box office, critic score, age, and license duration.
export function computeLicenseFee(movie: Movie, yearsLicensed: number, currentWeek: number, currentYear: number): number {
  const ageWeeks = (currentYear - movie.releaseYear) * WEEKS_PER_YEAR + (currentWeek - movie.releaseWeek);
  const ageYears = Math.max(0, ageWeeks / WEEKS_PER_YEAR);
  // Base fee scales with movie BO + critic score
  const baseBO = Math.max(5, movie.boxOffice * 1000); // in $M
  const criticMult = movie.criticScore / 70;
  // Older movies are cheaper
  const ageDecay = Math.max(0.25, 1 - ageYears * 0.12);
  const yearMult = yearsLicensed; // linear scaling per year
  // ~3% of BO per year * critic mult * age decay
  const fee = baseBO * 0.03 * yearMult * criticMult * ageDecay;
  return Math.max(2, +fee.toFixed(2));
}

export interface LicenseMovieArgs {
  movieId: string;
  yearsLicensed: number; // 1, 3, 5, 10
  tierIds: string[];     // tiers where the licensed title is available; empty = all tiers
}

export function licenseMovieToStreaming(state: GameState, serviceId: string, args: LicenseMovieArgs): { state: GameState; error?: string; fee?: number } {
  const svcIdx = (state.streamingServices || []).findIndex(s => s.id === serviceId && s.studioId === state.player.id);
  if (svcIdx < 0) return { state, error: 'Service not found.' };
  const movie = state.movies.find(m => m.id === args.movieId);
  if (!movie) return { state, error: 'Movie not found.' };
  if (movie.studioId === state.player.id) return { state, error: 'You can add your own titles for free.' };
  if (movie.status !== 'released') return { state, error: 'Cannot license unreleased titles.' };
  if (![1, 3, 5, 10].includes(args.yearsLicensed)) return { state, error: 'License duration must be 1, 3, 5, or 10 years.' };

  const services = state.streamingServices.slice();
  const cur = { ...services[svcIdx] };
  const existingLicense = (cur.licensedMovies || []).find(l => l.movieId === args.movieId);
  if (existingLicense) return { state, error: 'Already licensed on this service.' };

  const fee = computeLicenseFee(movie, args.yearsLicensed, state.week, state.year);
  const feeB = fee / 1000;
  if (state.player.cash < feeB) return { state, error: `Need $${fee.toFixed(1)}M license fee (have $${(state.player.cash * 1000).toFixed(1)}M).`, fee };

  // Compute expiration
  let expW = state.week + args.yearsLicensed * WEEKS_PER_YEAR;
  let expY = state.year;
  while (expW > WEEKS_PER_YEAR) { expW -= WEEKS_PER_YEAR; expY += 1; }

  cur.licensedMovies = [...(cur.licensedMovies || []), {
    movieId: args.movieId,
    expiresWeek: expW, expiresYear: expY,
    tierIds: [...args.tierIds],
    feePaid: fee, yearsLicensed: args.yearsLicensed,
  }];
  cur.catalogMovieIds = cur.catalogMovieIds.includes(args.movieId) ? cur.catalogMovieIds : [...cur.catalogMovieIds, args.movieId];
  // Map per-tier access if specified
  if (args.tierIds.length) {
    cur.movieTierAccess = { ...(cur.movieTierAccess || {}), [args.movieId]: [...args.tierIds] };
  }
  services[svcIdx] = cur;
  const updatedPlayer = { ...state.player, cash: +(state.player.cash - feeB).toFixed(3) };
  // Note: we don't add this licensed movie to movie.inStreamingServiceIds because that field is for owner-controlled tracking.
  const newsLog = [{ week: state.week, year: state.year, text: `${state.player.name} licenses ${movie.title} for ${args.yearsLicensed}y on ${cur.name} ($${fee.toFixed(1)}M).` }, ...state.newsLog].slice(0, 100);
  return { state: { ...state, player: updatedPlayer, streamingServices: services, newsLog }, fee };
}

// Set or update a held movie's release date. The movie must belong to the player and be in production.
export function setMovieReleaseDate(state: GameState, movieId: string, week: number, year: number): { state: GameState; error?: string } {
  const movie = state.movies.find(m => m.id === movieId);
  if (!movie) return { state, error: 'Movie not found.' };
  if (movie.studioId !== state.player.id) return { state, error: 'Cannot reschedule another studio\'s movie.' };
  if (movie.status === 'released') return { state, error: 'Movie already released.' };
  const filmingWeeks = Math.max(2, Math.round(movie.runtime / 30) + 2);
  const totalWeeks = (year - state.year) * WEEKS_PER_YEAR + (week - state.week);
  if (totalWeeks < filmingWeeks) return { state, error: `Need at least ${filmingWeeks} weeks for filming.` };
  const movies = state.movies.map(m => m.id === movieId
    ? { ...m, targetReleaseWeek: week, targetReleaseYear: year, weeksToRelease: totalWeeks, onHold: false }
    : m);
  return { state: { ...state, movies } };
}

// Pull a movie back to "hold" — it stays in production indefinitely until rescheduled.
export function holdMovie(state: GameState, movieId: string): { state: GameState; error?: string } {
  const movie = state.movies.find(m => m.id === movieId);
  if (!movie) return { state, error: 'Movie not found.' };
  if (movie.studioId !== state.player.id) return { state, error: 'Cannot hold another studio\'s movie.' };
  if (movie.status === 'released') return { state, error: 'Movie already released.' };
  const movies = state.movies.map(m => m.id === movieId
    ? { ...m, targetReleaseWeek: undefined, targetReleaseYear: undefined, weeksToRelease: 999999, onHold: true }
    : m);
  return { state: { ...state, movies } };
}

export function addMovieToStreaming(state: GameState, serviceId: string, movieId: string): { state: GameState; error?: string } {
  const svcIdx = (state.streamingServices || []).findIndex(s => s.id === serviceId && s.studioId === state.player.id);
  if (svcIdx < 0) return { state, error: 'Service not found.' };
  const movie = state.movies.find(m => m.id === movieId);
  if (!movie) return { state, error: 'Movie not found.' };
  if (movie.studioId !== state.player.id) return { state, error: 'You can only add your own studio\'s titles for free. Licensing is coming soon.' };
  const services = state.streamingServices.slice();
  const cur = { ...services[svcIdx], catalogMovieIds: [...services[svcIdx].catalogMovieIds] };
  if (cur.catalogMovieIds.includes(movieId)) return { state, error: 'Title already on this service.' };
  cur.catalogMovieIds.push(movieId);
  services[svcIdx] = cur;
  const updatedMovies = state.movies.map(m => m.id === movieId ? { ...m, inStreamingServiceIds: [...(m.inStreamingServiceIds || []), serviceId] } : m);
  return { state: { ...state, streamingServices: services, movies: updatedMovies } };
}

export function removeMovieFromStreaming(state: GameState, serviceId: string, movieId: string): { state: GameState } {
  const services = (state.streamingServices || []).map(s => s.id === serviceId
    ? { ...s, catalogMovieIds: s.catalogMovieIds.filter(id => id !== movieId) }
    : s);
  const movies = state.movies.map(m => m.id === movieId
    ? { ...m, inStreamingServiceIds: (m.inStreamingServiceIds || []).filter(sid => sid !== serviceId) }
    : m);
  return { state: { ...state, streamingServices: services, movies } };
}

// ---------- Talent Hire/Fire Operations ----------

// Calculate what a talent expects for a contract based on fame, skill, movies
export function calculateTalentExpectations(talent: Talent, numMovies: number): { 
  minUpfront: number; 
  maxUpfront: number; 
  minBoPercent: number; 
  maxBoPercent: number;
  expectedTotal: number; // Total value they expect for the contract
} {
  // Base salary expectation per movie
  const baseSalary = talent.salary;
  
  // Fame affects expectations (high fame = wants more)
  const fameFactor = 0.7 + (talent.fame / 100) * 0.8; // 0.7 to 1.5
  
  // Skill affects minimum they'll accept
  const skillFactor = 0.8 + (talent.skill / 100) * 0.4; // 0.8 to 1.2
  
  // Multi-movie discount: 1 movie = 100%, 2 movies = 90%, 3 movies = 80%
  const bulkDiscount = numMovies === 1 ? 1.0 : numMovies === 2 ? 0.9 : 0.8;
  
  // Expected per-movie value
  const perMovieValue = baseSalary * fameFactor * skillFactor * bulkDiscount;
  const expectedTotal = perMovieValue * numMovies;
  
  // Upfront range: 40-80% of expected total
  const minUpfront = +(expectedTotal * 0.4).toFixed(2);
  const maxUpfront = +(expectedTotal * 0.8).toFixed(2);
  
  // BO percentage range based on fame (famous actors want BO points)
  const baseBoMin = talent.fame >= 70 ? 3 : talent.fame >= 40 ? 1 : 0;
  const baseBoMax = talent.fame >= 70 ? 12 : talent.fame >= 40 ? 8 : 5;
  
  return {
    minUpfront,
    maxUpfront,
    minBoPercent: baseBoMin,
    maxBoPercent: baseBoMax,
    expectedTotal,
  };
}

// Calculate acceptance probability based on offer vs expectations
export function calculateAcceptance(talent: Talent, numMovies: number, upfront: number, boPercent: number): {
  probability: number;
  verdict: 'will_accept' | 'likely_accept' | 'considering' | 'unlikely' | 'will_reject';
  reason: string;
} {
  const exp = calculateTalentExpectations(talent, numMovies);
  
  // Estimate BO value: assume average movie makes $150M, talent gets boPercent of that
  const estimatedBoValue = 150 * (boPercent / 100) * numMovies;
  const totalOfferValue = upfront + estimatedBoValue;
  
  // How does offer compare to expected?
  const ratio = totalOfferValue / exp.expectedTotal;
  
  let probability: number;
  let verdict: 'will_accept' | 'likely_accept' | 'considering' | 'unlikely' | 'will_reject';
  let reason: string;
  
  if (ratio >= 1.2) {
    probability = 0.98;
    verdict = 'will_accept';
    reason = 'Excellent offer, above expectations';
  } else if (ratio >= 1.0) {
    probability = 0.85;
    verdict = 'likely_accept';
    reason = 'Fair offer, meets expectations';
  } else if (ratio >= 0.8) {
    probability = 0.55;
    verdict = 'considering';
    reason = 'Below expectations, might negotiate';
  } else if (ratio >= 0.6) {
    probability = 0.25;
    verdict = 'unlikely';
    reason = 'Low offer, unlikely to accept';
  } else {
    probability = 0.05;
    verdict = 'will_reject';
    reason = 'Insulting offer, will reject';
  }
  
  // Fame makes them pickier
  if (talent.fame >= 80) probability *= 0.9;
  
  return { probability: Math.min(0.99, Math.max(0.01, probability)), verdict, reason };
}

export interface HireTalentArgs {
  talentId: string;
  numMovies: number;      // 1, 2, or 3 movies
  upfrontPayment: number; // in $M
  boPercent: number;      // 0-15%
}

export function hireTalent(state: GameState, args: HireTalentArgs): { state: GameState; error?: string; accepted?: boolean } {
  const talent = state.talents.find(t => t.id === args.talentId);
  if (!talent) return { state, error: 'Talent not found.' };
  if (talent.retired) return { state, error: 'This talent has retired.' };
  if (talent.underContract?.studioId) {
    const studio = talent.underContract.studioId === state.player.id 
      ? state.player 
      : state.rivals.find(r => r.id === talent.underContract?.studioId);
    return { state, error: `Already under contract with ${studio?.name || 'another studio'}.` };
  }
  
  // Validate inputs
  if (args.numMovies < 1 || args.numMovies > 3) return { state, error: 'Contract must be for 1-3 movies.' };
  if (args.upfrontPayment < 0) return { state, error: 'Upfront payment cannot be negative.' };
  if (args.boPercent < 0 || args.boPercent > 15) return { state, error: 'BO percentage must be 0-15%.' };
  
  const costB = args.upfrontPayment / 1000; // Convert to billions
  if (state.player.cash < costB) {
    return { state, error: `Not enough cash. Need $${args.upfrontPayment.toFixed(1)}M (have $${(state.player.cash * 1000).toFixed(1)}M).` };
  }
  
  // Check if talent accepts
  const acceptance = calculateAcceptance(talent, args.numMovies, args.upfrontPayment, args.boPercent);
  const roll = Math.random();
  
  if (roll > acceptance.probability) {
    // Rejected!
    const newsLog = [
      { week: state.week, year: state.year, text: `${talent.name} rejected ${state.player.name}'s contract offer. "${acceptance.reason}"` },
      ...state.newsLog
    ].slice(0, 100);
    return { state: { ...state, newsLog }, error: `${talent.name} rejected your offer. ${acceptance.reason}.`, accepted: false };
  }
  
  // Accepted! Create contract
  const contract: import('./types').TalentContract = {
    studioId: state.player.id,
    remainingMovies: args.numMovies,
    upfrontPaid: args.upfrontPayment,
    boPercent: args.boPercent,
    perMovieSalary: +(args.upfrontPayment / args.numMovies).toFixed(2),
    signedWeek: state.week,
    signedYear: state.year,
  };
  
  const updatedTalents = state.talents.map(t => 
    t.id === args.talentId ? { ...t, underContract: contract } : t
  );
  const updatedPlayer = { ...state.player, cash: +(state.player.cash - costB).toFixed(3) };
  const newsLog = [
    { week: state.week, year: state.year, text: `${state.player.name} signs ${talent.name} to a ${args.numMovies}-movie deal ($${args.upfrontPayment.toFixed(1)}M + ${args.boPercent}% BO).` },
    ...state.newsLog
  ].slice(0, 100);
  
  return { state: { ...state, talents: updatedTalents, player: updatedPlayer, newsLog }, accepted: true };
}

export function fireTalent(state: GameState, talentId: string): { state: GameState; error?: string } {
  const talent = state.talents.find(t => t.id === talentId);
  if (!talent) return { state, error: 'Talent not found.' };
  if (!talent.underContract || talent.underContract.studioId !== state.player.id) {
    return { state, error: 'This talent is not under contract with your studio.' };
  }
  
  const updatedTalents = state.talents.map(t => 
    t.id === talentId ? { ...t, underContract: undefined } : t
  );
  const newsLog = [
    { week: state.week, year: state.year, text: `${state.player.name} releases ${talent.name} from their contract (${talent.underContract.remainingMovies} movies remaining).` },
    ...state.newsLog
  ].slice(0, 100);
  
  return { state: { ...state, talents: updatedTalents, newsLog } };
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

function aiProduceMovies(state: GameState, currentWeek: number, currentYear: number, currentTalents: Talent[]): { state: GameState; news: { week: number; year: number; text: string }[]; talents: Talent[] } {
  const news: { week: number; year: number; text: string }[] = [];
  let movies = [...state.movies];
  let franchises = [...state.franchises];
  let rivals = [...state.rivals];
  let talents = currentTalents.slice();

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
    // Pick available talents — respect cooldown + in-production lock
    const availablePool = state.talents.filter(t => {
      if (t.retired) return false;
      if (t.inProductionMovieId) return false;
      const fy = t.availableFromYear ?? 0; const fw = t.availableFromWeek ?? 0;
      if (fy > currentYear || (fy === currentYear && fw > currentWeek)) return false;
      return true;
    });
    const writer = availablePool.filter(t => t.role === 'writer')[Math.floor(Math.random() * availablePool.filter(t => t.role === 'writer').length)];
    const director = availablePool.filter(t => t.role === 'director')[Math.floor(Math.random() * availablePool.filter(t => t.role === 'director').length)];
    if (!writer || !director) return;
    const castRoles: Movie['cast'][number]['role'][] = ['lead_actor', 'lead_actress', 'support_actor', 'support_actress'];
    const cast = castRoles.map(slotRole => {
      // Movie cast slots use lead_/support_ designations; talents now have just 'actor'/'actress'
      const targetTalentRole: Talent['role'] = (slotRole === 'lead_actor' || slotRole === 'support_actor') ? 'actor' : 'actress';
      const opts = availablePool.filter(t => t.role === targetTalentRole);
      if (!opts.length) return null;
      const t = opts[Math.floor(Math.random() * opts.length)];
      const terms = dealTerms(t.salary, pick(['middle', 'studio_favored', 'middle']));
      return { talentId: t.id, role: slotRole, dealType: 'middle' as DealType, contractKind: 'single' as const, salary: terms.salary, boPercent: terms.boPercent };
    }).filter(Boolean) as Movie['cast'];
    if (cast.length < 2) return;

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
    // Lock all AI cast/crew to this in-production movie
    const lockIds = new Set([writer.id, director.id, ...cast.map(c => c.talentId)]);
    talents = talents.map(t => lockIds.has(t.id) ? { ...t, inProductionMovieId: movie.id } : t);
    movies.push(movie);
    franchises = franchises.map(f => f.id === franchiseId ? { ...f, movieIds: [...f.movieIds, movie.id] } : f);
  });

  return { state: { ...state, movies, franchises, rivals }, news, talents };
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
  let streamingServices = (state.streamingServices || []).map(s => ({
    ...s,
    tiers: s.tiers.map(t => ({ ...t })),
    tierSubscribers: { ...(s.tierSubscribers || {}) },
    catalogMovieIds: [...(s.catalogMovieIds || [])],
    history: [...(s.history || [])],
  }));

  // Helper: add a movie to a specific service (with optional tier targeting). Returns true if added.
  const addToServiceById = (m: Movie, svcId: string, tierIds?: string[]) => {
    const svc = streamingServices.find(s => s.id === svcId);
    if (!svc) return false;
    if (!svc.catalogMovieIds.includes(m.id)) svc.catalogMovieIds.push(m.id);
    if (tierIds && tierIds.length) {
      svc.movieTierAccess = { ...(svc.movieTierAccess || {}), [m.id]: [...tierIds] };
    }
    m.inStreamingServiceIds = [...(m.inStreamingServiceIds || []), svc.id];
    return true;
  };
  // Helper: add a movie to the studio's first owned service catalog (no-op if no service / already present)
  const addToOwnService = (m: Movie) => {
    const svc = streamingServices.find(s => s.studioId === m.studioId);
    if (!svc) return;
    if (svc.catalogMovieIds.includes(m.id)) return;
    svc.catalogMovieIds.push(m.id);
    m.inStreamingServiceIds = [...(m.inStreamingServiceIds || []), svc.id];
  };

  const holiday = holidayFor(newWeek);

  movies.forEach(m => {
    if (m.status === 'production') {
      m.weeksToRelease -= 1;
      if (m.weeksToRelease <= 0) {
        const writer = talents.find(t => t.id === m.writerId)!;
        const director = talents.find(t => t.id === m.directorId)!;
        const castT = m.cast.map(c => talents.find(t => t.id === c.talentId)!).filter(Boolean);
        // GRANULAR SKILL — uses each talent's headline craft + genre fit (BOS-style)
        const writerEff = effectiveSkillFor(writer, m.genre);
        const directorEff = effectiveSkillFor(director, m.genre);
        const avgCastEff = castT.length ? castT.reduce((a, b) => a + effectiveSkillFor(b, m.genre), 0) / castT.length : 60;
        const avgCastFame = castT.length ? castT.reduce((a, b) => a + b.fame, 0) / castT.length : 30;
        const fit = arcGenreFit(m.plotArc, m.genre);
        const runtimeFit = m.runtime >= 90 && m.runtime <= 170 ? 1 : 0.85;
        const baseCritic = (writerEff * 0.32 + directorEff * 0.32 + avgCastEff * 0.36) * fit * runtimeFit;
        m.criticScore = Math.max(20, Math.min(100, Math.round(baseCritic + (Math.random() * 14 - 7))));

        // Cast Chemistry — talent-to-talent color matching across writer + director + cast
        const chemColors = [writer.colorTrait, director.colorTrait, ...castT.map(t => t.colorTrait)].filter(Boolean) as ColorTrait[];
        const chemBonus = computeChemistryBonus(chemColors);
        m.chemistryBonus = +(chemBonus * 100).toFixed(1);
        (m as any).colorBonus = m.chemistryBonus;

        // Release cooldown: clear inProductionMovieId for cast/crew + set 3-week cooldown.
        const involvedIds = new Set([m.writerId, m.directorId, ...m.cast.map(c => c.talentId)]);
        const cooldownEndWeek = newWeek + POST_PRODUCTION_COOLDOWN_WEEKS;
        let cdWeek = cooldownEndWeek; let cdYear = newYear;
        while (cdWeek > WEEKS_PER_YEAR) { cdWeek -= WEEKS_PER_YEAR; cdYear += 1; }
        talents.forEach(tt => {
          if (involvedIds.has(tt.id)) {
            tt.inProductionMovieId = undefined;
            tt.availableFromWeek = cdWeek;
            tt.availableFromYear = cdYear;
          }
        });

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
        const marketingEff = computeMarketingEfficiency(m.marketingAllocation, state.audience);
        const fameMult = 0.7 + (avgCastFame / 100) * 0.7;
        const criticMult = m.criticScore >= 90 ? 1.6 : m.criticScore >= 80 ? 1.3 : m.criticScore >= 70 ? 1.05 : m.criticScore >= 55 ? 0.8 : 0.5;
        const isStreamingExclusive = m.releaseStrategy === 'streaming';
        const opening = isStreamingExclusive ? 0 : (40 + Math.random() * 30) * marketingMult * marketingEff * fameMult * criticMult * franchiseMult * fit * (1 + chemBonus) * holidayMult;
        const openingB = +(opening / 1000).toFixed(4);
        m.weeklyBO.push(openingB);
        m.boxOffice = openingB;
        m.status = 'released';
        m.releaseWeek = newWeek; m.releaseYear = newYear;
        m.reviews = generateReviews(m.criticScore);

        // Streaming-exclusive: auto-add to the player-chosen service+tiers (or studio's first service for AI).
        // Hybrid & Theatrical: NEVER auto-add. Player must license/add manually from streaming detail.
        if (m.releaseStrategy === 'streaming') {
          if (m.streamingTargetServiceId) {
            const ok = addToServiceById(m, m.streamingTargetServiceId, m.streamingTargetTierIds);
            if (!ok) addToOwnService(m); // fallback if target service was deleted
          } else {
            addToOwnService(m);
          }
        }

        // Studio gets BO minus cast BO percentages (zero on streaming-exclusives)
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
        if ((m.colorBonus || 0) > 5 || m.chemistryBonus > 5) tags.push(`+${(m.chemistryBonus || (m as any).colorBonus || 0).toFixed(0)}% chemistry`);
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
      // Hybrid release: NO auto-add to streaming. Player decides manually when to add the title to a service catalog.
    }
    // Bidding war: when a rival's released hit (≥$200M BO total) hasn't fired its bidding-war news yet, fire it now to alert the player.
    // This is a flavor/engagement event — the standard licensing flow remains unchanged.
    if (m.status === 'released' && !m.biddingWarFired && m.studioId !== player.id && m.boxOffice * 1000 >= 200) {
      const ownerName = state.rivals.find(r => r.id === m.studioId)?.name || 'A studio';
      news.push({
        week: newWeek, year: newYear,
        text: `🔥 BIDDING WAR — ${m.title} (${ownerName}, $${(m.boxOffice * 1000).toFixed(0)}M BO) is now available to license. Streaming wars heating up!`,
      });
      m.biddingWarFired = true;
    }
  });

  // Awards season (week 46): 4 award systems with 5 per-category awards each
  if (newWeek === 46) {
    const yearMovies = movies.filter(mm => mm.releaseYear === newYear && mm.status === 'released');
    const awardsLog = (state.awardsLog || []).slice();

    const runCeremony = (pool: Movie[], poolKey: 'ricardos' | 'bigpic' | 'indie' | 'guild', poolLabel: string, weight: number) => {
      if (pool.length === 0) return;
      // Compute nominees per category by category-specific score
      const sortDesc = <T,>(arr: T[], score: (x: T) => number) => [...arr].sort((a, b) => score(b) - score(a));

      // Best Picture: top 5 by criticScore
      const bpNoms = sortDesc(pool, m => m.criticScore).slice(0, 5)
        .map(m => ({ movieId: m.id, score: m.criticScore }));

      // Best Director: top 5 movies by (critic × director.skill)
      const dirNoms = sortDesc(pool, m => {
        const d = talents.find(t => t.id === m.directorId);
        return m.criticScore * ((d?.skill || 50) / 100);
      }).slice(0, 5).map(m => ({ movieId: m.id, talentId: m.directorId, score: m.criticScore }));

      // Best Writer: top 5 movies by (critic × writer.skill)
      const wrNoms = sortDesc(pool, m => {
        const w = talents.find(t => t.id === m.writerId);
        return m.criticScore * ((w?.skill || 50) / 100);
      }).slice(0, 5).map(m => ({ movieId: m.id, talentId: m.writerId, score: m.criticScore }));

      // Best Leading Actor: top 5 (movieId, leading cast talentId) by critic × talent.skill
      type ActPair = { movieId: string; talentId: string; score: number };
      const leadingPairs: ActPair[] = [];
      const supportingPairs: ActPair[] = [];
      pool.forEach(m => {
        m.cast.forEach(c => {
          const t = talents.find(tt => tt.id === c.talentId);
          if (!t) return;
          const score = m.criticScore * (t.skill / 100);
          if (c.role === 'lead_actor' || c.role === 'lead_actress') leadingPairs.push({ movieId: m.id, talentId: c.talentId, score });
          else supportingPairs.push({ movieId: m.id, talentId: c.talentId, score });
        });
      });
      const laNoms = sortDesc(leadingPairs, p => p.score).slice(0, 5);
      const saNoms = sortDesc(supportingPairs, p => p.score).slice(0, 5);

      const categories: import('./types').AwardCategory[] = ([
        { key: 'best_picture' as const, label: 'Best Picture', nominees: bpNoms as any, winnerIdx: 0 },
        { key: 'best_director' as const, label: 'Best Director', nominees: dirNoms as any, winnerIdx: 0 },
        { key: 'best_writer' as const, label: 'Best Writer', nominees: wrNoms as any, winnerIdx: 0 },
        { key: 'best_leading_actor' as const, label: 'Best Leading Performance', nominees: laNoms as any, winnerIdx: 0 },
        { key: 'best_supporting_actor' as const, label: 'Best Supporting Performance', nominees: saNoms as any, winnerIdx: 0 },
      ] as import('./types').AwardCategory[]).filter(c => c.nominees.length > 0);

      // Apply award bonuses
      categories.forEach(cat => {
        if (!cat.nominees.length) return;
        const winner: any = cat.nominees[0];
        const winnerMovie = movies.find(mm => mm.id === winner.movieId);
        if (!winnerMovie) return;
        const a = Math.max(1, Math.round(2 * weight));
        winnerMovie.awards += a;
        if (winnerMovie.studioId === player.id) player.awards += a;
        // Boost talent if applicable
        if (winner.talentId) {
          const tIdx = talents.findIndex(t => t.id === winner.talentId);
          if (tIdx >= 0) {
            talents[tIdx] = { ...talents[tIdx], fame: Math.min(100, talents[tIdx].fame + 5), salary: +(talents[tIdx].salary * 1.15).toFixed(2) };
          }
        }
        if (cat.key === 'best_picture') {
          news.push({ week: newWeek, year: newYear, text: `🏆 ${poolLabel}: ${winnerMovie.title} wins ${cat.label}.` });
        } else if (winner.talentId) {
          const t = talents.find(tt => tt.id === winner.talentId);
          if (t) news.push({ week: newWeek, year: newYear, text: `🏆 ${poolLabel}: ${t.name} wins ${cat.label} for ${winnerMovie.title}.` });
        }
      });

      awardsLog.push({ year: newYear, poolKey, poolLabel, categories });
    };

    runCeremony(yearMovies, 'ricardos', "Ricardo's Awards", 1);
    runCeremony(yearMovies.filter(mm => mm.budget >= 200), 'bigpic', 'Big Picture Awards', 1.2);
    runCeremony(yearMovies.filter(mm => mm.budget < 200), 'indie', 'Independent Awards', 0.9);
    runCeremony(yearMovies.filter(mm => mm.cast.some(c => c.boPercent >= 6)), 'guild', 'Creative Guild Awards', 0.8);

    (state as any).awardsLog = awardsLog; // mutable ref; persisted via return below
  }

  // Annual talent pool refresh (week 1 of new year): top up each color back to ~100 active talents,
  // and add a guaranteed mix of young/mid/veteran new faces across all roles.
  if (newWeek === 1 && state.year !== newYear) {
    const roles: Talent['role'][] = ['writer', 'director', 'actor', 'actress'];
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
  const aiResult = aiProduceMovies({ ...state, movies, franchises, talents, player }, newWeek, newYear, talents);
  movies = aiResult.state.movies;
  franchises = aiResult.state.franchises;
  talents = aiResult.talents;

  // Update player rating
  const stars = player.totalBO >= 200 ? 5 : player.totalBO >= 80 ? 4 : player.totalBO >= 30 ? 3 : player.totalBO >= 8 ? 2 : 1;
  player.rating = stars;

  // ---------- Streaming services weekly tick ----------
  // First: expire any licensed-in titles whose duration has passed
  streamingServices.forEach(svc => {
    if (!svc.licensedMovies?.length) return;
    const stillActive: typeof svc.licensedMovies = [];
    const expired: string[] = [];
    svc.licensedMovies.forEach(l => {
      if (l.expiresYear < newYear || (l.expiresYear === newYear && l.expiresWeek <= newWeek)) {
        expired.push(l.movieId);
      } else {
        stillActive.push(l);
      }
    });
    if (expired.length) {
      svc.licensedMovies = stillActive;
      // Remove expired licensed movies from catalog (only if they were not also owned)
      svc.catalogMovieIds = svc.catalogMovieIds.filter(mid => {
        if (!expired.includes(mid)) return true;
        const m = movies.find(mm => mm.id === mid);
        // keep only if owned by this service's studio
        return m?.studioId === svc.studioId;
      });
      if (svc.movieTierAccess) {
        const newAccess: Record<string, string[]> = {};
        Object.keys(svc.movieTierAccess).forEach(mid => {
          if (!expired.includes(mid)) newAccess[mid] = svc.movieTierAccess![mid];
        });
        svc.movieTierAccess = newAccess;
      }
      if (svc.studioId === player.id) {
        expired.forEach(mid => {
          const m = movies.find(mm => mm.id === mid);
          if (m) news.push({ week: newWeek, year: newYear, text: `License expired: ${m.title} removed from ${svc.name}.` });
        });
      }
    }
  });

  streamingServices.forEach(svc => {
    const owner = svc.studioId === player.id ? player : (state.rivals.find(r => r.id === svc.studioId) || null);
    const ownerRep = owner ? Math.min(100, Math.round((owner.rating || 1) * 12 + Math.min(60, owner.awards || 0) * 0.7)) : 50;
    const catalogMovies = movies.filter(mm => svc.catalogMovieIds.includes(mm.id));
    const catalogQuality = catalogMovies.length
      ? +(catalogMovies.reduce((a, b) => a + (b.criticScore || 60), 0) / catalogMovies.length).toFixed(1)
      : 55;
    const catalogSize = catalogMovies.length;
    const weeksRunning = (newYear - svc.launchedYear) * WEEKS_PER_YEAR + (newWeek - svc.launchedWeek);

    const out = recomputeStreamingSubs({
      service: svc,
      catalogQuality,
      catalogSize,
      studioReputation: ownerRep,
      population: 1,
      weeksRunning,
    });
    svc.subscribers = out.totalSubs;
    svc.tierSubscribers = out.tierSubs;
    svc.monthlyRevenue = out.monthlyRevenue;
    svc.reputation = Math.min(100, Math.max(20, Math.round(0.6 * catalogQuality + 0.4 * ownerRep)));
    svc.history.push({ week: newWeek, year: newYear, subscribers: svc.subscribers, revenue: svc.monthlyRevenue });
    if (svc.history.length > 96) svc.history.shift();

    // Weekly cash inflow = monthlyRevenue / 4 (in $M → $B)
    const weeklyCashB = +(svc.monthlyRevenue / 4 / 1000).toFixed(4);
    if (svc.studioId === player.id) {
      player = { ...player, cash: +(player.cash + weeklyCashB).toFixed(3) };
    }
  });

  // ---------- Yearly genre BO tracking (for Trends page) ----------
  // Track genre BO of newly released movies this week
  const genreYearlyBO: Record<number, Partial<Record<Genre, number>>> = JSON.parse(JSON.stringify(state.genreYearlyBO || {}));
  movies.forEach(m => {
    if (m.status === 'released' && m.releaseYear === newYear && m.releaseWeek === newWeek) {
      if (!genreYearlyBO[newYear]) genreYearlyBO[newYear] = {};
      genreYearlyBO[newYear][m.genre] = (genreYearlyBO[newYear][m.genre] || 0) + m.boxOffice * 1000; // in $M
    }
  });

  // ---------- Audience evolution + yearly snapshot (week 1 of new year) ----------
  let audience = state.audience;
  const audienceYearlySnapshot: Record<number, { label: string; preferredGenres: Genre[]; preferredColor: ColorTrait }[]> = JSON.parse(JSON.stringify(state.audienceYearlySnapshot || {}));
  if (newWeek === 1 && state.year !== newYear) {
    // Snapshot last year's audience first
    audienceYearlySnapshot[state.year] = state.audience.map(a => ({ label: a.label, preferredGenres: [...a.preferredGenres], preferredColor: a.preferredColor }));
    // Compute top 3 genres of last year by BO
    const lastYearBO = state.genreYearlyBO?.[state.year] || {};
    const topGenres = Object.entries(lastYearBO).sort((a, b) => (b[1] || 0) - (a[1] || 0)).slice(0, 3).map(([g]) => g as Genre);
    if (topGenres.length) {
      // Each segment shifts: 60% chance to swap weakest preferred genre for a top hit-genre (if not already in their prefs)
      audience = state.audience.map(seg => {
        if (Math.random() < 0.6) {
          const candidate = topGenres.find(g => !seg.preferredGenres.includes(g));
          if (candidate && seg.preferredGenres.length > 0) {
            const newPrefs = [...seg.preferredGenres];
            newPrefs[newPrefs.length - 1] = candidate; // replace last
            return { ...seg, preferredGenres: newPrefs };
          }
        }
        return seg;
      });
      news.push({ week: newWeek, year: newYear, text: `📊 Audience trends shift: ${topGenres.join(', ')} dominated last year — preferences evolving.` });
    }
  }

  return {
    ...state, week: newWeek, year: newYear, player, movies, talents, franchises, relationships, streamingServices,
    audience,
    awardsLog: (state as any).awardsLog || state.awardsLog,
    genreYearlyBO,
    audienceYearlySnapshot,
    newsLog: [...news, ...state.newsLog].slice(0, 100),
  };
}

export function simulateMultiple(state: GameState, weeks: number): GameState {
  let s = state;
  for (let i = 0; i < weeks; i++) s = simulateWeek(s);
  return s;
}

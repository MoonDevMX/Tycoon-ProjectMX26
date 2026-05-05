import { GameState, Movie, Studio, Talent, Franchise } from './types';
import { GENRE_ICON, RIVAL_NAMES, STUDIO_LOGOS, arcGenreFit, genFranchiseName, genPlot, genTalent, genTitleSubtitle, pick, randInt, uid, GENRES, PLOT_ARCS, RATINGS } from './data';

// ---------- Initial seed ----------
export function newGame(playerName: string, logoIdx: number): GameState {
  const player: Studio = {
    id: uid('s_'),
    name: playerName || 'Luna Productions',
    logoBg: STUDIO_LOGOS[logoIdx % STUDIO_LOGOS.length].bg,
    logoIcon: STUDIO_LOGOS[logoIdx % STUDIO_LOGOS.length].icon,
    cash: 0.5, // 0.5 B = 500M starting
    totalBO: 0,
    releases: 0,
    awards: 0,
    rating: 1,
    isPlayer: true,
  };

  const rivals: Studio[] = RIVAL_NAMES.slice(0, 5).map((n, i) => {
    const logo = STUDIO_LOGOS[(i + 1) % STUDIO_LOGOS.length];
    return {
      id: uid('s_'),
      name: n,
      logoBg: logo.bg,
      logoIcon: logo.icon,
      cash: randInt(50, 300),
      totalBO: randInt(80, 400),
      releases: randInt(40, 220),
      awards: randInt(60, 800),
      rating: randInt(2, 5),
      isPlayer: false,
    };
  });

  // Talents
  const talents: Talent[] = [];
  for (let i = 0; i < 18; i++) talents.push(genTalent('writer'));
  for (let i = 0; i < 18; i++) talents.push(genTalent('director'));
  for (let i = 0; i < 24; i++) talents.push(genTalent('lead_actor'));
  for (let i = 0; i < 24; i++) talents.push(genTalent('lead_actress'));
  for (let i = 0; i < 18; i++) talents.push(genTalent('support_actor'));
  for (let i = 0; i < 18; i++) talents.push(genTalent('support_actress'));

  // Rival franchises (each rival owns 2-3)
  const franchises: Franchise[] = [];
  rivals.forEach(r => {
    const n = randInt(2, 3);
    for (let i = 0; i < n; i++) {
      const g = pick(GENRES);
      franchises.push({
        id: uid('f_'),
        name: genFranchiseName(),
        studioId: r.id,
        movieIds: [],
        popularity: randInt(40, 90),
        iconKey: GENRE_ICON[g].icon,
        iconBg: GENRE_ICON[g].bg,
      });
    }
  });

  return {
    initialized: true,
    week: 1,
    year: 1,
    player,
    rivals,
    movies: [],
    talents,
    franchises,
    newsLog: [{ week: 1, year: 1, text: `${player.name} opens its doors. The lights are on.` }],
  };
}

// ---------- Movie creation ----------
export function createMovie(state: GameState, args: {
  type: Movie['type'];
  genre: Movie['genre'];
  plotArc: Movie['plotArc'];
  rating: Movie['rating'];
  runtime: number;
  brand: Movie['brand'];
  franchiseId?: string;
  parentMovieId?: string;
  crossoverFranchiseIds?: string[];
  writerId: string;
  directorId: string;
  cast: { talentId: string; role: Movie['cast'][number]['role'] }[];
  marketingBudget: number;
}): { state: GameState; movie?: Movie; error?: string } {
  const { player, talents } = state;
  // Compute budget: sum of salaries x runtime factor
  const writer = talents.find(t => t.id === args.writerId);
  const director = talents.find(t => t.id === args.directorId);
  if (!writer || !director) return { state, error: 'Writer or director missing' };
  const castTalents = args.cast.map(c => talents.find(t => t.id === c.talentId)).filter(Boolean) as Talent[];
  const salaries = (writer.salary + director.salary + castTalents.reduce((a, b) => a + b.salary, 0));
  const runtimeFactor = args.runtime / 120;
  const productionCost = +(salaries * runtimeFactor + 8).toFixed(2); // +8M base prod cost
  const totalBudget = +(productionCost + args.marketingBudget).toFixed(2);
  const totalBudgetB = totalBudget / 1000;
  if (player.cash < totalBudgetB) return { state, error: `Not enough cash. Need ${totalBudget.toFixed(1)}M (have ${(player.cash * 1000).toFixed(1)}M)` };

  // Determine franchise / title
  let franchiseId = args.franchiseId;
  let franchiseName: string | undefined;
  let sequelNum = 1;
  if (args.brand === 'Original') {
    // Create a new franchise owned by player
    const fname = genFranchiseName();
    const newFr: Franchise = {
      id: uid('f_'),
      name: fname,
      studioId: player.id,
      movieIds: [],
      popularity: 30,
      iconKey: GENRE_ICON[args.genre].icon,
      iconBg: GENRE_ICON[args.genre].bg,
    };
    state = { ...state, franchises: [...state.franchises, newFr] };
    franchiseId = newFr.id;
    franchiseName = fname;
  } else {
    const fr = state.franchises.find(f => f.id === franchiseId);
    if (!fr) return { state, error: 'Franchise not found' };
    franchiseName = fr.name;
    // For sequels, count player movies in franchise
    sequelNum = (fr.movieIds.length || 0) + 1;
  }

  const title = genTitleSubtitle(franchiseName!, args.brand, sequelNum);
  const movie: Movie = {
    id: uid('m_'),
    title,
    type: args.type,
    genre: args.genre,
    plotArc: args.plotArc,
    rating: args.rating,
    runtime: args.runtime,
    brand: args.brand,
    franchiseId,
    parentMovieId: args.parentMovieId,
    crossoverFranchiseIds: args.crossoverFranchiseIds,
    studioId: player.id,
    writerId: args.writerId,
    directorId: args.directorId,
    cast: args.cast,
    budget: productionCost,
    marketingBudget: args.marketingBudget,
    weeksToRelease: Math.max(2, Math.round(args.runtime / 30) + 2),
    status: 'production',
    criticScore: 0,
    boxOffice: 0,
    weeklyBO: [],
    releaseWeek: 0,
    releaseYear: 0,
    iconKey: GENRE_ICON[args.genre].icon,
    iconBg: GENRE_ICON[args.genre].bg,
    awards: 0,
    plot: genPlot(),
  };

  const updatedPlayer = { ...player, cash: +(player.cash - totalBudgetB).toFixed(3) };
  const updatedFranchises = state.franchises.map(f => f.id === franchiseId ? { ...f, movieIds: [...f.movieIds, movie.id] } : f);
  return { state: { ...state, player: updatedPlayer, movies: [...state.movies, movie], franchises: updatedFranchises }, movie };
}

// ---------- Simulation ----------
export function simulateWeek(state: GameState): GameState {
  let newWeek = state.week + 1;
  let newYear = state.year;
  if (newWeek > 52) { newWeek = 1; newYear += 1; }

  const news: typeof state.newsLog = [];
  const movies = state.movies.map(m => ({ ...m, weeklyBO: [...m.weeklyBO] }));
  let player = { ...state.player };
  let talents = state.talents.map(t => ({ ...t }));
  let franchises = state.franchises.map(f => ({ ...f }));

  // Process production: decrement weeksToRelease; release at 0
  movies.forEach(m => {
    if (m.status === 'production') {
      m.weeksToRelease -= 1;
      if (m.weeksToRelease <= 0) {
        // Release: compute critic and opening BO
        const writer = talents.find(t => t.id === m.writerId)!;
        const director = talents.find(t => t.id === m.directorId)!;
        const castT = m.cast.map(c => talents.find(t => t.id === c.talentId)!).filter(Boolean);
        const avgCastSkill = castT.length ? castT.reduce((a, b) => a + b.skill, 0) / castT.length : 60;
        const avgCastFame = castT.length ? castT.reduce((a, b) => a + b.fame, 0) / castT.length : 30;
        const fit = arcGenreFit(m.plotArc, m.genre);
        const runtimeFit = m.runtime >= 90 && m.runtime <= 170 ? 1 : 0.85;
        // Critic (0-100)
        const baseCritic = (writer.skill * 0.32 + director.skill * 0.32 + avgCastSkill * 0.36) * fit * runtimeFit;
        m.criticScore = Math.max(20, Math.min(100, Math.round(baseCritic + (Math.random() * 14 - 7))));
        // Franchise multiplier
        const franchise = franchises.find(f => f.id === m.franchiseId);
        let franchiseMult = 1;
        if (franchise) {
          if (m.brand === 'Sequel') franchiseMult = 1 + (franchise.popularity / 100) * 0.7;
          if (m.brand === 'Prequel') franchiseMult = 1 + (franchise.popularity / 100) * 0.55;
          if (m.brand === 'Spinoff') franchiseMult = 1 + (franchise.popularity / 100) * 0.4;
          if (m.brand === 'Crossover') franchiseMult = 1 + (franchise.popularity / 100) * 0.85;
        }
        // Crossover bonus per extra franchise
        if (m.crossoverFranchiseIds?.length) {
          m.crossoverFranchiseIds.forEach(fid => {
            const cf = franchises.find(f => f.id === fid);
            if (cf) franchiseMult += (cf.popularity / 100) * 0.35;
          });
        }
        // Marketing factor
        const marketingMult = 0.55 + Math.min(2.2, m.marketingBudget / 25);
        // Fame factor
        const fameMult = 0.7 + (avgCastFame / 100) * 0.7;
        // Critic to BO curve
        const criticMult = m.criticScore >= 90 ? 1.6 : m.criticScore >= 80 ? 1.3 : m.criticScore >= 70 ? 1.05 : m.criticScore >= 55 ? 0.8 : 0.5;
        // Opening BO in millions
        const opening = (40 + Math.random() * 30) * marketingMult * fameMult * criticMult * franchiseMult * fit;
        const openingB = +(opening / 1000).toFixed(4); // billions
        m.weeklyBO.push(openingB);
        m.boxOffice = openingB;
        m.status = 'released';
        m.releaseWeek = newWeek;
        m.releaseYear = newYear;
        // Update studio
        player = { ...player, releases: player.releases + 1, totalBO: +(player.totalBO + openingB).toFixed(3), cash: +(player.cash + openingB).toFixed(3) };
        // Update franchise popularity
        if (franchise) {
          const popDelta = m.criticScore >= 80 ? 6 : m.criticScore >= 65 ? 3 : -2;
          franchise.popularity = Math.max(5, Math.min(100, franchise.popularity + popDelta));
        }
        // Update talent stats
        [writer, director, ...castT].forEach(t => {
          const newCount = t.movies + 1;
          t.reviewAvg = +(((t.reviewAvg * t.movies) + m.criticScore) / newCount).toFixed(1);
          t.totalBO = +(t.totalBO + openingB).toFixed(3);
          t.movies = newCount;
          t.fame = Math.min(100, t.fame + (m.criticScore >= 80 ? 3 : 1));
        });
        news.push({ week: newWeek, year: newYear, text: `${m.title} opens to ${m.criticScore}/100 critics — ${(openingB * 1000).toFixed(0)}M opening.` });
      }
    } else if (m.status === 'released') {
      // Decay weekly BO
      const lastWk = m.weeklyBO[m.weeklyBO.length - 1] || 0;
      if (m.weeklyBO.length < 12 && lastWk > 0.001) {
        const decayed = +(lastWk * (0.42 + Math.random() * 0.18)).toFixed(4);
        m.weeklyBO.push(decayed);
        m.boxOffice = +(m.boxOffice + decayed).toFixed(4);
        player = { ...player, totalBO: +(player.totalBO + decayed).toFixed(3), cash: +(player.cash + decayed).toFixed(3) };
      }
    }
  });

  // Awards season every Year week 50: top movies of past year get awards
  if (newWeek === 50) {
    const yearMovies = movies.filter(mm => mm.releaseYear === newYear && mm.status === 'released');
    const top = [...yearMovies].sort((a, b) => b.criticScore - a.criticScore).slice(0, 3);
    top.forEach((mm, idx) => {
      const a = idx === 0 ? 5 : idx === 1 ? 3 : 2;
      mm.awards += a;
      if (mm.studioId === player.id) player.awards += a;
      news.push({ week: newWeek, year: newYear, text: `Award season: ${mm.title} wins ${a} awards.` });
    });
  }

  // Update player rating based on totalBO
  const stars = player.totalBO >= 200 ? 5 : player.totalBO >= 80 ? 4 : player.totalBO >= 30 ? 3 : player.totalBO >= 8 ? 2 : 1;
  player.rating = stars;

  return {
    ...state,
    week: newWeek,
    year: newYear,
    player,
    movies,
    talents,
    franchises,
    newsLog: [...news, ...state.newsLog].slice(0, 100),
  };
}

export function simulateMultiple(state: GameState, weeks: number): GameState {
  let s = state;
  for (let i = 0; i < weeks; i++) s = simulateWeek(s);
  return s;
}

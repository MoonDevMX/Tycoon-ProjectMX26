import { Genre, MovieType, PlotArc, Rating, Role, ColorTrait, HairStyle, FacialHair, ContractKind, Talent, DealType, Gender, Relationship, SubscriptionTier, TierPeriod, StreamingService } from './types';

export const GENRES: Genre[] = ['Action', 'Drama', 'Comedy', 'Horror', 'Sci-Fi', 'Romance', 'Thriller', 'Animation', 'Fantasy', 'Mystery'];
export const TYPES: MovieType[] = GENRES;
export const PLOT_ARCS: PlotArc[] = ['Man in a Hole', 'Rags to Riches', 'Icarus', 'Cinderella', 'Oedipus', 'Riches to Rags'];
export const RATINGS: Rating[] = ['G', 'PG', 'PG-13', 'R'];

// Calendar: 48 weeks/year, 12 months × 4 weeks
export const WEEKS_PER_YEAR = 48;
export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function monthOf(week: number): { name: string; weekInMonth: number; idx: number } {
  const idx = Math.min(11, Math.floor((week - 1) / 4));
  return { name: MONTH_NAMES[idx], weekInMonth: ((week - 1) % 4) + 1, idx };
}

// Holidays — 48-week calendar with seasonal genre bonuses (Winter / Spring / Summer / Fall)
export interface Holiday { week: number; name: string; mult: number; genres?: Genre[]; sizeAdvice: 'Small' | 'Medium' | 'Large'; season?: string; }
export const HOLIDAYS: Holiday[] = [
  { week: 4,  name: "President's Day", mult: 1.18, genres: ['Comedy', 'Drama'], sizeAdvice: 'Small', season: 'Winter' },
  { week: 8,  name: 'Valentines',      mult: 1.22, genres: ['Romance', 'Comedy', 'Drama'], sizeAdvice: 'Small', season: 'Winter' },
  { week: 13, name: 'Easter',          mult: 1.16, genres: ['Animation', 'Fantasy', 'Comedy', 'Romance'], sizeAdvice: 'Small', season: 'Spring' },
  { week: 21, name: 'Memorial Day',    mult: 1.30, genres: ['Romance', 'Drama'], sizeAdvice: 'Large', season: 'Spring' },
  { week: 26, name: 'Independence Day', mult: 1.40, genres: ['Action', 'Sci-Fi', 'Fantasy', 'Thriller'], sizeAdvice: 'Large', season: 'Summer' },
  { week: 32, name: 'Summer Peak',     mult: 1.28, genres: ['Action', 'Sci-Fi', 'Animation'], sizeAdvice: 'Large', season: 'Summer' },
  { week: 41, name: 'Halloween',       mult: 1.30, genres: ['Horror', 'Thriller', 'Mystery'], sizeAdvice: 'Medium', season: 'Fall' },
  { week: 44, name: 'Thanksgiving',    mult: 1.22, genres: ['Drama', 'Comedy', 'Animation'], sizeAdvice: 'Medium', season: 'Fall' },
  { week: 48, name: 'Christmas',       mult: 1.45, sizeAdvice: 'Large', season: 'Winter' },
];
export const SEASON_OF_WEEK = (week: number): string => {
  if (week <= 8) return 'Winter';
  if (week <= 20) return 'Spring';
  if (week <= 36) return 'Summer';
  if (week <= 44) return 'Fall';
  return 'Winter';
};
export const SEASON_GENRE_BONUS: Record<string, Genre[]> = {
  Winter: ['Comedy', 'Drama', 'Romance'],
  Spring: ['Romance', 'Drama', 'Comedy'],
  Summer: ['Action', 'Sci-Fi', 'Fantasy', 'Animation'],
  Fall:   ['Drama', 'Horror', 'Thriller', 'Mystery'],
};
export function holidayFor(week: number): Holiday | undefined { return HOLIDAYS.find(h => h.week === week); }
export function nextHolidays(week: number, year: number, count = 3): { h: Holiday; weeksAway: number }[] {
  const out: { h: Holiday; weeksAway: number }[] = [];
  let w = week, y = year;
  while (out.length < count) {
    for (const h of HOLIDAYS) {
      if (h.week >= w) {
        out.push({ h, weeksAway: (h.week - w) + (y - year) * WEEKS_PER_YEAR });
        if (out.length >= count) return out;
      }
    }
    w = 1; y += 1;
  }
  return out;
}

// Audience colors — population segments aligned with color traits
export const COLORS: ColorTrait[] = ['red', 'blue', 'yellow', 'purple', 'green', 'orange'];
export const COLOR_HEX: Record<string, string> = {
  red: '#E74C3C', blue: '#3498DB', yellow: '#F1C40F', purple: '#9B59B6', green: '#2ECC71', orange: '#E67E22',
  // Legacy alias — old saves may still carry 'gold'
  gold: '#F1C40F',
};
export const COLOR_LABEL: Record<string, string> = {
  red: 'Red', blue: 'Blue', yellow: 'Yellow', purple: 'Purple', green: 'Green', orange: 'Orange',
};
// Genre → preferred color mapping (audience resonance)
export const GENRE_COLOR_AFFINITY: Record<Genre, ColorTrait> = {
  Action: 'red', Drama: 'purple', Comedy: 'yellow', Horror: 'purple', 'Sci-Fi': 'blue',
  Romance: 'red', Thriller: 'blue', Animation: 'yellow', Fantasy: 'green', Mystery: 'blue',
};

// Iconography by genre
export const GENRE_ICON: Record<Genre, { icon: string; bg: string }> = {
  Action: { icon: 'fire', bg: '#E55A3C' },
  Drama: { icon: 'drama-masks', bg: '#F5A623' },
  Comedy: { icon: 'emoticon-happy', bg: '#F8E71C' },
  Horror: { icon: 'ghost', bg: '#4A2D5E' },
  'Sci-Fi': { icon: 'rocket', bg: '#3DB5E0' },
  Romance: { icon: 'heart', bg: '#E91E63' },
  Thriller: { icon: 'knife', bg: '#37474F' },
  Animation: { icon: 'palette', bg: '#9B59B6' },
  Fantasy: { icon: 'auto-fix', bg: '#8E44AD' },
  Mystery: { icon: 'magnify', bg: '#2C3E50' },
};

export function arcGenreFit(arc: PlotArc, genre: Genre): number {
  const ideals: Record<PlotArc, Genre[]> = {
    'Man in a Hole': ['Action', 'Drama', 'Thriller', 'Sci-Fi'],
    'Rags to Riches': ['Drama', 'Comedy', 'Animation'],
    'Icarus': ['Drama', 'Thriller', 'Action'],
    'Cinderella': ['Romance', 'Comedy', 'Animation', 'Fantasy'],
    'Oedipus': ['Mystery', 'Thriller', 'Horror', 'Drama'],
    'Riches to Rags': ['Drama', 'Thriller'],
  };
  return ideals[arc].includes(genre) ? 1.18 : 0.9;
}

const FIRST_NAMES_M = ['Arthur', 'Jude', 'Al', 'Kai', 'Reza', 'Dax', 'Nico', 'Eli', 'Theo', 'Otis', 'Quinn', 'Cillian', 'Idris', 'Harlan', 'Pedro', 'Timothee', 'Hunter', 'Cole', 'Bodhi', 'Elio', 'Tariq', 'Marcus', 'Ezra', 'Felix', 'Hugo', 'Jasper', 'Liam', 'Mateo', 'Owen', 'Rafael', 'Soren', 'Wesley', 'Xander', 'Yuri', 'Zane', 'Diego', 'Caleb', 'Dante', 'Finn', 'Gabriel'];
const FIRST_NAMES_F = ['Misha', 'Caitlin', 'Doutzen', 'Leila', 'Jaz', 'Jodie', 'Maxime', 'Sienna', 'Aria', 'Yara', 'Ines', 'Soraya', 'Mira', 'Lyra', 'Saoirse', 'Zendaya', 'Florence', 'Naomi', 'Greta', 'Anya', 'Ruth', 'Beatrix', 'Aaliyah', 'Juno', 'Marlowe', 'Vesper', 'Wren', 'Astrid', 'Camille', 'Delphine', 'Elara', 'Freya', 'Gemma', 'Hazel', 'Indira', 'Jana', 'Kira', 'Luna', 'Maya', 'Nadia', 'Olive', 'Priya', 'Rosa', 'Selene', 'Talia', 'Uma', 'Vera', 'Willa', 'Xiomara', 'Zara'];
const LAST_NAMES = ['Baquero', 'Farahani', 'Ratajkowski', 'Jordan', 'Exarchopoulos', 'McDonald', 'Hartnett', 'Henrie', 'Katarina', 'Voss', 'Aldridge', 'Castellanos', 'Park', 'Okonkwo', 'Vance', 'Bellamy', 'Cruz', 'Sato', 'Marchetti', 'Kowalski', 'Lindgren', 'Halverson', 'Thorne', 'Beckett', 'Dubois', 'Ozawa', 'Falk', 'Reyes', 'Chen', 'Ahmadi', 'Singh', 'Petrov', 'Larsen', 'Mendoza', 'Volkov', 'Nakamura', 'Adeyemi', 'Bianchi', 'Caspian', 'Devereux', 'Eklund', 'Forsythe'];
// Procedural portraits — pools mimicking Box Office Sim
export const HAIR_STYLES: HairStyle[] = ['short', 'long', 'curly', 'wavy', 'buzz', 'bun', 'bald'];
export const FACIAL_HAIR: FacialHair[] = ['none', 'mustache', 'goatee', 'beard', 'stubble'];
const HAIR = ['#3a2316', '#6b3a1f', '#c8923d', '#d65a2e', '#1a1a1a', '#8a8a8a', '#ffffff', '#a83a3a', '#5a3a8a'];
const SKIN = ['#f6c69b', '#e8b48a', '#c89070', '#a4744f', '#8e5a3c', '#6e4527', '#4d2f1a'];

export function pick<T>(arr: T[], rng: () => number = Math.random): T { return arr[Math.floor(rng() * arr.length)]; }
export function randInt(min: number, max: number, rng: () => number = Math.random): number { return Math.floor(rng() * (max - min + 1)) + min; }

let _idCounter = 1;
export function uid(prefix = ''): string { _idCounter += 1; return `${prefix}${Date.now().toString(36)}_${_idCounter}_${Math.floor(Math.random() * 1e6).toString(36)}`; }

export function genName(gender?: Gender): string {
  const first = gender === 'female'
    ? pick(FIRST_NAMES_F)
    : gender === 'male'
      ? pick(FIRST_NAMES_M)
      : pick(Math.random() < 0.5 ? FIRST_NAMES_M : FIRST_NAMES_F);
  return `${first} ${pick(LAST_NAMES)}`;
}

export function genTalent(role: Role, opts: { skillMin?: number; skillMax?: number; ageMin?: number; ageMax?: number; gender?: Gender; color?: ColorTrait } = {}) {
  const skill = randInt(opts.skillMin ?? 55, opts.skillMax ?? 92);
  const fame = randInt(10, 80);
  const base = role === 'writer' ? 4 : role === 'director' ? 7 : 6;
  const salary = +(base + (skill - 55) * 0.18 + (fame - 10) * 0.12 + Math.random() * 4).toFixed(2);
  const age = randInt(opts.ageMin ?? 24, opts.ageMax ?? 58);
  // Gender: actor=male, actress=female; writer/director = override or 50/50
  let gender: Gender;
  if (opts.gender) gender = opts.gender;
  else if (role === 'actor') gender = 'male';
  else if (role === 'actress') gender = 'female';
  else gender = Math.random() < 0.5 ? 'male' : 'female';
  // Facial hair only for males with a chance
  const facialHair: FacialHair = (gender === 'male' && Math.random() < 0.4)
    ? pick(FACIAL_HAIR.filter(f => f !== 'none'))
    : 'none';
  const colorTrait: ColorTrait = opts.color || (pick(COLORS) as ColorTrait);

  // Granular skills — each stat varies ±15 around the composite skill, clipped to 30..100
  const jitter = (base: number, spread = 15) => Math.max(30, Math.min(100, Math.round(base + (Math.random() - 0.5) * 2 * spread)));
  const skillBreakdown: any = { starPower: fame };
  if (role === 'director') {
    skillBreakdown.directing  = jitter(skill, 8);   // headline stat
    skillBreakdown.leadership = jitter(skill);
    skillBreakdown.pacing     = jitter(skill);
    skillBreakdown.style      = jitter(skill);
  } else if (role === 'writer') {
    skillBreakdown.plot        = jitter(skill, 8);
    skillBreakdown.dialogue    = jitter(skill);
    skillBreakdown.structure   = jitter(skill);
    skillBreakdown.originality = jitter(skill);
  } else {
    skillBreakdown.acting   = jitter(skill, 8);
    skillBreakdown.range    = jitter(skill);
    skillBreakdown.presence = jitter(skill);
    skillBreakdown.accents  = jitter(skill);
  }

  // Genre proficiencies — each talent has 2 strong genres and 2 weak ones, rest near skill
  const allGenres = GENRES.slice();
  // Shuffle
  for (let i = allGenres.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allGenres[i], allGenres[j]] = [allGenres[j], allGenres[i]];
  }
  const strong = allGenres.slice(0, 2);
  const weak = allGenres.slice(2, 4);
  const genreSkills: any = {};
  GENRES.forEach(g => {
    if (strong.includes(g)) genreSkills[g] = jitter(skill + 12, 6);
    else if (weak.includes(g)) genreSkills[g] = jitter(skill - 18, 6);
    else genreSkills[g] = jitter(skill, 8);
  });

  return {
    id: uid('t_'), name: genName(gender), role, skill, fame, salary,
    movies: 0, reviewAvg: 0, totalBO: 0,
    avatarColor: pick(SKIN), hairColor: pick(HAIR),
    hairStyle: pick(HAIR_STYLES), facialHair,
    age, retired: false,
    gender,
    colorTrait,
    growthLog: [] as number[],
    skills: skillBreakdown,
    genreSkills,
  };
}

// Helper: get the relevant skill score for a talent given the movie's genre.
// Returns a 0..100 number combining the talent's primary craft stat + their genre proficiency.
export function effectiveSkillFor(t: { role: string; skill: number; skills?: any; genreSkills?: any }, genre: string): number {
  // Headline craft stat (falls back to legacy `skill`)
  let craft = t.skill;
  if (t.skills) {
    if (t.role === 'director' && t.skills.directing) craft = t.skills.directing;
    else if (t.role === 'writer' && t.skills.plot) craft = t.skills.plot;
    else if (t.skills.acting) craft = t.skills.acting;
  }
  const genreFit = (t.genreSkills && t.genreSkills[genre]) ?? t.skill;
  // 60% craft, 40% genre fit — emphasises craft but punishes wrong-genre casting
  return +(craft * 0.6 + genreFit * 0.4).toFixed(1);
}

// Talent CHEMISTRY — talent-to-talent color matching (NOT audience). Higher matching pairs → bonus.
// Pool of talents (writer + director + cast) → count pairwise matching colors.
export function computeChemistryBonus(colors: ColorTrait[]): number {
  if (colors.length < 2) return 0;
  let pairs = 0; let matches = 0;
  for (let i = 0; i < colors.length; i++) {
    for (let j = i + 1; j < colors.length; j++) {
      pairs += 1;
      if (colors[i] === colors[j]) matches += 1;
    }
  }
  const ratio = matches / pairs;          // 0..1
  return Math.min(0.40, ratio * 0.40);    // up to +40%
}

// NEGOTIATION: probability the talent accepts a given offer (0..1)
// Based on offer relative to talent's "expected" salary (their .salary baseline)
// Deal type also shifts expectation.
export function negotiationAcceptance(talentBaseSalary: number, offered: { salary: number; boPercent: number }, dealType: 'actor_favored' | 'middle' | 'studio_favored', talentFame: number): { accept: boolean; chance: number; reason: string } {
  const target = dealType === 'actor_favored' ? talentBaseSalary * 1.4 : dealType === 'studio_favored' ? talentBaseSalary * 0.7 : talentBaseSalary;
  const ratio = offered.salary / target;
  // Talents with high fame are pickier
  const pickiness = 0.5 + (talentFame / 200);
  let chance = ratio >= 1 ? 1 : Math.max(0, 1 - (1 - ratio) / pickiness);
  // BO % sweetens the deal
  chance += Math.min(0.2, (offered.boPercent || 0) * 0.025);
  chance = Math.min(1, chance);
  let reason = chance >= 0.85 ? 'Eager' : chance >= 0.6 ? 'Will accept' : chance >= 0.35 ? 'Considering' : chance >= 0.15 ? 'Reluctant' : 'Will reject';
  return { accept: chance >= 0.5, chance, reason };
}

// CONTRACT KINDS: cost multipliers and benefits
export interface ContractTerms { multiplier: number; description: string; }
export function contractTerms(kind: ContractKind): ContractTerms {
  if (kind === 'pack3')   return { multiplier: 2.6, description: '3-movie package — locks talent for 3 films, prepaid' };
  if (kind === 'hold5y')  return { multiplier: 4.5, description: '5-year exclusive — talent guaranteed available, +rehire fame' };
  return                  { multiplier: 1.0, description: 'Single picture — no future commitment' };
}

const TITLE_NOUNS = ['Strings', 'Echoes', 'Fragments', 'Shadows', 'Ashes', 'Tides', 'Embers', 'Whispers', 'Reckoning', 'Empire', 'Chronicle', 'Genesis', 'Revelation', 'Dawn', 'Twilight', 'Storm', 'Veil', 'Eclipse', 'Phoenix', 'Crown', 'Legacy', 'Pulse', 'Origin', 'Horizon', 'Apex', 'Inferno', 'Sanctum', 'Mirage', 'Riddle', 'Cipher'];
const TITLE_ADJ = ['Hidden', 'Lost', 'Broken', 'Forgotten', 'Eternal', 'Silent', 'Distant', 'Crimson', 'Velvet', 'Wild', 'Sacred', 'Black', 'Final', 'Last', 'First', 'Fallen'];
const TITLE_PROPER = ['Atypical', 'Strings Theory', 'Nightfall', 'Tomorrow', 'Vermillion', 'Halcyon', 'Phantom Hour', 'Solstice', 'Iron Bloom', 'The Coil', 'Riftwalker', 'Brass City'];

export function genFranchiseName(): string {
  if (Math.random() < 0.45) return pick(TITLE_PROPER);
  if (Math.random() < 0.5) return `${pick(TITLE_ADJ)} ${pick(TITLE_NOUNS)}`;
  return pick(TITLE_NOUNS);
}

export function genTitleSubtitle(franchiseName: string, brand: string, sequelNum: number): string {
  if (brand === 'Original') return franchiseName;
  if (brand === 'Sequel') return `${franchiseName} ${sequelNum}`;
  if (brand === 'Prequel') return `${franchiseName}: Origins`;
  if (brand === 'Spinoff') return `${franchiseName}: ${pick(TITLE_NOUNS)}`;
  return `${franchiseName}: ${pick(TITLE_ADJ)} Crossover`;
}

const PLOT_TEMPLATES = [
  'When a {adj} {noun} threatens the world, an unlikely hero must rise from {adj2} obscurity.',
  'A {noun} hides a secret that could shatter the {adj} balance of power forever.',
  'Two rivals are forced to confront their {adj} past when a {noun} returns from oblivion.',
  'In a city ruled by {adj} {noun}s, one outcast dares to dream of something greater.',
  'A {adj} discovery sends a family on a journey through {noun} and memory.',
  'When the {noun} falls, only a {adj} stranger can restore the broken order.',
];
const PLOT_ADJ = ['ancient', 'forbidden', 'strange', 'desperate', 'shadowy', 'glittering', 'savage', 'tender'];

export function genPlot(): string {
  const t = pick(PLOT_TEMPLATES);
  return t.replace('{adj}', pick(PLOT_ADJ)).replace('{adj2}', pick(PLOT_ADJ)).replace('{noun}', pick(TITLE_NOUNS).toLowerCase());
}

export const STUDIO_LOGOS = [
  { bg: '#1B2C7A', icon: 'moon-waning-crescent' },
  { bg: '#7A1B3C', icon: 'star' },
  { bg: '#0F4C3A', icon: 'pine-tree' },
  { bg: '#5C2E91', icon: 'eye' },
  { bg: '#C77800', icon: 'fire' },
  { bg: '#0F3A66', icon: 'compass' },
  { bg: '#7A2E0F', icon: 'sword-cross' },
  { bg: '#2E5F8C', icon: 'lightning-bolt' },
  { bg: '#3A1B7A', icon: 'crown' },
  { bg: '#1B5A3A', icon: 'leaf-maple' },
  { bg: '#7A4F1B', icon: 'feather' },
  { bg: '#5A1B2C', icon: 'castle' },
  { bg: '#2C4F5A', icon: 'anchor' },
  { bg: '#5A5A1B', icon: 'diamond-stone' },
  { bg: '#1B5A5A', icon: 'flash' },
];

export const RIVAL_NAMES = [
  'Apex Studios', 'Citadel Pictures', 'Halcyon Films', 'Vermillion Studios',
  'Northstar Pictures', 'Obsidian Films', 'Solstice Studios', 'Meridian Pictures',
  'Atlas Cinema', 'Orion Films', 'Zenith Studios', 'Empire Pictures',
  'Pinnacle Films', 'Cosmos Studios',
];

// ---------------- RELATIONSHIPS ----------------
// Pairwise studio relationship score, key = sorted ids joined.
// -100 = bitter rivals, 0 = neutral, +100 = close allies
export function relKey(a: string, b: string): string {
  return a < b ? `${a}__${b}` : `${b}__${a}`;
}
export function getRel(rels: Record<string, number> | undefined, a: string, b: string): number {
  if (!rels) return 0;
  return rels[relKey(a, b)] ?? 0;
}
export function relLabel(score: number): { label: Relationship; color: string; descriptor: string } {
  if (score >= 25) return { label: 'friend', color: '#2ECC71', descriptor: 'Friendship' };
  if (score <= -25) return { label: 'rival', color: '#E74C3C', descriptor: 'Rivalship' };
  return { label: 'neutral', color: '#F1C40F', descriptor: 'Neutralship' };
}
export function nudgeRelInPlace(rels: Record<string, number>, a: string, b: string, delta: number): number {
  const k = relKey(a, b);
  const next = Math.max(-100, Math.min(100, (rels[k] ?? 0) + delta));
  rels[k] = next;
  return next;
}

// Reviews — procedural 5-star + 6 sources (3 audience + 3 critic)
const AUDIENCE_SOURCES = ['CineCrowd', 'PopcornVote', 'StreamWatch'];
const CRITIC_SOURCES = ['The Reel', 'Lens & Frame', 'Backlot Daily'];
const QUOTES_HIGH = ['A staggering, generation-defining piece.', 'Electrifying performances throughout.', 'Pure cinematic magic.', 'Will be talked about for years.', 'A triumph in every frame.'];
const QUOTES_MID = ['Solid, if uneven in places.', 'Hits more often than it misses.', 'A workmanlike effort with bright spots.', 'Watchable, sometimes inspired.'];
const QUOTES_LOW = ['Misses the mark badly.', 'A disappointing slog.', 'Forgettable from the opening reel.', 'A waste of a strong premise.'];
export function generateReviews(criticScore: number): { source: string; type: 'audience' | 'critic'; score: number; quote: string }[] {
  const out: { source: string; type: 'audience' | 'critic'; score: number; quote: string }[] = [];
  for (const src of AUDIENCE_SOURCES) {
    const variance = (Math.random() - 0.5) * 20;
    const stars = Math.max(0.5, Math.min(5, +((criticScore + variance + 5) / 20).toFixed(1)));
    const quote = stars >= 4 ? pick(QUOTES_HIGH) : stars >= 2.5 ? pick(QUOTES_MID) : pick(QUOTES_LOW);
    out.push({ source: src, type: 'audience', score: stars, quote });
  }
  for (const src of CRITIC_SOURCES) {
    const variance = (Math.random() - 0.5) * 18;
    const stars = Math.max(0.5, Math.min(5, +((criticScore + variance) / 20).toFixed(1)));
    const quote = stars >= 4 ? pick(QUOTES_HIGH) : stars >= 2.5 ? pick(QUOTES_MID) : pick(QUOTES_LOW);
    out.push({ source: src, type: 'critic', score: stars, quote });
  }
  return out;
}

// Deal economics
export function dealTerms(baseSalary: number, type: 'actor_favored' | 'middle' | 'studio_favored'): { salary: number; boPercent: number } {
  if (type === 'actor_favored')   return { salary: +(baseSalary * 1.4).toFixed(2), boPercent: 6 };
  if (type === 'studio_favored')  return { salary: +(baseSalary * 0.7).toFixed(2), boPercent: 0 };
  return                          { salary: +baseSalary.toFixed(2), boPercent: 2.5 };
}


// ---------------- STREAMING SERVICES ----------------
// Subscription tier helpers and procedural service names.
export const TIER_PERIOD_MONTHS: Record<TierPeriod, number> = {
  monthly: 1,
  quarterly: 3,
  biannual: 6,
  yearly: 12,
};
export const TIER_PERIOD_LABEL: Record<TierPeriod, string> = {
  monthly: 'Monthly',
  quarterly: '3-Month',
  biannual: '6-Month',
  yearly: 'Yearly',
};

// Generate the player's three default starter tiers (editable on launch).
export function defaultTiers(): SubscriptionTier[] {
  return [
    { id: uid('tier_'), name: 'Basic',    period: 'monthly', price:  9.99, screens: 1, users: 1, isExclusive: false },
    { id: uid('tier_'), name: 'Standard', period: 'monthly', price: 14.99, screens: 2, users: 4, isExclusive: false },
    { id: uid('tier_'), name: 'Premium',  period: 'monthly', price: 19.99, screens: 4, users: 6, isExclusive: true  },
  ];
}

const SERVICE_SUFFIX = ['+', ' Stream', ' Now', ' Play', ' Plus', ' One', ' Reel', ' Flix', ' On Demand', ' Channel'];
export function genServiceName(studioName: string): string {
  // Take the first word of the studio name + a streaming-y suffix
  const first = studioName.split(/\s+/)[0] || studioName;
  return first + pick(SERVICE_SUFFIX);
}

export function effectiveMonthlyPrice(t: SubscriptionTier): number {
  return t.price / TIER_PERIOD_MONTHS[t.period];
}

// Compute weekly subscriber growth for a service.
// Returns the new total subscriber count + per-tier breakdown.
// Per-tier catalog access: respects service.isExclusive, service.exclusiveMovieIds, and movieTierAccess.
export function recomputeStreamingSubs(args: {
  service: StreamingService;
  catalogQuality: number;   // 0..100 — average critic score of catalog
  catalogSize: number;      // count of titles
  studioReputation: number; // 0..100
  population: number;       // 0..1 normalised target audience reachable
  weeksRunning: number;
}): { totalSubs: number; tierSubs: Record<string, number>; monthlyRevenue: number } {
  const { service, catalogQuality, catalogSize, studioReputation, weeksRunning } = args;
  if (!service.tiers.length) return { totalSubs: 0, tierSubs: {}, monthlyRevenue: 0 };

  // Compute per-tier accessible catalog count (for content gating)
  const topTierIdx = service.tiers.length - 1;
  const tierAccessibleCount: number[] = service.tiers.map((tier, ix) => {
    let count = 0;
    service.catalogMovieIds.forEach(mid => {
      // If a per-movie tierAccess map says specific tiers, respect it
      const explicit = service.movieTierAccess?.[mid];
      if (explicit && explicit.length) {
        if (explicit.includes(tier.id)) count++;
        return;
      }
      // Service-level exclusivity: only top tier sees catalog
      if (service.isExclusive && ix !== topTierIdx) return;
      // Movie-level exclusivity (gates non-top tiers)
      if (service.exclusiveMovieIds?.includes(mid) && ix !== topTierIdx) return;
      // Tier-level isExclusive: tier only carries movies where this tier is in their access list
      if (tier.isExclusive) {
        // Tier is "exclusive content gated" — sees only movies explicitly assigned to it
        return;
      }
      count++;
    });
    return count;
  });

  // Demand multiplier from catalog & reputation
  const sizeFactor = Math.min(1, catalogSize / 25);            // saturates around 25 titles
  const qualityFactor = Math.max(0, (catalogQuality - 40) / 60); // 0 below 40, 1 at 100
  const repFactor = Math.max(0, studioReputation / 100);
  const desirability = (0.45 * sizeFactor + 0.35 * qualityFactor + 0.2 * repFactor); // 0..1

  // Each tier's draw is inversely related to its effective monthly price AND scaled by its accessible catalog size.
  const baseDrawPerTier = service.tiers.map((t, ix) => {
    const effPrice = effectiveMonthlyPrice(t);
    const valueScore = Math.max(0.2, (1 / Math.max(2, effPrice)) * 30);  // cheap = high draw
    const benefitScore = Math.min(2, 0.5 + t.screens * 0.15 + t.users * 0.1);
    // Tier accessible content fraction: 0..1 (full catalog = 1)
    const accessFraction = catalogSize > 0 ? Math.min(1, tierAccessibleCount[ix] / Math.max(1, catalogSize)) : 0.5;
    // Fully-empty tier draws very few subs; full-catalog tier draws full
    const accessMult = 0.2 + 0.8 * accessFraction;
    return valueScore * benefitScore * accessMult;
  });
  const totalDraw = baseDrawPerTier.reduce((a, b) => a + b, 0) || 1;

  // World market is bounded — assume up to 80M households reachable per service ceiling
  const ceiling = 80_000_000;
  const targetTotal = Math.round(ceiling * desirability * (0.4 + Math.min(1, weeksRunning / 96) * 0.6));

  // Smooth toward target
  const current = service.subscribers || 0;
  const drift = (targetTotal - current) * 0.07; // ~7% per week toward target
  const churn = current * 0.012;                // 1.2% weekly churn
  const newTotal = Math.max(0, Math.round(current + drift - churn));

  const tierSubs: Record<string, number> = {};
  service.tiers.forEach((t, i) => {
    tierSubs[t.id] = Math.round(newTotal * (baseDrawPerTier[i] / totalDraw));
  });

  // Revenue: each tier contributes (subs × monthly-equivalent price)
  let monthlyRevenue = 0;
  service.tiers.forEach((t, i) => {
    const subs = tierSubs[t.id] || 0;
    monthlyRevenue += subs * effectiveMonthlyPrice(t);
  });
  // Convert to $M
  monthlyRevenue = +(monthlyRevenue / 1_000_000).toFixed(3);
  return { totalSubs: newTotal, tierSubs, monthlyRevenue };
}

export function streamingLaunchCost(): number {
  return 0.2; // $200M (in $B) one-time setup cost
}

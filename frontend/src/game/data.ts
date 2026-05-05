import { Genre, MovieType, PlotArc, Rating, Role, ColorTrait } from './types';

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

// Holidays — weeks within 48 calendar; bonus multiplier applied to opening BO if release week matches and (genres list is empty OR genre matches)
export interface Holiday { week: number; name: string; mult: number; genres?: Genre[]; sizeAdvice: 'Small' | 'Medium' | 'Large'; }
export const HOLIDAYS: Holiday[] = [
  { week: 8,  name: 'Valentines',     mult: 1.20, genres: ['Romance', 'Comedy', 'Drama'], sizeAdvice: 'Small' },
  { week: 13, name: 'Easter',         mult: 1.15, genres: ['Animation', 'Fantasy', 'Comedy'], sizeAdvice: 'Small' },
  { week: 21, name: 'Memorial Day',   mult: 1.30, sizeAdvice: 'Large' },
  { week: 26, name: 'Summer',         mult: 1.35, genres: ['Action', 'Sci-Fi', 'Fantasy'], sizeAdvice: 'Large' },
  { week: 41, name: 'Halloween',      mult: 1.25, genres: ['Horror', 'Thriller', 'Mystery'], sizeAdvice: 'Medium' },
  { week: 44, name: 'Thanksgiving',   mult: 1.18, sizeAdvice: 'Medium' },
  { week: 48, name: 'Christmas',      mult: 1.40, sizeAdvice: 'Large' },
];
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
export const COLORS: ColorTrait[] = ['red', 'blue', 'gold', 'purple', 'green'];
export const COLOR_HEX: Record<ColorTrait, string> = {
  red: '#E74C3C', blue: '#3498DB', gold: '#F1C40F', purple: '#9B59B6', green: '#2ECC71',
};
// Genre → preferred color mapping (audience resonance)
export const GENRE_COLOR_AFFINITY: Record<Genre, ColorTrait> = {
  Action: 'red', Drama: 'purple', Comedy: 'gold', Horror: 'purple', 'Sci-Fi': 'blue',
  Romance: 'red', Thriller: 'blue', Animation: 'gold', Fantasy: 'green', Mystery: 'blue',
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

const FIRST_NAMES = ['Arthur', 'Misha', 'Caitlin', 'Jude', 'Doutzen', 'Leila', 'Al', 'Jaz', 'Jodie', 'Maxime', 'Sienna', 'Aria', 'Kai', 'Reza', 'Yara', 'Dax', 'Nico', 'Ines', 'Eli', 'Soraya', 'Theo', 'Mira', 'Otis', 'Lyra', 'Quinn', 'Saoirse', 'Cillian', 'Zendaya', 'Florence', 'Idris', 'Naomi', 'Harlan', 'Pedro', 'Greta', 'Anya', 'Timothee', 'Hunter', 'Ruth', 'Cole', 'Beatrix', 'Aaliyah', 'Bodhi', 'Elio', 'Juno', 'Marlowe', 'Tariq', 'Vesper', 'Wren'];
const LAST_NAMES = ['Baquero', 'Farahani', 'Ratajkowski', 'Jordan', 'Exarchopoulos', 'McDonald', 'Hartnett', 'Henrie', 'Katarina', 'Voss', 'Aldridge', 'Castellanos', 'Park', 'Okonkwo', 'Vance', 'Bellamy', 'Cruz', 'Sato', 'Marchetti', 'Kowalski', 'Lindgren', 'Halverson', 'Thorne', 'Beckett', 'Dubois', 'Ozawa', 'Falk', 'Reyes', 'Chen', 'Ahmadi', 'Singh', 'Petrov', 'Larsen', 'Mendoza', 'Volkov', 'Nakamura', 'Adeyemi', 'Bianchi', 'Caspian', 'Devereux', 'Eklund', 'Forsythe'];
const HAIR = ['#3a2316', '#6b3a1f', '#c8923d', '#d65a2e', '#1a1a1a', '#8a8a8a', '#ffffff'];
const SKIN = ['#f6c69b', '#e8b48a', '#c89070', '#a4744f', '#8e5a3c', '#6e4527', '#4d2f1a'];

export function pick<T>(arr: T[], rng: () => number = Math.random): T { return arr[Math.floor(rng() * arr.length)]; }
export function randInt(min: number, max: number, rng: () => number = Math.random): number { return Math.floor(rng() * (max - min + 1)) + min; }

let _idCounter = 1;
export function uid(prefix = ''): string { _idCounter += 1; return `${prefix}${Date.now().toString(36)}_${_idCounter}_${Math.floor(Math.random() * 1e6).toString(36)}`; }

export function genName(): string { return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`; }

export function genTalent(role: Role, opts: { skillMin?: number; skillMax?: number; ageMin?: number; ageMax?: number } = {}) {
  const skill = randInt(opts.skillMin ?? 55, opts.skillMax ?? 92);
  const fame = randInt(10, 80);
  const base = role === 'writer' ? 4 : role === 'director' ? 7 : 6;
  const salary = +(base + (skill - 55) * 0.18 + (fame - 10) * 0.12 + Math.random() * 4).toFixed(2);
  const age = randInt(opts.ageMin ?? 24, opts.ageMax ?? 58);
  return {
    id: uid('t_'), name: genName(), role, skill, fame, salary,
    movies: 0, reviewAvg: 0, totalBO: 0,
    avatarColor: pick(SKIN), hairColor: pick(HAIR),
    age, retired: false,
    colorTrait: pick(COLORS) as ColorTrait,
    growthLog: [] as number[],
  };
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
];

export const RIVAL_NAMES = ['Apex Studios', 'Citadel Pictures', 'Halcyon Films', 'Vermillion Studios', 'Northstar Pictures', 'Obsidian Films', 'Solstice Studios', 'Meridian Pictures'];

// Deal economics
export function dealTerms(baseSalary: number, type: 'actor_favored' | 'middle' | 'studio_favored'): { salary: number; boPercent: number } {
  if (type === 'actor_favored')   return { salary: +(baseSalary * 1.4).toFixed(2), boPercent: 6 };
  if (type === 'studio_favored')  return { salary: +(baseSalary * 0.7).toFixed(2), boPercent: 0 };
  return                          { salary: +baseSalary.toFixed(2), boPercent: 2.5 };
}

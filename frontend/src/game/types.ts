export type Role = 'writer' | 'director' | 'lead_actor' | 'lead_actress' | 'support_actor' | 'support_actress';

export type MovieType = 'Action' | 'Drama' | 'Comedy' | 'Horror' | 'Sci-Fi' | 'Romance' | 'Thriller' | 'Animation' | 'Fantasy' | 'Mystery';
export type Genre = MovieType;
export type PlotArc = 'Man in a Hole' | 'Rags to Riches' | 'Icarus' | 'Cinderella' | 'Oedipus' | 'Riches to Rags';
export type Rating = 'G' | 'PG' | 'PG-13' | 'R';
export type Brand = 'Original' | 'Sequel' | 'Prequel' | 'Spinoff' | 'Crossover';
export type MovieStatus = 'production' | 'released';
export type ColorTrait = 'red' | 'blue' | 'yellow' | 'purple' | 'green' | 'orange';
export type Gender = 'male' | 'female';
export type Relationship = 'rival' | 'neutral' | 'friend';
export type DealType = 'actor_favored' | 'middle' | 'studio_favored';
export type ContractKind = 'single' | 'pack3' | 'hold5y';
export type HairStyle = 'short' | 'long' | 'curly' | 'wavy' | 'buzz' | 'bun' | 'bald';
export type FacialHair = 'none' | 'mustache' | 'goatee' | 'beard' | 'stubble';

export interface Talent {
  id: string;
  name: string;
  role: Role;
  skill: number;
  fame: number;
  salary: number;
  movies: number;
  reviewAvg: number;
  totalBO: number;
  avatarColor: string;     // skin
  hairColor: string;
  hairStyle: HairStyle;
  facialHair: FacialHair;
  age: number;             // 22-78
  retired: boolean;
  gender: Gender;
  colorTrait: ColorTrait;  // chemistry with other talents sharing the same color
  growthLog: number[];     // recent fame deltas (last 6)
  underContract?: { studioId: string; remainingMovies?: number; expiresWeek?: number; expiresYear?: number; rehireBonus: number };
}

export interface Franchise {
  id: string;
  name: string;
  studioId: string;
  movieIds: string[];
  popularity: number;
  iconKey: string;
  iconBg: string;
  lastReleasedWeek: number;
  lastReleasedYear: number;
}

export interface Movie {
  id: string;
  title: string;
  type: MovieType;
  genre: Genre;
  plotArc: PlotArc;
  rating: Rating;
  runtime: number;
  brand: Brand;
  franchiseId?: string;
  parentMovieId?: string;
  crossoverFranchiseIds?: string[];
  studioId: string;
  writerId: string;
  directorId: string;
  cast: { talentId: string; role: Role; dealType: DealType; contractKind: ContractKind; salary: number; boPercent: number; roleName?: string; roleDescription?: string }[];
  budget: number;
  marketingBudget: number;
  weeksToRelease: number;
  status: MovieStatus;
  criticScore: number;
  boxOffice: number;
  weeklyBO: number[];
  releaseWeek: number;
  releaseYear: number;
  iconKey: string;
  iconBg: string;
  awards: number;
  plot: string;
  reviews?: { source: string; type: 'audience' | 'critic'; score: number; quote: string }[];
  fatiguePenalty: number;   // -% applied at release (0 if none)
  chemistryBonus: number;   // +% applied at release (cast color chemistry)
  holidayBonus: number;     // +% applied at release (0 if none)
}

export interface Studio {
  id: string;
  name: string;
  logoBg: string;
  logoIcon: string;
  cash: number;
  totalBO: number;
  releases: number;
  awards: number;
  rating: number;
  isPlayer: boolean;
}

export interface AudienceSegment {
  label: string;            // e.g. "Male 18-35"
  share: number;            // 0..1
  preferredColor: ColorTrait;
  preferredGenres: Genre[];
}

export interface GameState {
  initialized: boolean;
  week: number;             // 1..48
  year: number;
  player: Studio;
  rivals: Studio[];
  movies: Movie[];
  talents: Talent[];
  franchises: Franchise[];
  audience: AudienceSegment[];
  newsLog: { week: number; year: number; text: string }[];
  // Pairwise studio relationship score, key = relKey(idA, idB), -100 (rival) .. +100 (friend)
  relationships: Record<string, number>;
}

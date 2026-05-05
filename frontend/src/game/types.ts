export type Role = 'writer' | 'director' | 'lead_actor' | 'lead_actress' | 'support_actor' | 'support_actress';

export type MovieType = 'Action' | 'Drama' | 'Comedy' | 'Horror' | 'Sci-Fi' | 'Romance' | 'Thriller' | 'Animation' | 'Fantasy' | 'Mystery';
export type Genre = MovieType;
export type PlotArc = 'Man in a Hole' | 'Rags to Riches' | 'Icarus' | 'Cinderella' | 'Oedipus' | 'Riches to Rags';
export type Rating = 'G' | 'PG' | 'PG-13' | 'R';
export type Brand = 'Original' | 'Sequel' | 'Prequel' | 'Spinoff' | 'Crossover';
export type MovieStatus = 'production' | 'released';

export interface Talent {
  id: string;
  name: string;
  role: Role;
  skill: number;       // 50-100
  fame: number;        // 0-100
  salary: number;      // millions
  movies: number;
  reviewAvg: number;
  totalBO: number;     // billions
  avatarColor: string;
  hairColor: string;
}

export interface Franchise {
  id: string;
  name: string;
  studioId: string;     // owning studio (player or rival)
  movieIds: string[];
  popularity: number;   // 0-100
  iconKey: string;
  iconBg: string;
}

export interface Movie {
  id: string;
  title: string;
  type: MovieType;
  genre: Genre;
  plotArc: PlotArc;
  rating: Rating;
  runtime: number;       // minutes
  brand: Brand;
  franchiseId?: string;  // primary franchise
  parentMovieId?: string;// for sequel/prequel/spinoff
  crossoverFranchiseIds?: string[]; // additional franchise ids
  studioId: string;
  writerId: string;
  directorId: string;
  cast: { talentId: string; role: Role }[];
  budget: number;        // production budget M
  marketingBudget: number; // M
  weeksToRelease: number; // counts down during production
  status: MovieStatus;
  criticScore: number;   // 0-100
  boxOffice: number;     // billions accumulated
  weeklyBO: number[];    // per-week BO during release run
  releaseWeek: number;
  releaseYear: number;
  iconKey: string;
  iconBg: string;
  awards: number;
  plot: string;
}

export interface Studio {
  id: string;
  name: string;
  logoBg: string;
  logoIcon: string;
  cash: number;          // billions
  totalBO: number;       // billions
  releases: number;
  awards: number;
  rating: number;        // 1-5 stars
  isPlayer: boolean;
}

export interface GameState {
  initialized: boolean;
  week: number;
  year: number;
  player: Studio;
  rivals: Studio[];
  movies: Movie[];
  talents: Talent[];
  franchises: Franchise[];
  newsLog: { week: number; year: number; text: string }[];
}

export type UserRole = 'user' | 'admin';

export interface WatchlistEntry {
  itemId: string;
  itemType: 'movie' | 'series';
  slug: string;
  addedAt: string;
}

export interface WatchHistoryEntry {
  itemId: string;
  itemType: 'movie' | 'series';
  slug: string;
  title: string;
  posterUrl: string;
  progressSeconds: number;
  durationSeconds: number;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeTitle?: string;
  watchedAt: string;
}

export interface UserRecord {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  avatar: string;
  role: UserRole;
  isBlocked: boolean;
  watchlist: WatchlistEntry[];
  watchHistory: WatchHistoryEntry[];
  resetTokenHash?: string | null;
  resetTokenExpires?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ArtworkTheme {
  accent: string;
  secondary: string;
  surface: string;
  motif: 'orbital' | 'noir' | 'alpine' | 'abyssal' | 'desert' | 'crown' | 'amber' | 'crimson';
  tagline: string;
}

export interface MovieRecord {
  _id: string;
  title: string;
  slug: string;
  description: string;
  posterUrl: string;
  backdropUrl: string;
  previewImages: string[];
  trailerUrl: string;
  authorizedVideoUrl: string;
  genres: string[];
  releaseDate: string;
  duration: string;
  durationMinutes: number;
  rating: number;
  ratingLabel: string;
  director: string;
  cast: string[];
  language: string;
  views: number;
  featured: boolean;
  heroSlide: boolean;
  upcoming: boolean;
  published: boolean;
  isSampleData: boolean;
  artworkTheme?: ArtworkTheme;
  createdAt: string;
  updatedAt: string;
}

export interface EpisodeRecord {
  episodeNumber: number;
  title: string;
  description: string;
  duration: string;
  durationMinutes: number;
  thumbnailUrl: string;
  authorizedVideoUrl: string;
  airDate: string;
}

export interface SeasonRecord {
  seasonNumber: number;
  title: string;
  releaseYear: number;
  episodes: EpisodeRecord[];
}

export interface SeriesRecord {
  _id: string;
  title: string;
  slug: string;
  description: string;
  posterUrl: string;
  backdropUrl: string;
  trailerUrl: string;
  seasons: SeasonRecord[];
  genres: string[];
  releaseDate: string;
  rating: number;
  ratingLabel: string;
  creator: string;
  cast: string[];
  language: string;
  views: number;
  featured: boolean;
  published: boolean;
  isSampleData: boolean;
  artworkTheme?: ArtworkTheme;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryRecord {
  _id: string;
  name: string;
  slug: string;
  type: 'movie' | 'series' | 'both';
  createdAt: string;
  updatedAt: string;
}

export interface HomepageConfigRecord {
  _id: string;
  heroMovieSlugs: string[];
  featuredMovieSlug: string;
  featuredSeriesSlug: string;
  mostViewedSlugs: string[];
  popularRowOneSlugs: string[];
  popularRowTwoSlugs: string[];
  trendingSeriesSlugs: string[];
  sectionOrder: string[];
  updatedAt: string;
}

export interface ContactMessageRecord {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

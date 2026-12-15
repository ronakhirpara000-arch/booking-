export interface ArtworkTheme {
  accent: string;
  secondary: string;
  surface: string;
  motif: 'orbital' | 'noir' | 'alpine' | 'abyssal' | 'desert' | 'crown' | 'amber' | 'crimson';
  tagline: string;
}

export interface Movie {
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

export interface Episode {
  episodeNumber: number;
  title: string;
  description: string;
  duration: string;
  durationMinutes: number;
  thumbnailUrl: string;
  authorizedVideoUrl: string;
  airDate: string;
}

export interface Season {
  seasonNumber: number;
  title: string;
  releaseYear: number;
  episodes: Episode[];
}

export interface Series {
  _id: string;
  title: string;
  slug: string;
  description: string;
  posterUrl: string;
  backdropUrl: string;
  trailerUrl: string;
  seasons: Season[];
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

export interface Category {
  _id: string;
  name: string;
  slug: string;
  type: 'movie' | 'series' | 'both';
}

export interface WatchlistEntry {
  itemId: string;
  itemType: 'movie' | 'series';
  slug: string;
  addedAt: string;
}

export interface HydratedWatchlistItem extends WatchlistEntry {
  item: Movie | Series;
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

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'user' | 'admin';
  isBlocked: boolean;
  watchlist: WatchlistEntry[];
  watchHistory: WatchHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface HomepageConfig {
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

export interface HomepagePayload {
  config: HomepageConfig;
  categories: Category[];
  heroMovies: Movie[];
  mostViewed: Movie[];
  featuredMovie: Movie | null;
  popularRowOne: Movie[];
  popularRowTwo: Movie[];
  featuredSeries: Series | null;
  trendingSeries: Series[];
  allMovies: Movie[];
}

export interface AdminDashboardPayload {
  stats: {
    totalMovies: number;
    totalSeries: number;
    totalUsers: number;
    totalCategories: number;
    publishedMovies: number;
    upcomingMovies: number;
  };
  databaseMode: 'mongodb' | 'local-json';
  recentContent: Array<{
    _id: string;
    title: string;
    slug: string;
    type: 'movie' | 'series';
    published: boolean;
    rating: number;
    createdAt: string;
  }>;
  homepageConfig: HomepageConfig;
}

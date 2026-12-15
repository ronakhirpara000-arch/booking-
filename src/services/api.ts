import type {
  AdminDashboardPayload,
  Category,
  HomepageConfig,
  HomepagePayload,
  HydratedWatchlistItem,
  Movie,
  Series,
  UserProfile,
  WatchHistoryEntry,
  WatchlistEntry,
} from '../types/media';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

// JWT kept strictly in JS memory — never persisted to localStorage or sessionStorage
let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryAuthToken) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : {};

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return data as T;
}

export const api = {
  // Auth
  getAdminStatus: () =>
    apiRequest<{ adminSetupRequired: boolean; hasAdmin: boolean }>('/api/auth/admin-status'),

  bootstrapAdmin: (body: { name: string; email: string; password: string }) =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/bootstrap-admin', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  register: (body: { name: string; email: string; password: string }) =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  me: () => apiRequest<{ user: UserProfile }>('/api/auth/me'),

  forgotPassword: (email: string) =>
    apiRequest<{ message: string; previewResetCode?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token: string, password: string) =>
    apiRequest<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    }),

  // Homepage & Catalog
  getHomepage: () => apiRequest<HomepagePayload>('/api/homepage'),

  getMovies: (params?: {
    genre?: string;
    upcoming?: boolean;
    sort?: string;
    page?: number;
    limit?: number;
    all?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.genre && params.genre !== 'All') qs.set('genre', params.genre);
    if (typeof params?.upcoming === 'boolean') qs.set('upcoming', String(params.upcoming));
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.all) qs.set('all', 'true');
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<{ items: Movie[]; total: number; page: number; pages: number }>(
      `/api/movies${query}`
    );
  },

  getMovieBySlug: (slug: string) =>
    apiRequest<{ movie: Movie; similar: Movie[] }>(`/api/movies/${encodeURIComponent(slug)}`),

  getUpcomingMovies: () => apiRequest<{ items: Movie[] }>('/api/movies/upcoming'),

  getSeries: (params?: { genre?: string; page?: number; limit?: number; all?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.genre && params.genre !== 'All') qs.set('genre', params.genre);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.all) qs.set('all', 'true');
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<{ items: Series[]; total: number; page: number; pages: number }>(
      `/api/series${query}`
    );
  },

  getSeriesBySlug: (slug: string) =>
    apiRequest<{ series: Series; similar: Series[] }>(`/api/series/${encodeURIComponent(slug)}`),

  getCategories: () => apiRequest<{ categories: Category[] }>('/api/categories'),

  search: (q: string) =>
    apiRequest<{ query: string; total: number; movies: Movie[]; series: Series[] }>(
      `/api/search?q=${encodeURIComponent(q)}`
    ),

  sendContact: (body: { name: string; email: string; subject: string; message: string }) =>
    apiRequest<{ message: string; id: string }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // User Watchlist, Watch History & Profile
  getWatchlist: () =>
    apiRequest<{ watchlist: WatchlistEntry[]; items: HydratedWatchlistItem[] }>('/api/watchlist'),

  addWatchlist: (entry: { itemId: string; itemType: 'movie' | 'series'; slug: string }) =>
    apiRequest<{ watchlist: WatchlistEntry[] }>('/api/watchlist', {
      method: 'POST',
      body: JSON.stringify(entry),
    }),

  removeWatchlist: (itemId: string) =>
    apiRequest<{ watchlist: WatchlistEntry[] }>(`/api/watchlist/${encodeURIComponent(itemId)}`, {
      method: 'DELETE',
    }),

  getWatchHistory: () => apiRequest<{ watchHistory: WatchHistoryEntry[] }>('/api/watch-history'),

  saveWatchHistory: (entry: Omit<WatchHistoryEntry, 'watchedAt'>) =>
    apiRequest<{ watchHistory: WatchHistoryEntry[] }>('/api/watch-history', {
      method: 'POST',
      body: JSON.stringify(entry),
    }),

  updateProfile: (body: {
    name?: string;
    avatar?: string;
    currentPassword?: string;
    newPassword?: string;
  }) =>
    apiRequest<{ user: UserProfile }>('/api/users/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  // Admin
  getAdminDashboard: () => apiRequest<AdminDashboardPayload>('/api/admin/dashboard'),

  getAdminUsers: () => apiRequest<{ users: UserProfile[] }>('/api/admin/users'),

  updateAdminUser: (id: string, body: { role?: 'user' | 'admin'; isBlocked?: boolean }) =>
    apiRequest<{ user: UserProfile }>(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  updateHomepageConfig: (body: Partial<HomepageConfig>) =>
    apiRequest<{ config: HomepageConfig }>('/api/admin/homepage', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    return apiRequest<{ url: string; filename: string; size: number }>('/api/admin/upload', {
      method: 'POST',
      body: formData,
    });
  },

  createMovie: (body: Partial<Movie>) =>
    apiRequest<{ movie: Movie }>('/api/movies', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateMovie: (id: string, body: Partial<Movie>) =>
    apiRequest<{ movie: Movie }>(`/api/movies/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  deleteMovie: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/movies/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createSeries: (body: Partial<Series>) =>
    apiRequest<{ series: Series }>('/api/series', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateSeries: (id: string, body: Partial<Series>) =>
    apiRequest<{ series: Series }>(`/api/series/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  deleteSeries: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/series/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createCategory: (body: { name: string; slug?: string; type: 'movie' | 'series' | 'both' }) =>
    apiRequest<{ category: Category }>('/api/categories', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateCategory: (
    id: string,
    body: { name?: string; slug?: string; type?: 'movie' | 'series' | 'both' }
  ) =>
    apiRequest<{ category: Category }>(`/api/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  deleteCategory: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

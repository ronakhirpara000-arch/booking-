import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { isMongoConnected } from '../config/db.ts';
import {
  CategoryModel,
  ContactMessageModel,
  HomepageConfigModel,
} from '../models/Category.ts';
import { MovieModel } from '../models/Movie.ts';
import { SeriesModel } from '../models/Series.ts';
import { UserModel } from '../models/User.ts';
import {
  SEED_CATEGORIES,
  SEED_HOMEPAGE_CONFIG,
  SEED_MOVIES,
  SEED_SERIES,
} from '../data/seedData.ts';
import type {
  CategoryRecord,
  ContactMessageRecord,
  HomepageConfigRecord,
  MovieRecord,
  SeriesRecord,
  UserRecord,
  WatchHistoryEntry,
  WatchlistEntry,
} from '../types.ts';

interface RuntimeStore {
  users: UserRecord[];
  movies: MovieRecord[];
  series: SeriesRecord[];
  categories: CategoryRecord[];
  homepageConfig: HomepageConfigRecord;
  contactMessages: ContactMessageRecord[];
}

const STORE_FILE = path.resolve(process.cwd(), 'backend/data/runtime-store.json');

let memoryStore: RuntimeStore | null = null;

function createInitialStore(): RuntimeStore {
  return {
    users: [],
    movies: structuredClone(SEED_MOVIES),
    series: structuredClone(SEED_SERIES),
    categories: structuredClone(SEED_CATEGORIES),
    homepageConfig: structuredClone(SEED_HOMEPAGE_CONFIG),
    contactMessages: [],
  };
}

function getLocalStore(): RuntimeStore {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8')) as Partial<RuntimeStore>;
      const base = createInitialStore();
      memoryStore = {
        users: Array.isArray(parsed.users) ? parsed.users : base.users,
        movies: Array.isArray(parsed.movies) && parsed.movies.length > 0 ? parsed.movies : base.movies,
        series: Array.isArray(parsed.series) && parsed.series.length > 0 ? parsed.series : base.series,
        categories:
          Array.isArray(parsed.categories) && parsed.categories.length > 0
            ? parsed.categories
            : base.categories,
        homepageConfig: parsed.homepageConfig ? { ...base.homepageConfig, ...parsed.homepageConfig } : base.homepageConfig,
        contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
      };
      return memoryStore;
    }
  } catch (err) {
    console.warn('[Movie Love Store] Could not read local store file, initializing fresh store:', err);
  }
  memoryStore = createInitialStore();
  persistLocalStore();
  return memoryStore;
}

function persistLocalStore(): void {
  if (!memoryStore) return;
  try {
    fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(memoryStore, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Movie Love Store] Failed to write local store:', err);
  }
}

function toPlain<T>(doc: unknown): T {
  const raw = JSON.parse(JSON.stringify(doc)) as Record<string, unknown>;
  if (raw._id !== undefined) {
    raw._id = String(raw._id);
  }
  return raw as T;
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export async function initializeDataStore(): Promise<void> {
  if (isMongoConnected()) {
    const [movieCount, seriesCount, catCount, hpCount] = await Promise.all([
      MovieModel.countDocuments(),
      SeriesModel.countDocuments(),
      CategoryModel.countDocuments(),
      HomepageConfigModel.countDocuments(),
    ]);

    if (catCount === 0) {
      await CategoryModel.insertMany(
        SEED_CATEGORIES.map(({ _id: _ignore, ...rest }) => rest)
      );
    }
    if (movieCount === 0) {
      await MovieModel.insertMany(
        SEED_MOVIES.map(({ _id: _ignore, ...rest }) => rest)
      );
    }
    if (seriesCount === 0) {
      await SeriesModel.insertMany(
        SEED_SERIES.map(({ _id: _ignore, ...rest }) => rest)
      );
    }
    if (hpCount === 0) {
      const { _id: _ignore, ...hpRest } = SEED_HOMEPAGE_CONFIG;
      await HomepageConfigModel.create(hpRest);
    }
  } else {
    getLocalStore();
  }

  // If explicit ADMIN_EMAIL + ADMIN_PASSWORD env vars are configured, ensure that admin account exists
  const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envAdminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envAdminEmail && envAdminPassword && envAdminPassword.length >= 8) {
    const existing = await repo.findUserByEmail(envAdminEmail);
    const passwordHash = await bcrypt.hash(envAdminPassword, 10);
    if (!existing) {
      await repo.createUser({
        name: 'Movie Love Admin',
        email: envAdminEmail,
        passwordHash,
        role: 'admin',
      });
    } else if (existing.role !== 'admin') {
      await repo.updateUser(existing._id, { role: 'admin', passwordHash });
    }
  }
}

export function sanitizeUser(user: UserRecord) {
  const {
    passwordHash: _pw,
    resetTokenHash: _rt,
    resetTokenExpires: _re,
    ...safe
  } = user;
  return safe;
}

export const repo = {
  // ---------------- USERS ----------------
  async hasAnyAdmin(): Promise<boolean> {
    if (isMongoConnected()) {
      const count = await UserModel.countDocuments({ role: 'admin' });
      return count > 0;
    }
    return getLocalStore().users.some((u) => u.role === 'admin');
  },

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (isMongoConnected()) {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ? toPlain<UserRecord>(doc) : null;
    }
    return getLocalStore().users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (isMongoConnected()) {
      try {
        const doc = await UserModel.findById(id).lean();
        return doc ? toPlain<UserRecord>(doc) : null;
      } catch {
        return null;
      }
    }
    return getLocalStore().users.find((u) => u._id === id) || null;
  },

  async findUserByResetTokenHash(hash: string): Promise<UserRecord | null> {
    if (isMongoConnected()) {
      const doc = await UserModel.findOne({
        resetTokenHash: hash,
        resetTokenExpires: { $gt: new Date() },
      }).lean();
      return doc ? toPlain<UserRecord>(doc) : null;
    }
    const now = Date.now();
    return (
      getLocalStore().users.find(
        (u) =>
          u.resetTokenHash === hash &&
          u.resetTokenExpires &&
          new Date(u.resetTokenExpires).getTime() > now
      ) || null
    );
  },

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    role?: 'user' | 'admin';
    avatar?: string;
  }): Promise<UserRecord> {
    const email = input.email.trim().toLowerCase();
    if (isMongoConnected()) {
      const doc = await UserModel.create({
        name: input.name.trim(),
        email,
        passwordHash: input.passwordHash,
        role: input.role || 'user',
        avatar: input.avatar || '',
        isBlocked: false,
        watchlist: [],
        watchHistory: [],
      });
      return toPlain<UserRecord>(doc.toObject());
    }
    const store = getLocalStore();
    const now = new Date().toISOString();
    const user: UserRecord = {
      _id: generateId('usr'),
      name: input.name.trim(),
      email,
      passwordHash: input.passwordHash,
      avatar: input.avatar || '',
      role: input.role || 'user',
      isBlocked: false,
      watchlist: [],
      watchHistory: [],
      resetTokenHash: null,
      resetTokenExpires: null,
      createdAt: now,
      updatedAt: now,
    };
    store.users.push(user);
    persistLocalStore();
    return user;
  },

  async updateUser(id: string, updates: Partial<UserRecord>): Promise<UserRecord | null> {
    if (isMongoConnected()) {
      const doc = await UserModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      return doc ? toPlain<UserRecord>(doc) : null;
    }
    const store = getLocalStore();
    const idx = store.users.findIndex((u) => u._id === id);
    if (idx === -1) return null;
    store.users[idx] = {
      ...store.users[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    persistLocalStore();
    return store.users[idx];
  },

  async listUsers(): Promise<UserRecord[]> {
    if (isMongoConnected()) {
      const docs = await UserModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => toPlain<UserRecord>(d));
    }
    return [...getLocalStore().users].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async addToWatchlist(userId: string, entry: Omit<WatchlistEntry, 'addedAt'>): Promise<WatchlistEntry[]> {
    const user = await repo.findUserById(userId);
    if (!user) return [];
    const exists = user.watchlist.some(
      (w) => w.itemId === entry.itemId && w.itemType === entry.itemType
    );
    const nextWatchlist = exists
      ? user.watchlist
      : [{ ...entry, addedAt: new Date().toISOString() }, ...user.watchlist];
    await repo.updateUser(userId, { watchlist: nextWatchlist });
    return nextWatchlist;
  },

  async removeFromWatchlist(userId: string, itemId: string): Promise<WatchlistEntry[]> {
    const user = await repo.findUserById(userId);
    if (!user) return [];
    const nextWatchlist = user.watchlist.filter(
      (w) => w.itemId !== itemId && w.slug !== itemId
    );
    await repo.updateUser(userId, { watchlist: nextWatchlist });
    return nextWatchlist;
  },

  async upsertWatchHistory(
    userId: string,
    entry: Omit<WatchHistoryEntry, 'watchedAt'>
  ): Promise<WatchHistoryEntry[]> {
    const user = await repo.findUserById(userId);
    if (!user) return [];
    const filtered = user.watchHistory.filter(
      (h) =>
        !(
          h.itemId === entry.itemId &&
          h.itemType === entry.itemType &&
          h.seasonNumber === entry.seasonNumber &&
          h.episodeNumber === entry.episodeNumber
        )
    );
    const nextHistory: WatchHistoryEntry[] = [
      { ...entry, watchedAt: new Date().toISOString() },
      ...filtered,
    ].slice(0, 50);
    await repo.updateUser(userId, { watchHistory: nextHistory });
    return nextHistory;
  },

  // ---------------- MOVIES ----------------
  async listMovies(filters?: {
    genre?: string;
    upcoming?: boolean;
    featured?: boolean;
    includeUnpublished?: boolean;
    sort?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: MovieRecord[]; total: number; page: number; pages: number }> {
    const page = Math.max(1, filters?.page || 1);
    const limit = Math.min(100, Math.max(1, filters?.limit || 50));

    if (isMongoConnected()) {
      const query: Record<string, unknown> = {};
      if (!filters?.includeUnpublished) query.published = true;
      if (filters?.genre && filters.genre.toLowerCase() !== 'all') {
        query.genres = { $regex: new RegExp(`^${filters.genre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
      }
      if (typeof filters?.upcoming === 'boolean') query.upcoming = filters.upcoming;
      if (typeof filters?.featured === 'boolean') query.featured = filters.featured;

      const sortObj: Record<string, 1 | -1> =
        filters?.sort === 'views'
          ? { views: -1 }
          : filters?.sort === 'rating'
            ? { rating: -1 }
            : filters?.sort === 'releaseDate'
              ? { releaseDate: -1 }
              : { createdAt: -1 };

      const [docs, total] = await Promise.all([
        MovieModel.find(query)
          .sort(sortObj)
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        MovieModel.countDocuments(query),
      ]);
      return {
        items: docs.map((d) => toPlain<MovieRecord>(d)),
        total,
        page,
        pages: Math.max(1, Math.ceil(total / limit)),
      };
    }

    let items = [...getLocalStore().movies];
    if (!filters?.includeUnpublished) {
      items = items.filter((m) => m.published);
    }
    if (filters?.genre && filters.genre.toLowerCase() !== 'all') {
      const g = filters.genre.toLowerCase();
      items = items.filter((m) => m.genres.some((mg) => mg.toLowerCase() === g));
    }
    if (typeof filters?.upcoming === 'boolean') {
      items = items.filter((m) => m.upcoming === filters.upcoming);
    }
    if (typeof filters?.featured === 'boolean') {
      items = items.filter((m) => m.featured === filters.featured);
    }
    if (filters?.sort === 'views') {
      items.sort((a, b) => b.views - a.views);
    } else if (filters?.sort === 'rating') {
      items.sort((a, b) => b.rating - a.rating);
    } else if (filters?.sort === 'releaseDate') {
      items.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    }
    const total = items.length;
    const sliced = items.slice((page - 1) * limit, page * limit);
    return { items: sliced, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  },

  async findMovieBySlug(slug: string, includeUnpublished = false): Promise<MovieRecord | null> {
    if (isMongoConnected()) {
      const q: Record<string, unknown> = { slug: slug.toLowerCase() };
      if (!includeUnpublished) q.published = true;
      const doc = await MovieModel.findOne(q).lean();
      return doc ? toPlain<MovieRecord>(doc) : null;
    }
    return (
      getLocalStore().movies.find(
        (m) => m.slug.toLowerCase() === slug.toLowerCase() && (includeUnpublished || m.published)
      ) || null
    );
  },

  async findMovieById(id: string): Promise<MovieRecord | null> {
    if (isMongoConnected()) {
      try {
        const doc = await MovieModel.findById(id).lean();
        return doc ? toPlain<MovieRecord>(doc) : null;
      } catch {
        return null;
      }
    }
    return getLocalStore().movies.find((m) => m._id === id) || null;
  },

  async createMovie(data: Omit<MovieRecord, '_id' | 'createdAt' | 'updatedAt'>): Promise<MovieRecord> {
    if (isMongoConnected()) {
      const doc = await MovieModel.create(data);
      return toPlain<MovieRecord>(doc.toObject());
    }
    const store = getLocalStore();
    const now = new Date().toISOString();
    const record: MovieRecord = {
      ...data,
      _id: generateId('mov'),
      createdAt: now,
      updatedAt: now,
    };
    store.movies.unshift(record);
    persistLocalStore();
    return record;
  },

  async updateMovie(id: string, updates: Partial<MovieRecord>): Promise<MovieRecord | null> {
    if (isMongoConnected()) {
      const doc = await MovieModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      return doc ? toPlain<MovieRecord>(doc) : null;
    }
    const store = getLocalStore();
    const idx = store.movies.findIndex((m) => m._id === id);
    if (idx === -1) return null;
    store.movies[idx] = {
      ...store.movies[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    persistLocalStore();
    return store.movies[idx];
  },

  async deleteMovie(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      const res = await MovieModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = getLocalStore();
    const before = store.movies.length;
    store.movies = store.movies.filter((m) => m._id !== id);
    persistLocalStore();
    return store.movies.length < before;
  },

  // ---------------- SERIES ----------------
  async listSeries(filters?: {
    genre?: string;
    featured?: boolean;
    includeUnpublished?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ items: SeriesRecord[]; total: number; page: number; pages: number }> {
    const page = Math.max(1, filters?.page || 1);
    const limit = Math.min(100, Math.max(1, filters?.limit || 50));

    if (isMongoConnected()) {
      const query: Record<string, unknown> = {};
      if (!filters?.includeUnpublished) query.published = true;
      if (filters?.genre && filters.genre.toLowerCase() !== 'all') {
        query.genres = { $regex: new RegExp(`^${filters.genre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
      }
      if (typeof filters?.featured === 'boolean') query.featured = filters.featured;
      const [docs, total] = await Promise.all([
        SeriesModel.find(query)
          .sort({ views: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        SeriesModel.countDocuments(query),
      ]);
      return {
        items: docs.map((d) => toPlain<SeriesRecord>(d)),
        total,
        page,
        pages: Math.max(1, Math.ceil(total / limit)),
      };
    }

    let items = [...getLocalStore().series];
    if (!filters?.includeUnpublished) items = items.filter((s) => s.published);
    if (filters?.genre && filters.genre.toLowerCase() !== 'all') {
      const g = filters.genre.toLowerCase();
      items = items.filter((s) => s.genres.some((sg) => sg.toLowerCase() === g));
    }
    if (typeof filters?.featured === 'boolean') {
      items = items.filter((s) => s.featured === filters.featured);
    }
    const total = items.length;
    return {
      items: items.slice((page - 1) * limit, page * limit),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  },

  async findSeriesBySlug(slug: string, includeUnpublished = false): Promise<SeriesRecord | null> {
    if (isMongoConnected()) {
      const q: Record<string, unknown> = { slug: slug.toLowerCase() };
      if (!includeUnpublished) q.published = true;
      const doc = await SeriesModel.findOne(q).lean();
      return doc ? toPlain<SeriesRecord>(doc) : null;
    }
    return (
      getLocalStore().series.find(
        (s) => s.slug.toLowerCase() === slug.toLowerCase() && (includeUnpublished || s.published)
      ) || null
    );
  },

  async findSeriesById(id: string): Promise<SeriesRecord | null> {
    if (isMongoConnected()) {
      try {
        const doc = await SeriesModel.findById(id).lean();
        return doc ? toPlain<SeriesRecord>(doc) : null;
      } catch {
        return null;
      }
    }
    return getLocalStore().series.find((s) => s._id === id) || null;
  },

  async createSeries(data: Omit<SeriesRecord, '_id' | 'createdAt' | 'updatedAt'>): Promise<SeriesRecord> {
    if (isMongoConnected()) {
      const doc = await SeriesModel.create(data);
      return toPlain<SeriesRecord>(doc.toObject());
    }
    const store = getLocalStore();
    const now = new Date().toISOString();
    const record: SeriesRecord = {
      ...data,
      _id: generateId('ser'),
      createdAt: now,
      updatedAt: now,
    };
    store.series.unshift(record);
    persistLocalStore();
    return record;
  },

  async updateSeries(id: string, updates: Partial<SeriesRecord>): Promise<SeriesRecord | null> {
    if (isMongoConnected()) {
      const doc = await SeriesModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      return doc ? toPlain<SeriesRecord>(doc) : null;
    }
    const store = getLocalStore();
    const idx = store.series.findIndex((s) => s._id === id);
    if (idx === -1) return null;
    store.series[idx] = {
      ...store.series[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    persistLocalStore();
    return store.series[idx];
  },

  async deleteSeries(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      const res = await SeriesModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = getLocalStore();
    const before = store.series.length;
    store.series = store.series.filter((s) => s._id !== id);
    persistLocalStore();
    return store.series.length < before;
  },

  // ---------------- CATEGORIES ----------------
  async listCategories(): Promise<CategoryRecord[]> {
    if (isMongoConnected()) {
      const docs = await CategoryModel.find().sort({ name: 1 }).lean();
      return docs.map((d) => toPlain<CategoryRecord>(d));
    }
    return [...getLocalStore().categories];
  },

  async createCategory(data: { name: string; slug: string; type: 'movie' | 'series' | 'both' }): Promise<CategoryRecord> {
    if (isMongoConnected()) {
      const doc = await CategoryModel.create(data);
      return toPlain<CategoryRecord>(doc.toObject());
    }
    const store = getLocalStore();
    const now = new Date().toISOString();
    const cat: CategoryRecord = {
      _id: generateId('cat'),
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    store.categories.push(cat);
    persistLocalStore();
    return cat;
  },

  async updateCategory(id: string, updates: Partial<CategoryRecord>): Promise<CategoryRecord | null> {
    if (isMongoConnected()) {
      const doc = await CategoryModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      return doc ? toPlain<CategoryRecord>(doc) : null;
    }
    const store = getLocalStore();
    const idx = store.categories.findIndex((c) => c._id === id);
    if (idx === -1) return null;
    store.categories[idx] = {
      ...store.categories[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    persistLocalStore();
    return store.categories[idx];
  },

  async deleteCategory(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      const res = await CategoryModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = getLocalStore();
    const before = store.categories.length;
    store.categories = store.categories.filter((c) => c._id !== id);
    persistLocalStore();
    return store.categories.length < before;
  },

  // ---------------- HOMEPAGE CONFIG ----------------
  async getHomepageConfig(): Promise<HomepageConfigRecord> {
    if (isMongoConnected()) {
      const doc = await HomepageConfigModel.findOne().lean();
      if (doc) return toPlain<HomepageConfigRecord>(doc);
      const { _id: _ignore, ...rest } = SEED_HOMEPAGE_CONFIG;
      const created = await HomepageConfigModel.create(rest);
      return toPlain<HomepageConfigRecord>(created.toObject());
    }
    return getLocalStore().homepageConfig;
  },

  async updateHomepageConfig(updates: Partial<HomepageConfigRecord>): Promise<HomepageConfigRecord> {
    if (isMongoConnected()) {
      const existing = await HomepageConfigModel.findOne();
      if (existing) {
        const doc = await HomepageConfigModel.findByIdAndUpdate(
          existing._id,
          { $set: updates },
          { new: true }
        ).lean();
        return toPlain<HomepageConfigRecord>(doc);
      }
      const created = await HomepageConfigModel.create({ ...SEED_HOMEPAGE_CONFIG, ...updates });
      return toPlain<HomepageConfigRecord>(created.toObject());
    }
    const store = getLocalStore();
    store.homepageConfig = {
      ...store.homepageConfig,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    persistLocalStore();
    return store.homepageConfig;
  },

  // ---------------- SEARCH ----------------
  async searchCatalog(keyword: string): Promise<{ movies: MovieRecord[]; series: SeriesRecord[] }> {
    const q = keyword.trim().toLowerCase();
    if (!q) return { movies: [], series: [] };

    const [{ items: allMovies }, { items: allSeries }] = await Promise.all([
      repo.listMovies({ limit: 100 }),
      repo.listSeries({ limit: 100 }),
    ]);

    const movies = allMovies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q) ||
        m.releaseDate.toLowerCase().includes(q) ||
        m.language.toLowerCase().includes(q) ||
        m.genres.some((g) => g.toLowerCase().includes(q)) ||
        m.cast.some((c) => c.toLowerCase().includes(q))
    );

    const series = allSeries.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.creator.toLowerCase().includes(q) ||
        s.releaseDate.toLowerCase().includes(q) ||
        s.language.toLowerCase().includes(q) ||
        s.genres.some((g) => g.toLowerCase().includes(q)) ||
        s.cast.some((c) => c.toLowerCase().includes(q))
    );

    return { movies, series };
  },

  // ---------------- CONTACT ----------------
  async createContactMessage(input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<ContactMessageRecord> {
    if (isMongoConnected()) {
      const doc = await ContactMessageModel.create(input);
      return toPlain<ContactMessageRecord>(doc.toObject());
    }
    const store = getLocalStore();
    const record: ContactMessageRecord = {
      _id: generateId('msg'),
      ...input,
      createdAt: new Date().toISOString(),
    };
    store.contactMessages.unshift(record);
    persistLocalStore();
    return record;
  },
};

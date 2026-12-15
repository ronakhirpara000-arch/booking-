import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { repo, sanitizeUser } from '../services/repository.ts';
import { isSafeMediaUrl } from '../utils/security.ts';

export const userRouter = Router();

const watchlistAddSchema = z.object({
  itemId: z.string().trim().min(1).max(120),
  itemType: z.enum(['movie', 'series']).default('movie'),
  slug: z.string().trim().min(1).max(160),
});

const watchHistorySchema = z.object({
  itemId: z.string().trim().min(1).max(120),
  itemType: z.enum(['movie', 'series']),
  slug: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(160),
  posterUrl: z.string().max(500).optional().default('').refine(isSafeMediaUrl, 'Unsafe URL'),
  progressSeconds: z.coerce.number().min(0).max(86400),
  durationSeconds: z.coerce.number().min(1).max(86400),
  seasonNumber: z.coerce.number().int().min(1).optional(),
  episodeNumber: z.coerce.number().int().min(1).optional(),
  episodeTitle: z.string().trim().max(160).optional(),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  avatar: z.string().max(500).optional().refine(isSafeMediaUrl, 'Invalid avatar URL.'),
  currentPassword: z.string().max(128).optional(),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include a letter.')
    .regex(/[0-9]/, 'Password must include a number.')
    .optional(),
});

// ---------------- WATCHLIST ----------------
userRouter.get('/watchlist', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.user!;
    const [{ items: movies }, { items: series }] = await Promise.all([
      repo.listMovies({ limit: 100 }),
      repo.listSeries({ limit: 100 }),
    ]);

    const movieMap = new Map(movies.map((m) => [m._id, m]));
    const movieSlugMap = new Map(movies.map((m) => [m.slug, m]));
    const seriesMap = new Map(series.map((s) => [s._id, s]));
    const seriesSlugMap = new Map(series.map((s) => [s.slug, s]));

    const hydrated = user.watchlist
      .map((entry) => {
        if (entry.itemType === 'series') {
          const item = seriesMap.get(entry.itemId) || seriesSlugMap.get(entry.slug);
          return item ? { ...entry, item } : null;
        }
        const item = movieMap.get(entry.itemId) || movieSlugMap.get(entry.slug);
        return item ? { ...entry, item } : null;
      })
      .filter(Boolean);

    res.json({ watchlist: user.watchlist, items: hydrated });
  } catch (err) {
    next(err);
  }
});

userRouter.post('/watchlist', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = watchlistAddSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid watchlist entry.' });
      return;
    }
    const watchlist = await repo.addToWatchlist(req.user!._id, parsed.data);
    res.status(201).json({ watchlist });
  } catch (err) {
    next(err);
  }
});

userRouter.delete('/watchlist/:movieId', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const watchlist = await repo.removeFromWatchlist(req.user!._id, String(req.params.movieId));
    res.json({ watchlist });
  } catch (err) {
    next(err);
  }
});

// ---------------- WATCH HISTORY ----------------
userRouter.get('/watch-history', requireAuth, async (req: AuthenticatedRequest, res) => {
  res.json({ watchHistory: req.user!.watchHistory || [] });
});

userRouter.post('/watch-history', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = watchHistorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid watch progress.' });
      return;
    }
    const watchHistory = await repo.upsertWatchHistory(req.user!._id, parsed.data);
    res.json({ watchHistory });
  } catch (err) {
    next(err);
  }
});

// ---------------- USER PROFILE ----------------
userRouter.get('/users/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  res.json({ user: sanitizeUser(req.user!) });
});

userRouter.put('/users/profile', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile updates.' });
      return;
    }

    const user = req.user!;
    const updates: Partial<typeof user> = {};
    if (parsed.data.name) updates.name = parsed.data.name;
    if (parsed.data.avatar !== undefined) updates.avatar = parsed.data.avatar;

    if (parsed.data.newPassword) {
      if (!parsed.data.currentPassword) {
        res.status(400).json({ error: 'Current password is required to set a new password.' });
        return;
      }
      const matches = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
      if (!matches) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
      updates.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    }

    const updated = await repo.updateUser(user._id, updates);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

import { Router } from 'express';
import { z } from 'zod';
import { isMongoConnected } from '../config/db.ts';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { imageUpload } from '../middleware/upload.ts';
import { repo, sanitizeUser } from '../services/repository.ts';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

const userUpdateSchema = z.object({
  role: z.enum(['user', 'admin']).optional(),
  isBlocked: z.boolean().optional(),
});

const homepageConfigSchema = z.object({
  heroMovieSlugs: z.array(z.string().trim().min(1)).max(8).optional(),
  featuredMovieSlug: z.string().trim().max(160).optional(),
  featuredSeriesSlug: z.string().trim().max(160).optional(),
  mostViewedSlugs: z.array(z.string().trim().min(1)).max(16).optional(),
  popularRowOneSlugs: z.array(z.string().trim().min(1)).max(16).optional(),
  popularRowTwoSlugs: z.array(z.string().trim().min(1)).max(16).optional(),
  trendingSeriesSlugs: z.array(z.string().trim().min(1)).max(16).optional(),
  sectionOrder: z.array(z.string().trim().min(1)).max(12).optional(),
});

adminRouter.get('/dashboard', async (_req, res, next) => {
  try {
    const [moviesRes, seriesRes, categories, users, homepageConfig] = await Promise.all([
      repo.listMovies({ includeUnpublished: true, limit: 100 }),
      repo.listSeries({ includeUnpublished: true, limit: 100 }),
      repo.listCategories(),
      repo.listUsers(),
      repo.getHomepageConfig(),
    ]);

    const recentContent = [
      ...moviesRes.items.map((m) => ({
        _id: m._id,
        title: m.title,
        slug: m.slug,
        type: 'movie' as const,
        published: m.published,
        rating: m.rating,
        createdAt: m.createdAt,
      })),
      ...seriesRes.items.map((s) => ({
        _id: s._id,
        title: s.title,
        slug: s.slug,
        type: 'series' as const,
        published: s.published,
        rating: s.rating,
        createdAt: s.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8);

    res.json({
      stats: {
        totalMovies: moviesRes.total,
        totalSeries: seriesRes.total,
        totalUsers: users.length,
        totalCategories: categories.length,
        publishedMovies: moviesRes.items.filter((m) => m.published).length,
        upcomingMovies: moviesRes.items.filter((m) => m.upcoming).length,
      },
      databaseMode: isMongoConnected() ? 'mongodb' : 'local-json',
      recentContent,
      homepageConfig,
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/users', async (_req, res, next) => {
  try {
    const users = await repo.listUsers();
    res.json({ users: users.map(sanitizeUser) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = userUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid user update.' });
      return;
    }

    const targetId = String(req.params.id);
    if (targetId === req.user!._id && (parsed.data.isBlocked === true || parsed.data.role === 'user')) {
      res.status(400).json({ error: 'You cannot block or demote your own active admin account.' });
      return;
    }

    const updated = await repo.updateUser(targetId, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/homepage', async (req, res, next) => {
  try {
    const parsed = homepageConfigSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid homepage config.' });
      return;
    }
    const config = await repo.updateHomepageConfig(parsed.data);
    res.json({ config });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/upload', imageUpload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No image file provided.' });
    return;
  }
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    filename: req.file.filename,
    size: req.file.size,
  });
});

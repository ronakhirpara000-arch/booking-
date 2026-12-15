import { Router } from 'express';
import { z } from 'zod';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { repo } from '../services/repository.ts';
import { isSafeMediaUrl, slugify } from '../utils/security.ts';

export const catalogRouter = Router();

const safeUrlField = z
  .string()
  .max(500)
  .optional()
  .default('')
  .refine((v) => isSafeMediaUrl(v), { message: 'Invalid or unsafe media URL.' });

const movieInputSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(160),
  slug: z.string().trim().max(160).optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(2000),
  posterUrl: safeUrlField,
  backdropUrl: safeUrlField,
  previewImages: z.array(z.string().refine(isSafeMediaUrl, 'Invalid preview URL')).max(6).optional().default([]),
  trailerUrl: safeUrlField,
  authorizedVideoUrl: safeUrlField,
  genres: z.array(z.string().trim().min(1).max(40)).min(1, 'Select at least one genre.'),
  releaseDate: z.string().trim().min(4).max(30),
  duration: z.string().trim().min(2).max(30).optional().default('2h 00m'),
  durationMinutes: z.coerce.number().int().min(1).max(600).optional().default(120),
  rating: z.coerce.number().min(0).max(10).optional().default(8.0),
  ratingLabel: z.string().trim().max(60).optional().default('Platform Rating'),
  director: z.string().trim().max(120).optional().default('TBD'),
  cast: z.array(z.string().trim().min(1).max(80)).optional().default([]),
  language: z.string().trim().max(60).optional().default('English'),
  featured: z.boolean().optional().default(false),
  heroSlide: z.boolean().optional().default(false),
  upcoming: z.boolean().optional().default(false),
  published: z.boolean().optional().default(true),
  isSampleData: z.boolean().optional().default(false),
});

const episodeSchema = z.object({
  episodeNumber: z.coerce.number().int().min(1),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000).optional().default(''),
  duration: z.string().trim().max(30).optional().default('50m'),
  durationMinutes: z.coerce.number().int().min(1).max(300).optional().default(50),
  thumbnailUrl: safeUrlField,
  authorizedVideoUrl: safeUrlField,
  airDate: z.string().trim().max(30).optional().default(''),
});

const seasonSchema = z.object({
  seasonNumber: z.coerce.number().int().min(1),
  title: z.string().trim().max(160).optional().default(''),
  releaseYear: z.coerce.number().int().min(1900).max(2100).optional().default(2026),
  episodes: z.array(episodeSchema).optional().default([]),
});

const seriesInputSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(160),
  slug: z.string().trim().max(160).optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(2000),
  posterUrl: safeUrlField,
  backdropUrl: safeUrlField,
  trailerUrl: safeUrlField,
  seasons: z.array(seasonSchema).optional().default([]),
  genres: z.array(z.string().trim().min(1).max(40)).min(1, 'Select at least one genre.'),
  releaseDate: z.string().trim().min(4).max(30),
  rating: z.coerce.number().min(0).max(10).optional().default(8.2),
  ratingLabel: z.string().trim().max(60).optional().default('Platform Rating'),
  creator: z.string().trim().max(120).optional().default('TBD'),
  cast: z.array(z.string().trim().min(1).max(80)).optional().default([]),
  language: z.string().trim().max(60).optional().default('English'),
  featured: z.boolean().optional().default(false),
  published: z.boolean().optional().default(true),
  isSampleData: z.boolean().optional().default(false),
});

const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().max(80).optional(),
  type: z.enum(['movie', 'series', 'both']).optional().default('both'),
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(10).max(3000),
});

// ---------------- HOMEPAGE BUNDLE ----------------
catalogRouter.get('/homepage', async (_req, res, next) => {
  try {
    const [config, moviesRes, seriesRes, categories] = await Promise.all([
      repo.getHomepageConfig(),
      repo.listMovies({ limit: 100 }),
      repo.listSeries({ limit: 100 }),
      repo.listCategories(),
    ]);

    const movieBySlug = new Map(moviesRes.items.map((m) => [m.slug, m]));
    const seriesBySlug = new Map(seriesRes.items.map((s) => [s.slug, s]));
    const releasedMovies = moviesRes.items.filter((m) => !m.upcoming);

    const pickMovies = (slugs: string[], fallbackCount: number, offset = 0) => {
      const picked = slugs.map((s) => movieBySlug.get(s)).filter((m): m is NonNullable<typeof m> => Boolean(m));
      if (picked.length > 0) return picked;
      return releasedMovies.slice(offset, offset + fallbackCount);
    };

    const pickSeries = (slugs: string[], fallbackCount: number) => {
      const picked = slugs.map((s) => seriesBySlug.get(s)).filter((s): s is NonNullable<typeof s> => Boolean(s));
      if (picked.length > 0) return picked;
      return seriesRes.items.slice(0, fallbackCount);
    };

    const heroMovies = pickMovies(config.heroMovieSlugs, 3);
    const featuredMovie =
      movieBySlug.get(config.featuredMovieSlug) ||
      releasedMovies.find((m) => m.featured) ||
      releasedMovies[1] ||
      releasedMovies[0] ||
      null;
    const featuredSeries =
      seriesBySlug.get(config.featuredSeriesSlug) ||
      seriesRes.items.find((s) => s.featured) ||
      seriesRes.items[0] ||
      null;

    res.json({
      config,
      categories,
      heroMovies,
      mostViewed: pickMovies(config.mostViewedSlugs, 7),
      featuredMovie,
      popularRowOne: pickMovies(config.popularRowOneSlugs, 6, 0),
      popularRowTwo: pickMovies(config.popularRowTwoSlugs, 6, 6),
      featuredSeries,
      trendingSeries: pickSeries(config.trendingSeriesSlugs, 6),
      allMovies: releasedMovies,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------- MOVIES ----------------
catalogRouter.get('/movies', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const genre = typeof req.query.genre === 'string' ? req.query.genre : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : undefined;
    const upcoming =
      req.query.upcoming === 'true' ? true : req.query.upcoming === 'false' ? false : undefined;
    const includeUnpublished = req.query.all === 'true' && req.user?.role === 'admin';
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 24;

    const result = await repo.listMovies({
      genre,
      sort,
      upcoming,
      includeUnpublished,
      page,
      limit,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

catalogRouter.get('/movies/featured', async (_req, res, next) => {
  try {
    const result = await repo.listMovies({ featured: true, limit: 12 });
    res.json({ items: result.items });
  } catch (err) {
    next(err);
  }
});

catalogRouter.get('/movies/popular', async (_req, res, next) => {
  try {
    const result = await repo.listMovies({ upcoming: false, sort: 'views', limit: 18 });
    res.json({ items: result.items });
  } catch (err) {
    next(err);
  }
});

catalogRouter.get('/movies/upcoming', async (_req, res, next) => {
  try {
    const result = await repo.listMovies({ upcoming: true, sort: 'releaseDate', limit: 24 });
    res.json({ items: result.items });
  } catch (err) {
    next(err);
  }
});

catalogRouter.get('/movies/:slug', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const includeUnpublished = req.user?.role === 'admin';
    const movie = await repo.findMovieBySlug(String(req.params.slug), includeUnpublished);
    if (!movie) {
      res.status(404).json({ error: 'Movie not found.' });
      return;
    }

    const { items: allMovies } = await repo.listMovies({ limit: 40 });
    const similar = allMovies
      .filter(
        (m) =>
          m._id !== movie._id &&
          m.genres.some((g) => movie.genres.includes(g))
      )
      .slice(0, 6);

    res.json({ movie, similar });
  } catch (err) {
    next(err);
  }
});

catalogRouter.post('/movies', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = movieInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid movie data.' });
      return;
    }
    const slug = slugify(parsed.data.slug || parsed.data.title);
    if (!slug) {
      res.status(400).json({ error: 'Unable to derive a valid slug from title.' });
      return;
    }
    const duplicate = await repo.findMovieBySlug(slug, true);
    if (duplicate) {
      res.status(409).json({ error: 'A movie with this slug already exists.' });
      return;
    }

    const movie = await repo.createMovie({
      ...parsed.data,
      slug,
      views: 0,
    });
    res.status(201).json({ movie });
  } catch (err) {
    next(err);
  }
});

catalogRouter.put('/movies/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = movieInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid movie updates.' });
      return;
    }
    const updates = { ...parsed.data };
    if (updates.slug) updates.slug = slugify(updates.slug);
    const updated = await repo.updateMovie(String(req.params.id), updates);
    if (!updated) {
      res.status(404).json({ error: 'Movie not found.' });
      return;
    }
    res.json({ movie: updated });
  } catch (err) {
    next(err);
  }
});

catalogRouter.delete('/movies/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const deleted = await repo.deleteMovie(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Movie not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ---------------- SERIES ----------------
catalogRouter.get('/series', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const genre = typeof req.query.genre === 'string' ? req.query.genre : undefined;
    const includeUnpublished = req.query.all === 'true' && req.user?.role === 'admin';
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 24;
    const result = await repo.listSeries({ genre, includeUnpublished, page, limit });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

catalogRouter.get('/series/:slug', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const includeUnpublished = req.user?.role === 'admin';
    const series = await repo.findSeriesBySlug(String(req.params.slug), includeUnpublished);
    if (!series) {
      res.status(404).json({ error: 'TV series not found.' });
      return;
    }
    const { items: allSeries } = await repo.listSeries({ limit: 30 });
    const similar = allSeries
      .filter((s) => s._id !== series._id)
      .slice(0, 6);
    res.json({ series, similar });
  } catch (err) {
    next(err);
  }
});

catalogRouter.post('/series', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = seriesInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid TV series data.' });
      return;
    }
    const slug = slugify(parsed.data.slug || parsed.data.title);
    const duplicate = await repo.findSeriesBySlug(slug, true);
    if (duplicate) {
      res.status(409).json({ error: 'A series with this slug already exists.' });
      return;
    }
    const series = await repo.createSeries({
      ...parsed.data,
      slug,
      views: 0,
    });
    res.status(201).json({ series });
  } catch (err) {
    next(err);
  }
});

catalogRouter.put('/series/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = seriesInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid series updates.' });
      return;
    }
    const updates = { ...parsed.data };
    if (updates.slug) updates.slug = slugify(updates.slug);
    const updated = await repo.updateSeries(String(req.params.id), updates);
    if (!updated) {
      res.status(404).json({ error: 'TV series not found.' });
      return;
    }
    res.json({ series: updated });
  } catch (err) {
    next(err);
  }
});

catalogRouter.delete('/series/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const deleted = await repo.deleteSeries(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'TV series not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ---------------- CATEGORIES ----------------
catalogRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await repo.listCategories();
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

catalogRouter.post('/categories', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = categoryInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category data.' });
      return;
    }
    const slug = slugify(parsed.data.slug || parsed.data.name);
    const existing = (await repo.listCategories()).find((c) => c.slug === slug);
    if (existing) {
      res.status(409).json({ error: 'Category already exists.' });
      return;
    }
    const category = await repo.createCategory({
      name: parsed.data.name,
      slug,
      type: parsed.data.type,
    });
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
});

catalogRouter.put('/categories/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const parsed = categoryInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category update.' });
      return;
    }
    const updates = { ...parsed.data };
    if (updates.slug) updates.slug = slugify(updates.slug);
    const category = await repo.updateCategory(String(req.params.id), updates);
    if (!category) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ category });
  } catch (err) {
    next(err);
  }
});

catalogRouter.delete('/categories/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const deleted = await repo.deleteCategory(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ---------------- SEARCH ----------------
catalogRouter.get('/search', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
    const results = await repo.searchCatalog(q);
    res.json({
      query: q,
      total: results.movies.length + results.series.length,
      ...results,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------- CONTACT ----------------
catalogRouter.post('/contact', async (req, res, next) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid message.' });
      return;
    }
    const saved = await repo.createContactMessage(parsed.data);
    res.status(201).json({
      message: 'Thank you for reaching out. Our editorial support team has received your inquiry.',
      id: saved._id,
    });
  } catch (err) {
    next(err);
  }
});

import {
  Film,
  FolderTree,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Plus,
  Shield,
  Trash2,
  Tv,
  Upload,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type {
  AdminDashboardPayload,
  Category,
  Episode,
  HomepageConfig,
  Movie,
  Season,
  Series,
  UserProfile,
} from '../types/media';

type AdminTab = 'overview' | 'movies' | 'series' | 'categories' | 'users' | 'homepage';

const EMPTY_MOVIE_FORM = {
  title: '',
  slug: '',
  description: '',
  posterUrl: '',
  backdropUrl: '',
  trailerUrl: '',
  authorizedVideoUrl: '',
  genresText: 'Action, Thriller',
  releaseDate: '2026-12-01',
  duration: '2h 05m',
  durationMinutes: 125,
  rating: 8.2,
  director: '',
  castText: '',
  language: 'English',
  featured: false,
  heroSlide: false,
  upcoming: false,
  published: true,
};

const EMPTY_SERIES_FORM = {
  title: '',
  slug: '',
  description: '',
  posterUrl: '',
  backdropUrl: '',
  trailerUrl: '',
  genresText: 'Drama, Thriller',
  releaseDate: '2026-11-01',
  rating: 8.5,
  creator: '',
  castText: '',
  language: 'English',
  featured: false,
  published: true,
  seasons: [
    {
      seasonNumber: 1,
      title: 'Season 1',
      releaseYear: 2026,
      episodes: [
        {
          episodeNumber: 1,
          title: 'Pilot',
          description: 'Series premiere episode.',
          duration: '52m',
          durationMinutes: 52,
          thumbnailUrl: '',
          authorizedVideoUrl: '',
          airDate: '2026-11-01',
        },
      ],
    },
  ] as Season[],
};

export function AdminDashboardPage() {
  const { user, adminSetupRequired, bootstrapAdmin, logout, showToast } = useAuth();
  const navigate = useNavigate();

  // First-run admin setup state
  const [setupName, setSetupName] = useState('Admin');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupError, setSetupError] = useState('');
  const [setupLoading, setSetupLoading] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [hpConfig, setHpConfig] = useState<HomepageConfig | null>(null);
  const [loading, setLoading] = useState(false);

  // Movie editor
  const [editingMovieId, setEditingMovieId] = useState<string | null>(null);
  const [movieForm, setMovieForm] = useState(EMPTY_MOVIE_FORM);
  const [showMovieForm, setShowMovieForm] = useState(false);

  // Series editor
  const [editingSeriesId, setEditingSeriesId] = useState<string | null>(null);
  const [seriesForm, setSeriesForm] = useState(EMPTY_SERIES_FORM);
  const [showSeriesForm, setShowSeriesForm] = useState(false);

  // Category editor
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'movie' | 'series' | 'both'>('both');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  const loadAllAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    try {
      const [dashRes, movRes, serRes, catRes, usrRes] = await Promise.all([
        api.getAdminDashboard(),
        api.getMovies({ all: true, limit: 100 }),
        api.getSeries({ all: true, limit: 100 }),
        api.getCategories(),
        api.getAdminUsers(),
      ]);
      setDashboard(dashRes);
      setHpConfig(dashRes.homepageConfig);
      setMovies(movRes.items);
      setSeriesList(serRes.items);
      setCategories(catRes.categories);
      setUsers(usrRes.users);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');
    setSetupLoading(true);
    try {
      await bootstrapAdmin(setupName, setupEmail, setupPassword);
      showToast('Administrator account created and signed in.', 'success');
    } catch (err) {
      setSetupError(err instanceof Error ? err.message : 'Unable to create administrator.');
    } finally {
      setSetupLoading(false);
    }
  };

  // Upload helper via Multer /api/admin/upload
  const handleFileUpload = async (file: File | undefined, onSuccess: (url: string) => void) => {
    if (!file) return;
    try {
      const res = await api.uploadImage(file);
      onSuccess(res.url);
      showToast('Image uploaded successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    }
  };

  // ---------------- MOVIE CRUD ----------------
  const startCreateMovie = () => {
    setEditingMovieId(null);
    setMovieForm(EMPTY_MOVIE_FORM);
    setShowMovieForm(true);
  };

  const startEditMovie = (m: Movie) => {
    setEditingMovieId(m._id);
    setMovieForm({
      title: m.title,
      slug: m.slug,
      description: m.description,
      posterUrl: m.posterUrl,
      backdropUrl: m.backdropUrl,
      trailerUrl: m.trailerUrl,
      authorizedVideoUrl: m.authorizedVideoUrl,
      genresText: m.genres.join(', '),
      releaseDate: m.releaseDate,
      duration: m.duration,
      durationMinutes: m.durationMinutes,
      rating: m.rating,
      director: m.director,
      castText: m.cast.join(', '),
      language: m.language,
      featured: m.featured,
      heroSlide: m.heroSlide,
      upcoming: m.upcoming,
      published: m.published,
    });
    setShowMovieForm(true);
  };

  const saveMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: movieForm.title,
      slug: movieForm.slug || undefined,
      description: movieForm.description,
      posterUrl: movieForm.posterUrl,
      backdropUrl: movieForm.backdropUrl,
      trailerUrl: movieForm.trailerUrl,
      authorizedVideoUrl: movieForm.authorizedVideoUrl,
      genres: movieForm.genresText
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean),
      releaseDate: movieForm.releaseDate,
      duration: movieForm.duration,
      durationMinutes: Number(movieForm.durationMinutes) || 120,
      rating: Number(movieForm.rating) || 8.0,
      director: movieForm.director || 'TBD',
      cast: movieForm.castText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      language: movieForm.language || 'English',
      featured: movieForm.featured,
      heroSlide: movieForm.heroSlide,
      upcoming: movieForm.upcoming,
      published: movieForm.published,
    };

    try {
      if (editingMovieId) {
        await api.updateMovie(editingMovieId, payload);
        showToast('Movie updated.', 'success');
      } else {
        await api.createMovie(payload);
        showToast('Movie created.', 'success');
      }
      setShowMovieForm(false);
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save movie.', 'error');
    }
  };

  const toggleMoviePublish = async (m: Movie) => {
    try {
      await api.updateMovie(m._id, { published: !m.published });
      showToast(m.published ? 'Movie unpublished.' : 'Movie published.', 'info');
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const deleteMovie = async (id: string) => {
    try {
      await api.deleteMovie(id);
      showToast('Movie deleted.', 'info');
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete movie.', 'error');
    }
  };

  // ---------------- SERIES CRUD ----------------
  const startCreateSeries = () => {
    setEditingSeriesId(null);
    setSeriesForm(EMPTY_SERIES_FORM);
    setShowSeriesForm(true);
  };

  const startEditSeries = (s: Series) => {
    setEditingSeriesId(s._id);
    setSeriesForm({
      title: s.title,
      slug: s.slug,
      description: s.description,
      posterUrl: s.posterUrl,
      backdropUrl: s.backdropUrl,
      trailerUrl: s.trailerUrl,
      genresText: s.genres.join(', '),
      releaseDate: s.releaseDate,
      rating: s.rating,
      creator: s.creator,
      castText: s.cast.join(', '),
      language: s.language,
      featured: s.featured,
      published: s.published,
      seasons: structuredClone(s.seasons),
    });
    setShowSeriesForm(true);
  };

  const addSeasonToForm = () => {
    const nextNum = seriesForm.seasons.length + 1;
    setSeriesForm((prev) => ({
      ...prev,
      seasons: [
        ...prev.seasons,
        {
          seasonNumber: nextNum,
          title: `Season ${nextNum}`,
          releaseYear: 2026,
          episodes: [],
        },
      ],
    }));
  };

  const addEpisodeToSeason = (seasonIdx: number) => {
    setSeriesForm((prev) => {
      const seasons = structuredClone(prev.seasons);
      const season = seasons[seasonIdx];
      const nextEp = season.episodes.length + 1;
      season.episodes.push({
        episodeNumber: nextEp,
        title: `Episode ${nextEp}`,
        description: '',
        duration: '50m',
        durationMinutes: 50,
        thumbnailUrl: '',
        authorizedVideoUrl: '',
        airDate: '2026-11-01',
      });
      return { ...prev, seasons };
    });
  };

  const updateEpisodeField = (
    seasonIdx: number,
    epIdx: number,
    field: keyof Episode,
    value: string | number
  ) => {
    setSeriesForm((prev) => {
      const seasons = structuredClone(prev.seasons);
      seasons[seasonIdx].episodes[epIdx] = {
        ...seasons[seasonIdx].episodes[epIdx],
        [field]: value,
      };
      return { ...prev, seasons };
    });
  };

  const removeEpisodeFromSeason = (seasonIdx: number, epIdx: number) => {
    setSeriesForm((prev) => {
      const seasons = structuredClone(prev.seasons);
      seasons[seasonIdx].episodes.splice(epIdx, 1);
      return { ...prev, seasons };
    });
  };

  const saveSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: seriesForm.title,
      slug: seriesForm.slug || undefined,
      description: seriesForm.description,
      posterUrl: seriesForm.posterUrl,
      backdropUrl: seriesForm.backdropUrl,
      trailerUrl: seriesForm.trailerUrl,
      genres: seriesForm.genresText
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean),
      releaseDate: seriesForm.releaseDate,
      rating: Number(seriesForm.rating) || 8.4,
      creator: seriesForm.creator || 'TBD',
      cast: seriesForm.castText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      language: seriesForm.language || 'English',
      featured: seriesForm.featured,
      published: seriesForm.published,
      seasons: seriesForm.seasons,
    };

    try {
      if (editingSeriesId) {
        await api.updateSeries(editingSeriesId, payload);
        showToast('TV Series updated.', 'success');
      } else {
        await api.createSeries(payload);
        showToast('TV Series created.', 'success');
      }
      setShowSeriesForm(false);
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save TV series.', 'error');
    }
  };

  const deleteSeries = async (id: string) => {
    try {
      await api.deleteSeries(id);
      showToast('TV Series deleted.', 'info');
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete series.', 'error');
    }
  };

  // ---------------- CATEGORY CRUD ----------------
  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      if (editingCatId) {
        await api.updateCategory(editingCatId, { name: catName.trim(), type: catType });
        showToast('Category updated.', 'success');
      } else {
        await api.createCategory({ name: catName.trim(), type: catType });
        showToast('Category added.', 'success');
      }
      setCatName('');
      setEditingCatId(null);
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save category.', 'error');
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await api.deleteCategory(id);
      showToast('Category deleted.', 'info');
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete category.', 'error');
    }
  };

  // ---------------- USER MANAGEMENT ----------------
  const updateUserAccess = async (
    target: UserProfile,
    updates: { role?: 'user' | 'admin'; isBlocked?: boolean }
  ) => {
    try {
      await api.updateAdminUser(target._id, updates);
      showToast(`Updated ${target.name}.`, 'success');
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update user.', 'error');
    }
  };

  // ---------------- HOMEPAGE CONFIG ----------------
  const toggleSlugInList = (
    field:
      | 'heroMovieSlugs'
      | 'mostViewedSlugs'
      | 'popularRowOneSlugs'
      | 'popularRowTwoSlugs'
      | 'trendingSeriesSlugs',
    slug: string
  ) => {
    if (!hpConfig) return;
    const current = hpConfig[field] || [];
    const next = current.includes(slug)
      ? current.filter((s) => s !== slug)
      : [...current, slug];
    setHpConfig({ ...hpConfig, [field]: next });
  };

  const saveHomepage = async () => {
    if (!hpConfig) return;
    try {
      await api.updateHomepageConfig({
        heroMovieSlugs: hpConfig.heroMovieSlugs,
        featuredMovieSlug: hpConfig.featuredMovieSlug,
        featuredSeriesSlug: hpConfig.featuredSeriesSlug,
        mostViewedSlugs: hpConfig.mostViewedSlugs,
        popularRowOneSlugs: hpConfig.popularRowOneSlugs,
        popularRowTwoSlugs: hpConfig.popularRowTwoSlugs,
        trendingSeriesSlugs: hpConfig.trendingSeriesSlugs,
      });
      showToast('Homepage layout saved.', 'success');
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save homepage config.', 'error');
    }
  };

  // ---------------- GUARD STATES ----------------
  if (adminSetupRequired && (!user || user.role !== 'admin')) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050505] px-4 py-16">
        <div className="w-full max-w-md rounded-xl border border-[#D8B447]/35 bg-[#101010] p-8 shadow-2xl">
          <div className="flex items-center gap-2 text-[#D8B447]">
            <Shield className="h-5 w-5" />
            <span className="font-cinema text-sm tracking-[0.2em] uppercase">
              First-Run Admin Setup
            </span>
          </div>
          <h1 className="mt-2 font-cinema text-3xl font-bold text-white uppercase">
            Claim Admin Access
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#AFAFAF]">
            No administrator account exists yet. Create your initial Movie Love administrator
            credentials below. This setup route locks permanently once claimed.
          </p>

          {setupError && (
            <div className="mt-4 rounded border border-[#E32636]/50 bg-[#E32636]/10 px-4 py-3 text-xs text-[#FCA5A5]">
              {setupError}
            </div>
          )}

          <form onSubmit={handleBootstrapAdmin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-name" className="block text-xs font-medium text-[#D4D4D4]">
                Admin Name
              </label>
              <input
                id="admin-name"
                type="text"
                required
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#D4D4D4]">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={setupEmail}
                onChange={(e) => setSetupEmail(e.target.value)}
                placeholder="admin@movielove.com"
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="admin-pass" className="block text-xs font-medium text-[#D4D4D4]">
                Admin Password
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                minLength={8}
                value={setupPassword}
                onChange={(e) => setSetupPassword(e.target.value)}
                placeholder="Min 8 chars, letters & numbers"
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={setupLoading}
              className="h-11 w-full rounded bg-[#D8B447] text-sm font-semibold text-[#050505] hover:opacity-90 disabled:opacity-60"
            >
              {setupLoading ? 'Initializing Admin...' : 'Create Admin Account'}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link to="/" className="text-xs text-[#AFAFAF] hover:text-white">
              Return to Movie Love
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#050505] px-4 text-center">
        <Shield className="h-10 w-10 text-[#D8B447]" />
        <h1 className="mt-4 font-cinema text-3xl font-bold text-white uppercase">
          Administrator Access Required
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#AFAFAF]">
          Sign in with an administrator account to manage Movie Love movies, series, categories,
          users, and homepage layout.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link
            to="/login"
            state={{ from: '/admin' }}
            className="inline-flex h-11 items-center rounded bg-[#087CF0] px-6 text-sm font-semibold text-white"
          >
            Admin Sign In
          </Link>
          <Link
            to="/"
            className="inline-flex h-11 items-center rounded border border-white/20 px-6 text-sm font-medium text-white"
          >
            Back Home
          </Link>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'movies', label: 'Movies', icon: Film },
    { id: 'series', label: 'TV Series', icon: Tv },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'homepage', label: 'Homepage', icon: LayoutTemplate },
  ];

  return (
    <div className="flex min-h-screen bg-[#050505] text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-[#0A0A0A] lg:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-6">
          <Link
            to="/"
            className="font-cinema text-2xl font-bold tracking-[0.12em] text-[#D8B447] uppercase"
          >
            MOVIE LOVE
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Admin sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#D8B447] text-[#050505]'
                    : 'text-[#D4D4D4] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <p className="truncate text-xs font-medium text-white">{user.name}</p>
          <p className="truncate text-[11px] text-[#AFAFAF]">{user.email}</p>
          <div className="mt-3 flex items-center gap-2">
            <Link
              to="/"
              className="flex-1 rounded border border-white/15 py-2 text-center text-xs text-white hover:border-[#D8B447]"
            >
              View Site
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              aria-label="Sign out"
              className="flex h-8 w-8 items-center justify-center rounded border border-white/15 text-[#E32636] hover:bg-[#E32636]/15"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#0A0A0A] px-4 py-4 sm:px-8">
          <div>
            <p className="text-xs text-[#AFAFAF]">
              Admin / <span className="capitalize text-white">{activeTab}</span>
            </p>
            <h1 className="font-cinema text-2xl font-bold tracking-wide text-white uppercase">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="rounded border border-white/15 px-3.5 py-2 text-xs font-medium text-white hover:border-[#D8B447] whitespace-nowrap"
            >
              Back to Storefront
            </Link>
          </div>
        </header>

        {/* Mobile Tab Bar */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-white/10 bg-[#0A0A0A] px-4 py-3 lg:hidden">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'bg-[#D8B447] text-[#050505]'
                  : 'border border-white/15 bg-[#171717] text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="flex-1 p-4 sm:p-8">
          {loading && !dashboard ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-lg bg-[#101010]" />
              ))}
            </div>
          ) : (
            <>
              {/* ---------------- OVERVIEW ---------------- */}
              {activeTab === 'overview' && dashboard && (
                <div className="space-y-8">
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-lg border border-white/10 bg-[#101010] p-5">
                      <p className="text-xs text-[#AFAFAF]">Total Movies</p>
                      <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
                        {dashboard.stats.totalMovies}
                      </p>
                      <p className="mt-1 text-xs text-[#D8B447] tabular-nums">
                        {dashboard.stats.publishedMovies} published ·{' '}
                        {dashboard.stats.upcomingMovies} upcoming
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#101010] p-5">
                      <p className="text-xs text-[#AFAFAF]">Total TV Series</p>
                      <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
                        {dashboard.stats.totalSeries}
                      </p>
                      <p className="mt-1 text-xs text-[#AFAFAF]">Multi-season catalog</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#101010] p-5">
                      <p className="text-xs text-[#AFAFAF]">Registered Users</p>
                      <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
                        {dashboard.stats.totalUsers}
                      </p>
                      <p className="mt-1 text-xs text-[#AFAFAF]">Role-based access active</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#101010] p-5">
                      <p className="text-xs text-[#AFAFAF]">Categories</p>
                      <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
                        {dashboard.stats.totalCategories}
                      </p>
                      <p className="mt-1 text-xs text-[#AFAFAF]">
                        Storage: {dashboard.databaseMode === 'mongodb' ? 'MongoDB' : 'Local Store'}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-[#101010]">
                    <div className="border-b border-white/10 px-5 py-4">
                      <h2 className="font-cinema text-lg font-semibold text-white uppercase">
                        Recently Added Content
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-white/10 text-xs text-[#AFAFAF] uppercase">
                          <tr>
                            <th className="px-5 py-3">Title</th>
                            <th className="px-5 py-3">Type</th>
                            <th className="px-5 py-3">Status</th>
                            <th className="px-5 py-3 text-right">Rating</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {dashboard.recentContent.map((item) => (
                            <tr key={`${item.type}-${item._id}`} className="hover:bg-white/[0.02]">
                              <td className="px-5 py-3 font-medium text-white">{item.title}</td>
                              <td className="px-5 py-3 capitalize text-[#AFAFAF]">{item.type}</td>
                              <td className="px-5 py-3 text-xs">
                                <span
                                  className={
                                    item.published ? 'text-emerald-400' : 'text-[#AFAFAF]'
                                  }
                                >
                                  {item.published ? 'Published' : 'Draft'}
                                </span>
                              </td>
                              <td className="px-5 py-3 text-right font-mono text-[#D8B447] tabular-nums">
                                {item.rating.toFixed(1)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- MOVIES MANAGEMENT ---------------- */}
              {activeTab === 'movies' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm text-[#AFAFAF] tabular-nums">
                      {movies.length} movies in catalog
                    </p>
                    <button
                      type="button"
                      onClick={startCreateMovie}
                      className="inline-flex h-10 items-center gap-2 rounded bg-[#087CF0] px-4 text-xs font-semibold text-white hover:bg-[#198BFF]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Movie</span>
                    </button>
                  </div>

                  {showMovieForm && (
                    <form
                      onSubmit={saveMovie}
                      className="space-y-4 rounded-xl border border-[#D8B447]/40 bg-[#101010] p-6"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="font-cinema text-xl text-white uppercase">
                          {editingMovieId ? 'Edit Movie' : 'Add New Movie'}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setShowMovieForm(false)}
                          className="text-xs text-[#AFAFAF] hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">Title *</label>
                          <input
                            type="text"
                            required
                            value={movieForm.title}
                            onChange={(e) => setMovieForm({ ...movieForm, title: e.target.value })}
                            className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">
                            Slug (auto-generated if blank)
                          </label>
                          <input
                            type="text"
                            value={movieForm.slug}
                            onChange={(e) => setMovieForm({ ...movieForm, slug: e.target.value })}
                            className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs text-[#AFAFAF]">Description *</label>
                          <textarea
                            rows={3}
                            required
                            value={movieForm.description}
                            onChange={(e) =>
                              setMovieForm({ ...movieForm, description: e.target.value })
                            }
                            className="mt-1 w-full rounded border border-white/15 bg-[#171717] p-3 text-sm text-white"
                          />
                        </div>

                        {/* Poster Upload */}
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">Poster URL or Upload</label>
                          <div className="mt-1 flex gap-2">
                            <input
                              type="text"
                              value={movieForm.posterUrl}
                              onChange={(e) =>
                                setMovieForm({ ...movieForm, posterUrl: e.target.value })
                              }
                              placeholder="/uploads/... or https://..."
                              className="h-10 flex-1 rounded border border-white/15 bg-[#171717] px-3 text-xs text-white"
                            />
                            <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded border border-white/20 bg-[#171717] px-3 text-xs text-white hover:border-[#D8B447]">
                              <Upload className="h-3.5 w-3.5" />
                              <span>Upload</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/avif"
                                className="hidden"
                                onChange={(e) =>
                                  handleFileUpload(e.target.files?.[0], (url) =>
                                    setMovieForm((prev) => ({ ...prev, posterUrl: url }))
                                  )
                                }
                              />
                            </label>
                          </div>
                        </div>

                        {/* Backdrop Upload */}
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">
                            Backdrop URL or Upload
                          </label>
                          <div className="mt-1 flex gap-2">
                            <input
                              type="text"
                              value={movieForm.backdropUrl}
                              onChange={(e) =>
                                setMovieForm({ ...movieForm, backdropUrl: e.target.value })
                              }
                              placeholder="/uploads/... or https://..."
                              className="h-10 flex-1 rounded border border-white/15 bg-[#171717] px-3 text-xs text-white"
                            />
                            <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded border border-white/20 bg-[#171717] px-3 text-xs text-white hover:border-[#D8B447]">
                              <Upload className="h-3.5 w-3.5" />
                              <span>Upload</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/avif"
                                className="hidden"
                                onChange={(e) =>
                                  handleFileUpload(e.target.files?.[0], (url) =>
                                    setMovieForm((prev) => ({ ...prev, backdropUrl: url }))
                                  )
                                }
                              />
                            </label>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs text-[#AFAFAF]">Trailer URL (MP4/WebM)</label>
                          <input
                            type="text"
                            value={movieForm.trailerUrl}
                            onChange={(e) =>
                              setMovieForm({ ...movieForm, trailerUrl: e.target.value })
                            }
                            className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">
                            Authorized Video URL (Licensed Stream)
                          </label>
                          <input
                            type="text"
                            value={movieForm.authorizedVideoUrl}
                            onChange={(e) =>
                              setMovieForm({ ...movieForm, authorizedVideoUrl: e.target.value })
                            }
                            className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-xs text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-[#AFAFAF]">
                            Genres (comma separated) *
                          </label>
                          <input
                            type="text"
                            required
                            value={movieForm.genresText}
                            onChange={(e) =>
                              setMovieForm({ ...movieForm, genresText: e.target.value })
                            }
                            className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">Director</label>
                          <input
                            type="text"
                            value={movieForm.director}
                            onChange={(e) =>
                              setMovieForm({ ...movieForm, director: e.target.value })
                            }
                            className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">
                            Cast (comma separated)
                          </label>
                          <input
                            type="text"
                            value={movieForm.castText}
                            onChange={(e) =>
                              setMovieForm({ ...movieForm, castText: e.target.value })
                            }
                            className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-xs text-[#AFAFAF]">Release Date</label>
                            <input
                              type="text"
                              required
                              value={movieForm.releaseDate}
                              onChange={(e) =>
                                setMovieForm({ ...movieForm, releaseDate: e.target.value })
                              }
                              className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-2.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-[#AFAFAF]">Duration</label>
                            <input
                              type="text"
                              value={movieForm.duration}
                              onChange={(e) =>
                                setMovieForm({ ...movieForm, duration: e.target.value })
                              }
                              className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-2.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-[#AFAFAF]">Rating (0-10)</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              max="10"
                              value={movieForm.rating}
                              onChange={(e) =>
                                setMovieForm({ ...movieForm, rating: Number(e.target.value) })
                              }
                              className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-2.5 font-mono text-xs text-white"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-[#D4D4D4]">
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={movieForm.published}
                            onChange={(e) =>
                              setMovieForm({ ...movieForm, published: e.target.checked })
                            }
                          />
                          <span>Published</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={movieForm.featured}
                            onChange={(e) =>
                              setMovieForm({ ...movieForm, featured: e.target.checked })
                            }
                          />
                          <span>Featured</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={movieForm.upcoming}
                            onChange={(e) =>
                              setMovieForm({ ...movieForm, upcoming: e.target.checked })
                            }
                          />
                          <span>Upcoming Release</span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        className="h-10 rounded bg-[#D8B447] px-6 text-xs font-semibold text-[#050505]"
                      >
                        {editingMovieId ? 'Save Movie Changes' : 'Create Movie'}
                      </button>
                    </form>
                  )}

                  <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#101010]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-white/10 text-xs text-[#AFAFAF] uppercase">
                        <tr>
                          <th className="px-4 py-3">Title</th>
                          <th className="px-4 py-3">Release</th>
                          <th className="px-4 py-3">Rating</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {movies.map((m) => (
                          <tr key={m._id} className="hover:bg-white/[0.02]">
                            <td className="px-4 py-3">
                              <p className="font-medium text-white">{m.title}</p>
                              <p className="text-xs text-[#AFAFAF]">{m.genres.join(' · ')}</p>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-[#AFAFAF] tabular-nums">
                              {m.releaseDate}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-[#D8B447] tabular-nums">
                              {m.rating.toFixed(1)}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => toggleMoviePublish(m)}
                                className={`text-xs font-medium ${
                                  m.published ? 'text-emerald-400' : 'text-[#AFAFAF]'
                                }`}
                              >
                                {m.published ? 'Published' : 'Unpublished'}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditMovie(m)}
                                  className="rounded border border-white/15 px-3 py-1 text-xs text-white hover:border-[#D8B447]"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteMovie(m._id)}
                                  aria-label={`Delete ${m.title}`}
                                  className="rounded border border-white/15 p-1.5 text-[#E32636] hover:bg-[#E32636]/15"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ---------------- TV SERIES MANAGEMENT ---------------- */}
              {activeTab === 'series' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm text-[#AFAFAF] tabular-nums">
                      {seriesList.length} TV series in catalog
                    </p>
                    <button
                      type="button"
                      onClick={startCreateSeries}
                      className="inline-flex h-10 items-center gap-2 rounded bg-[#087CF0] px-4 text-xs font-semibold text-white hover:bg-[#198BFF]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add TV Series</span>
                    </button>
                  </div>

                  {showSeriesForm && (
                    <form
                      onSubmit={saveSeries}
                      className="space-y-5 rounded-xl border border-[#D8B447]/40 bg-[#101010] p-6"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="font-cinema text-xl text-white uppercase">
                          {editingSeriesId ? 'Edit TV Series' : 'Add New TV Series'}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setShowSeriesForm(false)}
                          className="text-xs text-[#AFAFAF] hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">Series Title *</label>
                          <input
                            type="text"
                            required
                            value={seriesForm.title}
                            onChange={(e) =>
                              setSeriesForm({ ...seriesForm, title: e.target.value })
                            }
                            className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">Creator</label>
                          <input
                            type="text"
                            value={seriesForm.creator}
                            onChange={(e) =>
                              setSeriesForm({ ...seriesForm, creator: e.target.value })
                            }
                            className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs text-[#AFAFAF]">Description *</label>
                          <textarea
                            rows={2}
                            required
                            value={seriesForm.description}
                            onChange={(e) =>
                              setSeriesForm({ ...seriesForm, description: e.target.value })
                            }
                            className="mt-1 w-full rounded border border-white/15 bg-[#171717] p-3 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">Genres (comma separated)</label>
                          <input
                            type="text"
                            required
                            value={seriesForm.genresText}
                            onChange={(e) =>
                              setSeriesForm({ ...seriesForm, genresText: e.target.value })
                            }
                            className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs text-[#AFAFAF]">Release Date</label>
                            <input
                              type="text"
                              value={seriesForm.releaseDate}
                              onChange={(e) =>
                                setSeriesForm({ ...seriesForm, releaseDate: e.target.value })
                              }
                              className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-[#AFAFAF]">Rating</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              max="10"
                              value={seriesForm.rating}
                              onChange={(e) =>
                                setSeriesForm({ ...seriesForm, rating: Number(e.target.value) })
                              }
                              className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 font-mono text-xs text-white"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">Poster URL / Upload</label>
                          <div className="mt-1 flex gap-2">
                            <input
                              type="text"
                              value={seriesForm.posterUrl}
                              onChange={(e) =>
                                setSeriesForm({ ...seriesForm, posterUrl: e.target.value })
                              }
                              className="h-10 flex-1 rounded border border-white/15 bg-[#171717] px-3 text-xs text-white"
                            />
                            <label className="inline-flex h-10 cursor-pointer items-center gap-1 rounded border border-white/20 bg-[#171717] px-3 text-xs text-white">
                              <Upload className="h-3.5 w-3.5" />
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleFileUpload(e.target.files?.[0], (url) =>
                                    setSeriesForm((prev) => ({ ...prev, posterUrl: url }))
                                  )
                                }
                              />
                            </label>
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-[#AFAFAF]">Backdrop URL / Upload</label>
                          <div className="mt-1 flex gap-2">
                            <input
                              type="text"
                              value={seriesForm.backdropUrl}
                              onChange={(e) =>
                                setSeriesForm({ ...seriesForm, backdropUrl: e.target.value })
                              }
                              className="h-10 flex-1 rounded border border-white/15 bg-[#171717] px-3 text-xs text-white"
                            />
                            <label className="inline-flex h-10 cursor-pointer items-center gap-1 rounded border border-white/20 bg-[#171717] px-3 text-xs text-white">
                              <Upload className="h-3.5 w-3.5" />
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleFileUpload(e.target.files?.[0], (url) =>
                                    setSeriesForm((prev) => ({ ...prev, backdropUrl: url }))
                                  )
                                }
                              />
                            </label>
                          </div>
                        </div>
                      </div>

                      {/* Seasons & Episodes Manager */}
                      <div className="border-t border-white/10 pt-4">
                        <div className="flex items-center justify-between">
                          <h3 className="font-cinema text-lg text-[#D8B447] uppercase">
                            Seasons &amp; Episodes
                          </h3>
                          <button
                            type="button"
                            onClick={addSeasonToForm}
                            className="rounded border border-[#D8B447]/60 px-3 py-1.5 text-xs font-medium text-[#D8B447]"
                          >
                            + Add Season
                          </button>
                        </div>

                        <div className="mt-4 space-y-4">
                          {seriesForm.seasons.map((season, sIdx) => (
                            <div
                              key={season.seasonNumber}
                              className="rounded-lg border border-white/10 bg-[#171717] p-4"
                            >
                              <div className="flex items-center justify-between">
                                <p className="font-cinema text-base text-white">
                                  Season {season.seasonNumber} ({season.episodes.length} Episodes)
                                </p>
                                <button
                                  type="button"
                                  onClick={() => addEpisodeToSeason(sIdx)}
                                  className="text-xs font-medium text-[#087CF0] hover:underline"
                                >
                                  + Add Episode
                                </button>
                              </div>

                              <div className="mt-3 space-y-3">
                                {season.episodes.map((ep, eIdx) => (
                                  <div
                                    key={eIdx}
                                    className="grid gap-2 border-t border-white/10 pt-3 md:grid-cols-12"
                                  >
                                    <input
                                      type="text"
                                      value={ep.title}
                                      onChange={(e) =>
                                        updateEpisodeField(sIdx, eIdx, 'title', e.target.value)
                                      }
                                      placeholder="Episode title"
                                      className="h-9 rounded border border-white/15 bg-[#101010] px-2.5 text-xs text-white md:col-span-3"
                                    />
                                    <input
                                      type="text"
                                      value={ep.duration}
                                      onChange={(e) =>
                                        updateEpisodeField(sIdx, eIdx, 'duration', e.target.value)
                                      }
                                      placeholder="50m"
                                      className="h-9 rounded border border-white/15 bg-[#101010] px-2.5 text-xs text-white md:col-span-2"
                                    />
                                    <input
                                      type="text"
                                      value={ep.thumbnailUrl}
                                      onChange={(e) =>
                                        updateEpisodeField(
                                          sIdx,
                                          eIdx,
                                          'thumbnailUrl',
                                          e.target.value
                                        )
                                      }
                                      placeholder="Thumbnail URL"
                                      className="h-9 rounded border border-white/15 bg-[#101010] px-2.5 text-xs text-white md:col-span-3"
                                    />
                                    <input
                                      type="text"
                                      value={ep.description}
                                      onChange={(e) =>
                                        updateEpisodeField(
                                          sIdx,
                                          eIdx,
                                          'description',
                                          e.target.value
                                        )
                                      }
                                      placeholder="Episode summary"
                                      className="h-9 rounded border border-white/15 bg-[#101010] px-2.5 text-xs text-white md:col-span-3"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => removeEpisodeFromSeason(sIdx, eIdx)}
                                      className="flex h-9 items-center justify-center rounded border border-white/10 text-[#E32636] hover:bg-[#E32636]/15 md:col-span-1"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="h-10 rounded bg-[#D8B447] px-6 text-xs font-semibold text-[#050505]"
                      >
                        {editingSeriesId ? 'Save Series Changes' : 'Create Series'}
                      </button>
                    </form>
                  )}

                  <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#101010]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-white/10 text-xs text-[#AFAFAF] uppercase">
                        <tr>
                          <th className="px-4 py-3">Series</th>
                          <th className="px-4 py-3">Seasons</th>
                          <th className="px-4 py-3">Rating</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {seriesList.map((s) => (
                          <tr key={s._id} className="hover:bg-white/[0.02]">
                            <td className="px-4 py-3">
                              <p className="font-medium text-white">{s.title}</p>
                              <p className="text-xs text-[#AFAFAF]">{s.genres.join(' · ')}</p>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-[#AFAFAF] tabular-nums">
                              {s.seasons.length} Seasons /{' '}
                              {s.seasons.reduce((acc, sn) => acc + sn.episodes.length, 0)} Episodes
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-[#D8B447] tabular-nums">
                              {s.rating.toFixed(1)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditSeries(s)}
                                  className="rounded border border-white/15 px-3 py-1 text-xs text-white hover:border-[#D8B447]"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteSeries(s._id)}
                                  aria-label={`Delete ${s.title}`}
                                  className="rounded border border-white/15 p-1.5 text-[#E32636] hover:bg-[#E32636]/15"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ---------------- CATEGORIES MANAGEMENT ---------------- */}
              {activeTab === 'categories' && (
                <div className="grid gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={saveCategory}
                    className="space-y-4 rounded-lg border border-white/10 bg-[#101010] p-6 lg:col-span-4"
                  >
                    <h2 className="font-cinema text-lg text-white uppercase">
                      {editingCatId ? 'Edit Category' : 'Add Category'}
                    </h2>
                    <div>
                      <label className="block text-xs text-[#AFAFAF]">Category Name</label>
                      <input
                        type="text"
                        required
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        placeholder="e.g. Documentary"
                        className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#AFAFAF]">Applies To</label>
                      <select
                        value={catType}
                        onChange={(e) =>
                          setCatType(e.target.value as 'movie' | 'series' | 'both')
                        }
                        className="mt-1 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                      >
                        <option value="both">Movies &amp; TV Series</option>
                        <option value="movie">Movies Only</option>
                        <option value="series">TV Series Only</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="h-10 flex-1 rounded bg-[#D8B447] text-xs font-semibold text-[#050505]"
                      >
                        {editingCatId ? 'Update' : 'Add Category'}
                      </button>
                      {editingCatId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(null);
                            setCatName('');
                          }}
                          className="h-10 rounded border border-white/15 px-3 text-xs text-white"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#101010] lg:col-span-8">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-white/10 text-xs text-[#AFAFAF] uppercase">
                        <tr>
                          <th className="px-4 py-3">Name</th>
                          <th className="px-4 py-3">Slug</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {categories.map((cat) => (
                          <tr key={cat._id}>
                            <td className="px-4 py-3 font-medium text-white">{cat.name}</td>
                            <td className="px-4 py-3 font-mono text-xs text-[#AFAFAF]">
                              {cat.slug}
                            </td>
                            <td className="px-4 py-3 capitalize text-xs text-[#AFAFAF]">
                              {cat.type}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCatId(cat._id);
                                    setCatName(cat.name);
                                    setCatType(cat.type);
                                  }}
                                  className="rounded border border-white/15 px-3 py-1 text-xs text-white hover:border-[#D8B447]"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteCategory(cat._id)}
                                  className="rounded border border-white/15 p-1.5 text-[#E32636] hover:bg-[#E32636]/15"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ---------------- USERS MANAGEMENT ---------------- */}
              {activeTab === 'users' && (
                <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#101010]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-white/10 text-xs text-[#AFAFAF] uppercase">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Watchlist</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {users.map((u) => (
                        <tr key={u._id}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-white">{u.name}</p>
                            <p className="text-xs text-[#AFAFAF]">{u.email}</p>
                          </td>
                          <td className="px-4 py-3 text-xs uppercase text-[#D8B447]">{u.role}</td>
                          <td className="px-4 py-3 font-mono text-xs text-[#AFAFAF] tabular-nums">
                            {u.watchlist.length}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span className={u.isBlocked ? 'text-[#E32636]' : 'text-emerald-400'}>
                              {u.isBlocked ? 'Blocked' : 'Active'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {u._id !== user._id ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateUserAccess(u, {
                                      role: u.role === 'admin' ? 'user' : 'admin',
                                    })
                                  }
                                  className="rounded border border-white/15 px-3 py-1 text-xs text-white hover:border-[#D8B447]"
                                >
                                  {u.role === 'admin' ? 'Demote' : 'Make Admin'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateUserAccess(u, { isBlocked: !u.isBlocked })
                                  }
                                  className="rounded border border-white/15 px-3 py-1 text-xs text-[#E32636] hover:bg-[#E32636]/15"
                                >
                                  {u.isBlocked ? 'Unblock' : 'Block'}
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-[#AFAFAF]">Current Session</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ---------------- HOMEPAGE MANAGEMENT ---------------- */}
              {activeTab === 'homepage' && hpConfig && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm text-[#AFAFAF]">
                      Choose which movies and TV series appear in each curated homepage section.
                    </p>
                    <button
                      type="button"
                      onClick={saveHomepage}
                      className="h-10 rounded bg-[#D8B447] px-6 text-xs font-semibold text-[#050505]"
                    >
                      Save Homepage Layout
                    </button>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-lg border border-white/10 bg-[#101010] p-5">
                      <label className="block font-cinema text-base text-[#D8B447] uppercase">
                        Featured Movie Spotlight Banner
                      </label>
                      <select
                        value={hpConfig.featuredMovieSlug}
                        onChange={(e) =>
                          setHpConfig({ ...hpConfig, featuredMovieSlug: e.target.value })
                        }
                        className="mt-3 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                      >
                        {movies.map((m) => (
                          <option key={m._id} value={m.slug}>
                            {m.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rounded-lg border border-white/10 bg-[#101010] p-5">
                      <label className="block font-cinema text-base text-[#D8B447] uppercase">
                        Featured Popular TV Series Banner
                      </label>
                      <select
                        value={hpConfig.featuredSeriesSlug}
                        onChange={(e) =>
                          setHpConfig({ ...hpConfig, featuredSeriesSlug: e.target.value })
                        }
                        className="mt-3 h-10 w-full rounded border border-white/15 bg-[#171717] px-3 text-sm text-white"
                      >
                        {seriesList.map((s) => (
                          <option key={s._id} value={s.slug}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rounded-lg border border-white/10 bg-[#101010] p-5">
                      <h3 className="font-cinema text-base text-white uppercase">
                        Hero Banner Slides
                      </h3>
                      <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1 text-xs">
                        {movies.map((m) => (
                          <label key={m._id} className="flex items-center gap-2.5 text-[#D4D4D4]">
                            <input
                              type="checkbox"
                              checked={hpConfig.heroMovieSlugs.includes(m.slug)}
                              onChange={() => toggleSlugInList('heroMovieSlugs', m.slug)}
                            />
                            <span>{m.title}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-white/10 bg-[#101010] p-5">
                      <h3 className="font-cinema text-base text-white uppercase">
                        Most Viewed Carousel
                      </h3>
                      <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1 text-xs">
                        {movies.map((m) => (
                          <label key={m._id} className="flex items-center gap-2.5 text-[#D4D4D4]">
                            <input
                              type="checkbox"
                              checked={hpConfig.mostViewedSlugs.includes(m.slug)}
                              onChange={() => toggleSlugInList('mostViewedSlugs', m.slug)}
                            />
                            <span>{m.title}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

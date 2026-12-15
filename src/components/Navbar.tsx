import {
  Bookmark,
  ChevronDown,
  Clock,
  LogOut,
  Menu,
  Search,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Movie, Series } from '../types/media';

const SEARCH_HISTORY_KEY = 'movie_love_recent_searches';

export function Navbar() {
  const { user, logout, adminSetupRequired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<{ movies: Movie[]; series: Series[] }>({
    movies: [],
    series: [],
  });
  const [profileOpen, setProfileOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions({ movies: [], series: [] });
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.search(trimmed);
        setSuggestions({
          movies: res.movies.slice(0, 4),
          series: res.series.slice(0, 3),
        });
      } catch {
        // Ignore transient suggestion error
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const saveSearchTerm = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecentSearches(next);
    try {
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      navigate('/search');
      return;
    }
    saveSearchTerm(trimmed);
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      isActive ? 'text-[#D8B447]' : 'text-white/80 hover:text-white'
    }`;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${
        scrolled
          ? 'border-b border-white/10 bg-[#050505]/95 backdrop-blur-md'
          : 'bg-gradient-to-b from-black/90 via-black/55 to-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-10">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          className="font-cinema text-2xl font-bold tracking-[0.12em] text-[#D8B447] uppercase whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
        >
          MOVIE LOVE
        </Link>

        {/* Zone 2: Center Navigation Links */}
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/tv-shows" className={navLinkClass}>
            TV Shows
          </NavLink>
          <NavLink to="/movies" className={navLinkClass}>
            Movies
          </NavLink>
          <NavLink to="/upcoming" className={navLinkClass}>
            Upcoming
          </NavLink>
        </nav>

        {/* Zone 3: Search + Account / Auth */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Desktop Search Box */}
          <div ref={searchContainerRef} className="relative hidden sm:block">
            <form onSubmit={handleSearchSubmit} className="flex items-center">
              <div
                className={`flex items-center border transition-all duration-200 ${
                  searchOpen
                    ? 'w-64 border-[#D8B447]/60 bg-[#101010] lg:w-72'
                    : 'w-44 border-white/15 bg-black/50 hover:border-white/30 lg:w-52'
                } rounded-md px-3 py-1.5`}
              >
                <Search className="h-4 w-4 shrink-0 text-[#AFAFAF]" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search titles, cast, genre..."
                  aria-label="Search movies and TV series"
                  className="ml-2 w-full bg-transparent text-xs text-white placeholder-[#AFAFAF]/80 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="ml-1 text-[#AFAFAF] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </form>

            {searchOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 overflow-hidden rounded-lg border border-white/15 bg-[#101010] shadow-2xl">
                {searchQuery.trim().length >= 2 ? (
                  <div className="max-h-96 overflow-y-auto p-3">
                    {suggestions.movies.length === 0 && suggestions.series.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#AFAFAF]">
                        No matches for &ldquo;{searchQuery}&rdquo;
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {suggestions.movies.length > 0 && (
                          <div>
                            <p className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-[#D8B447] uppercase">
                              Movies
                            </p>
                            {suggestions.movies.map((m) => (
                              <Link
                                key={m._id}
                                to={`/movies/${m.slug}`}
                                onClick={() => saveSearchTerm(m.title)}
                                className="flex items-center justify-between rounded px-2 py-2 text-xs text-white transition-colors hover:bg-white/10"
                              >
                                <span className="truncate font-medium">{m.title}</span>
                                <span className="ml-2 shrink-0 text-[#AFAFAF] tabular-nums">
                                  {m.releaseDate.slice(0, 4)}
                                </span>
                              </Link>
                            ))}
                          </div>
                        )}
                        {suggestions.series.length > 0 && (
                          <div>
                            <p className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-[#D8B447] uppercase">
                              TV Series
                            </p>
                            {suggestions.series.map((s) => (
                              <Link
                                key={s._id}
                                to={`/series/${s.slug}`}
                                onClick={() => saveSearchTerm(s.title)}
                                className="flex items-center justify-between rounded px-2 py-2 text-xs text-white transition-colors hover:bg-white/10"
                              >
                                <span className="truncate font-medium">{s.title}</span>
                                <span className="ml-2 shrink-0 text-[#AFAFAF] tabular-nums">
                                  {s.seasons.length}S
                                </span>
                              </Link>
                            ))}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={handleSearchSubmit}
                          className="w-full border-t border-white/10 pt-2 text-center text-xs font-medium text-[#087CF0] hover:underline"
                        >
                          View all results for &ldquo;{searchQuery}&rdquo;
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3">
                    <div className="flex items-center justify-between px-1 pb-2">
                      <span className="text-[11px] font-semibold tracking-wider text-[#AFAFAF] uppercase">
                        Recent Searches
                      </span>
                      {recentSearches.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setRecentSearches([]);
                            localStorage.removeItem(SEARCH_HISTORY_KEY);
                          }}
                          className="text-[11px] text-[#AFAFAF] hover:text-white"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {recentSearches.length === 0 ? (
                      <p className="px-1 py-2 text-xs text-[#AFAFAF]">
                        Search by movie title, TV series, actor, director, genre, or year.
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              setSearchQuery(term);
                              navigate(`/search?q=${encodeURIComponent(term)}`);
                            }}
                            className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-white/90 hover:bg-white/10"
                          >
                            <Clock className="h-3.5 w-3.5 text-[#AFAFAF]" />
                            <span className="truncate">{term}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Auth / Profile Dropdown */}
          {user ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-expanded={profileOpen}
                aria-label="User account menu"
                className="flex h-9 items-center gap-2 rounded-md border border-white/15 bg-[#171717] px-2.5 text-xs font-medium text-white transition-colors hover:border-[#D8B447]/60 whitespace-nowrap shrink-0"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D8B447] text-[11px] font-bold text-[#050505]">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-[100px] truncate lg:inline">{user.name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#AFAFAF]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 overflow-hidden rounded-lg border border-white/15 bg-[#101010] py-1.5 shadow-2xl">
                  <div className="border-b border-white/10 px-4 py-2.5">
                    <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                    <p className="truncate text-xs text-[#AFAFAF]">{user.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-white/90 hover:bg-white/10"
                  >
                    <UserIcon className="h-4 w-4 text-[#AFAFAF]" />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    to="/watchlist"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-white/90 hover:bg-white/10"
                  >
                    <Bookmark className="h-4 w-4 text-[#AFAFAF]" />
                    <span>My Watchlist</span>
                  </Link>
                  <Link
                    to="/watch-history"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-white/90 hover:bg-white/10"
                  >
                    <Clock className="h-4 w-4 text-[#AFAFAF]" />
                    <span>Watch History</span>
                  </Link>
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      className="flex items-center gap-2.5 border-t border-white/10 px-4 py-2.5 text-xs font-medium text-[#D8B447] hover:bg-white/10"
                    >
                      <Shield className="h-4 w-4" />
                      <span>Admin Dashboard</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate('/');
                    }}
                    className="flex w-full items-center gap-2.5 border-t border-white/10 px-4 py-2.5 text-left text-xs text-[#E32636] hover:bg-white/10"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                className="px-3 py-2 text-xs font-medium text-white/90 transition-colors hover:text-[#D8B447] whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded bg-[#087CF0] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#198BFF] whitespace-nowrap shrink-0"
              >
                Register
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded border border-white/15 bg-[#101010] text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-[#050505] px-4 pb-6 pt-4 md:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-4 flex items-center rounded-md border border-white/15 bg-[#101010] px-3 py-2.5">
            <Search className="h-4 w-4 text-[#AFAFAF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search movies, series, cast..."
              className="ml-2 w-full bg-transparent text-sm text-white placeholder-[#AFAFAF] focus:outline-none"
            />
          </form>

          <nav className="flex flex-col space-y-1">
            <Link to="/" className="rounded px-3 py-2.5 text-sm font-medium text-white hover:bg-white/5">
              Home
            </Link>
            <Link to="/tv-shows" className="rounded px-3 py-2.5 text-sm font-medium text-white hover:bg-white/5">
              TV Shows
            </Link>
            <Link to="/movies" className="rounded px-3 py-2.5 text-sm font-medium text-white hover:bg-white/5">
              Movies
            </Link>
            <Link to="/upcoming" className="rounded px-3 py-2.5 text-sm font-medium text-white hover:bg-white/5">
              Upcoming
            </Link>
            <Link to="/search" className="rounded px-3 py-2.5 text-sm font-medium text-white hover:bg-white/5">
              Search Catalog
            </Link>
            {(user?.role === 'admin' || adminSetupRequired) && (
              <Link
                to="/admin"
                className="rounded px-3 py-2.5 text-sm font-medium text-[#D8B447] hover:bg-white/5"
              >
                Admin Panel
              </Link>
            )}
          </nav>

          {!user && (
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <Link
                to="/login"
                className="flex h-11 items-center justify-center rounded border border-white/20 text-sm font-medium text-white"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="flex h-11 items-center justify-center rounded bg-[#087CF0] text-sm font-semibold text-white"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

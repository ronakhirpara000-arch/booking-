import { Clock, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MediaCard } from '../components/MediaCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { api } from '../services/api';
import type { Movie, Series } from '../types/media';

const SEARCH_HISTORY_KEY = 'movie_love_recent_searches';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [input, setInput] = useState(initialQuery);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(Boolean(initialQuery));
  const [quickView, setQuickView] = useState<{ item: Movie | Series; type: 'movie' | 'series' } | null>(
    null
  );
  const [history, setHistory] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setInput(initialQuery);
    if (!initialQuery.trim()) {
      setMovies([]);
      setSeries([]);
      setSearched(false);
      return;
    }
    let active = true;
    setLoading(true);
    setSearched(true);
    api
      .search(initialQuery.trim())
      .then((res) => {
        if (!active) return;
        setMovies(res.movies);
        setSeries(res.series);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialQuery]);

  const executeSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) {
      setSearchParams({});
      return;
    }
    const nextHistory = [clean, ...history.filter((h) => h.toLowerCase() !== clean.toLowerCase())].slice(
      0,
      8
    );
    setHistory(nextHistory);
    try {
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(nextHistory));
    } catch {
      // ignore
    }
    setSearchParams({ q: clean });
  };

  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="border-b border-white/10 pb-8">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
            Catalog Discovery
          </p>
          <h1 className="mt-1 font-cinema text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl">
            Search Movie Love
          </h1>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeSearch(input);
            }}
            className="mt-6 flex max-w-2xl items-center gap-3"
          >
            <div className="relative flex flex-1 items-center rounded-lg border border-white/15 bg-[#101010] px-4 focus-within:border-[#D8B447]">
              <Search className="h-5 w-5 text-[#AFAFAF]" />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Search by title, actor, director, genre, or release year..."
                className="h-12 w-full bg-transparent px-3 text-sm text-white placeholder-[#AFAFAF] focus:outline-none"
              />
              {input && (
                <button
                  type="button"
                  onClick={() => {
                    setInput('');
                    setSearchParams({});
                  }}
                  aria-label="Clear search"
                  className="text-[#AFAFAF] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="h-12 rounded-lg bg-[#087CF0] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#198BFF] whitespace-nowrap"
            >
              Search
            </button>
          </form>

          {history.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#AFAFAF]">Recent:</span>
              {history.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => executeSearch(term)}
                  className="inline-flex items-center gap-1.5 rounded border border-white/12 bg-[#171717] px-3 py-1 text-xs text-white/90 hover:border-[#D8B447] hover:text-[#D8B447]"
                >
                  <Clock className="h-3 w-3 text-[#AFAFAF]" />
                  <span>{term}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setHistory([]);
                  localStorage.removeItem(SEARCH_HISTORY_KEY);
                }}
                className="ml-2 text-xs text-[#AFAFAF] hover:text-white"
              >
                Clear history
              </button>
            </div>
          )}
        </div>

        {/* Results */}
        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-[2/3] animate-pulse rounded-lg bg-[#171717]" />
              ))}
            </div>
          ) : !searched ? (
            <div className="rounded-xl border border-white/10 bg-[#101010] p-12 text-center">
              <h2 className="font-cinema text-2xl text-white uppercase">
                Explore Films, Series &amp; Creators
              </h2>
              <p className="mt-2 text-sm text-[#AFAFAF]">
                Try searching for &ldquo;Sci-Fi&rdquo;, &ldquo;Elena Vance&rdquo;, &ldquo;2026&rdquo;, or &ldquo;House of Sovereign&rdquo;.
              </p>
            </div>
          ) : movies.length === 0 && series.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#101010] p-12 text-center">
              <h2 className="font-cinema text-2xl text-white uppercase">
                No Results for &ldquo;{initialQuery}&rdquo;
              </h2>
              <p className="mt-2 text-sm text-[#AFAFAF]">
                Check the spelling or search by genre, cast member, director, or year.
              </p>
            </div>
          ) : (
            <div className="space-y-12">
              {movies.length > 0 && (
                <div>
                  <h2 className="mb-5 font-cinema text-2xl font-semibold text-white uppercase">
                    Movies ({movies.length})
                  </h2>
                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {movies.map((m) => (
                      <MediaCard
                        key={m._id}
                        item={m}
                        type="movie"
                        onQuickView={(item, type) => setQuickView({ item, type })}
                      />
                    ))}
                  </div>
                </div>
              )}

              {series.length > 0 && (
                <div>
                  <h2 className="mb-5 font-cinema text-2xl font-semibold text-white uppercase">
                    TV Series ({series.length})
                  </h2>
                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {series.map((s) => (
                      <MediaCard
                        key={s._id}
                        item={s}
                        type="series"
                        onQuickView={(item, type) => setQuickView({ item, type })}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <QuickViewModal
        item={quickView?.item || null}
        type={quickView?.type || 'movie'}
        onClose={() => setQuickView(null)}
      />
    </div>
  );
}

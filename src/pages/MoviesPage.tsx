import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MediaCard } from '../components/MediaCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { api } from '../services/api';
import type { Category, Movie, Series } from '../types/media';

export function MoviesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeGenre = searchParams.get('genre') || 'All';
  const activeSort = searchParams.get('sort') || 'views';
  const activePage = Number(searchParams.get('page')) || 1;

  const [movies, setMovies] = useState<Movie[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [quickView, setQuickView] = useState<{ item: Movie | Series; type: 'movie' | 'series' } | null>(
    null
  );

  useEffect(() => {
    api.getCategories().then((res) => setCategories(res.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getMovies({
        genre: activeGenre,
        sort: activeSort,
        upcoming: false,
        page: activePage,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setMovies(res.items);
        setTotal(res.total);
        setPages(res.pages);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeGenre, activeSort, activePage]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'All' && key === 'genre') next.delete('genre');
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
              Cinema Library
            </p>
            <h1 className="mt-1 font-cinema text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl">
              Movies
            </h1>
            <p className="mt-2 text-sm text-[#AFAFAF] tabular-nums">
              Showing {movies.length} of {total} curated titles
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="movie-sort" className="text-xs text-[#AFAFAF]">
              Sort by
            </label>
            <select
              id="movie-sort"
              value={activeSort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="h-10 rounded border border-white/15 bg-[#101010] px-3 text-xs font-medium text-white focus:border-[#D8B447] focus:outline-none"
            >
              <option value="views">Most Viewed</option>
              <option value="rating">Highest Rated</option>
              <option value="releaseDate">Latest Release</option>
            </select>
          </div>
        </div>

        {/* Genre Filters */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-6">
          {['All', ...categories.map((c) => c.name)].map((genre) => {
            const active = activeGenre.toLowerCase() === genre.toLowerCase();
            return (
              <button
                key={genre}
                type="button"
                onClick={() => updateParam('genre', genre)}
                className={`h-9 rounded-full px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#D8B447] text-[#050505]'
                    : 'border border-white/12 bg-[#171717] text-[#D4D4D4] hover:border-[#D8B447]/60 hover:text-white'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div key={idx} className="aspect-[2/3] animate-pulse rounded-lg bg-[#171717]" />
            ))}
          </div>
        ) : movies.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#101010] p-14 text-center">
            <h2 className="font-cinema text-2xl text-white">No Movies Found</h2>
            <p className="mt-2 text-sm text-[#AFAFAF]">
              Try selecting another category or clearing your active filter.
            </p>
            <button
              type="button"
              onClick={() => updateParam('genre', 'All')}
              className="mt-5 rounded bg-[#D8B447] px-5 py-2.5 text-xs font-semibold text-[#050505]"
            >
              Show All Movies
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {movies.map((movie) => (
              <MediaCard
                key={movie._id}
                item={movie}
                type="movie"
                onQuickView={(item, type) => setQuickView({ item, type })}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-2">
            {Array.from({ length: pages }).map((_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => updateParam('page', String(pageNum))}
                  className={`h-10 w-10 rounded text-xs font-semibold tabular-nums transition-colors ${
                    pageNum === activePage
                      ? 'bg-[#D8B447] text-[#050505]'
                      : 'border border-white/15 bg-[#101010] text-white hover:border-[#D8B447]'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <QuickViewModal
        item={quickView?.item || null}
        type={quickView?.type || 'movie'}
        onClose={() => setQuickView(null)}
      />
    </div>
  );
}

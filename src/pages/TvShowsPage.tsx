import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MediaCard } from '../components/MediaCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { api } from '../services/api';
import type { Category, Movie, Series } from '../types/media';

export function TvShowsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeGenre = searchParams.get('genre') || 'All';

  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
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
      .getSeries({ genre: activeGenre, limit: 24 })
      .then((res) => {
        if (active) setSeriesList(res.items);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeGenre]);

  const selectGenre = (genre: string) => {
    const next = new URLSearchParams(searchParams);
    if (genre === 'All') next.delete('genre');
    else next.set('genre', genre);
    setSearchParams(next);
  };

  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="border-b border-white/10 pb-8">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
            Prestige Television
          </p>
          <h1 className="mt-1 font-cinema text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl">
            TV Shows &amp; Series
          </h1>
          <p className="mt-2 text-sm text-[#AFAFAF]">
            Multi-season drama, sci-fi thrillers, and original episodic storytelling.
          </p>
        </div>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-6">
          {['All', ...categories.map((c) => c.name)].map((genre) => {
            const active = activeGenre.toLowerCase() === genre.toLowerCase();
            return (
              <button
                key={genre}
                type="button"
                onClick={() => selectGenre(genre)}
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

        {loading ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="aspect-[2/3] animate-pulse rounded-lg bg-[#171717]" />
            ))}
          </div>
        ) : seriesList.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#101010] p-14 text-center">
            <h2 className="font-cinema text-2xl text-white">No Series Match This Genre</h2>
            <button
              type="button"
              onClick={() => selectGenre('All')}
              className="mt-5 rounded bg-[#D8B447] px-5 py-2.5 text-xs font-semibold text-[#050505]"
            >
              View All TV Series
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {seriesList.map((series) => (
              <MediaCard
                key={series._id}
                item={series}
                type="series"
                onQuickView={(item, type) => setQuickView({ item, type })}
              />
            ))}
          </div>
        )}
      </div>

      <QuickViewModal
        item={quickView?.item || null}
        type={quickView?.type || 'series'}
        onClose={() => setQuickView(null)}
      />
    </div>
  );
}

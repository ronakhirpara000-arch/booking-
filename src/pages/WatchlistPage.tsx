import { Bookmark, Play, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PosterArtwork } from '../components/PosterArtwork';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { HydratedWatchlistItem } from '../types/media';

export function WatchlistPage() {
  const { updateWatchlistState, showToast } = useAuth();
  const [items, setItems] = useState<HydratedWatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWatchlist = async () => {
    setLoading(true);
    try {
      const res = await api.getWatchlist();
      setItems(res.items);
      updateWatchlistState(res.watchlist);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWatchlist();
  }, []);

  const handleRemove = async (itemId: string, title: string) => {
    try {
      const res = await api.removeWatchlist(itemId);
      updateWatchlistState(res.watchlist);
      setItems((prev) => prev.filter((entry) => entry.itemId !== itemId));
      showToast(`Removed "${title}" from Watchlist.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to remove item.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="border-b border-white/10 pb-8">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
            Personal Library
          </p>
          <h1 className="mt-1 font-cinema text-4xl font-bold text-white uppercase sm:text-5xl">
            My Watchlist
          </h1>
          <p className="mt-2 text-sm text-[#AFAFAF] tabular-nums">
            {items.length} saved {items.length === 1 ? 'title' : 'titles'}
          </p>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] animate-pulse rounded-lg bg-[#171717]" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 rounded-xl border border-white/10 bg-[#101010] p-14 text-center">
            <Bookmark className="mx-auto h-8 w-8 text-[#D8B447]" />
            <h2 className="mt-4 font-cinema text-2xl text-white uppercase">
              Your Watchlist is Empty
            </h2>
            <p className="mt-2 text-sm text-[#AFAFAF]">
              Save movies and TV series across Movie Love to build your personal queue.
            </p>
            <Link
              to="/movies"
              className="mt-6 inline-flex h-11 items-center rounded bg-[#087CF0] px-6 text-sm font-semibold text-white"
            >
              Browse Movies
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {items.map((entry) => {
              const media = entry.item;
              const detailPath =
                entry.itemType === 'series' ? `/series/${media.slug}` : `/movies/${media.slug}`;
              const watchPath =
                entry.itemType === 'series'
                  ? `/watch/series/${media.slug}?season=1&episode=1`
                  : `/watch/movie/${media.slug}`;

              return (
                <article
                  key={`${entry.itemType}-${entry.itemId}`}
                  className="flex flex-col overflow-hidden rounded-lg border border-white/10 bg-[#101010]"
                >
                  <Link to={detailPath} className="block aspect-[2/3] w-full overflow-hidden">
                    <PosterArtwork
                      src={media.posterUrl}
                      alt={media.title}
                      title={media.title}
                      theme={media.artworkTheme}
                      aspect="poster"
                      className="h-full w-full"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <Link
                        to={detailPath}
                        className="block truncate font-cinema text-base font-medium text-white hover:text-[#D8B447]"
                      >
                        {media.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#AFAFAF]">
                        {entry.itemType === 'series' ? 'TV Series' : 'Movie'} ·{' '}
                        {media.releaseDate.slice(0, 4)}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                      <Link
                        to={watchPath}
                        className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded bg-[#087CF0] text-xs font-semibold text-white hover:bg-[#198BFF]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Play</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemove(entry.itemId, media.title)}
                        aria-label={`Remove ${media.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded border border-white/15 text-[#AFAFAF] hover:border-[#E32636] hover:text-[#E32636]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

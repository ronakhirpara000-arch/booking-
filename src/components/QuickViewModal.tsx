import { Bookmark, Check, Info, Play, Star, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Movie, Series } from '../types/media';
import { PosterArtwork } from './PosterArtwork';

interface QuickViewModalProps {
  item: Movie | Series | null;
  type: 'movie' | 'series';
  onClose: () => void;
}

export function QuickViewModal({ item, type, onClose }: QuickViewModalProps) {
  const { isInWatchlist, toggleWatchlist } = useAuth();

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const saved = isInWatchlist(item._id, item.slug);
  const year = item.releaseDate?.slice(0, 4) || '2026';
  const detailPath = type === 'movie' ? `/movies/${item.slug}` : `/series/${item.slug}`;
  const watchPath =
    type === 'movie'
      ? `/watch/movie/${item.slug}`
      : `/watch/series/${item.slug}?season=1&episode=1`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl overflow-hidden rounded-xl border border-white/10 bg-[#101010] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-[#D8B447] hover:text-[#050505]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Backdrop header */}
        <div className="relative h-64 w-full sm:h-80">
          <PosterArtwork
            src={item.backdropUrl || item.posterUrl}
            alt={item.title}
            title={item.title}
            theme={item.artworkTheme}
            aspect="backdrop"
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101010] via-[#101010]/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6">
            <h2
              id="quick-view-title"
              className="font-cinema text-3xl font-semibold tracking-tight text-white sm:text-4xl"
            >
              {item.title}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#AFAFAF] tabular-nums">
              <span className="inline-flex items-center gap-1 font-medium text-[#D8B447]">
                <Star className="h-3.5 w-3.5 fill-[#D8B447]" />
                {item.rating.toFixed(1)} · {item.ratingLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{year}</span>
              <span aria-hidden="true">·</span>
              <span>
                {type === 'movie'
                  ? (item as Movie).duration
                  : `${(item as Series).seasons.length} Seasons`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.genres.join(' / ')}</span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6 pt-3">
          <p className="text-sm leading-relaxed text-[#D4D4D4]">{item.description}</p>

          <div className="grid gap-3 border-t border-white/10 pt-4 text-xs text-[#AFAFAF] sm:grid-cols-2">
            <div>
              <span className="text-white/60">
                {type === 'movie' ? 'Director: ' : 'Creator: '}
              </span>
              <span className="text-white">
                {type === 'movie' ? (item as Movie).director : (item as Series).creator}
              </span>
            </div>
            <div>
              <span className="text-white/60">Language: </span>
              <span className="text-white">{item.language}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-white/60">Starring: </span>
              <span className="text-white">{item.cast.join(', ')}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to={watchPath}
              onClick={onClose}
              className="inline-flex h-11 items-center gap-2 rounded bg-[#087CF0] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#198BFF] whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Play Now</span>
            </Link>
            <button
              type="button"
              onClick={() =>
                toggleWatchlist({
                  itemId: item._id,
                  itemType: type,
                  slug: item.slug,
                  title: item.title,
                })
              }
              className={`inline-flex h-11 items-center gap-2 rounded border px-5 text-sm font-semibold transition-colors whitespace-nowrap ${
                saved
                  ? 'border-[#D8B447] bg-[#D8B447] text-[#050505]'
                  : 'border-white/20 bg-white/5 text-white hover:border-[#D8B447] hover:text-[#D8B447]'
              }`}
            >
              {saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              <span>{saved ? 'In Watchlist' : 'Add to Watchlist'}</span>
            </button>
            <Link
              to={detailPath}
              onClick={onClose}
              className="inline-flex h-11 items-center gap-2 rounded border border-white/15 px-5 text-sm font-medium text-[#AFAFAF] transition-colors hover:border-white/40 hover:text-white whitespace-nowrap"
            >
              <Info className="h-4 w-4" />
              <span>Full Details</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

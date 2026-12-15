import { Bookmark, Check, Eye, Play, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Movie, Series } from '../types/media';
import { PosterArtwork } from './PosterArtwork';

interface MediaCardProps {
  item: Movie | Series;
  type: 'movie' | 'series';
  onQuickView?: (item: Movie | Series, type: 'movie' | 'series') => void;
}

export function MediaCard({ item, type, onQuickView }: MediaCardProps) {
  const { isInWatchlist, toggleWatchlist } = useAuth();
  const saved = isInWatchlist(item._id, item.slug);
  const year = item.releaseDate ? item.releaseDate.slice(0, 4) : '2026';
  const detailPath = type === 'movie' ? `/movies/${item.slug}` : `/series/${item.slug}`;
  const watchPath =
    type === 'movie'
      ? `/watch/movie/${item.slug}`
      : `/watch/series/${item.slug}?season=1&episode=1`;
  const seasonCount = type === 'series' ? (item as Series).seasons?.length || 1 : 0;

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[#171717] transition-transform duration-200 ease-out group-hover:-translate-y-1">
        <Link to={detailPath} className="block h-full w-full" aria-label={`View ${item.title}`}>
          <PosterArtwork
            src={item.posterUrl}
            alt={`${item.title} poster`}
            title={item.title}
            subtitle={item.genres.slice(0, 2).join(' · ')}
            theme={item.artworkTheme}
            aspect="poster"
            className="h-full w-full"
            imgClassName="transition-transform duration-300 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Subtle gradient scrim on hover for action controls */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent opacity-60 transition-opacity duration-200 group-hover:opacity-95" />

        {/* Top-right compact rating indicator */}
        <div className="pointer-events-none absolute right-2.5 top-2.5 flex items-center gap-1 bg-black/75 px-2 py-0.5 text-xs font-medium text-[#D8B447] backdrop-blur-sm tabular-nums">
          <Star className="h-3 w-3 fill-[#D8B447] text-[#D8B447]" />
          <span>{item.rating.toFixed(1)}</span>
        </div>

        {/* Hover action overlay */}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
          <Link
            to={watchPath}
            className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded bg-[#087CF0] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#198BFF] whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Play</span>
          </Link>
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(item, type)}
              aria-label={`Quick view ${item.title}`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-[#D8B447] hover:text-[#050505]"
            >
              <Eye className="h-4 w-4" />
            </button>
          )}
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
            aria-label={saved ? `Remove ${item.title} from watchlist` : `Add ${item.title} to watchlist`}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded backdrop-blur-sm transition-colors ${
              saved
                ? 'bg-[#D8B447] text-[#050505]'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Clean unboxed typographic metadata below poster */}
      <div className="mt-3 space-y-1">
        <Link
          to={detailPath}
          className="block truncate font-cinema text-base font-medium tracking-wide text-white transition-colors hover:text-[#D8B447]"
        >
          {item.title}
        </Link>
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#AFAFAF] tabular-nums">
          <span>{year}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate max-w-[110px]">{item.genres[0] || 'Cinema'}</span>
          <span aria-hidden="true">·</span>
          {type === 'series' ? (
            <span className="text-[#D8B447]/90">
              {seasonCount} {seasonCount === 1 ? 'Season' : 'Seasons'}
            </span>
          ) : (
            <span className="truncate max-w-[90px]">{item.language.split('/')[0].trim()}</span>
          )}
        </div>
      </div>
    </article>
  );
}

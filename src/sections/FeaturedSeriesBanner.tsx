import { Bookmark, Check, Play, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PosterArtwork } from '../components/PosterArtwork';
import { useAuth } from '../context/AuthContext';
import type { Series } from '../types/media';

interface FeaturedSeriesBannerProps {
  series: Series | null;
}

export function FeaturedSeriesBanner({ series }: FeaturedSeriesBannerProps) {
  const { isInWatchlist, toggleWatchlist } = useAuth();

  if (!series) return null;

  const saved = isInWatchlist(series._id, series.slug);
  const firstSeason = series.seasons[0];
  const totalEpisodes = series.seasons.reduce((acc, s) => acc + s.episodes.length, 0);
  const episodePreviews = firstSeason?.episodes.slice(0, 4) || [];

  return (
    <section className="reveal-section py-12 sm:py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Section Heading */}
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
              Prestige Television
            </p>
            <h2 className="mt-1 font-cinema text-3xl font-bold tracking-wide text-white uppercase sm:text-4xl lg:text-5xl">
              POPULAR TV SERIES
            </h2>
          </div>
          <Link
            to="/tv-shows"
            className="text-xs font-semibold tracking-wider text-[#D8B447] uppercase transition-opacity hover:opacity-80 whitespace-nowrap"
          >
            All TV Series
          </Link>
        </div>

        {/* Featured Series Banner */}
        <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#101010]">
          <div className="relative min-h-[420px] w-full">
            <div className="absolute inset-0">
              <PosterArtwork
                src={series.backdropUrl || series.posterUrl}
                alt={series.title}
                title={series.title}
                theme={series.artworkTheme}
                aspect="backdrop"
                className="h-full w-full"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/80 to-[#050505]/30" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101010] via-transparent to-black/30" />
            </div>

            <div className="relative z-10 flex max-w-2xl flex-col justify-end p-6 pt-20 sm:p-10 lg:p-14">
              <h3 className="font-cinema text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl">
                {series.title}
              </h3>

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#D4D4D4] tabular-nums">
                <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#D8B447]">
                  <Star className="h-4 w-4 fill-[#D8B447]" />
                  {series.rating.toFixed(1)}
                </span>
                <span className="text-xs text-[#AFAFAF]">{series.ratingLabel}</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span>
                  {series.seasons.length} {series.seasons.length === 1 ? 'Season' : 'Seasons'}
                </span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span>{totalEpisodes} Episodes</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span>{series.genres.join(' / ')}</span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#D4D4D4] sm:text-base">
                {series.description}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to={`/watch/series/${series.slug}?season=1&episode=1`}
                  className="inline-flex h-11 items-center gap-2 rounded bg-[#087CF0] px-7 text-sm font-semibold tracking-wide text-white transition-all hover:bg-[#198BFF] whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>PLAY S1 E1</span>
                </Link>

                <button
                  type="button"
                  onClick={() =>
                    toggleWatchlist({
                      itemId: series._id,
                      itemType: 'series',
                      slug: series.slug,
                      title: series.title,
                    })
                  }
                  className={`inline-flex h-11 items-center gap-2 rounded border px-5 text-sm font-semibold transition-colors whitespace-nowrap ${
                    saved
                      ? 'border-[#D8B447] bg-[#D8B447] text-[#050505]'
                      : 'border-white/25 bg-black/45 text-white hover:border-[#D8B447] hover:text-[#D8B447]'
                  }`}
                >
                  {saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  <span>{saved ? 'In Watchlist' : 'Add to Watchlist'}</span>
                </button>

                <Link
                  to={`/series/${series.slug}`}
                  className="inline-flex h-11 items-center px-3 text-sm font-medium text-[#D8B447] hover:underline whitespace-nowrap"
                >
                  All Seasons &amp; Episodes
                </Link>
              </div>
            </div>
          </div>

          {/* Related Episode Previews */}
          {episodePreviews.length > 0 && (
            <div className="border-t border-white/10 bg-[#101010] p-6 sm:px-10 lg:px-14">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs font-semibold tracking-[0.16em] text-[#AFAFAF] uppercase">
                  {firstSeason?.title || 'Season 1'} — Episode Previews
                </p>
                <span className="font-mono text-xs text-[#AFAFAF] tabular-nums">
                  {episodePreviews.length} Episodes
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {episodePreviews.map((ep) => (
                  <Link
                    key={ep.episodeNumber}
                    to={`/watch/series/${series.slug}?season=${firstSeason.seasonNumber}&episode=${ep.episodeNumber}`}
                    className="group block overflow-hidden rounded-lg bg-[#171717] transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden">
                      <PosterArtwork
                        src={ep.thumbnailUrl || series.backdropUrl}
                        alt={ep.title}
                        title={ep.title}
                        theme={series.artworkTheme}
                        aspect="episode"
                        className="h-full w-full"
                        imgClassName="transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                      <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5 text-xs font-medium text-white">
                        <Play className="h-3.5 w-3.5 fill-[#D8B447] text-[#D8B447]" />
                        <span className="font-mono tabular-nums">
                          E{String(ep.episodeNumber).padStart(2, '0')}
                        </span>
                      </div>
                      <span className="absolute bottom-2 right-2.5 font-mono text-[11px] text-[#AFAFAF] tabular-nums">
                        {ep.duration}
                      </span>
                    </div>
                    <div className="p-3.5">
                      <p className="truncate font-cinema text-sm font-medium tracking-wide text-white group-hover:text-[#D8B447]">
                        {ep.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#AFAFAF]">
                        {ep.description}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

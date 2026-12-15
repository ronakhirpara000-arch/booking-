import { Bookmark, Calendar, Check, Globe, Play, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MediaCard } from '../components/MediaCard';
import { PosterArtwork } from '../components/PosterArtwork';
import { QuickViewModal } from '../components/QuickViewModal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Movie, Series } from '../types/media';

export function SeriesDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { isInWatchlist, toggleWatchlist } = useAuth();

  const [series, setSeries] = useState<Series | null>(null);
  const [similar, setSimilar] = useState<Series[]>([]);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickView, setQuickView] = useState<{ item: Movie | Series; type: 'movie' | 'series' } | null>(
    null
  );

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError('');
    api
      .getSeriesBySlug(slug)
      .then((res) => {
        if (!active) return;
        setSeries(res.series);
        setSimilar(res.similar);
        setSelectedSeason(res.series.seasons[0]?.seasonNumber || 1);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'TV Series not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505]">
        <div className="h-[68vh] animate-pulse bg-[#101010]" />
      </div>
    );
  }

  if (error || !series) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 pt-24 text-center">
        <h1 className="font-cinema text-4xl text-white uppercase">Series Not Found</h1>
        <p className="mt-2 text-sm text-[#AFAFAF]">{error}</p>
        <Link
          to="/tv-shows"
          className="mt-6 rounded bg-[#087CF0] px-6 py-3 text-sm font-semibold text-white"
        >
          Back to TV Shows
        </Link>
      </div>
    );
  }

  const saved = isInWatchlist(series._id, series.slug);
  const currentSeason =
    series.seasons.find((s) => s.seasonNumber === selectedSeason) || series.seasons[0];
  const totalEpisodes = series.seasons.reduce((sum, s) => sum + s.episodes.length, 0);

  return (
    <div className="min-h-screen bg-[#050505] pb-20">
      {/* Backdrop Hero */}
      <section className="relative min-h-[64vh] w-full overflow-hidden pt-28 pb-14">
        <div className="absolute inset-0">
          <PosterArtwork
            src={series.backdropUrl || series.posterUrl}
            alt={series.title}
            title={series.title}
            theme={series.artworkTheme}
            aspect="backdrop"
            priority
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/85 to-[#050505]/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-black/50" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="hidden lg:col-span-3 lg:block">
              <div className="aspect-[2/3] overflow-hidden rounded-lg border border-white/15 bg-[#171717] shadow-2xl">
                <PosterArtwork
                  src={series.posterUrl}
                  alt={`${series.title} poster`}
                  title={series.title}
                  theme={series.artworkTheme}
                  aspect="poster"
                  className="h-full w-full"
                />
              </div>
            </div>

            <div className="lg:col-span-9">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
                TV Series · {series.genres.join(' / ')}
              </p>

              <h1 className="mt-2 font-cinema text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl lg:text-6xl">
                {series.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#D4D4D4] tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#D8B447]">
                  <Star className="h-4 w-4 fill-[#D8B447]" />
                  {series.rating.toFixed(1)}
                  <span className="font-sans text-xs font-normal text-[#AFAFAF]">
                    ({series.ratingLabel})
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#AFAFAF]">
                  <Calendar className="h-4 w-4" />
                  {series.releaseDate.slice(0, 4)}
                </span>
                <span className="text-[#AFAFAF]">
                  {series.seasons.length} {series.seasons.length === 1 ? 'Season' : 'Seasons'} ·{' '}
                  {totalEpisodes} Episodes
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#AFAFAF]">
                  <Globe className="h-4 w-4" />
                  {series.language}
                </span>
              </div>

              <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#E5E5E5] sm:text-base">
                {series.description}
              </p>

              <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 text-sm sm:grid-cols-2">
                <div>
                  <span className="block text-xs text-[#AFAFAF] uppercase tracking-wider">
                    Creator
                  </span>
                  <span className="mt-1 block font-medium text-white">{series.creator}</span>
                </div>
                <div>
                  <span className="block text-xs text-[#AFAFAF] uppercase tracking-wider">
                    Starring Cast
                  </span>
                  <span className="mt-1 block font-medium text-white">
                    {series.cast.join(', ') || 'TBA'}
                  </span>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to={`/watch/series/${series.slug}?season=${currentSeason?.seasonNumber || 1}&episode=1`}
                  className="inline-flex h-12 items-center gap-2.5 rounded bg-[#087CF0] px-8 text-sm font-semibold tracking-wide text-white shadow-[0_0_24px_rgba(8,124,240,0.35)] transition-all hover:bg-[#198BFF]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>PLAY S{currentSeason?.seasonNumber || 1} E1</span>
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
                  className={`inline-flex h-12 items-center gap-2 rounded border px-6 text-sm font-semibold transition-colors ${
                    saved
                      ? 'border-[#D8B447] bg-[#D8B447] text-[#050505]'
                      : 'border-white/25 bg-black/50 text-white hover:border-[#D8B447] hover:text-[#D8B447]'
                  }`}
                >
                  {saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  <span>{saved ? 'In Watchlist' : 'Add to Watchlist'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Seasons & Episodes */}
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <h2 className="font-cinema text-2xl font-semibold tracking-wide text-white uppercase sm:text-3xl">
            Episodes
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {series.seasons.map((season) => (
              <button
                key={season.seasonNumber}
                type="button"
                onClick={() => setSelectedSeason(season.seasonNumber)}
                className={`h-9 rounded px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                  season.seasonNumber === currentSeason?.seasonNumber
                    ? 'bg-[#D8B447] text-[#050505]'
                    : 'border border-white/15 bg-[#101010] text-white hover:border-[#D8B447]'
                }`}
              >
                Season {season.seasonNumber}
              </button>
            ))}
          </div>
        </div>

        {currentSeason && (
          <div className="mt-6 space-y-4">
            {currentSeason.episodes.map((ep) => (
              <Link
                key={ep.episodeNumber}
                to={`/watch/series/${series.slug}?season=${currentSeason.seasonNumber}&episode=${ep.episodeNumber}`}
                className="group grid items-center gap-5 rounded-xl border border-white/10 bg-[#101010] p-4 transition-colors hover:border-[#D8B447]/50 sm:grid-cols-12"
              >
                <div className="relative aspect-[16/9] overflow-hidden rounded-lg sm:col-span-4 lg:col-span-3">
                  <PosterArtwork
                    src={ep.thumbnailUrl || series.backdropUrl}
                    alt={ep.title}
                    title={ep.title}
                    theme={series.artworkTheme}
                    aspect="episode"
                    className="h-full w-full"
                    imgClassName="transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-80 transition-opacity group-hover:opacity-100">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#087CF0] text-white">
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-8 lg:col-span-9">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-cinema text-xl font-medium tracking-wide text-white group-hover:text-[#D8B447]">
                      {String(ep.episodeNumber).padStart(2, '0')}. {ep.title}
                    </h3>
                    <span className="font-mono text-xs text-[#AFAFAF] tabular-nums">
                      {ep.duration} {ep.airDate ? `· ${ep.airDate}` : ''}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#AFAFAF]">{ep.description}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Similar Series */}
      {similar.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
          <h2 className="mb-6 font-cinema text-2xl font-semibold tracking-wide text-white uppercase sm:text-3xl">
            More TV Series
          </h2>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {similar.map((item) => (
              <MediaCard
                key={item._id}
                item={item}
                type="series"
                onQuickView={(s, t) => setQuickView({ item: s, type: t })}
              />
            ))}
          </div>
        </section>
      )}

      <QuickViewModal
        item={quickView?.item || null}
        type={quickView?.type || 'series'}
        onClose={() => setQuickView(null)}
      />
    </div>
  );
}

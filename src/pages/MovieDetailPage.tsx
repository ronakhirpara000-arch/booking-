import { Bookmark, Calendar, Check, Clock, Film, Globe, Play, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MediaCard } from '../components/MediaCard';
import { PosterArtwork } from '../components/PosterArtwork';
import { QuickViewModal } from '../components/QuickViewModal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Movie, Series } from '../types/media';

export function MovieDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { isInWatchlist, toggleWatchlist } = useAuth();

  const [movie, setMovie] = useState<Movie | null>(null);
  const [similar, setSimilar] = useState<Movie[]>([]);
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
      .getMovieBySlug(slug)
      .then((res) => {
        if (!active) return;
        setMovie(res.movie);
        setSimilar(res.similar);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Movie not found.');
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

  if (error || !movie) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 pt-24 text-center">
        <h1 className="font-cinema text-4xl text-white uppercase">Movie Not Found</h1>
        <p className="mt-2 text-sm text-[#AFAFAF]">{error}</p>
        <Link
          to="/movies"
          className="mt-6 rounded bg-[#087CF0] px-6 py-3 text-sm font-semibold text-white"
        >
          Back to Movies
        </Link>
      </div>
    );
  }

  const saved = isInWatchlist(movie._id, movie.slug);

  return (
    <div className="min-h-screen bg-[#050505] pb-20">
      {/* Large Cinematic Backdrop */}
      <section className="relative min-h-[68vh] w-full overflow-hidden pt-28 pb-14">
        <div className="absolute inset-0">
          <PosterArtwork
            src={movie.backdropUrl || movie.posterUrl}
            alt={movie.title}
            title={movie.title}
            theme={movie.artworkTheme}
            aspect="backdrop"
            priority
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/85 to-[#050505]/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-black/50" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            {/* Poster */}
            <div className="hidden lg:col-span-3 lg:block">
              <div className="aspect-[2/3] overflow-hidden rounded-lg border border-white/15 bg-[#171717] shadow-2xl">
                <PosterArtwork
                  src={movie.posterUrl}
                  alt={`${movie.title} poster`}
                  title={movie.title}
                  theme={movie.artworkTheme}
                  aspect="poster"
                  className="h-full w-full"
                />
              </div>
            </div>

            {/* Primary Details */}
            <div className="lg:col-span-9">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
                {movie.upcoming ? 'Upcoming Feature' : 'Feature Film'} · {movie.genres.join(' / ')}
              </p>

              <h1 className="mt-2 font-cinema text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl lg:text-6xl">
                {movie.title}
              </h1>

              {/* Clean unboxed metadata row */}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#D4D4D4] tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#D8B447]">
                  <Star className="h-4 w-4 fill-[#D8B447]" />
                  {movie.rating.toFixed(1)}
                  <span className="font-sans text-xs font-normal text-[#AFAFAF]">
                    ({movie.ratingLabel})
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#AFAFAF]">
                  <Calendar className="h-4 w-4" />
                  {movie.releaseDate}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#AFAFAF]">
                  <Clock className="h-4 w-4" />
                  {movie.duration}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#AFAFAF]">
                  <Globe className="h-4 w-4" />
                  {movie.language}
                </span>
              </div>

              <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#E5E5E5] sm:text-base">
                {movie.description}
              </p>

              {/* Director & Cast */}
              <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 text-sm sm:grid-cols-2">
                <div>
                  <span className="block text-xs text-[#AFAFAF] uppercase tracking-wider">
                    Director
                  </span>
                  <span className="mt-1 block font-medium text-white">{movie.director}</span>
                </div>
                <div>
                  <span className="block text-xs text-[#AFAFAF] uppercase tracking-wider">
                    Starring Cast
                  </span>
                  <span className="mt-1 block font-medium text-white">
                    {movie.cast.join(', ') || 'TBA'}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to={`/watch/movie/${movie.slug}`}
                  className="inline-flex h-12 items-center gap-2.5 rounded bg-[#087CF0] px-8 text-sm font-semibold tracking-wide text-white shadow-[0_0_24px_rgba(8,124,240,0.35)] transition-all hover:bg-[#198BFF]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{movie.upcoming ? 'WATCH PREVIEW' : 'PLAY NOW'}</span>
                </Link>

                <button
                  type="button"
                  onClick={() =>
                    toggleWatchlist({
                      itemId: movie._id,
                      itemType: 'movie',
                      slug: movie.slug,
                      title: movie.title,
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

      {/* Official Trailer / Preview Section */}
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="mb-5 flex items-center gap-2.5">
          <Film className="h-5 w-5 text-[#D8B447]" />
          <h2 className="font-cinema text-2xl font-semibold tracking-wide text-white uppercase">
            Trailer &amp; Preview
          </h2>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#101010]">
          {movie.trailerUrl ? (
            <div className="aspect-video w-full bg-black">
              <video src={movie.trailerUrl} controls className="h-full w-full object-contain" />
            </div>
          ) : (
            <div className="grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-12">
              <div className="relative aspect-video overflow-hidden rounded-lg lg:col-span-7">
                <PosterArtwork
                  src={movie.backdropUrl || movie.posterUrl}
                  alt={`${movie.title} preview`}
                  title={movie.title}
                  theme={movie.artworkTheme}
                  aspect="backdrop"
                  className="h-full w-full"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                  <Link
                    to={`/watch/movie/${movie.slug}`}
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-[#087CF0] text-white shadow-xl transition-transform hover:scale-105"
                    aria-label={`Open video player for ${movie.title}`}
                  >
                    <Play className="ml-1 h-7 w-7 fill-current" />
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold tracking-wider text-[#D8B447] uppercase">
                  Authorized Playback
                </p>
                <h3 className="mt-2 font-cinema text-2xl text-white uppercase">
                  Interactive Cinema Player Ready
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#AFAFAF]">
                  This sample title uses our legal demo preview player until a licensed trailer or
                  authorized video URL is added by an administrator in the Admin Panel.
                </p>
                <Link
                  to={`/watch/movie/${movie.slug}`}
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded bg-[#087CF0] px-5 text-xs font-semibold text-white hover:bg-[#198BFF]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Launch Video Player</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Similar Movies */}
      {similar.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
          <h2 className="mb-6 font-cinema text-2xl font-semibold tracking-wide text-white uppercase sm:text-3xl">
            Similar Movies
          </h2>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {similar.map((item) => (
              <MediaCard
                key={item._id}
                item={item}
                type="movie"
                onQuickView={(m, t) => setQuickView({ item: m, type: t })}
              />
            ))}
          </div>
        </section>
      )}

      <QuickViewModal
        item={quickView?.item || null}
        type={quickView?.type || 'movie'}
        onClose={() => setQuickView(null)}
      />
    </div>
  );
}

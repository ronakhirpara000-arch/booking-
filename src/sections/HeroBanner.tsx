import { Bookmark, Check, ChevronLeft, ChevronRight, Film, Play, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Movie } from '../types/media';
import { PosterArtwork } from '../components/PosterArtwork';

interface HeroBannerProps {
  movies: Movie[];
  onOpenTrailer: (movie: Movie) => void;
}

export function HeroBanner({ movies, onOpenTrailer }: HeroBannerProps) {
  const { isInWatchlist, toggleWatchlist } = useAuth();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = movies.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 6800);
    return () => window.clearInterval(interval);
  }, [count, paused]);

  if (count === 0) {
    return (
      <section className="relative h-[78vh] min-h-[560px] w-full animate-pulse bg-[#101010]" />
    );
  }

  const current = movies[activeIndex] || movies[0];
  const saved = isInWatchlist(current._id, current.slug);
  const year = current.releaseDate?.slice(0, 4) || '2026';
  const fullStars = Math.round(current.rating / 2);

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % count);

  return (
    <section
      className="relative flex min-h-[78vh] w-full items-end overflow-hidden bg-[#050505] pt-24 pb-16 sm:min-h-[84vh] lg:min-h-[88vh]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Featured Hero Movies"
    >
      {/* Background slides with smooth crossfade and slow cinematic zoom */}
      {movies.map((movie, idx) => (
        <div
          key={movie._id}
          className={`absolute inset-0 transition-opacity duration-700 ease-out ${
            idx === activeIndex ? 'z-0 opacity-100' : 'pointer-events-none z-0 opacity-0'
          }`}
        >
          <PosterArtwork
            src={movie.backdropUrl || movie.posterUrl}
            alt={movie.title}
            title={movie.title}
            theme={movie.artworkTheme}
            aspect="backdrop"
            priority={idx === 0}
            className="h-full w-full"
            imgClassName={idx === activeIndex ? 'animate-cinema-zoom' : ''}
          />
        </div>
      ))}

      {/* Measured contrast scrims */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#050505] via-[#050505]/70 to-transparent" />
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#050505] via-[#050505]/30 to-black/40" />

      {/* Content Container */}
      <div className="relative z-20 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          {/* Quiet editorial metadata lead */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-wider text-[#D8B447] uppercase">
            <span>Featured Premiere</span>
            <span aria-hidden="true" className="text-white/40">
              ·
            </span>
            <span className="text-white/80">{current.genres.join(' / ')}</span>
          </div>

          <h1 className="mt-3 font-cinema text-5xl font-bold leading-[0.98] tracking-tight text-white uppercase sm:text-6xl lg:text-7xl">
            {current.title}
          </h1>

          {/* Unboxed metadata + Star rating display */}
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[#D4D4D4] tabular-nums">
            <div
              className="flex items-center gap-1"
              aria-label={`Rated ${current.rating.toFixed(1)} out of 10 (${current.ratingLabel})`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-4 w-4 ${
                    star <= fullStars
                      ? 'fill-[#D8B447] text-[#D8B447]'
                      : 'text-white/25'
                  }`}
                />
              ))}
              <span className="ml-1.5 font-mono font-semibold text-[#D8B447]">
                {current.rating.toFixed(1)}
              </span>
              <span className="text-xs text-[#AFAFAF]">({current.ratingLabel})</span>
            </div>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span>{year}</span>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span>{current.duration}</span>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span>{current.language}</span>
          </div>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#D4D4D4] sm:text-base">
            {current.description}
          </p>

          {/* Action Buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={`/watch/movie/${current.slug}`}
              className="inline-flex h-12 items-center gap-2.5 rounded bg-[#087CF0] px-7 text-sm font-semibold tracking-wide text-white shadow-[0_0_24px_rgba(8,124,240,0.35)] transition-all duration-200 hover:bg-[#198BFF] hover:shadow-[0_0_32px_rgba(8,124,240,0.55)] whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>PLAY NOW</span>
            </Link>

            <button
              type="button"
              onClick={() =>
                toggleWatchlist({
                  itemId: current._id,
                  itemType: 'movie',
                  slug: current.slug,
                  title: current.title,
                })
              }
              className={`inline-flex h-12 items-center gap-2 rounded border px-6 text-sm font-semibold tracking-wide transition-colors duration-200 whitespace-nowrap ${
                saved
                  ? 'border-[#D8B447] bg-[#D8B447] text-[#050505]'
                  : 'border-white/25 bg-black/45 text-white backdrop-blur-sm hover:border-[#D8B447] hover:text-[#D8B447]'
              }`}
            >
              {saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              <span>{saved ? 'IN WATCHLIST' : 'ADD TO WATCHLIST'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenTrailer(current)}
              className="inline-flex h-12 items-center gap-2 rounded border border-white/15 bg-white/5 px-5 text-sm font-medium text-white/90 backdrop-blur-sm transition-colors duration-200 hover:border-white/40 hover:bg-white/10 whitespace-nowrap"
            >
              <Film className="h-4 w-4 text-[#D8B447]" />
              <span>Trailer Preview</span>
            </button>
          </div>
        </div>

        {/* Slide Controls & Indicators */}
        {count > 1 && (
          <div className="mt-10 flex items-center justify-between border-t border-white/10 pt-5">
            <div className="flex items-center gap-2.5" role="tablist" aria-label="Hero slides">
              {movies.map((m, idx) => (
                <button
                  key={m._id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={`Show slide ${idx + 1}: ${m.title}`}
                  onClick={() => setActiveIndex(idx)}
                  className="group flex items-center gap-2 py-2"
                >
                  <span
                    className={`block h-1 rounded-full transition-all duration-300 ${
                      idx === activeIndex
                        ? 'w-12 bg-[#D8B447]'
                        : 'w-6 bg-white/30 group-hover:bg-white/60'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-3 hidden font-mono text-xs text-[#AFAFAF] sm:inline tabular-nums">
                0{activeIndex + 1} / 0{count}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous hero movie"
                className="flex h-10 w-10 items-center justify-center rounded border border-white/15 bg-black/60 text-white transition-colors hover:border-[#D8B447] hover:text-[#D8B447]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next hero movie"
                className="flex h-10 w-10 items-center justify-center rounded border border-white/15 bg-black/60 text-white transition-colors hover:border-[#D8B447] hover:text-[#D8B447]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

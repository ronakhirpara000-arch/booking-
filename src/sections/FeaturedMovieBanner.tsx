import { Bookmark, Check, Play, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PosterArtwork } from '../components/PosterArtwork';
import { useAuth } from '../context/AuthContext';
import type { Movie } from '../types/media';

interface FeaturedMovieBannerProps {
  movie: Movie | null;
}

export function FeaturedMovieBanner({ movie }: FeaturedMovieBannerProps) {
  const { isInWatchlist, toggleWatchlist } = useAuth();
  const [selectedStill, setSelectedStill] = useState(0);

  if (!movie) return null;

  const previews =
    movie.previewImages && movie.previewImages.length >= 3
      ? movie.previewImages.slice(0, 3)
      : [
          movie.backdropUrl || movie.posterUrl,
          movie.posterUrl || movie.backdropUrl,
          movie.backdropUrl || movie.posterUrl,
        ];

  const activeArtwork = previews[selectedStill] || movie.backdropUrl || movie.posterUrl;
  const saved = isInWatchlist(movie._id, movie.slug);

  return (
    <section className="reveal-section py-10 sm:py-14">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#101010]">
          {/* Large cinematic background artwork */}
          <div className="absolute inset-0">
            <PosterArtwork
              src={activeArtwork}
              alt={movie.title}
              title={movie.title}
              theme={movie.artworkTheme}
              aspect="backdrop"
              className="h-full w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/80 to-[#050505]/45" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/90 via-transparent to-black/30" />
          </div>

          <div className="relative z-10 grid items-end gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:p-14">
            {/* Left Spotlight Details */}
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
                Featured Film Spotlight
              </p>
              <h2 className="mt-2 font-cinema text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl lg:text-6xl">
                {movie.title}
              </h2>

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#D4D4D4] tabular-nums">
                <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#D8B447]">
                  <Star className="h-4 w-4 fill-[#D8B447]" />
                  {movie.rating.toFixed(1)}
                </span>
                <span className="text-xs text-[#AFAFAF]">{movie.ratingLabel}</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span>{movie.releaseDate.slice(0, 4)}</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span>{movie.duration}</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span>{movie.genres.join(' / ')}</span>
              </div>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#D4D4D4] sm:text-base">
                {movie.description}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to={`/watch/movie/${movie.slug}`}
                  className="inline-flex h-11 items-center gap-2 rounded bg-[#087CF0] px-7 text-sm font-semibold tracking-wide text-white transition-all hover:bg-[#198BFF] hover:shadow-[0_0_24px_rgba(8,124,240,0.45)] whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>PLAY NOW</span>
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
                  to={`/movies/${movie.slug}`}
                  className="inline-flex h-11 items-center px-3 text-sm font-medium text-[#D8B447] transition-opacity hover:opacity-80 whitespace-nowrap"
                >
                  Explore Details
                </Link>
              </div>
            </div>

            {/* Right: Three Preview Stills */}
            <div className="lg:col-span-5">
              <p className="mb-3 text-xs font-medium tracking-wider text-[#AFAFAF] uppercase">
                Scene Previews
              </p>
              <div className="grid grid-cols-3 gap-3">
                {previews.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedStill(idx)}
                    aria-label={`Preview still ${idx + 1} for ${movie.title}`}
                    className={`group relative aspect-[16/10] overflow-hidden rounded-md border transition-all duration-200 ${
                      selectedStill === idx
                        ? 'border-[#D8B447] ring-1 ring-[#D8B447]'
                        : 'border-white/15 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <PosterArtwork
                      src={img}
                      alt={`${movie.title} preview ${idx + 1}`}
                      title={movie.title}
                      theme={movie.artworkTheme}
                      aspect="episode"
                      className="h-full w-full"
                      imgClassName="transition-transform duration-300 group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

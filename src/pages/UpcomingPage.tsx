import { Bookmark, Calendar, Check, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PosterArtwork } from '../components/PosterArtwork';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Movie } from '../types/media';

export function UpcomingPage() {
  const { isInWatchlist, toggleWatchlist } = useAuth();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getUpcomingMovies()
      .then((res) => setMovies(res.items))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="border-b border-white/10 pb-8">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
            Premiere Calendar
          </p>
          <h1 className="mt-1 font-cinema text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl">
            Upcoming Releases
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#AFAFAF]">
            Preview upcoming theatrical and streaming premieres arriving on Movie Love. Save titles
            to your Watchlist to keep track of release dates.
          </p>
        </div>

        {loading ? (
          <div className="mt-10 space-y-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-xl bg-[#101010]" />
            ))}
          </div>
        ) : movies.length === 0 ? (
          <div className="mt-10 rounded-xl border border-white/10 bg-[#101010] p-14 text-center">
            <h2 className="font-cinema text-2xl text-white">No Upcoming Releases Scheduled</h2>
            <p className="mt-2 text-sm text-[#AFAFAF]">
              Check back soon or explore our full Movies library.
            </p>
          </div>
        ) : (
          <div className="mt-10 space-y-8">
            {movies.map((movie) => {
              const saved = isInWatchlist(movie._id, movie.slug);
              return (
                <article
                  key={movie._id}
                  className="grid overflow-hidden rounded-xl border border-white/10 bg-[#101010] md:grid-cols-12"
                >
                  <div className="relative aspect-[16/10] md:col-span-5 md:aspect-auto">
                    <PosterArtwork
                      src={movie.backdropUrl || movie.posterUrl}
                      alt={movie.title}
                      title={movie.title}
                      theme={movie.artworkTheme}
                      aspect="backdrop"
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#D8B447] tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          Premieres {movie.releaseDate}
                        </span>
                        <span aria-hidden="true" className="text-white/30">
                          ·
                        </span>
                        <span className="text-[#AFAFAF]">{movie.genres.join(' / ')}</span>
                        <span aria-hidden="true" className="text-white/30">
                          ·
                        </span>
                        <span className="text-[#AFAFAF]">{movie.duration}</span>
                      </div>

                      <Link
                        to={`/movies/${movie.slug}`}
                        className="mt-3 block font-cinema text-3xl font-bold tracking-tight text-white uppercase transition-colors hover:text-[#D8B447]"
                      >
                        {movie.title}
                      </Link>
                      <p className="mt-3 text-sm leading-relaxed text-[#D4D4D4]">
                        {movie.description}
                      </p>

                      <div className="mt-4 text-xs text-[#AFAFAF]">
                        <span>Directed by </span>
                        <span className="text-white">{movie.director}</span>
                        <span aria-hidden="true"> · </span>
                        <span>Starring </span>
                        <span className="text-white">{movie.cast.join(', ')}</span>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-white/10">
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
                        className={`inline-flex h-10 items-center gap-2 rounded px-5 text-xs font-semibold transition-colors ${
                          saved
                            ? 'bg-[#D8B447] text-[#050505]'
                            : 'bg-[#087CF0] text-white hover:bg-[#198BFF]'
                        }`}
                      >
                        {saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                        <span>{saved ? 'Saved to Watchlist' : 'Remind Me / Watchlist'}</span>
                      </button>

                      <Link
                        to={`/movies/${movie.slug}`}
                        className="inline-flex h-10 items-center gap-2 rounded border border-white/15 px-5 text-xs font-medium text-white hover:border-[#D8B447] hover:text-[#D8B447]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>View Details</span>
                      </Link>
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

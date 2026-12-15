import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Film, Play, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MediaCard } from '../components/MediaCard';
import { PosterArtwork } from '../components/PosterArtwork';
import { QuickViewModal } from '../components/QuickViewModal';
import { FeaturedMovieBanner } from '../sections/FeaturedMovieBanner';
import { FeaturedSeriesBanner } from '../sections/FeaturedSeriesBanner';
import { HeroBanner } from '../sections/HeroBanner';
import { MediaCarouselSection } from '../sections/MediaCarouselSection';
import { api } from '../services/api';
import type { HomepagePayload, Movie, Series } from '../types/media';

gsap.registerPlugin(ScrollTrigger);

const DEFAULT_FILTER_GENRES = [
  'All',
  'Action',
  'Comedy',
  'Drama',
  'Horror',
  'Adventure',
  'Thriller',
  'Romance',
  'Animation',
  'Sci-Fi',
];

export function HomePage() {
  const [data, setData] = useState<HomepagePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [quickView, setQuickView] = useState<{ item: Movie | Series; type: 'movie' | 'series' } | null>(
    null
  );
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);

  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.getHomepage();
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load Movie Love catalog.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Subtle compositor-only GSAP scroll reveal (respects reduced motion)
  useEffect(() => {
    if (!data || !pageRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((section) => {
        gsap.fromTo(
          section,
          { opacity: 0.25, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 90%',
              once: true,
            },
          }
        );
      });
    }, pageRef);

    return () => ctx.revert();
  }, [data]);

  const filterGenres = useMemo(() => {
    if (!data?.categories?.length) return DEFAULT_FILTER_GENRES;
    const names = data.categories.map((c) => c.name);
    const merged = [...DEFAULT_FILTER_GENRES];
    names.forEach((n) => {
      if (!merged.includes(n)) merged.push(n);
    });
    return merged.slice(0, 11);
  }, [data]);

  const filteredMovies = useMemo(() => {
    if (!data) return [];
    if (selectedGenre === 'All') return [];
    return data.allMovies.filter((m) =>
      m.genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
    );
  }, [data, selectedGenre]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505]">
        <div className="h-[82vh] animate-pulse bg-[#101010]" />
        <div className="mx-auto max-w-[1440px] px-6 py-12">
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] animate-pulse rounded-lg bg-[#171717]" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 pt-24 text-center">
        <h1 className="font-cinema text-3xl text-white">Unable to Load Catalog</h1>
        <p className="mt-2 max-w-md text-sm text-[#AFAFAF]">{error || 'Please try refreshing.'}</p>
      </div>
    );
  }

  return (
    <div ref={pageRef} className="bg-[#050505] pb-16">
      {/* SECTION A: Hero Movie Banner */}
      <HeroBanner movies={data.heroMovies} onOpenTrailer={(movie) => setTrailerMovie(movie)} />

      {/* SECTION B: Movie Category Filter Bar */}
      <section aria-label="Movie categories" className="border-y border-white/10 bg-[#0A0A0A] py-5">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-1">
            {filterGenres.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  className={`h-10 rounded-full px-5 text-xs font-semibold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#D8B447] text-[#050505] shadow-[0_0_18px_rgba(216,180,71,0.3)]'
                      : 'border border-white/12 bg-[#171717] text-[#D4D4D4] hover:border-[#D8B447]/60 hover:text-white'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Filtered Category Results Drawer when a specific genre is active */}
      {selectedGenre !== 'All' && (
        <section className="border-b border-white/10 bg-[#080808] py-10">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-cinema text-2xl font-semibold tracking-wide text-white uppercase sm:text-3xl">
                  {selectedGenre} Movies
                </h2>
                <p className="mt-1 text-xs text-[#AFAFAF]">
                  {filteredMovies.length} curated {filteredMovies.length === 1 ? 'title' : 'titles'}{' '}
                  matching {selectedGenre}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGenre('All')}
                className="text-xs font-semibold tracking-wider text-[#D8B447] uppercase hover:underline"
              >
                Reset Filter
              </button>
            </div>

            {filteredMovies.length === 0 ? (
              <div className="rounded-lg border border-white/10 bg-[#101010] p-10 text-center">
                <p className="text-sm text-[#AFAFAF]">
                  No movies are currently published under {selectedGenre}.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {filteredMovies.map((movie) => (
                  <MediaCard
                    key={movie._id}
                    item={movie}
                    type="movie"
                    onQuickView={(item, type) => setQuickView({ item, type })}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION C: Most Viewed */}
      <MediaCarouselSection
        title="Most Viewed"
        subtitle="Top-watched releases across Movie Love this week"
        items={data.mostViewed}
        type="movie"
        viewAllTo="/movies?sort=views"
        onQuickView={(item, type) => setQuickView({ item, type })}
      />

      {/* SECTION D: Featured Movie Banner */}
      <FeaturedMovieBanner movie={data.featuredMovie} />

      {/* SECTION E: Most Popular Movies */}
      <MediaCarouselSection
        title="Most Popular Movies"
        subtitle="Acclaimed contemporary cinema with Quick View previews"
        items={data.popularRowOne}
        type="movie"
        viewAllTo="/movies"
        onQuickView={(item, type) => setQuickView({ item, type })}
      />

      {/* SECTION F: Second Popular Movies Row */}
      <MediaCarouselSection
        title="Curated Cinema Selections"
        subtitle="Critics' picks, festival premieres, and genre standouts"
        items={data.popularRowTwo}
        type="movie"
        viewAllTo="/movies?sort=rating"
        onQuickView={(item, type) => setQuickView({ item, type })}
      />

      {/* SECTION G: Popular TV Series Banner */}
      <FeaturedSeriesBanner series={data.featuredSeries} />

      {/* SECTION H: Trending TV Series Carousel */}
      <MediaCarouselSection
        title="Trending TV Series"
        subtitle="Binge-worthy seasons and ongoing original drama series"
        items={data.trendingSeries}
        type="series"
        viewAllTo="/tv-shows"
        onQuickView={(item, type) => setQuickView({ item, type })}
      />

      {/* Quick View Modal */}
      <QuickViewModal
        item={quickView?.item || null}
        type={quickView?.type || 'movie'}
        onClose={() => setQuickView(null)}
      />

      {/* Trailer Preview Modal */}
      {trailerMovie && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setTrailerMovie(null)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-xl border border-white/15 bg-[#101010] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Film className="h-4 w-4 text-[#D8B447]" />
                <h3 className="font-cinema text-lg tracking-wide text-white uppercase">
                  {trailerMovie.title} — Trailer Preview
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTrailerMovie(null)}
                aria-label="Close trailer preview"
                className="flex h-8 w-8 items-center justify-center rounded bg-white/10 text-white hover:bg-[#D8B447] hover:text-[#050505]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {trailerMovie.trailerUrl ? (
              <div className="aspect-video w-full bg-black">
                <video
                  src={trailerMovie.trailerUrl}
                  controls
                  autoPlay
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div className="relative aspect-video w-full overflow-hidden bg-black">
                <PosterArtwork
                  src={trailerMovie.backdropUrl || trailerMovie.posterUrl}
                  alt={trailerMovie.title}
                  title={trailerMovie.title}
                  theme={trailerMovie.artworkTheme}
                  aspect="backdrop"
                  className="h-full w-full opacity-55"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 p-6 text-center">
                  <p className="font-cinema text-2xl text-white uppercase">
                    Authorized Trailer Preview State
                  </p>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-[#D4D4D4] sm:text-sm">
                    No licensed trailer file URL is configured for this sample title yet. Administrators
                    can attach a licensed MP4/WebM stream or trailer URL in the Admin Panel, or launch
                    our interactive demo player below.
                  </p>
                  <Link
                    to={`/watch/movie/${trailerMovie.slug}`}
                    onClick={() => setTrailerMovie(null)}
                    className="mt-5 inline-flex h-11 items-center gap-2 rounded bg-[#087CF0] px-6 text-sm font-semibold text-white hover:bg-[#198BFF]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Open Interactive Demo Player</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

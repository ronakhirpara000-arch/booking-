import {
  ArrowLeft,
  Maximize,
  Minimize,
  Pause,
  Play,
  Settings,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PosterArtwork } from '../components/PosterArtwork';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Episode, Movie, Series } from '../types/media';

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const QUALITY_OPTIONS = ['4K UHD', '1080p HD', '720p', 'Auto'];
const SUBTITLE_OPTIONS = ['Off', 'English (CC)', 'Spanish'] as const;

const DEMO_CAPTIONS: Record<'English (CC)' | 'Spanish', Array<{ at: number; text: string }>> = {
  'English (CC)': [
    { at: 0, text: '[Low orchestral hum rises across the darkened theater]' },
    { at: 6, text: 'Welcome to the Movie Love Authorized Cinema Preview.' },
    { at: 14, text: 'Configure a licensed MP4 or WebM stream URL in the Admin Panel to stream full media.' },
    { at: 24, text: 'Playback speed, subtitle tracks, quality selector, and Watch History sync are active.' },
  ],
  Spanish: [
    { at: 0, text: '[Resuena una partitura cinematográfica en la sala oscura]' },
    { at: 6, text: 'Bienvenido a la vista previa autorizada de Movie Love.' },
    { at: 14, text: 'Configura una URL de video con licencia en el Panel de Administración.' },
    { at: 24, text: 'Velocidad, subtítulos, calidad e historial de reproducción están activos.' },
  ],
};

function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function WatchPage() {
  const { type, slug } = useParams<{ type: 'movie' | 'series'; slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { recordWatchProgress } = useAuth();

  const seasonNum = Number(searchParams.get('season')) || 1;
  const episodeNum = Number(searchParams.get('episode')) || 1;

  const [movie, setMovie] = useState<Movie | null>(null);
  const [series, setSeries] = useState<Series | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Player controls state
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(180);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState('1080p HD');
  const [subtitle, setSubtitle] = useState<(typeof SUBTITLE_OPTIONS)[number]>('English (CC)');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (!slug || !type) return;
    let active = true;
    setLoading(true);
    setError('');
    setPlaying(false);
    setCurrentTime(0);

    if (type === 'series') {
      api
        .getSeriesBySlug(slug)
        .then((res) => {
          if (!active) return;
          setSeries(res.series);
          setMovie(null);
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Unable to load TV series.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      api
        .getMovieBySlug(slug)
        .then((res) => {
          if (!active) return;
          setMovie(res.movie);
          setSeries(null);
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Unable to load movie.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [type, slug]);

  const activeSeason = useMemo(() => {
    if (!series) return null;
    return series.seasons.find((s) => s.seasonNumber === seasonNum) || series.seasons[0] || null;
  }, [series, seasonNum]);

  const activeEpisode: Episode | null = useMemo(() => {
    if (!activeSeason) return null;
    return (
      activeSeason.episodes.find((e) => e.episodeNumber === episodeNum) ||
      activeSeason.episodes[0] ||
      null
    );
  }, [activeSeason, episodeNum]);

  const nextEpisodeTarget = useMemo(() => {
    if (!series || !activeSeason || !activeEpisode) return null;
    const epIdx = activeSeason.episodes.findIndex(
      (e) => e.episodeNumber === activeEpisode.episodeNumber
    );
    if (epIdx >= 0 && epIdx + 1 < activeSeason.episodes.length) {
      return {
        season: activeSeason.seasonNumber,
        episode: activeSeason.episodes[epIdx + 1].episodeNumber,
        title: activeSeason.episodes[epIdx + 1].title,
      };
    }
    const seasonIdx = series.seasons.findIndex(
      (s) => s.seasonNumber === activeSeason.seasonNumber
    );
    if (seasonIdx >= 0 && seasonIdx + 1 < series.seasons.length) {
      const nextSeason = series.seasons[seasonIdx + 1];
      if (nextSeason.episodes[0]) {
        return {
          season: nextSeason.seasonNumber,
          episode: nextSeason.episodes[0].episodeNumber,
          title: nextSeason.episodes[0].title,
        };
      }
    }
    return null;
  }, [series, activeSeason, activeEpisode]);

  const mediaUrl =
    type === 'series'
      ? activeEpisode?.authorizedVideoUrl || series?.trailerUrl || ''
      : movie?.authorizedVideoUrl || movie?.trailerUrl || '';

  const hasLicensedVideo = Boolean(mediaUrl && mediaUrl.trim().length > 0);
  const title = type === 'series' ? series?.title || '' : movie?.title || '';
  const itemId = type === 'series' ? series?._id || '' : movie?._id || '';
  const posterUrl = type === 'series' ? series?.posterUrl || '' : movie?.posterUrl || '';
  const backdropUrl =
    type === 'series'
      ? activeEpisode?.thumbnailUrl || series?.backdropUrl || ''
      : movie?.backdropUrl || movie?.posterUrl || '';
  const backPath = type === 'series' ? `/series/${slug}` : `/movies/${slug}`;

  // Set default demo duration cleanly when no licensed video file is configured
  useEffect(() => {
    if (!hasLicensedVideo) {
      setDuration(120);
      setCurrentTime(0);
    }
  }, [hasLicensedVideo, slug, seasonNum, episodeNum]);

  // Demo preview timer when no licensed video stream is attached
  useEffect(() => {
    if (hasLicensedVideo || !playing) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * speed;
        if (next >= duration) {
          setPlaying(false);
          return duration;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [hasLicensedVideo, playing, speed, duration]);

  // Sync HTML5 video element properties when licensed media is attached
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !hasLicensedVideo) return;
    vid.volume = muted ? 0 : volume;
    vid.playbackRate = speed;
  }, [volume, muted, speed, hasLicensedVideo]);

  const persistProgress = useCallback(
    (progressSec: number, totalSec: number) => {
      if (!itemId || !slug || !title) return;
      recordWatchProgress({
        itemId,
        itemType: type === 'series' ? 'series' : 'movie',
        slug,
        title,
        posterUrl,
        progressSeconds: Math.floor(progressSec),
        durationSeconds: Math.max(1, Math.floor(totalSec)),
        ...(type === 'series' && activeSeason && activeEpisode
          ? {
              seasonNumber: activeSeason.seasonNumber,
              episodeNumber: activeEpisode.episodeNumber,
              episodeTitle: activeEpisode.title,
            }
          : {}),
      });
    },
    [itemId, slug, title, posterUrl, type, activeSeason, activeEpisode, recordWatchProgress]
  );

  // Record initial watch history entry & periodic progress
  useEffect(() => {
    if (!playing || !itemId) return;
    persistProgress(currentTime, duration);
    const timer = window.setInterval(() => {
      persistProgress(currentTime, duration);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [playing, itemId, currentTime, duration, persistProgress]);

  const togglePlay = () => {
    if (hasLicensedVideo && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setPlaying(true);
      } else {
        videoRef.current.pause();
        setPlaying(false);
      }
    } else {
      if (currentTime >= duration) setCurrentTime(0);
      setPlaying((p) => !p);
    }
  };

  const handleSeek = (val: number) => {
    setCurrentTime(val);
    if (hasLicensedVideo && videoRef.current) {
      videoRef.current.currentTime = val;
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const activeCaption = useMemo(() => {
    if (subtitle === 'Off') return '';
    const cues = DEMO_CAPTIONS[subtitle];
    const loopSec = currentTime % 32;
    let chosen = cues[0].text;
    for (const cue of cues) {
      if (loopSec >= cue.at) chosen = cue.text;
    }
    return chosen;
  }, [subtitle, currentTime]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050505] pt-20">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#D8B447] border-t-transparent" />
      </div>
    );
  }

  if (error || (!movie && !series)) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center bg-[#050505] px-4 pt-24 text-center">
        <h1 className="font-cinema text-3xl text-white uppercase">Playback Unavailable</h1>
        <p className="mt-2 text-sm text-[#AFAFAF]">{error || 'Content could not be found.'}</p>
        <Link to="/" className="mt-6 rounded bg-[#087CF0] px-6 py-2.5 text-sm font-semibold text-white">
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] pt-20 pb-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Back navigation bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <Link
            to={backPath}
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#AFAFAF] uppercase transition-colors hover:text-[#D8B447]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to {type === 'series' ? 'Series Details' : 'Movie Details'}</span>
          </Link>

          <div className="text-right">
            <h1 className="font-cinema text-xl font-semibold tracking-wide text-white uppercase sm:text-2xl">
              {title}
              {type === 'series' && activeSeason && activeEpisode
                ? ` — S${activeSeason.seasonNumber} E${activeEpisode.episodeNumber}: ${activeEpisode.title}`
                : ''}
            </h1>
          </div>
        </div>

        {/* Video Player Container */}
        <div
          ref={containerRef}
          className="relative overflow-hidden rounded-xl border border-white/15 bg-black shadow-2xl"
        >
          <div className="relative aspect-video w-full bg-black">
            {hasLicensedVideo ? (
              <video
                ref={videoRef}
                src={mediaUrl}
                poster={backdropUrl}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 120)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onEnded={() => setPlaying(false)}
                onClick={togglePlay}
                className="h-full w-full cursor-pointer object-contain"
              />
            ) : (
              /* Clear, honest Authorized Demo Preview Stage */
              <div
                onClick={togglePlay}
                className="relative flex h-full w-full cursor-pointer flex-col items-center justify-center overflow-hidden bg-black"
              >
                <PosterArtwork
                  src={backdropUrl}
                  alt={title}
                  title={title}
                  theme={movie?.artworkTheme || series?.artworkTheme}
                  aspect="backdrop"
                  className={`absolute inset-0 h-full w-full transition-transform duration-700 ${
                    playing ? 'scale-105 opacity-45' : 'scale-100 opacity-35'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/70" />

                <div className="relative z-10 max-w-xl px-6 text-center">
                  <p className="font-mono text-xs tracking-[0.2em] text-[#D8B447] uppercase">
                    Demo Preview Player · {quality}
                  </p>
                  <h2 className="mt-2 font-cinema text-3xl font-bold text-white uppercase sm:text-4xl">
                    {title}
                  </h2>
                  {type === 'series' && activeEpisode && (
                    <p className="mt-1 text-sm font-medium text-[#D8B447]">
                      Season {activeSeason?.seasonNumber} · Episode {activeEpisode.episodeNumber} —{' '}
                      {activeEpisode.title}
                    </p>
                  )}
                  <p className="mt-3 text-xs leading-relaxed text-[#D4D4D4] sm:text-sm">
                    No licensed video URL is configured for this sample record. Use the controls
                    below to test playback speed, subtitles, quality, fullscreen, and watch history
                    tracking—or attach an authorized video URL in the Admin Panel.
                  </p>

                  {!playing && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePlay();
                      }}
                      className="mt-6 inline-flex h-12 items-center gap-2 rounded bg-[#087CF0] px-7 text-sm font-semibold text-white shadow-xl hover:bg-[#198BFF]"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Start Demo Playback</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Subtitle Display */}
            {subtitle !== 'Off' && playing && activeCaption && (
              <div className="pointer-events-none absolute inset-x-0 bottom-20 z-20 flex justify-center px-6">
                <p className="rounded bg-black/80 px-4 py-1.5 text-center text-sm font-medium text-white backdrop-blur-sm sm:text-base">
                  {activeCaption}
                </p>
              </div>
            )}

            {/* Settings Popover (Speed / Quality / Subtitles) */}
            {settingsOpen && (
              <div className="absolute bottom-20 right-4 z-30 w-64 rounded-lg border border-white/15 bg-[#101010]/95 p-4 text-xs shadow-2xl backdrop-blur-md">
                <div className="space-y-4">
                  <div>
                    <p className="mb-1.5 font-semibold tracking-wider text-[#D8B447] uppercase">
                      Playback Speed
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {PLAYBACK_SPEEDS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSpeed(s)}
                          className={`rounded py-1.5 font-mono tabular-nums transition-colors ${
                            speed === s
                              ? 'bg-[#D8B447] font-semibold text-[#050505]'
                              : 'bg-white/10 text-white hover:bg-white/20'
                          }`}
                        >
                          {s}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 font-semibold tracking-wider text-[#D8B447] uppercase">
                      Quality
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {QUALITY_OPTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setQuality(q)}
                          className={`rounded py-1.5 transition-colors ${
                            quality === q
                              ? 'bg-[#087CF0] font-semibold text-white'
                              : 'bg-white/10 text-white hover:bg-white/20'
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 font-semibold tracking-wider text-[#D8B447] uppercase">
                      Subtitles
                    </p>
                    <div className="space-y-1">
                      {SUBTITLE_OPTIONS.map((sub) => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => setSubtitle(sub)}
                          className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left transition-colors ${
                            subtitle === sub
                              ? 'bg-[#D8B447] font-semibold text-[#050505]'
                              : 'bg-white/5 text-white hover:bg-white/15'
                          }`}
                        >
                          <span>{sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Player Control Bar */}
          <div className="border-t border-white/10 bg-[#0A0A0A] px-4 py-3 sm:px-6">
            {/* Seek Scrubber */}
            <div className="flex items-center gap-3">
              <span className="w-12 font-mono text-xs text-[#AFAFAF] tabular-nums">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration || 120}
                step={0.5}
                value={Math.min(currentTime, duration || 120)}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="Playback progress"
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/20 accent-[#D8B447]"
              />
              <span className="w-12 text-right font-mono text-xs text-[#AFAFAF] tabular-nums">
                {formatTime(duration)}
              </span>
            </div>

            {/* Bottom Buttons */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause' : 'Play'}
                  className="flex h-10 w-10 items-center justify-center rounded bg-[#087CF0] text-white transition-colors hover:bg-[#198BFF]"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                </button>

                {nextEpisodeTarget && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/watch/series/${slug}?season=${nextEpisodeTarget.season}&episode=${nextEpisodeTarget.episode}`
                      )
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded border border-white/15 bg-[#171717] px-3 text-xs font-medium text-white hover:border-[#D8B447] hover:text-[#D8B447]"
                  >
                    <SkipForward className="h-4 w-4" />
                    <span className="hidden sm:inline">
                      Next: S{nextEpisodeTarget.season} E{nextEpisodeTarget.episode}
                    </span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? 'Unmute' : 'Mute'}
                    className="flex h-9 w-9 items-center justify-center rounded text-[#AFAFAF] hover:bg-white/10 hover:text-white"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      setVolume(Number(e.target.value));
                      setMuted(false);
                    }}
                    aria-label="Volume"
                    className="hidden h-1 w-20 cursor-pointer accent-[#D8B447] sm:block"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSubtitle((prev) =>
                      prev === 'Off' ? 'English (CC)' : prev === 'English (CC)' ? 'Spanish' : 'Off'
                    )
                  }
                  className={`inline-flex h-9 items-center gap-1.5 rounded border px-3 text-xs font-medium transition-colors ${
                    subtitle !== 'Off'
                      ? 'border-[#D8B447]/60 text-[#D8B447]'
                      : 'border-white/15 text-[#AFAFAF] hover:text-white'
                  }`}
                >
                  <Subtitles className="h-4 w-4" />
                  <span className="hidden sm:inline">{subtitle}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen((v) => !v)}
                  className="inline-flex h-9 items-center gap-1.5 rounded border border-white/15 px-3 text-xs font-medium text-white hover:border-[#D8B447]"
                >
                  <Settings className="h-4 w-4" />
                  <span className="font-mono tabular-nums">
                    {speed}x · {quality.split(' ')[0]}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label="Toggle fullscreen"
                  className="flex h-9 w-9 items-center justify-center rounded border border-white/15 text-white hover:border-[#D8B447]"
                >
                  {isFullscreen ? (
                    <Minimize className="h-4 w-4" />
                  ) : (
                    <Maximize className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Series Episode Quick Switcher */}
        {type === 'series' && activeSeason && (
          <div className="mt-10">
            <h2 className="mb-4 font-cinema text-2xl font-semibold text-white uppercase">
              {activeSeason.title || `Season ${activeSeason.seasonNumber}`} Episodes
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {activeSeason.episodes.map((ep) => {
                const isCurrent = ep.episodeNumber === activeEpisode?.episodeNumber;
                return (
                  <Link
                    key={ep.episodeNumber}
                    to={`/watch/series/${slug}?season=${activeSeason.seasonNumber}&episode=${ep.episodeNumber}`}
                    className={`rounded-lg border p-4 transition-colors ${
                      isCurrent
                        ? 'border-[#D8B447] bg-[#171717]'
                        : 'border-white/10 bg-[#101010] hover:border-white/30'
                    }`}
                  >
                    <p className="font-mono text-xs text-[#D8B447] tabular-nums">
                      Episode {String(ep.episodeNumber).padStart(2, '0')} · {ep.duration}
                    </p>
                    <p className="mt-1 font-cinema text-base font-medium text-white">{ep.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-[#AFAFAF]">{ep.description}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

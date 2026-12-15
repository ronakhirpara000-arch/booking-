import { Clock, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PosterArtwork } from '../components/PosterArtwork';
import { api } from '../services/api';
import type { WatchHistoryEntry } from '../types/media';

export function WatchHistoryPage() {
  const [history, setHistory] = useState<WatchHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getWatchHistory()
      .then((res) => setHistory(res.watchHistory))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="border-b border-white/10 pb-8">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
            Continue Watching
          </p>
          <h1 className="mt-1 font-cinema text-4xl font-bold text-white uppercase sm:text-5xl">
            Watch History
          </h1>
          <p className="mt-2 text-sm text-[#AFAFAF]">
            Resume movies and episodes right where you paused.
          </p>
        </div>

        {loading ? (
          <div className="mt-10 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-[#101010]" />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="mt-10 rounded-xl border border-white/10 bg-[#101010] p-14 text-center">
            <Clock className="mx-auto h-8 w-8 text-[#D8B447]" />
            <h2 className="mt-4 font-cinema text-2xl text-white uppercase">
              No Watch History Yet
            </h2>
            <p className="mt-2 text-sm text-[#AFAFAF]">
              Start watching any movie or episode to track your progress automatically.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex h-11 items-center rounded bg-[#087CF0] px-6 text-sm font-semibold text-white"
            >
              Explore Homepage
            </Link>
          </div>
        ) : (
          <div className="mt-10 space-y-4">
            {history.map((entry, idx) => {
              const pct = Math.min(
                100,
                Math.round((entry.progressSeconds / Math.max(1, entry.durationSeconds)) * 100)
              );
              const watchUrl =
                entry.itemType === 'series'
                  ? `/watch/series/${entry.slug}?season=${entry.seasonNumber || 1}&episode=${entry.episodeNumber || 1}`
                  : `/watch/movie/${entry.slug}`;

              return (
                <div
                  key={`${entry.itemId}-${entry.seasonNumber || 0}-${entry.episodeNumber || 0}-${idx}`}
                  className="flex flex-col items-start justify-between gap-5 rounded-xl border border-white/10 bg-[#101010] p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-14 shrink-0 overflow-hidden rounded bg-[#171717]">
                      <PosterArtwork
                        src={entry.posterUrl}
                        alt={entry.title}
                        title={entry.title}
                        aspect="poster"
                        className="h-full w-full"
                      />
                    </div>
                    <div>
                      <p className="font-cinema text-lg font-medium text-white">{entry.title}</p>
                      <p className="text-xs text-[#AFAFAF]">
                        {entry.itemType === 'series' && entry.seasonNumber && entry.episodeNumber
                          ? `Season ${entry.seasonNumber} · Episode ${entry.episodeNumber}${
                              entry.episodeTitle ? ` — ${entry.episodeTitle}` : ''
                            }`
                          : 'Feature Film'}
                      </p>
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full bg-[#D8B447]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs text-[#D8B447] tabular-nums">{pct}%</span>
                      </div>
                    </div>
                  </div>

                  <Link
                    to={watchUrl}
                    className="inline-flex h-10 items-center gap-2 rounded bg-[#087CF0] px-5 text-xs font-semibold text-white hover:bg-[#198BFF] whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Resume</span>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

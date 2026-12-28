import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Headphones } from 'lucide-react';

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
};

interface SongPreviewPlayerProps {
  src?: string | null;
  title: string;
}

/** Branded audio preview for a song page, in place of the native audio bar. */
const SongPreviewPlayer: React.FC<SongPreviewPlayerProps> = ({ src, title }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    if (!audio) return;

    const syncDuration = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
    };
    const syncTime = () => setCurrentTime(audio.currentTime);
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('loadedmetadata', syncDuration);
    audio.addEventListener('durationchange', syncDuration);
    audio.addEventListener('timeupdate', syncTime);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', syncDuration);
      audio.removeEventListener('durationchange', syncDuration);
      audio.removeEventListener('timeupdate', syncTime);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
    };
  }, [src]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    if (isPlaying) {
      audio.pause();
      return;
    }
    if (audio.ended || (duration > 0 && audio.currentTime >= duration - 0.05)) {
      audio.currentTime = 0;
      setCurrentTime(0);
    }
    try {
      await audio.play();
    } catch {
      setIsPlaying(false);
    }
  };

  const seek = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrentTime(value);
  };

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section className="mt-8 rounded-3xl bg-white border border-primary/10 p-5 sm:p-6 shadow-[0_10px_40px_rgba(28,3,87,0.04)]">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2">
          <Headphones className="h-4 w-4 text-accent" aria-hidden="true" /> Preview
        </h2>
        {src && (
          <span className="rounded-full bg-secondary/25 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-primary/70">
            Short clip
          </span>
        )}
      </div>

      {src ? (
        <div className="flex items-center gap-3 sm:gap-4 rounded-2xl bg-primary/[0.035] border border-primary/5 p-3 sm:p-4">
          <button
            type="button"
            onClick={togglePlay}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-accent/25 transition-all hover:bg-accent/90 active:scale-95"
            aria-label={isPlaying ? `Pause preview of ${title}` : `Play preview of ${title}`}
          >
            {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
          </button>

          <div className="min-w-0 flex-1">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.01}
              value={Math.min(currentTime, duration || 1)}
              onChange={(e) => seek(Number(e.target.value))}
              disabled={!duration}
              aria-label={`Seek preview of ${title}`}
              className="preview-range w-full"
              style={{ '--progress': `${progress}%` } as React.CSSProperties}
            />
            <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold tabular-nums text-gray-400">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <audio ref={audioRef} src={src} preload="metadata" />
        </div>
      ) : (
        <p className="text-gray-500 font-medium text-sm">A preview clip for this track isn't available yet.</p>
      )}
    </section>
  );
};

export default SongPreviewPlayer;

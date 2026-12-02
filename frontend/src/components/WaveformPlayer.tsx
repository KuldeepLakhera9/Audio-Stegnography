import React, { useRef, useState, useEffect, useId } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Download, Waves } from 'lucide-react';
import { extractPeaksFromBlob } from '../lib/wavUtils';

interface WaveformPlayerProps {
  src?: string;
  file?: File | null;
  title: string;
  subtitle?: string;
  badge?: string;
  downloadFilename?: string;
  accentColor?: string;
}

const BAR_COUNT = 112;

export const WaveformPlayer: React.FC<WaveformPlayerProps> = ({
  src,
  file,
  title,
  subtitle,
  badge,
  downloadFilename,
  accentColor = '#0f766e',
}) => {
  const scrubberId = useId();
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [hoverPct, setHoverPct] = useState<number | null>(null);

  // Resolve source audio URL + extract real waveform amplitude peaks
  useEffect(() => {
    let active = true;
    let createdObjectUrl: string | null = null;

    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    const loadAudio = async () => {
      if (file) {
        createdObjectUrl = URL.createObjectURL(file);
        if (!active) return;
        setAudioUrl(createdObjectUrl);
        const extracted = await extractPeaksFromBlob(file, BAR_COUNT);
        if (active) setPeaks(extracted);
      } else if (src) {
        try {
          const response = await fetch(src);
          if (!response.ok) throw new Error('Audio stream unavailable');
          const blob = await response.blob();
          createdObjectUrl = URL.createObjectURL(blob);
          if (!active) return;
          setAudioUrl(createdObjectUrl);
          const extracted = await extractPeaksFromBlob(blob, BAR_COUNT);
          if (active) setPeaks(extracted);
        } catch {
          if (active) {
            setAudioUrl(src);
            setPeaks([]);
          }
        }
      } else {
        setAudioUrl(null);
        setPeaks([]);
      }
    };

    loadAudio();

    return () => {
      active = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [file, src]);

  // Draw crisp DPI-scaled real waveform onto canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const logicalWidth = 600;
    const logicalHeight = 68;
    if (canvas.width !== logicalWidth * dpr || canvas.height !== logicalHeight * dpr) {
      canvas.width = logicalWidth * dpr;
      canvas.height = logicalHeight * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);

    const barCount = peaks.length > 0 ? peaks.length : BAR_COUNT;
    const gap = 2;
    const barWidth = Math.max(2, (logicalWidth - gap * (barCount - 1)) / barCount);
    const playedPct = duration > 0 ? currentTime / duration : 0;

    if (peaks.length === 0) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, logicalHeight / 2 - 1, logicalWidth, 2);
      ctx.restore();
      return;
    }

    for (let i = 0; i < barCount; i++) {
      const progress = i / barCount;
      const amp = peaks[i];

      const barHeight = Math.max(4, amp * (logicalHeight - 14));
      const x = i * (barWidth + gap);
      const y = (logicalHeight - barHeight) / 2;

      const isPlayed = duration > 0 && progress <= playedPct;
      const isHovered = hoverPct !== null && progress <= hoverPct && !isPlayed;

      ctx.fillStyle = isPlayed ? accentColor : isHovered ? '#94a3b8' : '#cbd5e1';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, barWidth, barHeight, 2);
      } else {
        ctx.fillRect(x, y, barWidth, barHeight);
      }
      ctx.fill();
    }

    // Hover scrub indicator line
    if (hoverPct !== null && duration > 0) {
      const lineX = hoverPct * logicalWidth;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(lineX, 4, 1.5, logicalHeight - 8);
    }

    ctx.restore();
  }, [peaks, currentTime, duration, accentColor, hoverPct]);

  const togglePlay = () => {
    if (!audioRef.current || !audioUrl) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(() => setIsPlaying(false));
      setIsPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleSeekClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!audioRef.current || !canvasRef.current || !duration) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, clickX / rect.width));
    audioRef.current.currentTime = pct * duration;
    setCurrentTime(pct * duration);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || !duration) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPct(pct);
  };

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="premium-card p-4 sm:p-5">
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleEnded}
        />
      )}

      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Waves className="w-4 h-4 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
            <h4 className="text-sm font-semibold text-slate-900 tracking-tight truncate">{title}</h4>
            {badge && (
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-slate-500 font-mono truncate mt-0.5">{subtitle}</p>}
        </div>

        {audioUrl && (
          <a
            href={audioUrl}
            download={downloadFilename || 'audio.wav'}
            className="btn-subtle shrink-0 text-xs px-2.5 py-1.5 min-h-[32px]"
            aria-label={`Download ${title}`}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">WAV</span>
          </a>
        )}
      </div>

      <div className="relative mb-3 surface-well p-2">
        <canvas
          ref={canvasRef}
          onClick={handleSeekClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverPct(null)}
          className="w-full h-[68px] rounded-md cursor-pointer block"
        />
        {hoverPct !== null && duration > 0 && (
          <div className="pointer-events-none absolute top-1.5 right-2.5 px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-mono tabular-nums shadow-sm">
            {formatTime(hoverPct * duration)}
          </div>
        )}
      </div>

      {/* Accessible range seek bar for keyboard & screen reader users */}
      <div className="mb-3">
        <label htmlFor={scrubberId} className="visually-hidden">
          Seek {title}
        </label>
        <input
          id={scrubberId}
          type="range"
          min={0}
          max={duration || 1}
          step={0.05}
          value={currentTime}
          disabled={!audioUrl || !duration}
          onChange={(e) => {
            const val = parseFloat(e.target.value);
            if (audioRef.current) {
              audioRef.current.currentTime = val;
              setCurrentTime(val);
            }
          }}
          className="w-full h-1.5 bg-slate-200 rounded-lg cursor-pointer accent-teal-700 disabled:opacity-40"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={togglePlay}
            disabled={!audioUrl}
            aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
            style={{ backgroundColor: audioUrl ? accentColor : undefined }}
            className="w-9 h-9 rounded-xl text-white flex items-center justify-center transition-opacity hover:opacity-90 disabled:opacity-40 disabled:bg-slate-400 shadow-sm"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            aria-label={`Restart ${title}`}
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.currentTime = 0;
                setCurrentTime(0);
              }
            }}
            disabled={!audioUrl}
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors disabled:opacity-40"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label={isMuted ? `Unmute ${title}` : `Mute ${title}`}
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.muted = !isMuted;
                setIsMuted(!isMuted);
              }
            }}
            disabled={!audioUrl}
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors disabled:opacity-40"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-600" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="text-xs font-mono text-slate-500 tabular-nums">
          <span className="text-slate-900 font-semibold">{formatTime(currentTime)}</span> / {formatTime(duration)}
        </div>
      </div>
    </div>
  );
};

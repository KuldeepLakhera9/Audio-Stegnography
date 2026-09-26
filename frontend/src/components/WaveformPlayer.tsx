import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Download } from 'lucide-react';

interface WaveformPlayerProps {
  src?: string;
  file?: File | null;
  title: string;
  subtitle?: string;
  downloadFilename?: string;
  accentColor?: string;
}

export const WaveformPlayer: React.FC<WaveformPlayerProps> = ({
  src,
  file,
  title,
  subtitle,
  downloadFilename,
  accentColor = '#06b6d4',
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setAudioUrl(url);
      return () => URL.revokeObjectURL(url);
    } else if (src) {
      setAudioUrl(src);
    } else {
      setAudioUrl(null);
    }
  }, [file, src]);

  // Generate waveform bars representation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const barCount = 120;
    const barWidth = width / barCount - 1;

    // Deterministic pseudo-waveform pattern
    for (let i = 0; i < barCount; i++) {
      const progress = i / barCount;
      const t = progress * Math.PI * 4;
      let amp = Math.sin(t) * 0.4 + Math.cos(t * 2.5) * 0.25 + 0.35;
      amp = Math.max(0.1, Math.min(0.9, amp));

      const barHeight = amp * (height - 12);
      const x = i * (barWidth + 1);
      const y = (height - barHeight) / 2;

      // Color bars based on playback progress
      const isPlayed = duration > 0 && currentTime / duration >= progress;
      ctx.fillStyle = isPlayed ? accentColor : '#1e293b';
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, 2);
      ctx.fill();
    }
  }, [currentTime, duration, accentColor]);

  const togglePlay = () => {
    if (!audioRef.current || !audioUrl) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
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

  const handleSeek = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!audioRef.current || !canvasRef.current || !duration) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, clickX / rect.width));
    audioRef.current.currentTime = pct * duration;
    setCurrentTime(pct * duration);
  };

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="glass-card p-4">
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleEnded}
        />
      )}

      <div className="flex items-center justify-between mb-3">
        <div>
          <h4 className="text-sm font-semibold text-white tracking-tight">{title}</h4>
          {subtitle && <p className="text-xs text-slate-400 font-mono">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2">
          {audioUrl && (
            <a
              href={audioUrl}
              download={downloadFilename || 'audio.wav'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-dark-800 transition-colors"
              title="Download WAV"
            >
              <Download className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>

      <div className="relative mb-3">
        <canvas
          ref={canvasRef}
          width={600}
          height={64}
          onClick={handleSeek}
          className="w-full h-16 rounded-lg bg-dark-900/80 cursor-pointer"
        />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            disabled={!audioUrl}
            className="w-9 h-9 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-dark-950 flex items-center justify-center font-bold transition-all disabled:opacity-40"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.currentTime = 0;
                setCurrentTime(0);
              }
            }}
            disabled={!audioUrl}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-dark-800 transition-colors disabled:opacity-40"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.muted = !isMuted;
                setIsMuted(!isMuted);
              }
            }}
            disabled={!audioUrl}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-dark-800 transition-colors disabled:opacity-40"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        <div className="text-xs font-mono text-slate-400">
          <span className="text-white font-medium">{formatTime(currentTime)}</span> / {formatTime(duration)}
        </div>
      </div>
    </div>
  );
};

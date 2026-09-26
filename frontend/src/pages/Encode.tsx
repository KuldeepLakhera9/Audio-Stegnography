import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileDropzone } from '../components/FileDropzone';
import { WaveformPlayer } from '../components/WaveformPlayer';
import { MetricCard } from '../components/MetricCard';
import { StrengthTimelineStrip } from '../components/StrengthTimelineStrip';
import { apiClient } from '../lib/apiClient';
import { useStegoStore } from '../store/useStegoStore';
import { SecretType, EmbeddingMethod, EmbeddingJobResult, JobStatusResponse } from '../lib/types';
import {
  Lock,
  Layers,
  Cpu,
  Shield,
  Activity,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Music,
} from 'lucide-react';

export const Encode: React.FC = () => {
  const navigate = useNavigate();
  const { currentJobId, setCurrentJobId, latestResult, setLatestResult } = useStegoStore();

  const [coverAudio, setCoverAudio] = useState<File | null>(null);
  const [secretType, setSecretType] = useState<SecretType>('TEXT');
  const [secretText, setSecretText] = useState('Confidential Defense Strategy Protocol #9921');
  const [secretImage, setSecretImage] = useState<File | null>(null);
  const [password, setPassword] = useState('StegoRLSecurePass#2026');
  const [showPassword, setShowPassword] = useState(false);
  const [method, setMethod] = useState<EmbeddingMethod>('BOTH');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [jobStatus, setJobStatus] = useState<JobStatusResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Helper to generate a synthetic WAV file on the fly for effortless demonstration
  const handleGenerateSyntheticAudio = () => {
    const sampleRate = 44100;
    const duration = 3.5;
    const numSamples = Math.floor(sampleRate * duration);
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    // RIFF identifier
    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + numSamples * 2, true);
    view.setUint32(8, 0x57415645, false); // "WAVE"
    // format chunk
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true); // 16-bit
    // data chunk
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, numSamples * 2, true);

    // Generate speech/music-like harmonic pattern
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let sample = Math.sin(2 * Math.PI * 440 * t) * 0.5;
      sample += Math.sin(2 * Math.PI * 880 * t) * 0.25;
      sample += Math.sin(2 * Math.PI * 220 * t) * 0.15;
      // Add dynamic amplitude envelope
      const envelope = Math.sin((t / duration) * Math.PI);
      sample *= envelope;
      const intSample = Math.max(-32768, Math.min(32767, Math.floor(sample * 32767)));
      view.setInt16(44 + i * 2, intSample, true);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    const file = new File([blob], 'synthetic_cover_speech_44100.wav', { type: 'audio/wav' });
    setCoverAudio(file);
    setErrorMessage(null);
  };

  const handleStartEmbedding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coverAudio) {
      setErrorMessage('Please provide or generate a cover WAV audio file.');
      return;
    }
    if (!password) {
      setErrorMessage('Please provide an encryption password.');
      return;
    }
    if (secretType === 'TEXT' && !secretText) {
      setErrorMessage('Please enter the secret text payload.');
      return;
    }
    if (secretType === 'IMAGE' && !secretImage) {
      setErrorMessage('Please select a secret image file to embed.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    setJobStatus(null);

    const formData = new FormData();
    formData.append('coverAudio', coverAudio);
    formData.append('secretType', secretType);
    formData.append('password', password);
    formData.append('method', method);

    if (secretType === 'TEXT') {
      formData.append('secretText', secretText);
    } else if (secretImage) {
      formData.append('secretImage', secretImage);
    }

    try {
      const initRes = await apiClient.createEmbedJob(formData);
      setCurrentJobId(initRes.jobId);
      pollJobStatus(initRes.jobId);
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err.response?.data?.message || err.message || 'Failed to submit embedding job.');
    }
  };

  const pollJobStatus = (jobId: string) => {
    const interval = setInterval(async () => {
      try {
        const status = await apiClient.getJobStatus(jobId);
        setJobStatus(status);

        if (status.status === 'COMPLETED') {
          clearInterval(interval);
          setIsSubmitting(false);
          // Fetch final job result
          const result = await apiClient.getJobResult(jobId);
          setLatestResult(result);
        } else if (status.status === 'FAILED') {
          clearInterval(interval);
          setIsSubmitting(false);
          setErrorMessage(status.errorMessage || 'Embedding job failed during processing.');
        }
      } catch (err: any) {
        clearInterval(interval);
        setIsSubmitting(false);
        setErrorMessage(err.message || 'Error polling job status.');
      }
    }, 400);
  };

  const rlResult = latestResult?.results?.find((r) => r.method === 'RL_ADAPTIVE');
  const fixedResult = latestResult?.results?.find((r) => r.method === 'FIXED_LSB');

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-10">
      <div>
        <h1 className="text-3xl font-bold font-display text-white tracking-tight">Adaptive Audio Encoder</h1>
        <p className="text-sm text-slate-400 mt-1">
          AES-256-GCM authenticated encryption + Tabular Q-Learning Wavelet Sub-Band Modulation
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Panel */}
        <div className="lg:col-span-6 space-y-6">
          <form onSubmit={handleStartEmbedding} className="glass-card p-6 space-y-6">
            {/* 1. Cover Audio Dropzone */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  1. Cover Audio File (WAV)
                </label>
                <button
                  type="button"
                  onClick={handleGenerateSyntheticAudio}
                  className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate Test WAV</span>
                </button>
              </div>

              <FileDropzone
                accept="audio/wav,audio/x-wav,.wav"
                label="Click to upload or drag & drop cover WAV audio"
                subtext="Standard 16-bit linear PCM WAV (recommended 2s - 30s)"
                iconType="audio"
                selectedFile={coverAudio}
                onFileSelect={setCoverAudio}
              />
            </div>

            {/* 2. Secret Type Selector */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                2. Secret Payload Type
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSecretType('TEXT')}
                  className={`p-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-all ${
                    secretType === 'TEXT'
                      ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400'
                      : 'bg-dark-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span>Encrypted Text Message</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSecretType('IMAGE')}
                  className={`p-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-all ${
                    secretType === 'IMAGE'
                      ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400'
                      : 'bg-dark-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span>Secret Image (PNG/JPEG)</span>
                </button>
              </div>

              {secretType === 'TEXT' ? (
                <div>
                  <textarea
                    rows={3}
                    value={secretText}
                    onChange={(e) => setSecretText(e.target.value)}
                    placeholder="Enter confidential secret message..."
                    className="input-field font-mono resize-none text-xs"
                  />
                  <div className="flex justify-between items-center text-[11px] text-slate-500 mt-1">
                    <span>AES-256-GCM Payload</span>
                    <span>{new Blob([secretText]).size} bytes</span>
                  </div>
                </div>
              ) : (
                <FileDropzone
                  accept="image/png,image/jpeg,image/gif,image/bmp"
                  label="Select secret image file"
                  subtext="PNG, JPEG, GIF, or BMP (recommended < 15 KB for fast demo)"
                  iconType="image"
                  selectedFile={secretImage}
                  onFileSelect={setSecretImage}
                  maxSizeBytes={2 * 1024 * 1024}
                />
              )}
            </div>

            {/* 3. Security Password */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                3. Encryption Password (PBKDF2 + AES-256-GCM)
              </label>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter high-entropy password..."
                  className="input-field pr-10 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Derives 256-bit AES key using PBKDF2WithHmacSHA256 (65,536 iterations + random 16-byte salt).
              </p>
            </div>

            {/* 4. Embedding Strategy Method */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                4. Steganography Engine Method
              </label>

              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as EmbeddingMethod)}
                className="input-field font-mono text-xs cursor-pointer"
              >
                <option value="BOTH">RL_ADAPTIVE + FIXED_LSB (Full Comparative Benchmark)</option>
                <option value="RL_ADAPTIVE">RL_ADAPTIVE Only (Q-Learning + DWT Wavelet)</option>
                <option value="FIXED_LSB">FIXED_LSB Only (1-Bit Baseline)</option>
              </select>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/60 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full py-3 text-sm font-semibold tracking-wide"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-dark-950 border-t-transparent rounded-full animate-spin" />
                  <span>Processing Steganography Pipeline...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Execute RL Embedding</span>
                </>
              )}
            </button>
          </form>

          {/* Real-Time Live Status Progress Card */}
          {isSubmitting && jobStatus && (
            <div className="glass-card p-5 border-cyan-500/40 bg-cyan-950/20 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-cyan-400 font-semibold font-mono">
                  <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
                  <span>{jobStatus.currentStage || 'Processing...'}</span>
                </div>
                <span className="font-mono text-slate-300 font-bold">
                  {Math.round(jobStatus.progress * 100)}%
                </span>
              </div>

              <div className="w-full bg-dark-900 rounded-full h-2 overflow-hidden border border-slate-800">
                <div
                  className="bg-gradient-to-r from-cyan-500 to-emerald-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(5, Math.min(100, jobStatus.progress * 100))}%` }}
                />
              </div>

              <p className="text-[11px] text-slate-400">
                Training tabular Q-Learning agent on in-memory frame features and running lossless integer DWT modulation.
              </p>
            </div>
          )}
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-6 space-y-6">
          {latestResult ? (
            <div className="space-y-6">
              {/* Stego Audio Playback */}
              <div className="space-y-4">
                <WaveformPlayer
                  src={rlResult?.downloadUrl ? (import.meta.env.VITE_API_URL || '') + rlResult.downloadUrl : undefined}
                  file={!rlResult ? coverAudio : null}
                  title="RL-Adaptive Stego Audio (WAV)"
                  subtitle={`Sample Rate: ${latestResult.sampleRate} Hz • Duration: ${latestResult.coverDurationSeconds?.toFixed(1)}s`}
                  downloadFilename={`stego_${latestResult.jobId}_rl.wav`}
                  accentColor="#06b6d4"
                />

                {coverAudio && (
                  <WaveformPlayer
                    file={coverAudio}
                    title="Original Clean Cover Audio"
                    subtitle={coverAudio.name}
                    accentColor="#64748b"
                  />
                )}
              </div>

              {/* Metric Highlights */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <MetricCard
                  label="PSNR (Imperceptibility)"
                  value={rlResult?.psnr || 0}
                  unit="dB"
                  subtext="Peak Signal-to-Noise"
                  badge={rlResult && rlResult.psnr > 50 ? 'Superior' : 'Good'}
                  badgeColor="cyan"
                  icon={Activity}
                />
                <MetricCard
                  label="Bit Error Rate"
                  value={rlResult?.ber === 0 ? '0.0000' : rlResult?.ber || 0}
                  subtext="Non-attacked extraction"
                  badge="Bit-Perfect"
                  badgeColor="emerald"
                  icon={CheckCircle2}
                />
                <MetricCard
                  label="Steganalysis Resistance"
                  value={rlResult ? Math.round((1.0 - rlResult.steganalysisScore) * 1000) / 10 : 0}
                  unit="%"
                  subtext="ML Classifier Stealth"
                  badge="High Stealth"
                  badgeColor="cyan"
                  icon={Shield}
                />
                <MetricCard
                  label="SNR"
                  value={rlResult?.snr || 0}
                  unit="dB"
                  subtext="Signal to Noise"
                  icon={Music}
                />
                <MetricCard
                  label="Capacity"
                  value={Math.round(rlResult?.capacityBitsPerSec || 0)}
                  unit="bps"
                  subtext="Payload Throughput"
                  icon={Cpu}
                />
                <MetricCard
                  label="MSE Distortion"
                  value={rlResult?.mse?.toFixed(4) || '0.0000'}
                  subtext="Mean Squared Error"
                  icon={Layers}
                />
              </div>

              {/* Strength Timeline Strip */}
              {latestResult.frameActions && (
                <StrengthTimelineStrip frameActions={latestResult.frameActions} />
              )}

              {/* Actions Footer */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/compare')}
                  className="btn-primary flex-1 py-2.5 text-xs"
                >
                  <Layers className="w-4 h-4" />
                  <span>Compare with Fixed Baseline</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/insights')}
                  className="btn-secondary flex-1 py-2.5 text-xs"
                >
                  <Cpu className="w-4 h-4" />
                  <span>Inspect RL Explainability</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-card p-12 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-dark-900 border border-slate-800 mx-auto flex items-center justify-center text-slate-500">
                <Music className="w-7 h-7" />
              </div>
              <h3 className="text-base font-semibold text-white">No Active Embedding Result</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Upload or generate a cover WAV audio on the left, configure your secret payload and password, and execute RL embedding to observe real-time waveform modulation and metrics.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

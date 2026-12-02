import React, { useState, useEffect, useRef, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileDropzone } from '../components/FileDropzone';
import { WaveformPlayer } from '../components/WaveformPlayer';
import { MetricCard } from '../components/MetricCard';
import { StrengthTimelineStrip } from '../components/StrengthTimelineStrip';
import { JobSwitcherBar } from '../components/JobSwitcherBar';
import { apiClient } from '../lib/apiClient';
import { useStegoStore } from '../store/useStegoStore';
import { formatBytes, inspectWavFile } from '../lib/wavUtils';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import {
  SecretType,
  EmbeddingMethod,
  JobStatusResponse,
  WavMetadata,
} from '../lib/types';
import {
  Lock,
  Layers,
  Cpu,
  Shield,
  Activity,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Music,
  ShieldCheck,
  Gauge,
} from 'lucide-react';

export const Encode: React.FC = () => {
  useDocumentTitle('Encoder Studio');
  const navigate = useNavigate();
  const passwordInputId = useId();
  const secretTextId = useId();
  const methodSelectId = useId();
  const progressLabelId = useId();

  const {
    currentJobId,
    setCurrentJobId,
    latestResult,
    setLatestResult,
    coverFileByJobId,
    setCoverFileForJob,
    setStagedDecode,
    setLastUsedPassword,
    refreshJobs,
  } = useStegoStore();

  const [coverAudio, setCoverAudio] = useState<File | null>(null);
  const [wavMeta, setWavMeta] = useState<WavMetadata | null>(null);
  const [secretType, setSecretType] = useState<SecretType>('TEXT');
  const [secretText, setSecretText] = useState('');
  const [secretImage, setSecretImage] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [method, setMethod] = useState<EmbeddingMethod>('BOTH');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [jobStatus, setJobStatus] = useState<JobStatusResponse | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!coverAudio && currentJobId && coverFileByJobId[currentJobId]) {
      setCoverAudio(coverFileByJobId[currentJobId]);
    }
  }, [currentJobId, coverFileByJobId, coverAudio]);

  useEffect(() => {
    let active = true;
    if (!coverAudio) {
      setWavMeta(null);
      return;
    }
    inspectWavFile(coverAudio)
      .then((meta) => {
        if (active) setWavMeta(meta);
      })
      .catch(() => {
        if (active) setWavMeta(null);
      });
    return () => {
      active = false;
    };
  }, [coverAudio]);

  const payloadBytes =
    secretType === 'TEXT'
      ? new Blob([secretText]).size
      : secretImage
      ? secretImage.size
      : 0;

  const capacityUsagePct =
    wavMeta && wavMeta.typicalAdaptiveCapacityBytes > 0
      ? Math.min(100, (payloadBytes / wavMeta.typicalAdaptiveCapacityBytes) * 100)
      : 0;

  const exceedsCapacity =
    Boolean(wavMeta && wavMeta.validWav && payloadBytes > wavMeta.typicalAdaptiveCapacityBytes && payloadBytes > 0);

  const passwordStrength =
    password.length === 0
      ? null
      : password.length >= 12 && /[A-Z]/.test(password) && /[0-9!@#$%^&*]/.test(password)
      ? { label: 'Strong', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
      : password.length >= 8
      ? { label: 'Moderate', color: 'text-amber-800 bg-amber-50 border-amber-200' }
      : { label: 'Weak', color: 'text-rose-700 bg-rose-50 border-rose-200' };

  const stopPolling = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  const pollJobStatus = (jobId: string, submittedCover: File) => {
    stopPolling();
    pollIntervalRef.current = setInterval(async () => {
      try {
        const status = await apiClient.getJobStatus(jobId);
        setJobStatus(status);

        if (status.status === 'COMPLETED') {
          stopPolling();
          const result = await apiClient.getJobResult(jobId);
          setCoverFileForJob(jobId, submittedCover);
          setLatestResult(result);
          setIsSubmitting(false);
          setStatusAnnouncement('Embedding pipeline completed successfully.');
          refreshJobs();
        } else if (status.status === 'FAILED') {
          stopPolling();
          setIsSubmitting(false);
          setErrorMessage(status.errorMessage || 'Embedding job failed during processing.');
          setStatusAnnouncement('Embedding job failed.');
        }
      } catch (err: any) {
        stopPolling();
        setIsSubmitting(false);
        setErrorMessage(err.message || 'Error polling job status.');
      }
    }, 350);
  };

  const handleStartEmbedding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coverAudio) {
      setErrorMessage('Please upload a cover WAV audio file.');
      return;
    }
    if (secretType === 'TEXT' && !secretText.trim()) {
      setErrorMessage('Please enter the secret text payload.');
      return;
    }
    if (secretType === 'IMAGE' && !secretImage) {
      setErrorMessage('Please select a secret image file to embed.');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Please enter an encryption passphrase.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    setJobStatus({
      jobId: '',
      status: 'QUEUED',
      progress: 0.05,
      currentStage: 'Uploading audio & initializing AES-256-GCM pipeline',
    });
    setStatusAnnouncement('Starting RL adaptive embedding pipeline.');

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
      setLastUsedPassword(password);
      pollJobStatus(initRes.jobId, coverAudio);
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err.response?.data?.message || err.message || 'Failed to submit embedding job.');
    }
  };

  const rlResult = latestResult?.results?.find((r) => r.method === 'RL_ADAPTIVE');
  const fixedResult = latestResult?.results?.find((r) => r.method === 'FIXED_LSB');
  const primaryResult = rlResult || fixedResult;

  const handleTransferToDecoder = (targetMethod: 'RL_ADAPTIVE' | 'FIXED_LSB') => {
    if (!latestResult) return;
    setStagedDecode({
      jobId: latestResult.jobId,
      method: targetMethod,
      filename: `stego_${latestResult.jobId}_${targetMethod === 'RL_ADAPTIVE' ? 'rl' : 'fixed'}.wav`,
      suggestedPassword: password || undefined,
    });
    navigate('/decode');
  };

  const activeCoverFile =
    (latestResult?.jobId && coverFileByJobId[latestResult.jobId]) ||
    (coverAudio && (!latestResult || coverAudio.name === latestResult.coverAudioFilename) ? coverAudio : null);

  const coverPlayerSrc =
    !activeCoverFile && latestResult?.jobId
      ? apiClient.getAudioDownloadUrl(latestResult.jobId, 'COVER')
      : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-teal-700">
            Encryption &amp; Wavelet Modulation
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight mt-0.5">
            Adaptive Audio Encoder
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            AES-256-GCM authenticated encryption paired with Tabular Q-Learning DWT sub-band selection
          </p>
        </div>
      </div>

      <JobSwitcherBar showNewButton={false} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Configuration Form Panel */}
        <div className="lg:col-span-5 space-y-5">
          <form onSubmit={handleStartEmbedding} className="premium-card p-5 sm:p-6 space-y-6" noValidate>
            {/* 1. Cover Audio Dropzone */}
            <div className="space-y-2.5">
              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider block">
                1. Cover Audio File (WAV)
              </span>

              <FileDropzone
                accept="audio/wav,audio/x-wav,.wav"
                label="Click to upload or drag & drop cover WAV audio"
                subtext="16-bit linear PCM WAV (mono or stereo)"
                iconType="audio"
                selectedFile={coverAudio}
                onFileSelect={setCoverAudio}
                metaSummary={
                  wavMeta?.validWav
                    ? `${(wavMeta.sampleRate / 1000).toFixed(1)} kHz • ${wavMeta.channels === 1 ? 'Mono' : `${wavMeta.channels}ch`} • ${wavMeta.durationSeconds.toFixed(1)}s`
                    : undefined
                }
              />

              {/* Pre-flight Audio & Capacity Diagnostic Strip */}
              {wavMeta && (
                <div
                  className={`p-3 rounded-xl border text-xs space-y-2 ${
                    wavMeta.validationWarning || exceedsCapacity
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Gauge className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                      <span>Estimated Safe Capacity</span>
                    </span>
                    <span>
                      {formatBytes(payloadBytes)} / {formatBytes(wavMeta.typicalAdaptiveCapacityBytes)}
                    </span>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        exceedsCapacity ? 'bg-rose-600' : capacityUsagePct > 75 ? 'bg-amber-500' : 'bg-teal-600'
                      }`}
                      style={{ width: `${Math.max(2, Math.min(100, capacityUsagePct))}%` }}
                    />
                  </div>

                  {wavMeta.validationWarning && (
                    <p className="text-[11px] font-medium text-amber-800">{wavMeta.validationWarning}</p>
                  )}
                  {exceedsCapacity && (
                    <p className="text-[11px] font-medium text-rose-700">
                      Payload exceeds estimated adaptive capacity. Upload a longer WAV file or smaller secret.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* 2. Secret Type Selector */}
            <fieldset className="space-y-3">
              <legend className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                2. Secret Payload Type
              </legend>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  aria-pressed={secretType === 'TEXT'}
                  onClick={() => setSecretType('TEXT')}
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                    secretType === 'TEXT'
                      ? 'bg-teal-50 border-teal-600 text-teal-900 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>Encrypted Text Message</span>
                </button>

                <button
                  type="button"
                  aria-pressed={secretType === 'IMAGE'}
                  onClick={() => setSecretType('IMAGE')}
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                    secretType === 'IMAGE'
                      ? 'bg-teal-50 border-teal-600 text-teal-900 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>Secret Image (PNG/JPEG)</span>
                </button>
              </div>

              {secretType === 'TEXT' ? (
                <div>
                  <label htmlFor={secretTextId} className="visually-hidden">
                    Secret message text
                  </label>
                  <textarea
                    id={secretTextId}
                    rows={3}
                    value={secretText}
                    onChange={(e) => setSecretText(e.target.value)}
                    placeholder="Enter secret text payload to encrypt and embed..."
                    className="input-field font-mono resize-y text-xs min-h-[88px]"
                  />
                  <div className="flex justify-between items-center text-[11px] text-slate-500 mt-1.5 tabular-nums">
                    <span>Encrypted with AES-256-GCM before embedding</span>
                    <span className="font-mono font-medium text-slate-700">{formatBytes(payloadBytes)}</span>
                  </div>
                </div>
              ) : (
                <FileDropzone
                  accept="image/png,image/jpeg,image/gif,image/bmp"
                  label="Select secret image file"
                  subtext="PNG, JPEG, GIF, or BMP (up to 2 MB depending on cover audio length)"
                  iconType="image"
                  selectedFile={secretImage}
                  onFileSelect={setSecretImage}
                  maxSizeBytes={2 * 1024 * 1024}
                />
              )}
            </fieldset>

            {/* 3. Security Password */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={passwordInputId}
                  className="text-xs font-semibold text-slate-700 uppercase tracking-wider"
                >
                  3. Encryption Password (PBKDF2 + AES-256-GCM)
                </label>
                {passwordStrength && (
                  <span
                    className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${passwordStrength.color}`}
                  >
                    {passwordStrength.label}
                  </span>
                )}
              </div>

              <div className="relative">
                <input
                  id={passwordInputId}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Enter encryption passphrase..."
                  className="input-field pr-11 font-mono text-xs"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide encryption password' : 'Show encryption password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Derives 256-bit AES key via PBKDF2WithHmacSHA256 (65,536 iterations + random 16-byte salt).
              </p>
            </div>

            {/* 4. Embedding Strategy Method */}
            <div className="space-y-2">
              <label
                htmlFor={methodSelectId}
                className="text-xs font-semibold text-slate-700 uppercase tracking-wider block"
              >
                4. Steganography Engine Method
              </label>

              <select
                id={methodSelectId}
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
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full py-3 text-sm font-semibold"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                  <span>Processing Steganography Pipeline...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Execute RL Embedding</span>
                </>
              )}
            </button>
          </form>

          {/* Accessible Live Progress Card */}
          {isSubmitting && jobStatus && (
            <div className="premium-card p-5 border-teal-300 bg-teal-50/50 space-y-3">
              <div className="flex items-center justify-between text-xs gap-2">
                <label htmlFor={progressLabelId} className="font-semibold font-mono text-teal-900 truncate">
                  {jobStatus.currentStage || 'Processing...'}
                </label>
                <span className="font-mono text-teal-800 font-bold tabular-nums shrink-0">
                  {Math.round(jobStatus.progress * 100)}%
                </span>
              </div>

              <progress
                id={progressLabelId}
                className="stego-progress"
                value={Math.max(5, Math.min(100, Math.round(jobStatus.progress * 100)))}
                max={100}
              />

              <p className="text-[11px] text-slate-600">
                Evaluating per-frame ML detectability, training Q-Learning policy, and executing lossless integer DWT lifting.
              </p>
            </div>
          )}

          <div role="status" aria-live="polite" className="visually-hidden">
            {statusAnnouncement}
          </div>
        </div>

        {/* Results & Downstream Workflow Panel */}
        <div className="lg:col-span-7 space-y-6">
          {latestResult && primaryResult ? (
            <div className="space-y-6">
              {/* Completion Banner & 1-Click Downstream Routing */}
              <div className="premium-card p-4 sm:p-5 bg-gradient-to-r from-emerald-50/80 via-white to-teal-50/60 border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Embedding Complete • {latestResult.coverAudioFilename}
                    </h2>
                    <p className="text-xs text-slate-600 font-mono tabular-nums">
                      Job {latestResult.jobId.slice(0, 8)} • {latestResult.sampleRate} Hz •{' '}
                      {latestResult.coverDurationSeconds?.toFixed(2)}s
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTransferToDecoder(rlResult ? 'RL_ADAPTIVE' : 'FIXED_LSB')}
                    className="btn-primary text-xs px-3.5 py-2 min-h-[36px]"
                  >
                    <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Verify in Decoder</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* A/B Waveform Comparison */}
              <div className="grid grid-cols-1 gap-4">
                {rlResult && (
                  <WaveformPlayer
                    src={apiClient.getAudioDownloadUrl(latestResult.jobId, 'RL_ADAPTIVE')}
                    title="RL-Adaptive Stego Audio (WAV)"
                    badge="RL + DWT"
                    subtitle={`PSNR ${rlResult.psnr.toFixed(2)} dB • Stealth ${((1 - rlResult.steganalysisScore) * 100).toFixed(1)}%`}
                    downloadFilename={`stego_${latestResult.jobId}_rl.wav`}
                    accentColor="#0f766e"
                  />
                )}

                {fixedResult && (
                  <WaveformPlayer
                    src={apiClient.getAudioDownloadUrl(latestResult.jobId, 'FIXED_LSB')}
                    title="Fixed 1-Bit LSB Baseline Audio (WAV)"
                    badge="Baseline"
                    subtitle={`PSNR ${fixedResult.psnr.toFixed(2)} dB • Stealth ${((1 - fixedResult.steganalysisScore) * 100).toFixed(1)}%`}
                    downloadFilename={`stego_${latestResult.jobId}_fixed.wav`}
                    accentColor="#d97706"
                  />
                )}

                {(activeCoverFile || coverPlayerSrc) && (
                  <WaveformPlayer
                    file={activeCoverFile}
                    src={coverPlayerSrc}
                    title="Original Clean Cover Audio"
                    badge="Reference"
                    subtitle={activeCoverFile?.name || latestResult.coverAudioFilename}
                    downloadFilename={latestResult.coverAudioFilename}
                    accentColor="#475569"
                  />
                )}
              </div>

              {/* Objective Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                <MetricCard
                  label="PSNR (Fidelity)"
                  value={primaryResult.psnr}
                  unit="dB"
                  subtext="Peak Signal-to-Noise"
                  badge={primaryResult.psnr > 50 ? 'High Fidelity' : 'Standard'}
                  badgeColor="teal"
                  icon={Activity}
                />
                <MetricCard
                  label="Bit Error Rate"
                  value={primaryResult.ber === 0 ? '0.0000' : primaryResult.ber}
                  subtext="Clean extraction BER"
                  badge="Bit-Perfect"
                  badgeColor="emerald"
                  icon={CheckCircle2}
                />
                <MetricCard
                  label="Stealth Index"
                  value={Math.round((1.0 - primaryResult.steganalysisScore) * 1000) / 10}
                  unit="%"
                  subtext="Classifier Evasion"
                  badge="ML Audited"
                  badgeColor="teal"
                  icon={Shield}
                />
                <MetricCard
                  label="SNR"
                  value={primaryResult.snr}
                  unit="dB"
                  subtext="Signal-to-Noise Ratio"
                  icon={Music}
                />
                <MetricCard
                  label="Channel Capacity"
                  value={Math.round(primaryResult.capacityBitsPerSec).toLocaleString()}
                  unit="bps"
                  subtext="Effective policy bitrate"
                  icon={Cpu}
                />
                <MetricCard
                  label="MSE Distortion"
                  value={primaryResult.mse.toFixed(4)}
                  subtext="Mean Squared Error"
                  icon={Layers}
                />
              </div>

              {/* Interactive Frame Decisions Strip */}
              {latestResult.frameActions && latestResult.frameActions.length > 0 && (
                <StrengthTimelineStrip frameActions={latestResult.frameActions} />
              )}

              {/* Downstream Analytics Navigation */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/compare')}
                  className="btn-primary flex-1 py-2.5 text-xs"
                >
                  <Layers className="w-4 h-4" aria-hidden="true" />
                  <span>Open Benchmark &amp; Run Attack Suite</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/insights')}
                  className="btn-secondary flex-1 py-2.5 text-xs"
                >
                  <Cpu className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  <span>Inspect RL Explainability</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="premium-card p-10 sm:p-14 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 mx-auto flex items-center justify-center text-teal-700">
                <Music className="w-7 h-7" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-slate-900">No Active Embedding Session</h2>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  Upload a 16-bit PCM WAV file on the left, enter your secret payload and encryption passphrase, then
                  execute the pipeline to inspect real waveforms, metrics, and frame-level RL decisions.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

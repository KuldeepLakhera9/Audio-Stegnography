import React, { useEffect, useId, useState } from 'react';
import { FileDropzone } from '../components/FileDropzone';
import { WaveformPlayer } from '../components/WaveformPlayer';
import { apiClient } from '../lib/apiClient';
import { useStegoStore } from '../store/useStegoStore';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { EmbeddingMethod } from '../lib/types';
import {
  Shield,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Download,
  Eye,
  EyeOff,
  FileText,
  ImageIcon,
  Sparkles,
  Loader2,
} from 'lucide-react';

export const Decode: React.FC = () => {
  useDocumentTitle('Stego Decoder');
  const passwordId = useId();
  const methodId = useId();

  const {
    currentJobId,
    latestResult,
    lastDecodedResult,
    setLastDecodedResult,
    stagedDecode,
    setStagedDecode,
    lastUsedPassword,
  } = useStegoStore();

  const [stegoAudio, setStegoAudio] = useState<File | null>(null);
  const [password, setPassword] = useState(lastUsedPassword || '');
  const [showPassword, setShowPassword] = useState(false);
  const [method, setMethod] = useState<'RL_ADAPTIVE' | 'FIXED_LSB'>('RL_ADAPTIVE');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingSessionAudio, setIsLoadingSessionAudio] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleLoadSessionAudio = async (
    targetJobId: string,
    targetMethod: 'RL_ADAPTIVE' | 'FIXED_LSB',
    suggestedPwd?: string
  ) => {
    setIsLoadingSessionAudio(true);
    setErrorMessage(null);
    try {
      const file = await apiClient.fetchAudioAsFile(targetJobId, targetMethod);
      setStegoAudio(file);
      setMethod(targetMethod);
      if (suggestedPwd) {
        setPassword(suggestedPwd);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not retrieve stego audio from the selected session.');
    } finally {
      setIsLoadingSessionAudio(false);
    }
  };

  // Auto-load staged handoff when navigating from Encoder -> Verify in Decoder
  useEffect(() => {
    if (stagedDecode) {
      const transfer = stagedDecode;
      setStagedDecode(null);
      handleLoadSessionAudio(transfer.jobId, transfer.method, transfer.suggestedPassword);
    }
  }, [stagedDecode, setStagedDecode]);

  const handleStartDecoding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stegoAudio) {
      setErrorMessage('Please provide a stego WAV audio file.');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Please provide the decryption password.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    const formData = new FormData();
    formData.append('stegoAudio', stegoAudio);
    formData.append('password', password);
    formData.append('method', method);

    try {
      const response = await apiClient.decodeAudio(formData);
      setLastDecodedResult(response);
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message ||
          err.message ||
          'Failed to extract or decrypt stego payload. Verify the password and extraction method.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasRlInJob = Boolean(latestResult?.results?.some((r) => r.method === 'RL_ADAPTIVE'));
  const hasFixedInJob = Boolean(latestResult?.results?.some((r) => r.method === 'FIXED_LSB'));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-teal-700">
          Inverse DWT &amp; AEAD Authentication
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight mt-0.5">
          Stego Extraction &amp; Decryption
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Reconstructs embedded bitstreams via Inverse Integer Haar DWT, verifies CRC32 framing, and decrypts via AES-256-GCM
        </p>
      </div>

      {/* Session Quick-Load Handoff Strip */}
      {currentJobId && (
        <div className="premium-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-teal-50/50 border-teal-200">
          <div className="flex items-center gap-2.5 text-xs text-slate-700">
            <Sparkles className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            <span>
              Active session <strong className="font-mono text-slate-900">{currentJobId.slice(0, 8)}</strong> is
              available for direct verification:
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(hasRlInJob || !latestResult) && (
              <button
                type="button"
                disabled={isLoadingSessionAudio}
                onClick={() => handleLoadSessionAudio(currentJobId, 'RL_ADAPTIVE', lastUsedPassword || undefined)}
                className="btn-primary px-3 py-1.5 min-h-[34px] text-xs"
              >
                {isLoadingSessionAudio ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Load RL-Adaptive WAV</span>
              </button>
            )}

            {hasFixedInJob && (
              <button
                type="button"
                disabled={isLoadingSessionAudio}
                onClick={() => handleLoadSessionAudio(currentJobId, 'FIXED_LSB', lastUsedPassword || undefined)}
                className="btn-secondary px-3 py-1.5 min-h-[34px] text-xs"
              >
                <span>Load Fixed LSB WAV</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Panel */}
        <div className="lg:col-span-5 space-y-5">
          <form onSubmit={handleStartDecoding} className="premium-card p-5 sm:p-6 space-y-5" noValidate>
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider block">
                Stego Audio File (WAV)
              </span>

              <FileDropzone
                accept="audio/wav,audio/x-wav,.wav"
                label="Click or drop stego WAV audio"
                subtext="Must contain StegoRL DWT or Fixed 1-bit LSB embedded data"
                iconType="audio"
                selectedFile={stegoAudio}
                onFileSelect={setStegoAudio}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor={passwordId} className="text-xs font-semibold text-slate-700 uppercase tracking-wider block">
                Decryption Password
              </label>
              <div className="relative">
                <input
                  id={passwordId}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter decryption key..."
                  className="input-field pr-11 font-mono text-xs"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide decryption password' : 'Show decryption password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor={methodId} className="text-xs font-semibold text-slate-700 uppercase tracking-wider block">
                Extraction Method
              </label>
              <select
                id={methodId}
                value={method}
                onChange={(e) => setMethod(e.target.value as 'RL_ADAPTIVE' | 'FIXED_LSB')}
                className="input-field font-mono text-xs cursor-pointer"
              >
                <option value="RL_ADAPTIVE">RL_ADAPTIVE (Q-Learning DWT Sub-bands)</option>
                <option value="FIXED_LSB">FIXED_LSB (Time-Domain 1-Bit Baseline)</option>
              </select>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1"
              >
                <div className="flex items-start gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
                <p className="text-[11px] text-rose-700 pl-6">
                  Ensure the selected extraction method matches how the file was encoded and verify your passphrase.
                </p>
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
                  <span>Extracting &amp; Decrypting...</span>
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" aria-hidden="true" />
                  <span>Extract Secret Payload</span>
                </>
              )}
            </button>
          </form>

          {stegoAudio && (
            <WaveformPlayer
              file={stegoAudio}
              title="Loaded Stego Audio"
              badge={method === 'RL_ADAPTIVE' ? 'RL + DWT' : 'Fixed LSB'}
              subtitle={stegoAudio.name}
              accentColor="#0f766e"
            />
          )}
        </div>

        {/* Extracted Secret Output */}
        <div className="lg:col-span-7 space-y-6">
          {lastDecodedResult ? (
            <div className="premium-card p-6 space-y-6 border-emerald-200 bg-gradient-to-b from-emerald-50/40 to-white">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Payload Successfully Recovered</h2>
                    <p className="text-xs text-emerald-800 font-mono">
                      100% Bit-Perfect • AES-256-GCM AEAD Verified
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500 block">Payload Type</span>
                  <span className="inline-block mt-0.5 text-xs font-semibold text-slate-900 px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono">
                    {lastDecodedResult.secretType}
                  </span>
                </div>
              </div>

              {/* SHA-256 Checksum */}
              <div className="surface-well p-3.5 space-y-1">
                <span className="text-[10px] uppercase font-mono font-semibold tracking-wider text-slate-500">
                  SHA-256 Plaintext Digest
                </span>
                <p className="font-mono text-xs text-teal-800 break-all">{lastDecodedResult.sha256Checksum}</p>
              </div>

              {/* Text Payload Display */}
              {lastDecodedResult.secretType === 'TEXT' && lastDecodedResult.textPayload && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                      <span>Decrypted Secret Message</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(lastDecodedResult.textPayload || '')}
                      className="btn-subtle px-2.5 py-1 min-h-[30px] text-xs font-mono"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900 text-slate-50 font-mono text-sm whitespace-pre-wrap leading-relaxed shadow-inner">
                    {lastDecodedResult.textPayload}
                  </div>
                </div>
              )}

              {/* Image Payload Display */}
              {lastDecodedResult.secretType === 'IMAGE' && lastDecodedResult.imageBase64 && (
                <div className="space-y-3">
                  <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                    <span>Decrypted Secret Image</span>
                  </span>

                  <div className="surface-well p-5 text-center space-y-4">
                    <img
                      src={`data:${lastDecodedResult.mimeType || 'image/png'};base64,${lastDecodedResult.imageBase64}`}
                      alt="Decrypted secret image payload"
                      className="max-h-72 max-w-full mx-auto rounded-lg shadow-card border border-slate-200 bg-white"
                    />

                    <div>
                      <a
                        href={`data:${lastDecodedResult.mimeType || 'image/png'};base64,${lastDecodedResult.imageBase64}`}
                        download="decrypted_secret_image.png"
                        className="btn-secondary text-xs inline-flex"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download Recovered Image</span>
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <p className="text-xs text-slate-600 leading-relaxed">
                Extraction verified the <code className="font-mono text-slate-800">STEG</code> packet magic marker,
                payload byte length, and CRC32 integrity checksum prior to validating the AES-256-GCM authentication tag.
              </p>
            </div>
          ) : (
            <div className="premium-card p-10 sm:p-14 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 mx-auto flex items-center justify-center text-teal-700">
                <Shield className="w-7 h-7" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-slate-900">Awaiting Stego Audio Verification</h2>
                <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                  Upload any stego WAV file on the left, or load your active session output above to verify bit-perfect
                  decryption.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

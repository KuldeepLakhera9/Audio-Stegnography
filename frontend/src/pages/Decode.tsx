import React, { useState } from 'react';
import { FileDropzone } from '../components/FileDropzone';
import { WaveformPlayer } from '../components/WaveformPlayer';
import { apiClient } from '../lib/apiClient';
import { useStegoStore } from '../store/useStegoStore';
import { EmbeddingMethod, DecodeResponse } from '../lib/types';
import {
  Shield,
  Lock,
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
} from 'lucide-react';

export const Decode: React.FC = () => {
  const { currentJobId, latestResult, lastDecodedResult, setLastDecodedResult } = useStegoStore();

  const [stegoAudio, setStegoAudio] = useState<File | null>(null);
  const [password, setPassword] = useState('StegoRLSecurePass#2026');
  const [showPassword, setShowPassword] = useState(false);
  const [method, setMethod] = useState<EmbeddingMethod>('RL_ADAPTIVE');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Helper to load stego audio directly from the latest session job
  const handleLoadLatestStego = async () => {
    if (!currentJobId) return;
    try {
      setErrorMessage(null);
      const res = await fetch(`/api/v1/embed/${currentJobId}/download/RL_ADAPTIVE`);
      if (!res.ok) throw new Error('Could not fetch stego file from active session');
      const blob = await res.blob();
      const file = new File([blob], `stego_${currentJobId}_rl.wav`, { type: 'audio/wav' });
      setStegoAudio(file);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to auto-load latest stego audio');
    }
  };

  const handleStartDecoding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stegoAudio) {
      setErrorMessage('Please provide a stego WAV audio file.');
      return;
    }
    if (!password) {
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
          'Failed to extract or decrypt stego payload. Verify the password and embedding method.'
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

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-10">
      <div>
        <h1 className="text-3xl font-bold font-display text-white tracking-tight">Stego Extraction & Decryption</h1>
        <p className="text-sm text-slate-400 mt-1">
          Recovers encrypted payloads using Inverse DWT Sub-band reconstruction and AES-256-GCM authentication
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Panel */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleStartDecoding} className="glass-card p-6 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Stego Audio File (WAV)
                </label>
                {currentJobId && (
                  <button
                    type="button"
                    onClick={handleLoadLatestStego}
                    className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Use Encoded Session WAV</span>
                  </button>
                )}
              </div>

              <FileDropzone
                accept="audio/wav,audio/x-wav,.wav"
                label="Click or drop stego WAV audio"
                subtext="Must contain StegoRL or Fixed LSB embedded data"
                iconType="audio"
                selectedFile={stegoAudio}
                onFileSelect={setStegoAudio}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                Decryption Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter secret decryption key..."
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
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                Extraction Method
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as EmbeddingMethod)}
                className="input-field font-mono text-xs cursor-pointer"
              >
                <option value="RL_ADAPTIVE">RL_ADAPTIVE (Q-Learning DWT Wavelet Sub-bands)</option>
                <option value="FIXED_LSB">FIXED_LSB (Standard Time-Domain 1-Bit LSB)</option>
              </select>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/60 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full py-3 text-sm font-semibold tracking-wide"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-dark-950 border-t-transparent rounded-full animate-spin" />
                  <span>Extracting & Decrypting...</span>
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  <span>Extract Secret Payload</span>
                </>
              )}
            </button>
          </form>

          {stegoAudio && (
            <WaveformPlayer
              file={stegoAudio}
              title="Stego Audio Preview"
              subtitle={stegoAudio.name}
              accentColor="#06b6d4"
            />
          )}
        </div>

        {/* Extracted Secret View */}
        <div className="lg:col-span-7 space-y-6">
          {lastDecodedResult ? (
            <div className="glass-card p-6 space-y-6 border-emerald-500/30 bg-emerald-950/10">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white">Payload Successfully Recovered</h3>
                    <p className="text-xs text-emerald-400/90 font-mono">100% Bit-Perfect & Authenticated</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Type</span>
                  <span className="text-xs font-semibold text-white px-2 py-0.5 rounded bg-dark-900 border border-slate-800 font-mono">
                    {lastDecodedResult.secretType}
                  </span>
                </div>
              </div>

              {/* SHA-256 Checksum Badge */}
              <div className="p-3 rounded-lg bg-dark-900/80 border border-slate-800 space-y-1">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
                  SHA-256 Plaintext Hash
                </span>
                <p className="font-mono text-xs text-cyan-300 break-all">{lastDecodedResult.sha256Checksum}</p>
              </div>

              {/* Text Payload Display */}
              {lastDecodedResult.secretType === 'TEXT' && lastDecodedResult.textPayload && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Decrypted Secret Text</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(lastDecodedResult.textPayload || '')}
                      className="text-xs text-slate-400 hover:text-white flex items-center gap-1 font-mono transition-colors"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 font-mono text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
                    {lastDecodedResult.textPayload}
                  </div>
                </div>
              )}

              {/* Image Payload Display */}
              {lastDecodedResult.secretType === 'IMAGE' && lastDecodedResult.imageBase64 && (
                <div className="space-y-3">
                  <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Decrypted Secret Image</span>
                  </span>

                  <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 text-center">
                    <img
                      src={`data:${lastDecodedResult.mimeType || 'image/png'};base64,${lastDecodedResult.imageBase64}`}
                      alt="Decrypted Stego Image"
                      className="max-h-72 max-w-full mx-auto rounded-lg shadow-xl"
                    />

                    <a
                      href={`data:${lastDecodedResult.mimeType || 'image/png'};base64,${lastDecodedResult.imageBase64}`}
                      download="decrypted_secret_image.png"
                      className="btn-secondary mt-4 text-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Recovered Image</span>
                    </a>
                  </div>
                </div>
              )}

              <p className="text-xs text-slate-400 leading-relaxed">
                The extraction algorithm verified the stego packet magic identifier, payload length, and CRC32 checksum before verifying the AES-256-GCM authentication tag, ensuring that no bits were flipped or tampered.
              </p>
            </div>
          ) : (
            <div className="glass-card p-12 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-dark-900 border border-slate-800 mx-auto flex items-center justify-center text-slate-500">
                <Shield className="w-7 h-7" />
              </div>
              <h3 className="text-base font-semibold text-white">No Decoded Payload</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Upload a stego audio WAV file or click &ldquo;Use Encoded Session WAV&rdquo; if you just generated one in the Encoder.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

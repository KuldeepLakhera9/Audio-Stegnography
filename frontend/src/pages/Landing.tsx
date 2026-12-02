import React from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  Cpu,
  Shield,
  ArrowRight,
  Activity,
  Layers,
  CheckCircle2,
  Waves,
  Sparkles,
} from 'lucide-react';
import { useStegoStore } from '../store/useStegoStore';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export const Landing: React.FC = () => {
  useDocumentTitle('Overview');
  const { currentJobId, recentJobs } = useStegoStore();
  const completedCount = recentJobs.filter((j) => j.status === 'COMPLETED').length;

  const pipelineSteps = [
    {
      step: '01',
      title: 'Acoustic Feature Framing',
      description:
        'Each 512-sample frame extracts RMS energy, ZCR, spectral centroid, flatness, and entropy, mapping into 81 discrete psychoacoustic states.',
      accent: 'bg-teal-50 text-teal-800 border-teal-200',
    },
    {
      step: '02',
      title: 'Tabular Q-Learning Policy',
      description:
        'An in-memory RL agent balances imperceptibility, throughput, and steganalysis evasion to pick 1–4 LSB depth and DWT sub-band per frame.',
      accent: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    {
      step: '03',
      title: 'Lossless Integer Haar DWT',
      description:
        'An exact integer lifting transform isolates Approximation vs Detail coefficients and embeds AES-256-GCM ciphertext with zero drift.',
      accent: 'bg-sky-50 text-sky-800 border-sky-200',
    },
    {
      step: '04',
      title: 'Bit-Perfect Reconstruction',
      description:
        'Inverse integer DWT restores compliant 16-bit PCM WAV audio, backed by CRC32 framing, SHA-256 verification, and AEAD authentication.',
      accent: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    },
  ];

  return (
    <div className="space-y-14 py-10 sm:py-14">
      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-sm text-xs font-mono font-medium text-teal-800 mb-6">
          <Sparkles className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
          <span>Integer Haar DWT • Tabular Q-Learning • AES-256-GCM</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display tracking-tight text-slate-900 leading-[1.12] text-balance">
          Adaptive Audio Steganography{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600">
            Guided by Reinforcement Learning
          </span>
        </h1>

        <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Instead of uniformly altering fixed time-domain LSBs that expose statistical footprints in quiet passages,{' '}
          <strong className="text-slate-900 font-semibold">StegoRL</strong> learns a per-clip Q-Learning policy that
          dynamically routes encrypted payloads into psychoacoustically masked wavelet sub-bands.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <Link to="/encode" className="btn-primary text-sm sm:text-base px-6 py-3">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Open Encoder Studio</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link to="/decode" className="btn-secondary text-sm sm:text-base px-6 py-3">
            <Shield className="w-4 h-4 text-teal-700" aria-hidden="true" />
            <span>Extract &amp; Verify</span>
          </Link>
          <Link to="/compare" className="btn-secondary text-sm sm:text-base px-6 py-3">
            <Layers className="w-4 h-4 text-slate-600" aria-hidden="true" />
            <span>Benchmark &amp; Attacks</span>
          </Link>
        </div>

        {currentJobId && (
          <div className="mt-7 inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 rounded-2xl bg-white border border-teal-200/90 shadow-card text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Active workspace session ready ({completedCount} recorded {completedCount === 1 ? 'run' : 'runs'})
            </span>
            <Link to="/compare" className="font-mono font-semibold text-teal-700 hover:text-teal-800 underline underline-offset-2">
              Resume Benchmark →
            </Link>
          </div>
        )}
      </section>

      {/* Pipeline Architecture Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6" aria-labelledby="pipeline-heading">
        <div className="premium-card p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-7 pb-5 border-b border-slate-100">
            <div>
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-teal-700">
                End-to-End Architecture
              </span>
              <h2 id="pipeline-heading" className="text-xl sm:text-2xl font-bold font-display text-slate-900 mt-1">
                How the Adaptive Pipeline Operates
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Zero floating-point drift from raw PCM audio through verified extraction
            </p>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {pipelineSteps.map((item) => (
              <li key={item.step} className="surface-well p-5 flex flex-col justify-between bg-slate-50/70">
                <div>
                  <span
                    className={`inline-flex items-center justify-center px-2.5 py-1 rounded-lg border font-mono font-bold text-xs mb-3.5 ${item.accent}`}
                  >
                    Stage {item.step}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6" aria-labelledby="capabilities-heading">
        <h2 id="capabilities-heading" className="visually-hidden">
          Core Platform Capabilities
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="premium-card premium-card-hover p-6">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 mb-4">
              <Shield className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Authenticated AES-256-GCM Security</h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Text and image payloads are encrypted via AES-256 in Galois/Counter Mode using PBKDF2WithHmacSHA256
              (65,536 iterations, random 16-byte salt, 12-byte IV). Any tampering triggers immediate AEAD tag rejection.
            </p>
          </article>

          <article className="premium-card premium-card-hover p-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mb-4">
              <Cpu className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Real-Time Q-Learning Adaptation</h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Trains an 81-state × 8-action tabular Q-agent directly on your uploaded cover audio in under a second,
              throttling quiet tonal frames while utilizing noisy textures for maximum stealth and throughput.
            </p>
          </article>

          <article className="premium-card premium-card-hover p-6">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 mb-4">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Steganalysis &amp; 5-Vector Attack Suite</h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Evaluates every run against a Logistic Regression steganalysis detector and benchmarks survivability under
              AWGN noise, resampling, temporal packet-loss cropping, volume scaling, and 8-bit quantization.
            </p>
          </article>
        </div>
      </section>

      {/* Workflow Quick Strip */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="premium-card p-6 bg-gradient-to-r from-white via-teal-50/40 to-emerald-50/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Waves className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Ready to run a controlled steganography experiment?</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Upload any 16-bit linear PCM WAV file to encrypt your payload and inspect every frame-level Q-Learning decision.
              </p>
            </div>
          </div>
          <Link to="/encode" className="btn-primary text-xs shrink-0">
            <span>Start New Run</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, Cpu, Shield, ArrowRight, Activity, Zap, CheckCircle2, Waves, Layers } from 'lucide-react';

export const Landing: React.FC = () => {
  return (
    <div className="space-y-16 py-8">
      {/* Hero Section */}
      <section className="relative text-center max-w-4xl mx-auto px-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-800/60 text-xs font-mono text-cyan-400 mb-6">
          <Zap className="w-3.5 h-3.5 text-cyan-400" />
          <span>B.Tech Final Year Project • Intelligent Steganography System</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold font-display tracking-tight text-white leading-tight">
          Intelligent Audio Steganography <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400">
            Using Reinforcement Learning
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Traditional audio steganography blindly replaces fixed LSBs across every sample, leaving detectable statistical footprints in quiet segments.
          <strong className="text-white font-semibold"> StegoRL</strong> trains a tabular Q-Learning agent in-memory to dynamically modulate embedding strength (1–4 LSBs) and Discrete Wavelet Transform (DWT) sub-bands based on real-time psychoacoustic masking.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link to="/encode" className="btn-primary text-base px-6 py-3">
            <Lock className="w-4 h-4" />
            <span>Launch Encoder</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
          <Link to="/decode" className="btn-secondary text-base px-6 py-3">
            <Shield className="w-4 h-4" />
            <span>Extract & Decrypt</span>
          </Link>
          <Link to="/compare" className="btn-secondary text-base px-6 py-3">
            <Layers className="w-4 h-4" />
            <span>View Benchmark</span>
          </Link>
        </div>
      </section>

      {/* Interactive System Flow Diagram */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="glass-card p-6 sm:p-8 relative">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="text-xl font-bold font-display text-white">How the RL-Adaptive Pipeline Works</h2>
            <p className="text-xs text-slate-400 mt-1">End-to-end mathematical dataflow from raw audio to bit-perfect extraction</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
            <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 text-left relative group hover:border-cyan-500/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-3 font-mono font-bold text-xs">
                01
              </div>
              <h3 className="text-sm font-semibold text-white">Acoustic Feature Extraction</h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Per-frame RMS energy, zero-crossing rate (ZCR), spectral centroid, flatness, and entropy are extracted and discretized into 81 finite states.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 text-left relative group hover:border-cyan-500/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3 font-mono font-bold text-xs">
                02
              </div>
              <h3 className="text-sm font-semibold text-white">Q-Learning Policy Optimization</h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Agent balances a multi-objective reward: maximizing psychoacoustic imperceptibility and throughput while minimizing ML detectability.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 text-left relative group hover:border-cyan-500/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center mb-3 font-mono font-bold text-xs">
                03
              </div>
              <h3 className="text-sm font-semibold text-white">Lossless DWT + LSB Modulation</h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Integer Haar lifting wavelet decomposes frame into approximation vs detail bands. AES-256 encrypted payload is embedded at optimal strength.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 text-left relative group hover:border-cyan-500/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center mb-3 font-mono font-bold text-xs">
                04
              </div>
              <h3 className="text-sm font-semibold text-white">Bit-Perfect Reconstruction</h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Inverse integer DWT reconstructs compliant 16-bit WAV audio with zero quantization loss, verified by CRC32 and SHA-256 checksums.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Advantages Pillars */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card p-6">
            <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-800/60 flex items-center justify-center text-cyan-400 mb-4">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white">AES-256-GCM Military Grade Security</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Every secret payload (text or image) is encrypted with AES-256 in Galois/Counter Mode (GCM) using PBKDF2WithHmacSHA256 key derivation with random 16-byte salt and 12-byte IV. Any tampering with stego audio triggers instant AEAD bad-tag rejection.
            </p>
          </div>

          <div className="glass-card p-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-950 border border-emerald-800/60 flex items-center justify-center text-emerald-400 mb-4">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Self-Adapting Q-Learning Engine</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              No manual thresholds or hardcoded rules. The tabular Q-Learning agent trains in under 1 second on the actual uploaded audio, learning to hide data in complex acoustic textures while protecting quiet passages.
            </p>
          </div>

          <div className="glass-card p-6">
            <div className="w-10 h-10 rounded-xl bg-indigo-950 border border-indigo-800/60 flex items-center justify-center text-indigo-400 mb-4">
              <Activity className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white">Steganalysis & Attack Survivability</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Tested against a machine-learning steganalysis classifier and simulated signal attacks: Gaussian white noise, sample-rate conversion, packet loss crops, volume scaling, and compression quantization.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

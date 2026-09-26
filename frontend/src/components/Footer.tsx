import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-900 bg-dark-950 py-8 px-4 sm:px-6 lg:px-8 mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div>
          <p className="font-medium text-slate-400">
            Intelligent Audio Steganography Using Reinforcement Learning
          </p>
          <p className="mt-0.5">B.Tech Final Year Capstone Project • Production Ready Implementation</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="px-2 py-0.5 rounded bg-dark-900 border border-slate-800 text-slate-400">Java 21</span>
          <span className="px-2 py-0.5 rounded bg-dark-900 border border-slate-800 text-slate-400">Spring Boot 3.4</span>
          <span className="px-2 py-0.5 rounded bg-dark-900 border border-slate-800 text-slate-400">Tabular Q-Learning</span>
          <span className="px-2 py-0.5 rounded bg-dark-900 border border-slate-800 text-slate-400">Haar DWT</span>
          <span className="px-2 py-0.5 rounded bg-dark-900 border border-slate-800 text-slate-400">AES-256-GCM</span>
          <span className="px-2 py-0.5 rounded bg-dark-900 border border-slate-800 text-cyan-400">MySQL 8 / Flyway</span>
        </div>
      </div>
    </footer>
  );
};

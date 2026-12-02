import React from 'react';

export const Footer: React.FC = () => {
  const stackBadges = [
    'Java 21',
    'Spring Boot 3.4',
    'Tabular Q-Learning',
    'Integer Haar DWT',
    'AES-256-GCM',
    'MySQL 8 / Flyway',
  ];

  return (
    <footer className="border-t border-slate-200/90 bg-white py-7 px-4 sm:px-6 lg:px-8 mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-slate-600">
        <div>
          <p className="font-semibold text-slate-900">
            StegoRL — Adaptive Audio Steganography &amp; Cryptographic Telemetry
          </p>
          <p className="mt-0.5 text-slate-500">
            Psychoacoustic Reinforcement Learning • Lossless Integer Wavelet Sub-Band Modulation
          </p>
        </div>

        <ul className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]" aria-label="Technology stack">
          {stackBadges.map((item) => (
            <li
              key={item}
              className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200/80 text-slate-700"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
};

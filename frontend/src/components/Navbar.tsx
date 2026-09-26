import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Radio, Shield, Cpu, Activity, Lock, Layers } from 'lucide-react';
import { apiClient } from '../lib/apiClient';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const [backendUp, setBackendUp] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    apiClient.getHealth()
      .then((res) => {
        if (mounted) setBackendUp(res.status === 'UP');
      })
      .catch(() => {
        if (mounted) setBackendUp(false);
      });

    const interval = setInterval(() => {
      apiClient.getHealth()
        .then((res) => {
          if (mounted) setBackendUp(res.status === 'UP');
        })
        .catch(() => {
          if (mounted) setBackendUp(false);
        });
    }, 15000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const navLinks = [
    { path: '/', label: 'Overview' },
    { path: '/encode', label: 'Encode', icon: Lock },
    { path: '/decode', label: 'Decode', icon: Shield },
    { path: '/compare', label: 'Benchmark', icon: Layers },
    { path: '/insights', label: 'RL Insights', icon: Cpu },
  ];

  return (
    <header className="sticky top-0 z-50 bg-dark-950/80 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-emerald-500 p-[1px] shadow-lg shadow-cyan-500/20">
            <div className="w-full h-full bg-dark-950 rounded-[11px] flex items-center justify-center group-hover:bg-dark-900 transition-colors">
              <Radio className="w-5 h-5 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-lg tracking-tight text-white">StegoRL</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-800/50">
                DWT+Q-LEARN
              </span>
            </div>
            <p className="text-[11px] text-slate-400 -mt-0.5">Adaptive Audio Steganography</p>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            const Icon = link.icon;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-dark-800/60'
                }`}
              >
                {Icon && <Icon className="w-4 h-4 opacity-75" />}
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-dark-900 border border-slate-800 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                backendUp === true
                  ? 'bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400'
                  : backendUp === false
                  ? 'bg-rose-500'
                  : 'bg-amber-400'
              }`}
            />
            <span className="text-slate-400 font-mono text-[11px]">
              {backendUp === true ? 'Backend 200 OK' : backendUp === false ? 'Offline' : 'Connecting...'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Radio, Shield, Cpu, Lock, Layers, Menu, X, CheckCircle2, WifiOff, Loader2 } from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import { useStegoStore } from '../store/useStegoStore';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const [backendUp, setBackendUp] = useState<boolean | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentJobId, refreshJobs } = useStegoStore();

  useEffect(() => {
    let mounted = true;
    const checkHealth = () => {
      apiClient
        .getHealth()
        .then((res) => {
          if (mounted) {
            const isUp = res.status === 'UP';
            setBackendUp(isUp);
          }
        })
        .catch(() => {
          if (mounted) setBackendUp(false);
        });
    };

    checkHealth();
    refreshJobs();
    const interval = setInterval(checkHealth, 15000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [refreshJobs]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const navLinks = [
    { path: '/', label: 'Overview' },
    { path: '/encode', label: 'Encode', icon: Lock },
    { path: '/decode', label: 'Decode', icon: Shield },
    { path: '/compare', label: 'Benchmark', icon: Layers },
    { path: '/insights', label: 'RL Insights', icon: Cpu },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-700 to-emerald-600 flex items-center justify-center shadow-sm shadow-teal-900/15 group-hover:from-teal-800 group-hover:to-emerald-700 transition-colors">
            <Radio className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base tracking-tight text-slate-900">StegoRL</span>
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200/80">
                DWT + Q-RL
              </span>
            </div>
            <p className="text-[11px] text-slate-500 -mt-0.5 hidden sm:block">Adaptive Audio Steganography</p>
          </div>
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            const Icon = link.icon;
            return (
              <Link
                key={link.path}
                to={link.path}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-teal-50 text-teal-800 border border-teal-200/90 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent'
                }`}
              >
                {Icon && (
                  <Icon
                    className={`w-4 h-4 ${isActive ? 'text-teal-700' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                )}
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {currentJobId && (
            <Link
              to="/compare"
              title={`Active session job: ${currentJobId}`}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-[11px] font-mono text-slate-700 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-teal-600" aria-hidden="true" />
              <span>Job {currentJobId.slice(0, 6)}</span>
            </Link>
          )}

          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono font-medium ${
              backendUp === true
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : backendUp === false
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            {backendUp === true ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            ) : backendUp === false ? (
              <WifiOff className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
            ) : (
              <Loader2 className="w-3.5 h-3.5 text-amber-600 animate-spin" aria-hidden="true" />
            )}
            <span>
              {backendUp === true ? 'Engine Ready' : backendUp === false ? 'Engine Offline' : 'Connecting'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile"
          className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-elevated"
        >
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            const Icon = link.icon;
            return (
              <Link
                key={link.path}
                to={link.path}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  isActive
                    ? 'bg-teal-50 text-teal-800 border border-teal-200 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {Icon && <Icon className="w-4 h-4 opacity-80" aria-hidden="true" />}
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
};

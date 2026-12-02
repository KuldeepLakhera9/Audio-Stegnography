import React, { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStegoStore } from '../store/useStegoStore';
import { apiClient } from '../lib/apiClient';
import { JobSwitcherBar } from '../components/JobSwitcherBar';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from 'recharts';
import {
  ShieldAlert,
  TrendingUp,
  Download,
  Lock,
  AlertCircle,
  CheckCircle2,
  Layers,
} from 'lucide-react';

export const Compare: React.FC = () => {
  useDocumentTitle('Benchmark & Attacks');
  const tableCaptionId = useId();
  const { currentJobId, latestResult, attacksByJobId, setAttacksForJob, refreshJobs } = useStegoStore();

  const [isRunningAttacks, setIsRunningAttacks] = useState(false);
  const [attackError, setAttackError] = useState<string | null>(null);

  const persistedAttacks = currentJobId ? attacksByJobId[currentJobId] : undefined;

  useEffect(() => {
    if (currentJobId && !persistedAttacks) {
      apiClient
        .getAttacks(currentJobId)
        .then((res) => {
          if (res.attacks && res.attacks.length > 0) {
            setAttacksForJob(currentJobId, res.attacks);
          }
        })
        .catch(() => {});
    }
  }, [currentJobId, persistedAttacks, setAttacksForJob]);

  const handleRunAttacks = async () => {
    if (!currentJobId) return;
    setIsRunningAttacks(true);
    setAttackError(null);
    try {
      const res = await apiClient.runAttacks(currentJobId);
      setAttacksForJob(currentJobId, res.attacks);
      refreshJobs();
    } catch (err: any) {
      setAttackError(err.response?.data?.message || err.message || 'Failed to run attack simulations.');
    } finally {
      setIsRunningAttacks(false);
    }
  };

  const handleExportReport = () => {
    if (!latestResult) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      job: latestResult,
      attacks: persistedAttacks || [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stegorl_benchmark_${latestResult.jobId.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isLiveJob = Boolean(currentJobId && latestResult && latestResult.jobId === currentJobId);
  const rlResult = isLiveJob ? latestResult?.results?.find((r) => r.method === 'RL_ADAPTIVE') : undefined;
  const fixedResult = isLiveJob ? latestResult?.results?.find((r) => r.method === 'FIXED_LSB') : undefined;

  const qualityChartData = isLiveJob
    ? [
        {
          metric: 'PSNR (dB)',
          ...(rlResult ? { 'RL Adaptive': Number(rlResult.psnr.toFixed(2)) } : {}),
          ...(fixedResult ? { 'Fixed LSB': Number(fixedResult.psnr.toFixed(2)) } : {}),
        },
        {
          metric: 'SNR (dB)',
          ...(rlResult ? { 'RL Adaptive': Number(rlResult.snr.toFixed(2)) } : {}),
          ...(fixedResult ? { 'Fixed LSB': Number(fixedResult.snr.toFixed(2)) } : {}),
        },
      ]
    : [];

  const securityChartData = isLiveJob
    ? [
        {
          metric: 'Stealth Score',
          ...(rlResult ? { 'RL Adaptive': Math.round((1.0 - rlResult.steganalysisScore) * 1000) / 10 } : {}),
          ...(fixedResult ? { 'Fixed LSB': Math.round((1.0 - fixedResult.steganalysisScore) * 1000) / 10 } : {}),
        },
      ]
    : [];

  const capacityChartData = isLiveJob
    ? [
        {
          metric: 'Channel Capacity',
          ...(rlResult ? { 'RL Adaptive': Math.round(rlResult.capacityBitsPerSec) } : {}),
          ...(fixedResult ? { 'Fixed LSB': Math.round(fixedResult.capacityBitsPerSec) } : {}),
        },
      ]
    : [];

  const displayAttacks = persistedAttacks || [];

  const getChannelModelDescription = (name: string) => {
    if (name.includes('Noise')) return 'AWGN Gaussian floor (σ = 12) on 16-bit PCM';
    if (name.includes('Resample')) return '44.1 kHz → 22.05 kHz → 44.1 kHz decimation';
    if (name.includes('Crop')) return '3% temporal sample packet-loss zeroing';
    if (name.includes('Volume')) return '10% linear amplitude attenuation (0.90×)';
    return '8-bit uniform PCM bit-depth quantization';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-teal-700">
            Comparative Telemetry &amp; Channel Stress Tests
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight mt-0.5">
            Benchmark &amp; Attack Simulation
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Empirical comparison between RL-Adaptive Integer DWT and Fixed 1-Bit Time-Domain LSB
          </p>
        </div>

        {isLiveJob && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={handleExportReport} className="btn-secondary text-xs px-3.5 py-2 min-h-[38px]">
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export JSON Report</span>
            </button>

            <button
              type="button"
              onClick={handleRunAttacks}
              disabled={isRunningAttacks}
              className="btn-primary text-xs px-4 py-2 min-h-[38px]"
            >
              {isRunningAttacks ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                  <span>Simulating 5 Attacks...</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                  <span>{persistedAttacks ? 'Re-Run 5-Vector Attack Suite' : 'Execute 5-Vector Attack Suite'}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      <JobSwitcherBar />

      {!isLiveJob && (
        <div className="premium-card p-10 text-center space-y-4 bg-white border-slate-200">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-teal-700 mx-auto flex items-center justify-center">
            <Layers className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900">No Active Embedding Run Selected</h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Run an embedding job in the Encoder Studio or select a completed session above to inspect live PSNR,
              steganalysis resistance, and 5-vector channel attack survivability.
            </p>
          </div>
          <Link to="/encode" className="btn-primary text-xs px-4 py-2.5 inline-flex">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Encoder Studio</span>
          </Link>
        </div>
      )}

      {attackError && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{attackError}</span>
        </div>
      )}

      {isLiveJob && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="premium-card p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Audio Imperceptibility (PSNR / SNR)</h3>
                <p className="text-xs text-slate-500">Higher decibels indicate lower perceptual distortion</p>
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%" minWidth={100} minHeight={200}>
                  <BarChart data={qualityChartData} margin={{ top: 12, right: 10, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="metric" tick={{ fill: '#475569', fontSize: 11 }} axisLine={{ stroke: '#cbd5e1' }} />
                    <YAxis unit=" dB" tick={{ fill: '#475569', fontSize: 11 }} domain={[0, 'auto']} axisLine={{ stroke: '#cbd5e1' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#cbd5e1',
                        borderRadius: '10px',
                        boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    {rlResult && <Bar dataKey="RL Adaptive" fill="#0f766e" radius={[6, 6, 0, 0]} />}
                    {fixedResult && <Bar dataKey="Fixed LSB" fill="#d97706" radius={[6, 6, 0, 0]} />}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="premium-card p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Steganalysis Resistance (%)</h3>
                <p className="text-xs text-slate-500">Higher score indicates lower ML classifier detectability</p>
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%" minWidth={100} minHeight={200}>
                  <BarChart data={securityChartData} margin={{ top: 12, right: 10, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="metric" tick={{ fill: '#475569', fontSize: 11 }} axisLine={{ stroke: '#cbd5e1' }} />
                    <YAxis unit="%" tick={{ fill: '#475569', fontSize: 11 }} domain={[0, 100]} axisLine={{ stroke: '#cbd5e1' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#cbd5e1',
                        borderRadius: '10px',
                        boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    {rlResult && <Bar dataKey="RL Adaptive" fill="#059669" radius={[6, 6, 0, 0]} />}
                    {fixedResult && <Bar dataKey="Fixed LSB" fill="#d97706" radius={[6, 6, 0, 0]} />}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="premium-card p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Channel Capacity (bps)</h3>
                <p className="text-xs text-slate-500">Effective bit capacity across learned DWT depths</p>
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%" minWidth={100} minHeight={200}>
                  <BarChart data={capacityChartData} margin={{ top: 12, right: 10, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="metric" tick={{ fill: '#475569', fontSize: 11 }} axisLine={{ stroke: '#cbd5e1' }} />
                    <YAxis tick={{ fill: '#475569', fontSize: 11 }} axisLine={{ stroke: '#cbd5e1' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#cbd5e1',
                        borderRadius: '10px',
                        boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                        fontSize: '12px',
                      }}
                      formatter={(val: number) => [`${val.toLocaleString()} bps`]}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    {rlResult && <Bar dataKey="RL Adaptive" fill="#0284c7" radius={[6, 6, 0, 0]} />}
                    {fixedResult && <Bar dataKey="Fixed LSB" fill="#d97706" radius={[6, 6, 0, 0]} />}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Signal Attack Evaluation Table */}
          <div className="premium-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 id={tableCaptionId} className="text-base font-bold text-slate-900">
                    Signal Attack Robustness Evaluation
                  </h2>
                  {persistedAttacks && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-mono font-semibold">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      Measured on Active Job
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bit Error Rate (BER) measured directly in each method&apos;s embedding domain after active channel distortion.
                </p>
              </div>

              {!persistedAttacks && (
                <button
                  type="button"
                  onClick={handleRunAttacks}
                  disabled={isRunningAttacks}
                  className="btn-primary text-xs px-3.5 py-2 min-h-[36px] shrink-0"
                >
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isRunningAttacks ? 'Running...' : 'Run Attack Suite Now'}</span>
                </button>
              )}
            </div>

            {displayAttacks.length > 0 ? (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby={tableCaptionId}
                className="table-wrapper rounded-xl border border-slate-200"
              >
                <table className="attack-table text-left text-xs">
                  <caption className="visually-hidden">
                    Bit Error Rate comparison across five simulated audio channel attacks
                  </caption>
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600 font-mono uppercase text-[10px]">
                      <th scope="col" className="py-3 px-4">Attack Vector</th>
                      <th scope="col" className="py-3 px-4">Channel Distortion Model</th>
                      <th scope="col" className="py-3 px-4">RL-Adaptive BER</th>
                      <th scope="col" className="py-3 px-4">Fixed LSB BER</th>
                      <th scope="col" className="py-3 px-4 text-right">Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {displayAttacks.map((row) => {
                      const rlBer = row.rlAdaptiveBer;
                      const fixedBer = row.fixedLsbBer;
                      const delta =
                        rlBer !== null && fixedBer !== null ? ((fixedBer - rlBer) * 100).toFixed(1) : null;

                      return (
                        <tr key={row.attackName} className="hover:bg-slate-50/90 transition-colors">
                          <th scope="row" className="py-3.5 px-4 font-sans font-semibold text-slate-900">
                            {row.attackName}
                          </th>
                          <td data-label="Channel Model" className="py-3.5 px-4 text-slate-600 font-sans text-xs">
                            {getChannelModelDescription(row.attackName)}
                          </td>
                          <td data-label="RL-Adaptive BER" className="py-3.5 px-4 font-mono tabular-nums">
                            {rlBer !== null ? (
                              <span className="text-teal-800 font-semibold">{(rlBer * 100).toFixed(2)}%</span>
                            ) : (
                              <span className="text-slate-400">Not run</span>
                            )}
                          </td>
                          <td data-label="Fixed LSB BER" className="py-3.5 px-4 font-mono tabular-nums">
                            {fixedBer !== null ? (
                              <span className="text-amber-800 font-semibold">{(fixedBer * 100).toFixed(2)}%</span>
                            ) : (
                              <span className="text-slate-400">Not run</span>
                            )}
                          </td>
                          <td data-label="Delta" className="py-3.5 px-4 text-right font-mono">
                            {delta !== null ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold tabular-nums ${
                                  Number(delta) >= 0
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                <TrendingUp className="w-3 h-3" aria-hidden="true" />
                                <span>
                                  {Number(delta) >= 0 ? `+${delta}%` : `${delta}%`} robustness
                                </span>
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">Single-method run</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="surface-well p-8 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-800">Attack Suite Not Executed Yet</p>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Click <strong>Run Attack Suite Now</strong> above to apply AWGN noise, resampling, cropping, volume
                  scaling, and 8-bit quantization against this job&apos;s generated WAV files.
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStegoStore } from '../store/useStegoStore';
import { apiClient } from '../lib/apiClient';
import { FeatureImportanceChart } from '../components/FeatureImportanceChart';
import { StrengthTimelineStrip } from '../components/StrengthTimelineStrip';
import { JobSwitcherBar } from '../components/JobSwitcherBar';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import {
  BarChart3,
  Lightbulb,
  Lock,
  Cpu,
  CheckCircle2,
  Brain,
} from 'lucide-react';

export const Insights: React.FC = () => {
  useDocumentTitle('RL Insights');
  const { currentJobId, latestResult, explainabilityByJobId, setExplainabilityForJob } = useStegoStore();
  const [loading, setLoading] = useState(false);

  const cachedExplainability = currentJobId ? explainabilityByJobId[currentJobId] : undefined;

  useEffect(() => {
    if (currentJobId && !cachedExplainability) {
      setLoading(true);
      apiClient
        .getExplainability(currentJobId)
        .then((res) => setExplainabilityForJob(currentJobId, res))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [currentJobId, cachedExplainability, setExplainabilityForJob]);

  const isLiveJob = Boolean(currentJobId && latestResult && latestResult.jobId === currentJobId);
  const explainability = isLiveJob ? cachedExplainability || null : null;

  const actionBreakdown = useMemo(() => {
    const actions = latestResult?.frameActions;
    if (!actions || actions.length === 0) return null;

    const counts: Record<number, { detail: number; approx: number }> = {
      1: { detail: 0, approx: 0 },
      2: { detail: 0, approx: 0 },
      3: { detail: 0, approx: 0 },
      4: { detail: 0, approx: 0 },
    };

    for (const fa of actions) {
      const bucket = counts[fa.chosenStrength] || counts[1];
      if (fa.chosenBand === 'DETAIL') bucket.detail += 1;
      else bucket.approx += 1;
    }

    return [1, 2, 3, 4].map((strength) => {
      const total = counts[strength].detail + counts[strength].approx;
      const pct = (total / actions.length) * 100;
      return {
        strength,
        detail: counts[strength].detail,
        approx: counts[strength].approx,
        total,
        pct,
      };
    });
  }, [latestResult]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-teal-700">
          Explainable Reinforcement Learning
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight mt-0.5">
          RL Policy &amp; Steganalysis Insights
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Inspect how the Q-Learning policy adapts bit depth and DWT sub-bands across acoustic frame dynamics
        </p>
      </div>

      <JobSwitcherBar />

      {!explainability && !loading && (
        <div className="premium-card p-10 text-center space-y-4 bg-white">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-teal-700 mx-auto flex items-center justify-center">
            <Brain className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900">No Active Embedding Session Loaded</h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Execute an embedding run in the Encoder Studio or select a completed session above to inspect real
              per-frame Q-values, classifier weights, and policy distribution.
            </p>
          </div>
          <Link to="/encode" className="btn-primary text-xs px-4 py-2.5 inline-flex">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Encoder Studio</span>
          </Link>
        </div>
      )}

      {explainability && (
        <>
          {explainability.policyDistribution && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="premium-card p-4 sm:p-5">
                <span className="text-[11px] font-mono font-semibold uppercase text-slate-500 block">
                  DWT Detail Allocation
                </span>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span className="text-2xl font-bold font-display text-teal-700 tabular-nums">
                    {explainability.policyDistribution.percentDetailBand}%
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">High-frequency psychoacoustic masking</p>
              </div>

              <div className="premium-card p-4 sm:p-5">
                <span className="text-[11px] font-mono font-semibold uppercase text-slate-500 block">
                  DWT Approx Allocation
                </span>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span className="text-2xl font-bold font-display text-indigo-700 tabular-nums">
                    {explainability.policyDistribution.percentApproxBand}%
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">Low-frequency structural preservation</p>
              </div>

              <div className="premium-card p-4 sm:p-5">
                <span className="text-[11px] font-mono font-semibold uppercase text-slate-500 block">
                  Quiet Frame Strength
                </span>
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-2xl font-bold font-display text-emerald-700">
                    {explainability.policyDistribution.avgStrengthQuietFrames !== null
                      ? explainability.policyDistribution.avgStrengthQuietFrames
                      : '—'}
                  </span>
                  {explainability.policyDistribution.avgStrengthQuietFrames !== null && (
                    <span className="text-xs font-mono text-slate-500">LSBs</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {explainability.policyDistribution.avgStrengthQuietFrames !== null
                    ? 'Conservative rate in low-energy frames'
                    : 'No low-energy frames in clip'}
                </p>
              </div>

              <div className="premium-card p-4 sm:p-5">
                <span className="text-[11px] font-mono font-semibold uppercase text-slate-500 block">
                  Active Frame Strength
                </span>
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-2xl font-bold font-display text-amber-700">
                    {explainability.policyDistribution.avgStrengthNoisyFrames !== null
                      ? explainability.policyDistribution.avgStrengthNoisyFrames
                      : '—'}
                  </span>
                  {explainability.policyDistribution.avgStrengthNoisyFrames !== null && (
                    <span className="text-xs font-mono text-slate-500">LSBs</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {explainability.policyDistribution.avgStrengthNoisyFrames !== null
                    ? 'Higher capacity in masked segments'
                    : 'No high-energy frames in clip'}
                </p>
              </div>
            </div>
          )}

          {actionBreakdown && explainability.policyDistribution && (
            <div className="premium-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-teal-700" aria-hidden="true" />
                    <span>Q-Policy Action Selection Breakdown</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Distribution of chosen bit-depth actions (1–4 LSBs) across {latestResult?.frameActions.length} frames
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 tabular-nums">
                  Avg Strength: {explainability.policyDistribution.overallAvgStrength} LSBs
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {actionBreakdown.map((item) => (
                  <div key={item.strength} className="surface-well p-3.5 space-y-2 tabular-nums">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-slate-900">{item.strength}-LSB Depth</span>
                      <span className="font-mono font-semibold text-teal-800">{item.pct.toFixed(1)}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden flex">
                      <div
                        className="bg-teal-600 h-full"
                        style={{ width: `${item.total > 0 ? (item.detail / item.total) * item.pct : 0}%` }}
                        title={`Detail: ${item.detail} frames`}
                      />
                      <div
                        className="bg-indigo-600 h-full"
                        style={{ width: `${item.total > 0 ? (item.approx / item.total) * item.pct : 0}%` }}
                        title={`Approx: ${item.approx} frames`}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] font-mono text-slate-500">
                      <span>Detail: {item.detail}</span>
                      <span>Approx: {item.approx}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 premium-card p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  <span>Steganalysis Feature Importance</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Normalized discrimination weights from the Logistic Regression classifier
                </p>
              </div>

              <FeatureImportanceChart importances={explainability.featureImportances} />

              <div className="surface-well p-3.5 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-900">Why These Features Matter</p>
                <p>
                  <strong className="text-teal-800">Adjacent Difference Variance</strong> and{' '}
                  <strong className="text-emerald-800">LSB Entropy</strong> dominate statistical steganalysis. Throttling
                  quiet frames keeps entropy close to natural signal distributions.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 premium-card p-5 sm:p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                    <Lightbulb className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Agent Strategy Audit</h2>
                    <p className="text-xs text-slate-500">Automated diagnostics generated from classifier telemetry</p>
                  </div>
                </div>

                <div className="surface-well p-4 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap font-sans">
                  {explainability.naturalLanguageSummary}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 tabular-nums">
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <span className="text-[10px] uppercase font-mono font-semibold text-emerald-900 block">
                    RL Resistance
                  </span>
                  {explainability.rlResistanceScore !== null && explainability.rlSteganalysisScore !== null ? (
                    <>
                      <div className="flex items-center gap-1.5 mt-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                        <span className="text-xl font-bold font-display text-emerald-800">
                          {explainability.rlResistanceScore}%
                        </span>
                      </div>
                      <span className="text-[11px] text-emerald-700 block mt-0.5">
                        Detectability: {explainability.rlSteganalysisScore.toFixed(3)}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-slate-500 block mt-2">Not included in this run</span>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                  <span className="text-[10px] uppercase font-mono font-semibold text-amber-900 block">
                    Fixed Baseline Resistance
                  </span>
                  {explainability.fixedResistanceScore !== null && explainability.fixedSteganalysisScore !== null ? (
                    <>
                      <span className="text-xl font-bold font-display text-amber-800 block mt-1">
                        {explainability.fixedResistanceScore}%
                      </span>
                      <span className="text-[11px] text-amber-800 block mt-0.5">
                        Detectability: {explainability.fixedSteganalysisScore.toFixed(3)}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-slate-500 block mt-2">Not included in this run</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {latestResult && latestResult.frameActions && latestResult.frameActions.length > 0 && (
            <StrengthTimelineStrip frameActions={latestResult.frameActions} />
          )}
        </>
      )}
    </div>
  );
};

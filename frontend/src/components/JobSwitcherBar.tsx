import React, { useId } from 'react';
import { useStegoStore } from '../store/useStegoStore';
import { Clock, Trash2, RefreshCw, PlusCircle, FileAudio } from 'lucide-react';
import { Link } from 'react-router-dom';

interface JobSwitcherBarProps {
  showNewButton?: boolean;
}

export const JobSwitcherBar: React.FC<JobSwitcherBarProps> = ({ showNewButton = true }) => {
  const selectId = useId();
  const {
    recentJobs,
    currentJobId,
    jobsLoading,
    contextLoading,
    selectAndLoadJob,
    refreshJobs,
    deleteJob,
  } = useStegoStore();

  const completedJobs = recentJobs.filter((j) => j.status === 'COMPLETED');
  if (completedJobs.length === 0 && !jobsLoading) {
    return null;
  }

  const activeSummary = completedJobs.find((j) => j.jobId === currentJobId);

  return (
    <div className="premium-card p-3.5 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white/95">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
          <FileAudio className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <label htmlFor={selectId} className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Active Embedding Session
          </label>
          <div className="flex items-center gap-2 mt-0.5">
            <select
              id={selectId}
              value={currentJobId || ''}
              disabled={contextLoading}
              onChange={(e) => {
                if (e.target.value) selectAndLoadJob(e.target.value);
              }}
              className="w-full max-w-md bg-transparent text-sm font-semibold text-slate-900 border-0 p-0 focus:ring-0 cursor-pointer truncate"
            >
              {!currentJobId && <option value="">Select a completed embedding run...</option>}
              {completedJobs.map((job) => (
                <option key={job.jobId} value={job.jobId}>
                  {job.coverAudioFilename} • {job.secretType}
                  {job.rlPsnr ? ` • ${job.rlPsnr.toFixed(1)} dB` : ''} ({job.jobId.slice(0, 8)})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {activeSummary && (
          <div className="hidden xl:flex items-center gap-2 text-[11px] font-mono text-slate-600 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>{activeSummary.coverDurationSeconds?.toFixed(1) ?? '—'}s</span>
            <span>•</span>
            <span>{activeSummary.sampleRate ? `${(activeSummary.sampleRate / 1000).toFixed(1)} kHz` : '—'}</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => refreshJobs()}
          disabled={jobsLoading}
          aria-label="Refresh job history"
          className="btn-subtle px-2.5 py-1.5 min-h-[34px]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${jobsLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span className="hidden sm:inline">Refresh</span>
        </button>

        {currentJobId && (
          <button
            type="button"
            onClick={() => deleteJob(currentJobId)}
            aria-label="Delete selected embedding job"
            className="btn-subtle px-2.5 py-1.5 min-h-[34px] text-rose-700 hover:bg-rose-50 hover:text-rose-800"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        )}

        {showNewButton && (
          <Link to="/encode" className="btn-primary px-3 py-1.5 min-h-[34px] text-xs rounded-lg">
            <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Run</span>
          </Link>
        )}
      </div>
    </div>
  );
};

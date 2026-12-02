import { create } from 'zustand';
import { apiClient } from '../lib/apiClient';
import {
  AttackMetricRow,
  DecodeResponse,
  EmbeddingJobResult,
  ExplainabilityResponse,
  JobSummary,
  StagedDecodeTransfer,
} from '../lib/types';

const STORAGE_KEY = 'stegorl_current_job_id';

function readStoredJobId(): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeStoredJobId(id: string | null) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (id) window.localStorage.setItem(STORAGE_KEY, id);
      else window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

interface StegoState {
  currentJobId: string | null;
  latestResult: EmbeddingJobResult | null;
  recentJobs: JobSummary[];
  jobsLoading: boolean;
  contextLoading: boolean;
  lastDecodedResult: DecodeResponse | null;
  attacksByJobId: Record<string, AttackMetricRow[]>;
  explainabilityByJobId: Record<string, ExplainabilityResponse>;
  coverFileByJobId: Record<string, File>;
  stagedDecode: StagedDecodeTransfer | null;
  lastUsedPassword: string | null;

  setCurrentJobId: (id: string | null) => void;
  setLatestResult: (result: EmbeddingJobResult | null) => void;
  setLastDecodedResult: (result: DecodeResponse | null) => void;
  setCoverFileForJob: (jobId: string, file: File) => void;
  setAttacksForJob: (jobId: string, attacks: AttackMetricRow[]) => void;
  setExplainabilityForJob: (jobId: string, data: ExplainabilityResponse) => void;
  setStagedDecode: (transfer: StagedDecodeTransfer | null) => void;
  setLastUsedPassword: (password: string | null) => void;

  refreshJobs: () => Promise<JobSummary[]>;
  selectAndLoadJob: (jobId: string) => Promise<void>;
  deleteJob: (jobId: string) => Promise<void>;
  clearSession: () => void;
}

export const useStegoStore = create<StegoState>((set, get) => ({
  currentJobId: readStoredJobId(),
  latestResult: null,
  recentJobs: [],
  jobsLoading: false,
  contextLoading: false,
  lastDecodedResult: null,
  attacksByJobId: {},
  explainabilityByJobId: {},
  coverFileByJobId: {},
  stagedDecode: null,
  lastUsedPassword: null,

  setCurrentJobId: (id) => {
    writeStoredJobId(id);
    set({ currentJobId: id });
  },

  setLatestResult: (result) => {
    if (result?.jobId) {
      writeStoredJobId(result.jobId);
    }
    set({ latestResult: result, currentJobId: result?.jobId ?? get().currentJobId });
  },

  setLastDecodedResult: (result) => set({ lastDecodedResult: result }),

  setCoverFileForJob: (jobId, file) =>
    set((state) => ({
      coverFileByJobId: { ...state.coverFileByJobId, [jobId]: file },
    })),

  setAttacksForJob: (jobId, attacks) =>
    set((state) => ({
      attacksByJobId: { ...state.attacksByJobId, [jobId]: attacks },
    })),

  setExplainabilityForJob: (jobId, data) =>
    set((state) => ({
      explainabilityByJobId: { ...state.explainabilityByJobId, [jobId]: data },
    })),

  setStagedDecode: (transfer) => set({ stagedDecode: transfer }),

  setLastUsedPassword: (password) => set({ lastUsedPassword: password }),

  refreshJobs: async () => {
    set({ jobsLoading: true });
    try {
      const jobs = await apiClient.listJobs();
      set({ recentJobs: jobs, jobsLoading: false });

      const currentId = get().currentJobId;
      if (currentId && !jobs.some((j) => j.jobId === currentId)) {
        // Stored job no longer exists on server
        writeStoredJobId(null);
        set({ currentJobId: null, latestResult: null });
      }
      return jobs;
    } catch {
      set({ jobsLoading: false });
      return get().recentJobs;
    }
  },

  selectAndLoadJob: async (jobId: string) => {
    writeStoredJobId(jobId);
    set({ currentJobId: jobId, contextLoading: true });
    try {
      const [result, attacksRes, explainRes] = await Promise.all([
        apiClient.getJobResult(jobId),
        apiClient.getAttacks(jobId).catch(() => null),
        apiClient.getExplainability(jobId).catch(() => null),
      ]);

      set((state) => ({
        latestResult: result,
        contextLoading: false,
        attacksByJobId:
          attacksRes && attacksRes.attacks.length > 0
            ? { ...state.attacksByJobId, [jobId]: attacksRes.attacks }
            : state.attacksByJobId,
        explainabilityByJobId: explainRes
          ? { ...state.explainabilityByJobId, [jobId]: explainRes }
          : state.explainabilityByJobId,
      }));
    } catch {
      set({ contextLoading: false });
    }
  },

  deleteJob: async (jobId: string) => {
    await apiClient.deleteJob(jobId);
    set((state) => {
      const nextJobs = state.recentJobs.filter((j) => j.jobId !== jobId);
      const isCurrent = state.currentJobId === jobId;
      const nextCurrentId = isCurrent ? nextJobs[0]?.jobId ?? null : state.currentJobId;
      if (isCurrent) {
        writeStoredJobId(nextCurrentId);
      }
      const nextAttacks = { ...state.attacksByJobId };
      delete nextAttacks[jobId];
      const nextExplain = { ...state.explainabilityByJobId };
      delete nextExplain[jobId];
      const nextCover = { ...state.coverFileByJobId };
      delete nextCover[jobId];

      return {
        recentJobs: nextJobs,
        currentJobId: nextCurrentId,
        latestResult: isCurrent ? null : state.latestResult,
        attacksByJobId: nextAttacks,
        explainabilityByJobId: nextExplain,
        coverFileByJobId: nextCover,
      };
    });

    const nextId = get().currentJobId;
    if (nextId && get().latestResult?.jobId !== nextId) {
      await get().selectAndLoadJob(nextId);
    }
  },

  clearSession: () => {
    writeStoredJobId(null);
    set({
      currentJobId: null,
      latestResult: null,
      lastDecodedResult: null,
      stagedDecode: null,
      lastUsedPassword: null,
    });
  },
}));

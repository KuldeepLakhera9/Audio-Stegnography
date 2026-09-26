import { create } from 'zustand';
import { EmbeddingJobResult, DecodeResponse } from '../lib/types';

interface StegoState {
  currentJobId: string | null;
  latestResult: EmbeddingJobResult | null;
  lastDecodedResult: DecodeResponse | null;
  setCurrentJobId: (id: string | null) => void;
  setLatestResult: (result: EmbeddingJobResult | null) => void;
  setLastDecodedResult: (result: DecodeResponse | null) => void;
  clearSession: () => void;
}

export const useStegoStore = create<StegoState>((set) => ({
  currentJobId: null,
  latestResult: null,
  lastDecodedResult: null,
  setCurrentJobId: (id) => set({ currentJobId: id }),
  setLatestResult: (result) => set({ latestResult: result }),
  setLastDecodedResult: (result) => set({ lastDecodedResult: result }),
  clearSession: () => set({ currentJobId: null, latestResult: null, lastDecodedResult: null }),
}));

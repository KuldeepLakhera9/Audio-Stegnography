import axios from 'axios';
import {
  EmbedJobInitResponse,
  JobStatusResponse,
  EmbeddingJobResult,
  JobSummary,
  DecodeResponse,
  AttackComparisonResponse,
  ExplainabilityResponse,
} from './types';

const API_BASE = import.meta.env.VITE_API_URL || '';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
});

export const apiClient = {
  getAudioDownloadUrl(jobId: string, method: 'RL_ADAPTIVE' | 'FIXED_LSB' | 'COVER'): string {
    return `${API_BASE}/api/v1/embed/${jobId}/download/${method}`;
  },

  async createEmbedJob(formData: FormData): Promise<EmbedJobInitResponse> {
    const res = await api.post<EmbedJobInitResponse>('/api/v1/embed', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async listJobs(): Promise<JobSummary[]> {
    const res = await api.get<JobSummary[]>('/api/v1/embed/jobs');
    return res.data;
  },

  async deleteJob(jobId: string): Promise<void> {
    await api.delete(`/api/v1/embed/${jobId}`);
  },

  async getJobStatus(jobId: string): Promise<JobStatusResponse> {
    const res = await api.get<JobStatusResponse>(`/api/v1/embed/${jobId}/status`);
    return res.data;
  },

  async getJobResult(jobId: string): Promise<EmbeddingJobResult> {
    const res = await api.get<EmbeddingJobResult>(`/api/v1/embed/${jobId}/result`);
    return res.data;
  },

  async fetchAudioAsFile(
    jobId: string,
    method: 'RL_ADAPTIVE' | 'FIXED_LSB' | 'COVER',
    filename?: string
  ): Promise<File> {
    const url = this.getAudioDownloadUrl(jobId, method);
    const res = await api.get<Blob>(url, { responseType: 'blob' });
    const fallbackName =
      method === 'COVER'
        ? `cover_${jobId}.wav`
        : `stego_${jobId}_${method === 'RL_ADAPTIVE' ? 'rl' : 'fixed'}.wav`;
    return new File([res.data], filename || fallbackName, { type: 'audio/wav' });
  },

  async decodeAudio(formData: FormData): Promise<DecodeResponse> {
    const res = await api.post<DecodeResponse>('/api/v1/decode', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async getAttacks(jobId: string): Promise<AttackComparisonResponse> {
    const res = await api.get<AttackComparisonResponse>(`/api/v1/embed/${jobId}/attacks`);
    return res.data;
  },

  async runAttacks(jobId: string): Promise<AttackComparisonResponse> {
    const res = await api.post<AttackComparisonResponse>(`/api/v1/embed/${jobId}/attacks`);
    return res.data;
  },

  async getExplainability(jobId: string): Promise<ExplainabilityResponse> {
    const res = await api.get<ExplainabilityResponse>(`/api/v1/embed/${jobId}/explainability`);
    return res.data;
  },

  async getHealth(): Promise<{ status: string; service: string }> {
    const res = await api.get('/api/v1/health', { timeout: 5000 });
    return res.data;
  },
};

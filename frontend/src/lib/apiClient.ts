import axios from 'axios';
import {
  EmbedJobInitResponse,
  JobStatusResponse,
  EmbeddingJobResult,
  DecodeResponse,
  AttackComparisonResponse,
  ExplainabilityResponse,
} from './types';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 60000,
});

export const apiClient = {
  async createEmbedJob(formData: FormData): Promise<EmbedJobInitResponse> {
    const res = await api.post<EmbedJobInitResponse>('/api/v1/embed', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async getJobStatus(jobId: string): Promise<JobStatusResponse> {
    const res = await api.get<JobStatusResponse>(`/api/v1/embed/${jobId}/status`);
    return res.data;
  },

  async getJobResult(jobId: string): Promise<EmbeddingJobResult> {
    const res = await api.get<EmbeddingJobResult>(`/api/v1/embed/${jobId}/result`);
    return res.data;
  },

  async decodeAudio(formData: FormData): Promise<DecodeResponse> {
    const res = await api.post<DecodeResponse>('/api/v1/decode', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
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
    const res = await api.get('/api/v1/health');
    return res.data;
  },
};

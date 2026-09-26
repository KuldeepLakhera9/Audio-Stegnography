export type JobStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type SecretType = 'TEXT' | 'IMAGE';
export type EmbeddingMethod = 'RL_ADAPTIVE' | 'FIXED_LSB' | 'BOTH';

export interface EmbedJobInitResponse {
  jobId: string;
  status: JobStatus;
  message: string;
}

export interface JobStatusResponse {
  jobId: string;
  status: JobStatus;
  progress: number;
  currentStage: string;
  errorMessage?: string | null;
}

export interface MethodResult {
  id: string;
  method: 'RL_ADAPTIVE' | 'FIXED_LSB';
  psnr: number;
  snr: number;
  mse: number;
  ber: number;
  capacityBitsPerSec: number;
  steganalysisScore: number;
  downloadUrl: string;
}

export interface FrameAction {
  frameIndex: number;
  chosenStrength: number;
  chosenBand: 'APPROXIMATION' | 'DETAIL';
  qValue: number;
  rmsEnergy: number;
  zeroCrossingRate: number;
  spectralCentroid: number;
  spectralFlatness: number;
  spectralEntropy: number;
}

export interface EmbeddingJobResult {
  jobId: string;
  createdAt: string;
  status: JobStatus;
  coverAudioFilename: string;
  secretType: SecretType;
  coverDurationSeconds: number;
  sampleRate: number;
  results: MethodResult[];
  frameActions: FrameAction[];
}

export interface DecodeResponse {
  success: boolean;
  secretType: SecretType;
  textPayload?: string | null;
  imageBase64?: string | null;
  mimeType?: string;
  sha256Checksum: string;
  verified: boolean;
  message: string;
}

export interface AttackMetricRow {
  attackName: string;
  rlAdaptiveBer: number | null;
  fixedLsbBer: number | null;
}

export interface AttackComparisonResponse {
  jobId: string;
  attacks: AttackMetricRow[];
}

export interface ExplainabilityResponse {
  jobId: string;
  rlSteganalysisScore: number;
  fixedSteganalysisScore: number;
  rlResistanceScore: number;
  fixedResistanceScore: number;
  featureImportances: Record<string, number>;
  naturalLanguageSummary: string;
  policyDistribution: {
    percentDetailBand: number;
    percentApproxBand: number;
    avgStrengthQuietFrames: number;
    avgStrengthNoisyFrames: number;
    overallAvgStrength: number;
  };
}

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

export interface JobSummary {
  jobId: string;
  createdAt: string;
  coverAudioFilename: string;
  secretType: SecretType;
  status: JobStatus;
  coverDurationSeconds: number | null;
  sampleRate: number | null;
  rlPsnr: number | null;
  rlSteganalysisScore: number | null;
  fixedPsnr: number | null;
  hasCoverAudio: boolean;
  hasAttacks: boolean;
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
  rlSteganalysisScore: number | null;
  fixedSteganalysisScore: number | null;
  rlResistanceScore: number | null;
  fixedResistanceScore: number | null;
  featureImportances: Record<string, number>;
  naturalLanguageSummary: string;
  policyDistribution: {
    percentDetailBand: number;
    percentApproxBand: number;
    avgStrengthQuietFrames: number | null;
    avgStrengthNoisyFrames: number | null;
    overallAvgStrength: number;
  } | null;
}

export interface StagedDecodeTransfer {
  jobId: string;
  method: 'RL_ADAPTIVE' | 'FIXED_LSB';
  filename: string;
  suggestedPassword?: string;
}

export interface WavMetadata {
  validWav: boolean;
  audioFormat: number;
  channels: number;
  sampleRate: number;
  bitsPerSample: number;
  durationSeconds: number;
  totalSamples: number;
  numFrames: number;
  minSafeCapacityBytes: number;
  typicalAdaptiveCapacityBytes: number;
  validationWarning?: string;
}

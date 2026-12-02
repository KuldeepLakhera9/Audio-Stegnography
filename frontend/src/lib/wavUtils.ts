import { WavMetadata } from './types';

const FRAME_SIZE = 512;
const CRYPTO_AND_PROTOCOL_OVERHEAD_BYTES = 12 + 16 + 12 + 16; // header + CRC + salt + IV + GCM tag

function readAscii(view: DataView, offset: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(view.getUint8(offset + i));
  }
  return out;
}

export function parseWavBuffer(buffer: ArrayBuffer): {
  metadata: WavMetadata;
  dataOffset: number;
  dataByteLength: number;
} {
  if (buffer.byteLength < 44) {
    return {
      metadata: {
        validWav: false,
        audioFormat: 0,
        channels: 1,
        sampleRate: 44100,
        bitsPerSample: 16,
        durationSeconds: 0,
        totalSamples: 0,
        numFrames: 0,
        minSafeCapacityBytes: 0,
        typicalAdaptiveCapacityBytes: 0,
        validationWarning: 'File is too small to be a valid RIFF/WAVE audio file.',
      },
      dataOffset: 44,
      dataByteLength: 0,
    };
  }

  const view = new DataView(buffer);
  const riff = readAscii(view, 0, 4);
  const wave = readAscii(view, 8, 4);

  if (riff !== 'RIFF' || wave !== 'WAVE') {
    return {
      metadata: {
        validWav: false,
        audioFormat: 0,
        channels: 1,
        sampleRate: 44100,
        bitsPerSample: 16,
        durationSeconds: 0,
        totalSamples: 0,
        numFrames: 0,
        minSafeCapacityBytes: 0,
        typicalAdaptiveCapacityBytes: 0,
        validationWarning: 'File header is not standard RIFF/WAVE PCM. Please upload a .wav file.',
      },
      dataOffset: 44,
      dataByteLength: 0,
    };
  }

  let audioFormat = 1;
  let channels = 1;
  let sampleRate = 44100;
  let bitsPerSample = 16;
  let dataOffset = 44;
  let dataByteLength = Math.max(0, buffer.byteLength - 44);
  let foundFmt = false;
  let foundData = false;

  let offset = 12;
  while (offset + 8 <= buffer.byteLength) {
    const chunkId = readAscii(view, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const chunkBodyOffset = offset + 8;

    if (chunkId === 'fmt ' && chunkBodyOffset + 16 <= buffer.byteLength) {
      audioFormat = view.getUint16(chunkBodyOffset, true);
      channels = Math.max(1, view.getUint16(chunkBodyOffset + 2, true));
      sampleRate = Math.max(1, view.getUint32(chunkBodyOffset + 4, true));
      bitsPerSample = Math.max(8, view.getUint16(chunkBodyOffset + 14, true));
      foundFmt = true;
    } else if (chunkId === 'data') {
      dataOffset = chunkBodyOffset;
      dataByteLength = Math.min(chunkSize, buffer.byteLength - chunkBodyOffset);
      foundData = true;
      break;
    }

    const paddedSize = chunkSize + (chunkSize % 2);
    offset = chunkBodyOffset + paddedSize;
    if (chunkSize === 0 && offset <= chunkBodyOffset) break;
  }

  if (!foundFmt || !foundData) {
    return {
      metadata: {
        validWav: false,
        audioFormat,
        channels,
        sampleRate,
        bitsPerSample,
        durationSeconds: 0,
        totalSamples: 0,
        numFrames: 0,
        minSafeCapacityBytes: 0,
        typicalAdaptiveCapacityBytes: 0,
        validationWarning: 'Missing standard WAV fmt/data chunks.',
      },
      dataOffset,
      dataByteLength: 0,
    };
  }

  const bytesPerSample = Math.max(1, bitsPerSample / 8);
  const totalSamples = Math.floor(dataByteLength / bytesPerSample);
  const samplesPerChannel = totalSamples / channels;
  const durationSeconds = sampleRate > 0 ? samplesPerChannel / sampleRate : 0;
  const numFrames = Math.floor(totalSamples / FRAME_SIZE);

  // Minimum safe RL capacity assumes worst-case 1 LSB in Approx band (253 bits per 512-sample frame)
  const minRawBits = numFrames * 253;
  const typicalRawBits = Math.floor(numFrames * 255 * 2.0);

  const minSafeCapacityBytes = Math.max(0, Math.floor(minRawBits / 8) - CRYPTO_AND_PROTOCOL_OVERHEAD_BYTES);
  const typicalAdaptiveCapacityBytes = Math.max(
    0,
    Math.floor(typicalRawBits / 8) - CRYPTO_AND_PROTOCOL_OVERHEAD_BYTES
  );

  let validationWarning: string | undefined;
  if (audioFormat !== 1) {
    validationWarning = `WAV uses non-PCM format code (${audioFormat}); upload 16-bit linear PCM WAV.`;
  } else if (numFrames < 4) {
    validationWarning = 'Audio clip is too short (< 2048 samples). Use at least 0.5 seconds of audio.';
  }

  return {
    metadata: {
      validWav: audioFormat === 1 && numFrames >= 1,
      audioFormat,
      channels,
      sampleRate,
      bitsPerSample,
      durationSeconds,
      totalSamples,
      numFrames,
      minSafeCapacityBytes,
      typicalAdaptiveCapacityBytes,
      validationWarning,
    },
    dataOffset,
    dataByteLength,
  };
}

export async function readBlobAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer();
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error || new Error('Failed to read audio buffer'));
    reader.readAsArrayBuffer(blob);
  });
}

export async function inspectWavFile(file: File): Promise<WavMetadata> {
  const buffer = await readBlobAsArrayBuffer(file);
  return parseWavBuffer(buffer).metadata;
}

export function extractPeaksFromWavBuffer(buffer: ArrayBuffer, barCount = 128): number[] {
  const { metadata, dataOffset, dataByteLength } = parseWavBuffer(buffer);
  if (!metadata.validWav || dataByteLength <= 0 || metadata.bitsPerSample !== 16) {
    return [];
  }

  const view = new DataView(buffer);
  const totalSamples = Math.floor(dataByteLength / 2);
  if (totalSamples < 1) return [];

  const samplesPerBar = Math.max(1, Math.floor(totalSamples / barCount));
  const peaks: number[] = [];

  for (let b = 0; b < barCount; b++) {
    const startSample = b * samplesPerBar;
    const endSample = Math.min(totalSamples, startSample + samplesPerBar);
    const step = Math.max(1, Math.floor((endSample - startSample) / 64));

    let maxAmp = 0;
    for (let s = startSample; s < endSample; s += step) {
      const bytePos = dataOffset + s * 2;
      if (bytePos + 2 <= buffer.byteLength) {
        const val = Math.abs(view.getInt16(bytePos, true)) / 32768;
        if (val > maxAmp) maxAmp = val;
      }
    }
    peaks.push(Math.max(0.04, Math.min(1, maxAmp)));
  }

  return peaks;
}

export async function extractPeaksFromBlob(blob: Blob, barCount = 128): Promise<number[]> {
  try {
    const buffer = await readBlobAsArrayBuffer(blob);
    const wavPeaks = extractPeaksFromWavBuffer(buffer, barCount);
    if (wavPeaks.length > 0) return wavPeaks;

    if (typeof AudioContext !== 'undefined') {
      const ctx = new AudioContext();
      try {
        const audioBuffer = await ctx.decodeAudioData(buffer.slice(0));
        const channelData = audioBuffer.getChannelData(0);
        const samplesPerBar = Math.max(1, Math.floor(channelData.length / barCount));
        const peaks: number[] = [];
        for (let b = 0; b < barCount; b++) {
          const start = b * samplesPerBar;
          const end = Math.min(channelData.length, start + samplesPerBar);
          const step = Math.max(1, Math.floor((end - start) / 64));
          let maxAmp = 0;
          for (let i = start; i < end; i += step) {
            const v = Math.abs(channelData[i]);
            if (v > maxAmp) maxAmp = v;
          }
          peaks.push(Math.max(0.04, Math.min(1, maxAmp)));
        }
        return peaks;
      } finally {
        ctx.close().catch(() => {});
      }
    }
  } catch {
    return [];
  }
  return [];
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

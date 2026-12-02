import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Encode } from '../pages/Encode';
import { Decode } from '../pages/Decode';
import { Compare } from '../pages/Compare';
import { Insights } from '../pages/Insights';
import { parseWavBuffer, extractPeaksFromWavBuffer, readBlobAsArrayBuffer } from '../lib/wavUtils';
import { useStegoStore } from '../store/useStegoStore';

function buildValidTestWavFile(durationSeconds = 1.0): File {
  const sampleRate = 44100;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  view.setUint32(0, 0x52494646, false); // RIFF
  view.setUint32(4, 36 + numSamples * 2, true);
  view.setUint32(8, 0x57415645, false); // WAVE
  view.setUint32(12, 0x666d7420, false); // fmt
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461, false); // data
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const sample = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.5;
    view.setInt16(44 + i * 2, Math.floor(sample * 32767), true);
  }

  return new File([new Blob([buffer], { type: 'audio/wav' })], 'cover_recording.wav', {
    type: 'audio/wav',
  });
}

const renderWithProviders = (ui: React.ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{ui}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('WAV Binary Parser & Peak Extraction', () => {
  it('parses valid 16-bit PCM WAV headers, capacity, and waveform peaks', async () => {
    const file = buildValidTestWavFile(2.0);
    const buffer = await readBlobAsArrayBuffer(file);
    const { metadata } = parseWavBuffer(buffer);

    expect(metadata.validWav).toBe(true);
    expect(metadata.sampleRate).toBe(44100);
    expect(metadata.channels).toBe(1);
    expect(metadata.bitsPerSample).toBe(16);
    expect(metadata.durationSeconds).toBeCloseTo(2.0, 1);
    expect(metadata.typicalAdaptiveCapacityBytes).toBeGreaterThan(5000);

    const peaks = extractPeaksFromWavBuffer(buffer, 64);
    expect(peaks.length).toBe(64);
    expect(peaks.every((p) => p >= 0 && p <= 1)).toBe(true);
  });

  it('rejects invalid non-RIFF buffers cleanly with validationWarning', () => {
    const junk = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer;
    const { metadata } = parseWavBuffer(junk);
    expect(metadata.validWav).toBe(false);
    expect(metadata.validationWarning).toBeTruthy();
  });
});

describe('Production Encoder, Decoder, Benchmark & Insights Pages', () => {
  beforeEach(() => {
    useStegoStore.getState().clearSession();
  });

  it('renders clean empty encoder controls without prefilled dummy secrets', () => {
    renderWithProviders(<Encode />);

    expect(screen.getByText('Adaptive Audio Encoder')).toBeInTheDocument();
    expect(screen.getByText(/1\. Cover Audio File/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Secret Payload Type/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. Encryption Password/i)).toBeInTheDocument();
    expect(screen.getByText(/4\. Steganography Engine Method/i)).toBeInTheDocument();

    const secretInput = screen.getByPlaceholderText(/Enter secret text payload/i) as HTMLTextAreaElement;
    const passwordInput = screen.getByPlaceholderText(/Enter encryption passphrase/i) as HTMLInputElement;
    expect(secretInput.value).toBe('');
    expect(passwordInput.value).toBe('');
  });

  it('displays live WAV capacity diagnostics when a real WAV file is uploaded', async () => {
    const { container } = renderWithProviders(<Encode />);
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const wavFile = buildValidTestWavFile(2.0);

    fireEvent.change(fileInput, { target: { files: [wavFile] } });

    expect(screen.getByText('cover_recording.wav')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/Estimated Safe Capacity/i)).toBeInTheDocument();
    });
  });

  it('switches between text and image payload types and validates empty submission', () => {
    renderWithProviders(<Encode />);

    fireEvent.click(screen.getByRole('button', { name: /Secret Image/i }));
    expect(screen.getByText(/Select secret image file/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Encrypted Text Message/i }));
    expect(screen.getByPlaceholderText(/Enter secret text payload/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Execute RL Embedding/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/cover WAV audio file/i);
  });

  it('renders Decode page without hardcoded dummy passwords and validates submission', () => {
    renderWithProviders(<Decode />);
    expect(screen.getByText(/Stego Extraction & Decryption/i)).toBeInTheDocument();
    const pwdInput = screen.getByPlaceholderText(/Enter decryption key/i) as HTMLInputElement;
    expect(pwdInput.value).toBe('');

    fireEvent.click(screen.getByRole('button', { name: /Extract Secret Payload/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/stego WAV audio file/i);
  });

  it('renders Compare and Insights empty states cleanly with zero dummy benchmark charts', () => {
    renderWithProviders(<Compare />);
    expect(screen.getByText(/No Active Embedding Run Selected/i)).toBeInTheDocument();
    expect(screen.queryByText(/Preview Reference Benchmark/i)).not.toBeInTheDocument();

    renderWithProviders(<Insights />);
    expect(screen.getByText(/No Active Embedding Session Loaded/i)).toBeInTheDocument();
    expect(screen.queryByText(/Preview Reference Diagnostics/i)).not.toBeInTheDocument();
  });
});

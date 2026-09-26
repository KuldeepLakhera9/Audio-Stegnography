import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Encode } from '../pages/Encode';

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

describe('Encode Page Component', () => {
  it('renders encoder form controls with headings and defaults', () => {
    renderWithProviders(<Encode />);

    expect(screen.getByText('Adaptive Audio Encoder')).toBeInTheDocument();
    expect(screen.getByText(/1\. Cover Audio File/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Secret Payload Type/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. Encryption Password/i)).toBeInTheDocument();
    expect(screen.getByText(/4\. Steganography Engine Method/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Execute RL Embedding/i })).toBeInTheDocument();
  });

  it('generates synthetic test WAV audio when user clicks helper button', () => {
    renderWithProviders(<Encode />);

    const generateBtn = screen.getByRole('button', { name: /Generate Test WAV/i });
    expect(generateBtn).toBeInTheDocument();

    fireEvent.click(generateBtn);

    expect(screen.getByText('synthetic_cover_speech_44100.wav')).toBeInTheDocument();
  });

  it('switches between text and image payload types', () => {
    renderWithProviders(<Encode />);

    const imageTypeBtn = screen.getByRole('button', { name: /Secret Image/i });
    fireEvent.click(imageTypeBtn);

    expect(screen.getByText(/Select secret image file/i)).toBeInTheDocument();

    const textTypeBtn = screen.getByRole('button', { name: /Encrypted Text Message/i });
    fireEvent.click(textTypeBtn);

    expect(screen.getByPlaceholderText(/Enter confidential secret message/i)).toBeInTheDocument();
  });
});

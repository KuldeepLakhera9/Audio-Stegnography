package com.audiosteg.dsp;

import javax.sound.sampled.*;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/**
 * Utility for reading and writing standard PCM WAV audio using javax.sound.sampled.
 * Extracts 16-bit linear PCM audio samples as integer arrays and rebuilds valid WAV files.
 */
public class WavAudioHelper {

    public record AudioData(int[] samples, AudioFormat format, int originalSampleCount) {}

    /**
     * Reads a WAV file or byte stream into raw PCM 16-bit signed integer samples.
     * If stereo or multi-channel, samples are interleaved or converted cleanly.
     */
    public static AudioData readWav(InputStream inputStream) throws UnsupportedAudioFileException, IOException {
        byte[] allBytes = inputStream.readAllBytes();
        ByteArrayInputStream bais = new ByteArrayInputStream(allBytes);

        try (AudioInputStream audioStream = AudioSystem.getAudioInputStream(bais)) {
            AudioFormat format = audioStream.getFormat();

            // Ensure 16-bit signed PCM
            AudioFormat pcmFormat;
            if (format.getEncoding() != AudioFormat.Encoding.PCM_SIGNED || format.getSampleSizeInBits() != 16) {
                pcmFormat = new AudioFormat(
                        AudioFormat.Encoding.PCM_SIGNED,
                        format.getSampleRate(),
                        16,
                        format.getChannels(),
                        format.getChannels() * 2,
                        format.getSampleRate(),
                        false // Little endian
                );
            } else {
                pcmFormat = format;
            }

            AudioInputStream pcmStream = AudioSystem.getAudioInputStream(pcmFormat, audioStream);
            byte[] audioBytes = pcmStream.readAllBytes();

            int sampleCount = audioBytes.length / 2;
            int[] samples = new int[sampleCount];
            ByteBuffer bb = ByteBuffer.wrap(audioBytes).order(ByteOrder.LITTLE_ENDIAN);

            for (int i = 0; i < sampleCount; i++) {
                samples[i] = bb.getShort();
            }

            return new AudioData(samples, pcmFormat, sampleCount);
        }
    }

    /**
     * Writes 16-bit PCM integer samples back into a WAV byte array with valid RIFF header.
     */
    public static byte[] writeWav(int[] samples, AudioFormat format) throws IOException {
        ByteBuffer bb = ByteBuffer.allocate(samples.length * 2).order(ByteOrder.LITTLE_ENDIAN);
        for (int sample : samples) {
            // Clamp to 16-bit signed integer range [-32768, 32767]
            int clamped = Math.max(-32768, Math.min(32767, sample));
            bb.putShort((short) clamped);
        }

        byte[] audioBytes = bb.array();
        ByteArrayInputStream bais = new ByteArrayInputStream(audioBytes);
        AudioInputStream audioStream = new AudioInputStream(bais, format, samples.length / format.getChannels());

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        AudioSystem.write(audioStream, AudioFileFormat.Type.WAVE, baos);
        return baos.toByteArray();
    }

    /**
     * Helper to create a synthetic 16-bit mono PCM test WAV in memory.
     */
    public static byte[] createSyntheticWav(int sampleRate, double durationSeconds, double frequencyHz) throws IOException {
        AudioFormat format = new AudioFormat(sampleRate, 16, 1, true, false);
        int totalSamples = (int) (sampleRate * durationSeconds);
        int[] samples = new int[totalSamples];

        for (int i = 0; i < totalSamples; i++) {
            double t = (double) i / sampleRate;
            double value = Math.sin(2.0 * Math.PI * frequencyHz * t) * 0.7;
            // Add harmonic and slight modulation
            value += Math.sin(2.0 * Math.PI * (frequencyHz * 2.0) * t) * 0.2;
            samples[i] = (int) (value * 32767.0);
        }

        return writeWav(samples, format);
    }
}

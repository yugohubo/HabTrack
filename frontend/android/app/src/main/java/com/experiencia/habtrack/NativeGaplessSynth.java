package com.experiencia.habtrack;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Process;
import java.util.Random;

/**
 * HTML5 <audio loop> etiketinin döngü sonunda yarattığı ~0.5-1sn sessizlik boşluğunu
 * ve WebAudio'nun ekran kapalıyken yaşadığı JS tampon takılmasını tamamen ortadan kaldıran
 * sıfır-boşluklu (sample-accurate gapless) yerel Android C++/HAL AudioTrack sentezleyicisi.
 */
public class NativeGaplessSynth {

    private static final int SAMPLE_RATE = 44100;
    private static final int CHUNK_FRAMES = 2048; // Her yazımda 2048 stereo frame (~46ms)

    private short[] cachedGamma;
    private short[] cachedAlpha;
    private short[] cachedBrown;

    private Thread audioThread;
    private volatile boolean running = false;
    private volatile String activePreset = "silent";
    private volatile float targetVolume = 0.42f;
    private float currentGain = 0.0f;

    public synchronized void setVolume(float vol) {
        float clamped = Math.max(0.02f, Math.min(1.0f, vol));
        this.targetVolume = clamped;
    }

    public synchronized void start(String presetId, float vol) {
        this.targetVolume = Math.max(0.02f, Math.min(1.0f, vol));
        if (presetId == null || "silent".equals(presetId)) {
            stop();
            return;
        }

        if (running && presetId.equals(activePreset) && audioThread != null && audioThread.isAlive()) {
            return;
        }

        stopInternal();

        final short[] loopSamples = getOrBuildSamples(presetId);
        if (loopSamples == null || loopSamples.length == 0) return;

        this.activePreset = presetId;
        this.running = true;
        this.currentGain = 0.001f;

        audioThread = new Thread(() -> runStreamingLoop(loopSamples), "HabTrackGaplessAudio");
        audioThread.start();
    }

    public synchronized void stop() {
        this.activePreset = "silent";
        stopInternal();
    }

    private void stopInternal() {
        running = false;
        if (audioThread != null) {
            try {
                audioThread.join(350L);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            audioThread = null;
        }
    }

    private void runStreamingLoop(short[] stereoLoop) {
        Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO);

        int minBufBytes = AudioTrack.getMinBufferSize(
            SAMPLE_RATE,
            AudioFormat.CHANNEL_OUT_STEREO,
            AudioFormat.ENCODING_PCM_16BIT
        );
        int bufferBytes = Math.max(minBufBytes * 2, CHUNK_FRAMES * 4 * 2);

        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .build();

        AudioFormat format = new AudioFormat.Builder()
            .setSampleRate(SAMPLE_RATE)
            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setChannelMask(AudioFormat.CHANNEL_OUT_STEREO)
            .build();

        AudioTrack track = null;
        try {
            track = new AudioTrack.Builder()
                .setAudioAttributes(attrs)
                .setAudioFormat(format)
                .setBufferSizeInBytes(bufferBytes)
                .setTransferMode(AudioTrack.MODE_STREAM)
                .build();

            track.play();

            final int totalSamples = stereoLoop.length; // Interleaved L, R, L, R...
            final short[] outChunk = new short[CHUNK_FRAMES * 2];
            int cursor = 0;

            while (running) {
                float desiredGain = targetVolume * 0.58f;
                for (int i = 0; i < outChunk.length; i += 2) {
                    // Yumuşak örnek-bazlı kazanç geçişi (çıtırtısız fade-in ve ses sürgüsü)
                    currentGain += (desiredGain - currentGain) * 0.00045f;

                    outChunk[i] = (short) (stereoLoop[cursor] * currentGain);
                    outChunk[i + 1] = (short) (stereoLoop[cursor + 1] * currentGain);

                    cursor += 2;
                    if (cursor >= totalSamples) {
                        cursor = 0; // Tam örnek sınırında sıfır boşluklu (0.000ms) dairesel sarma!
                    }
                }

                int written = track.write(outChunk, 0, outChunk.length);
                if (written < 0) {
                    break;
                }
            }

            // Çıkışta 45ms yumuşak fade-out (klik sesini önler)
            for (int i = 0; i < outChunk.length; i += 2) {
                float fade = 1.0f - ((float) i / (float) outChunk.length);
                float g = currentGain * fade;
                outChunk[i] = (short) (stereoLoop[cursor] * g);
                outChunk[i + 1] = (short) (stereoLoop[cursor + 1] * g);
                cursor += 2;
                if (cursor >= totalSamples) cursor = 0;
            }
            track.write(outChunk, 0, outChunk.length);
            track.pause();
            track.flush();
        } catch (Exception ignored) {
        } finally {
            if (track != null) {
                try {
                    track.release();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private short[] getOrBuildSamples(String presetId) {
        if ("gamma-40hz".equals(presetId)) {
            if (cachedGamma == null) {
                cachedGamma = buildBinauralPcm(200.0, 40.0);
            }
            return cachedGamma;
        }
        if ("alpha-10hz".equals(presetId)) {
            if (cachedAlpha == null) {
                cachedAlpha = buildBinauralPcm(180.0, 10.0);
            }
            return cachedAlpha;
        }
        if ("brown-void".equals(presetId)) {
            if (cachedBrown == null) {
                cachedBrown = buildSeamlessBrownPcm();
            }
            return cachedBrown;
        }
        return null;
    }

    private static short[] buildBinauralPcm(double baseHz, double beatHz) {
        // 4.0000 saniye -> tam tamsayı dalga periyodu, başlangıç ve bitiş fazı %100 özdeş
        int frames = SAMPLE_RATE * 4;
        short[] pcm = new short[frames * 2];
        double twoPiOverSr = (2.0 * Math.PI) / SAMPLE_RATE;
        double wLeft = baseHz * twoPiOverSr;
        double wRight = (baseHz + beatHz) * twoPiOverSr;
        double wSub = (baseHz * 0.5) * twoPiOverSr;

        for (int i = 0; i < frames; i++) {
            double sub = Math.sin(wSub * i) * 0.14;
            double l = Math.sin(wLeft * i) * 0.48 + sub;
            double r = Math.sin(wRight * i) * 0.48 + sub;
            pcm[i * 2] = (short) (Math.max(-1.0, Math.min(1.0, l)) * 32767.0);
            pcm[i * 2 + 1] = (short) (Math.max(-1.0, Math.min(1.0, r)) * 32767.0);
        }
        return pcm;
    }

    private static float[] generateFilteredBrownChannel(int length, long seed) {
        Random rng = new Random(seed);
        float[] raw = new float[length];
        double brown = 0.0;
        double alpha = 1.0 - Math.exp((-2.0 * Math.PI * 340.0) / SAMPLE_RATE);
        double lp1 = 0.0;
        double lp2 = 0.0;

        for (int w = 0; w < 4096; w++) {
            double white = rng.nextDouble() * 2.0 - 1.0;
            brown = (brown + 0.02 * white) / 1.02;
            lp1 += alpha * (brown - lp1);
            lp2 += alpha * (lp1 - lp2);
        }

        double mean = 0.0;
        for (int i = 0; i < length; i++) {
            double white = rng.nextDouble() * 2.0 - 1.0;
            brown = (brown + 0.02 * white) / 1.02;
            lp1 += alpha * (brown - lp1);
            lp2 += alpha * (lp1 - lp2);
            double val = lp2 * 3.4;
            raw[i] = (float) val;
            mean += val;
        }
        mean /= length;

        for (int i = 0; i < length; i++) {
            float centered = (float) (raw[i] - mean);
            raw[i] = Math.max(-0.95f, Math.min(0.95f, centered));
        }
        return raw;
    }

    private static short[] buildSeamlessBrownPcm() {
        // 8 sn döngü + 1.5 sn eşit-güçlü (sin/cos) dairesel çapraz geçiş
        int loopFrames = SAMPLE_RATE * 8;
        int fadeFrames = (int) (SAMPLE_RATE * 1.5);
        int totalGen = loopFrames + fadeFrames;

        float[] rawL = generateFilteredBrownChannel(totalGen, 104729L);
        float[] rawR = generateFilteredBrownChannel(totalGen, 224737L);

        short[] pcm = new short[loopFrames * 2];
        for (int i = 0; i < loopFrames; i++) {
            float l;
            float r;
            if (i < fadeFrames) {
                double theta = ((double) i / (double) fadeFrames) * (Math.PI * 0.5);
                float gainIn = (float) Math.sin(theta);
                float gainTail = (float) Math.cos(theta);
                l = rawL[i] * gainIn + rawL[loopFrames + i] * gainTail;
                r = rawR[i] * gainIn + rawR[loopFrames + i] * gainTail;
            } else {
                l = rawL[i];
                r = rawR[i];
            }
            pcm[i * 2] = (short) (Math.max(-1.0f, Math.min(1.0f, l)) * 32767.0f);
            pcm[i * 2 + 1] = (short) (Math.max(-1.0f, Math.min(1.0f, r)) * 32767.0f);
        }
        return pcm;
    }
}

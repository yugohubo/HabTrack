import { Capacitor } from '@capacitor/core';
import { flowNotifications } from '../platform/notifications';

/**
 * HABTRACK — Sıfır Boşluklu (Sample-Accurate Gapless) Frekans Motoru
 *
 * 1) Android (.apk) üzerinde: HTML5 <audio loop>'un döngü sonunda yarattığı
 *    ~1sn sessizlik boşluğunu ortadan kaldırmak için doğrudan yerel C++/Java
 *    AudioTrack (NativeGaplessSynth) halka tamponunu sürer (0.000ms boşluk, 0 bozulma).
 * 2) Masaüstü / Web tarayıcıda: Geniş 'playback' tamponlu AudioContext +
 *    önceden hesaplanmış AudioBufferSourceNode.loop = true ile tam örnek sınırında
 *    sıfır boşluklu döngü çalıştırır.
 */

export type BuiltinSynthId = 'silent' | 'gamma-40hz' | 'alpha-10hz' | 'brown-void';

const SAMPLE_RATE = 44100;

const PRESET_LABELS: Record<BuiltinSynthId, string> = {
  silent: 'SESSİZ ODAK',
  'gamma-40hz': '40Hz GAMMA',
  'alpha-10hz': '10Hz ALPHA',
  'brown-void': 'DERİN ODAK',
};

function generateFilteredBrownChannel(length: number): Float32Array {
  const raw = new Float32Array(length);
  let brown = 0;
  const alpha = 1 - Math.exp((-2 * Math.PI * 340) / SAMPLE_RATE);
  let lp1 = 0;
  let lp2 = 0;

  for (let w = 0; w < 4096; w += 1) {
    const white = Math.random() * 2 - 1;
    brown = (brown + 0.02 * white) / 1.02;
    lp1 += alpha * (brown - lp1);
    lp2 += alpha * (lp1 - lp2);
  }

  let mean = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    brown = (brown + 0.02 * white) / 1.02;
    lp1 += alpha * (brown - lp1);
    lp2 += alpha * (lp1 - lp2);
    const val = lp2 * 3.4;
    raw[i] = val;
    mean += val;
  }
  mean /= length;

  for (let i = 0; i < length; i += 1) {
    raw[i] = Math.max(-0.95, Math.min(0.95, raw[i] - mean));
  }
  return raw;
}

class AcousticSynthEngine {
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<Exclude<BuiltinSynthId, 'silent'>, AudioBuffer>();
  private webSource: AudioBufferSourceNode | null = null;
  private webGain: GainNode | null = null;
  private stopTimer: number | null = null;

  private currentPreset: BuiltinSynthId = 'silent';
  private playing = false;
  private volume = 0.42;

  private ensureWebContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'playback', sampleRate: SAMPLE_RATE });
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getOrBuildWebBuffer(
    ctx: AudioContext,
    preset: Exclude<BuiltinSynthId, 'silent'>
  ): AudioBuffer {
    const cached = this.bufferCache.get(preset);
    if (cached) return cached;

    if (preset === 'gamma-40hz' || preset === 'alpha-10hz') {
      const baseHz = preset === 'gamma-40hz' ? 200 : 180;
      const beatHz = preset === 'gamma-40hz' ? 40 : 10;
      const frames = ctx.sampleRate * 4;
      const buf = ctx.createBuffer(2, frames, ctx.sampleRate);
      const left = buf.getChannelData(0);
      const right = buf.getChannelData(1);

      const twoPiOverSr = (2 * Math.PI) / ctx.sampleRate;
      const wLeft = baseHz * twoPiOverSr;
      const wRight = (baseHz + beatHz) * twoPiOverSr;
      const wSub = baseHz * 0.5 * twoPiOverSr;

      for (let i = 0; i < frames; i += 1) {
        const sub = Math.sin(wSub * i) * 0.14;
        left[i] = Math.sin(wLeft * i) * 0.48 + sub;
        right[i] = Math.sin(wRight * i) * 0.48 + sub;
      }
      this.bufferCache.set(preset, buf);
      return buf;
    }

    // Derin Doku Brown Noise — 10 sn + 1.5 sn dairesel eşit-güçlü çapraz geçiş
    const loopFrames = ctx.sampleRate * 10;
    const fadeFrames = Math.floor(ctx.sampleRate * 1.5);
    const totalGen = loopFrames + fadeFrames;
    const rawL = generateFilteredBrownChannel(totalGen);
    const rawR = generateFilteredBrownChannel(totalGen);

    const buf = ctx.createBuffer(2, loopFrames, ctx.sampleRate);
    const outL = buf.getChannelData(0);
    const outR = buf.getChannelData(1);

    for (let i = 0; i < loopFrames; i += 1) {
      if (i < fadeFrames) {
        const theta = (i / fadeFrames) * (Math.PI * 0.5);
        const gainIn = Math.sin(theta);
        const gainTail = Math.cos(theta);
        outL[i] = rawL[i] * gainIn + rawL[loopFrames + i] * gainTail;
        outR[i] = rawR[i] * gainIn + rawR[loopFrames + i] * gainTail;
      } else {
        outL[i] = rawL[i];
        outR[i] = rawR[i];
      }
    }

    this.bufferCache.set(preset, buf);
    return buf;
  }

  private disposeWebSource(): void {
    if (this.webSource) {
      try {
        this.webSource.stop();
        this.webSource.disconnect();
      } catch {
        // Yoksay
      }
      this.webSource = null;
    }
    if (this.webGain) {
      try {
        this.webGain.disconnect();
      } catch {
        // Yoksay
      }
      this.webGain = null;
    }
  }

  public isPlaying(): boolean {
    return this.playing && this.currentPreset !== 'silent';
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(nextVol: number): void {
    const clamped = Math.max(0.05, Math.min(1, nextVol));
    this.volume = clamped;

    if (Capacitor.isNativePlatform()) {
      void flowNotifications.setNativeSynthVolume(clamped);
      return;
    }

    if (this.ctx && this.webGain && this.playing) {
      const now = this.ctx.currentTime;
      this.webGain.gain.cancelScheduledValues(now);
      this.webGain.gain.setTargetAtTime(clamped * 0.55, now, 0.06);
    }
  }

  public start(preset: BuiltinSynthId): void {
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }

    if (preset === 'silent') {
      this.stop();
      this.currentPreset = 'silent';
      return;
    }

    if (this.playing && this.currentPreset === preset) {
      return;
    }

    this.currentPreset = preset;
    this.playing = true;

    if (Capacitor.isNativePlatform()) {
      void flowNotifications.startNativeSynth(
        preset,
        PRESET_LABELS[preset],
        this.volume
      );
      return;
    }

    const ctx = this.ensureWebContext();
    this.disposeWebSource();

    const buffer = this.getOrBuildWebBuffer(ctx, preset);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true; // WebAudio AudioBufferSourceNode örnek-hassasiyetinde 0ms boşluksuz döner

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(this.volume * 0.55, ctx.currentTime + 0.55);

    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.webSource = src;
    this.webGain = gain;
  }

  public stop(): void {
    this.playing = false;

    if (Capacitor.isNativePlatform()) {
      void flowNotifications.stopNativeSynth();
      return;
    }

    if (!this.ctx || !this.webGain || !this.webSource) {
      this.disposeWebSource();
      return;
    }

    const now = this.ctx.currentTime;
    this.webGain.gain.cancelScheduledValues(now);
    this.webGain.gain.setValueAtTime(this.webGain.gain.value, now);
    this.webGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);

    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
    }
    this.stopTimer = window.setTimeout(() => {
      this.stopTimer = null;
      if (!this.playing) {
        this.disposeWebSource();
      }
    }, 280);
  }
}

export const acousticSynth = new AcousticSynthEngine();

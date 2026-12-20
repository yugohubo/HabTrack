import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

interface FlowNativePluginInterface {
  initChannels(): Promise<void>;
  startFlow(options: {
    endTimestampMs: number;
    endTimestampStr: string;
    completeTitle: string;
    completeBody: string;
    ongoingTitle: string;
    ongoingSubtitle: string;
  }): Promise<{ scheduled: boolean; endTimestampMs: number }>;
  cancelFlow(): Promise<void>;
  startSynth(options: {
    preset: string;
    label: string;
    volume: number;
  }): Promise<void>;
  stopSynth(): Promise<void>;
  setSynthVolume(options: { volume: number }): Promise<void>;
}

const FlowNative = registerPlugin<FlowNativePluginInterface>('FlowNative');

export const flowNotifications = {
  async initOnLaunch(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (
        perm.display === 'prompt' ||
        perm.display === 'prompt-with-rationale'
      ) {
        await LocalNotifications.requestPermissions();
      }
      await FlowNative.initChannels();
    } catch (err) {
      console.warn('[HabTrack] Notification init warning:', err);
    }
  },

  async scheduleCompletion(
    endTimestampMs: number,
    title: string,
    body: string,
    ongoingTitle = 'AKIŞ AKTİF',
    ongoingSubtitle = 'Derin odak oturumu'
  ): Promise<void> {
    if (endTimestampMs <= Date.now() + 1000) return;

    if (Capacitor.isNativePlatform()) {
      try {
        const perm = await LocalNotifications.checkPermissions();
        if (perm.display !== 'granted') {
          await LocalNotifications.requestPermissions().catch(() => {});
        }

        const roundedTs = Math.round(endTimestampMs);
        await FlowNative.startFlow({
          endTimestampMs: roundedTs,
          endTimestampStr: String(roundedTs),
          completeTitle: title,
          completeBody: body,
          ongoingTitle,
          ongoingSubtitle,
        });
      } catch (err) {
        console.warn('[HabTrack] startFlow failed:', err);
      }
      return;
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        void Notification.requestPermission().catch(() => {});
      }
    }
  },

  async cancelCompletion(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      try {
        await FlowNative.cancelFlow();
      } catch (err) {
        console.warn('[HabTrack] cancelFlow failed:', err);
      }
    }
  },

  async startNativeSynth(
    preset: string,
    label: string,
    volume: number
  ): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) return false;
    try {
      await FlowNative.startSynth({ preset, label, volume });
      return true;
    } catch (err) {
      console.warn('[HabTrack] startNativeSynth failed:', err);
      return false;
    }
  },

  async stopNativeSynth(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await FlowNative.stopSynth();
    } catch {
      // Yoksay
    }
  },

  async setNativeSynthVolume(volume: number): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await FlowNative.setSynthVolume({ volume });
    } catch {
      // Yoksay
    }
  },

  notifyWebImmediate(title: string, body: string): void {
    if (Capacitor.isNativePlatform()) return;
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(title, {
          body,
          icon: '/icon-192.png',
        });
      } catch {
        // Yoksay
      }
    }
  },
};

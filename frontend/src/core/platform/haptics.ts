import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

function webVibrateFallback(pattern: number | number[]): void {
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Sessizce geç
  }
}

/**
 * Experiencia — Dokunsal Geri Bildirim (Haptic Feedback) Donanım Köprüsü.
 * Android/iOS native ortamda Capacitor Haptics motorunu,
 * mobil tarayıcıda Web Vibration API'sini kullanır; masaüstünde sessizce geçer.
 */
export const haptics = {
  /** Klavye tuşları, sekme (Flow/Frame) ve hafif seçimler için mikro-tık */
  tapLight(): void {
    if (Capacitor.isNativePlatform()) {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    } else {
      webVibrateFallback(6);
    }
  },

  /** Görev işaretleme (tamamlandı: tok mekanik kilit, geri alma: hafif tık) */
  lockHabit(completed: boolean): void {
    if (Capacitor.isNativePlatform()) {
      void Haptics.impact({
        style: completed ? ImpactStyle.Medium : ImpactStyle.Light,
      }).catch(() => {});
    } else {
      webVibrateFallback(completed ? 14 : 7);
    }
  },

  /** Göreve basılı tutma (Long-Press) ayarları açıldığı anki derin fiziksel onay */
  longPressReady(): void {
    if (Capacitor.isNativePlatform()) {
      void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
    } else {
      webVibrateFallback(20);
    }
  },

  /** Odak çemberinde BAŞLA ateşleme anı */
  igniteFocus(): void {
    if (Capacitor.isNativePlatform()) {
      void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
    } else {
      webVibrateFallback(22);
    }
  },

  /** Günün tüm görevleri tamamlandığında veya odak sayacı bittiğinde başarı rezonansı */
  celebrateSuccess(): void {
    if (Capacitor.isNativePlatform()) {
      void Haptics.notification({ type: NotificationType.Success }).catch(
        () => {}
      );
    } else {
      webVibrateFallback([14, 45, 22]);
    }
  },
};

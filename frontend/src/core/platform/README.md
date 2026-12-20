# `frontend/src/core/platform/` — Yerel Cihaz ve Donanım Köprüleri

Web (`PWA`) ve yerel mobil (`Capacitor Android / iOS`) ortamları arasında kesintisiz çalışan donanım soyutlama katmanıdır.

## Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `core/platform/haptics.ts` | `@capacitor/haptics` üzerinden telefonun fiziksel titreşim motorunu sürer (`tapLight`, `lockHabit`, `longPressReady`, `igniteFocus`, `celebrateSuccess`). |
| `core/platform/notifications.ts` | Özel yerel Android eklentisi (`FlowNativePlugin` -> `FlowAlarmReceiver` `AlarmManager.setAlarmClock` & `FlowTimerService` `ForegroundService`) üzerinden Doze moduna dayanıklı `"Akış tamamlandı"` bildirimlerini, kilit ekranı canlı geri sayımını ve arka plan ses kilidini yönetir. |

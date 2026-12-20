# `frontend/src/core/` — Veri Çekirdeği, Kurallar ve Merkezi Hesaplamalar

Arayüzden tamamen bağımsız çalışan veri modelleri, sabit yapılandırmalar, **tüm matematiksel formüller** ve depolama katmanıdır.

## Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `core/calculations.ts` | **Merkezi Hesaplama Motoru:** Uygulamadaki **tüm** formüller, katsayılar (`RESONANCE_PARAMS`, `QUANTUM_ORBITAL_PARAMS`), `harmonyScore` (Denge), kaos/simetri hesabı, seri (*streak*) kuralları, günlük ilerleme yüzdesi, sayaç zamanlaması ve kuantum orbital ışık denklemi tek başına bu dosyadadır. |
| `core/types.ts` | Uygulamanın temel TypeScript veri tipleri (`Habit`, `HabitCompletion`, `FocusSession`, `DailyImprint`, `HabTrackSnapshot`). |
| `core/config.ts` | 4 ana yaşam ekseni, başlangıç alışkanlık protokolü, ses kanalları, 5'li mor ısı haritası temaları ve simülasyon üreteci. |
| `core/storage/repository.ts` | Veriyi çift katmanlı (`IndexedDB` + `LocalStorage` + günlük yedek halkası) saklayan ve `.json` içe/dışa aktarımını yöneten soyut veri katmanı (*Repository Pattern*). |
| `core/platform/haptics.ts` | `@capacitor/haptics` üzerinden yerel mobil titreşim motorunu süren dokunsal geri bildirim köprüsü. |

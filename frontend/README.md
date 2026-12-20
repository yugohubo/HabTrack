# `frontend/` — Ekran ve PWA Uygulama Odası

HabTrack'in masaüstü ve mobil tarayıcılarda çevrimdışı (*offline-first PWA*) çalışan `React + TypeScript + Vite` ön yüz uygulamasıdır.

## Klasör ve Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `frontend/package.json` | Ön yüz paket bağımlılıkları ve çalıştırma komutları (`dev`, `build`, `preview`). |
| `frontend/vite.config.ts` | Vite geliştirme sunucusu (`5173` portu ve yerel ağ `host` paylaşımı) ayarları. |
| `frontend/tsconfig.json` | Katı (*strict*) TypeScript derleyici kuralları. |
| `frontend/index.html` | Sayfa kabuğu, PWA meta etiketleri ve `Space Grotesk` / `JetBrains Mono` font bağlantıları. |
| `frontend/capacitor.config.ts` | Capacitor yerel mobil uygulama yapılandırması (`com.experiencia.habtrack`, `#050507` açılış zemini). |
| `frontend/android/` | Yerel Android Studio / Gradle projesi ve özel vektör uygulama ikonları (`.apk` üretimi). |
| `frontend/public/` | PWA manifestosu (`manifest.webmanifest`), uygulama ikonu (`icon.svg`) ve çevrimdışı önbellek servisi (`sw.js`). |
| `frontend/src/` | Tüm modüler uygulama kaynak kodları (`i18n`, `styles`, `ui`, `core`, `features`). |

## Sık Kullanılan Komutlar

```bash
npm run dev      # Canlı geliştirme sunucusunu başlatır
npm run build    # TypeScript kontrolü yapar ve üretim paketini dist/ içine derler
```

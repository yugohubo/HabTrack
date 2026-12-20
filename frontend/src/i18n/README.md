# `frontend/src/i18n/` — Merkezi Metin ve Çoklu Dil Katmanı

Bileşenlerin içinde sabit metin (*hardcoded string*) tutmamak ve ileride yeni diller ekleyebilmek için kurulan merkezi sözlük modülüdür.

## Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `i18n/locales/tr.ts` | Uygulamadaki tüm Türkçe yazılar (`BAŞLA`, `YENİLE`, `ÇALMA LİSTESİ ↗`, `Flow`, `Frame`, başlıklar, uyarılar, gün/ay adları). Metinleri düzenlemek için yalnızca bu dosyayı değiştirmen yeterlidir. |
| `i18n/index.tsx` | `I18nProvider` sarmalayıcısı ve bileşenlerin metinlere erişmesini sağlayan `useI18n()` kancası. |

## İleride Yeni Dil Nasıl Eklenir?
1. `i18n/locales/en.ts` dosyası oluşturulup `Dictionary` tipine uygun olarak doldurulur.
2. `i18n/index.tsx` içindeki `SupportedLocale` tipine `'en'` eklenir ve Ayarlar ekranından `setLocale('en')` çağrılır.

# `frontend/src/styles/` — Bölünmüş Tasarım Sistemi (CSS)

Görsel kuralların tek bir dev dosyada karışmaması için stiller üç katmana ayrılmıştır.

## Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `styles/tokens.css` | `:root` altındaki renk kodları (`--bg-canvas`, `--border-default`), yazı tipleri (`Space Grotesk`, `JetBrains Mono`), köşe keskinlikleri ve geçiş hızları. |
| `styles/layout.css` | Arkaplan ızgarası, `.noir-shell` sayfa çerçevesi, üst başlık, Saf Odak Karartması (`.in-deep-flow`), ortak buton/panel sınıfları ve en alttaki subliminal `Flow \| Frame` geçiş barı. |
| `styles/modules.css` | Odak sayacı (`focus`), alışkanlık listesi (`habits`), gün izi (`imprint`) ve `Frame` analitik kartlarının (`QuantumHeatmap`, `ResonanceFrame` vb.) özel stilleri. |

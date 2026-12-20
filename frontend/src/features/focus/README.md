# `frontend/src/features/focus/` — Konsantrik Odak Portalı ve Akustik Eşik

`Flow` ekranının merkezinde yer alan konsantrik odak sayacı, görev eşleştirme şeridi ve çember altı **Frekans Kapsülü + Akustik Eşik (Bottom Sheet)** modülüdür.

## Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `focus/FocusDeck.tsx` | Ekran kilidine dayanıklı (`endTimestamp`) odak sayacı, tamamlanmamış görevleri filtreleyen özel görev bağlama seçicisi ve çember altı **Frekans Kapsülü** yöneticisi. |
| `focus/ConcentricRings.tsx` | 60fps kinetik yörünge halkaları, ateşleme şok dalgası ve merkezde `BAŞLA` komutasını birleştiren SVG odak portalı. |
| `focus/AcousticSheet.tsx` | Çemberi aşağı itmeden ekranın altından yükselen **Akustik Eşik** paneli: çevrimdışı WebAudio frekansları (`40Hz Gamma`, `10Hz Alpha`, `Derin Doku Brown Noise`) ve temiz isimli **Kişisel İstasyonlar** yöneticisi. |

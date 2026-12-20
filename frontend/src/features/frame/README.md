# `frontend/src/features/frame/` — Kadraj, Planlama ve Telemetri (`Frame` Katmanı)

Yaşanan günlerin yukarıdan okunduğu ve haftalık/günlük akışın kurgulandığı analitik katmandır.

## Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `frame/FramePage.tsx` | `Frame` ana konteyneri; KPI'ları, Akış Planlayıcıyı, Kuantum Isı Haritasını, Rezonans Kadrajını ve `.JSON` yedeklemeyi birleştirir. |
| `frame/WeeklyFlowPlanner.tsx` | **Haftalık & Günlük Akış Planlayıcı:** `HAFTALIK ŞABLON` (`PZT..PAZ` 7'li matris) ile kalıcı ritmi kurar; `GÜNLÜK AKIŞ` sekmesiyle haftanın kalanını hiç bükmeden seçili bir tarihin akışını düzenler. |
| `frame/KpiGrid.tsx` | Aktif seri, 30 günlük tutarlılık, toplam kilit ve derin odak süresi matrisi. |
| `frame/QuantumHeatmap.tsx` | Pazartesi–Pazar hizalı `7×4` Kuantum Orbital ısı haritası `<canvas>` motoru. |
| `frame/ResonanceFrame.tsx` | 4 yaşam ekseninin dengesine göre akan canlı enerji ve rezonans `<canvas>` alanı. |
| `frame/FrequencyChart.tsx` | Son 30 günün dikey tamamlanma yoğunluğu spektrumu. |
| `frame/StreakTable.tsx` | Alışkanlık bazlı aktif/rekor seriler ve son 14 günlük ikili ritim tablosu. |

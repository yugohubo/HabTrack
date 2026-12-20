# `frontend/src/core/audio/` — Donanım Tamponlu Çevrimdışı Frekans Motoru

Harici bağlantıya veya ses dosyasına ihtiyaç duymadan ekran kapalıyken bile sıfır takılmayla çalışan çevrimdışı ses katmanıdır.

## Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `core/audio/synthEngine.ts` | Faz-sürekli 16-bit Stereo `44.1kHz` PCM `.WAV` tamponlarını bellekte tek sefer üretir (`40Hz Gamma`, `10Hz Alpha`, `Derin Doku Brown Noise`) ve donanım `<audio loop>` hattı + Android `FlowTimerService` medya kilidi üzerinden pürüzsüz çalar. |

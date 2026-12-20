# `backend/` — Python Arka Uç & YZ Asistan Odası (Faz 2 & Faz 3)

Bu klasör, HabTrack'in **Python (`FastAPI`)** tabanlı sunucu, veritabanı senkronizasyonu ve **YZ Asistanı** katmanı için ayrılmıştır.

## Ön Yüz (`frontend/`) ile Nasıl Konuşacak?

1. `frontend/src/core/types.ts` içindeki veri yapıları (`Habit`, `HabitCompletion`, `FocusSession`, `DailyImprint`), burada Python `Pydantic` modelleri olarak birebir karşılık bulacaktır.
2. `frontend/src/core/storage/repository.ts` katmanı, yerel hafızadaki (`LocalStorage`) verileri `HTTP / JSON REST API` üzerinden buradaki `FastAPI` uç noktalarına senkronize edecektir.
3. **YZ Kürasyon & Analiz:** Python katmanı; tamamlanma saatlerini (`completedAt`), 4-eksen denge kaymalarını ve kullanıcının bıraktığı tek satırlık **Gün İzlerini (`DailyImprint`)** okuyarak kişisel içgörüler ve alışkanlık/atmosfer önerileri üretecektir.

## Planlanan Alt Yapı

| Planlanan Yol | Görevi |
| :--- | :--- |
| `backend/pyproject.toml` | `uv` ile yönetilen Python bağımlılıkları (`fastapi`, `uvicorn`, `sqlmodel` / `pydantic`, LLM SDK). |
| `backend/app/main.py` | FastAPI giriş noktası ve CORS yapılandırması. |
| `backend/app/schemas.py` | Ön yüz ile paylaşılan JSON veri şemaları. |
| `backend/app/routes/` | Senkronizasyon ve YZ asistan uç noktaları (`/api/sync`, `/api/assistant`). |
| `backend/app/services/ai_curator.py` | Kullanıcı verisini yorumlayan YZ asistan ve kürasyon mantığı. |

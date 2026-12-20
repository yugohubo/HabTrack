# `frontend/src/features/habits/` — Günlük Alışkanlık Protokolü (`Flow`)

Günlük alışkanlıkların tek dokunuşla işaretlendiği, odak portalına bağlandığı ve basılı tutarak (*long-press*) özelleştirildiği modüldür.

## Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `habits/HabitChecklist.tsx` | Kategori filtre şeridi, tek dokunuşla kilitleme, `◎` odak eşleştirme butonu ve 440ms basılı tutma (*long-press*) algılayıcısı. |
| `habits/HabitSettingsModal.tsx` | Göreve basılı tutulduğunda açılan ayarlar paneli: ad değiştirme, eksen seçimi, varsayılan odak süresi (`15D–90D`), sıralama, doğrudan odağa bağlama ve geçmişi bozmadan arşivleme (`archived: true`). |
| `habits/AddHabitForm.tsx` | `+ EKLE` butonuna tıklandığında açılan yeni alışkanlık oluşturma formu. |

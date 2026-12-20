# HABTRACK — Proje Takip Çizelgesi (`timeline.md`)

Bu belge, HabTrack (*Experiencia*) projesinin başlangıcından itibaren tamamlanan adımlarını ve önümüzdeki geliştirme hedeflerini **öncelik sırasına göre** takip ettiğimiz ana merkezdir.

---

## ✅ Tamamlanan Kilometre Taşları (Geçmiş Özeti)

### Aşama 1: Konsept, Mimari ve İlk Prototip *(5 Aralık 2026)*
- [x] Yerel-öncelikli (*local-first*), hafif ve ileride buluta/YZ'ye ölçeklenebilir `React + TypeScript + Vite` PWA altyapısının kurulması.
- [x] Bilgisayar ortamına `Node.js LTS` kurulumu ve yerel sunucu kısayolunun (`start-habtrack.bat`) hazırlanması.
- [x] **Noir Kinetic Minimalism** görsel dilinin kodlanması (`#050507` obsidyen zemin, `1px` Swiss ızgarası, `Space Grotesk` + `JetBrains Mono` tipografisi).
- [x] 4 ana yaşam ekseniyle (`DERİN ÇALIŞMA`, `ÜRETİM`, `ZİHİN`, `BEDEN`) 8 maddelik hazır başlangıç alışkanlık protokolünün oluşturulması.
- [x] Konsantrik halkalı odak sayacı ve `ÇALMA LİSTESİ ↗` / `Değiştir` bağlantı yapısının kurulması.

### Aşama 2: Kuantum Isı Haritası ve *Experiencia* Felsefesi *(5 Aralık 2026)*
- [x] Düz/pikselli kutular yerine, Hidrojen atomu enerji orbitallerini çağrıştıran yüksek çözünürlüklü `<canvas>` ısı haritası motorunun yazılması.
- [x] Isı haritasının Pazartesi–Pazar hizalı **4 haftalık (`7×4`)** takvim düzenine oturtulması, ay/yıl başlıklarının eklenmesi.
- [x] Kenarlarda derin uzay karanlığına sönümlenen, merkezde kor/ateş çekirdeğine yanan **5'li Mor Tema Seçkisinin** (`OBSIDYEN KOR`, `KOZMİK İNDİGO`, `MAGMA AMETİST`, `NEON ALEV`, `DERİN BULUTSU`) eklenmesi.
- [x] **`Flow` · `Frame` · `Experiencia`** felsefesinin netleştirilmesi ve ana `README.md` manifestosunun yazılması.
- [x] Alt geçiş barının çerçevesiz, *subliminal* `Flow | Frame` eşiğine dönüştürülmesi.
- [x] `Flow` katmanına **Saf Odak Karartması** ve tek satırlık **Günün İzi (`DailyImprint`)** köprüsünün eklenmesi.
- [x] `Frame` katmanına **4-Eksen Rezonans Kadrajı** (elmas simetri ve uyum skoru) eklenmesi.

### Aşama 3: Modüler Mimari, `i18n` ve Telefon Erişimi *(6 Aralık 2026)*
- [x] Projenin `frontend/`, `backend/` ve `design/` olarak 3 ayrı odaya ayrılması.
- [x] Tüm arayüz metinlerinin bileşenlerden çıkarılıp merkezi sözlük dosyasında (`frontend/src/i18n/locales/tr.ts`) toplanması.
- [x] CSS ve özellik bileşenlerinin küçük, tek görevli modüllere ayrılması (`ui/`, `core/`, `features/focus`, `habits`, `imprint`, `frame`).
- [x] Projedeki her klasörün içine dosya yollarını ve görevlerini özetleyen `README.md` rehberlerinin eklenmesi.
- [x] Yerel Wi-Fi üzerinden telefon erişiminin doğrulanması ve sistemdeki `Android Studio (OpenJDK 21 + Android SDK 36)` altyapısının teyit edilmesi.
- [x] **[HIGH]** Odak sayacının ekran kilidi ve arka plana dayanıklı **gerçek zaman damgası (`endTimestamp`)** motoruna yükseltilmesi.

### Aşama 4: Mobil Ergonomi, Koyu/Açık Tema, Capacitor & İlk `.apk` Çıktısı *(7–8 Aralık 2026)*
- [x] Telefonda işletim sistemi klavyesinin *immersion* bozmasını önleyen yerleşik **Noir Minimalist Türkçe Klavye (`NoirKeyboard.tsx`)** ve gündüz kullanımına özel **Swiss Architectural Paper Açık Tema (`Koyu | Açık`)** entegrasyonu.
- [x] `IndexedDB` + `LocalStorage` çift katmanlı kalıcı depolama, günlük otomatik yedek halkası, `UUID` + `Soft Delete` (`archived: true`) ve `.JSON` İçe/Dışa Aktar altyapısının tamamlanması (`repository.ts`).
- [x] `@capacitor/haptics` ile telefonun titreşim motorunu süren fiziksel dokunsal geri bildirim köprüsünün (`src/core/platform/haptics.ts`) tüm kritik etkileşimlere bağlanması.
- [x] `@capacitor/android` ve Gradle (`JDK 21` + `Android SDK 36`) ile özel konsantrik halkalı ikonlu ilk yerel **`HabTrack-mvp.apk`** paketinin derlenmesi ve tek tıkla yeniden derleme betiğinin (`build-apk.bat`) hazırlanması.

### Aşama 5: İlk Saha Testi İyileştirmeleri, Sürükle-Bırak & Yerel Bildirim *(9 Aralık 2026)*
- [x] *Sublime* dil sadeleştirmesi (`GÜNLÜK DOKU`, `GÖREV`, `AKIŞ OLUŞTURUCU`) ve çift oluşturucu kalabalığının tek yalın alt tetikleyiciye indirilmesi (`tr.ts`, `HabitChecklist.tsx`).
- [x] Açık temada ters butonlarda ve satır sağ aksiyonunda oluşan siyah basma kararmasının (CSS özgüllük çakışmasının) giderilmesi (`layout.css`, `modules.css`).
- [x] `+ GÖREV BAĞLA` seçicisinde gün içinde tamamlanmış görevlerin gizlenmesi ve Android sistem menüsü yerine temaya tam uyumlu özel seçicinin kurulması (`FocusDeck.tsx`).
- [x] Satır sağ butonunun tek dokunuşluk **Ayar** ikonuna dönüştürülmesi; satıra basılı tutmanın (`320ms`) canlı **Sürükle-Bırak (`Drag & Drop`)** sıralamaya yükseltilmesi (`HabitChecklist.tsx`, `App.tsx`).
- [x] Mobil **Noir Klavyenin** büyütülmesi (`52px` tuş yüksekliği) ve `click` yerine senkron `pointerdown` + canlı tampon motoruna geçirilerek **`0ms` sıfır gecikmeli** hale getirilmesi (`NoirKeyboard.tsx`).
- [x] `@capacitor/local-notifications` ile ekran kapalıyken odak süresi dolduğunda tam saniyesinde düşen **"Akış tamamlandı"** yerel bildiriminin eklenmesi (`core/platform/notifications.ts`).

### Aşama 6: Saha Testi #2 — Donanım Ses Hattı, `setAlarmClock` & Birikimli Görevler *(10 Aralık 2026)*
- [x] Android Doze moduna ve uygulamadan çıkmaya %100 dayanıklı yerel **`FlowAlarmReceiver` (`AlarmManager.setAlarmClock` + `USE_EXACT_ALARM`)** ve kilit ekranında canlı geri sayım (`Chronometer`) gösteren **`FlowTimerService` (`ForegroundService`)** katmanının yazılması.
- [x] Kulaklıkta ekran kapalıyken yaşanan ses donması/çıtırtısını gidermek için saf `OscillatorNode` yerine tam faz-sürekli **16-bit Stereo `44.1kHz` PCM `.WAV`** tamponu + donanım `<audio loop>` + yerel medya `WakeLock` motoruna geçilmesi (`synthEngine.ts`).
- [x] Arka plandan çıkıldığında bağlı görevin kopmaması için `pairedHabitId` bilgisinin doğrudan kalıcı sayaç metadatasına gömülmesi (`FocusDeck.tsx`, `App.tsx`).
- [x] Mobil klavyede sayı/boşluk sonrası büyük harf kalma hatasının (`"45 Dk"` → `"45 dk"`) düzeltilmesi ve tek görev oluşturucunun listenin en üstüne (`+ YENİ GÖREV`) taşınması (`NoirKeyboard.tsx`, `HabitChecklist.tsx`).
- [x] Gün içinde aynı görevden birden fazla kez yapabilmeyi sağlayan **Birikimli (`Additive` / `×1, ×2, ×3...`)** görev modunun eklenmesi ve `Frame` ısı haritası / rezonans enerjisine bağlanması (`calculations.ts`).

### Aşama 7: Saha Testi #3 — Gapless `AudioTrack`, 64-Bit Alarm Yaması & Odağa Bağlama UX'i *(11 Aralık 2026)*
- [x] Capacitor 9 `PluginCall.getDouble()` metodunun 64-bit `Long` zaman damgalarında `null` dönme hatasının `FlowNativePlugin.java` içinde giderilmesi ve 24dp durum çubuğu bildirim ikonunun (`ic_stat_habtrack.xml`) eklenmesi.
- [x] HTML5 `<audio loop>` döngü sonu ~1sn sessizlik boşluğunu ortadan kaldırmak için doğrudan yerel Android `AudioTrack` (`NativeGaplessSynth.java` — `THREAD_PRIORITY_URGENT_AUDIO` dairesel PCM akışı) ve masaüstü `AudioBufferSourceNode.loop` mimarisine geçilmesi (**0.000ms boşluksuz döngü**).
- [x] `GÜNLÜK DOKU` satırlarında yanlışlıkla görev tamamlamayı önleyen ve hızı artıran yeni etkileşim düzeni: **Sol kutucuk = Tamamla**, **Satır gövdesi = Odağa Bağla**, **Basılı tut = Sürükle-Bırak**, **Sağ ikon = Ayarlar** (`HabitChecklist.tsx`).

### Aşama 8: Haftalık & Günlük Akış Planlayıcı ve Günü Bükmeyen Esneklik *(13 Aralık 2026)*
- [x] Odak süresi dolduğunda bağlı görevin otomatik tamamlanmasının garantilenmesi ve bildirimde tamamlanan görev adının (`"✓ Tamamlandı: {görev}"`) canlı senkronizasyonu (`FocusDeck.tsx`, `App.tsx`).
- [x] Mobil dokunmatik ekranlarda sürükle-bırak sonrası yapışık kalan satır `:hover` renginin giderilmesi (`modules.css`, `HabitChecklist.tsx`).
- [x] `Frame` katmanına **Haftalık Şablon Matrisi (`PZT..PAZ`)** ve **Tarih Bazlı Günlük Akış Planlayıcı** eklenmesi (`WeeklyFlowPlanner.tsx`); `Flow` içinde haftanın kalan günlerini bükmeyen **Sadece Bugün** / **Bugünlük Çıkar** / **Başka Günden Bugüne Çek** (`dayOverrides`) sisteminin kurulması.

### Aşama 9: Saha Testi #5 — Birikimli Tekillik Mührü, Sessiz Başlangıç, Odak Onayı & Eksen Renkleri *(14 Aralık 2026)*
- [x] Birikimli (`Additive`) görevlerde odak süresi bittiğinde veya Android bildirimine basıldığında oluşan ekstra sayaç binmesinin (`+2/+3`) çift katmanlı tekillik mührüyle (`activeEndTsRef` + `lastCompletedEndTs` + deterministik `focus-${endTimestamp}`) kökünden çözülmesi (`FocusDeck.tsx`, `App.tsx`).
- [x] Odak başladığında (`BAŞLA`) otomatik frekans/müzik çalmasının kapatılması; sesin yalnızca kullanıcı Frekans Kapsülünden açtığında devreye girmesi (`FocusDeck.tsx`).
- [x] Halihazırda aktif bir odak görev ataması varken başka göreve dokunulduğunda mevcut ve yeni görevi gösteren **Odak Değişimi** onay penceresinin eklenmesi (`App.tsx`, `modules.css`).
- [x] Görev satırlarının altındaki kategori kutucuklarının (`cat-tag`) Koyu ve Açık temada kendi yaşam ekseni renkleriyle boyanması (`HabitChecklist.tsx`, `WeeklyFlowPlanner.tsx`, `modules.css`).

### Aşama 10: v1.0 Ship Kurgusu — 5. Eksen (`YARATIM`), `Frame` Görev Merkezi & Hedefli Birikimli Mod *(17 Aralık 2026)*
- [x] **`YARATIM` (`YR-03`)** yaşam ekseninin eklenmesi ve `Enerji & Rezonans` motorunun **5-Kutuplu Beşgen Simetri** (`ZİHİN`, `DERİN Ç.`, `YARATIM`, `BEDEN`, `ÜRETİM`) yapısına yükseltilmesi (`ResonanceFrame.tsx`, `calculations.ts`).
- [x] Görev oluşturmanın `Flow` ekranından kaldırılıp `Flow`'un saf odak/uygulama katmanı haline getirilmesi; `Frame -> Haftalık Akış Planlayıcı`'nın hemen altına kendi satırının ortasında geniş **`+ YENİ GÖREV EKLE`** merkezinin kurulması (`HabitChecklist.tsx`, `FramePage.tsx`).
- [x] `Frame` Planlayıcıda tüm görevlerin 7 günün tamamından tek tek çıkarılabilmesi (`0 Gün / Pasif` desteği) ve satır içi doğrudan **Düzenle (`⚙`) + Onaylı Kalıcı Sil (`SİL`)** kontrollerinin eklenmesi (`WeeklyFlowPlanner.tsx`, `App.tsx`).
- [x] Birikimli görevlerde günlük **Hedef Adet Seçimi (`2×..20×`, örn. `1/3, 2/3, 3/3`)** ve her tekrarın günlük `%` çubuğuna, eksen rezonansına ve Kuantum Isı Haritası orbital enerjisine oransal yansımasının kodlanması (`AddHabitForm.tsx`, `HabitSettingsModal.tsx`, `calculations.ts`).

### Aşama 11: v1.0.0 Kriptografik Release Hattı, Küme Birleşimli Veri Uzlaştırma & Ship Hazırlığı *(20 Aralık 2026)*
- [x] `LocalStorage` ve `IndexedDB` arasında skaler kayıt sayısı karşılaştırması yerine **Tekrarsız Küme Birleşimi + Son Yazım Kazanır (`Set-Union + Last-Write-Wins`)** uzlaştırma algoritmasına (`reconcileSnapshots`) geçilmesi (`repository.ts`, `App.tsx`).
- [x] Gizli imza anahtarlarını (`*.jks`, `keystore.properties`) ve derleme ikililerini Git'ten izole eden kök `.gitignore` kalkanının kurulması.
- [x] RSA-2048 `habtrack-release.jks` üretim anahtarının oluşturulması, `build.gradle` koşullu V1+V2 imzalama + R8 küçültme motorunun bağlanması ve tek tıkla imzalı **`HabTrack-v1.0.0.apk`** üreten `build-release-apk.bat` hattının doğrulanması.

---

## 🎯 Aktif Yol Haritası ve Öncelikli Görevler

### 🔴 HIGH PRIORITY *(MVP Acil Kilit Hedefleri)*
- [x] **Cihaz İçi Kalıcı Veri Depolama (`IndexedDB` + Günlük Otomatik Yedek + `.JSON` İçe/Dışa Aktar):** `navigator.storage.persist()` kalıcı kilit, çift katmanlı `IndexedDB` + `LocalStorage` senkronu ve `.JSON` yedek geri yükleme (`repository.ts`) tamamlandı.
- [x] **Görev Ekleme (`AddHabit`) Mimari Stüdyo UI Tasarımı:** Çerçevesiz tipografik giriş hattı, renk kodlu 4-hücreli Eksen Matrisi ve kamera kadranı tarzı bölümlü Süre Cetveli ile yeniden tasarlandı (`AddHabitForm.tsx`).
- [x] **Ekran Kilidine Dayanıklı Sayaç Motoru:** Telefon ekranı kilitlendiğinde veya sekme değiştiğinde geri sayımın donmaması için `endTimestamp` + `visibilitychange` senkronizasyonu (`FocusDeck.tsx`).
- [x] **Capacitor & Android `.apk` Kurulumu:** `frontend/` projesinin `@capacitor/android` ile yerel Android paketine sarılması (`com.experiencia.habtrack`), özel konsantrik ikonların tanımlanması ve telefona doğrudan kurulabilir ilk MVP `HabTrack-mvp.apk` çıktısının alınması (`capacitor.config.ts`, `build-apk.bat`).
- [x] **Haptic Feedback (Dokunsal Deneyim) Köprüsü:** Alışkanlık kilitleme, basılı tutma eşiği, odak sayacı ateşleme/bitiş, klavye tuşları ve tüm günü tamamlama için telefonun yerel titreşim motorunu kullanan `src/core/platform/haptics.ts` modülü tamamlandı.

### 🟠 MEDIUM PRIORITY *(Veri Bütünlüğü, Takvim Planlama & Uygulama İçi Ses)*
- [x] **Arşivleme (`Soft Delete`) ve `UUID` Kimlik Yapısı:** Silinen alışkanlıkların geçmiş `Frame` istatistiklerini bozmaması için arşivleme mantığı (`archived: true`) ve evrensel benzersiz kimlik (`crypto.randomUUID()`) geçişi.
- [x] **Takvimsel Görev Özellikleri (Haftalık Gün Seçimi & Günü Bükmeyen Esneklik):** `Frame` içinde 7 günlük haftalık şablon matrisi + tarih bazlı gün planlama (`WeeklyFlowPlanner.tsx`) ve `Flow` içinde haftanın kalanını bozmadan tek güne özel görev esnetme (`dayOverrides` / `onlyDate`) tamamlandı.
- [x] **Uygulama İçi Binaural & Atmosfer Ses Motoru (`Akustik Eşik`):** Harici linke gerek kalmadan gerçek zamanlı **Binaural Odak Dalgaları** (*40Hz Gamma*, *10Hz Alpha*) ve *Derin Doku Brown Noise* üreten WebAudio motoru (`synthEngine.ts`), çember altı **Frekans Kapsülü** ve temiz isimli **Kişisel İstasyonlar** alt paneli (`AcousticSheet.tsx`) tamamlandı.

### 🟡 LOW PRIORITY *(Yedekleme & Veri Kurtarma)*
- [x] **`.JSON` Yedekten Geri Yükleme (`Import`):** Dışa aktarılan `.json` veri dosyasını doğrulayarak tek tıkla uygulamaya geri yükleme özelliği (`FramePage.tsx`).

### ⚪ LOWEST PRIORITY *(Mobil Ekran Ergonomisi)*
- [ ] **Mobil UI Yerleşim İnce Ayarı:** Telefon ekranında sıkışık duran kartların, iç boşlukların (`padding`) ve üst/alt `safe-area` alanlarının mobil ergonomiye göre ferahlatılması.

---

## 🎨 Tasarım & *Experiencia* Derinleştirmeleri
- [x] Konsantrik çemberin `BAŞLA` ile tek bir merkezde birleşmesi (`[Immersion First!]`), yüksek parlaklık/kontrast yükseltmesi ve 60fps kinetik yörünge + şok dalgası animasyonu (`ConcentricRings.tsx`).
- [x] `Flow` ↔ `Frame` sayfa geçişlerinde kaydırma konumunun her zaman en üste (`0, 0`) sıfırlanması (`App.tsx`).
- [x] Telefonda immersion'ı bozan işletim sistemi klavyesi yerine sanat stiliyle tam uyumlu özel **Noir Minimalist Türkçe Klavye (`NoirKeyboard.tsx`)** entegrasyonu.
- [x] Gündüz/dış mekan kullanımına uygun **Swiss Architectural Paper Açık Tema (`Light Mode`)** tasarımı; Konsantrik Çember, Kuantum Isı Haritası, 4-Eksen Rezonans ve Mobil Klavyenin açık temaya tam uyumu (`ThemeProvider.tsx`).
- [x] Odak başlatma/mod terminolojisinin `BAŞLA` (`BEGIN`) olarak sadeleştirilmesi (`tr.ts`).
- [x] Görevler ile odak sayacı arasında doğrudan bağlantı/eşleştirme (`◎` ve otomatik süre/tamamlama senkronizasyonu).
- [x] Görevlerin üzerine basılı tutunca (*Long-Press*) açılan detaylı Görev Ayarları paneli (`HabitSettingsModal.tsx`).
- [x] `Frame` sayfasında **Günün İzi** metni için kesme işaretsiz, *Cormorant Garamond Italic* imza (*signature*) tipografisi.
- [x] **4-Eksen Rezonans Kadrajının** istatistik dengesine göre kaotik türbülans veya saf harmonik akış üreten canlı `<canvas>` enerji alanına yükseltilmesi (`ResonanceFrame.tsx`).
- [ ] İleride dil seçimi ve genel tercihler için yalın bir **Ayarlar** katmanı.

---

## 🚀 Faz 2 & Faz 3 *(Ölçekleme, Metrik Tasarımı ve Zeka Katmanı)*
- [ ] **Faz 2 — Python Backend (`FastAPI`):** `backend/` klasöründe veritabanı ve çoklu cihaz senkronizasyon API'sinin kurulması.
- [ ] **Gelecek Faz — Gerçek Metrik Tanımı & İleri Analitik *(Ertelendi)*:** Doğru metriklerin tanımlanması; YZ entegrasyonu çekirdek deneyim kusursuzlaşana kadar ileri bir faza ertelendi.

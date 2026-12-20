# HABTRACK — *Experiencia* (`v1.0.0`)

> *"Akışın içindeyken ölçmezsin, yaşarsın. Bir adım geri çekildiğinde ise yaşadıkların bir çerçeveye dönüşür."*

**HabTrack**, alışkanlık takibini **immersion first** prensibiyle birleştiren, bilinçli bir yaşam ve odak deneyimine (**Experiencia**) dönüştürmek için tasarlanmış iki katmanlı, yerel-öncelikli bir kişisel uygulamadır.

Deneyim için: https://yugohubo.github.io/HabTrack/


<img src="design/screenshots/flow_dark.jpeg" alt="Flow Dark" width="300"> ; <img src="design/screenshots/flow_light.jpeg" alt="Flow Light" width="300">


---

## İndirme & Kurulum (Android & Web/iOS PWA)

- **Android (`.apk`):** GitHub **Releases** sekmesinden en güncel imzalı **`HabTrack-v1.0.0.apk`** paketini indirip doğrudan telefonuna kurabilirsin (ekran kapalıyken donanım saatli bildirim, kilit ekranı sayacı ve pürüzsüz çevrimdışı binaural/atmosfer sesi dahil).
- **Web & iOS (PWA):** Tarayıcıda veya iPhone Safari üzerinde açıp **Paylaş → Ana Ekrana Ekle** adımıyla çevrimdışı tam ekran uygulama olarak kullanabilirsin.

---

## 1. Felsefi Omurga: `Flow` · `Frame` · `Experiencia`

### `Flow` — *Anın İçi (Eylem & Dalga)*
İnsan üretirken, okurken veya derin bir odak (*Lock-In*) halindeyken istatistik düşünmez. **Flow**, geçmişin ve gelecek kaygısının sustuğu şimdiki zamandır. Görev oluşturma kalabalığından arındırılmıştır; yalnızca o günün aktif akışını, konsantrik odak çemberini, çevrimdışı akustik eşiği ve tek satırlık gün izini barındırır.

### `Frame` — *Bütünün İzi (Gözlem & Kurgulama)*
Akış tek başına bırakılırsa uçucudur; **Frame** ise o akışı uzayda görünür kılan ve haftalık ritmi şekillendiren kadrajdır. *Flow* içinde yaşanan her eylem, *Frame* katmanında 5 kutuplu beşgen bir rezonans alanına ve karanlık uzay içinde parlayan kuantum enerji yörüngelerine dönüşür. Yeni görev oluşturma ve haftalık akış planlama yalnızca bu sakin gözlem katmanında yapılır.

<img src="design/screenshots/frame_heat_dark.jpeg" alt="Frame Heat Dark" width="300"> ; <img src="design/screenshots/frame_heat_light.jpeg" alt="Frame Heat Light" width="300">

### `Experiencia` — *Sayıların Ötesindeki Deneyim*
Bir gün yalnızca tamamlanma yüzdesinden ibaret değildir. Seçilen ses frekansı, odaklanılan dakikaların derinliği, beş yaşam ekseni arasındaki simetri ve gün sonunda bırakılan tek bir cümle bir araya geldiğinde **Experiencia** oluşur.

<img src="design/screenshots/Frame_energy_dark.jpeg" alt="Frame Energy Dark" width="300"> ; <img src="design/screenshots/frmae_energy_light.jpeg" alt="Frame Energy Light" width="300">

---

## 2. Beş Yaşam Ekseni

HabTrack, insanı beş tamamlayıcı yaşam ekseninde ele alır:

| Kod | Eksen | Odak Alanı |
| :--- | :--- | :--- |
| `DC-01` | **DERİN ÇALIŞMA** | Kesintisiz bilişsel odak (*Lock-In*) ve zor problemlere giriş |
| `UR-02` | **ÜRETİM** | Somut çıktı, kod/eser teslimi ve sistemli ilerleme |
| `YR-03` | **YARATIM** | Özgün fikir, tasarım, eskiz ve açık uçlu yaratıcı keşif |
| `ZH-04` | **ZİHİN** | Öncelik berraklığı, derin okuma ve zihinsel sükûnet |
| `BD-05` | **BEDEN** | Antrenman, hareket, su tüketimi ve fiziksel canlılık |

---

## 3. Çekirdek Sistem Mimarisi

1. **Çift Katmanlı Kalıcı Veri Kasası (`LocalStorage` + `IndexedDB`):** İlk karede `0ms` senkron açılış için `LocalStorage`, uzun vadeli ACID veri dayanıklılığı ve günlük otomatik yedek halkası için `IndexedDB` birlikte çalışır; açılışta **tekrarsız küme birleşimi (`Set-Union + Last-Write-Wins`)** ile uzlaştırılır ve `.JSON` yedek içe/dışa aktarımı desteklenir.
2. **Saf Fizik & Hesaplama Motoru (`src/core/calculations.ts`):** Arayüzden tamamen bağımsız saf fonksiyonlarla haftalık şablon + günlük esnetme maskelerini (`dayOverrides`), hedefli birikimli görev oranlarını (`1/3, 2/3, 3/3`), 5-eksen beşgen rezonans/kaos dengesini ve `7×4` Kuantum Isı Haritası orbital enerjisini hesaplar.
3. **Yerel Android Donanım Köprüsü (`Capacitor 9` + `FlowNativePlugin`):**
   - **`AlarmManager.setAlarmClock` & `FlowTimerService`:** Ekran kapalıyken ve uygulama arka plandayken Android Doze kısıtlamasına takılmadan tam saniyesinde bildirim düşürür ve kilit ekranında canlı geri sayım gösterir.
   - **`NativeGaplessSynth` (`AudioTrack`):** *40Hz Gamma*, *10Hz Alpha* ve *Derin Odak (Brown Noise)* frekanslarını `URGENT_AUDIO` önceliğinde `0.000ms` döngü boşluğuyla çevrimdışı sentezler.
   - **`NoirKeyboard` & Haptics:** İşletim sistemi klavyesinin odak bölmesini önleyen `0ms` gecikmeli yerleşik Türkçe klavye ve fiziksel titreşim geri bildirimleri.

---

## 4. Proje Klasör Yapısı

| Klasör / Dosya | Açıklama |
| :--- | :--- |
| `frontend/` | `React + TypeScript + Vite` ön yüzü, `i18n` sözlüğü, CSS tasarım sistemi ve `android/` Capacitor yerel projesi. |
| `backend/` | Gelecek fazlar için ayrılmış `Python + FastAPI` bulut senkronizasyon odası. |
| `design/` | *Noir Kinetic Minimalism* görsel referansları ve renk dokusu arşivi. |
| `start-habtrack.bat` | Yerel geliştirme sunucusunu başlatan kısayol (`http://localhost:5173`). |
| `build-apk.bat` | Hızlı yerel test için Debug `.apk` derleyicisi. |
| `build-release-apk.bat` | R8-optimize ve kriptografik imzalı **`HabTrack-v1.0.0.apk`** üretim hattı. |
| `timeline.md` | Başlangıçtan v1.0 yayınına kadar tüm mühendislik kilometre taşları. |

---

## 5. Geliştirme & Derleme

```bash
cd frontend
npm install
npm run dev      # Geliştirme sunucusu (http://localhost:5173)
npm run build    # TypeScript doğrulaması + Vite üretim paketi
```

Windows üzerinde doğrudan kök dizindeki **`build-release-apk.bat`** dosyasına çift tıklayarak imzalı `HabTrack-v1.0.0.apk` dağıtım paketini üretebilirsin.

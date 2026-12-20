# `frontend/src/` — Ön Yüz Kaynak Kod Haritası

Kaynak kodlar, neyin nerede olduğunun ilk bakışta anlaşılması ve kolayca düzenlenebilmesi için **5 net modüle** ayrılmıştır.

## Klasör ve Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `src/i18n/` | **Dil ve Metin Merkezi:** Uygulamadaki tüm buton, başlık ve arayüz metinleri (`locales/tr.ts`). Yazı değiştirmek için bakılacak ilk yerdir. |
| `src/styles/` | **Tasarım Sistemi:** Renk/font değişkenleri (`tokens.css`), sayfa iskeleti (`layout.css`) ve modül stilleri (`modules.css`). |
| `src/ui/` | **Ortak UI Yapı Taşları:** Yeniden kullanılabilir `Panel`, `Button` ve alttaki subliminal `Flow | Frame` geçiş bileşeni (`SubliminalNav`). |
| `src/core/` | **Çekirdek Veri & Hesaplama Motoru:** Veri tipleri (`types.ts`), başlangıç alışkanlıkları/temalar (`config.ts`), **tüm formül ve skorların toplandığı merkezi hesaplama dosyası (`calculations.ts`)** ve yerel kayıt katmanı (`storage/repository.ts`). |
| `src/features/` | **Özellik Modülleri:** `focus/`, `habits/`, `imprint/` ve `frame/` alt klasörlerinde her özelliğin kendi izole bileşenleri. |
| `src/App.tsx` | Üst başlığı, `Flow` ve `Frame` katmanlarını ve veri akışını birbirine bağlayan ana çatı bileşen. |
| `src/main.tsx` | React uygulamasını başlatan, CSS dosyalarını ve `I18nProvider` dil sağlayıcısını yükleyen giriş noktası. |

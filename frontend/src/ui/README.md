# `frontend/src/ui/` — Ortak UI Yapı Taşları

Uygulama genelinde tekrar kullanılan, iş mantığından bağımsız atomik arayüz bileşenleridir.

## Dosya Özeti

| Yol | Görevi |
| :--- | :--- |
| `ui/Panel.tsx` | Tüm kartların paylaştığı `.noir-panel` çerçevesi ve isteğe bağlı sağ/sol üst başlık şeridi (`panel-bar`). |
| `ui/Button.tsx` | Standart (`default`), ters kontrastlı (`inverted`) ve küçük (`micro`) boyut varyantlarına sahip mekanik Noir buton bileşeni. |
| `ui/SubliminalNav.tsx` | Ekranın altında çerçevesiz süzülen `Flow \| Frame` katman geçiş eşiği (dalga filamanı ve optik köşe işaretleriyle). |
| `ui/NoirKeyboard.tsx` | Mobil cihazlarda işletim sistemi klavyesini bastıran (`inputMode="none"`) ve sanat stiliyle tam uyumlu Türkçe Q / Sembol sanal klavyesini sunan `NoirKeyboardProvider` + `NoirInput` bileşeni. |
| `ui/ThemeProvider.tsx` | `Noir` (Koyu) ve `Swiss Paper` (Açık) temaları arasında geçişi, yerel hafıza kaydını ve telefon durum çubuğu rengini yöneten tema sağlayıcısı (`useTheme`). |

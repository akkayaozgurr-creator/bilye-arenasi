# Üçüncü taraf kaynaklar

## TikTok Oyun Fabrikası
Kaynak: https://github.com/furkancavlak/tiktok-oyun-fabrikasi
Yazar: Furkan Cavlak ve katkıcılar, 2026.
Lisans: MIT — licenses/tiktok-oyun-fabrikasi-MIT.txt.

lib/tiktok.mjs içindeki hediye alanı normalizasyonu ve seri tamamlanma filtresi, kopru.js içindeki cevir / hediyeKimlik yaklaşımından uyarlanmıştır. 3D konvoy kamera rejisi incelenmiş; Bilye Arenası'nın kamera konumları, yarış sıralaması ve kayıt tabanlı tekrar sistemi yeni yazılmıştır. Orijinal oyunun sesleri, grafikleri ve markası kullanılmaz.

## Çalışma bağımlılıkları

- three 0.170.0 — MIT — https://github.com/mrdoob/three
- ws 8.23.0 — MIT — https://github.com/websockets/ws
- tiktok-live-connector 2.5.0 — AGPL-3.0-only — https://github.com/zerodytrash/TikTok-Live-Connector
- TikTok bağlantısının geçişli bağımlılıkları dahil her paketin LICENSE dosyası node_modules içinde korunur.
- Node.js — licenses and third-party notices in portable node/LICENSE.

Windows paketleme aracı AGPL lisanslı TikTok connector ve proto için npm'in sürüm metadata'sındaki gitHead ile eşleşen kaynak arşivlerini third-party-sources içine indirir. Paketleme kaynak veya lisans indirmesi başarısızsa durur. Test araçları (Playwright) Windows yayıncı paketine dahil değildir.

- cannon-es 0.20.0: MIT, https://github.com/pmndrs/cannon-es — 3D katı cisim fiziği; lisansı node_modules/cannon-es/LICENSE içinde.

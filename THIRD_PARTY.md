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

## 0.4 surface textures

Poly Haven (CC0): asphalt_02, forrest_ground_01, bark_brown_02, marble_01, snow_02 and aerial_grass_rock. Source pages: https://polyhaven.com/textures and https://polyhaven.com/license.
ambientCG (CC0): Rock063, Metal049A and Concrete034. Source pages: https://ambientcg.com/list and https://ambientcg.com/license.
The 1K source maps from https://github.com/OmniTender-Systems/game-visual-assets were converted to WebP. Relief maps for forest floor, snow and asphalt were derived from their color maps. Other normal and roughness maps come from the material sets.

## 0.5 surface art
New deck, basalt and glacial ice maps layer original panel, fissure, specular and emission patterns on the included CC0 metal, rock and snow scans. The orbital star field and planets are original procedural artwork.

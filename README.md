# 1.7.0 Güncellemesi

YARIŞ ARENASI 1.7.0 — AKICILIK VE BILLBOARD GÜNCELLEMESİ

Kurulum: Oyunu kapatın. data klasörünü yedekleyin. ZIP içeriğini mevcut 0.8.0 veya sonraki oyun klasörüne çıkarıp üzerine yazın. BASLAT.bat ile açın. Tarayıcıda Ctrl+F5 yapın. Akıcı · Net PBR varsayılan moddur. Ultra SSR ağırdır; FPS düşükse otomatik olarak doğrudan PBR görüntülemeye döner. Düşük FPS'te render çözünürlüğü otomatik azaltılır. Kayıt için Her yarışı otomatik kaydet kutusunu açın veya kayıtlı temiz yayın bağlantısını kullanın. MP4 çıkışı 1080×1920; GPU yüküne göre iç render çözünürlüğü daha düşük olabilir.

Fizik: sabit 60 Hz fizik adımı, ortak 2× yarış temposu (gerçek saniyede yaklaşık 120 fizik adımı); eşit katsayılar, 8.5 m/s sınırı ve 90 saniye yarış sınırı korunur. Sunucuda biriken adımlar sınırlandırıldı, düşük gecikmeli yaklaşık 30 Hz durum yayını, 170 ms interpolasyon tamponu, kamera geçişleri yumuşatıldı. Normal PBR'de ağır çok aşamalı SSR/GTAO/Bloom yok; 1536 gölgeler, mekânsal instancing, arka plandaki sekme çizimi azaltıldı. 20 pistte üç yol kenarı ve iki üst geçit reklamı, çift taraflı bilye_yarisi grafiği. Asfalt, engeller ve bilye seyirciler korunur.

Test: 8 fizik/süre ve 4 GP/sunucu testinin tamamı başarılı. Node Three.js sahne testi 20/20: parkur başına 5 billboard ve 10 reklam yüzü. Üç bilyeli tam simülasyon: Gece Şehir 79.92 sn, Orman Köprüleri 78.95 sn, hepsi finişe ulaştı. 100 bilyeli Gece Şehir kısa CPU testi (1 yarış saniyesi): eski 767 ms, yeni 414 ms, tek ölçüm. Bu değer FPS değildir. Gerçek WebGL/Windows FPS, MP4 ve canlı TikTok performansı bu ortamda doğrulanamadı. Otomatik kayıt artık varsayılan olarak kapalıdır. Kullanıcı kayıtları pakete dahil değildir.

---

# Yarış Arenası 1.7.0 — koyu asfalt, 90 saniye, panorama

- 20 GP pistinin tamamı koyu antrasit asfalt (ortak PBR renk, normal ve pürüzlülük haritaları).
- 90 saniye üst sınır; normal finiş kuralı korunur. Süre dolunca gerçek finiş yapanlar önde, diğerleri ilerlemeye göre sıralanır. Finiş yapmamış bilyelere uydurma süre verilmez.
- Ortak simülasyon temposu 2x; fizik denklemleri, hız limiti ve temas katsayıları 1.3.0 ile aynı. Kişiye veya sıralamaya göre hız artırımı yok. Mekanik engel animasyonu fizik zamanı ile senkron.
- 20 panoramanın 4096×2048 dosyaları yeniden işlendi. Şeritli kutup uzatmaları düzeltilmeye çalışıldı, detaylı bölüm korundu, kenarlar yumuşatıldı ve panorama doğrudan örnekleniyor. Yeni harici fotoğraf/HDRI indirilmedi; eski kaynakların gerçek detay sınırı devam ediyor.
- 1.4.0 Net PBR, performans ve deneysel SSR ayarları dahil.

## Testler
9/9 seçili otomatik test başarılı (20 GP süre sınırı ve önceki fizik regresyonları dahil). Üç bilye ile gerçek fizik döngüsü, seed 425: Gece Şehir 77.31 sn, Orman Köprüleri 79.96 sn, Şampiyonluk Stadyumu 76.68 sn; üçünde de 3/3 gerçek finiş. 20 panorama dosyası boyut/bütünlük kontrolünden geçti. Canlı Windows/WebGL görüntüsü, FPS, 100 bilyeli tam yarış ve MP4 bu sürümde uçtan uca doğrulanmadı.

---
Önceki geliştirme notları:

# Yarış Arenası 1.3.0

YARIŞ ARENASI 1.3.0 — KÜMÜLATİF GÜNCELLEME

Kurulum: Oyunu kapatın. ZIP içeriğini mevcut 0.8.0 veya sonraki oyun klasörüne çıkarın, üzerine yazmayı onaylayın. BASLAT.bat ile açın. Görüntü ayarını Yüksek seçin. Önce data klasörünü yedeklemeniz önerilir. Önceki sürümden yarım kalan yarış yeni fizik nedeniyle lobiye alınır; oyuncular korunur.

FİZİK: Cannon-es çarpışma motoru korunarak fizik güncelleme döngüsü ve kurtarma yeniden yazıldı. Sıralamaya göre verilen yapay hız tamamen kaldırıldı. Eşit fizik katsayıları, 120 Hz adımlar, yuvarlanma direnci, düşük sekme, 8.5 m/s güvenlik sınırı, hız bandında en fazla 1.7 m/s ek itki. Pist dışına çıkan bilye geride, sıfır hızla yeniden başlar. Takılan bilye ileri ışınlanmaz. Geri dönüşte görsel ara konum hesaplanmaz.

GÖRSEL: Tüm GP asfaltları ve 1.7.0 özellikleri korundu. Sis ve Bloom azaltıldı; daha keskin gölgeler, 4x'e kadar MSAA ve yüksek çözünürlükte işleme eklendi. Harici modeller veya gerçek yeni 4K HDRI eklenmedi; ağ erişimi başarısız oldu.

TEST: 4 yeni otomatik fizik testi (20 GP dahil) geçti. Şehir GP, seed=425, 3 bilye: 168.19 saniyede tamamlandı. 100 bilye: 3 saniyelik simülasyon sonu tüm konum/hızlar sonlu ve hız sınırında. HTTP dosya kontrolü başarılı. WebGL yazılım sürücüsü başlatılamadı; son görünüm, Windows FPS, MP4 ve tüm 20 pistin uzun yarışları uçtan uca doğrulanmadı.


---

# Yarış Arenası

TikTok LIVE için dikey 3D bilye yarışı. Özgür Akkaya / OZ’ERA.

## Windows'ta aç

1. RAR dosyasının tamamını yeni bir klasöre çıkar.
2. Önceki izleyicilerini ve genel tabloyu taşımak istiyorsan oyunu kapat. Eski oyun klasöründeki `data` klasörünü yeni pakette `BASLAT.bat` ile aynı konuma kopyala.
3. **BASLAT.bat** dosyasını aç. Tarayıcıda yayın masası açılır. Siyah motor penceresi açık kalmalıdır.
4. **100 bilye ekle → Yarışı başlat** ile dene.
5. Gerçek yayın için kendi TikTok kullanıcı adını yazıp **Canlıya bağlan** düğmesine bas. Canlı ve deneme yarışlarının katılımcıları ayrı tutulur.
6. **Temiz yayın ekranını aç** ile yayın görünümünü aç. OBS tarayıcı kaynağı veya LIVE Studio pencere yakalama için **1080 × 1920** kullan.

Hazır paket kendi Windows x64 Node.js çalıştırıcısını ve kütüphanelerini içerir. İlk deneme için npm kurulumu veya TikTok bağlantısı gerekmez. GitHub paketleri 30 gün tutulur; kalıcı kullanım için indir. Artifacts indirmek için GitHub hesabında oturum açık olmalı.

Kaynak koddan (Windows / macOS / Linux; Node.js 22+):
~~~
npm install
npm start
~~~
Adres: http://127.0.0.1:8787 — yayın: http://127.0.0.1:8787/?broadcast=1

## 0.9.0 — 20 GP / Akıllı İlk 10 kamerası

10 yeni GP, birbirinden farklı güzergâhlar; üç pist kenarı reklamı, fiziksel engellere detaylar. Kamera menüsünde İlk 10 akıllı geniş takip. Sağ panel 30 saniyede bir 5 saniye.

## 0.8.0 — Yeni GP tasarımları

Dört GP pistinin virajları, fizik geometrisi, bordürleri, çevreleri, ışıkları ve bilye yansımaları güncellendi. Önceki sürümde açık kalan GP yarışları lobiye döner.

## 0.7.6 — GP arenaları

Parkur menüsünde toplam 13 pist var. Gece Şehir GP için `!sehir`, Çöl Işıkları GP için `!colgp`, Dağ Zirvesi GP için `!zirve`, Sahil Marina GP için `!marina` ile oy verilir. `!col` Çöl Kanyonu’nu, `!liman` Liman Konteyner’i seçer.

## 0.7.5 temiz yarış görüntüsü

Yarışırken her bilyenin üzerinde izleyicinin adı görünür. Sağdaki sıralama paneli 30. saniyeden başlayarak her 30 saniyede 5 saniye açılır. İlk 10 isim ve liderin aynı pist noktasından geçişine göre saniye farkları anlık güncellenir. Sol üstteki pist haritası yarış saatinin 20–30, 50–60, 80–90. saniyelerinde ve aynı döngünün devamında görünür. Noktalar bilyelerin rengini ve gerçek konumunu gösterir. Beyaz halkalı nokta o anda pistte önde olan bilyedir. Yarış duraklatılınca haritanın süresi de durur. Temiz yayın penceresindeyken M tuşu yayın masasını açar.

## Yayındayken deneme yarışı

Yarış kontrolünde **Denemeye geç** düğmesine bas. Canlı yarışın saati ve bilyeleri o anda beklemeye alınır. TikTok bağlantısı açıkken izleyici etkileşimleri canlı yarışın katılım kurallarına göre alınmaya devam eder. Deneme alanında **100 bilye ekle** ve **Yarışı başlat** düğmelerini kullan. **Canlı yayına geç · yeni lobi** ile sıfırdan bir start aç. Bekleyen kullanıcılar ve yarışı tamamlamamış katılımcılar lobiye taşınır. Temiz yayın ekranı her zaman seçili yarışı gösterir. Oyunu kapatıp tekrar açarsan iki yarışın da kaydı geri yüklenir. TikTok etkinliklerini yeniden almak için **Canlıya bağlan** düğmesine bas.

## Canlı yayında 100 bilye

Canlı lobide **Geçmiş izleyicilerle 100’e tamamla**, ardından **Yarışı başlat** düğmesine bas. Yayına giriş, beğeni, yorum ve hediye olaylarında kullanıcı adı gelen izleyiciler hesap bazında bilgisayarında kaydedilir. Güncellemeden önceki canlı yarış kayıtlarındaki isimler de kullanılır. Eksik koltuklar farklı izleyicilerden rastgele seçilir. Arşivde yeterli isim yoksa mevcut kadroyla başlayabilirsin. Deneme isimleri canlı arşive eklenmez. **Yeni canlı lobi aç** devam eden turu kapatır ve bitirmemiş yarışçıları yeni başlangıç çizgisine taşır.

## Yayın masası

**Katılım modu** menüsünde beğeni, hediye veya “Hadi Yarışalım” yorumunu seç. Seçim anında gelen yeni olaylara uygulanır. Kayıtlı isimler yerini korur. Aynı kullanıcı bir bilyeyle yarışır. Yarış sırasında gelen yeni isimler sıraya alınır.

**Kamera** menüsü hem önizlemeyi hem temiz yayını yönetir. Yan takip, parkur genel görünümü, önden takip, alçak takip ve tepeden takip dahil yedi sabit tercih vardır. Otomatik rejide lider geçişi yakın çekimi ayrı düğmeyle yönetilir. Yarış sonundaki üç basamak, finiş yapan ilk üç bilyenin rengini ve adını gösterir.

Yayın masasında tüm yarışmacıların zaman farkları açılabilir. İlk ölçüm oluşana kadar fark alanında çizgi görünür. İki bilye de finişe geldiğinde kesin bitiş zamanları karşılaştırılır.

Önceki Windows paketini güncellerken motoru kapat. ZIP içeriğini mevcut oyun klasörüne çıkar. Oturum ve genel tablo `data` klasöründe saklanır.

## Kurallar

- Varsayılan beğeni modunda TikTok’tan kullanıcı bilgisiyle gelen ilk beğeni bir bilye verir. Aynı izleyicinin ek beğenileri yeni bilye vermez. Yalnızca toplam beğeniyi bildiren olaylar oyuncu eklemez.
- Hediye modunda tamamlanmış bir hediye katılım verir. Yorum modunda katılmak için “Hadi Yarışalım” yazılır. Yayın masasındaki seçim canlıya taşınır ve yeniden açılışta hatırlanır.
- Kullanıcı aynı anda yalnızca bir aktif veya sırada bekleyen bilyeye sahip olur.
- Aynı kullanıcıdan ek hediyeler ikinci bilye veya hız avantajı yaratmaz; görsel teşekkür efekti verir.
- Hediye modunda yorumlar katılım sağlamaz. Seri hediyenin son paketi işlenir.
- Lobi 40 saniye; geri sayım 5 saniye. En az bir katılımcı olmadan başlamaz.
- Kapasite 100. Fazlası kaybolmaz, sıralı sonraki turlara alınır.
- Geri sayım başladıktan sonraki yeni katılımcılar sonraki yarışa kaydedilir.
- Her lobide sunucu yeni bir rastgele sayı üretir. Parkur ve başlangıç cepleri bu sayıyla oluşturulur ve oturumla birlikte saklanır. Aynı kadro tekrar yarıştığında yeni koşullarla başlar.
- Onuncu bilye çizgiyi geçince tur kapanır. On veya daha az bilye varsa tamamının finişi beklenir. İlk 10 tamamlandığında hâlâ yolda olanların sonuç kaydında “Tur tamamlandı” görünür.
- Sonuç 15 saniye gösterilir. Otomatik mod açıksa sıradaki tur açılır.
- Aktif katılımcının yarış sırasında bitirmiş olması ona ikinci kayıt hakkı vermez; tur sonuçları kapanana kadar mevcut bilyesi korunur.
- İlk hediye sonraki tura kayıt, devam eden hediyeler teşekkür sayılır. Sınırsız gelecek yarış bileti satılmaz.

## Oyun ve yayın

- Dokuz parkur bulunur. Doğada kütük, ağaç kütüğü, kaya ve çukur, buzda sivri kristal, buz bloğu ve oyuk, lavda bazalt ve çekiç, neonda ışıklı tampon ve kanat, otobanda trafik konisi, varil, beton bariyer ve yol çukuru bulunur. Her turda 122–140 engel ve zemine temasla çalışan hız bantları yerleştirilir.
- Her aktif oyuncu farklı renk alır; tüm bilyelerin yarıçapı, kütlesi ve fizik parametreleri eşittir. Parlak cilalı mermer malzeme, geniş ışık yansımaları ve çok hafif doğal yüzey değişimi; beyaz kuşak kaldırıldı.
- cannon-es 3D katı cisim motoru sunucuda 120 Hz çalışır: yerçekimi, sürtünme, açısal hız, yuvarlanma, sekme ve temas impulsları. Görünen zemin ve duvarlarla aynı üçgenler fizik motoruna verilir. Küre/engel ve küre/küre teması yalnız fiziksel kesişimde oluşur. Hız bandı yalnız üzerinde zemine temas eden bilyeye bir kez ileri itki ve ileri yuvarlanmaya uygun açısal hız verir. Bitiş zamanı çizgide kaydedilir, bilye çıkış koridorunda yuvarlanmaya devam eder. Kamera konum ve quaternion kayıtlarını kullanır. Bu sayısal bir simülasyondur; gerçek malzemeye ait laboratuvar ölçümü değildir.
- Geride kalan bilyeler zemine temas ettiklerinde farkla orantılı ileri ivme alır. Pistten düşen veya 2,5 saniyede yeterli ilerleme kaydedemeyen bilye, engel ve diğer bilyelerin konumlarına bakılarak pistte yakındaki bir şeride yerleştirilir.
- İsim etiketleri lobide ve yarışta bilyelerin üzerinde, kameraya dönük görünür. Kadraj dışındaki veya etiket alanına sığmayan bilyeler ana sıralama / !bilyem üzerinden takip edilir.
- Yayın masasında canlı lider geçişi yakın çekimi açılıp kapatılabilir. Ayar yayın pencerelerine iletilir.
- Genel tablo en çok yarış kazanan üç kullanıcıyı ve galibiyet sayılarını gösterir. Galibiyetler diskte saklanır. Deneme ve canlı yayın puanları ayrı tutulur. Eski oturumlar eldeki son 100 yarıştan aktarılır.
- Podyum, turun en fazla sıra kazanan bitireni ve CSV sonuç dışa aktarma.
- Özgün, kodla sentezlenen synth müzik ve efektler. Ses varsayılan kapalı; tarayıcıda kullanıcı etkileşimi gerekir.
- Alt %20 boş yayın alanı.
- !bilyem: mevcut sıra ve uygun anda kısa takip; kritik mücadele önceliklidir.
- !neon / !doga / !buz / !lav / !otoban / !col / !seker / !ay / !liman / !sehir / !colgp / !zirve / !marina: kişi başına değiştirilebilir tek oy. Sonraki turun parkuru seçilir. Yayın masasında parkur yalnız lobide değiştirilebilir; yarış sırasında kilitlidir.

## Dayanıklılık

Yarış ve katılım sunucuda tutulur. Tarayıcı yenilemek yarışı yeniden başlatmaz. Motor açıkken kapalı görüntü penceresinin yerine yeni pencere açılabilir; birden fazla görüntü penceresi fizik hızını artırmaz.

data/session.json katılımcıları, hediye tekilleştirme kayıtlarını, sıra bekleyenleri, sonuçları ve fizik durumunu saklar. Hediye ve kontrol işlemleri ardından, ayrıca saniyede bir kayıt yapılır. Motor kapatılırken son kayıt alınır. Ani güç kaybında son fizik adımında yaklaşık bir saniye geri dönülebilir. Hasarlı kayıt sessizce silinmez; motor hata vererek durur. Bu klasörü silmek kayıtları siler.

TikTok bağlantı kesintisinde yarış sürer; ekranda bağlantı durumu değişir. Bağlantı yeniden denenir. Kesinti sırasında kaçırılan hediyelerin TikTok'tan geriye dönük alınacağı garanti edilmez. Program yeniden açıldığında canlı bağlantı yayıncı tarafından yeniden başlatılır.

## Test

~~~
npm test
npx playwright install chromium
npm run test:browser
~~~

Birim testler: tek bilye, tekrarlanan paket, hediye serisi, kuyruk, yeniden başlatma, fizik eşitliği, çarpışma, 1/3/9/32 yarışmacı, sonuçlar. Sunucu testleri: Host/Origin/token ve kayıt devamlılığı. Tarayıcı testleri: WebGL açılışı, Türkçe adlar, HTML enjeksiyonu, 1/3/9/32 sahneler, duraklatma, sayfa yenileme ve 1080×1920 yayın görünümü.

CI ekran görüntüleri ayrıca **Bilye-Arenasi-Test-Goruntuleri** artifact'inde. Yazılımsal CI görüntüleme performansı masaüstü GPU performansının karşılığı değildir.

Gerçek TikTok hediyesi, hesap erişimi, LIVE Studio yakalama ve gerçek donanımda 30/60 FPS ayrıca yayın öncesi denenmelidir. Otomatik testler TikTok'a bağlanmaz.

## Bağlantı ve lisanslar

TikTok Oyun Fabrikası'ndaki hediye olay biçimleri ve seri tamamlanma yaklaşımı uyarlanmıştır. Kaynak ve lisans bilgileri THIRD_PARTY.md dosyasında. Kamera rejisi yaklaşımı incelenmiş, bu yarışın kamerası ayrı yazılmıştır.

TikTok bağlantısı resmî olmayan tiktok-live-connector 2.5.0 üzerinden çalışır. İmza hizmeti veya TikTok değişiklikleri bağlantıyı etkileyebilir. TikTok şifresi, oturum çerezi veya hesaba mesaj yazma işlevi yoktur. Program yalnız 127.0.0.1 üzerinde dinler; kontrol isteklerinde Origin ve rastgele oturum anahtarı doğrulanır.

Program kodu MIT; bağımlılıkların kendi lisansları ayrıca geçerlidir. Windows paketinde bağımlılık lisansları, Node lisansı ve ilgili TikTok bağımlılıklarının kaynak arşivleri bulunur. TikTok tarafından onaylanmış bir ürün değildir.

### 0.2 sürümüne geçiş
Eski 0.1 kaydındaki devam eden yarış yeni fizik dünyasına taşınamaz: aynı katılımcılar korunarak lobiye alınır. Yeni sürüm kendi konum, doğrusal/açısal hız ve dönüş kayıtlarını saklar; yeniden açılışta temas çözücüsünün önbelleği yeniden kurulur, uzun vadede küçük sayısal farklar oluşabilir.

## 0.7 yeni parkurlar

Dört yeni parkur: **Çöl Kanyonu** (!col; uzun hızlı düzlükler, kum çukurları, sık hız bandı), **Şeker Diyarı** (!seker; dar U dönüşleri, açılı wafer slalom kapıları), **Ay Yüzeyi** (!ay; düşük yerçekimi, derin kraterler) ve **Liman Konteyner** (!liman; konteyner slalom kapıları, vinç kolları). Slalom kapıları bilyeleri boşluğa yönlendirir, böylece geçişler ve sollamalar artar. Oy verilmezse ya da oylar eşitse sonraki parkur artık rastgele (önceki hariç) seçilir; eskiden hep Neon gelirdi. Süre ölçümü için: `node scripts/parkur-olcum.mjs hepsi 32 425`.

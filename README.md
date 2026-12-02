# Yarış Arenası

TikTok LIVE için dikey 3D bilye yarışı. Özgür Akkaya / OZ’ERA.

## Windows'ta aç

1. [Actions](../../actions) bölümündeki son başarılı **Test ve Windows paketi** çalışmasını aç.
2. **Artifacts → Bilye-Arenasi-Windows-x64** paketini indir ve ZIP'i tamamen klasöre çıkar.
3. **BASLAT.bat** dosyasını aç. Tarayıcıda yayın masası açılır. Siyah motor penceresi açık kalmalıdır.
4. **100 bilye ekle → Yarışı başlat** ile dene.
5. Gerçek yayın için kendi TikTok kullanıcı adını yazıp **Canlıya bağlan** düğmesine bas. Bu işlem deneme katılımcılarını temizler.
6. **Temiz yayın ekranını aç** ile yayın görünümünü aç. OBS tarayıcı kaynağı veya LIVE Studio pencere yakalama için **1080 × 1920** kullan.

Hazır paket kendi Windows x64 Node.js çalıştırıcısını ve kütüphanelerini içerir. İlk deneme için npm kurulumu veya TikTok bağlantısı gerekmez. GitHub paketleri 30 gün tutulur; kalıcı kullanım için indir. Artifacts indirmek için GitHub hesabında oturum açık olmalı.

Kaynak koddan (Windows / macOS / Linux; Node.js 22+):
~~~
npm install
npm start
~~~
Adres: http://127.0.0.1:8787 — yayın: http://127.0.0.1:8787/?broadcast=1

## 0.6 yayın masası

**Katılım modu** menüsünde beğeni, hediye veya “Hadi Yarışalım” yorumunu seç. Seçim anında gelen yeni olaylara uygulanır. Kayıtlı isimler yerini korur. Aynı kullanıcı bir bilyeyle yarışır. Yarış sırasında gelen yeni isimler sıraya alınır.

**Kamera** menüsü hem önizlemeyi hem temiz yayını yönetir. Yan takip, parkur genel görünümü, önden takip, alçak takip ve tepeden takip dahil yedi sabit tercih vardır. Otomatik rejide lider geçişi yakın çekimi ayrı düğmeyle yönetilir. Yarış sonundaki üç basamak, finiş yapan ilk üç bilyenin rengini ve adını gösterir.

Üst zaman tablosu öndeki iki bilyeyi sabit tutar ve diğerlerini gruplar halinde gösterir. Fark, o konumdan ilk bilyenin geçtiği andan beri geçen süredir. Başlangıçta yeterli ölçüm oluşuncaya dek çizgi görünür. Finişten sonra kesin dereceler kullanılır. Yayın masasında tüm zaman farkları açılabilir. Canlı beğeni ve hediye modlarında her üç turda bir kısa katılım hatırlatması gösterilir.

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
- İlk 10 bilye finişe ulaşınca yarış biter. 10’dan az katılımcıda herkesin sonucu beklenir. Pistte kimse kalmazsa tur eldeki finiş dereceleriyle hemen kapanır. Parkurlar yaklaşık 2 dakika hedefiyle ayarlanır; çarpışmalar nedeniyle süre değişir. Olağan dışı sıkışmalara karşı 240 saniyelik üst sınır vardır. Bitiremeyenlere derece verilmez, **DNF** yazılır.
- Sonuç 15 saniye gösterilir. Otomatik mod açıksa sıradaki tur açılır.
- Aktif katılımcının yarış sırasında bitirmiş olması ona ikinci kayıt hakkı vermez; tur sonuçları kapanana kadar mevcut bilyesi korunur.
- İlk hediye sonraki tura kayıt, devam eden hediyeler teşekkür sayılır. Sınırsız gelecek yarış bileti satılmaz.

## Oyun ve yayın

- Beş parkur bulunur. Doğada kütük, ağaç kütüğü, kaya ve çukur, buzda sivri kristal, buz bloğu ve oyuk, lavda bazalt ve çekiç, neonda ışıklı tampon ve kanat, otobanda trafik konisi, varil, beton bariyer ve yol çukuru bulunur. Her turda 122–140 engel ve zemine temasla çalışan hız bantları yerleştirilir.
- Her aktif oyuncu farklı renk alır; tüm bilyelerin yarıçapı, kütlesi ve fizik parametreleri eşittir. Parlak cilalı mermer malzeme, geniş ışık yansımaları ve çok hafif doğal yüzey değişimi; beyaz kuşak kaldırıldı.
- cannon-es 3D katı cisim motoru sunucuda 120 Hz çalışır: yerçekimi, sürtünme, açısal hız, yuvarlanma, sekme ve temas impulsları. Görünen zemin ve duvarlarla aynı üçgenler fizik motoruna verilir. Küre/engel ve küre/küre teması yalnız fiziksel kesişimde oluşur. Hız bandı yalnız üzerinde zemine temas eden bilyeye bir kez ileri itki ve ileri yuvarlanmaya uygun açısal hız verir. Bitiş zamanı çizgide kaydedilir, bilye çıkış koridorunda yuvarlanmaya devam eder. Kamera konum ve quaternion kayıtlarını kullanır. Bu sayısal bir simülasyondur; gerçek malzemeye ait laboratuvar ölçümü değildir.
- Işınlanma veya otomatik kurtarma yoktur. Düşen bilye DNF olur; sıkışan bilye temas kuvvetleriyle kurtulmayı bekler. Olağan dışı kilitlenmede 240 saniyelik yarış üst sınırı uygulanır.
- İsim etiketleri lobide ve yarışta bilyelerin üzerinde, kameraya dönük görünür. Kadraj dışındaki veya etiket alanına sığmayan bilyeler ana sıralama / !bilyem üzerinden takip edilir.
- Yayın masasında canlı lider geçişi yakın çekimi açılıp kapatılabilir. Ayar yayın pencerelerine iletilir.
- Genel tablo en çok yarış kazanan üç kullanıcıyı ve galibiyet sayılarını gösterir. Galibiyetler diskte saklanır. Deneme ve canlı yayın puanları ayrı tutulur. Eski oturumlar eldeki son 100 yarıştan aktarılır.
- Podyum, turun en fazla sıra kazanan bitireni ve CSV sonuç dışa aktarma.
- Özgün, kodla sentezlenen synth müzik ve efektler. Ses varsayılan kapalı; tarayıcıda kullanıcı etkileşimi gerekir.
- Alt %20 boş yayın alanı.
- !bilyem: mevcut sıra ve uygun anda kısa takip; kritik mücadele önceliklidir.
- !neon / !doga / !buz / !lav / !otoban: kişi başına değiştirilebilir tek oy. Sonraki turun parkuru seçilir. Yayın masasında parkur yalnız lobide değiştirilebilir; yarış sırasında kilitlidir.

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

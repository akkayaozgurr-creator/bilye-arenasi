# Bilye Arenası

TikTok LIVE için dikey 3D bilye yarışı. Özgür Akkaya / OZ’ERA.

## Windows'ta aç

1. [Actions](../../actions) bölümündeki son başarılı **Test ve Windows paketi** çalışmasını aç.
2. **Artifacts → Bilye-Arenasi-Windows-x64** paketini indir ve ZIP'i tamamen klasöre çıkar.
3. **BASLAT.bat** dosyasını aç. Tarayıcıda yayın masası açılır. Siyah motor penceresi açık kalmalıdır.
4. **32 bilye ekle → Yarışı başlat** ile dene.
5. Gerçek yayın için kendi TikTok kullanıcı adını yazıp **Canlıya bağlan** düğmesine bas. Bu işlem deneme katılımcılarını temizler.
6. **Temiz yayın ekranını aç** ile yayın görünümünü aç. OBS tarayıcı kaynağı veya LIVE Studio pencere yakalama için **1080 × 1920** kullan.

Hazır paket kendi Windows x64 Node.js çalıştırıcısını ve kütüphanelerini içerir. İlk deneme için npm kurulumu veya TikTok bağlantısı gerekmez. GitHub paketleri 30 gün tutulur; kalıcı kullanım için indir. Artifacts indirmek için GitHub hesabında oturum açık olmalı.

Kaynak koddan (Windows / macOS / Linux; Node.js 22+):
~~~
npm install
npm start
~~~
Adres: http://127.0.0.1:8787 — yayın: http://127.0.0.1:8787/?broadcast=1

## Kurallar

- Bir tamamlanmış hediye olayı, bir yarışa katılım verir.
- Kullanıcı aynı anda yalnızca bir aktif veya sırada bekleyen bilyeye sahip olur.
- Aynı kullanıcıdan ek hediyeler ikinci bilye veya hız avantajı yaratmaz; görsel teşekkür efekti verir.
- Yorum / takip bilye oluşturmaz. Seri hediyenin son paketi işlenir.
- Lobi 40 saniye; geri sayım 5 saniye. En az bir katılımcı olmadan başlamaz.
- Kapasite 32. Fazlası kaybolmaz, sıralı sonraki turlara alınır.
- Geri sayım başladıktan sonraki yeni katılımcılar sonraki yarışa kaydedilir.
- Yarış start dizilişi kullanıcı kimliği + tur numarasıyla karıştırılır; hediye tutarından bağımsızdır.
- Yarış en fazla 180 saniye; ilk finişten sonra diğerlerine 45 saniye tanınır. Süre dolunca bitiremeyenler **DNF** olarak kaydedilir.
- Sonuç 15 saniye gösterilir. Otomatik mod açıksa sıradaki tur açılır.
- Aktif katılımcının yarış sırasında bitirmiş olması ona ikinci kayıt hakkı vermez; tur sonuçları kapanana kadar mevcut bilyesi korunur.
- İlk hediye sonraki tura kayıt, devam eden hediyeler teşekkür sayılır. Sınırsız gelecek yarış bileti satılmaz.

## Oyun ve yayın

- Three.js / WebGL ile gerçek 3D sahne, 580 birimlik kavisli pist, banket, daralan koridor, çift koridor, dönen kanatlar ve tampon engeller.
- Eşit yarıçap ve fizik parametreleri. Sunucuda 120 Hz sabit adım; eğim ivmesi, yanal hareket, momentum alışverişi, restitüsyon, duvar ve hareketli engel teması.
- Fizik pist yüzeyine bağlı iki koordinatla hesaplanır; serbest uçuşlu genel amaçlı 3D rigid-body motoru değildir. 3D görünüm ve yuvarlanma bu konumdan üretilir.
- Sıkışma 9 saniyeyi aşarsa son kontrol noktasına geri alma; olay akışında açıklanır.
- İsim etiketleri lobide ve yarışta bilyelerin üzerinde, kameraya dönük görünür. Kadraj dışındaki veya etiket alanına sığmayan bilyeler ana sıralama / !bilyem üzerinden takip edilir.
- Geniş, lider yakın ve yan kamera; otomatik reji. Lider değişimi kısa süre doğrulanır, çekimlerin peş peşe tetiklenmesi sınırlandırılır.
- Son 10 saniyelik konum kayıtlarından lider geçiş tekrarı. Tekrar sırasında ana yarış devam eder; köşede canlı görüntü kalır. Finiş tekrarı keser. Tekrar fizik simülasyonunu yeniden çalıştırmaz.
- Podyum, turun en fazla sıra kazanan bitireni ve CSV sonuç dışa aktarma.
- Özgün, kodla sentezlenen synth müzik ve efektler. Ses varsayılan kapalı; tarayıcıda kullanıcı etkileşimi gerekir.
- Alt %20 boş yayın alanı.
- !bilyem: mevcut sıra ve uygun anda kısa takip; kritik mücadele önceliklidir.
- !neon / !buz / !lav: kişi başına değiştirilebilir tek oy. Sonraki turda renk/ışık teması değişir. İlk sürümde üç farklı parkur geometrisi değil, aynı parkurun üç teması bulunur.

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

TikTok Oyun Fabrikası'ndaki hediye olay biçimleri ve seri tamamlanma yaklaşımı uyarlanmıştır. Kaynak ve lisans bilgileri THIRD_PARTY.md dosyasında. Kamera rejisi yaklaşımı incelenmiş, bu yarışın kamerası ve tekrar sistemi ayrı yazılmıştır.

TikTok bağlantısı resmî olmayan tiktok-live-connector 2.5.0 üzerinden çalışır. İmza hizmeti veya TikTok değişiklikleri bağlantıyı etkileyebilir. TikTok şifresi, oturum çerezi veya hesaba mesaj yazma işlevi yoktur. Program yalnız 127.0.0.1 üzerinde dinler; kontrol isteklerinde Origin ve rastgele oturum anahtarı doğrulanır.

Program kodu MIT; bağımlılıkların kendi lisansları ayrıca geçerlidir. Windows paketinde bağımlılık lisansları, Node lisansı ve ilgili TikTok bağımlılıklarının kaynak arşivleri bulunur. TikTok tarafından onaylanmış bir ürün değildir.

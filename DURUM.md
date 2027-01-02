# Bizimkiler Dubai: durum

Son güncelleme: 3 Ocak 2027

Dubai'deki Türkler için iPhone uygulaması: mekanlar, puanlar, forum, gruplar, ilanlar, buluşmalar, gezi rehberi ve günlük araçlar. Türkçe, İngilizce ve Arapça.

**Şu an:** TestFlight'ta çalışıyor, App Store'a gönderilmedi. Mehmet sahip, Sedat yönetici.

## Nasıl kullanılır

- İşe başlamadan `git pull` yap ve bu dosyayı oku.
- Uygulamayı bu bilgisayarda derleyeceksen `git pull` sonrası `npm ci` de yap (Node 24). Android için ardından `npx cap sync android`.
- Bir işe başlayınca yanına adını yaz: `[~] ... (Sedat)`. İkiniz aynı işe girmeyin.
- Bitince `[x]` yap, tarihi yaz, **Yapıldı** bölümüne taşı.
- Yeni hata çıkarsa **Hatalar ve çözümleri** tablosuna tek satır ekle.
- `[ ]` yapılmadı, `[~]` yapılıyor, `[x]` yapıldı.

## Yapılacaklar

### Önce bunlar
- [ ] Yeni sürümü al, Mehmet ve Sedat iki telefonda sohbeti dene: klavye açıkken arkası görünmemeli, mesaj kendiliğinden gelmeli, okununca çift mavi tik olmalı
- [ ] Uygulama kapalıyken bildirim (Mehmet, kod ve sunucu hazır, Apple tarafı kaldı):
  1. Apple Developer > Identifiers > `com.cakirizm.bizimkiler` > Push Notifications işaretle, Save
  2. Apple Developer > Profiles > Bizimkiler > Edit > Save ile yenile, sonra Codemagic > Code signing identities > provisioning profiles'da yeniden al (`bizimkiler_appstore`)
  3. Apple Developer > Keys > yeni anahtar, Apple Push Notifications service (APNs) > `.p8` dosyasını indir (bir kez iner)
  4. Supabase > Edge Functions > Secrets: `APNS_KEY` (dosyanın içi), `APNS_KEY_ID`, `APNS_TEAM_ID`. Anahtar sohbete veya depoya yazılmaz
  5. Yeni sürüm al, Topluluk > Sohbet > "Bildirimleri aç". Profilde izin yoksa sürüm bildirimsiz derlenir, hata vermez
- [ ] Android bildirimi: Firebase projesi ve `google-services.json` ister, henüz yapılmadı
- [x] 2 Ocak: `0005_gizlilik.sql` canlıda çalıştırıldı (özel mesaj kapatma ve engelleme sunucuda)
- [x] 2 Ocak: `0006_profil_gizliligi.sql` canlıda çalıştırıldı (yazmayan üyenin profili gizli)
- [ ] Yeni sürümü al, yönetici olmayan iki hesapla profil gizleme, mesaj kapatma ve engellemeyi dene
- [x] 2 Ocak: `site-foto` fonksiyonunun yeni hali canlıya yüklendi
- [ ] Yeni sürümde Yönetim > Fotoğraflar > "Menü fotoğrafı bul": kontrol et, yayınla. Mekanlardan izin al.
- [ ] Herkes yeni sürüme geçince Supabase'deki "Confirm signup" şablonundan bağlantı satırını sil, sadece kod kalsın. Eski sürüm kod ekranını bilmiyor.
- [ ] Kendi alan adını al, Brevo > Domains içinde doğrula ve gönderen adresi değiştir. Şu an kişisel bir Gmail adresinden gidiyor; spam'e düşebilir, herkese açmadan önce şart.
- [ ] Menü kontrolü: "Ne yenir?" listesi menüde olmayan yemek göstermesin. Mercan'da "Kelle paça" duruyor, menüde yoksa sil.
- [ ] Fotoğraf ekle: 183 mekanın 4'ünde var (Mercan, Grand Bazaar, Baba İskender, Zouzou). Sıradaki: Günaydın, Bosporus, Turkish Village, CZN Burak, HuQQabaz, Nusr-Et, Kapadokya, BESH, Rüya.
- [ ] Eklenen fotoğraflar için mekanlardan izin al, cevabın ekran görüntüsünü sakla.

- [~] Toplu resim (Sedat): `site-foto` fonksiyonunun son halini canlıya yükle, sonra Yönetim > Fotoğraflar > "Toplu resim bul": önce "Siteleri ekle" (49 site), sonra resim bul, kontrol et, yayınla. 39 mekanın sitesi bulunamadı, onlara elle fotoğraf koy. Telefonda görünmesi için yeni sürüm gerekir.
- [ ] Galata Fine Foods'un sitesi hacklenmiş (kumar reklamı çıkıyor): mekana haber ver, uygulamadaki site bağlantısını kaldır.

### İçerik
- [ ] Onay bekleyen 3 yere karar ver: Penti, FLO, İstikbal (Profil > Yönetim > Onaylar).
- [ ] Eksik bilgiler: 138 mekanda Instagram, 56 mekanda telefon yok.
- [ ] Google puanı: 4 mekanda var. Google puanların kopyalanıp saklanmasına izin vermiyor; herkese açmadan önce kalsın mı karar ver.
- [ ] İlk 10-20 üye, birkaç gerçek ilan ve yorum. Şu an hiç yorum ve ilan yok.
- [ ] Arapçayı bilen birine okut.
- [ ] Fiyat seviyeleri (uygun, orta, yüksek) bizim tahminimiz, kontrol et.

### App Store'dan önce
- [ ] `gizlilik.html` dosyasını bir adreste yayınla, App Store Connect'e yaz.
- [ ] Ekran görüntüleri, açıklama, yaş sınırı, gizlilik soruları.
- [ ] Apple'ın incelemesi için deneme hesabı.
- [ ] Supabase'de "Confirm email" ayarı açık mı kontrol et; herkese açarken açık olmalı.

### Android (Google Play)
- [~] Android sürümü (Sedat): proje `android/` içinde, `main`'de. Emülatörde denendi (Android 16). Kalan: gerçek telefonda üye girişiyle dene (yorum, fotoğraf yükleme, sohbet).
- [ ] Google Play geliştirici hesabı: kimin adına açılacağına karar ver. Yeni kişisel hesapta yayından önce en az 12 kişi 14 gün kesintisiz kapalı testte kalmalı.
- [ ] İmza anahtarı oluştur, iki yerde yedekle, depoya koyma.
- [ ] Hesap silme sayfasını web'de yayınla (Google, uygulama içindeki silmeye ek olarak istiyor).

### İsteğe bağlı
- [ ] Google fotoğraf ve yorumları: kod hazır, anahtar yok. Kart ve 50 dolarlık geçici blokaj istediği için vazgeçildi.
- [ ] Instagram fotoğrafları: kod hazır, `instagram` fonksiyonu yüklenmedi, Meta izni gerekiyor.
- [ ] Fotoğrafsız kartlara "Temsilî" yemek fotoğrafı.
- [ ] Kurye bölümü.

## Yapıldı

- [x] 1 Ocak: uygulamanın tamamı: Ana sayfa, Keşfet, Topluluk, İlanlar, Profil, sohbet, forum, gruplar, buluşmalar
- [x] 1 Ocak: 200 mekan tarandı; 183 yayında, kapanmış veya şüpheli olanlar çıkarıldı
- [x] 1 Ocak: gezi rehberi ve gerçek fotoğraflar, Araçlar (kur, para gönderme, kira, kıdem, resmî işler)
- [x] 1 Ocak: İngilizce ve Arapça, koyu görünüm
- [x] 1 Ocak: Supabase kuruldu, GitHub'a yüklendi
- [x] 2 Ocak: iPhone projesi Capacitor 9 ve iOS 16'ya geçirildi
- [x] 2 Ocak: yeni Apple sertifikası ve profili, Codemagic'ten ilk TestFlight sürümü
- [x] 2 Ocak: Mehmet sahip, Sedat yönetici yapıldı
- [x] 2 Ocak: Google ve Bizimkiler puanı, ana ekranda sıralama
- [x] 2 Ocak: indirim silme, kayan fotoğraflar, kenardan çekince geri, üst şerit düzeltmesi
- [x] 2 Ocak: forma "Ne yenir?", Google puanı ve yorum sayısı alanları
- [x] 2 Ocak: Android projesi, geri tuşu, konum izni, paylaşma, simge; emülatörde denendi
- [x] 2 Ocak: "Şifremi unuttum" (kodla şifre yenileme), SMTP Brevo ile bağlandı, gerçek e-postayla denendi
- [x] 2 Ocak: üyelik onayı bağlantı yerine kodla, gerçek e-postayla denendi
- [x] 2 Ocak: mekan formuna "Siteden resim getir": mekanın kendi sitesindeki resimler listelenir, yönetici seçer. Yerelde denendi
- [x] 2 Ocak: "Hepsine resim bul": fotoğrafsız mekanlara siteden resim seçer, yönetici onaylayınca yayına girer. 91 siteyle yerelde denendi, 64'üne buldu
- [x] 2 Ocak: sitesi yazılı olmayan 88 mekanın 49'unun sitesi bulundu (`www/siteler.json`), tek düğmeyle boş olanlara yazılır. Yerelde denendi
- [x] 2 Ocak: yeni yönetim paneli: Özet, Onaylar, Mekanlar (arama, eksik süzgeci, yayından kaldırma), Fotoğraflar (silme), Şikayetler, Üyeler, İçerikler, Ayarlar. Bilgisayarda doğrudan adresin sonuna `#yonetim` yazılarak açılır. Uydurma veriyle yerelde denendi
- [x] 2 Ocak: internetten eksik bilgi bulundu (`www/eksikler.json`, 116 mekan: 110 Instagram, 27 telefon, 4 adres, 26 çalışma saati). Yönetim > Mekanlar > "Hepsini ekle" sadece boş alanları doldurur. Instagram hesaplarının açıldığı tek tek denendi; telefon ve saatler mekanın sitesinden, birkaçı rehber sitelerinden. Yerelde denendi
- [x] 2 Ocak: ilk bulunan bilgiler "Hepsini ekle" ile canlıya yazıldı (110 Instagram, 49 site)
- [x] 2 Ocak: ikinci arama, 45 mekana daha bilgi: 4 Instagram, 6 site, 13 telefon, 3 adres, 29 çalışma saati, 5 mekanın şube telefonu/saati. `eksikler.json` içindeki `sube` şubelerin boş telefon ve saatini doldurur. Kaynakları çelişenler eklenmedi. Yerelde denendi
- [x] 2 Ocak: yönetim paneli, resim bulma ve eksik bilgi işleri (`claude/venue-image-fetching-dcd68b` dalı) `main` ile birleştirildi ve GitHub'a gönderildi. Diğer bilgisayarda `git pull` yap. Telefona gelmesi için yeni sürüm derlenmeli
- [x] 2 Ocak: gizlilik: Akış'taki kişi listesi ve "Kim ne iş yapıyor?" kaldırıldı; herkese açık bir şey yazmayan üye listelerde adıyla çıkmaz (grup yöneticisi ve buluşmayı açan görür). Özel mesaj kapalı gelir, Profil > Ayarlar'dan açılır. Engelleme hesaba bağlandı, tek tek kaldırılır. Kurallar geçici bir veritabanında, ekranlar yerelde denendi
- [x] 2 Ocak: herkese açık bir şey yazmayan üyenin profili (ad, semt, meslek) sunucuda da gizlendi (`0006`). İlk kez yazınca adı kendiliğinden görünür. Geçici veritabanında ve yerelde denendi
- [x] 2 Ocak: buluşma açarken yer listeden seçilir (en üstte "Listede yok", sonra kaydedilenler); buluşmada adres, mekan sayfası ve yol tarifi çıkar. Yerelde denendi
- [x] 2 Ocak: mekanlara menü fotoğrafı (en çok 4): formdan, siteden veya toplu. Gerçek sitelerle yerelde denendi: bakılan 22 mekanın 20'sinde bulundu
- [x] 3 Ocak: sohbet yenilendi: arka sayfa kilitli, yazma yeri belirgin, okunmamış mesaj sayısı ve "Yeni mesajlar" çizgisi, okundu tikleri, ana sayfada mesaj simgesi, uygulama açıkken gelen mesaj şeridi. İlandan yazınca ilan kartı ve hazır mesaj. Yerelde denendi (`araclar/deneme_mesaj.py`), telefonda denenmedi
- [x] 3 Ocak: `0007_mesaj.sql` ve `bildirim` fonksiyonu canlıda. Kurallar geçici veritabanında denendi
- [ ] "Hepsini ekle"ye tekrar bas. Sonra elle sorulacak kalır: 24 Instagram, 12 telefon, 4 adres, 47 çalışma saati, 33 site (çoğunun sitesi yok)
- [ ] 70 fotoğrafsız mekan: 38'inin sitesi var, "Hepsine resim bul" denenir; 32'sinden fotoğraf istenecek
- [ ] BABA Turkish Steakhouse kapanmış, Hesapsız Meyhane "Buonanotte by Hesapsız" olmuş olabilir: sorup düzelt

## Hatalar ve çözümleri

| Ne oldu | Neden | Çözüm |
|---|---|---|
| Yönetici mekanı kaydedemedi: "Buna iznin yok" | Uygulama her kaydı upsert ile yazıyor, veritabanı bunu yeni kayıt sanıp reddediyordu | `0003_yonetici_kaydetme.sql` |
| Derleme uyumsuzdu (Codemagic'ten önce fark edildi) | Proje iOS 15, Capacitor 9 ise iOS 16 istiyor | iOS projesi yeniden kuruldu |
| Profilde "Not uploaded" | Profildeki sertifika Codemagic'te yoktu; Codemagic'teki eskiler Apple'da yok | Yeni sertifika: `bizimkiler_dist` |
| "You already have a current Distribution certificate" | Apple'da en fazla 3 sertifika oluyor | Kullanılmayan iptal edildi. **17 Eylül 2027 tarihlisine dokunma**, Saha Dışı kullanıyor |
| Mekan sayfasında başlığın yanından fotoğraf görünüyordu | Başlık şeridi dardı | Şerit tam genişlik yapıldı |
| Günaydın'ın adı Arapçaya "iyi sabahlar" diye çevrildi | Selamlama ile aynı kelime | Çeviri anahtarları ayrıldı |
| "Siteden resim getir" HuQQabaz'da çalışmadı, Huqqa'da çalıştı | Kesinleşmedi; site bu bilgisayardan açılıyor, Supabase'den açılmıyor | Elle ekle; ayrıntı Supabase > Edge Functions > Logs |
| Resim arama bazı sitelerde dakikalarca takılıyordu (CLT Translation) | Uzun gömülü veride yavaş arama kalıbı; 2 Ocak düzeltildi | `site-foto` 2 Ocak'ta yeniden yüklendi |
| `0005_gizlilik.sql` çalışmıyordu: `syntax error at or near "usin"` | `using` kelimesi bölünmüş yazılmıştı; `791ceb2` ile `main`'e öyle gitti | 2 Ocak düzeltildi, son hali canlıda çalıştırıldı |
| Özel mesaj kendiliğinden gelmiyordu, liste eski kalıyordu | Canlı hat bazen oturumdan önce, üyeliksiz açılıyordu; arka plandan dönünce kaçan mesajlar çekilmiyordu | 3 Ocak: önce oturum, sonra hat; dönünce yeniden çekiliyor (`www/backend.js`) |
| Sohbette klavye açılınca arkadaki sayfa görünüyordu | Pencere klavyeye göre küçülmüyordu | 3 Ocak: pencere görünen alana oturuyor, arka sayfa kilitleniyor |

## Ne nerede

| İş | Yer |
|---|---|
| Ekranlar ve mantık | `www/app.js`, görünüm `www/index.html` |
| Yönetim paneli | `www/panel.js`, görünümü `www/index.html` içinde `#yon` |
| Gezi ve rehber yazıları, araçlar | `www/rehber.js`, `www/araclar.js` |
| Supabase bağlantısı | `www/backend.js`, `www/config.js` |
| Çeviri | `araclar/ceviri/` içine `Türkçe\|İngilizce\|Arapça` satırı ekle, `python3 araclar/dil_yap.py` çalıştır |
| Siteden resim bulma | `supabase/functions/site-foto/index.ts`, ekranı `www/app.js` içinde `siteden` |
| Mesaj bildirimi | `supabase/functions/bildirim/index.ts`, telefonda `www/app.js` içinde `PUSH` |
| Veritabanı kuralları | `supabase/migrations/` (0001-0007 canlıda) |
| Android'e özel kod | `android/app/src/main/java/` (geri tuşu, paylaşma), `www/app.js` içinde `geriTusu` ve `ANDR` |
| Otomatik deneme | `python3 araclar/deneme.py` (Playwright ister) |
| Derleme | iPhone: `codemagic.yaml`, Android: README bölüm 5 |
| Kurulum ayrıntısı | `README.md` |

**Kullanılanlar:** düz HTML ve JavaScript, Capacitor 9, Supabase (ücretsiz plan), Codemagic, TestFlight.

**Yeni sürüm:** `main`'e yükle > Codemagic (`cakir.dubai` hesabı) > bizimkilerdubai > Start new build > TestFlight.

Mekan bilgisi, fotoğraf, puan ve onay uygulamanın içinden değişir, yeni sürüm istemez.

## Dikkat

- Mekanlar artık Supabase'de canlı düzenleniyor. `supabase/seed.sql` dosyasını canlıda yeniden çalıştırma, `www/seed.json` da eski veridir.
- Şifre, `.p12`, `.p8`, Supabase `service_role` anahtarı bu depoya, sohbete veya bu dosyaya yazılmaz. `config.js` içindeki `anonKey` herkese açık anahtardır, sorun değil.
- `.p12` dosyası ve şifresi Mehmet'te, kaybolursa yeni sertifika gerekir.
- Uygulama kimliği: `com.cakirizm.bizimkiler`. Değiştirme.
- Supabase ücretsiz planda bir hafta kullanılmazsa durur, panelden yeniden başlatılır.

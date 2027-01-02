# Bizimkiler Dubai

Güncel durum ve yapılacaklar: [DURUM.md](DURUM.md)

Dubai'deki Türkler için yerler, yorumlar, forum, gruplar ve etkinlikler. Ekranlar `www/` içinde, iPhone projesi `ios/`, Android projesi `android/` içinde (Capacitor).

`www/config.js` Supabase projesine bağlı. Oradaki adres ve anahtar boşaltılırsa uygulama **deneme modunda** açılır: ekranlar görünür, yazılanlar sadece o telefonda kalır.

Uygulama üyelik ekranıyla açılır: e-posta, şifre, takma ad. App Store kuralı gereği “Üye olmadan gez” bağlantısını kaldırma.

## 1. Ortak veri ve üyelik (Supabase)

1. supabase.com'da proje aç.
2. SQL Editor'de sırayla çalıştır: `supabase/migrations/0001_init.sql`, `supabase/migrations/0002_sosyal.sql`, `supabase/migrations/0003_yonetici_kaydetme.sql`, `supabase/migrations/0004_google_puani.sql`, `supabase/migrations/0005_gizlilik.sql`, `supabase/migrations/0006_profil_gizliligi.sql`, sonra `supabase/seed.sql`.
3. Uygulama şu an e-posta ve şifreyle üyelik kullanır (`www/config.js`, `login: 'sifre'`). Denemede Authentication > Sign In / Providers > Email içinde **Confirm email** kapalı olmalı. Herkese açmadan önce kendi SMTP hesabını bağla, Confirm email'i geri aç. Kodla girişe geçmek için iki e-posta şablonuna `{{ .Token }}` ekleyip `login: 'kod'` yap. “Şifremi unuttum” için SMTP bağlı olmalı ve “Reset password” şablonunda `{{ .Token }}` bulunmalı; uygulama bağlantı değil kod ister. Üyelik onayı da aynı: “Confirm signup” şablonunda `{{ .Token }}` bulunmalı.
4. Project Settings > API: adresi ve **anon** anahtarını `www/config.js` içine yaz. `service_role` anahtarını asla yazma.
5. Uygulamaya giriş yap, sonra kendini yönetici yap:
   `insert into public.admins select id from auth.users where email='SENIN@EPOSTAN';`

6. Yardımcı yöneticiler: uygulamada Profil > Yönetim > Üyeler. Atamayı sadece sahip yapar.

Onay kuralları veritabanında zorlanır: üyelerin gönderdiği yer, grup, fotoğraf ve ilanlar yönetici onaylamadan kimseye görünmez. Yorum, sohbet, soru ve etkinlik doğrudan yayınlanır.

Önceki zip'teki SQL'i çalıştırdıysan yeni ve boş bir Supabase projesiyle başla, bu dosya onun yerine geçer.

## 2. Gerçek Instagram ve Google fotoğrafları

Anahtarlar uygulamada değil Supabase'de durur:

    supabase functions deploy places
    supabase functions deploy instagram
    supabase secrets set GOOGLE_PLACES_KEY=... IG_TOKEN=... IG_USER_ID=...

- **Google:** Google Cloud'da Places API (New) açık bir anahtar. Ücretli olabilir, bütçe uyarısı ve günlük kota koy. Kartlardaki puanlar (4,2 gibi) Google'ın şartları gereği saklanmaz, kart ekrana geldikçe canlı sorulur; bu en çok istek harcayan yerdir. Bu yüzden `www/config.js` içinde `googleCards: false` ile kapalı, puan sadece yerin sayfasında çıkar. Yer başına en fazla 5 yorum gelir.
- **Mekan fotoğrafları:** Mekan sayfası açılınca Google'dan en fazla 3 gerçek fotoğraf canlı gelir, çekenin adı üstünde yazar, kopyası saklanmaz. Her fotoğraf ayrı istek sayılır (sayfa başına en fazla 3).
- **Instagram:** Facebook sayfasına bağlı bir işletme hesabın ve Meta geliştirici uygulaman olmalı. Sadece işletme veya içerik üreticisi hesaplarının gönderileri gelir. Süresi dolmayan erişim anahtarı kullan. Meta, canlı kullanım için uygulama incelemesi isteyebilir.
- Bir yerin Instagram'ı gelsin diye kaydında `ig` alanı dolu olmalı.

- **Mekanın kendi sitesi:** Anahtar istemez. `supabase functions deploy site-foto` ile yüklenir. Yönetici, mekanı düzenlerken "Siteden resim getir" ile siteden resim seçer, seçilen resim kopyalanıp saklanır. Yayınlamadan önce mekandan izin al.

## 3. TestFlight (Codemagic, Mac gerekmez)

1. developer.apple.com > Identifiers: `com.cakirizm.bizimkiler` kimliğini ekle.
2. App Store Connect > Uygulamalar > Yeni uygulama: "Bizimkiler Dubai" kaydını bu kimlikle aç.
3. Codemagic'te bu depoyu uygulama olarak ekle.
4. Team settings > Team integrations > Developer Portal: anahtar `BizimDubai2026` adıyla duruyorsa yenisi gerekmez. Adı farklıysa `codemagic.yaml` içinde düzelt.
5. Team settings > codemagic.yaml settings > Code signing identities > iOS certificates: Apple Distribution sertifikası. Oyun için eklediysen aynısı kullanılır.
6. developer.apple.com > Profiles: bu kimlik ve o sertifikayla "App Store Connect" profili oluştur. Codemagic > iOS provisioning profiles > Fetch profiles ile getir.
7. "TestFlight" iş akışını `main` dalından başlat. Bitince App Store Connect > TestFlight'ta kendini dahili test kullanıcısı yap.

Anahtar, sertifika ve profili depoya koyma. Mac varsa: Node 24 ile `npm ci && npx cap sync ios`, sonra `ios/App/App.xcodeproj`. iOS 16 ve üstünde çalışır.

## 4. App Store'a göndermeden önce

- Supabase bağlı, kırmızı "Deneme modu" şeridi kaybolmuş olmalı.
- Apple incelemesi için şifreli bir deneme hesabı aç (Supabase > Authentication > Add user) ve bilgilerini inceleme notuna yaz. Uygulamada "Şifreyle gir" var.
- `gizlilik.html` dosyasındaki boşlukları doldur, bir sitede yayınla, adresini App Store Connect'e yaz.
- Bildirim, engelleme, 3 bildirimde gizleme ve hesap silme hazır. Bildirimleri 24 saat içinde sen incelemelisin.
- Yerlerin bilgilerini tek tek teyit et. Eksik listesi: Profil > Yönetim > Mekanlar, "Tüm mekanlar" süzgeci.
- Telefona anlık bildirim (push) henüz yok, okunmamış mesaj sayısı uygulama açıkken görünür.

Fotoğraf kaynakları uygulamada Profil > Fotoğraf kaynakları altında.

Çeviriler: `araclar/ceviri/` içine `Türkçe|İngilizce|Arapça` satırı ekle, `python3 araclar/dil_yap.py` çalıştır.

## 5. Android

Android Studio yeter, Mac gerekmez. `npm ci && npx cap sync android`, sonra `android/` klasörünü Android Studio'da aç ve çalıştır. Komutla derlemek için `android/` içinde `gradlew assembleDebug` (Android Studio'nun kendi Java'sıyla, Java 21 veya üstü). `www/` değişince `npx cap sync android` komutunu yeniden çalıştır.

- Android 8 ve üstünde çalışır. Konum izni yaklaşıktır, kamera izni istenmez: fotoğrafı telefonun kamera uygulaması çeker.
- Geri tuşu `www/app.js` içindeki `geriTusu` ile çalışır. Yeni bir tam ekran pencere eklersen oraya da ekle.
- İmza anahtarını (`.jks`) depoya koyma.

## Bu sürümdeki bölümler

- **Özel mesaj:** Sadece iki taraf okuyabilir, yöneticiler de göremez. Bildirilen mesajın kopyası yöneticiye düşer.
- **İş ilanları:** İlanlar > Eleman arayanlar / İş arayanlar. İlk günlerde onaya düşer.
- **Dubai rehberi:** İçeriği `www/rehber.js` içinde. Ücret ve kuralları üç ayda bir kontrol et.
- `www/araclar.js`: semt krokisi, namaz ve iftar hesabı, kıdem hesabı, hazır cümleler, para gönderme adresleri (üç ayda bir kontrol et)
- **İşletmeni ekle:** Başvuru onayına düşer. “Onayla, sayfayı ona ver” dersen kişi sayfayı kendi yönetir; önce işletmeyi ara.

- **Haftanın mekanı:** Her hafta kendiliğinden değişir. Mekan sayfası > Yönetim'den sabitleyebilirsin. Para alırsan “Sponsorlu yaz”ı aç.
- **Üye indirimi:** Mekan sayfası > “İndirim ekle”. İşletme sahibinin eklediği indirim önce onayına düşer.
- **İşletme hesabı:** “Burası benim işletmem” isteği Yönetim'e düşer. İşletmeyi kayıtlı numarasından arayıp teyit etmeden onaylama. Sahip, adını ve kategorisini değiştiremez.
- **Yakınımda / Konum:** Mesafe semt merkezine göre yaklaşıktır, konum sunucuya gitmez.
- **Bildirimler:** Zil uygulama içindedir. Telefona anlık bildirim için Apple Developer hesabında APNs anahtarı ve ayrı bir geliştirme gerekir.

Daha önce bir Supabase projesi kurduysan `0001_init.sql` bu sürümde değişti, yeni ve boş bir projeyle başla.
- **Kur:** `open.er-api.com` üzerinden günde bir kez alınır, ücretsizdir. Kaynak bağlantısını sayfadan kaldırma, kullanım şartı.
- **Semt kiraları:** `www/araclar.js` içindeki `YASA`. Bayut raporu yılda iki kez çıkar, Ocak ve Temmuzda güncelle.

## Yazı tipi
Onest, `www/font/` içinde gömülü (SIL Open Font License 1.1, `font/OFL.txt`). Google'dan yüklenmez, internet yokken de çalışır.

## Diller
Uygulama Türkçe yazılır. `www/dil.js` İngilizce veya Arapça seçilince ekrandaki yazıları `www/dil/en.js` ve `www/dil/ar.js` sözlüklerinden çevirir, Arapçada sayfa sağdan sola döner. Yeni bir Türkçe yazı ekleyince iki sözlüğe de aynı anahtarla karşılığını ekle. `#` sayı, `*` ad demektir. Sözlükte olmayan yazı Türkçe kalır.

# Claude için

- Önce `DURUM.md` dosyasını oku: durum, yapılacaklar, bilinen hatalar ve neyin nerede olduğu orada. Bütün kodu baştan tarama.
- Kullanıcıyla Türkçe, kısa ve sade konuş.
- İş bitince `DURUM.md` içinde `[x]` yap, tarihi yaz, yeni hataları tabloya ekle ve aynı commit'e koy.
- Yeni Türkçe metin eklersen çevirisini `araclar/ceviri/` içine yaz ve `python3 araclar/dil_yap.py` çalıştır.
- Canlı Supabase verisini silme, `seed.sql` çalıştırma. Kural değişikliğini yeni bir migration dosyası olarak ekle.
- Gizli anahtar ve şifre isteme, yazma.

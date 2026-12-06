# Sunum Akışı ve Canlı Demo Senaryosu (P2-16)

Proje 2 – Staj ve Sektör Yetkinlik Haritası · Grup 6

Bu belge sunumun sırasını, kimin neyi anlatacağını ve canlı demoda tıklanacak adımları verir. Demo, `seed.sql` örnek verisiyle adım adım denenmiştir (6 Aralık 2026, temiz kurulum provası).

---

## 1. Sunumdan önce (5 dakika)

1. Veri tabanını sıfırla. Demo veriyi değiştirdiği için her provadan sonra yeniden kurun:
   ```bash
   psql -v ON_ERROR_STOP=1 -d proje2 -f db/schema.sql
   psql -v ON_ERROR_STOP=1 -d proje2 -f db/seed.sql
   ```
2. `npm start` ile uygulamayı başlat ve `http://localhost:3000` adresini aç.
3. Tarayıcıda yan yana iki sekme hazırla: biri uygulama, biri GitHub deposu (ER diyagramı ve görevler için).
4. Tüm hesapların parolası `Demo1234!`. Giriş sayfasındaki sekmeler hesabı otomatik doldurur.

---

## 2. Bölüm paylaşımı (öneri, toplam ~15 dakika)

| Sıra | Konu | Kim | Süre |
|---|---|---|---|
| 1 | Problem, amaç, roller, ekip ve çalışma düzeni (GitHub görevleri, PR akışı) | Lider | 2 dk |
| 2 | Paydaşlar, gereksinimler, ER diyagramı (11 tablo), normalizasyon | Analist | 3 dk |
| 3 | Şema kısıtları: PK/FK, CHECK, UNIQUE, RESTRICT / CASCADE / SET NULL, veri tabanı testleri | Test/Kalite (veri tabanı) | 2 dk |
| 4 | Canlı demo (bölüm 3) | Dokümantasyon/Sunum | 5 dk |
| 5 | Uygulama testleri, güvenlik (parametreli SQL, parola özeti, rol denetimi), bilinen sınırlamalar | Test/Kalite (uygulama) | 2 dk |
| 6 | Kapanış ve sorular | Herkes | 1 dk + sorular |

Kimin hangi satırı anlatacağı ekip toplantısında kesinleştirilir. Herkes [sunum-soru-cevap.md](sunum-soru-cevap.md) belgesini okumalıdır.

---

## 3. Canlı demo adımları

### A. Öğrenci: Kerem Aydın (`kerem.aydin@okul.example`)

1. **Ana Sayfa:** Kerem'e en uygun stajlar uyum yüzdesiyle listelenir.
2. **Staj İlanları → Backend Stajyeri:** İlan detayında zorunlu (kırmızı) ve tercih (gri) yetkinlikler, kontenjan ve son başvuru tarihi görünür. Kerem bu ilana zaten başvurmuş, durum *Beklemede*.
3. **Yetkinlik Karşılaştır:** Backend ilanını seç. Hangi zorunlu şartın eksik olduğu ayrı gösterilir.
4. **Staj İlanları → DevOps ve Bulut Stajyeri → Başvur.** Başvuru *Beklemede* olarak oluşur. Bu adım B bölümündeki kontenjan gösterimi için gereklidir.
5. **Başvurularım:** İki başvuru da listededir.
6. (İsteğe bağlı) **Yetkinlik Radarı** ve **Öğrenme Planı:** eksiklerin grafik ve haftalık plan hâli.

**Söylenecek:** "Başvuru tablosu öğrenci ile staj arasındaki çoktan çoğa ilişkidir; birleşik anahtar (ogrenci_id, staj_id) aynı ilana iki kez başvurmayı engeller."

### B. Firma: Barış Sezer, Poyraz Bulut (`temsilci1@poyraz-bulut.example`)

1. **Gelen Başvurular:** Yalnızca Poyraz Bulut'un ilanlarına gelen başvurular görünür. Emre zaten *Kabul* edilmiştir, kontenjan 1'dir.
2. Kerem'in başvurusunda **Kabul → Kaydet.** Uygulama ilan sayfasına döner ve "Kontenjan dolu (1 kişi). Önce başka bir kabulü geri alın." der.

**Söylenecek:** "Kontenjan kontrolü sunucuda, staj satırı kilitlenerek (`SELECT … FOR UPDATE`) yapılır; iki temsilci aynı anda kabul etse bile kontenjan aşılmaz."

3. (İsteğe bağlı) Kerem'i **Red** yap. Kerem'in Başvurularım sayfasında durum değişir.

### C. Danışman: Ayşe Yılmaz (`danisman@okul.example`)

1. **Öğrencilerim:** Yalnızca kendi 5 öğrencisi görünür (Kerem, Zeynep, Mert, Elif, Burak).
2. Adres çubuğuna başka danışmanın öğrencisinin adresini yaz (ör. Selin'in profil adresi) → **403, erişim yok.**
3. **Raporlar:** En çok istenen yetkinlikler ve öğrenci boşluk analizi. **CSV İndir** veya **Yazdır / PDF.**
4. **Yetkinlikler → Python → Sil:** Silinmez, çünkü öğrenciler ve ilanlar kullanıyor (`ON DELETE RESTRICT`).

**Söylenecek:** "Danışman kısıtı yalnızca menüde değil, her istekte sunucu tarafında `WHERE o.danisman_id = $1` ile uygulanır."

### D. Kapanış

- GitHub'da ER diyagramını (`docs/er-diyagrami-v1.png`) ve otomatik testlerin çıktısını (`npm run test:crud` → "TÜM TESTLER BAŞARILI") göster.

---

## 4. Demo sırasında bir şey ters giderse

| Belirti | Çözüm |
|---|---|
| Giriş "E-posta veya parola hatalı" diyor | Seed yüklenmemiş. `schema.sql` + `seed.sql` yükle, uygulamayı yeniden başlat. |
| `EADDRINUSE :3000` | Uygulama zaten açık. Açık olan pencereyi kullan veya kapatıp yeniden başlat. |
| Kerem DevOps'a "zaten başvurdunuz" diyor | Daha önceki provadan kalmış. Veri tabanını sıfırla. |
| Sayfa boş veya 500 | Terminaldeki hata satırını oku; çoğu zaman PostgreSQL kapalıdır. |

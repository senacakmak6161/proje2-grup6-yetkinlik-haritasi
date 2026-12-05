# Test Planı

Proje 2 – Staj ve Sektör Yetkinlik Haritası · Grup 6
Görev: P2-13 · Hazırlayan: Yusuf Veisoğlu · Sürüm: 1.0  5.12.2026

## 1. Amaç ve kapsam

**Amaç:** Veri tabanı bütünlüğünü (anahtarlar, kısıtlar, silme kuralları) ve uygulamanın işlevlerini (`docs/02-gereksinimler.md`) ne ile, nasıl ve hangi ölçütle sınayacağımızı tanımlamak.

**Kapsamdaki gereksinimler:** FR-01 – FR-16, NFR-01 – NFR-04, NFR-06, NFR-07.

**Kapsam dışı:**

| Gereksinim | Neden |
|---|---|
| NFR-05 (performans) | Kabul eşiğini ekip belirleyecek; bu planda yalnızca UY-44 ile gözle kontrol edilir. _(gerekirse düzenleyin)_ |
| _(ekleyin)_ | _(neden)_ |

## 2. Test ortamı

| Öğe | Değer |
|---|---|
| Veri tabanı | PostgreSQL _x64_19 |
| Kurulum | `db/schema.sql`, sonra `db/seed.sql` (boş veri tabanında, `-v ON_ERROR_STOP=1`) |
| Veri | Yalnızca sentetik seed verisi, gerçek kişi verisi yok |
| Otomatik test | `npm run test:crud` |
| Uygulama | `npm start`, `http://localhost:3000` |
| Test hesapları | Öğrenci `kerem.aydin@okul.example` · Danışman `danisman@okul.example` (ikinci: `danisman2@okul.example`) · Firma `temsilci1@kurgu-yazilim.example` · Parola: `Demo1234!` |
| İşletim sistemi / tarayıcı | Windows 11 |
| Test tarihi / test eden | 5.12.2026 Yusuf Veisoğlu -  |

**Önemli:** Bazı testler veriyi değiştirir (silme, ekleme). Her `DB-xx` testi `BEGIN ... ROLLBACK` içinde çalışır, seed bozulmaz. `UY-xx` testlerinde veriyi değiştirenlerden sonra veri tabanını `schema.sql` + `seed.sql` ile yeniden kurun.

## 3. Durum değerleri

| Durum | Anlamı |
|---|---|
| Geçti | Gerçekleşen sonuç beklenenle aynı |
| Kaldı | Fark var; `bug` etiketli issue açıldı, numarası Gerçekleşen sütununda |
| Atlandı | Yapılamadı; nedeni Gerçekleşen sütununda |

## 4. Veri tabanı testleri

**Nasıl çalıştırılır:** Terminalde proje klasöründe `psql -U postgres -d proje2` ile bağlanın. Her testin SQL'ini (bölüm 4.2) yapıştırın. Hata testlerinde psql bir `ERROR:` satırı yazar; satırın başındaki hata kodunu ve mesajını **Gerçekleşen** sütununa yazın. İşlem hata verince açık kalır, her blok sonunda `ROLLBACK;` vardır.

**Ön koşul (hepsi için):** Boş veri tabanına `schema.sql` ve `seed.sql` yüklenmiş.

### 4.1 Test tablosu

| ID | Gereksinim | Test | Ön koşul | Adımlar | Veri | Beklenen | Gerçekleşen | Durum |
|---|---|---|---|---|---|---|---|---|
| DB-01 | NFR-01, FR-01 | Tekrar eden öğrenci e-postası (UNIQUE) | Seed yüklü | Bölüm 4.2'deki `DB-01` SQL'ini çalıştır | Seed verisi | `ERROR`: unique_violation (23505); kayıt eklenmez/değişmez | unique_violation: duplicate key value violates unique constraint "ogrenci_eposta_key"; kayıt eklenmedi  | **Geçti** |

| DB-02 | NFR-01, FR-13 | Tekrar eden kullanıcı e-postası (UNIQUE) | Seed yüklü | Bölüm 4.2'deki `DB-02` SQL'ini çalıştır | Seed verisi | `ERROR`: unique_violation (23505); kayıt eklenmez/değişmez | unique_violation: unique constraint "kullanici_eposta_key"; kayıt eklenmedi | **Geçti** |

| DB-03 | NFR-01, FR-05 | Tekrar eden sektör adı (UNIQUE) | Seed yüklü | Bölüm 4.2'deki `DB-03` SQL'ini çalıştır | Seed verisi | `ERROR`: unique_violation (23505); kayıt eklenmez/değişmez | unique_violation: unique constraint "sektor_ad_key"; kayıt eklenmedi | **Geçti** |

| DB-04 | NFR-01, FR-04 | Tekrar eden firma adı (UNIQUE) | Seed yüklü | Bölüm 4.2'deki `DB-04` SQL'ini çalıştır | Seed verisi | `ERROR`: unique_violation (23505); kayıt eklenmez/değişmez | unique_violation: unique constraint "firma_ad_key"; kayıt eklenmedi | **Geçti** |

| DB-05 | NFR-01, FR-02 | Tekrar eden yetkinlik adı (UNIQUE) | Seed yüklü | Bölüm 4.2'deki `DB-05` SQL'ini çalıştır | Seed verisi | `ERROR`: unique_violation (23505); kayıt eklenmez/değişmez | unique_violation: unique constraint "yetkinlik_ad_key"; kayıt eklenmedi | **Geçti** |

| DB-06 | NFR-01, FR-03 | Aynı yetkinlik aynı öğrenciye ikinci kez (bileşik PK) | Seed yüklü | Bölüm 4.2'deki `DB-06` SQL'ini çalıştır | Seed verisi | `ERROR`: unique_violation (23505); kayıt eklenmez/değişmez | unique_violation: constraint "ogrenci_yetkinlik_pkey"; kayıt eklenmedi | **Geçti** |

| DB-07 | NFR-01, FR-07 | Aynı yetkinlik aynı staja ikinci kez (bileşik PK) | Seed yüklü | Bölüm 4.2'deki `DB-07` SQL'ini çalıştır | Seed verisi | `ERROR`: unique_violation (23505); kayıt eklenmez/değişmez | unique_violation: constraint "staj_yetkinlik_pkey"; kayıt eklenmedi | **Geçti** |

| DB-08 | NFR-01, FR-15 | Aynı öğrencinin aynı staja ikinci başvurusu (bileşik PK) | Seed yüklü | Bölüm 4.2'deki `DB-08` SQL'ini çalıştır | Seed verisi | `ERROR`: unique_violation (23505); kayıt eklenmez/değişmez | unique_violation: constraint "basvuru_pkey"; kayıt eklenmedi | **Geçti** |

| DB-09 | NFR-01, FR-04 | Aynı firma–sektör eşleşmesi ikinci kez (bileşik PK) | Seed yüklü | Bölüm 4.2'deki `DB-09` SQL'ini çalıştır | Seed verisi | `ERROR`: unique_violation (23505); kayıt eklenmez/değişmez | unique_violation: constraint "firma_sektor_pkey"; kayıt eklenmedi | **Geçti** |

| DB-10 | NFR-01, FR-06 | Olmayan firma ile staj (FK) | Seed yüklü | Bölüm 4.2'deki `DB-10` SQL'ini çalıştır | Seed verisi | `ERROR`: foreign_key_violation (23503); işlem reddedilir | foreign_key_violation: constraint "staj_firma_id_fkey"; kayıt eklenmedi | **Geçti** |

| DB-11 | NFR-01, FR-04 | Olmayan sektör ile firma–sektör eşleşmesi (FK) | Seed yüklü | Bölüm 4.2'deki `DB-11` SQL'ini çalıştır | Seed verisi | `ERROR`: foreign_key_violation (23503); işlem reddedilir | 	foreign_key_violation: constraint "firma_sektor_sektor_id_fkey"; kayıt eklenmedi | **Geçti** |

| DB-12 | NFR-01, FR-03 | Olmayan yetkinlik ile öğrenci yetkinliği (FK) | Seed yüklü | Bölüm 4.2'deki `DB-12` SQL'ini çalıştır | Seed verisi | `ERROR`: foreign_key_violation (23503); işlem reddedilir | foreign_key_violation: constraint "ogrenci_yetkinlik_yetkinlik_id_fkey"; kayıt eklenmedi | **Geçti** |

| DB-13 | NFR-01, FR-15 | Olmayan staja başvuru (FK) | Seed yüklü | Bölüm 4.2'deki `DB-13` SQL'ini çalıştır | Seed verisi | `ERROR`: foreign_key_violation (23503); işlem reddedilir | foreign_key_violation: constraint "basvuru_staj_id_fkey"; kayıt eklenmedi | **Geçti** |

| DB-14 | NFR-01, FR-01 | Zorunlu alan boş: öğrenci e-postası (NOT NULL) | Seed yüklü | Bölüm 4.2'deki `DB-14` SQL'ini çalıştır | Seed verisi | `ERROR`: not_null_violation (23502); kayıt eklenmez | not_null_violation: null value in column "eposta" of relation "ogrenci"; kayıt eklenmedi | **Geçti** |

| DB-15 | NFR-01, FR-06 | Zorunlu alan boş: staj başlığı (NOT NULL) | Seed yüklü | Bölüm 4.2'deki `DB-15` SQL'ini çalıştır | Seed verisi | `ERROR`: not_null_violation (23502); kayıt eklenmez | not_null_violation: null value in column "baslik" of relation "staj"; kayıt eklenmedi | **Geçti** |

| DB-16 | NFR-01, FR-02 | Zorunlu alan boş: yetkinlik kategorisi (NOT NULL) | Seed yüklü | Bölüm 4.2'deki `DB-16` SQL'ini çalıştır | Seed verisi | `ERROR`: not_null_violation (23502); kayıt eklenmez | not_null_violation: null value in column "kategori" of relation "yetkinlik"; kayıt eklenmedi | **Geçti** |

| DB-17 | NFR-01, FR-01 | Geçersiz sınıf: 5 (CHECK 1–4) | Seed yüklü | Bölüm 4.2'deki `DB-17` SQL'ini çalıştır | Seed verisi | `ERROR`: check_violation (23514); kayıt eklenmez/değişmez | check_violation: constraint "ogrenci_sinif_check" (sınıf 5); kayıt değişmedi | **Geçti** |

| DB-18 | NFR-01, FR-03 | Geçersiz öğrenci seviyesi: 6 (CHECK 1–5) | Seed yüklü | Bölüm 4.2'deki `DB-18` SQL'ini çalıştır | Seed verisi | `ERROR`: check_violation (23514); kayıt eklenmez/değişmez | check_violation: constraint "ogrenci_yetkinlik_seviye_check" (seviye 6); kayıt değişmedi | **Geçti** |

| DB-19 | NFR-01, FR-07 | Geçersiz minimum seviye: 0 (CHECK 1–5) | Seed yüklü | Bölüm 4.2'deki `DB-19` SQL'ini çalıştır | Seed verisi | `ERROR`: check_violation (23514); kayıt eklenmez/değişmez | check_violation: constraint "staj_yetkinlik_min_seviye_check" (min_seviye 0); kayıt değişmedi | **Geçti** |

| DB-20 | NFR-01, FR-06 | Geçersiz staj durumu: 'Dolu' (CHECK) | Seed yüklü | Bölüm 4.2'deki `DB-20` SQL'ini çalıştır | Seed verisi | `ERROR`: check_violation (23514); kayıt eklenmez/değişmez | check_violation: constraint "staj_durum_check" (durum Dolu); kayıt değişmedi | **Geçti** |

| DB-21 | NFR-01, FR-06 | Geçersiz kontenjan: 0 (CHECK > 0) | Seed yüklü | Bölüm 4.2'deki `DB-21` SQL'ini çalıştır | Seed verisi | `ERROR`: check_violation (23514); kayıt eklenmez/değişmez | check_violation: constraint "staj_kontenjan_check" (kontenjan 0); kayıt değişmedi | **Geçti** |

| DB-22 | NFR-01, FR-06 | Bitiş tarihi başlangıçtan önce (staj_tarih_check) | Seed yüklü | Bölüm 4.2'deki `DB-22` SQL'ini çalıştır | Seed verisi | `ERROR`: check_violation (23514); kayıt eklenmez/değişmez | check_violation: constraint "staj_tarih_check" (bitiş < başlangıç); kayıt değişmedi | **Geçti** |

| DB-23 | NFR-01, FR-15 | Geçersiz başvuru durumu (CHECK) | Seed yüklü | Bölüm 4.2'deki `DB-23` SQL'ini çalıştır | Seed verisi | `ERROR`: check_violation (23514); kayıt eklenmez/değişmez | check_violation: constraint "basvuru_durum_check" (geçersiz durum); kayıt değişmedi | **Geçti** |

| DB-24 | NFR-01, FR-13 | Geçersiz rol: 'admin' (CHECK) | Seed yüklü | Bölüm 4.2'deki `DB-24` SQL'ini çalıştır | Seed verisi | `ERROR`: check_violation (23514); kayıt eklenmez/değişmez | check_violation: constraint "kullanici_rol_baglanti_check" (rol 'admin'); kayıt eklenmedi. Not: kullanici_rol_check yerine bu kısıt raporlandı, çünkü PostgreSQL CHECK'leri alfabetik sırayla kontrol eder | **Geçti** |

| DB-25 | NFR-01, FR-13 | Öğrenci rolü ama öğrenci bağlantısı yok (kullanici_rol_baglanti_check) | Seed yüklü | Bölüm 4.2'deki `DB-25` SQL'ini çalıştır | Seed verisi | `ERROR`: check_violation (23514); kayıt eklenmez/değişmez | check_violation: constraint "kullanici_rol_baglanti_check" (öğrenci rolü, öğrenci bağlantısı yok); kayıt eklenmedi | **Geçti** |

| DB-26 | NFR-01, FR-16 | Firma rolü ama temsilci adı soyadı yok (kullanici_rol_baglanti_check) | Seed yüklü | Bölüm 4.2'deki `DB-26` SQL'ini çalıştır | Seed verisi | `ERROR`: check_violation (23514); kayıt eklenmez/değişmez | check_violation: constraint "kullanici_rol_baglanti_check" (firma rolü, temsilci adı yok); kayıt eklenmedi | **Geçti** |

| DB-27 | NFR-01, FR-13 | Aynı öğrenciye ikinci hesap (kullanici.ogrenci_id UNIQUE) | Seed yüklü | Bölüm 4.2'deki `DB-27` SQL'ini çalıştır | Seed verisi | `ERROR`: unique_violation (23505); kayıt eklenmez/değişmez | unique_violation: constraint "kullanici_ogrenci_id_key"; kayıt eklenmedi | **Geçti** |

| DB-28 | NFR-02, FR-04 | Stajı olan firma silinemez (ON DELETE RESTRICT) | Seed yüklü | Bölüm 4.2'deki `DB-28` SQL'ini çalıştır | Seed verisi | `ERROR`: foreign_key_violation (23503); işlem reddedilir | foreign_key_violation: violates RESTRICT setting of constraint "staj_firma_id_fkey" on table "staj"; firma silinmedi | **Geçti** |

| DB-29 | NFR-02, FR-05 | Firması olan sektör silinemez (ON DELETE RESTRICT) | Seed yüklü | Bölüm 4.2'deki `DB-29` SQL'ini çalıştır | Seed verisi | `ERROR`: foreign_key_violation (23503); işlem reddedilir | foreign_key_violation: violates RESTRICT setting of constraint "firma_sektor_sektor_id_fkey" on table "firma_sektor"; sektör silinmedi | **Geçti** |

| DB-30 | NFR-02, FR-02 | Kullanılan yetkinlik silinemez (ON DELETE RESTRICT) | Seed yüklü | Bölüm 4.2'deki `DB-30` SQL'ini çalıştır | Seed verisi | `ERROR`: foreign_key_violation (23503); işlem reddedilir | foreign_key_violation: violates RESTRICT setting of constraint "ogrenci_yetkinlik_yetkinlik_id_fkey" on table "ogrenci_yetkinlik"; yetkinlik silinmedi | **Geçti** |
| DB-31 | NFR-02, FR-02 | Kullanılmayan yetkinlik silinebilir (Kotlin) | Seed yüklü | Bölüm 4.2'deki `DB-31` SQL'ini çalıştır | Seed verisi | `DELETE 1`; Kotlin hiçbir yerde kullanılmadığı için silinir | DELETE 1; kullanılmayan yetkinlik (Kotlin) silinebildi | **Geçti** |

| DB-32 | NFR-02, FR-01 | Öğrenci silinince yetkinlikleri, başvuruları ve hesabı da silinir (CASCADE) | Seed yüklü | Bölüm 4.2'deki `DB-32` SQL'ini çalıştır | Seed verisi | Seed'e göre sayılar 29 / 7 / 15 → 25 / 6 / 14 olur (üçü de azalır) | Öğrenci silinince sayılar 29/7/15 → 25/6/14 oldu: yetkinlikleri, başvurusu ve hesabı da silindi (CASCADE) | **Geçti** |

| DB-33 | NFR-02, FR-06 | Staj silinince gerekli yetkinlikleri ve başvuruları da silinir (CASCADE) | Seed yüklü | Bölüm 4.2'deki `DB-33` SQL'ini çalıştır | Seed verisi | Seed'e göre sayılar 20 / 7 → 16 / 5 olur (ikisi de azalır) | Staj silinince sayılar 20/7 → 16/5 oldu: gerekli yetkinlikleri ve başvuruları da silindi (CASCADE) | **Geçti** |

| DB-34 | NFR-02, FR-16 | Danışman silinince öğrenciler silinmez, danışman bağı boşalır (SET NULL) | Seed yüklü | Bölüm 4.2'deki `DB-34` SQL'ini çalıştır | Seed verisi | `DELETE 1`; sonuç `8 \| 5`: öğrenci sayısı 8 kalır, 5 öğrenci danışmansız olur | DELETE 1; öğrenci sayısı 8 kaldı, 5 öğrenci danışmansız oldu (SET NULL) | **Geçti** |

| DB-35 | NFR-02 | Birincil anahtar güncellenemez (ON UPDATE RESTRICT) | Seed yüklü | Bölüm 4.2'deki `DB-35` SQL'ini çalıştır | Seed verisi | `ERROR`: foreign_key_violation (23503); işlem reddedilir | foreign_key_violation: violates RESTRICT setting of constraint "kullanici_ogrenci_id_fkey" on table "kullanici"; ogrenci_id değişmedi | **Geçti** |

| DB-36 | FR-08 | Boşluk analizi sorgusu: Kerem × Backend Stajyeri | Seed yüklü | Bölüm 4.2'deki `DB-36` SQL'ini çalıştır | Seed verisi | Docker: Eksik (tercih); Git: Eksik (1 < 2, zorunlu); Python: Karşılıyor (4 ≥ 3); SQL: Karşılıyor (3 ≥ 3) | Python (4 ≥ 3) ve SQL (3 ≥ 3) karşılıyor; Git (1 < 2, zorunlu) ve Docker (yok, tercih) eksik; 4 satır döndü | **Geçti** |

### 4.2 SQL'ler

**DB-01 – Tekrar eden öğrenci e-postası (UNIQUE)**

```sql
BEGIN;
INSERT INTO ogrenci (ad, soyad, eposta, bolum, sinif)
VALUES ('Test', 'Kisi', 'kerem.aydin@okul.example', 'Test', 1);
ROLLBACK;
```

**DB-02 – Tekrar eden kullanıcı e-postası (UNIQUE)**

```sql
BEGIN;
INSERT INTO kullanici (eposta, parola_ozeti, rol, firma_id, ad_soyad)
SELECT 'danisman@okul.example', 'x', 'firma', firma_id, 'Test Kisi'
FROM firma WHERE ad = 'Kurgu Yazılım';
ROLLBACK;
```

**DB-03 – Tekrar eden sektör adı (UNIQUE)**

```sql
BEGIN;
INSERT INTO sektor (ad) VALUES ('Finans');
ROLLBACK;
```

**DB-04 – Tekrar eden firma adı (UNIQUE)**

```sql
BEGIN;
INSERT INTO firma (ad) VALUES ('Kurgu Yazılım');
ROLLBACK;
```

**DB-05 – Tekrar eden yetkinlik adı (UNIQUE)**

```sql
BEGIN;
INSERT INTO yetkinlik (ad, kategori) VALUES ('SQL', 'Test');
ROLLBACK;
```

**DB-06 – Aynı yetkinlik aynı öğrenciye ikinci kez (bileşik PK)**

```sql
BEGIN;
INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, seviye)
SELECT o.ogrenci_id, y.yetkinlik_id, 2
FROM ogrenci o, yetkinlik y
WHERE o.eposta = 'kerem.aydin@okul.example' AND y.ad = 'Python';
ROLLBACK;
```

**DB-07 – Aynı yetkinlik aynı staja ikinci kez (bileşik PK)**

```sql
BEGIN;
INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_seviye)
SELECT s.staj_id, y.yetkinlik_id, 2
FROM staj s, yetkinlik y
WHERE s.baslik = 'Backend Stajyeri' AND y.ad = 'Python';
ROLLBACK;
```

**DB-08 – Aynı öğrencinin aynı staja ikinci başvurusu (bileşik PK)**

```sql
BEGIN;
INSERT INTO basvuru (ogrenci_id, staj_id)
SELECT o.ogrenci_id, s.staj_id
FROM ogrenci o, staj s
WHERE o.eposta = 'kerem.aydin@okul.example' AND s.baslik = 'Backend Stajyeri';
ROLLBACK;
```

**DB-09 – Aynı firma–sektör eşleşmesi ikinci kez (bileşik PK)**

```sql
BEGIN;
INSERT INTO firma_sektor (firma_id, sektor_id)
SELECT f.firma_id, s.sektor_id
FROM firma f, sektor s
WHERE f.ad = 'Kurgu Yazılım' AND s.ad = 'Yazılım';
ROLLBACK;
```

**DB-10 – Olmayan firma ile staj (FK)**

```sql
BEGIN;
INSERT INTO staj (firma_id, baslik, durum)
VALUES (999999, 'Test Staj', 'Açık');
ROLLBACK;
```

**DB-11 – Olmayan sektör ile firma–sektör eşleşmesi (FK)**

```sql
BEGIN;
INSERT INTO firma_sektor (firma_id, sektor_id)
SELECT firma_id, 999999 FROM firma WHERE ad = 'Kurgu Yazılım';
ROLLBACK;
```

**DB-12 – Olmayan yetkinlik ile öğrenci yetkinliği (FK)**

```sql
BEGIN;
INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, seviye)
SELECT ogrenci_id, 999999, 3 FROM ogrenci WHERE eposta = 'elif.sahin@okul.example';
ROLLBACK;
```

**DB-13 – Olmayan staja başvuru (FK)**

```sql
BEGIN;
INSERT INTO basvuru (ogrenci_id, staj_id)
SELECT ogrenci_id, 999999 FROM ogrenci WHERE eposta = 'elif.sahin@okul.example';
ROLLBACK;
```

**DB-14 – Zorunlu alan boş: öğrenci e-postası (NOT NULL)**

```sql
BEGIN;
INSERT INTO ogrenci (ad, soyad, bolum, sinif)
VALUES ('Test', 'Kisi', 'Test', 1);
ROLLBACK;
```

**DB-15 – Zorunlu alan boş: staj başlığı (NOT NULL)**

```sql
BEGIN;
INSERT INTO staj (firma_id, durum)
SELECT firma_id, 'Açık' FROM firma WHERE ad = 'Kurgu Yazılım';
ROLLBACK;
```

**DB-16 – Zorunlu alan boş: yetkinlik kategorisi (NOT NULL)**

```sql
BEGIN;
INSERT INTO yetkinlik (ad) VALUES ('Test Yetkinlik');
ROLLBACK;
```

**DB-17 – Geçersiz sınıf: 5 (CHECK 1–4)**

```sql
BEGIN;
UPDATE ogrenci SET sinif = 5 WHERE eposta = 'kerem.aydin@okul.example';
ROLLBACK;
```

**DB-18 – Geçersiz öğrenci seviyesi: 6 (CHECK 1–5)**

```sql
BEGIN;
UPDATE ogrenci_yetkinlik SET seviye = 6
WHERE ogrenci_id = (SELECT ogrenci_id FROM ogrenci WHERE eposta = 'kerem.aydin@okul.example');
ROLLBACK;
```

**DB-19 – Geçersiz minimum seviye: 0 (CHECK 1–5)**

```sql
BEGIN;
UPDATE staj_yetkinlik SET min_seviye = 0
WHERE staj_id = (SELECT staj_id FROM staj WHERE baslik = 'Backend Stajyeri');
ROLLBACK;
```

**DB-20 – Geçersiz staj durumu: 'Dolu' (CHECK)**

```sql
BEGIN;
UPDATE staj SET durum = 'Dolu' WHERE baslik = 'Genel Staj';
ROLLBACK;
```

**DB-21 – Geçersiz kontenjan: 0 (CHECK > 0)**

```sql
BEGIN;
UPDATE staj SET kontenjan = 0 WHERE baslik = 'Genel Staj';
ROLLBACK;
```

**DB-22 – Bitiş tarihi başlangıçtan önce (staj_tarih_check)**

```sql
BEGIN;
UPDATE staj SET baslangic_tarihi = '2027-08-01', bitis_tarihi = '2027-07-01'
WHERE baslik = 'Genel Staj';
ROLLBACK;
```

**DB-23 – Geçersiz başvuru durumu (CHECK)**

```sql
BEGIN;
UPDATE basvuru SET durum = 'Onaylandı'
WHERE ogrenci_id = (SELECT ogrenci_id FROM ogrenci WHERE eposta = 'kerem.aydin@okul.example');
ROLLBACK;
```

**DB-24 – Geçersiz rol: 'admin' (CHECK)**

```sql
BEGIN;
INSERT INTO kullanici (eposta, parola_ozeti, rol)
VALUES ('test@okul.example', 'x', 'admin');
ROLLBACK;
```

**DB-25 – Öğrenci rolü ama öğrenci bağlantısı yok (kullanici_rol_baglanti_check)**

```sql
BEGIN;
INSERT INTO kullanici (eposta, parola_ozeti, rol)
VALUES ('test@okul.example', 'x', 'ogrenci');
ROLLBACK;
```

**DB-26 – Firma rolü ama temsilci adı soyadı yok (kullanici_rol_baglanti_check)**

```sql
BEGIN;
INSERT INTO kullanici (eposta, parola_ozeti, rol, firma_id)
SELECT 'test@kurgu-yazilim.example', 'x', 'firma', firma_id
FROM firma WHERE ad = 'Kurgu Yazılım';
ROLLBACK;
```

**DB-27 – Aynı öğrenciye ikinci hesap (kullanici.ogrenci_id UNIQUE)**

```sql
BEGIN;
INSERT INTO kullanici (eposta, parola_ozeti, rol, ogrenci_id)
SELECT 'ikinci.hesap@okul.example', 'x', 'ogrenci', ogrenci_id
FROM ogrenci WHERE eposta = 'kerem.aydin@okul.example';
ROLLBACK;
```

**DB-28 – Stajı olan firma silinemez (ON DELETE RESTRICT)**

```sql
BEGIN;
DELETE FROM firma WHERE ad = 'Kurgu Yazılım';
ROLLBACK;
```

**DB-29 – Firması olan sektör silinemez (ON DELETE RESTRICT)**

```sql
BEGIN;
DELETE FROM sektor WHERE ad = 'Finans';
ROLLBACK;
```

**DB-30 – Kullanılan yetkinlik silinemez (ON DELETE RESTRICT)**

```sql
BEGIN;
DELETE FROM yetkinlik WHERE ad = 'SQL';
ROLLBACK;
```

**DB-31 – Kullanılmayan yetkinlik silinebilir (Kotlin)**

```sql
BEGIN;
DELETE FROM yetkinlik WHERE ad = 'Kotlin';
ROLLBACK;
```

**DB-32 – Öğrenci silinince yetkinlikleri, başvuruları ve hesabı da silinir (CASCADE)**

```sql
BEGIN;
SELECT (SELECT count(*) FROM ogrenci_yetkinlik) AS oy,
       (SELECT count(*) FROM basvuru)           AS basvuru,
       (SELECT count(*) FROM kullanici)         AS hesap;   -- önce
DELETE FROM ogrenci WHERE eposta = 'kerem.aydin@okul.example';
SELECT (SELECT count(*) FROM ogrenci_yetkinlik) AS oy,
       (SELECT count(*) FROM basvuru)           AS basvuru,
       (SELECT count(*) FROM kullanici)         AS hesap;   -- sonra
ROLLBACK;
```

**DB-33 – Staj silinince gerekli yetkinlikleri ve başvuruları da silinir (CASCADE)**

```sql
BEGIN;
SELECT (SELECT count(*) FROM staj_yetkinlik) AS sy,
       (SELECT count(*) FROM basvuru)        AS basvuru;   -- önce
DELETE FROM staj WHERE baslik = 'Backend Stajyeri';
SELECT (SELECT count(*) FROM staj_yetkinlik) AS sy,
       (SELECT count(*) FROM basvuru)        AS basvuru;   -- sonra
ROLLBACK;
```

**DB-34 – Danışman silinince öğrenciler silinmez, danışman bağı boşalır (SET NULL)**

```sql
BEGIN;
DELETE FROM danisman WHERE eposta = 'danisman@okul.example';
SELECT count(*) AS toplam_ogrenci,
       count(*) FILTER (WHERE danisman_id IS NULL) AS danismansiz
FROM ogrenci;
ROLLBACK;
```

**DB-35 – Birincil anahtar güncellenemez (ON UPDATE RESTRICT)**

```sql
BEGIN;
UPDATE ogrenci SET ogrenci_id = 9999 WHERE eposta = 'kerem.aydin@okul.example';
ROLLBACK;
```

**DB-36 – Boşluk analizi sorgusu: Kerem × Backend Stajyeri**

```sql
BEGIN;
SELECT y.ad, sy.min_seviye, sy.zorunlu, oy.seviye,
       CASE WHEN oy.seviye >= sy.min_seviye THEN 'Karşılıyor' ELSE 'Eksik' END AS sonuc
FROM staj s
JOIN staj_yetkinlik sy ON sy.staj_id = s.staj_id
JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
LEFT JOIN ogrenci_yetkinlik oy
       ON oy.yetkinlik_id = y.yetkinlik_id
      AND oy.ogrenci_id = (SELECT ogrenci_id FROM ogrenci WHERE eposta = 'kerem.aydin@okul.example')
WHERE s.baslik = 'Backend Stajyeri'
ORDER BY y.ad;
ROLLBACK;
```

### 4.3 Kurulum testi

| ID | Gereksinim | Test | Ön koşul | Adımlar | Veri | Beklenen | Gerçekleşen | Durum |
|---|---|---|---|---|---|---|---|---|

| DB-37 | NFR-06 | Boş veri tabanında kurulum | Boş, UTF8 veri tabanı (`dropdb` + `createdb`) | `psql -v ON_ERROR_STOP=1 -f db/schema.sql`, sonra `psql -v ON_ERROR_STOP=1 -f db/seed.sql` | — | İki komut da hatasız biter. Beklenen kayıt sayıları (README): 5 sektör, 6 firma, 8 firma–sektör eşleşmesi, 8 staj, 2 danışman, 8 öğrenci, 10 yetkinlik, 7 başvuru, 15 kullanıcı hesabı | İki komut hatasız bitti. Sayılar beklenenle aynı: 5 sektör, 8 staj, 6 firma, 2 danışman, 8 öğrenci, 10 yetkinlik, 7 başvuru, 15 hesap. | **Geçti** |

      | DB-38 | NFR-07 | Parolalar düz metin saklanmıyor | Uygulama bir kez açılmış (hesaplar parola alır) | `SELECT eposta, parola_ozeti FROM kullanici LIMIT 5;` | — | `parola_ozeti` okunabilir parola (`Demo1234!`) içermez, hash biçimindedir | parola_ozeti değerleri scrypt$... biçiminde hash; düz metin parola görünmüyor (5 hesap kontrol edildi) | **Geçti** |

## 5. Uygulama testleri

**Ön koşul (aksi belirtilmedikçe):** Veri tabanı seed ile kurulu, `npm start` çalışıyor, tarayıcıda `http://localhost:3000`.

| ID | Gereksinim | Test | Ön koşul | Adımlar | Veri | Beklenen | Gerçekleşen | Durum |
|---|---|---|---|---|---|---|---|---|

| UY-01 | FR-13, AC-13.1 | Doğru bilgiyle giriş | Çıkış yapılmış | `/giris` sayfasında e-posta ve parolayı girip gönder | kerem.aydin@okul.example / Demo1234! | Giriş yapılır, öğrenci rolüne uygun ana sayfa açılır | Giriş yapıldı , ana sayfa açıldı | **Geçti** |

| UY-02 | FR-13, AC-13.2 | Yanlış parolayla giriş | Çıkış yapılmış | Doğru e-posta, yanlış parola ile gönder | kerem.aydin@okul.example / yanlis | Giriş reddedilir, hata mesajı görünür; hangi alanın yanlış olduğu belirtilmez | Giriş yapılamadı "E-posta veya parola hatalı." hata mesajı göründü | **Geçti** |

| UY-03 | FR-13, AC-13.3 | Çıkış sonrası korumalı sayfa | Giriş yapılmış | Çıkış yap, sonra adres çubuğuna `/ogrenciler` yaz | — | Giriş sayfasına yönlendirilir | Giriş yapıldı , Çıkış yapıp tekrar girildiğinde Ana sayfaya yönlendirdi | *Kaldı* |

| UY-04 | FR-13, AC-13.4 | Aynı e-posta ile ikinci hesap | — | `/kayit` sayfasında mevcut bir e-posta ile kayıt ol | kerem.aydin@okul.example | Hata mesajı görünür, ikinci hesap oluşmaz | Kayıt olmaya izin verilmedi "Bu e-posta adresi zaten kayıtlı." hata mesajı göründü | **Geçti** |

| UY-05 | FR-13 | Rolüne göre ana sayfa | — | Öğrenci, danışman ve firma hesabıyla sırayla giriş yap | Bölüm 2'deki üç hesap | Her rol kendi menüsünü ve ekranlarını görür | Öğrenci olarak giriş yapıldı, Öğrenci ana sayfasına yönlendirildi. Danışman olarak giriş yapıldı, Danışman ana sayfasına yönlendirildi. Firma temsilcisi olarak giriş yapıldı , Temsilci ana sayfasına yönlendirildi | **Geçti** |

| UY-06 | FR-01, AC-01.3 | Öğrenci profili güncelleme | Öğrenci girişi | `/ogrenciler/<kendi id>/duzenle` sayfasında bölüm veya sınıfı değiştirip kaydet | Sınıf: 3 → 4 | Profilde yeni değer görünür | Profili düzenle menüsünde sınıf 3 ten 4 e çekildi. profilde 4. sınıf gözlemlendi | **Geçti** |

| UY-07 | FR-01, FR-16 | Danışmanın öğrenci listesi | Danışman girişi (`danisman@okul.example`) | `/ogrenciler` sayfasını aç | — | Yalnızca kendi öğrencileri listelenir (5 öğrenci) | Danışman öğretmen hesabında sadece danışmanı olunan öğrenciler gözlemlendi. Öğrencilerin danışman öğretmeni değiştirildiğinde değiştirilen öğrenciler görüntülenmedi. | **Geçti** |

| UY-08 | FR-03, AC-03.1 | Öğrenciye yetkinlik ekleme | Öğrenci girişi | Profilde yetkinlik ve seviye seçip ekle | Linux, seviye 3 | Yetkinlik seviyesiyle profilde görünür | Linux seviye 3 seçilip eklendiğinde profilde görüntülendi | **Geçti** |

| UY-09 | FR-03, AC-03.2 | Aynı yetkinliği ikinci kez ekleme | Öğrenci girişi | Profilde zaten olan yetkinliği tekrar ekle | Python | Hata mesajı görünür, kayıt çoğalmaz | Eklenen yetkinlikler yetkinlik ekleme menüsünde görüntülenmediğden kaynaklı kopya yetkinlik oluşturulamadı | **Geçti** |

| UY-10 | FR-03 | Seviye güncelleme ve silme | Öğrenci girişi | Bir yetkinliğin seviyesini değiştir, sonra o yetkinliği kaldır | Git: 1 → 2, sonra sil | Güncelleme listede görünür; silinince profilden kalkar | Git seviyesi 2 ye çekildi. profilde git seviye 2 olarak gözlemlenildi. Git seviyesi kaldırıldı. profilde git gözlemlenmedi | **Geçti** |

| UY-11 | FR-03, AC-03.3 | Geçersiz seviye | Öğrenci girişi | Seviye alanına ölçek dışı değer vermeyi dene (formda mümkün değilse nedenini yazıp Atlandı seç) | Seviye 6 | Reddedilir, anlaşılır hata mesajı görünür | Seviye seçme bölümünde geçersiz seviyeler gözükmemesinden kaynaklı seçilemedi | **Geçti** |

| UY-12 | FR-12, AC-12.1 | Yetkinlik profili özeti | Öğrenci girişi | `/ogrenciler/<kendi id>` sayfasını aç | — | Yetkinlikler seviyeleriyle ve toplam sayıyla özetlenir | Yetkinlikler seviyeleriyle gözlemlendi. ortalama yetkinlik ortalaması gözlemlendi | **Geçti** |

| UY-13 | FR-02, AC-02.1 | Yetkinlik ekleme | Danışman girişi | `/yetkinlikler/yeni` ile yeni yetkinlik ekle | TypeScript, Programlama dili | Listede görünür | Yetkinlik oluşturuldu. yetkinlikler sekmesinde gözlemlenildi | **Geçti** |

| UY-14 | FR-02, AC-02.2 | Aynı adla ikinci yetkinlik | Danışman girişi | Mevcut adla yeni yetkinlik eklemeyi dene; boş ad ile de dene | SQL; boş ad | Her ikisi de hata mesajıyla reddedilir | Boş yetkinlik oluşumu denendi "Yetkinlik adı zorunludur ve boş bırakılamaz. Kategori zorunludur ve boş bırakılamaz." uyarı mesajı gözlemlendi , Aynı isim aynı kategori olan yetkinlik denemesi engellendi "Bu isimde bir yetkinlik zaten kayıtlı. Farklı bir yetkinlik adı girin." uyarı mesajı gözlemlendi , Aynı isim farklı kategoride yetkinlik denemesi engellendi "Bu isimde bir yetkinlik zaten kayıtlı. Farklı bir yetkinlik adı girin." uyarı mesajı gözlemlendi. | **Geçti** |

| UY-15 | FR-02, AC-02.3 | Kullanılan yetkinliği silme | Danışman girişi | Öğrenci/staj tarafından kullanılan yetkinliği sil | SQL | Uyarı görünür, yetkinlik silinmez | Öğrenci tarafından kullanılan Git yetkinliği silinemedi "Bu yetkinlik bir öğrenci veya staj ilanı tarafından kullanıldığı için silinemez." uyarı mesajı gözlemlendi | **Geçti** |

| UY-16 | FR-02 | Kullanılmayan yetkinliği silme | Danışman girişi (veriyi değiştirir) | Hiçbir yerde kullanılmayan yetkinliği sil | Kotlin | Silinir, listeden kalkar | Öğrenci/staj tarafından kullanılmayan yetkinlik silindi, listeden kalktı. | **Geçti** |

| UY-17 | FR-05, AC-05.1, AC-05.2 | Sektör ekleme ve tekrar eden ad | Danışman girişi | `/sektorler/yeni` ile sektör ekle; aynı adla ikinci kez ekle | Test Sektörü | İlki eklenir ve firma formunda seçilebilir; ikincisi hata verir | Yeni sektör eklendi , listede gözlemlendi. Aynı isimde ikinci sektör ekleme reddedildi "Bu isimde bir sektör zaten kayıtlı." uyarı mesajı gözlemlendi | **Geçti** |

| UY-18 | FR-05, NFR-02 | Firması olan sektörü silme | Danışman girişi | Firması olan sektörü sil | Finans | Uyarı görünür, sektör silinmez | Firması olan sektör silinmesi reddedildi "Bu sektöre bağlı firmalar bulunduğu için sektör silinemez." uyarısı gözlemlendi | **Geçti** |

| UY-19 | FR-04, AC-04.1, AC-04.2 | Firma düzenleme ve sektör zorunluluğu | Firma girişi | `/firmalar/<id>/duzenle` sayfasında sektör seçimini değiştir; tüm sektörleri kaldırıp kaydetmeyi dene | Kurgu Yazılım | Birden çok sektör seçilebilir; sektörsüz kayıt hata mesajıyla reddedilir | Sektör başarıyla değiştirildi. Tüm sektörler kaldırıldığında kaydetme reddedildi "En az bir sektör seçilmelidir." hata mesajı gözlemlendi | **Geçti** |

| UY-20 | FR-04, AC-04.3 | Stajı olan firmayı silme | Firma girişi | Firmayı sil | Kurgu Yazılım | Uyarı görünür, firma silinmez | Firma silinmesi reddedildi "Bu firmaya bağlı staj ilanları veya temsilci hesapları bulunduğu için firma silinemez." hata mesajı gözlemlendi | **Geçti** |

| UY-21 | FR-06, AC-06.1 | Staj ekleme ve hatalı girişler | Firma girişi | `/stajlar/yeni` ile staj ekle; sonra bitiş tarihi başlangıçtan önce olan ve kontenjanı 0 olan staj eklemeyi dene | Geçerli; bitiş < başlangıç; kontenjan 0 | Geçerli staj listede görünür; diğer ikisi hata mesajıyla reddedilir | Staj eklendi. başlangıç tarihi bitiş tarihinden önce olan staj açılması reddedildi "Bitiş tarihi başlangıç tarihinden önce olamaz." hata mesajı gözlemlendi. kontenjanı 0 olan staj açılması reddedildi "Kontenjan 1 ile 1000 arasında bir tam sayı olmalıdır (boş bırakılabilir)." hata mesajı gözlemlendi | **Geçti** |

| UY-22 | FR-06, AC-06.3 | Staj güncelleme ve silme | Firma girişi | Eklediğin stajın başlığını güncelle, sonra sil | — | Güncelleme listede görünür; silinince listeden kalkar | staj başlığı güncellendi, listede gözlemlendi. staj başlığı boş bırakıldığında kayıt reddedildi "Staj başlığı zorunludur ve boş bırakılamaz."hata mesajı gözlemlendi. Staj silindi , Silinen staj listeden kaldırıldı | **Geçti** |

| UY-23 | FR-07, AC-07.1 – AC-07.3 | Staja gerekli yetkinlik ekleme | Firma girişi | Stajın detayında yetkinliği minimum seviye ve zorunlu/tercih seçerek ekle; aynısını ikinci kez ekle; geçersiz seviye dene | Linux, seviye 2, tercih | Detayda görünür; ikinci ekleme ve geçersiz seviye reddedilir | Aynı seçenek eklemesi başarısız (ekleme listesinde aynı seçenek 2. seferde gözlemlenmedi) geçersiz seviye listede olmadığından eklenemedi. | **Geçti** |

| UY-24 | FR-08, AC-08.1, AC-08.2 | Karşılaştırma: kısmen uygun | Öğrenci girişi (Kerem) | `/karsilastirma` sayfasında Backend Stajyeri'ni seç | Kerem × Backend Stajyeri | Python ve SQL karşılanıyor; Git eksik (1, hedef 2, zorunlu); Docker eksik (tercih); tercih eksikliği uygunluğu bozmaz | Staj karşılaştırılması gözlemlendi "1 zorunlu şart eksik. Başvurmadan önce bunlara öncelik verin." uyarı mesajı gözlemlendi. git seviyesi 2 ye arttırıldığında "Zorunlu şartların hepsi karşılanıyor. 1 tercih sebebi yetkinlik eksik (başvuruya engel değil)." mesajı gözlemlendi | **Geçti** |

| UY-25 | FR-08 | Karşılaştırma: tümü karşılanıyor | Danışman girişi | Öğrenci olarak Mert, staj olarak Backend Stajyeri seç | Mert × Backend Stajyeri | Tüm yetkinlikler "karşılıyor" listesinde, eksik yok | Mert ile backend stajyeri karşılaştırması gözlemlendi "Zorunlu şartların hepsi karşılanıyor." mesajı gözlemlendi. | **Geçti** |

| UY-26 | FR-08 | Karşılaştırma: hiç yetkinlik yok | Danışman girişi | Öğrenci olarak Elif, staj olarak Backend Stajyeri seç | Elif × Backend Stajyeri | Tüm gerekli yetkinlikler "eksik" listesinde, hedef seviyeleriyle | Elif ile Backend Stajyeri karşılaştırması gözlemlendi "3 zorunlu şart eksik. Başvurmadan önce bunlara öncelik verin." uyarı mesajı gözlemlendi. | **Geçti** |

| UY-27 | FR-08, AC-08.3 | Karşılaştırma: yetkinliği olmayan staj | Danışman veya öğrenci girişi | Genel Staj'ı seç | Genel Staj | Pozisyonun yetkinliği olmadığını belirten mesaj görünür | Karşılaştırma gözlemlendi "Gerekli Yetkinlik Tanımlı Değil: Genel Staj (Kurgu Yazılım) pozisyonu için henüz yetkinlik şartı girilmemiş." uyarı mesajı gözlemlendi. | **Geçti** |

| UY-28 | FR-09, AC-09.1 – AC-09.3 | Staj filtreleme | Herhangi bir giriş | `/stajlar` sayfasında yetkinliğe, sonra sektör ve firmaya birlikte göre filtrele; sonuç vermeyecek bir filtre dene | Yetkinlik: Docker; sektör + firma; çelişen filtre | Sonuçlar filtreye uyar; kayıt yoksa "sonuç bulunamadı" görünür | Sonuçlar ile filtre arasında uyum gözlemlendi | **Geçti** |

| UY-29 | FR-10, AC-10.1, AC-10.2 | En çok talep edilen yetkinlikler raporu | Danışman girişi | `/raporlar` sayfasında raporu aç; sektör filtresi uygula | — | Yetkinlikler kaç stajda istendiğine göre azalan sırada; filtre sonucu değiştirir | Filtrelerle uyum gözlemlenmedi | **Geçti** |

| UY-30 | FR-11, AC-11.1, AC-11.2 | Öğrenci–yetkinlik boşlukları raporu | Danışman girişi | `/raporlar` sayfasında boşluk raporunu aç; sektör/pozisyon seç | — | Eksik yetkinlikler ve eksiği olan öğrenci sayısı görünür; en az iki zorunlu eksiği olanlar ayrı listelenebilir | Eksikleri olan öğrencilerin eksiklik yüzdeleri gözlemlendi. en az 2 zorunlu eksiği olanlar ayrıca gözlemlendi. filtre ile uyumlu sonuçlar gözlemlendi. | **Geçti** |

| UY-31 | FR-10, FR-11 | Rapor CSV çıktısı | Danışman girişi | `/raporlar/csv` ile dosyayı indir, aç | — | Dosya inip açılır; Türkçe karakterler bozulmaz | csv dosyası indirildi. türkçe karakterlde bozulma gözlemlenmedi.  | **Geçti** |

| UY-32 | FR-15 | Staja başvuru | Öğrenci girişi (kerem) | Açık bir stajın detayında başvur; `/basvurular` sayfasına bak | Kerem × Backend Stajyeri | Başvuru "Beklemede" olarak listelenir | Başvuru beklemede olarak gözlemlendi | **Geçti** |

| UY-33 | FR-15 | Aynı staja tekrar başvuru | Öğrenci girişi (Kerem) | Zaten başvurduğun staja tekrar başvur | Kerem × Backend Stajyeri | Hata mesajı görünür, ikinci başvuru oluşmaz | Başvurulan staja tekrar başvurma seçeneği gözlemlenmedi (başvurma tarihi ve geri çekme seçeneği gözlemlendi) | **Geçti** |

| UY-34 | FR-15 | Kapalı staja başvuru | Öğrenci girişi | Durumu Kapalı olan staja başvurmayı dene | Web Arayüz Stajyeri | Başvuru engellenir, mesaj görünür | Durumu kapalı olan staja başvurma seçeneği gözlemlenmedi "Bu ilan şu anda başvuruya kapalı." uyarı mesajı gözlemlendi | **Geçti** |

| UY-35 | FR-15 | Firmanın karar vermesi ve kontenjan | Firma girişi | Bir başvuruyu kabul/red et; kontenjan dolduktan sonra yeni bir başvuruyu kabul etmeyi dene | Kontenjanı 1 olan staj | Karar başvuruda görünür; kontenjan dolunca kabul engellenir | Kontenjanı olan başvuru kabul edildi. kontenjan doluyken kabul etmek denendiğinde kabul edilmedi ve "Kontenjan dolu (1 kişi). Önce başka bir kabulü geri alın." hata mesajı gözlemlendi | **Geçti** |

| UY-36 | FR-15 | Başvuruyu geri çekme | Öğrenci girişi | Beklemede başvuruyu geri çek; kabul edilmiş başvuruyu geri çekmeyi dene | Kerem (Beklemede), Mert (Kabul) | Beklemede olan geri çekilir; kabul edilmiş olan çekilemez | Başvuru geri çekildi "Başvurunuz geri çekildi." mesajı gözlemlendi. kabul edilen başvuru da geri çekme seçeneği görüntülenmedi | **Geçti** |

| UY-37 | FR-14, AC-14.1 | Öğrenci başka öğrenciyi değiştiremez | Öğrenci girişi (Kerem) | Adres çubuğuna başka bir öğrencinin `/ogrenciler/<id>/duzenle` adresini yaz | Başka öğrencinin id'si | "Yetkiniz yok" mesajı görünür, veri değişmez | başka bir öğrencinin adresi girildiğinde "403 · Yetkiniz Yok Başka bir öğrencinin profilini görüntüleme yetkiniz yok." hata mesajı gözlemlendi | **Geçti** |

| UY-38 | FR-14, AC-14.2 | Firma başka firmanın stajını değiştiremez | Firma girişi (Kurgu Yazılım) | Başka bir firmanın stajının `/stajlar/<id>/duzenle` adresini aç ve kaydetmeyi dene | Başka firmanın staj id'si | Yetki hatası görünür, veri değişmez | 2. firma örneği | *Atlandı* |

| UY-39 | FR-14, AC-14.3, AC-14.4 | Rol bazlı sayfa erişimi | — | Öğrenci hesabıyla `/raporlar` ve `/sektorler`; firma hesabıyla `/ogrenciler` adreslerini aç | — | Üçü de yetki hatası verir | Danışman bir öğrencinin hesabına girebildi ancak firmanın hesabına giremedi, öğrenci firmanın hesabına girebildi ama öğretmenin hesabına giremedi. firma ne öğrenci ne de danışmanın hesabına girebildi. | *Kaldı* |

| UY-40 | FR-16, AC-16.1 | Danışman kapsamı | İki danışman hesabı | Önce `danisman@okul.example`, sonra `danisman2@okul.example` ile `/ogrenciler` sayfasını aç | — | Her danışman yalnızca kendi öğrencilerini görür (5 ve 3 öğrenci) |  | *Atlandı* |

| UY-41 | NFR-03, AC-N3.1 | Açıklayıcı hata mesajı | Danışman girişi | Zorunlu alanı boş bırakarak bir formu kaydet | Yeni yetkinlik, boş ad | Mesaj hangi alanın neden hatalı olduğunu söyler | içerikler boş bırakıldığında içeriğin dolu olmasını gerektiren mesajlar gözlemlendi | **Geçti**   |

| UY-42 | NFR-04, AC-N4.1 | SQL enjeksiyonu denemesi | Herhangi bir giriş | Arama/filtre ve giriş alanlarına `' OR 1=1 --` yaz | `' OR 1=1 --` | Beklenmedik veri sızmaz, hata ekranı çıkmaz; metin düz değer olarak işlenir |  | *Atlandı* |

| UY-43 | NFR-04, AC-N4.2 | Örnek verinin sentetikliği | — | Seed dosyasında e-posta alan adlarını ve kişi adlarını gözle tara | `db/seed.sql` | Tüm e-postalar `.example` uzantılı, adlar kurgusal |  | *Atlandı* |

| UY-44 | NFR-05 | Sayfa açılış hızı (gözle) | Herhangi bir giriş | Liste, rapor ve filtre sayfalarını aç | Seed verisi | Gözle fark edilir gecikme yok | Gözle farkedilecek kadar yavaş bir gecikme gözlemlenmedi | **Geçti** |

## 6. Mevcut otomatik testlerin eşlemesi (`src/test-crud.js`)

Çalıştırma: `npm run test:crud`. Aşağıdaki tablo, dosyadaki kontrollerin bu plandaki karşılığını gösterir. **Durum** sütununu testi çalıştırdıktan sonra doldurun.

| Dosyadaki test | Plandaki karşılığı | Durum |
|---|---|---|
| Yetkinlik CRUD | UY-13, UY-14, UY-16 | **Geçti** |
| Firmaya birden çok sektör atama | UY-19 | **Geçti** |
| Sektörsüz firma engeli | UY-19 | **Geçti** |
| Olmayan sektör engeli | DB-11 | **Geçti** |
| Staj tarih ve kontenjan | UY-21 | **Geçti** |
| Bitiş başlangıçtan önce olamaz | DB-22, UY-21 | **Geçti** |
| Kontenjan pozitif olmalı | DB-21, UY-21 | **Geçti** |
| Zorunlu/tercih karşılaştırma | UY-24 | **Geçti** |
| Aynı ilana ikinci başvuru engeli | DB-08, UY-33 | **Geçti** |
| Kontenjan aşımı engeli | UY-35 | **Geçti** |
| Başka firmanın başvuru kararı engeli | UY-38, UY-35 | **Geçti** |
| Kabul edilmiş başvuru geri çekilemez | UY-36 | **Geçti** |
| Kapalı ilana başvuru engeli | UY-34 | **Geçti** |
| Danışman kapsamı | UY-40 | **Geçti** |
| Stajı olan firma silme engeli | DB-28, UY-20 | **Geçti** |
| Firma ve Staj CRUD | UY-21, UY-22 | **Geçti** |
| Boş yetkinlik adı doğrulaması | UY-14, UY-41 | **Geçti** |
| Geçersiz staj durumu doğrulaması | DB-20 | **Geçti** |

**Planlanmış ama otomatik testi olmayanlar** _(dosyayı okuyarak doğrulayıp düzeltin)_:

| Alan | Plandaki test | Not |
|---|---|---|

| Ham veri tabanı kısıtları (UNIQUE, NOT NULL, CHECK, CASCADE, SET NULL) | DB-01 – DB-36 | _(yazılacak / elle yapıldı)_ |
**Not:** test-crud.js içinde yok; DB-01 – DB-36 psql ile elle yapıldı

| Giriş, çıkış, kayıt | UY-01 – UY-05 | _(...)_ |
**Not:** Otomatik test yok, UY-01 – UY-05 elle yapılacak

| Rol bazlı erişim | UY-37 – UY-39 | _(...)_ |
**Not:** Otomatik test yok

| Filtreleme ve raporlar | UY-28 – UY-31 | _(...)_ |
**Not:** Otomatik test yok

## 7. Gereksinim kapsama tablosu

Her gereksinimin en az bir testi olmalı.

| Gereksinim | Testler |
|---|---|
| FR-01 | UY-06, UY-07, DB-01, DB-14, DB-17, DB-32 |
| FR-02 | UY-13 – UY-16, DB-05, DB-16, DB-30, DB-31 |
| FR-03 | UY-08 – UY-11, DB-06, DB-12, DB-18 |
| FR-04 | UY-19, UY-20, DB-04, DB-09, DB-11, DB-28 |
| FR-05 | UY-17, UY-18, DB-03, DB-29 |
| FR-06 | UY-21, UY-22, DB-10, DB-15, DB-20 – DB-22, DB-33 |
| FR-07 | UY-23, DB-07, DB-19 |
| FR-08 | UY-24 – UY-27, DB-36 |
| FR-09 | UY-28 |
| FR-10 | UY-29, UY-31 |
| FR-11 | UY-30, UY-31 |
| FR-12 | UY-12 |
| FR-13 | UY-01 – UY-05, DB-02, DB-24, DB-25, DB-27 |
| FR-14 | UY-37 – UY-39 |
| FR-15 | UY-32 – UY-36, DB-08, DB-13, DB-23 |
| FR-16 | UY-07, UY-40, DB-26, DB-34 |
| NFR-01 | DB-01 – DB-27 |
| NFR-02 | DB-28 – DB-35, UY-18 |
| NFR-03 | UY-41 |
| NFR-04 | UY-42, UY-43 |
| NFR-05 | UY-44 (kapsam dışı notu bölüm 1) |
| NFR-06 | DB-37 |
| NFR-07 | DB-38 |

## 8. Hata bildirme yöntemi

Bir test **Kaldı** olursa GitHub'da `bug` etiketli bir issue açılır:

- **Başlık:** `[BUG] <kısa özet> (UY-xx)` ya da `(DB-xx)`
- **İçerik:** Test numarası, adımlar, beklenen ve gerçekleşen sonuç, ekran görüntüsü ya da hata metni, ortam bilgisi (bölüm 2)
- Düzeltme gelince ilgili test yeniden çalıştırılır ve durumu güncellenir.

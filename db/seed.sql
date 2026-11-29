-- Proje 2 - Örnek veri (Grup 6)
-- TÜM VERİ SENTETİKTİR: kişi, firma ve hesaplar kurgusaldır.
--   * E-posta ve web adresleri yalnızca ayrılmış ".example" alan adını kullanır.
--   * parola_ozeti değerleri yer tutucudur; gerçek hash değildir, bu hesaplarla giriş yapılamaz.
-- Önce db/schema.sql çalıştırılmalıdır. Boş tablolar için yazılmıştır (bir kez çalıştırılır).
--   psql -v ON_ERROR_STOP=1 -d <veritabani> -f db/seed.sql
-- Kimlikler elle verilmez; ilişkiler ad / e-posta üzerinden bulunur.
--
-- Boşluk analizi (FR-08) için beklenen örnek sonuçlar:
--   Öğrenci Alfa - "Backend Stajyeri"      : karşılıyor Python, SQL (sınır değer 3=3);
--                                            eksik Git (1 < 2), Docker (hiç yok)
--   Öğrenci Gama - "Backend Stajyeri"      : tüm yetkinlikler karşılanıyor
--   Öğrenci Delta - herhangi bir pozisyon  : tüm gerekli yetkinlikler eksik (yetkinliği yok)
--   "Genel Staj"                           : gerekli yetkinlik tanımlı değil (AC-08.3)

SET client_encoding = 'UTF8';

BEGIN;

INSERT INTO sektor (ad, aciklama) VALUES
    ('Yazılım',   'Yazılım geliştirme ve hizmetleri'),
    ('Finans',    'Finansal hizmetler'),
    ('E-ticaret', 'Çevrim içi satış');

INSERT INTO firma (ad, sektor_id, sehir, web_sitesi)
SELECT v.ad, s.sektor_id, v.sehir, v.web_sitesi
FROM (VALUES
    ('Kurgu Yazılım',  'Yazılım',   'İstanbul', 'https://kurgu-yazilim.example'),
    ('Hayali Finans',  'Finans',    'Ankara',   'https://hayali-finans.example'),
    ('Deneme Ticaret', 'E-ticaret', 'İzmir',    NULL)
) AS v (ad, sektor_ad, sehir, web_sitesi)
JOIN sektor s ON s.ad = v.sektor_ad;

INSERT INTO staj (firma_id, baslik, aciklama, durum)
SELECT f.firma_id, v.baslik, v.aciklama, v.durum
FROM (VALUES
    ('Kurgu Yazılım',  'Backend Stajyeri',      'Sunucu tarafı geliştirme',        'Açık'),
    ('Hayali Finans',  'Veri Analizi Stajyeri', 'Raporlama ve veri analizi',       'Açık'),
    ('Deneme Ticaret', 'Web Arayüz Stajyeri',   'Arayüz geliştirme',               'Kapalı'),
    ('Kurgu Yazılım',  'Genel Staj',            'Yetkinlik şartı tanımlanmamış',   'Açık')
) AS v (firma_ad, baslik, aciklama, durum)
JOIN firma f ON f.ad = v.firma_ad;

-- 'Kotlin' bilerek hiçbir yerde kullanılmaz (silinebilen yetkinlik testi).
INSERT INTO yetkinlik (ad, kategori, aciklama) VALUES
    ('Python',          'Programlama dili', NULL),
    ('JavaScript',      'Programlama dili', NULL),
    ('Kotlin',          'Programlama dili', NULL),
    ('SQL',             'Veri tabanı',      'İlişkisel sorgulama'),
    ('Git',             'Araç',             'Sürüm kontrolü'),
    ('Docker',          'Araç',             'Konteyner kullanımı'),
    ('Takım çalışması', 'Genel beceri',     NULL);

INSERT INTO ogrenci (ad, soyad, eposta, bolum, sinif) VALUES
    ('Öğrenci', 'Alfa',  'ogrenci.alfa@okul.example',  'Yazılım Geliştirme',       3),
    ('Öğrenci', 'Beta',  'ogrenci.beta@okul.example',  'Bilgisayar Programcılığı', 2),
    ('Öğrenci', 'Gama',  'ogrenci.gama@okul.example',  'Yazılım Geliştirme',       4),
    ('Öğrenci', 'Delta', 'ogrenci.delta@okul.example', 'Yazılım Geliştirme',       1);

-- Danışman hesabı (bağlantısız)
INSERT INTO kullanici (eposta, parola_ozeti, rol) VALUES
    ('danisman@okul.example', 'SENTETIK-OZET-GECERSIZ-danisman', 'danisman');

-- Öğrenci hesapları (Delta'nın hesabı bilerek yok: 1 : 0..1 ilişkisi)
INSERT INTO kullanici (eposta, parola_ozeti, rol, ogrenci_id)
SELECT eposta, 'SENTETIK-OZET-GECERSIZ-ogrenci', 'ogrenci', ogrenci_id
FROM ogrenci
WHERE eposta IN ('ogrenci.alfa@okul.example',
                 'ogrenci.beta@okul.example',
                 'ogrenci.gama@okul.example');

-- Firma temsilcisi hesapları (bir firmanın birden çok hesabı olabilir)
INSERT INTO kullanici (eposta, parola_ozeti, rol, firma_id)
SELECT v.eposta, 'SENTETIK-OZET-GECERSIZ-firma', 'firma', f.firma_id
FROM (VALUES
    ('temsilci1@kurgu-yazilim.example', 'Kurgu Yazılım'),
    ('temsilci2@kurgu-yazilim.example', 'Kurgu Yazılım'),
    ('temsilci1@hayali-finans.example', 'Hayali Finans')
) AS v (eposta, firma_ad)
JOIN firma f ON f.ad = v.firma_ad;

INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, seviye)
SELECT o.ogrenci_id, y.yetkinlik_id, v.seviye
FROM (VALUES
    ('ogrenci.alfa@okul.example', 'Python',          4),
    ('ogrenci.alfa@okul.example', 'SQL',             3),
    ('ogrenci.alfa@okul.example', 'Git',             1),
    ('ogrenci.alfa@okul.example', 'Takım çalışması', 4),
    ('ogrenci.beta@okul.example', 'Python',          2),
    ('ogrenci.beta@okul.example', 'JavaScript',      4),
    ('ogrenci.beta@okul.example', 'Git',             3),
    ('ogrenci.gama@okul.example', 'Python',          5),
    ('ogrenci.gama@okul.example', 'SQL',             5),
    ('ogrenci.gama@okul.example', 'Git',             4),
    ('ogrenci.gama@okul.example', 'Docker',          3),
    ('ogrenci.gama@okul.example', 'Takım çalışması', 4)
) AS v (eposta, yetkinlik_ad, seviye)
JOIN ogrenci   o ON o.eposta = v.eposta
JOIN yetkinlik y ON y.ad     = v.yetkinlik_ad;

INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_seviye)
SELECT s.staj_id, y.yetkinlik_id, v.min_seviye
FROM (VALUES
    ('Kurgu Yazılım',  'Backend Stajyeri',      'Python',          3),
    ('Kurgu Yazılım',  'Backend Stajyeri',      'SQL',             3),
    ('Kurgu Yazılım',  'Backend Stajyeri',      'Git',             2),
    ('Kurgu Yazılım',  'Backend Stajyeri',      'Docker',          2),
    ('Hayali Finans',  'Veri Analizi Stajyeri', 'SQL',             4),
    ('Hayali Finans',  'Veri Analizi Stajyeri', 'Python',          2),
    ('Hayali Finans',  'Veri Analizi Stajyeri', 'Takım çalışması', 3),
    ('Deneme Ticaret', 'Web Arayüz Stajyeri',   'JavaScript',      3),
    ('Deneme Ticaret', 'Web Arayüz Stajyeri',   'Git',             2)
) AS v (firma_ad, baslik, yetkinlik_ad, min_seviye)
JOIN firma     f ON f.ad = v.firma_ad
JOIN staj      s ON s.firma_id = f.firma_id AND s.baslik = v.baslik
JOIN yetkinlik y ON y.ad = v.yetkinlik_ad;

COMMIT;

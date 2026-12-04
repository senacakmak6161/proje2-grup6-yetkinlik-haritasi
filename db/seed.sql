-- Proje 2 - Örnek veri (Grup 6)
-- TÜM VERİ SENTETİKTİR: kişi, firma ve hesaplar kurgusaldır.
--   * E-posta ve web adresleri yalnızca ayrılmış ".example" alan adını kullanır.
--   * parola_ozeti değerleri yer tutucudur; gerçek hash değildir, bu hesaplarla giriş yapılamaz.
-- Önce db/schema.sql çalıştırılmalıdır. Boş tablolar için yazılmıştır (bir kez çalıştırılır).
--   psql -v ON_ERROR_STOP=1 -d <veritabani> -f db/seed.sql
-- Kimlikler elle verilmez; ilişkiler ad / e-posta üzerinden bulunur.
--
-- Boşluk analizi (FR-08) için beklenen örnek sonuçlar:
--   Kerem Aydın - "Backend Stajyeri"       : karşılıyor Python, SQL (sınır değer 3=3);
--                                            eksik Git (1 < 2), Docker (hiç yok)
--   Mert Demir - "Backend Stajyeri"        : tüm yetkinlikler karşılanıyor
--   Elif Şahin - herhangi bir pozisyon     : tüm gerekli yetkinlikler eksik (yetkinliği yok)
--   "Genel Staj"                           : gerekli yetkinlik tanımlı değil (AC-08.3)

SET client_encoding = 'UTF8';

BEGIN;

INSERT INTO sektor (ad, aciklama) VALUES
    ('Yazılım',            'Yazılım geliştirme ve kurumsal ürün hizmetleri'),
    ('Finans',             'Finansal teknolojiler ve bankacılık sistemleri'),
    ('E-ticaret',          'Çevrim içi satış ve lojistik platformları'),
    ('Siber Güvenlik',     'Ağ güvenliği, sızma testi ve güvenlik operasyonları'),
    ('Yapay Zeka ve Veri', 'Veri mühendisliği, analitik ve makine öğrenmesi');

INSERT INTO firma (ad, sehir, web_sitesi) VALUES
    ('Kurgu Yazılım',         'İstanbul', 'https://kurgu-yazilim.example'),
    ('Hayali Finans',         'Ankara',   'https://hayali-finans.example'),
    ('Deneme Ticaret',        'İzmir',    NULL),
    ('Atlas Veri Sistemleri', 'İstanbul', 'https://atlas-veri.example'),
    ('Kalkan Siber',          'Ankara',   'https://kalkan-siber.example'),
    ('Poyraz Bulut',          'Bursa',    'https://poyraz-bulut.example');

-- Firma–sektör eşleşmeleri (bazı firmalar birden çok sektörde faaliyet gösterir)
INSERT INTO firma_sektor (firma_id, sektor_id)
SELECT f.firma_id, s.sektor_id
FROM (VALUES
    ('Kurgu Yazılım',         'Yazılım'),
    ('Hayali Finans',         'Finans'),
    ('Hayali Finans',         'Yazılım'),
    ('Deneme Ticaret',        'E-ticaret'),
    ('Atlas Veri Sistemleri', 'Yapay Zeka ve Veri'),
    ('Atlas Veri Sistemleri', 'Yazılım'),
    ('Kalkan Siber',          'Siber Güvenlik'),
    ('Poyraz Bulut',          'Yazılım')
) AS v (firma_ad, sektor_ad)
JOIN firma f  ON f.ad = v.firma_ad
JOIN sektor s ON s.ad = v.sektor_ad;

INSERT INTO staj (firma_id, baslik, aciklama, durum)
SELECT f.firma_id, v.baslik, v.aciklama, v.durum
FROM (VALUES
    ('Kurgu Yazılım',         'Backend Stajyeri',          'Sunucu tarafı API ve veri tabanı geliştirme',     'Açık'),
    ('Hayali Finans',         'Veri Analizi Stajyeri',     'Raporlama, SQL sorgulama ve veri analizi',        'Açık'),
    ('Deneme Ticaret',        'Web Arayüz Stajyeri',       'Modern ön yüz bileşenleri geliştirme',            'Kapalı'),
    ('Kurgu Yazılım',         'Genel Staj',                'Yetkinlik şartı tanımlanmamış genel başvuru',     'Açık'),
    ('Poyraz Bulut',          'DevOps ve Bulut Stajyeri',  'Konteyner orkestrasyonu ve Linux sunucu yönetimi','Açık'),
    ('Atlas Veri Sistemleri', 'Veri Mühendisliği Stajyeri','ETL akışları ve PostgreSQL optimizasyonu',        'Açık'),
    ('Kalkan Siber',          'Siber Güvenlik Stajyeri',   'Linux sistem güvenliği ve zafiyet taraması',      'Açık'),
    ('Deneme Ticaret',        'Full-Stack Stajyeri',       'Node.js ve JavaScript ile e-ticaret modülleri',   'Açık')
) AS v (firma_ad, baslik, aciklama, durum)
JOIN firma f ON f.ad = v.firma_ad;

-- 'Kotlin' bilerek hiçbir yerde kullanılmaz (silinebilen yetkinlik testi).
INSERT INTO yetkinlik (ad, kategori, aciklama) VALUES
    ('Python',          'Programlama dili', 'Genel amaçlı ve veri odaklı geliştirme'),
    ('JavaScript',      'Programlama dili', 'Web ön yüz ve Node.js geliştirme'),
    ('Kotlin',          'Programlama dili', 'Android ve JVM tabanlı geliştirme'),
    ('Node.js',         'Programlama dili', 'Sunucu tarafı JavaScript geliştirme'),
    ('SQL',             'Veri tabanı',      'İlişkisel sorgulama ve şema tasarımı'),
    ('PostgreSQL',      'Veri tabanı',      'İleri düzey ilişkisel veri tabanı yönetimi'),
    ('Git',             'Araç',             'Sürüm kontrolü ve takım iş akışları'),
    ('Docker',          'Araç',             'Konteyner paketleme ve dağıtım'),
    ('Linux',           'Sistem',           'Sunucu yönetimi ve kabuk betikleri'),
    ('Takım çalışması', 'Genel beceri',     'Çevik süreçler ve ekip içi iletişim');

INSERT INTO ogrenci (ad, soyad, eposta, bolum, sinif) VALUES
    ('Kerem',  'Aydın',  'kerem.aydin@okul.example',  'Yazılım Geliştirme',       3),
    ('Zeynep', 'Kaya',   'zeynep.kaya@okul.example',  'Bilgisayar Programcılığı', 2),
    ('Mert',   'Demir',  'mert.demir@okul.example',   'Yazılım Geliştirme',       4),
    ('Elif',   'Şahin',  'elif.sahin@okul.example',   'Yazılım Geliştirme',       1),
    ('Selin',  'Arslan', 'selin.arslan@okul.example', 'Bilgisayar Mühendisliği',  3),
    ('Emre',   'Çelik',  'emre.celik@okul.example',   'Yazılım Mühendisliği',     4),
    ('Defne',  'Yıldız', 'defne.yildiz@okul.example', 'Bilgisayar Mühendisliği',  2),
    ('Burak',  'Koç',    'burak.koc@okul.example',    'Yönetim Bilişim Sistemleri', 3);

-- Danışman hesabı (bağlantısız)
INSERT INTO kullanici (eposta, parola_ozeti, rol) VALUES
    ('danisman@okul.example', 'SENTETIK-OZET-GECERSIZ-danisman', 'danisman');

-- Öğrenci hesapları (Elif'in hesabı bilerek yok: 1 : 0..1 ilişkisi)
INSERT INTO kullanici (eposta, parola_ozeti, rol, ogrenci_id)
SELECT eposta, 'SENTETIK-OZET-GECERSIZ-ogrenci', 'ogrenci', ogrenci_id
FROM ogrenci
WHERE eposta IN ('kerem.aydin@okul.example',
                 'zeynep.kaya@okul.example',
                 'mert.demir@okul.example',
                 'selin.arslan@okul.example',
                 'emre.celik@okul.example',
                 'defne.yildiz@okul.example',
                 'burak.koc@okul.example');

-- Firma temsilcisi hesapları (bir firmanın birden çok hesabı olabilir)
INSERT INTO kullanici (eposta, parola_ozeti, rol, firma_id)
SELECT v.eposta, 'SENTETIK-OZET-GECERSIZ-firma', 'firma', f.firma_id
FROM (VALUES
    ('temsilci1@kurgu-yazilim.example', 'Kurgu Yazılım'),
    ('temsilci2@kurgu-yazilim.example', 'Kurgu Yazılım'),
    ('temsilci1@hayali-finans.example', 'Hayali Finans'),
    ('temsilci1@atlas-veri.example',    'Atlas Veri Sistemleri'),
    ('temsilci1@kalkan-siber.example',  'Kalkan Siber'),
    ('temsilci1@poyraz-bulut.example',  'Poyraz Bulut')
) AS v (eposta, firma_ad)
JOIN firma f ON f.ad = v.firma_ad;

INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, seviye)
SELECT o.ogrenci_id, y.yetkinlik_id, v.seviye
FROM (VALUES
    ('kerem.aydin@okul.example',  'Python',          4),
    ('kerem.aydin@okul.example',  'SQL',             3),
    ('kerem.aydin@okul.example',  'Git',             1),
    ('kerem.aydin@okul.example',  'Takım çalışması', 4),
    ('zeynep.kaya@okul.example',  'Python',          2),
    ('zeynep.kaya@okul.example',  'JavaScript',      4),
    ('zeynep.kaya@okul.example',  'Node.js',         3),
    ('zeynep.kaya@okul.example',  'Git',             3),
    ('mert.demir@okul.example',   'Python',          5),
    ('mert.demir@okul.example',   'SQL',             5),
    ('mert.demir@okul.example',   'PostgreSQL',      4),
    ('mert.demir@okul.example',   'Git',             4),
    ('mert.demir@okul.example',   'Docker',          3),
    ('mert.demir@okul.example',   'Linux',           4),
    ('mert.demir@okul.example',   'Takım çalışması', 4),
    ('selin.arslan@okul.example', 'Python',          4),
    ('selin.arslan@okul.example', 'SQL',             4),
    ('selin.arslan@okul.example', 'PostgreSQL',      3),
    ('selin.arslan@okul.example', 'Git',             3),
    ('emre.celik@okul.example',   'Docker',          4),
    ('emre.celik@okul.example',   'Linux',           4),
    ('emre.celik@okul.example',   'Git',             4),
    ('emre.celik@okul.example',   'Python',          3),
    ('defne.yildiz@okul.example', 'JavaScript',      3),
    ('defne.yildiz@okul.example', 'Node.js',         2),
    ('defne.yildiz@okul.example', 'Takım çalışması', 5),
    ('burak.koc@okul.example',    'SQL',             4),
    ('burak.koc@okul.example',    'Python',          3),
    ('burak.koc@okul.example',    'Takım çalışması', 4)
) AS v (eposta, yetkinlik_ad, seviye)
JOIN ogrenci   o ON o.eposta = v.eposta
JOIN yetkinlik y ON y.ad     = v.yetkinlik_ad;

INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_seviye)
SELECT s.staj_id, y.yetkinlik_id, v.min_seviye
FROM (VALUES
    ('Kurgu Yazılım',         'Backend Stajyeri',           'Python',          3),
    ('Kurgu Yazılım',         'Backend Stajyeri',           'SQL',             3),
    ('Kurgu Yazılım',         'Backend Stajyeri',           'Git',             2),
    ('Kurgu Yazılım',         'Backend Stajyeri',           'Docker',          2),
    ('Hayali Finans',         'Veri Analizi Stajyeri',      'SQL',             4),
    ('Hayali Finans',         'Veri Analizi Stajyeri',      'Python',          2),
    ('Hayali Finans',         'Veri Analizi Stajyeri',      'Takım çalışması', 3),
    ('Deneme Ticaret',        'Web Arayüz Stajyeri',        'JavaScript',      3),
    ('Deneme Ticaret',        'Web Arayüz Stajyeri',        'Git',             2),
    ('Poyraz Bulut',          'DevOps ve Bulut Stajyeri',   'Docker',          3),
    ('Poyraz Bulut',          'DevOps ve Bulut Stajyeri',   'Linux',           3),
    ('Poyraz Bulut',          'DevOps ve Bulut Stajyeri',   'Git',             3),
    ('Atlas Veri Sistemleri', 'Veri Mühendisliği Stajyeri', 'Python',          3),
    ('Atlas Veri Sistemleri', 'Veri Mühendisliği Stajyeri', 'PostgreSQL',      3),
    ('Atlas Veri Sistemleri', 'Veri Mühendisliği Stajyeri', 'SQL',             4),
    ('Kalkan Siber',          'Siber Güvenlik Stajyeri',    'Linux',           4),
    ('Kalkan Siber',          'Siber Güvenlik Stajyeri',    'Python',          3),
    ('Deneme Ticaret',        'Full-Stack Stajyeri',        'JavaScript',      3),
    ('Deneme Ticaret',        'Full-Stack Stajyeri',        'Node.js',         3),
    ('Deneme Ticaret',        'Full-Stack Stajyeri',        'Git',             2)
) AS v (firma_ad, baslik, yetkinlik_ad, min_seviye)
JOIN firma     f ON f.ad = v.firma_ad
JOIN staj      s ON s.firma_id = f.firma_id AND s.baslik = v.baslik
JOIN yetkinlik y ON y.ad = v.yetkinlik_ad;

COMMIT;

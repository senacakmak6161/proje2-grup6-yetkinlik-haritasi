# 🎓 Staj ve Sektör Yetkinlik Haritası

![Ders](https://img.shields.io/badge/Ders-Yaz%C4%B1l%C4%B1m%20Geli%C5%9Ftirme-blue)
![Proje](https://img.shields.io/badge/Proje-2-informational)
![Grup](https://img.shields.io/badge/Grup-6-informational)
![Durum](https://img.shields.io/badge/Durum-Geli%C5%9Ftirme%20s%C3%BCr%C3%BCyor-yellow)

Öğrencilerin yetkinliklerini, staj pozisyonlarının ve sektörün beklediği yetkinliklerle karşılaştıran, **ilişkisel veri tabanı odaklı** bir web uygulaması.

## 📌 Proje özeti

Sistem; öğrenci, firma/sektör, staj pozisyonu ve yetkinlik bilgilerini veri tabanında modeller. Bir öğrencinin bir staj pozisyonu için **hangi yetkinliklerde yeterli, hangilerinde eksik** olduğunu gösterir ve danışmanlar için karar destekleyen raporlar üretir (en çok talep edilen yetkinlikler, öğrenci–yetkinlik boşlukları).

Projenin asıl odağı arayüzden çok **veri modelidir**: doğru varlıklar ve ilişkiler, veri bütünlüğü, çoktan çoğa ilişkiler, sorgular, filtreleme ve raporlama.

## 🎯 Hedefler

- Gerçek bir problem için kavramsal ve mantıksal veri modeli oluşturmak
- Birincil/yabancı anahtarları ve çoktan çoğa ilişkileri doğru kurmak
- CRUD işlemlerini veri tabanı üzerinde güvenilir biçimde yapmak
- Filtreleme, toplulaştırma ve raporlama sorguları geliştirmek
- Veri bütünlüğünü kısıtlarla ve testlerle korumak
- Web katmanını ve veri tabanı katmanını düzenli biçimde bütünleştirmek

## 👥 Kullanıcılar ve roller

| Rol | Ne yapar? |
|---|---|
| 🧑‍🎓 **Öğrenci** | Kendi yetkinliklerini ve seviyelerini yönetir, staj pozisyonlarıyla karşılaştırır, ilanlara başvurur ve danışmanını seçer |
| 🧑‍🏫 **Danışman** | Yetkinlik sözlüğünü ve sektörleri yönetir; **yalnızca kendi öğrencilerinin** profillerini, başvurularını ve yetkinlik boşluklarını izler |
| 🏢 **Firma temsilcisi** | Firmasını ve staj pozisyonlarını (tarih, kontenjan, zorunlu/tercih yetkinlikler) tanımlar, gelen başvuruları kabul/red eder |

Tüm roller tek bir giriş sayfasını kullanır; ekranlar ve yetkiler hesabın rolüne göre belirlenir. Yeni hesaplar **Kayıt Ol** sayfasından açılır; danışman hesabı açmak için davet kodu gerekir.

## ⚙️ İşlevler

Ayrıntılı kabul kriterleri [`docs/02-gereksinimler.md`](docs/02-gereksinimler.md) dosyasındadır.

| Kod | İşlev | Durum |
|---|---|:---:|
| FR-01 | Öğrenci profili yönetimi (kayıt, listeleme, güncelleme) | ✅ |
| FR-02 | Yetkinlik sözlüğü yönetimi (arama ve kategori filtresiyle) | ✅ |
| FR-03 | Öğrenciye seviyeli yetkinlik atama | ✅ |
| FR-04 | Firma profili yönetimi ve firma detay sayfası | ✅ |
| FR-05 | Sektör tanımları | ✅ |
| FR-06 | Staj/pozisyon yönetimi (son başvuru tarihi, staj dönemi, kontenjan) | ✅ |
| FR-07 | Pozisyon için gerekli yetkinlik, minimum seviye ve zorunlu/tercih tanımlama | ✅ |
| FR-08 | Öğrenci–pozisyon yetkinlik karşılaştırması (karşılanan / eksik) | ✅ |
| FR-09 | Teknoloji, sektör, firma, düzey ve duruma göre staj filtreleme | ✅ |
| FR-10 | Rapor: en çok talep edilen yetkinlikler | ✅ |
| FR-11 | Rapor: öğrenci–yetkinlik boşlukları (CSV olarak indirilebilir) | ✅ |
| FR-12 | Öğrenci yetkinlik profili özeti | ✅ |
| FR-13 | Giriş / çıkış / kayıt ve parola değiştirme | ✅ |
| FR-14 | Rol bazlı yetkilendirme (danışman yalnızca kendi öğrencilerini görür) | ✅ |
| FR-15 | Staj başvurusu: başvur, geri çek, kabul/red (kontenjan sınırıyla) | ✅ |
| FR-16 | Öğrenci–danışman eşleşmesi ve firma temsilcisi adı | ✅ |

Gereksinim listesinin dışında eklenen özellikler:

- **Rol bazlı ana sayfa:** öğrenciye en uygun stajlar, firma temsilcisine kendi stajlarının özeti gösterilir.
- **Aday sıralama:** staj detay sayfasında, pozisyonun yetkinliklerine en çok uyan öğrenciler listelenir (danışman ve stajın sahibi firma görür).
- **CV rehberi:** öğrencinin yetkinliklerini sektörde en çok talep edilen yetkinliklerle karşılaştırıp öneri sunar.

## 🔄 Nasıl çalışır?

Yetkinlik karşılaştırmasının (FR-08) mantığı:

```mermaid
flowchart LR
    A[Öğrenci seçilir] --> C{Her gerekli yetkinlik için<br/>öğrenci seviyesi ≥ minimum seviye?}
    B[Staj pozisyonu seçilir] --> C
    C -- Evet --> D[✅ Karşılıyor]
    C -- Hayır veya yetkinlik yok --> E[❌ Eksik<br/>hedef seviyesiyle listelenir]
    D --> F[Karşılaştırma raporu]
    E --> F
```

Her şart **zorunlu** ya da **tercih sebebi** olarak işaretlenir. Zorunlu şartlardan biri eksikse sonuçta ayrıca belirtilir; yalnızca tercih eksikleri varsa öğrenci "zorunlu şartları karşılıyor" sayılır.

Yetkinlik düzeyi **1–5** arası sayısal olarak saklanır (arayüzde 1–2 Başlangıç, 3 Orta, 4–5 İleri olarak gösterilebilir).

## 🗄️ Veri modeli

11 tablo; dört çoktan çoğa ilişki ara tablolarla kurulur (`FIRMA_SEKTOR`, `OGRENCI_YETKINLIK`, `STAJ_YETKINLIK`, `BASVURU`). Bir firma birden fazla sektörde faaliyet gösterebilir; her öğrencinin en fazla bir danışmanı vardır.

```mermaid
erDiagram
    FIRMA ||--|{ FIRMA_SEKTOR : "faaliyet gosterir"
    FIRMA_SEKTOR }o--|| SEKTOR : "sektoru"
    FIRMA |o--o{ KULLANICI : "temsilci hesabi"
    OGRENCI |o--o| KULLANICI : "hesabi"
    DANISMAN |o--o| KULLANICI : "hesabi"
    DANISMAN |o--o{ OGRENCI : "danismanlik eder"
    FIRMA ||--o{ STAJ : "acar"
    OGRENCI ||--o{ BASVURU : "basvurur"
    BASVURU }o--|| STAJ : "ilana"
    OGRENCI ||--o{ OGRENCI_YETKINLIK : "sahiptir"
    OGRENCI_YETKINLIK }o--|| YETKINLIK : "seviyesi tutulur"
    STAJ ||--o{ STAJ_YETKINLIK : "ister"
    STAJ_YETKINLIK }o--|| YETKINLIK : "min seviyesi tutulur"

    KULLANICI {
        int kullanici_id PK
        string eposta UK "NOT NULL"
        string parola_ozeti "NOT NULL"
        string rol "CHECK ogrenci/danisman/firma"
        int ogrenci_id FK, UK "rol=ogrenci ise dolu"
        int firma_id FK "rol=firma ise dolu"
        int danisman_id FK, UK "rol=danisman ise dolu"
        string ad_soyad "rol=firma ise dolu (temsilci)"
    }
    DANISMAN {
        int danisman_id PK
        string ad "NOT NULL"
        string soyad "NOT NULL"
        string eposta UK "NOT NULL"
        string unvan
        string bolum "NOT NULL"
    }
    SEKTOR {
        int sektor_id PK
        string ad UK "NOT NULL"
        string aciklama
    }
    FIRMA {
        int firma_id PK
        string ad UK "NOT NULL"
        string sehir
        string web_sitesi
    }
    FIRMA_SEKTOR {
        int firma_id PK, FK
        int sektor_id PK, FK
    }
    STAJ {
        int staj_id PK
        int firma_id FK "NOT NULL"
        string baslik "NOT NULL"
        string aciklama
        string durum "NOT NULL, CHECK Acik/Kapali"
        date son_basvuru_tarihi
        date baslangic_tarihi
        date bitis_tarihi "CHECK bitis >= baslangic"
        int kontenjan "CHECK > 0"
    }
    BASVURU {
        int ogrenci_id PK, FK
        int staj_id PK, FK
        string durum "NOT NULL, CHECK Beklemede/Kabul/Red"
        date basvuru_tarihi "NOT NULL"
    }
    YETKINLIK {
        int yetkinlik_id PK
        string ad UK "NOT NULL"
        string kategori "NOT NULL"
        string aciklama
    }
    OGRENCI {
        int ogrenci_id PK
        string ad "NOT NULL"
        string soyad "NOT NULL"
        string eposta UK "NOT NULL"
        string bolum "NOT NULL"
        int sinif "NOT NULL, CHECK 1-4"
        int danisman_id FK "NULL olabilir"
    }
    OGRENCI_YETKINLIK {
        int ogrenci_id PK, FK
        int yetkinlik_id PK, FK
        int seviye "NOT NULL, CHECK 1-5"
    }
    STAJ_YETKINLIK {
        int staj_id PK, FK
        int yetkinlik_id PK, FK
        int min_seviye "NOT NULL, CHECK 1-5"
        bool zorunlu "NOT NULL, varsayilan TRUE"
    }
```

Tam alan listesi ve kısıtlar için: [`docs/03-veri-sozlugu.md`](docs/03-veri-sozlugu.md). Diyagramın görsel sürümü: [`docs/er-diyagrami-v1.png`](docs/er-diyagrami-v1.png)

## 🔐 Yetki matrisi

| İşlem | Öğrenci | Danışman | Firma temsilcisi |
|---|:---:|:---:|:---:|
| Kendi öğrenci profilini/yetkinliklerini yönetme | ✅ | ❌ | ❌ |
| Öğrenci profillerini ve yetkinliklerini görme | Sadece kendi | Sadece kendi öğrencileri | ❌ |
| Yetkinlik sözlüğünü yönetme | ❌ (görür) | ✅ | ❌ (görür) |
| Sektör tanımlarını yönetme | ❌ | ✅ | ❌ |
| Firma listesini ve firma detaylarını görme | ✅ (salt okunur) | ✅ | ✅ |
| Kendi firma profilini ve stajlarını yönetme | ❌ | ❌ | ✅ Sadece kendi firması |
| Stajları listeleme ve filtreleme | ✅ | ✅ | ✅ |
| Staja uygun adayları görme | ❌ | Kendi öğrencileri arasından | ✅ Sadece kendi stajları |
| Staj ilanına başvurma / geri çekme (FR-15) | ✅ Kendi | ❌ | ❌ |
| Başvuruları görme (FR-15) | Sadece kendi | Kendi öğrencilerinin | Kendi ilanlarına gelenler |
| Başvuruyu kabul/red etme (FR-15) | ❌ | ❌ | ✅ Kontenjan sınırıyla |
| Yetkinlik karşılaştırması (FR-08) | ✅ Kendi | ✅ Kendi öğrencilerinden biri | ❌ |
| CV rehberi | ✅ | ❌ | ❌ |
| Raporlar ve CSV indirme (FR-10, FR-11) | ❌ | ✅ (boşluk raporu kendi öğrencileriyle) | ❌ |
| Kendi parolasını değiştirme | ✅ | ✅ | ✅ |

Yetkiler sunucu tarafında her istek için hesabın rolüne göre denetlenir.

## 🛠️ Teknoloji

- **Veri tabanı:** PostgreSQL 16 veya üzeri (ilişkisel; 16 ve 19 ile test edildi)
- **Uygulama / Web katmanı:** Node.js (ESM), Express, `pg`
- **Güvenlik:** parolalar `scrypt` ile tuzlu özet olarak saklanır; oturum HMAC ile imzalı çerezde tutulur; tüm sorgular parametrelidir.

## 📁 Klasör yapısı

```
.
├── README.md
├── package.json
├── docs/                      Analiz ve tasarım belgeleri, ER diyagramı, ekran görüntüleri (docs/ekranlar/)
├── db/
│   ├── schema.sql             Tablolar, kısıtlar ve indeksler
│   └── seed.sql               Sentetik örnek veri
└── src/
    ├── server.js              Uygulamayı başlatır
    ├── app.js                 Express rotaları ve rol denetimleri
    ├── auth.js                Giriş, kayıt, oturum ve parola işlemleri
    ├── db.js                  PostgreSQL bağlantı havuzu
    ├── repositories.js        Firma, staj ve yetkinlik veri erişim katmanı (CRUD)
    ├── extra-repositories.js  Öğrenci, sektör, karşılaştırma, filtreleme ve rapor sorguları
    ├── validate.js            Girdi doğrulama
    ├── views.js, charts.js    HTML ekranları ve grafikler
    ├── test-crud.js           Veri erişim katmanı testleri
    └── public/                CSS ve görseller
```

## 📚 Belgeler

| Belge | İçerik |
|---|---|
| [`01-paydaslar-ve-senaryolar.md`](docs/01-paydaslar-ve-senaryolar.md) | Personalar ve kullanıcı hikâyeleri |
| [`02-gereksinimler.md`](docs/02-gereksinimler.md) | FR/NFR listesi, kabul kriterleri, yetki matrisi |
| [`03-veri-sozlugu.md`](docs/03-veri-sozlugu.md) | Varlıklar, alanlar, ilişkiler, seviye ölçeği |
| [`sema-v1.md`](docs/sema-v1.md) | İlişkisel şema tasarımı (tablolar, anahtarlar, kısıtlar, indeksler) |
| [`normalizasyon.md`](docs/normalizasyon.md) | Normalizasyon analizi |
| [`er-diyagrami-v1.png`](docs/er-diyagrami-v1.png) | ER diyagramı (kaynak: [`.mmd`](docs/er-diyagrami-v1.mmd)) |
| [`kullanim-akisi.md`](docs/kullanim-akisi.md) | Temel web ekranları, doğrulama akışı ve ekran görüntüleri |
| [`demo-senaryosu.md`](docs/demo-senaryosu.md) | Sunum akışı, bölüm paylaşımı ve canlı demo adımları |
| [`sunum-soru-cevap.md`](docs/sunum-soru-cevap.md) | Sunumda sorulabilecek sorular ve kısa cevaplar |

## 🖼️ Ekran görüntüleri

Temel CRUD ekranları, hata mesajları ve öğrenci / firma / danışman rollerinin güncel ekran görüntüleri [`docs/ekranlar/`](docs/ekranlar/) klasöründe ve [`docs/kullanim-akisi.md`](docs/kullanim-akisi.md) belgesinde yer almaktadır.

## 🚀 Kurulum ve çalıştırma

### Veri tabanı kurulumu

Gereksinim: PostgreSQL 16 veya üzeri (16 ve 19 ile test edildi) ve `psql` komutu. Postgres şifresini her seferinde yazmamak için `PGPASSWORD` ortam değişkenine kaydedebilirsiniz.

Türkçe karakterlerin bozulmaması için veri tabanı **UTF8** olarak oluşturulmalı ve istemci kodlaması UTF8 olmalıdır.

**Windows (PowerShell):**

```powershell
$env:PGCLIENTENCODING = 'UTF8'
dropdb -U postgres --if-exists proje2
createdb -U postgres -E UTF8 proje2
psql -U postgres -d proje2 -v ON_ERROR_STOP=1 -f db/schema.sql
psql -U postgres -d proje2 -v ON_ERROR_STOP=1 -f db/seed.sql
```

**macOS / Linux:**

```bash
export PGCLIENTENCODING=UTF8
dropdb -U postgres --if-exists proje2
createdb -U postgres -E UTF8 proje2
psql -U postgres -d proje2 -v ON_ERROR_STOP=1 -f db/schema.sql
psql -U postgres -d proje2 -v ON_ERROR_STOP=1 -f db/seed.sql
```

`seed.sql` boş tablolar için yazılmıştır. Yukarıdaki komutlar veri tabanını önce silip baştan kurar; `git pull` sonrası `schema.sql` veya `seed.sql` değiştiyse aynı adımları tekrarlayın.

Kurulumdan sonra beklenen kayıt sayıları: 5 sektör, 6 firma, 8 firma–sektör eşleşmesi, 8 staj, 2 danışman, 8 öğrenci, 10 yetkinlik, 7 başvuru, 15 kullanıcı hesabı.

### Web uygulamasını çalıştırma

Gereksinim: Node.js (v18+).

```bash
npm install
npm start
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışır. Durdurmak için terminalde `Ctrl+C`.

### Test hesapları

Örnek verideki tüm hesapların parolası `Demo1234!` şeklindedir. Giriş sayfasındaki **Doldur** düğmeleri bu bilgileri otomatik yazar.

| Rol | E-posta |
|---|---|
| Öğrenci | `kerem.aydin@okul.example` (diğer öğrenciler: `ad.soyad@okul.example`) |
| Danışman | `danisman@okul.example` (Kerem, Zeynep, Mert, Elif, Burak) · `danisman2@okul.example` (Selin, Emre, Defne) |
| Firma temsilcisi | `temsilci1@kurgu-yazilim.example` |

Kayıt sayfasından danışman hesabı açmak için doğrulama kodu gerekir; yerel testler için varsayılan kod `DANISMAN-2026` şeklindedir (kayıt sayfasında gösterilmez).

### Ortam değişkenleri

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` | `localhost`, `5432`, `proje2`, `postgres`, boş | Veri tabanı bağlantısı (alternatif: `DATABASE_URL`) |
| `PORT` | `3000` | Web sunucusu portu |
| `SESSION_SECRET` | her açılışta rastgele | Oturum çerezini imzalayan anahtar; tanımlanmazsa sunucu yeniden başlayınca açık oturumlar düşer |
| `DEMO_PASSWORD` | `Demo1234!` | Örnek hesaplara atanan parola |
| `ADVISOR_INVITE_CODE` | `DANISMAN-2026` | Danışman kaydı için davet kodu |

### Testler

```bash
npm run test:crud
```

Veri erişim katmanının CRUD işlemlerini ve kısıt hatalarını kurulu `proje2` veri tabanı üzerinde dener.

## 🤝 Çalışma düzeni

- Görevler GitHub **Issues** üzerinden takip edilir; her görev bir `P2-xx` koduyla başlar.
- Commit mesajlarına ilgili issue numarası yazılır, örn. `P2-03 varlıklar ve veri sözlüğü (#3)`.
- Test ve örnek verilerde gerçek kişilere ait bilgi kullanılmaz; tüm veriler sentetiktir.
- Veritabanı sorguları parametreli yazılır; kullanıcı girdisi SQL metnine doğrudan eklenmez.

## 📈 İlerleme durumu

| Hafta | Konu | Durum |
|---|---|---|
| 1 | Gereksinim analizi ve kavramsal veri modeli | ✅ Belgeler ve ER diyagramı hazır |
| 2 | Mantıksal tasarım ve veri tabanı gerçekleştirme | ✅ İlişkisel şema, normalizasyon, `schema.sql` ve `seed.sql` hazır |
| 3 | Sorgulama, bütünlük ve bütünleştirme | ✅ Veri erişim katmanı, rol bazlı web ekranları, karşılaştırma, filtreleme ve raporlar hazır |
| 4 | Doğrulama, dokümantasyon ve nihai teslim | ⬜ |

## 👤 Ekip

**Grup 6**

| Üye | Proje 2 rolü |
|---|---|
| Ayşe Yurtseven | Lider |
| Sena Çakmak | Analist |
| Yusuf Veisoğlu | Test/Kalite (veri tabanı şeması, anahtar/kısıt ve referans bütünlüğü testleri) |
| Rasih Talha Sarıca | Test/Kalite (uygulama CRUD, filtreleme, hata durumları ve entegrasyon testleri) |
| İsmail Korkmaz | Dokümantasyon/Sunum |

Tüm üyeler esas rollerinin yanında geliştiricidir.

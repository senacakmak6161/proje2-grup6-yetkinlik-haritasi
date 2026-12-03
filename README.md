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
| 🧑‍🎓 **Öğrenci** | Kendi yetkinliklerini ve seviyelerini yönetir, staj pozisyonlarıyla karşılaştırır |
| 🧑‍🏫 **Danışman** | Yetkinlik sözlüğünü ve sektörleri yönetir, öğrenci–yetkinlik boşluklarını ve talep raporlarını inceler |
| 🏢 **Firma temsilcisi** | Firmasını ve staj pozisyonlarını, gereken yetkinlik ve minimum seviyeleriyle birlikte tanımlar |

Tüm roller tek bir giriş sayfasını kullanır; ekranlar ve yetkiler hesabın rolüne göre belirlenir.

## ⚙️ İşlevler

> Aşağıdakiler planlanan işlevlerdir; ayrıntılı kabul kriterleri [`docs/02-gereksinimler.md`](docs/02-gereksinimler.md) dosyasındadır.

| Kod | İşlev |
|---|---|
| FR-01 | Öğrenci profili yönetimi (ekle, listele, güncelle, sil) |
| FR-02 | Yetkinlik sözlüğü yönetimi |
| FR-03 | Öğrenciye seviyeli yetkinlik atama |
| FR-04 | Firma profili yönetimi |
| FR-05 | Sektör tanımları |
| FR-06 | Staj/pozisyon yönetimi |
| FR-07 | Pozisyon için gerekli yetkinlik ve minimum seviye tanımlama |
| FR-08 | Öğrenci–pozisyon yetkinlik karşılaştırması (karşılanan / eksik) |
| FR-09 | Teknoloji, sektör, firma ve düzeye göre filtreleme |
| FR-10 | Rapor: en çok talep edilen yetkinlikler |
| FR-11 | Rapor: öğrenci–yetkinlik boşlukları |
| FR-12 | Öğrenci yetkinlik profili özeti |
| FR-13 | Giriş / çıkış |
| FR-14 | Rol bazlı yetkilendirme |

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

Yetkinlik düzeyi **1–5** arası sayısal olarak saklanır (arayüzde 1–2 Başlangıç, 3 Orta, 4–5 İleri olarak gösterilebilir).

## 🗄️ Veri modeli

8 tablo; iki çoktan çoğa ilişki ara tablolarla kurulur (`OGRENCI_YETKINLIK`, `STAJ_YETKINLIK`).

```mermaid
erDiagram
    SEKTOR ||--o{ FIRMA : "icerir"
    FIRMA |o--o{ KULLANICI : "temsilci hesabi"
    OGRENCI |o--o| KULLANICI : "hesabi"
    FIRMA ||--o{ STAJ : "acar"
    OGRENCI ||--o{ OGRENCI_YETKINLIK : "sahiptir"
    OGRENCI_YETKINLIK }o--|| YETKINLIK : "seviyesi tutulur"
    STAJ ||--o{ STAJ_YETKINLIK : "ister"
    STAJ_YETKINLIK }o--|| YETKINLIK : "min seviyesi tutulur"

    KULLANICI {
        int kullanici_id PK
        string eposta UK
        string parola_ozeti
        string rol
        int ogrenci_id FK
        int firma_id FK
    }
    SEKTOR {
        int sektor_id PK
        string ad UK
    }
    FIRMA {
        int firma_id PK
        string ad UK
        int sektor_id FK
    }
    STAJ {
        int staj_id PK
        int firma_id FK
        string baslik
        string durum
    }
    YETKINLIK {
        int yetkinlik_id PK
        string ad UK
        string kategori
    }
    OGRENCI {
        int ogrenci_id PK
        string ad
        string soyad
        string eposta UK
    }
    OGRENCI_YETKINLIK {
        int ogrenci_id PK, FK
        int yetkinlik_id PK, FK
        int seviye
    }
    STAJ_YETKINLIK {
        int staj_id PK, FK
        int yetkinlik_id PK, FK
        int min_seviye
    }
```

Tam alan listesi ve kısıtlar için: [`docs/03-veri-sozlugu.md`](docs/03-veri-sozlugu.md). Diyagramın görsel sürümü: [`docs/er-diyagrami-v1.png`](docs/er-diyagrami-v1.png)

## 🔐 Yetki matrisi

| İşlem | Öğrenci | Danışman | Firma temsilcisi |
|---|:---:|:---:|:---:|
| Kendi öğrenci profilini/yetkinliklerini yönetme | ✅ | ❌ | ❌ |
| Öğrenci profillerini ve yetkinliklerini görme | Sadece kendi | ✅ Tümü | ❌ |
| Yetkinlik sözlüğünü yönetme | ❌ (görür) | ✅ | ❌ (görür) |
| Sektör tanımlarını yönetme | ❌ | ✅ | ❌ |
| Kendi firma profilini ve stajlarını yönetme | ❌ | ❌ | ✅ Sadece kendi firması |
| Stajları listeleme ve filtreleme | ✅ | ✅ | ✅ |
| Yetkinlik karşılaştırması (FR-08) | ✅ Kendi | ✅ Seçilen öğrenci | ❌ |
| Raporlar (FR-10, FR-11) | ❌ | ✅ | ❌ |

*İlk öneridir; ekip toplantısında güncellenebilir.*

## 🛠️ Teknoloji

- **Veri tabanı:** PostgreSQL 16 (ilişkisel)
- **Uygulama / Web katmanı:** Node.js (ESM), Express, `pg`

## 📁 Klasör yapısı

```
.
├── README.md
├── package.json
├── docs/            Analiz, tasarım belgeleri, kullanım akışı ve ekran görüntüleri (`docs/ekranlar/`)
├── db/              SQL şema ve örnek veri betikleri (schema.sql, seed.sql)
├── src/             Veri erişim katmanı (CRUD) ve temel web uygulaması (Express)
└── tests/           Test belgeleri ve testler – eklenecek
```

## 📚 Belgeler

| Belge | İçerik |
|---|---|
| [`01-paydaslar-ve-senaryolar.md`](docs/01-paydaslar-ve-senaryolar.md) | Personalar ve kullanıcı hikâyeleri |
| [`02-gereksinimler.md`](docs/02-gereksinimler.md) | FR/NFR listesi, kabul kriterleri, yetki matrisi |
| [`03-veri-sozlugu.md`](docs/03-veri-sozlugu.md) | Varlıklar, alanlar, ilişkiler, seviye ölçeği |
| [`er-diyagrami-v1.png`](docs/er-diyagrami-v1.png) | ER diyagramı (kaynak: [`.mmd`](docs/er-diyagrami-v1.mmd)) |
| [`kullanim-akisi.md`](docs/kullanim-akisi.md) | Temel web ekranları, doğrulama akışı ve ekran görüntüleri |

## 🖼️ Ekran görüntüleri

Temel CRUD ekranları ve hata mesajlarına ait ekran görüntüleri [`docs/ekranlar/`](docs/ekranlar/) klasöründe ve [`docs/kullanim-akisi.md`](docs/kullanim-akisi.md) belgesinde yer almaktadır.

## 🚀 Kurulum ve çalıştırma

### Veri tabanı kurulumu

Gereksinim: PostgreSQL 16 ve `psql` komutu.

```bash
createdb proje2
psql -v ON_ERROR_STOP=1 -d proje2 -f db/schema.sql
psql -v ON_ERROR_STOP=1 -d proje2 -f db/seed.sql
```

`seed.sql` boş tablolar için yazılmıştır ve bir kez çalıştırılır. Baştan başlamak için `dropdb proje2` ile veri tabanını silip yukarıdaki adımları tekrarlayın.

### Web uygulamasını çalıştırma

Gereksinim: Node.js (v18+).

```bash
npm install
npm start
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışır. Gerekirse `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` ve `PORT` ortam değişkenleri ile bağlantı ayarları özelleştirilebilir. Veri erişim katmanı testleri için `npm run test:crud` komutu kullanılır.

Oturum imzası için `SESSION_SECRET` ortam değişkeni verilebilir; tanımlı değilse sunucu her açılışta rastgele bir gizli anahtar üretir. Danışman kaydında istenen doğrulama kodu `ADVISOR_INVITE_CODE` ortam değişkeniyle ayarlanır (yerel testler için varsayılan değer: `DANISMAN-2026`).

## 🤝 Çalışma düzeni

- Görevler GitHub **Issues** üzerinden takip edilir; her görev bir `P2-xx` koduyla başlar.
- Commit mesajlarına ilgili issue numarası yazılır, örn. `P2-03 varlıklar ve veri sözlüğü (#3)`.
- Test ve örnek verilerde gerçek kişilere ait bilgi kullanılmaz; tüm veriler sentetiktir.
- Veritabanı sorguları parametreli yazılır; kullanıcı girdisi SQL metnine doğrudan eklenmez.

## 📈 İlerleme durumu

| Hafta | Konu | Durum |
|---|---|---|
| 1 | Gereksinim analizi ve kavramsal veri modeli | ✅ Belgeler ve ER diyagramı hazır |
| 2 | Mantıksal tasarım ve veri tabanı gerçekleştirme | ⏳ Devam ediyor (ilişkisel şema, `schema.sql` ve `seed.sql` hazır) |
| 3 | Sorgulama, bütünlük ve bütünleştirme | ⬜ |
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

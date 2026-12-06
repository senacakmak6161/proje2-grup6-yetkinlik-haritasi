# Temel Web Ekranları ve Kullanım Akışı (P2-10)

Proje 2 – Staj ve Sektör Yetkinlik Haritası · Grup 6  
Hazırlayan: İsmail Korkmaz · Kapsam: Yetkinlik, Firma ve Staj temel ekranları, doğrulama ve hata mesajları

Bu belge, kullanıcı kılavuzuna temel oluşturacak şekilde uygulamanın çalıştırılmasını, temel web ekranlarını ve uçtan uca doğrulanan kullanım akışını özetler.

---

## 1. Uygulamayı Çalıştırma

### Ön Koşullar
- PostgreSQL 16 veya üzeri (ve `db/schema.sql`, `db/seed.sql` yüklenmiş `proje2` veri tabanı)
- Node.js (v18+ veya v22 LTS)

### Adımlar

```bash
# 1) Veri tabanını oluşturun ve şema + örnek verileri yükleyin
createdb proje2
psql -v ON_ERROR_STOP=1 -d proje2 -f db/schema.sql
psql -v ON_ERROR_STOP=1 -d proje2 -f db/seed.sql

# 2) Bağımlılıkları kurun
npm install

# 3) Web sunucusunu başlatın (gerekirse PGUSER / PGPASSWORD / PGPORT ortam değişkenleriyle)
npm start
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde açılır.

---

## 2. Temel Ekranlar

- **Ana Sayfa (`/`):** Veri tabanındaki güncel yetkinlik, firma ve staj kayıt sayılarını özetler ve her modülün liste/ekleme ekranlarına hızlı erişim sağlar.
- **Yetkinlikler (`/yetkinlikler`):** Yetkinlik sözlüğünü listeler; yeni yetkinlik ekleme, düzenleme ve silme işlemlerini sunar.
- **Firmalar (`/firmalar`):** Firmaları bağlı oldukları sektör, şehir ve web sitesiyle listeler; sektör seçimli ekleme/düzenleme ve silme işlemlerini sunar.
- **Stajlar (`/stajlar`):** Firmalara bağlı staj pozisyonlarını `Açık` / `Kapalı` durum rozetleriyle listeler; firma seçimli ekleme/düzenleme ve silme işlemlerini sunar.

---

## 3. Uçtan Uca Kullanım Akışı (Yetkinlik Yönetimi Senaryosu)

Aşağıdaki akış, canlı PostgreSQL veri tabanı üzerinde uçtan uca çalıştırılarak doğrulanmıştır:

### Adım 1 – Ana Sayfa ve Yetkinlik Listesi
Kullanıcı ana sayfadan **Yetkinlikler** ekranına geçer ve örnek verideki (`seed.sql`) mevcut yetkinlikleri görüntüler.

![Ana Sayfa](ekranlar/01-ana-sayfa.png)

![Yetkinlik Listesi](ekranlar/02-yetkinlik-listesi.png)

### Adım 2 – Eksik / Hatalı Girişte Açıklayıcı Hata Mesajı
**+ Yeni Yetkinlik** ekranında zorunlu alanlar (`Yetkinlik Adı`, `Kategori`) boş bırakılarak form gönderildiğinde kayıt oluşturulmaz; üst bölümde özet hata kutusu ve her hatalı alanın altında ilgili alanın neden geçersiz olduğunu açıklayan uyarı gösterilir. Aynı isimle mükerrer kayıt girildiğinde de benzersizlik hatası (`409`) kullanıcıya açıkça bildirilir.

![Yetkinlik Hata Mesajı](ekranlar/03-yetkinlik-hata-mesaji.png)

### Adım 3 – Yeni Yetkinlik Ekleme ve Listede Görüntüleme
Geçerli değerlerle (`Yetkinlik Adı: TypeScript`, `Kategori: Programlama dili`, `Açıklama: Tip güvenli JavaScript geliştirme`) form gönderildiğinde kayıt veri tabanına eklenir, kullanıcı listeye yönlendirilir ve başarı mesajıyla birlikte yeni kayıt tabloda görünür.

![Yetkinlik Eklendi](ekranlar/04-yetkinlik-eklendi.png)

### Adım 4 – Yetkinlik Düzenleme
Listedeki **Düzenle** bağlantısıyla `TypeScript` kaydı açılır, açıklaması güncellenir ve kaydedilir. Liste ekranında güncel değer ve başarı bildirimi görüntülenir.

![Yetkinlik Düzenlendi](ekranlar/05-yetkinlik-duzenlendi.png)

### Adım 5 – İlişkisel Bütünlük (Kısıtlı Silme) ve Temiz Silme
- Öğrenci veya staj pozisyonu tarafından kullanılan bir yetkinlik (ör. `Python`) silinmek istendiğinde veri tabanı `ON DELETE RESTRICT` kuralı devreye girer; kayıt silinmez ve kullanıcıya açıklayıcı hata mesajı gösterilir.
- Hiçbir kayıtla ilişkisi olmayan yeni eklenmiş `TypeScript` yetkinliği ise **Sil** butonuyla sorunsuz biçimde kaldırılır.

![İlişkisel Silme Uyarısı](ekranlar/06-iliskisel-silme-uyarisi.png)

---

## 4. Diğer Temel Ekranlar (Firma ve Staj)

Firma ve staj ekranları da aynı doğrulama, hata mesajı ve CRUD mantığıyla çalışır:

![Firma Listesi](ekranlar/07-firma-listesi.png)

![Staj Listesi](ekranlar/08-staj-listesi.png)

---

## 5. Rol Bazlı Ekranlar (Güncel Sürüm)

Aşağıdaki ekran görüntüleri, boş bir veri tabanına `schema.sql` + `seed.sql` yüklenerek yapılan temiz kurulum provasında (6 Aralık 2026) alınmıştır. Yukarıdaki 01–08 numaralı görüntüler de aynı provada güncel arayüzle yeniden çekilmiştir.

### Giriş
Tüm roller tek giriş sayfasını kullanır; test hesapları sekmelerden doldurulabilir.

![Giriş](ekranlar/00-giris.png)

### Danışman
Danışman yalnızca kendi öğrencilerini, onların başvurularını ve raporlarını görür.

![Öğrencilerim](ekranlar/09-danisman-ogrencilerim.png)

![Raporlar](ekranlar/10-danisman-raporlar.png)

![Öğrencilerimin Başvuruları](ekranlar/11-danisman-basvurular.png)

### Öğrenci
Öğrenci uygun ilanları görür, zorunlu/tercih şartlarıyla kendini karşılaştırır ve başvurur.

![Öğrenci Ana Sayfa](ekranlar/12-ogrenci-ana-sayfa.png)

![Staj Detayı ve Başvuru](ekranlar/13-staj-detay-basvuru.png)

![Başvurularım](ekranlar/14-ogrenci-basvurularim.png)

![Yetkinlik Karşılaştırma](ekranlar/15-karsilastirma.png)

![Yetkinlik Radarı](ekranlar/16-yetkinlik-radari.png)

![Öğrenme Planı](ekranlar/17-ogrenme-plani.png)

![Staj Takvimi](ekranlar/18-staj-takvimi.png)

### Firma Temsilcisi
Firma temsilcisi kendi ilanlarını yönetir ve gelen başvuruları kontenjan sınırı içinde kabul/red eder.

![Firma Ana Sayfa](ekranlar/19-firma-ana-sayfa.png)

![Gelen Başvurular](ekranlar/20-firma-gelen-basvurular.png)

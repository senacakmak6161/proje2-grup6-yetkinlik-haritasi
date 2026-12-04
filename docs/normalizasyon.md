# Normalizasyon Analizi (1NF – 3NF)

Proje 2 – Staj ve Sektör Yetkinlik Haritası · Grup 6
Durum: **Taslak** (ekip incelemesi bekliyor) · Hazırlayan: Sena (Analist)

Bu belge `sema-v1.md` içindeki şemanın 1NF, 2NF ve 3NF'e uygunluğunu gösterir. Her tablo için işlevsel bağımlılıklar (FD) yazılmış, olası sorunlar ve bilerek verilen kararlar gerekçelendirilmiştir. Gösterim: `A → B` "A, B'yi belirler" demektir.

## 1. İşlevsel bağımlılıklar

| Tablo | Anahtar(lar) | İşlevsel bağımlılıklar |
|---|---|---|
| SEKTOR | PK: sektor_id · aday: ad | sektor_id → ad, aciklama · ad → sektor_id |
| FIRMA | PK: firma_id · aday: ad | firma_id → ad, sehir, web_sitesi · ad → firma_id |
| FIRMA_SEKTOR | PK: (firma_id, sektor_id) | Anahtar dışı sütun yok (tüm sütunlar anahtarın parçası) |
| STAJ | PK: staj_id | staj_id → firma_id, baslik, aciklama, durum |
| YETKINLIK | PK: yetkinlik_id · aday: ad | yetkinlik_id → ad, kategori, aciklama · ad → yetkinlik_id |
| OGRENCI | PK: ogrenci_id · aday: eposta | ogrenci_id → ad, soyad, eposta, bolum, sinif · eposta → ogrenci_id |
| KULLANICI | PK: kullanici_id · aday: eposta, ogrenci_id, danisman_id | kullanici_id → eposta, parola_ozeti, rol, ogrenci_id, firma_id, danisman_id, ad_soyad · eposta → kullanici_id |
| DANISMAN | PK: danisman_id · aday: eposta | danisman_id → ad, soyad, eposta, unvan, bolum · eposta → danisman_id |
| BASVURU | PK: (ogrenci_id, staj_id) | (ogrenci_id, staj_id) → durum, basvuru_tarihi |
| OGRENCI_YETKINLIK | PK: (ogrenci_id, yetkinlik_id) | (ogrenci_id, yetkinlik_id) → seviye |
| STAJ_YETKINLIK | PK: (staj_id, yetkinlik_id) | (staj_id, yetkinlik_id) → min_seviye, zorunlu |

Her tabloda belirleyici (determinant) olan sütunların hepsi aday anahtardır (PK ya da UNIQUE). Bu yüzden şema aynı zamanda **BCNF**'ye de uygundur.

## 2. 1NF – Atomik değerler, tekrarlayan grup yok

**Kural:** Her hücre tek (atomik) değer tutar; tekrarlayan sütun grupları ve çok değerli alanlar yoktur.

**Olası sorun (normalize edilmemiş başlangıç):** Yetkinlikleri öğrenci tablosunda tutmak.

| ogrenci_id | ad | yetkinlikler |
|---|---|---|
| 1 | Elif | Python:3, SQL:4, Git:2 |

Bu hücre üç değer ve üç seviye birden taşır (çok değerli alan). `yetkinlik1`, `yetkinlik2`, `yetkinlik3` diye sütun açmak da tekrarlayan grup olurdu.

**Çözüm:** Öğrenci–yetkinlik ilişkisi ayrı tabloya alındı:

| ogrenci_id | yetkinlik_id | seviye |
|---|---|---|
| 1 | Python | 3 |
| 1 | SQL | 4 |
| 1 | Git | 2 |

Aynı çözüm pozisyonun gerekli yetkinlikleri (`STAJ_YETKINLIK`) ve firmanın sektörleri (`FIRMA_SEKTOR`) için de uygulandı. Bir firmanın sektörlerini `FIRMA` tablosunda "Finans, Yazılım" gibi tek hücrede ya da `sektor1`, `sektor2` sütunlarıyla tutmak 1NF'i bozardı. Ad ve soyad da tek sütunda birleştirilmeyip `ad` ve `soyad` olarak ayrıldı.

**Sonuç:** Tüm tablolar 1NF'e uygundur.

## 3. 2NF – Kısmi bağımlılık yok

**Kural:** 1NF'e uygun olmalı ve anahtar olmayan her sütun, **bileşik anahtarın tamamına** bağlı olmalıdır (anahtarın yalnızca bir parçasına değil).

Bileşik anahtarlı dört tablo vardır:

| Tablo | Anahtar dışı sütun | Bağımlılık | Kısmi bağımlılık var mı? |
|---|---|---|---|
| OGRENCI_YETKINLIK | seviye | (ogrenci_id, yetkinlik_id) → seviye. Seviye hem öğrenciye hem yetkinliğe bağlı. | Hayır |
| STAJ_YETKINLIK | min_seviye, zorunlu | (staj_id, yetkinlik_id) → min_seviye, zorunlu. Seviye ve şartın zorunlu olup olmadığı hem staja hem yetkinliğe bağlı (aynı yetkinlik bir ilanda zorunlu, diğerinde tercih olabilir). | Hayır |
| BASVURU | durum, basvuru_tarihi | (ogrenci_id, staj_id) → durum. Sonuç belirli bir öğrencinin belirli bir ilana başvurusuna aittir. | Hayır |
| FIRMA_SEKTOR | — | Anahtar dışı sütun yok. | Hayır (olamaz) |

**Olası sorun:** Bu tablolara yetkinliğin adını (`yetkinlik_adi`) eklemek. Ad yalnızca `yetkinlik_id`'ye bağlı olurdu, yani anahtarın bir parçasına, bu da 2NF ihlali ve her satırda tekrar yaratırdı. Ad yalnızca `YETKINLIK` tablosunda tutuluyor.

Diğer tüm tabloların anahtarı tek sütundur, kısmi bağımlılık olamaz.

**Sonuç:** Tüm tablolar 2NF'e uygundur.

## 4. 3NF – Geçişli bağımlılık yok

**Kural:** 2NF'e uygun olmalı ve anahtar olmayan bir sütun, başka bir anahtar olmayan sütuna bağlı olmamalıdır (A → B → C zinciri olmamalı).

| Olası sorun | Zincir | Çözüm |
|---|---|---|
| `FIRMA_SEKTOR` içinde `sektor_adi` tutmak | (firma_id, sektor_id) → sektor_id → sektor_adi | Sektör adı yalnızca `SEKTOR` tablosunda; ara tablo sadece `sektor_id` (FK) tutar |
| `STAJ` içinde `firma_adi` tutmak | staj_id → firma_id → firma_adi | Firma adı yalnızca `FIRMA` tablosunda; `STAJ` sadece `firma_id` (FK) tutar |
| `OGRENCI` içinde `danisman_adi` tutmak | ogrenci_id → danisman_id → danisman_adi | Danışman bilgisi yalnızca `DANISMAN` tablosunda; öğrenci sadece `danisman_id` (FK) tutar |
| `STAJ` içinde `kabul_sayisi` tutmak | Türetilmiş değer; `BASVURU` tablosundan sayılabilir | Saklanmaz, sorguda `COUNT` ile hesaplanır (iki yerde tutulursa tutarsızlaşabilir) |
| `OGRENCI_YETKINLIK` içinde `yetkinlik_kategori` tutmak | (ogrenci_id, yetkinlik_id) → yetkinlik_id → kategori | Kategori yalnızca `YETKINLIK` tablosunda |

Bu tasarımda sektör adı değişirse tek satır güncellenir; tüm firmalarda toplu düzeltme gerekmez.

**Sonuç:** Tüm tablolar 3NF'e uygundur.

## 5. Bilerek verilen kararlar

### 5.1 `OGRENCI.eposta` ve `KULLANICI.eposta`
E-posta iki tabloda bulunur. Bu bir 3NF ihlali **değildir**, çünkü hiçbir tablonun içinde anahtar olmayan bir sütun başka bir anahtar olmayan sütunu belirlemez. Yine de iki yerde saklanan bir bilgi olduğu için bilerek verilmiş bir karardır:

- `KULLANICI.eposta` **giriş adıdır** (danışman ve firma temsilcisinin de hesabı vardır, bu yüzden bu sütun tüm roller için gerekli).
- `OGRENCI.eposta` öğrencinin **iletişim e-postasıdır** ve öğrenci profilinin parçasıdır; danışman, öğrenci listesinde hesap tablosuna bakmadan görür.
- İkisi farklı amaç taşıdığı için farklı olabilir. Uygulama, öğrenci hesabı oluşturulurken profil e-postasını giriş e-postası olarak önerebilir, ancak veri tabanı iki sütunun eşit olmasını zorunlu kılmaz.

### 5.2 `KULLANICI.rol`
`rol`, hangi bağlantı sütununun dolu olduğundan türetilebilir (ogrenci_id doluysa öğrenci, firma_id doluysa firma, danisman_id doluysa danışman). Rolü açıkça saklamak, yetki kontrolünü ve CHECK kısıtını basitleştirdiği için tercih edildi. Tutarlılık, `sema-v1.md` içindeki tablo düzeyi CHECK ile korunur.

### 5.3 Serbest metin sütunlar: `YETKINLIK.kategori`, `OGRENCI.bolum`
Bu sütunlar serbest metindir ve başka hiçbir sütun bunlara bağlı değildir (kategori ya da bölüm hakkında ek bilgi tutulmuyor), bu yüzden geçişli bağımlılık oluşmaz. Gelecekte "bölümün fakültesi" ya da "kategorinin açıklaması" gibi bir bilgi eklenirse, ilgili alan ayrı bir tabloya (`BOLUM`, `KATEGORI`) taşınmalıdır.

## 6. Özet

| Tablo | 1NF | 2NF | 3NF | BCNF |
|---|:---:|:---:|:---:|:---:|
| SEKTOR | ✅ | ✅ | ✅ | ✅ |
| FIRMA | ✅ | ✅ | ✅ | ✅ |
| FIRMA_SEKTOR | ✅ | ✅ | ✅ | ✅ |
| STAJ | ✅ | ✅ | ✅ | ✅ |
| YETKINLIK | ✅ | ✅ | ✅ | ✅ |
| OGRENCI | ✅ | ✅ | ✅ | ✅ |
| KULLANICI | ✅ | ✅ | ✅ | ✅ |
| DANISMAN | ✅ | ✅ | ✅ | ✅ |
| BASVURU | ✅ | ✅ | ✅ | ✅ |
| OGRENCI_YETKINLIK | ✅ | ✅ | ✅ | ✅ |
| STAJ_YETKINLIK | ✅ | ✅ | ✅ | ✅ |

Şema 3NF'e (ve BCNF'ye) uygundur. Bilerek verilen iki karar (e-posta, rol) 5. bölümde gerekçelendirilmiştir.

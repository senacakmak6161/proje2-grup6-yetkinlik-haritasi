# 03 – Varlıklar ve Veri Sözlüğü

Proje 2 – Staj ve Sektör Yetkinlik Haritası · Grup 6
Durum: **Taslak** (ekip incelemesi bekliyor; ölçek kararı verildi) · Hazırlayan: Sena (Analist)

Bu belge teknolojiden bağımsızdır; veri türleri genel adlarla yazılmıştır (örn. METIN, TAMSAYI). Kesin türler `schema.sql` yazılırken seçilen veri tabanına göre belirlenecek. İsim ve alan önerileri P2-06 (şema tasarımı) sırasında Ayşe ve Yusuf ile netleştirilebilir.

## 1. Varlık listesi

| Varlık | Açıklama |
|---|---|
| Kullanici | Sisteme giriş yapan hesap; rolü öğrenci, danışman veya firma temsilcisi |
| Ogrenci | Sistemde yetkinlikleri takip edilen öğrenci |
| Danisman | Öğrencilerin staj sürecini izleyen akademik danışman |
| Basvuru | Öğrencinin bir staj ilanına başvurusu ve sonucu |
| Sektor | Firmanın faaliyet alanı (örn. yazılım, finans) |
| Firma | Staj ilanı açan kurum; bir veya daha çok sektörde faaliyet gösterir |
| FirmaSektor | Firma ile sektör arasındaki ilişki |
| Yetkinlik | Teknoloji ya da alan yetkinliği sözlüğü |
| Staj | Bir firmanın açtığı staj fırsatı/pozisyonu |
| OgrenciYetkinlik | Öğrenci ile yetkinlik arasındaki ilişki (seviyeli) |
| StajYetkinlik | Staj ile yetkinlik arasındaki ilişki (minimum seviyeli) |

## 2. Alan tabloları

**Kısaltmalar:** PK = birincil anahtar, FK = yabancı anahtar, U = benzersiz, Z = zorunlu (NOT NULL)

### Kullanici
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| kullanici_id | TAMSAYI | PK | Kimlik |
| eposta | METIN | Z, U | Giriş adı (sentetik e-posta) |
| parola_ozeti | METIN | Z | Parolanın hash'i; düz metin parola saklanmaz |
| rol | METIN | Z, CHECK ('ogrenci','danisman','firma') | Kullanıcının rolü |
| ogrenci_id | TAMSAYI | FK → Ogrenci, U | Rolü öğrenci ise dolu, değilse boş |
| firma_id | TAMSAYI | FK → Firma | Rolü firma ise dolu, değilse boş |
| danisman_id | TAMSAYI | FK → Danisman, U | Rolü danışman ise dolu, değilse boş |
| ad_soyad | METIN | | Firma temsilcisinin adı soyadı (rol 'firma' ise zorunlu) |

Ek kısıt (CHECK): rol 'ogrenci' ise yalnızca `ogrenci_id`, rol 'firma' ise yalnızca `firma_id` (ve `ad_soyad`), rol 'danisman' ise yalnızca `danisman_id` dolu olur.

### Danisman
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| danisman_id | TAMSAYI | PK | Kimlik |
| ad | METIN | Z | Ad |
| soyad | METIN | Z | Soyad |
| eposta | METIN | Z, U | Sentetik e-posta |
| unvan | METIN | | Örn. Dr. Öğr. Üyesi |
| bolum | METIN | Z | Danışmanın bölümü |

### Ogrenci
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| ogrenci_id | TAMSAYI | PK | Kimlik |
| ad | METIN | Z | Ad |
| soyad | METIN | Z | Soyad |
| eposta | METIN | Z, U | Sentetik e-posta |
| bolum | METIN | Z | Bölüm/program |
| sinif | TAMSAYI | Z, CHECK 1–4 | Sınıf |
| danisman_id | TAMSAYI | FK → Danisman | Öğrencinin danışmanı; henüz atanmadıysa boş |

### Sektor
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| sektor_id | TAMSAYI | PK | Kimlik |
| ad | METIN | Z, U | Sektör adı |
| aciklama | METIN | | Kısa açıklama |

### Firma
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| firma_id | TAMSAYI | PK | Kimlik |
| ad | METIN | Z, U | Firma adı |
| sehir | METIN | | Konum |
| web_sitesi | METIN | | İsteğe bağlı |

### FirmaSektor (çoktan çoğa ara tablo)
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| firma_id | TAMSAYI | PK, FK → Firma | |
| sektor_id | TAMSAYI | PK, FK → Sektor | |

Bileşik PK (firma_id, sektor_id). Her firmanın en az bir sektörü olmalıdır.

### Yetkinlik
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| yetkinlik_id | TAMSAYI | PK | Kimlik |
| ad | METIN | Z, U | Örn. Python, SQL, Takım çalışması |
| kategori | METIN | Z | Örn. Programlama dili, Veri tabanı, Araç, Genel beceri |
| aciklama | METIN | | Kısa açıklama |

### Staj
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| staj_id | TAMSAYI | PK | Kimlik |
| firma_id | TAMSAYI | Z, FK → Firma | İlanı açan firma |
| baslik | METIN | Z | Pozisyon başlığı |
| aciklama | METIN | | İlan açıklaması |
| durum | METIN | Z, CHECK ('Açık','Kapalı') | İlan durumu |
| son_basvuru_tarihi | TARIH | | Bu tarihten sonra başvuru alınmaz |
| baslangic_tarihi | TARIH | | Staj başlangıcı |
| bitis_tarihi | TARIH | CHECK ≥ baslangic_tarihi | Staj bitişi |
| kontenjan | TAMSAYI | CHECK > 0 | Alınacak stajyer sayısı; boşsa sınırsız |

### OgrenciYetkinlik (çoktan çoğa ara tablo)
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| ogrenci_id | TAMSAYI | PK, FK → Ogrenci | |
| yetkinlik_id | TAMSAYI | PK, FK → Yetkinlik | |
| seviye | TAMSAYI | Z, CHECK 1–5 | Öğrencinin düzeyi |

Bileşik PK (ogrenci_id, yetkinlik_id): aynı yetkinlik aynı öğrenciye bir kez atanır.

### StajYetkinlik (çoktan çoğa ara tablo)
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| staj_id | TAMSAYI | PK, FK → Staj | |
| yetkinlik_id | TAMSAYI | PK, FK → Yetkinlik | |
| min_seviye | TAMSAYI | Z, CHECK 1–5 | Beklenen minimum düzey |
| zorunlu | MANTIKSAL | Z, varsayılan DOĞRU | Doğru: olmazsa olmaz şart · Yanlış: tercih sebebi |

Bileşik PK (staj_id, yetkinlik_id).

### Basvuru (çoktan çoğa ara tablo)
| Alan | Tür | Kısıt | Açıklama |
|---|---|---|---|
| ogrenci_id | TAMSAYI | PK, FK → Ogrenci | Başvuran öğrenci |
| staj_id | TAMSAYI | PK, FK → Staj | Başvurulan ilan |
| durum | METIN | Z, CHECK ('Beklemede','Kabul','Red') | Firmanın kararı; varsayılan 'Beklemede' |
| basvuru_tarihi | TARIH | Z | Başvuru günü |

Bileşik PK (ogrenci_id, staj_id): bir öğrenci aynı ilana bir kez başvurur. Kabul sayısı ilanın kontenjanını aşamaz.

## 3. İlişkiler

| İlişki | Kardinalite | Not |
|---|---|---|
| Sektor – Firma | N : M | FirmaSektor ara tablosuyla; bir firma birden çok sektörde, bir sektörde birden çok firma. Her firmanın en az bir sektörü olmalı |
| Firma – Staj | 1 : N | Bir firma birden çok staj açar |
| Ogrenci – Kullanici | 1 : 0..1 | Öğrenci rolündeki hesap tek bir öğrenciye bağlı |
| Firma – Kullanici | 1 : N | Bir firma temsilcisi hesabı tek firmaya bağlı; bir firmanın birden çok hesabı olabilir |
| Danisman – Kullanici | 1 : 0..1 | Danışman rolündeki hesap tek bir danışmana bağlı |
| Danisman – Ogrenci | 1 : N | Bir danışmanın birden çok öğrencisi olur; öğrencinin en fazla bir danışmanı vardır |
| Ogrenci – Staj (başvuru) | N : M | Basvuru ara tablosuyla; `durum` ve `basvuru_tarihi` ilişki özellikleri |
| Ogrenci – Yetkinlik | N : M | OgrenciYetkinlik ara tablosuyla; `seviye` ilişki özelliği |
| Staj – Yetkinlik | N : M | StajYetkinlik ara tablosuyla; `min_seviye` ve `zorunlu` ilişki özellikleri |

## 4. Yetkinlik düzeyi ölçeği (karar: A, sayısal 1–5)

| Seçenek | Artı | Eksi |
|---|---|---|
| **A. Sayısal 1–5** (önerilen) | Karşılaştırması basit: öğrenci seviyesi ≥ minimum seviye. CHECK ile korunur. Rapor ve ortalama hesabı kolay. | Sayıların anlamı (1 = başlangıç, 5 = ileri) arayüzde açıklanmalı. |
| **B. Başlangıç / Orta / İleri** | Okunması kolay. | Karşılaştırma için sırayla eşlenmesi gerekir, sorgu daha karmaşık. |

**Karar:** Veri tabanında 1–5 olarak saklanır; arayüzde 1–2 Başlangıç, 3 Orta, 4–5 İleri gibi okunabilir etiket gösterilebilir. Seçenek B reddedildi çünkü karşılaştırma sorgusunu karmaşıklaştırıyor. Ekip itirazı olursa güncellenir.

## 5. Tasarım notları

- Silme davranışları (ON DELETE) şema tasarımında (P2-06) belirlenecek. Taslak öneri: kullanılan yetkinlik ve staj bağlı firma silinmeye çalışılınca engellensin.
- Örnek veri tamamen sentetiktir, gerçek kişi bilgisi içermez.
- İsteğe bağlı genişletmeler (zorunlu değil): öğrenci proje/deneyim kaydı, seviye geçmişi tablosu.

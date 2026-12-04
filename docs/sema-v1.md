# Şema v1 – İlişkisel Tasarım

Proje 2 – Staj ve Sektör Yetkinlik Haritası · Grup 6
Durum: **Taslak** (ekip incelemesi bekliyor) · Hazırlayan: Sena

Bu belge `er-diyagrami-v1` ve `03-veri-sozlugu.md` içindeki modeli ilişkisel tablolara çevirir: anahtarlar, kısıtlar ve silme/güncelleme kuralları. Veri türleri genel adlarla yazılmıştır (`INTEGER`, `VARCHAR`); veri tabanı seçilince `db/schema.sql` içinde kesinleşir.

## 1. Tablolar

### SEKTOR
| Sütun | Tür | Kısıt |
|---|---|---|
| sektor_id | INTEGER | **PK**, otomatik artan |
| ad | VARCHAR | NOT NULL, **UNIQUE** |
| aciklama | VARCHAR | |

### FIRMA
| Sütun | Tür | Kısıt |
|---|---|---|
| firma_id | INTEGER | **PK**, otomatik artan |
| ad | VARCHAR | NOT NULL, **UNIQUE** |
| sehir | VARCHAR | |
| web_sitesi | VARCHAR | |

### FIRMA_SEKTOR (çoktan çoğa ara tablo)
| Sütun | Tür | Kısıt |
|---|---|---|
| firma_id | INTEGER | **FK → FIRMA**, bileşik PK'nin parçası |
| sektor_id | INTEGER | **FK → SEKTOR**, bileşik PK'nin parçası |

**PK:** (firma_id, sektor_id) – bir firma birden çok sektörde faaliyet gösterebilir, aynı sektör bir firmaya bir kez eklenir. Her firmanın **en az bir** sektörü olması uygulama katmanında (`validateSektorIds`) denetlenir; firma ve sektör satırları tek transaction içinde yazılır.

### STAJ
| Sütun | Tür | Kısıt |
|---|---|---|
| staj_id | INTEGER | **PK**, otomatik artan |
| firma_id | INTEGER | NOT NULL, **FK → FIRMA(firma_id)** |
| baslik | VARCHAR | NOT NULL |
| aciklama | VARCHAR | |
| durum | VARCHAR | NOT NULL, **CHECK** durum IN ('Açık', 'Kapalı') |
| son_basvuru_tarihi | DATE | boş olabilir; geçmişse yeni başvuru alınmaz |
| baslangic_tarihi | DATE | boş olabilir |
| bitis_tarihi | DATE | boş olabilir; **CHECK** bitis_tarihi >= baslangic_tarihi |
| kontenjan | INTEGER | boş olabilir (sınırsız); **CHECK** kontenjan > 0 |

### DANISMAN
| Sütun | Tür | Kısıt |
|---|---|---|
| danisman_id | INTEGER | **PK**, otomatik artan |
| ad | VARCHAR | NOT NULL |
| soyad | VARCHAR | NOT NULL |
| eposta | VARCHAR | NOT NULL, **UNIQUE** |
| unvan | VARCHAR | |
| bolum | VARCHAR | NOT NULL |

### YETKINLIK
| Sütun | Tür | Kısıt |
|---|---|---|
| yetkinlik_id | INTEGER | **PK**, otomatik artan |
| ad | VARCHAR | NOT NULL, **UNIQUE** |
| kategori | VARCHAR | NOT NULL |
| aciklama | VARCHAR | |

### OGRENCI
| Sütun | Tür | Kısıt |
|---|---|---|
| ogrenci_id | INTEGER | **PK**, otomatik artan |
| ad | VARCHAR | NOT NULL |
| soyad | VARCHAR | NOT NULL |
| eposta | VARCHAR | NOT NULL, **UNIQUE** |
| bolum | VARCHAR | NOT NULL |
| sinif | INTEGER | NOT NULL, **CHECK** sinif BETWEEN 1 AND 4 |
| danisman_id | INTEGER | **FK → DANISMAN(danisman_id)**, boş olabilir |

### KULLANICI
| Sütun | Tür | Kısıt |
|---|---|---|
| kullanici_id | INTEGER | **PK**, otomatik artan |
| eposta | VARCHAR | NOT NULL, **UNIQUE** |
| parola_ozeti | VARCHAR | NOT NULL (hash, düz metin değil) |
| rol | VARCHAR | NOT NULL, **CHECK** rol IN ('ogrenci', 'danisman', 'firma') |
| ogrenci_id | INTEGER | **UNIQUE**, **FK → OGRENCI(ogrenci_id)**, boş olabilir |
| firma_id | INTEGER | **FK → FIRMA(firma_id)**, boş olabilir |
| danisman_id | INTEGER | **UNIQUE**, **FK → DANISMAN(danisman_id)**, boş olabilir |
| ad_soyad | VARCHAR | firma temsilcisinin adı soyadı; rol 'firma' ise zorunlu |

Rol–bağlantı tutarlılığı için tablo düzeyinde CHECK (her hesap rolüne uygun tek kayda bağlanır):

```
CHECK (
  (rol = 'ogrenci'  AND ogrenci_id  IS NOT NULL AND firma_id IS NULL AND danisman_id IS NULL) OR
  (rol = 'firma'    AND firma_id    IS NOT NULL AND ogrenci_id IS NULL AND danisman_id IS NULL
                    AND ad_soyad IS NOT NULL) OR
  (rol = 'danisman' AND danisman_id IS NOT NULL AND ogrenci_id IS NULL AND firma_id IS NULL)
)
```

### OGRENCI_YETKINLIK (çoktan çoğa)
| Sütun | Tür | Kısıt |
|---|---|---|
| ogrenci_id | INTEGER | **FK → OGRENCI**, bileşik PK'nin parçası |
| yetkinlik_id | INTEGER | **FK → YETKINLIK**, bileşik PK'nin parçası |
| seviye | INTEGER | NOT NULL, **CHECK** seviye BETWEEN 1 AND 5 |

**PK:** (ogrenci_id, yetkinlik_id) – aynı yetkinlik aynı öğrenciye bir kez atanır.

### STAJ_YETKINLIK (çoktan çoğa)
| Sütun | Tür | Kısıt |
|---|---|---|
| staj_id | INTEGER | **FK → STAJ**, bileşik PK'nin parçası |
| yetkinlik_id | INTEGER | **FK → YETKINLIK**, bileşik PK'nin parçası |
| min_seviye | INTEGER | NOT NULL, **CHECK** min_seviye BETWEEN 1 AND 5 |
| zorunlu | BOOLEAN | NOT NULL, varsayılan TRUE. FALSE = "tercih sebebi" |

**PK:** (staj_id, yetkinlik_id) – aynı yetkinlik aynı staja bir kez eklenir. Karşılaştırmada zorunlu şartlardan biri eksikse öğrenci ilana henüz uygun sayılmaz; tercih eksikleri yalnızca bilgi verir.

### BASVURU (çoktan çoğa)
| Sütun | Tür | Kısıt |
|---|---|---|
| ogrenci_id | INTEGER | **FK → OGRENCI**, bileşik PK'nin parçası |
| staj_id | INTEGER | **FK → STAJ**, bileşik PK'nin parçası |
| durum | VARCHAR | NOT NULL, varsayılan 'Beklemede', **CHECK** durum IN ('Beklemede', 'Kabul', 'Red') |
| basvuru_tarihi | DATE | NOT NULL, varsayılan bugünün tarihi |

**PK:** (ogrenci_id, staj_id) – bir öğrenci aynı ilana bir kez başvurur. Uygulama kuralları: yalnızca 'Açık' ve son başvuru tarihi geçmemiş ilana başvurulur; öğrenci yalnızca 'Beklemede' başvurusunu geri çekebilir; firma 'Kabul' verirken kabul sayısı kontenjanı aşamaz (staj satırı `FOR UPDATE` ile kilitlenir, eşzamanlı iki kabul kontenjanı aşamaz).

## 2. İlişki matrisi

| Alt tablo (FK sahibi) | FK sütunu | Üst tablo | Kardinalite | ON DELETE | ON UPDATE |
|---|---|---|---|---|---|
| FIRMA_SEKTOR | firma_id | FIRMA | N : 1 | CASCADE | RESTRICT |
| FIRMA_SEKTOR | sektor_id | SEKTOR | N : 1 | RESTRICT | RESTRICT |
| STAJ | firma_id | FIRMA | N : 1 | RESTRICT | RESTRICT |
| KULLANICI | ogrenci_id | OGRENCI | 0..1 : 1 | CASCADE | RESTRICT |
| KULLANICI | firma_id | FIRMA | N : 1 | CASCADE | RESTRICT |
| KULLANICI | danisman_id | DANISMAN | 0..1 : 1 | CASCADE | RESTRICT |
| OGRENCI | danisman_id | DANISMAN | N : 0..1 | SET NULL | RESTRICT |
| BASVURU | ogrenci_id | OGRENCI | N : 1 | CASCADE | RESTRICT |
| BASVURU | staj_id | STAJ | N : 1 | CASCADE | RESTRICT |
| OGRENCI_YETKINLIK | ogrenci_id | OGRENCI | N : 1 | CASCADE | RESTRICT |
| OGRENCI_YETKINLIK | yetkinlik_id | YETKINLIK | N : 1 | RESTRICT | RESTRICT |
| STAJ_YETKINLIK | staj_id | STAJ | N : 1 | CASCADE | RESTRICT |
| STAJ_YETKINLIK | yetkinlik_id | YETKINLIK | N : 1 | RESTRICT | RESTRICT |

## 3. Silme/güncelleme kurallarının gerekçesi

- **RESTRICT (silme engellenir):** Başkalarının bağlı olduğu "ana" kayıtlar silinemez. Staj açmış firma, firması olan sektör ve öğrenci/staj tarafından kullanılan yetkinlik silinmeye çalışılınca sistem uyarır, kayıt silinmez (`FR-02` AC-02.3, `FR-04` AC-04.3).
- **CASCADE (bağlı kayıtlar da silinir):** Kendi başına anlamı olmayan bağlı satırlar. Bir öğrenci silinince onun yetkinlik atamaları ve hesabı, bir firma silinince sektör eşleşmeleri, bir staj silinince onun gerekli yetkinlik satırları da silinir.
- **SET NULL:** Danışman silinirse öğrenciler silinmez, yalnızca danışman bağları boşa düşer; öğrenciye yeni danışman atanabilir.
- Öğrenci veya staj silinince o kayda ait başvurular da silinir (CASCADE).
- **ON UPDATE RESTRICT:** Birincil anahtarlar yapay (id) olduğu ve değişmediği için güncelleme senaryosu yoktur.

## 4. Öneri: dizinler (index)

JOIN ve filtre sorgularını hızlandırmak için yabancı anahtar sütunlarına dizin önerilir: `FIRMA_SEKTOR(sektor_id)`, `STAJ(firma_id)`, `OGRENCI_YETKINLIK(yetkinlik_id)`, `STAJ_YETKINLIK(yetkinlik_id)`, `OGRENCI(danisman_id)`, `BASVURU(staj_id)`. Birincil anahtar ve UNIQUE sütunlar zaten dizinlenir. Veri tabanı seçilince `schema.sql` içine yazılır.

## 5. Açık noktalar

1. **E-posta iki tabloda:** `OGRENCI.eposta` / `DANISMAN.eposta` (iletişim) ve `KULLANICI.eposta` (giriş adı) farklı amaçlıdır, bu yüzden ikisi de tutulur. Karar ve gerekçe `normalizasyon.md` bölüm 5.1'de.
2. **`sinif` aralığı:** 1–4 olarak yazıldı; bölümde hazırlık sınıfı ya da yüksek lisans varsa genişletilir.
3. **`durum` değerleri:** 'Açık' / 'Kapalı' önerildi; ekip başka durumlar (örn. 'Doldu') isterse CHECK listesi genişler.
4. **Yetkinlik `kategori`:** Serbest metin bırakıldı; sabit bir liste (ayrı tablo ya da CHECK) istenirse eklenir.

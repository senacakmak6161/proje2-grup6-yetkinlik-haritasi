# Güvenli Sorgu ve Hassas Veri Notu (P2-14)

Bu belge, projede SQL sorgularının nasıl güvenli yazıldığını, hangi kişisel verilerin tutulduğunu ve kimlik doğrulama tarafında alınan önlemleri özetler. İlgili issue: #17.

## 1. Güvenli sorgu: parametreli SQL

Uygulamadaki tüm veri tabanı erişimi `src/repositories.js`, `src/extra-repositories.js` ve `src/auth.js` üzerinden `pg` kütüphanesiyle yapılır. Kullanıcıdan gelen hiçbir değer SQL metnine doğrudan eklenmez. Değerler sorgudan ayrı, parametre olarak (`$1, $2, ...`) gönderilir.

```js
// src/repositories.js – firma ekleme
INSERT INTO firma (ad, sehir, web_sitesi) VALUES ($1, $2, $3)
```

**Dinamik filtreler.** Staj, öğrenci ve yetkinlik listelerinde filtre sayısı değişkendir. Bu sorgularda SQL metnine yalnızca sabit sütun adları ve parametre numarası (`$${params.length}`) eklenir. Değerin kendisi her zaman `params` dizisiyle gönderilir.

```js
// src/extra-repositories.js – staj filtresi
params.push(sektor_id);
conditions.push(
  `EXISTS (SELECT 1 FROM firma_sektor fsx WHERE fsx.firma_id = st.firma_id AND fsx.sektor_id = $${params.length})`
);
```

**Ek savunma katmanları**

| Katman | Nerede | Ne yapıyor |
|---|---|---|
| Girdi doğrulama | `src/validate.js`, `src/app.js` | Zorunlu alan, uzunluk, tamsayı ve aralık kontrolü (ör. seviye 1–5, sınıf 1–4, durum yalnızca `Açık`/`Kapalı`) |
| Veri tabanı kısıtları | `db/schema.sql` | PK, FK, UNIQUE, CHECK. Uygulama katmanı atlansa bile geçersiz veri kaydedilemez |
| Hata eşleme | `mapPgError` | PostgreSQL hata kodları (23505, 23503, 23514 vb.) kullanıcıya teknik ayrıntı göstermeden Türkçe mesaja çevrilir |
| HTML kaçışı | `src/views.js` (`escapeHtml`) | Kullanıcı verisi sayfaya basılırken kaçışlanır (XSS önlemi) |
| CSV kaçışı | `/raporlar/csv` | `=`, `+`, `-`, `@` ile başlayan hücreler Excel formülü olarak çalışmasın diye etkisizleştirilir |

## 2. Veri minimizasyonu

Sistem yalnızca yetkinlik eşleştirmesi için gereken kişisel verileri tutar.

| Tablo | Kişisel alanlar | Neden gerekli |
|---|---|---|
| `ogrenci` | ad, soyad, e-posta, bölüm, sınıf, danışman | Öğrenciyi tanımlamak, danışman raporları ve firma aday listesi |
| `danisman` | ad, soyad, e-posta, unvan, bölüm | Öğrenci–danışman eşleşmesi ve danışman görünürlüğü |
| `kullanici` | e-posta, parola özeti, rol, temsilci adı soyadı | Giriş, rol bazlı yetkilendirme; temsilci adı firma detayında gösterilir (e-postası gösterilmez) |
| `basvuru` | öğrenci, ilan, durum, tarih | Başvuru takibi; yalnızca öğrencinin kendisi, ilan sahibi firma ve öğrencinin danışmanı görür |
| `ogrenci_yetkinlik` | öğrenci–yetkinlik–seviye | Boşluk analizi (FR-08, FR-11) |

**Tutulmayan veriler:** T.C. kimlik no, telefon, adres, doğum tarihi, fotoğraf, not ortalaması gibi bilgiler alınmaz.

**Görünürlük sınırları:**
- Öğrenci yalnızca kendi profilini ve yetkinliklerini görür ve düzenler.
- Firma, aday listesini yalnızca kendi staj ilanları için görür.
- Öğrenci listesi ve raporlar yalnızca danışmana açıktır; her danışman **yalnızca kendisine bağlı öğrencileri** görür (sorgularda `o.danisman_id = $n` süzgeci). Başka danışmanın öğrencisinin profili istenirse 403 döner.
- Başvuru kararı yalnızca ilan sahibi firmaya aittir; kontrol hem rotada hem veri katmanında (`basvuruRepo.setDurum`) yapılır.

## 3. Sentetik örnek veri

`db/seed.sql` içindeki tüm kayıtlar kurgusaldır:
- Kişi ve firma adları uydurmadır (ör. Kurgu Yazılım, Hayali Finans).
- Tüm e-posta ve web adresleri gerçek olmayan `.example` alan adını kullanır.
- Seed dosyasındaki parola özetleri yer tutucudur. Uygulama ilk açılışta bunları ortak demo parolasının `scrypt` özetine çevirir.

Projede hiçbir aşamada gerçek kişi verisi kullanılmamıştır.

## 4. Kimlik doğrulama ve oturum

| Önlem | Uygulama |
|---|---|
| Parola saklama | Parolalar düz metin saklanmaz; her kullanıcı için rastgele tuz ile `scrypt` özeti tutulur. Karşılaştırma `timingSafeEqual` ile yapılır |
| Parola kuralları | En az 6, en fazla 128 karakter. Parola değiştirmede mevcut parola istenir |
| Oturum | HMAC-SHA256 ile imzalı çerez. Çerez `HttpOnly` ve `SameSite=Lax`, süresi 7 gün |
| Oturum anahtarı | `SESSION_SECRET` ortam değişkeninden okunur. Tanımlı değilse sunucu her açılışta rastgele üretir, kod içinde sabit anahtar yoktur |
| Rol bazlı erişim | Her sayfa rol kontrolünden geçer. Yetkisiz erişimde 403 sayfası döner |
| Danışman kaydı | Doğrulama kodu ister (`ADVISOR_INVITE_CODE`). Kod kayıt sayfasında gösterilmez |
| Yönlendirme | Girişten sonra yalnızca site içi adreslere yönlendirilir (açık yönlendirme önlemi) |
| HTTP başlıkları | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, `X-Powered-By` kapalı |

## 5. Bilinen sınırlamalar

Bu bir ders projesidir ve yerel ortamda çalışır. Gerçek kullanıma geçmeden önce şu konular ele alınmalıdır:
- **HTTPS ve `Secure` çerez:** Yerel çalıştığı için çerezde `Secure` bayrağı yok. Yayına alınırsa HTTPS zorunlu olmalı.
- **CSRF jetonu:** Formlarda ayrı bir CSRF jetonu yok. `SameSite=Lax` çerez temel koruma sağlar.
- **Giriş denemesi sınırı:** Başarısız giriş denemeleri sınırlanmıyor.
- **Oturum iptali:** Çıkışta çerez silinir, ancak imzalı oturum sunucu tarafında listelenmediği için çalınmış bir çerez süresi dolana kadar geçerli kalır.
- **Demo parolası:** Tüm demo hesapları aynı parolayı kullanır ve giriş sayfasında gösterilir. Bu yalnızca sunum ve test amaçlıdır.

# Sunumda Sorulabilecek Sorular ve Kısa Cevaplar (P2-16)

Proje 2 – Staj ve Sektör Yetkinlik Haritası · Grup 6

Cevaplar kısa tutuldu; ayrıntı için parantez içindeki belgeye bakın.

---

## Veri modeli

**1. Kaç tablo var, hangileri?**
11 tablo. Ana varlıklar: `sektor`, `firma`, `staj`, `yetkinlik`, `ogrenci`, `danisman`, `kullanici`. Ara (çoktan çoğa) tablolar: `firma_sektor`, `ogrenci_yetkinlik`, `staj_yetkinlik`, `basvuru`. ([sema-v1.md](sema-v1.md))

**2. Çoktan çoğa ilişkiler nasıl kuruldu?**
Ara tablo ile. Örneğin bir öğrencinin birçok yetkinliği, bir yetkinliğin birçok öğrencisi olabilir; `ogrenci_yetkinlik(ogrenci_id, yetkinlik_id, seviye)` tablosu ikisini bağlar. Birleşik birincil anahtar aynı çiftin iki kez girilmesini engeller. Seviye ilişkinin kendi özelliğidir, bu yüzden ara tabloda durur.

**3. Bir firma birden fazla sektörde olabilir mi?**
Evet. `firma_sektor` ara tablosu bunu sağlar (PR #19 ile eklendi).

**4. Başvuru neden ayrı bir tablo?**
Öğrenci ile staj arasında çoktan çoğa ilişkidir ve kendi bilgileri vardır (durum, başvuru tarihi). `(ogrenci_id, staj_id)` birincil anahtarı aynı ilana iki kez başvurmayı engeller.

**5. Zorunlu ve tercih edilen yetkinlik farkı nerede tutuluyor?**
`staj_yetkinlik.zorunlu` (BOOLEAN). Karşılaştırma ekranı zorunlu eksikleri ayrı gösterir.

**6. Tablolar hangi normal formda?**
Hepsi 3NF, hatta BCNF. Her tabloda anahtar olmayan sütunlar yalnızca anahtara bağlı. ([normalizasyon.md](normalizasyon.md))

**7. E-posta hem `ogrenci` hem `kullanici` tablosunda. Bu tekrar değil mi?**
Bilerek verilmiş bir karar. `kullanici.eposta` giriş adıdır (danışman ve firma için de gerekir), `ogrenci.eposta` öğrencinin iletişim adresidir. Amaçları farklı, farklı olabilirler. 3NF ihlali değildir. ([normalizasyon.md §5.1](normalizasyon.md))

**8. `kullanici.rol` sütunu türetilebilir değil mi?**
Evet, hangi bağlantı sütununun dolu olduğundan türetilebilir. Yetki kontrolünü basitleştirmek için açıkça tutuluyor; tutarlılığı bir CHECK kısıtı koruyor (öğrenci ise yalnızca `ogrenci_id` dolu vb.).

## Kısıtlar ve silme kuralları

**9. Hangi kısıtları kullandınız?**
PRIMARY KEY, FOREIGN KEY, UNIQUE (ör. sektör adı, firma adı, e-posta), NOT NULL ve CHECK (seviye 1–5, sınıf 1–4, durum yalnızca 'Açık'/'Kapalı', başvuru durumu 'Beklemede'/'Kabul'/'Red', kontenjan > 0, bitiş tarihi başlangıçtan önce olamaz).

**10. RESTRICT, CASCADE ve SET NULL'u nerede, neden kullandınız?**
- **RESTRICT:** Kullanılan bir yetkinlik veya sektör silinemez; ilanı olan firma silinemez. Önemli veri yanlışlıkla kaybolmasın diye.
- **CASCADE:** Bir öğrenci silinirse yetkinlikleri, başvuruları ve hesabı da silinir; bir staj silinirse şartları ve başvuruları silinir. Bunlar sahibinden ayrı anlam taşımaz.
- **SET NULL:** Danışman silinirse öğrencileri silinmez, yalnızca `danisman_id` boşalır.

**11. Kontenjan nasıl korunuyor?**
Firma "Kabul" dediğinde sunucu, staj satırını `SELECT … FOR UPDATE` ile kilitler, kabul sayısını sayar ve kontenjan doluysa reddeder. Kilit sayesinde iki kişi aynı anda kabul etse bile sınır aşılmaz.

**12. Süresi geçmiş ilana başvurulabilir mi?**
Hayır. Başvuru yalnızca ilan 'Açık' ve son başvuru tarihi geçmemişse kabul edilir.

## Güvenlik ve yetki

**13. SQL enjeksiyonuna karşı ne yaptınız?**
Tüm sorgular parametreli (`$1, $2 …`). Kullanıcı girdisi SQL metnine hiç eklenmez. ([guvenlik-ve-veri-notu.md](guvenlik-ve-veri-notu.md))

**14. Parolalar nasıl saklanıyor?**
Düz metin olarak değil; `scrypt` ile tuzlu özet olarak (`parola_ozeti`). Giriş sırasında girilen parolanın özeti karşılaştırılır.

**15. Danışman başka danışmanın öğrencisini görebilir mi?**
Hayır. Her istekte sunucu tarafında `danisman_id` ile filtrelenir; adresi elle yazsa bile 403 alır.

**16. Firma başka firmanın başvurularını değiştirebilir mi?**
Hayır. Durum değiştirmeden önce ilanın o firmaya ait olduğu kontrol edilir (403).

**17. Bilinen eksikler neler?**
Yerel ders projesi olduğu için HTTPS, CSRF jetonu ve giriş denemesi sınırı yok. Belgede açıkça yazılı. ([guvenlik-ve-veri-notu.md §5](guvenlik-ve-veri-notu.md))

## Uygulama ve test

**18. Hangi teknolojiler?**
PostgreSQL 16+, Node.js + Express, sunucu tarafında üretilen HTML. Veri erişimi `pg` kütüphanesiyle, ORM kullanılmadan, elle yazılmış SQL ile.

**19. Nasıl test ettiniz?**
`npm run test:crud` otomatik testleri (CRUD, kısıtlar, başvuru akışı, kontenjan, danışman kapsamı) ve [test-plani.md](test-plani.md) içindeki elle yapılan veri tabanı ve uygulama testleri. Temiz kurulum provası boş veri tabanında yapıldı.

**20. Örnek veriler gerçek mi?**
Hayır, tamamen sentetik. Firma adları ve e-postalar uydurma (`.example` alan adı).

**21. Kaydedilen ilanlar (☆) veri tabanında mı?**
Hayır, tarayıcının yerel hafızasında (`localStorage`) tutuluyor. Bu yüzden ER diyagramında yok ve başka cihazda görünmez. Kalıcı olması gerekirse `kayitli_staj(ogrenci_id, staj_id)` ara tablosu eklenir.

**22. Bir sorgu örneği gösterebilir misiniz?**
Öğrencinin bir ilan için eksik yetkinlikleri:
```sql
SELECT y.ad, sy.min_seviye, COALESCE(oy.seviye, 0) AS ogrenci_seviye, sy.zorunlu
FROM staj_yetkinlik sy
JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
LEFT JOIN ogrenci_yetkinlik oy
       ON oy.yetkinlik_id = sy.yetkinlik_id AND oy.ogrenci_id = $1
WHERE sy.staj_id = $2
  AND COALESCE(oy.seviye, 0) < sy.min_seviye;
```
`LEFT JOIN` sayesinde öğrencinin hiç sahip olmadığı yetkinlik de (seviye 0) eksik olarak çıkar.

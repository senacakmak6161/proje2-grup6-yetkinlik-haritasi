# 02 – Gereksinimler

Proje 2 – Staj ve Sektör Yetkinlik Haritası · Grup 6
Durum: **Taslak** (ekip incelemesi bekliyor) · Hazırlayan: Sena (Analist)

Kabul kriterleri (AC) "şunu yapınca şunu görmeliyim" biçiminde yazılmıştır. Test/Kalite ekibi bunlardan test senaryosu (TC) türetir.

## 1. Fonksiyonel gereksinimler (FR)

| Kimlik | Gereksinim | Kabul kriteri |
|---|---|---|
| **FR-01** | Öğrenci profili oluşturulabilmeli, listelenebilmeli, güncellenebilmeli ve silinebilmeli. | AC-01.1: Zorunlu alanlar doluysa yeni öğrenci kaydedilir ve listede görünür. AC-01.2: Aynı e-posta ile ikinci öğrenci eklenirken hata mesajı gösterilir. AC-01.3: Güncelleme sonrası liste yeni değeri gösterir. |
| **FR-02** | Yetkinlik sözlüğü (teknoloji/alan) yönetilebilmeli. | AC-02.1: Yeni yetkinlik eklenince listede görünür. AC-02.2: Aynı adla ikinci yetkinlik eklenemez. AC-02.3: Öğrenci ya da pozisyon tarafından kullanılan yetkinlik silinmeye çalışılınca sistem uyarır ve silmez. |
| **FR-03** | Öğrenciye yetkinlik seviyesiyle atanabilmeli, seviye güncellenebilmeli, atama kaldırılabilmeli. | AC-03.1: Öğrenciye bir yetkinlik seviyesiyle eklenir ve profilinde görünür. AC-03.2: Aynı yetkinlik aynı öğrenciye ikinci kez eklenemez. AC-03.3: Geçersiz seviye (ölçek dışı) reddedilir. |
| **FR-04** | Firma profili yönetilebilmeli. | AC-04.1: Firma eklenince listede görünür. AC-04.2: Firma, en az bir mevcut sektöre bağlanmadan kaydedilemez; bir firma birden çok sektör seçebilir. AC-04.3: Staj ilanı olan firma silinmeye çalışılınca sistem uyarır. |
| **FR-05** | Sektör tanımları yönetilebilmeli. | AC-05.1: Yeni sektör eklenir ve firma formunda seçilebilir. AC-05.2: Aynı adlı ikinci sektör eklenemez. |
| **FR-06** | Staj fırsatı/pozisyonu bir firmaya bağlı olarak yönetilebilmeli; son başvuru tarihi, staj dönemi ve kontenjan girilebilmeli. | AC-06.1: Staj bir firmaya bağlı olarak eklenir. AC-06.2: Firması olmayan staj kaydedilemez. AC-06.3: Staj güncellenince liste yeni değeri gösterir. AC-06.4: Bitiş tarihi başlangıçtan önce olan ya da kontenjanı 1'den küçük ilan kaydedilemez. |
| **FR-07** | Bir pozisyon için gerekli yetkinlikler ve minimum seviyeler tanımlanabilmeli; her şart "zorunlu" ya da "tercih sebebi" olarak işaretlenebilmeli. | AC-07.1: Pozisyona yetkinlik minimum seviyesiyle eklenir ve pozisyon detayında görünür. AC-07.2: Aynı yetkinlik aynı pozisyona ikinci kez eklenemez. AC-07.3: Geçersiz seviye reddedilir. AC-07.4: Şart türü (zorunlu/tercih) detayda ve karşılaştırmada etiketle gösterilir. |
| **FR-08** | Seçilen öğrenci ve pozisyon için yetkinlikler karşılaştırılabilmeli; eşleşen ve eksik yetkinlikler ayrı listelenmeli. | AC-08.1: Öğrencinin seviyesi pozisyonun minimumuna eşit veya üstü olan yetkinlikler "karşılıyor" listesinde görünür. AC-08.2: Hiç sahip olunmayan veya seviyesi düşük olan yetkinlikler "eksik" listesinde, hedef seviyeyle birlikte görünür. AC-08.3: Pozisyonun hiç yetkinliği yoksa sistem bunu belirten bir mesaj gösterir. AC-08.4: Zorunlu şartlardan biri eksikse sistem bunu ayrıca belirtir; yalnızca tercih eksikleri varsa "zorunlu şartlar tamam" mesajı gösterilir. |
| **FR-09** | Stajlar teknoloji/yetkinlik, sektör, firma ve düzeye göre filtrelenebilmeli. | AC-09.1: Bir yetkinlik seçilince sadece o yetkinliği isteyen stajlar listelenir. AC-09.2: Sektör ve firma filtreleri birlikte kullanılabilir. AC-09.3: Filtreye uyan kayıt yoksa "sonuç bulunamadı" mesajı gösterilir. |
| **FR-10** | "En çok talep edilen yetkinlikler" raporu bulunmalı. | AC-10.1: Rapor, yetkinlikleri kaç pozisyonda istendiğine göre azalan sırada gösterir. AC-10.2: Rapor sektöre göre filtrelenebilir. |
| **FR-11** | "Öğrenci–yetkinlik boşlukları" raporu bulunmalı. | AC-11.1: Seçilen sektör/pozisyon için eksik yetkinlikleri ve bu eksiği olan öğrenci sayısını gösterir. AC-11.2: En az iki gerekli yetkinliği eksik olan öğrenciler ayrı listelenebilir. |
| **FR-12** | Öğrencinin yetkinlik profili özetlenebilmeli. | AC-12.1: Öğrenci detayında yetkinlikler seviyeleriyle ve toplam sayıyla özetlenir. |
| **FR-13** | Kullanıcı kendi hesabıyla giriş yapabilmeli ve çıkış yapabilmeli. Roller: öğrenci, danışman, firma temsilcisi. Tüm roller **tek bir giriş sayfasını** kullanır; rol hesaptan okunur ve ekranlar/yetkiler buna göre belirlenir. | AC-13.1: Doğru e-posta ve parolayla giriş yapılır ve kullanıcı kendi rolüne uygun ana sayfayı görür. AC-13.2: Yanlış parolayla giriş reddedilir ve hata mesajı gösterilir (hangi alanın yanlış olduğu belirtilmez). AC-13.3: Çıkış yapıldıktan sonra korumalı sayfalar giriş sayfasına yönlendirir. AC-13.4: Aynı e-posta ile ikinci hesap oluşturulamaz. |
| **FR-14** | İşlemler role göre yetkilendirilmeli (aşağıdaki yetki matrisi). | AC-14.1: Öğrenci başka bir öğrencinin profilini veya yetkinliklerini değiştiremez. AC-14.2: Firma temsilcisi başka bir firmanın stajını değiştiremez. AC-14.3: Yetkisi olmayan işlem denemesinde "yetkiniz yok" mesajı gösterilir ve veri değişmez. AC-14.4: Danışman yetkinlik sözlüğünü ve sektör tanımlarını yönetebilir, öğrenci ve firma yönetemez. AC-14.5: Danışman yalnızca kendisine bağlı öğrencilerin profilini, karşılaştırmasını, başvurularını ve rapor satırlarını görür. |
| **FR-15** | Öğrenci açık bir staj ilanına başvurabilmeli; firma başvuruyu kabul/red edebilmeli. | AC-15.1: Öğrenci aynı ilana ikinci kez başvuramaz. AC-15.2: Kapalı ya da son başvuru tarihi geçmiş ilana başvuru reddedilir. AC-15.3: Öğrenci yalnızca beklemedeki başvurusunu geri çekebilir. AC-15.4: Firma yalnızca kendi ilanının başvurularına karar verir; kabul sayısı kontenjanı aşamaz. AC-15.5: Danışman öğrencilerinin başvurularını görür, değiştiremez. |
| **FR-16** | Öğrenci bir danışmana bağlanabilmeli; firma temsilcisinin adı tutulmalı. | AC-16.1: Öğrenci kayıtta veya profil düzenlemede danışman seçebilir ("henüz belli değil" de seçilebilir). AC-16.2: Firma temsilcisi kaydı ad soyad girilmeden tamamlanmaz; firma detayında temsilci adları görünür. |

## 2. Fonksiyonel olmayan gereksinimler (NFR)

| Kimlik | Gereksinim | Kabul kriteri |
|---|---|---|
| **NFR-01** | Veri bütünlüğü: PK, FK, NOT NULL, UNIQUE ve CHECK kısıtlarıyla bozuk kayıtlar engellenir. | AC-N1.1: Geçersiz yabancı anahtarla kayıt eklenemez. AC-N1.2: Zorunlu alan boşken kayıt eklenemez. AC-N1.3: Tekrar eden benzersiz değer reddedilir. |
| **NFR-02** | Silme/güncelleme davranışı ilişkilere uygun olur. | AC-N2.1: Bağlı kaydı olan kayıt silinmeye çalışılınca ya engellenir ya da önceden tanımlanmış kurala göre bağlı kayıtlar da silinir; davranış belgelenir. |
| **NFR-03** | Formlar hatalı veya eksik girişte kullanıcıya açıklayıcı hata mesajı verir. | AC-N3.1: Hata mesajı hangi alanın neden hatalı olduğunu belirtir. |
| **NFR-04** | Güvenli sorgu ve veri minimizasyonu: kullanıcı girdisi SQL metnine doğrudan birleştirilmez, gerçek kişi verisi kullanılmaz. | AC-N4.1: Tüm sorgular parametreli yazılmıştır. AC-N4.2: Örnek veri tamamen sentetiktir. |
| **NFR-05** | Makul veri hacminde (örn. birkaç yüz kayıt) sorgu sonuçları bekletmeden gelir. *(Ekip kabul eşiğini belirler.)* | AC-N5.1: Örnek veri setinde rapor ve filtre ekranları gözle fark edilir gecikme olmadan açılır. |
| **NFR-06** | Kurulabilirlik: temiz ortamda `schema.sql` ve `seed.sql` ile uygulama çalıştırılabilir. | AC-N6.1: README'deki adımlar boş veri tabanında hatasız tamamlanır. |
| **NFR-07** | Parolalar düz metin saklanmaz; geri döndürülemez özet (hash) olarak tutulur. Test hesapları sentetiktir. | AC-N7.1: Veri tabanında parola alanı okunabilir parola içermez. AC-N7.2: Seed verisindeki hesaplar gerçek kişilere ait değildir. |

## 3. Yetki matrisi (FR-14)

| İşlem | Öğrenci | Danışman | Firma temsilcisi |
|---|---|---|---|
| Kendi öğrenci profilini/yetkinliklerini yönetme | Evet | Hayır | Hayır |
| Öğrenci profillerini ve yetkinliklerini görme | Sadece kendi | Sadece kendi öğrencileri | Hayır |
| Staj ilanına başvurma / beklemedeki başvuruyu geri çekme (FR-15) | Evet (kendi) | Hayır | Hayır |
| Başvuruları görme (FR-15) | Sadece kendi | Kendi öğrencilerinin | Kendi ilanlarına gelenler |
| Başvuruyu kabul/red etme (FR-15) | Hayır | Hayır | Evet (kendi ilanı, kontenjan sınırıyla) |
| Yetkinlik sözlüğünü yönetme | Hayır (sadece görür) | Evet | Hayır (sadece görür) |
| Sektör tanımlarını yönetme | Hayır | Evet | Hayır |
| Kendi firma profilini ve stajlarını yönetme | Hayır | Hayır | Evet (sadece kendi firması) |
| Stajları listeleme ve filtreleme | Evet | Evet | Evet |
| Kendini bir pozisyonla karşılaştırma (FR-08) | Evet (kendi) | Evet (kendi öğrencilerinden biri) | Hayır |
| Raporlar (FR-10, FR-11) | Hayır | Evet (boşluk raporu kendi öğrencileriyle sınırlı) | Hayır |

*Tablo ilk öneridir, ekip toplantısında düzeltilebilir.*

## 4. Zorunlu işlevlerle eşleme

Teknik dokümandaki zorunlu işlevlerin hangi FR'de karşılandığı:

| Zorunlu işlev | FR |
|---|---|
| Öğrenci profili ve yetkinlikleri | FR-01, FR-03, FR-12 |
| Yetkinlik/teknoloji sözlüğü | FR-02 |
| Firma/sektör profili | FR-04, FR-05 |
| Staj/pozisyon tanımı | FR-06 |
| Pozisyon yetkinlikleri ve düzeyleri | FR-07 |
| Öğrenci–sektör beklentisi karşılaştırması | FR-08 |
| Filtreleme | FR-09 |
| En az iki rapor | FR-10, FR-11 |
| CRUD | FR-01, 02, 04, 05, 06 |
| *(Ek kapsam)* Giriş ve rol bazlı yetki | FR-13, FR-14, NFR-07 |
| *(Ek kapsam)* Başvuru, danışman ataması, temsilci adı | FR-15, FR-16 |

## 5. Açık noktalar

- AC metinlerindeki "silme" davranışları (AC-02.3, AC-04.3) şema tasarımında (P2-06) netleşecek.
- Giriş/yetki ek kapsamdır, teknik dokümanda zorunlu değil. Zaman yetmezse FR-13/14 en son aşamada sadeleştirilebilir (örn. sadece giriş, yetki matrisi olmadan).
- Seviye ölçeği `03-veri-sozlugu.md` içindeki kararla uyumlu hale getirilecek.

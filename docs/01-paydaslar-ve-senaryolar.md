# 01 – Paydaşlar ve Kullanım Senaryoları

Proje 2 – Staj ve Sektör Yetkinlik Haritası · Grup 6
Durum: **Taslak** (ekip incelemesi bekliyor) · Hazırlayan: Sena (Analist)

Aşağıdaki kişiler **kurgusaldır**; gerçek kişilerle ilgisi yoktur.

## 1. Amaç

Sistem, öğrencilerin yetkinliklerini staj/pozisyonların beklediği yetkinliklerle karşılaştırır. Üç paydaş grubu sistemi kullanır: öğrenci, staj koordinatörü/danışman ve firma/sektör temsilcisi.

## 2. Personalar

### P1 – Elif (Öğrenci)
- **Rol:** Yazılım Geliştirme programında 3. sınıf öğrencisi
- **Hedef:** Staj başvurusundan önce hangi yetkinliklerinin yeterli, hangilerinin eksik olduğunu görmek
- **Sorun:** İlanlarda istenen teknolojileri kendi bildikleriyle tek tek elle karşılaştırıyor, hangi alanda gelişmesi gerektiğini bilmiyor
- **Teknik düzey:** Orta; web arayüzünü rahat kullanır

### P2 – Dr. Murat (Staj koordinatörü / danışman)
- **Rol:** Bölümde staj süreçlerini yürüten öğretim elemanı
- **Hedef:** Öğrencilerin hangi yetkinliklerde güçlü ya da eksik olduğunu toplu görmek, müfredat ve yönlendirme kararlarına dayanak yapmak
- **Sorun:** Öğrenci yetkinlikleri dağınık tutuluyor, sektör beklentisiyle karşılaştırma yapmak zor
- **Teknik düzey:** Düşük–orta; rapor ekranlarını kullanır, veri girmez

### P3 – Zeynep (Firma / sektör temsilcisi)
- **Rol:** Bir yazılım firmasında teknik ekip lideri, staj ilanlarını hazırlıyor
- **Hedef:** Staj pozisyonu için beklenen teknolojileri ve minimum düzeyleri tanımlamak
- **Sorun:** Beklentiler ilan metninde serbest yazı olarak geçiyor, standart ve karşılaştırılabilir değil
- **Teknik düzey:** Yüksek; yetkinlik adlarını ve seviyelerini kendisi belirler

## 3. Kullanıcı hikâyeleri

Her hikâye bir veya birkaç işlev kimliğine (FR) bağlıdır. FR'ler `02-gereksinimler.md` içinde tanımlıdır.

| No | Persona | Hikâye | İlgili FR |
|---|---|---|---|
| US-01 | Öğrenci | Bir öğrenci olarak profilimi oluşturmak ve güncellemek istiyorum, çünkü bilgilerimin sistemde doğru durmasını isterim. | FR-01 |
| US-02 | Öğrenci | Bir öğrenci olarak bildiğim yetkinlikleri seviyeleriyle eklemek ve güncellemek istiyorum, çünkü gelişimimi takip etmek isterim. | FR-03, FR-12 |
| US-03 | Öğrenci | Bir öğrenci olarak bir staj pozisyonunu seçip hangi yetkinliklerin eşleştiğini ve hangilerinin eksik olduğunu görmek istiyorum, çünkü neye çalışmam gerektiğini anlamak isterim. | FR-08 |
| US-04 | Öğrenci | Bir öğrenci olarak stajları teknoloji, sektör veya firmaya göre filtrelemek istiyorum, çünkü bana uygun ilanları hızlı bulmak isterim. | FR-09 |
| US-05 | Firma temsilcisi | Bir firma temsilcisi olarak firmamı ve faaliyet gösterdiği sektörleri kaydetmek istiyorum, çünkü staj ilanlarımın kime ait olduğu belli olsun. | FR-04, FR-05 |
| US-06 | Firma temsilcisi | Bir firma temsilcisi olarak bir staj pozisyonu açıp gereken yetkinlikleri ve minimum seviyelerini tanımlamak istiyorum, çünkü beklentimi standart biçimde ifade etmek isterim. | FR-06, FR-07 |
| US-07 | Danışman | Bir danışman olarak sektör ve pozisyonlarda en çok talep edilen yetkinlikleri görmek istiyorum, çünkü öğrencileri bu alanlara yönlendirmek isterim. | FR-10 |
| US-08 | Danışman | Bir danışman olarak öğrencilerin seçili bir sektör için hangi yetkinliklerde eksik olduğunu toplu görmek istiyorum, çünkü eğitim ve yönlendirme planı yapmak isterim. | FR-11 |
| US-09 | Danışman | Bir danışman olarak yetkinlik sözlüğünü yönetmek (ekleme, düzeltme, kaldırma) istiyorum, çünkü yetkinlik adları tutarlı olsun. | FR-02 |
| US-10 | Tüm roller | Bir kullanıcı olarak kendi hesabımla giriş yapıp çıkış yapmak istiyorum, çünkü verilerime sadece ben erişmek isterim. | FR-13 |
| US-11 | Öğrenci / Firma | Bir öğrenci (veya firma temsilcisi) olarak başkasının profilini ya da ilanını değiştirememek istiyorum, çünkü verilerimin güvende olduğunu bilmek isterim. | FR-14 |
| US-12 | Öğrenci | Bir öğrenci olarak açık bir staj ilanına başvurmak ve başvurumun durumunu (beklemede, kabul, red) görmek istiyorum, çünkü süreci takip etmek isterim. | FR-15 |
| US-13 | Firma temsilcisi | Bir firma temsilcisi olarak ilanıma gelen başvuruları kabul ya da red etmek istiyorum; kontenjanı aşmamak isterim. | FR-15, FR-06 |
| US-14 | Danışman | Bir danışman olarak yalnızca danışmanı olduğum öğrencileri ve başvurularını görmek istiyorum, çünkü diğer öğrencilerin verisi beni ilgilendirmez. | FR-14, FR-16 |
| US-15 | Firma temsilcisi | Bir firma temsilcisi olarak ilandaki her yetkinliği "zorunlu" ya da "tercih sebebi" olarak işaretlemek istiyorum, çünkü her şart aynı ağırlıkta değil. | FR-07 |

## 4. Kapsam notları

- Gerçek kişi verisi kullanılmaz, test verisi sentetiktir.
- Üç paydaşın her biri **tek bir ortak giriş sayfasından kendi hesabıyla giriş yapar** ve rolüne göre yetkilendirilir (öğrenci, danışman, firma temsilcisi). Teknik dokümanda zorunlu değil; ekip kararıyla eklenen ek kapsamdır. Parolalar düz metin saklanmaz, test hesapları sentetiktir. Ekip bu işi üstlenemeyeceğini görürse en son aşamada kapsamdan çıkarılabilir. (Karar: Sena, ekip onayı bekliyor.)
- Önceliklendirme (zorunlu / olursa iyi olur) ekip toplantısında netleştirilecek.

## 5. Açık sorular (ekip kararı)

1. Giriş/yetkilendirme → Karar: olsun, rol bazlı (bkz. Kapsam notları ve `02-gereksinimler.md`, FR-13/14). Ekip onayı bekliyor.
2. Yetkinlik düzeyi ölçeği: 1–5 mi, Başlangıç/Orta/İleri mi? (Öneri `03-veri-sozlugu.md` içinde.)
3. Bir öğrencinin yetkinlik seviyesinin geçmişi tutulacak mı? (Teknik dokümanda isteğe bağlı olarak geçiyor.)

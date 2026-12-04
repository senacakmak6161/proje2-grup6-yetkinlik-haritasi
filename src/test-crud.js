import assert from 'node:assert/strict';
import { pool } from './db.js';
import { firmaRepo, stajRepo, yetkinlikRepo } from './repositories.js';

async function expectError(fn, expectedCode, label) {
  let caught = null;
  try {
    await fn();
  } catch (err) {
    caught = err;
  }
  assert.ok(caught, `${label}: hata bekleniyordu ama hata fırlatılmadı.`);
  if (expectedCode) {
    assert.equal(caught.code, expectedCode, `${label}: beklenen kod ${expectedCode}, gelen ${caught.code}`);
  }
  console.log(`OK - ${label}: ${caught.message}`);
}

async function run() {
  const createdYetkinlik = await yetkinlikRepo.create({
    ad: 'TypeScript',
    kategori: 'Programlama dili',
    aciklama: 'Tip güvenli JS',
  });
  await yetkinlikRepo.update(createdYetkinlik.yetkinlik_id, {
    ad: 'TypeScript',
    kategori: 'Programlama dili',
    aciklama: 'Güncellendi',
  });
  await yetkinlikRepo.remove(createdYetkinlik.yetkinlik_id);
  console.log('OK - Yetkinlik CRUD');

  const firmalar = await firmaRepo.list();
  assert.ok(firmalar.length > 0, 'seed.sql yüklenmiş olmalı');
  const sektorIds = [...new Set(firmalar.flatMap((f) => f.sektor_ids))];
  assert.ok(sektorIds.length >= 2, 'seed.sql en az iki farklı sektör içermeli');

  const createdFirma = await firmaRepo.create({
    ad: 'Test Firma A.Ş.',
    sektor_ids: [sektorIds[0]],
    sehir: 'Trabzon',
    web_sitesi: 'https://test-firma.example',
  });
  await firmaRepo.update(createdFirma.firma_id, {
    ad: 'Test Firma A.Ş.',
    sektor_ids: [sektorIds[0], sektorIds[1]],
    sehir: 'İstanbul',
    web_sitesi: null,
  });
  const guncelFirma = await firmaRepo.getById(createdFirma.firma_id);
  assert.deepEqual(
    [...guncelFirma.sektor_ids].sort((a, b) => a - b),
    [sektorIds[0], sektorIds[1]].sort((a, b) => a - b),
    'Firma birden çok sektöre bağlanabilmeli'
  );
  console.log('OK - Firmaya birden çok sektör atama');

  await expectError(
    () => firmaRepo.create({ ad: 'Sektörsüz Firma', sektor_ids: [], sehir: null, web_sitesi: null }),
    'VALIDATION_ERROR',
    'Sektörsüz firma engeli'
  );
  await expectError(
    () => firmaRepo.create({ ad: 'Hayali Sektörlü Firma', sektor_ids: [999999], sehir: null, web_sitesi: null }),
    'FOREIGN_KEY_CONFLICT',
    'Olmayan sektör engeli'
  );
  assert.equal(
    (await firmaRepo.list()).some((f) => f.ad === 'Hayali Sektörlü Firma'),
    false,
    'Hatalı sektörle firma eklenmemeli (transaction geri alınmalı)'
  );

  const createdStaj = await stajRepo.create({
    firma_id: createdFirma.firma_id,
    baslik: 'Backend Stajyeri Test',
    aciklama: 'Test ilanı',
    durum: 'Açık',
  });
  await stajRepo.update(createdStaj.staj_id, {
    firma_id: createdFirma.firma_id,
    baslik: 'Backend Stajyeri Test',
    aciklama: 'Kapandı',
    durum: 'Kapalı',
  });

  await expectError(
    () => firmaRepo.remove(createdFirma.firma_id),
    'FOREIGN_KEY_CONFLICT',
    'Stajı olan firma silme engeli'
  );

  await stajRepo.remove(createdStaj.staj_id);
  await firmaRepo.remove(createdFirma.firma_id);
  console.log('OK - Firma ve Staj CRUD');

  await expectError(
    () => yetkinlikRepo.create({ ad: '', kategori: 'Araç' }),
    'VALIDATION_ERROR',
    'Boş yetkinlik adı doğrulaması'
  );
  await expectError(
    () => stajRepo.create({ firma_id: firmalar[0].firma_id, baslik: 'Hatalı', durum: 'Beklemede' }),
    'VALIDATION_ERROR',
    'Geçersiz staj durumu doğrulaması'
  );

  console.log('TÜM TESTLER BAŞARILI.');
}

run()
  .catch((err) => {
    console.error('TEST HATASI:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
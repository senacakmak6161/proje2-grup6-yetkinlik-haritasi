import { pool } from './db.js';
import { AppError, sektorAdSql, STAJ_TARIH_SQL } from './repositories.js';
import { ValidationError, validateId } from './validate.js';

function requireString(val, fieldName, maxLen) {
  if (typeof val !== 'string' || val.trim().length === 0) {
    throw new ValidationError(`${fieldName} zorunludur ve boş bırakılamaz.`);
  }
  const trimmed = val.trim();
  if (maxLen && trimmed.length > maxLen) {
    throw new ValidationError(`${fieldName} en fazla ${maxLen} karakter olabilir.`);
  }
  return trimmed;
}

function optionalString(val, fieldName, maxLen) {
  if (val === undefined || val === null || val === '') return null;
  if (typeof val !== 'string') {
    throw new ValidationError(`${fieldName} metin olmalıdır.`);
  }
  const trimmed = val.trim();
  if (maxLen && trimmed.length > maxLen) {
    throw new ValidationError(`${fieldName} en fazla ${maxLen} karakter olabilir.`);
  }
  return trimmed || null;
}

function requireIntInRange(val, fieldName, min, max) {
  if (typeof val === 'boolean' || val === null || val === undefined || val === '') {
    throw new ValidationError(`${fieldName} ${min} ile ${max} arasında bir tam sayı olmalıdır.`);
  }
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new ValidationError(`${fieldName} ${min} ile ${max} arasında bir tam sayı olmalıdır.`);
  }
  return num;
}

function optionalId(val, fieldName) {
  if (val === undefined || val === null || val === '') return null;
  return validateId(val, fieldName);
}

function mapPgError(err, entityLabel) {
  if (err instanceof ValidationError || err instanceof AppError) {
    return err;
  }
  switch (err.code) {
    case '23505':
      return new AppError(`${entityLabel}: bu kayıt zaten mevcut (benzersiz alan çakışması).`, 'DUPLICATE_RECORD', 409);
    case '23001':
    case '23503':
      return new AppError(
        `${entityLabel}: ilişkili kayıt bulunamadı veya bağlı kayıtlar olduğu için işlem engellendi.`,
        'FOREIGN_KEY_CONFLICT',
        409
      );
    case '22P02':
      return new AppError(`${entityLabel}: geçersiz veri türü veya biçimi.`, 'INVALID_INPUT', 400);
    case '23502':
      return new AppError(`${entityLabel}: zorunlu alan boş bırakılamaz.`, 'NOT_NULL_VIOLATION', 400);
    case '23514':
      return new AppError(`${entityLabel}: değer kısıt kuralına uymuyor.`, 'CHECK_VIOLATION', 400);
    default:
      return new AppError(`${entityLabel}: veri tabanı işlemi sırasında hata oluştu.`, 'DB_ERROR', 500);
  }
}

export const sektorRepo = {
  async list() {
    try {
      const { rows } = await pool.query(
        `SELECT s.sektor_id, s.ad, s.aciklama, COUNT(fs.firma_id)::int AS firma_sayisi
         FROM sektor s
         LEFT JOIN firma_sektor fs ON fs.sektor_id = s.sektor_id
         GROUP BY s.sektor_id, s.ad, s.aciklama
         ORDER BY s.sektor_id ASC`
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Sektör listeleme');
    }
  },

  async getById(id) {
    try {
      const validId = validateId(id, 'sektor_id');
      const { rows } = await pool.query(
        `SELECT sektor_id, ad, aciklama FROM sektor WHERE sektor_id = $1`,
        [validId]
      );
      return rows[0] || null;
    } catch (err) {
      throw mapPgError(err, 'Sektör');
    }
  },

  async create(input) {
    try {
      const ad = requireString(input?.ad, 'Sektör adı', 100);
      const aciklama = optionalString(input?.aciklama, 'Açıklama', 500);
      const { rows } = await pool.query(
        `INSERT INTO sektor (ad, aciklama) VALUES ($1, $2) RETURNING sektor_id, ad, aciklama`,
        [ad, aciklama]
      );
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Sektör');
    }
  },

  async update(id, input) {
    try {
      const validId = validateId(id, 'sektor_id');
      const ad = requireString(input?.ad, 'Sektör adı', 100);
      const aciklama = optionalString(input?.aciklama, 'Açıklama', 500);
      const { rows } = await pool.query(
        `UPDATE sektor SET ad = $1, aciklama = $2 WHERE sektor_id = $3 RETURNING sektor_id, ad, aciklama`,
        [ad, aciklama, validId]
      );
      if (!rows[0]) {
        throw new AppError('Güncellenecek sektör bulunamadı.', 'NOT_FOUND', 404);
      }
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Sektör güncelleme');
    }
  },

  async remove(id) {
    try {
      const validId = validateId(id, 'sektor_id');
      const { rows } = await pool.query(
        `DELETE FROM sektor WHERE sektor_id = $1 RETURNING sektor_id`,
        [validId]
      );
      if (!rows[0]) {
        throw new AppError('Silinecek sektör bulunamadı.', 'NOT_FOUND', 404);
      }
      return { deleted: true, sektor_id: rows[0].sektor_id };
    } catch (err) {
      throw mapPgError(err, 'Sektör silme');
    }
  },
};

// Danışman kapsamı: danisman_id verilirse yalnızca o danışmana bağlı öğrenciler döner.
function danismanFilter(danisman_id, params, alias = 'o') {
  if (danisman_id === undefined || danisman_id === null || danisman_id === '') return null;
  params.push(validateId(danisman_id, 'danisman_id'));
  return `${alias}.danisman_id = $${params.length}`;
}

export const danismanRepo = {
  async list() {
    try {
      const { rows } = await pool.query(
        `SELECT d.danisman_id, d.ad, d.soyad, d.eposta, d.unvan, d.bolum,
                COUNT(o.ogrenci_id)::int AS ogrenci_sayisi
         FROM danisman d
         LEFT JOIN ogrenci o ON o.danisman_id = d.danisman_id
         GROUP BY d.danisman_id
         ORDER BY d.soyad ASC, d.ad ASC`
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Danışman listeleme');
    }
  },

  async getById(id) {
    try {
      const validId = validateId(id, 'danisman_id');
      const { rows } = await pool.query(
        `SELECT danisman_id, ad, soyad, eposta, unvan, bolum FROM danisman WHERE danisman_id = $1`,
        [validId]
      );
      return rows[0] || null;
    } catch (err) {
      throw mapPgError(err, 'Danışman');
    }
  },
};

export const ogrenciRepo = {
  async list({ danisman_id } = {}) {
    try {
      const params = [];
      const cond = danismanFilter(danisman_id, params);
      const { rows } = await pool.query(
        `SELECT o.ogrenci_id, o.ad, o.soyad, o.eposta, o.bolum, o.sinif, o.danisman_id,
                COUNT(oy.yetkinlik_id)::int AS yetkinlik_sayisi
         FROM ogrenci o
         LEFT JOIN ogrenci_yetkinlik oy ON oy.ogrenci_id = o.ogrenci_id
         ${cond ? `WHERE ${cond}` : ''}
         GROUP BY o.ogrenci_id, o.ad, o.soyad, o.eposta, o.bolum, o.sinif, o.danisman_id
         ORDER BY o.ogrenci_id ASC`,
        params
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Öğrenci listeleme');
    }
  },

  async getById(id) {
    try {
      const validId = validateId(id, 'ogrenci_id');
      const { rows } = await pool.query(
        `SELECT o.ogrenci_id, o.ad, o.soyad, o.eposta, o.bolum, o.sinif, o.danisman_id,
                CASE WHEN d.danisman_id IS NULL THEN NULL
                     ELSE CONCAT_WS(' ', d.unvan, d.ad, d.soyad) END AS danisman_ad
         FROM ogrenci o
         LEFT JOIN danisman d ON d.danisman_id = o.danisman_id
         WHERE o.ogrenci_id = $1`,
        [validId]
      );
      return rows[0] || null;
    } catch (err) {
      throw mapPgError(err, 'Öğrenci');
    }
  },

  async create(input) {
    try {
      const ad = requireString(input?.ad, 'Ad', 100);
      const soyad = requireString(input?.soyad, 'Soyad', 100);
      const eposta = requireString(input?.eposta, 'E-posta', 255);
      const bolum = requireString(input?.bolum, 'Bölüm', 150);
      const sinif = requireIntInRange(input?.sinif, 'Sınıf', 1, 4);
      const danismanId = optionalId(input?.danisman_id, 'danisman_id');
      const { rows } = await pool.query(
        `INSERT INTO ogrenci (ad, soyad, eposta, bolum, sinif, danisman_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ogrenci_id, ad, soyad, eposta, bolum, sinif, danisman_id`,
        [ad, soyad, eposta, bolum, sinif, danismanId]
      );
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Öğrenci');
    }
  },

  async update(id, input) {
    const validId = validateId(id, 'ogrenci_id');
    const ad = requireString(input?.ad, 'Ad', 100);
    const soyad = requireString(input?.soyad, 'Soyad', 100);
    const eposta = requireString(input?.eposta, 'E-posta', 255).toLowerCase();
    const bolum = requireString(input?.bolum, 'Bölüm', 150);
    const sinif = requireIntInRange(input?.sinif, 'Sınıf', 1, 4);
    const danismanId = optionalId(input?.danisman_id, 'danisman_id');

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        `UPDATE ogrenci
         SET ad = $1, soyad = $2, eposta = $3, bolum = $4, sinif = $5, danisman_id = $6
         WHERE ogrenci_id = $7
         RETURNING ogrenci_id, ad, soyad, eposta, bolum, sinif, danisman_id`,
        [ad, soyad, eposta, bolum, sinif, danismanId, validId]
      );
      if (!rows[0]) {
        throw new AppError('Güncellenecek öğrenci bulunamadı.', 'NOT_FOUND', 404);
      }
      await client.query(
        `UPDATE kullanici SET eposta = $1 WHERE ogrenci_id = $2`,
        [eposta, validId]
      );
      await client.query('COMMIT');
      return rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw mapPgError(err, 'Öğrenci güncelleme');
    } finally {
      client.release();
    }
  },

  async remove(id) {
    try {
      const validId = validateId(id, 'ogrenci_id');
      const { rows } = await pool.query(
        `DELETE FROM ogrenci WHERE ogrenci_id = $1 RETURNING ogrenci_id`,
        [validId]
      );
      if (!rows[0]) {
        throw new AppError('Silinecek öğrenci bulunamadı.', 'NOT_FOUND', 404);
      }
      return { deleted: true, ogrenci_id: rows[0].ogrenci_id };
    } catch (err) {
      throw mapPgError(err, 'Öğrenci silme');
    }
  },

  async listYetkinlikler(ogrenciId) {
    try {
      const validId = validateId(ogrenciId, 'ogrenci_id');
      const { rows } = await pool.query(
        `SELECT oy.ogrenci_id, oy.yetkinlik_id, y.ad AS yetkinlik_ad, y.kategori, oy.seviye
         FROM ogrenci_yetkinlik oy
         JOIN yetkinlik y ON y.yetkinlik_id = oy.yetkinlik_id
         WHERE oy.ogrenci_id = $1
         ORDER BY y.ad ASC`,
        [validId]
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Öğrenci yetkinlik listeleme');
    }
  },

  async addYetkinlik(ogrenciId, yetkinlikId, seviye) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const yid = validateId(yetkinlikId, 'yetkinlik_id');
      const lvl = requireIntInRange(seviye, 'Seviye', 1, 5);
      const { rows } = await pool.query(
        `INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, seviye)
         VALUES ($1, $2, $3)
         RETURNING ogrenci_id, yetkinlik_id, seviye`,
        [oid, yid, lvl]
      );
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Öğrenci yetkinlik atama');
    }
  },

  async updateYetkinlik(ogrenciId, yetkinlikId, seviye) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const yid = validateId(yetkinlikId, 'yetkinlik_id');
      const lvl = requireIntInRange(seviye, 'Seviye', 1, 5);
      const { rows } = await pool.query(
        `UPDATE ogrenci_yetkinlik
         SET seviye = $1
         WHERE ogrenci_id = $2 AND yetkinlik_id = $3
         RETURNING ogrenci_id, yetkinlik_id, seviye`,
        [lvl, oid, yid]
      );
      if (!rows[0]) {
        throw new AppError('Güncellenecek yetkinlik ataması bulunamadı.', 'NOT_FOUND', 404);
      }
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Öğrenci yetkinlik güncelleme');
    }
  },

  async removeYetkinlik(ogrenciId, yetkinlikId) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const yid = validateId(yetkinlikId, 'yetkinlik_id');
      const { rows } = await pool.query(
        `DELETE FROM ogrenci_yetkinlik
         WHERE ogrenci_id = $1 AND yetkinlik_id = $2
         RETURNING ogrenci_id, yetkinlik_id`,
        [oid, yid]
      );
      if (!rows[0]) {
        throw new AppError('Kaldırılacak yetkinlik ataması bulunamadı.', 'NOT_FOUND', 404);
      }
      return { deleted: true };
    } catch (err) {
      throw mapPgError(err, 'Öğrenci yetkinlik kaldırma');
    }
  },
};

export const stajYetkinlikRepo = {
  async getStajDetail(stajId) {
    try {
      const validId = validateId(stajId, 'staj_id');
      const { rows } = await pool.query(
        `SELECT st.staj_id, st.firma_id, f.ad AS firma_ad, ${sektorAdSql('st.firma_id')} AS sektor_ad,
                st.baslik, st.aciklama, st.durum,
                ${STAJ_TARIH_SQL},
                (st.son_basvuru_tarihi IS NOT NULL AND st.son_basvuru_tarihi < CURRENT_DATE) AS suresi_doldu,
                (SELECT COUNT(*)::int FROM basvuru b WHERE b.staj_id = st.staj_id) AS basvuru_sayisi,
                (SELECT COUNT(*)::int FROM basvuru b WHERE b.staj_id = st.staj_id AND b.durum = 'Kabul') AS kabul_sayisi
         FROM staj st
         JOIN firma f ON f.firma_id = st.firma_id
         WHERE st.staj_id = $1`,
        [validId]
      );
      return rows[0] || null;
    } catch (err) {
      throw mapPgError(err, 'Staj detayı');
    }
  },

  async listByStaj(stajId) {
    try {
      const validId = validateId(stajId, 'staj_id');
      const { rows } = await pool.query(
        `SELECT sy.staj_id, sy.yetkinlik_id, y.ad AS yetkinlik_ad, y.kategori, sy.min_seviye, sy.zorunlu
         FROM staj_yetkinlik sy
         JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
         WHERE sy.staj_id = $1
         ORDER BY sy.zorunlu DESC, y.ad ASC`,
        [validId]
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Staj yetkinlik listeleme');
    }
  },

  async add(stajId, yetkinlikId, minSeviye, zorunlu = true) {
    try {
      const sid = validateId(stajId, 'staj_id');
      const yid = validateId(yetkinlikId, 'yetkinlik_id');
      const lvl = requireIntInRange(minSeviye, 'Minimum seviye', 1, 5);
      const { rows } = await pool.query(
        `INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_seviye, zorunlu)
         VALUES ($1, $2, $3, $4)
         RETURNING staj_id, yetkinlik_id, min_seviye, zorunlu`,
        [sid, yid, lvl, Boolean(zorunlu)]
      );
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Staj yetkinlik ekleme');
    }
  },

  async update(stajId, yetkinlikId, minSeviye, zorunlu = true) {
    try {
      const sid = validateId(stajId, 'staj_id');
      const yid = validateId(yetkinlikId, 'yetkinlik_id');
      const lvl = requireIntInRange(minSeviye, 'Minimum seviye', 1, 5);
      const { rows } = await pool.query(
        `UPDATE staj_yetkinlik
         SET min_seviye = $1, zorunlu = $2
         WHERE staj_id = $3 AND yetkinlik_id = $4
         RETURNING staj_id, yetkinlik_id, min_seviye, zorunlu`,
        [lvl, Boolean(zorunlu), sid, yid]
      );
      if (!rows[0]) {
        throw new AppError('Güncellenecek pozisyon yetkinliği bulunamadı.', 'NOT_FOUND', 404);
      }
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Staj yetkinlik güncelleme');
    }
  },

  async remove(stajId, yetkinlikId) {
    try {
      const sid = validateId(stajId, 'staj_id');
      const yid = validateId(yetkinlikId, 'yetkinlik_id');
      const { rows } = await pool.query(
        `DELETE FROM staj_yetkinlik
         WHERE staj_id = $1 AND yetkinlik_id = $2
         RETURNING staj_id, yetkinlik_id`,
        [sid, yid]
      );
      if (!rows[0]) {
        throw new AppError('Kaldırılacak pozisyon yetkinliği bulunamadı.', 'NOT_FOUND', 404);
      }
      return { deleted: true };
    } catch (err) {
      throw mapPgError(err, 'Staj yetkinlik kaldırma');
    }
  },
};

export const karsilastirmaRepo = {
  async compare(ogrenciId, stajId) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const sid = validateId(stajId, 'staj_id');

      const [ogrenci, staj] = await Promise.all([
        ogrenciRepo.getById(oid),
        stajYetkinlikRepo.getStajDetail(sid),
      ]);

      if (!ogrenci) {
        throw new AppError('Seçilen öğrenci bulunamadı.', 'NOT_FOUND', 404);
      }
      if (!staj) {
        throw new AppError('Seçilen staj pozisyonu bulunamadı.', 'NOT_FOUND', 404);
      }

      const { rows } = await pool.query(
        `SELECT y.yetkinlik_id,
                y.ad AS yetkinlik_ad,
                y.kategori,
                sy.min_seviye,
                sy.zorunlu,
                oy.seviye AS ogrenci_seviye
         FROM staj_yetkinlik sy
         JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
         LEFT JOIN ogrenci_yetkinlik oy
                ON oy.yetkinlik_id = sy.yetkinlik_id
               AND oy.ogrenci_id = $1
         WHERE sy.staj_id = $2
         ORDER BY sy.zorunlu DESC, y.ad ASC`,
        [oid, sid]
      );

      const karsilanan = [];
      const eksik = [];

      for (const row of rows) {
        if (row.ogrenci_seviye !== null && row.ogrenci_seviye >= row.min_seviye) {
          karsilanan.push(row);
        } else {
          eksik.push({
            ...row,
            fark: row.min_seviye - (row.ogrenci_seviye ?? 0),
          });
        }
      }

      const toplam = rows.length;
      const uyumYuzdesi = toplam > 0 ? Math.round((karsilanan.length / toplam) * 100) : null;
      // Zorunlu şartlardan biri eksikse öğrenci ilana henüz uygun sayılmaz;
      // tercih (zorunlu olmayan) eksikleri yalnızca bilgi amaçlıdır.
      const zorunluEksik = eksik.filter((r) => r.zorunlu).length;
      const tercihEksik = eksik.length - zorunluEksik;

      return {
        ogrenci,
        staj,
        toplam,
        karsilanan,
        eksik,
        uyumYuzdesi,
        zorunluEksik,
        tercihEksik,
        zorunlulariKarsiliyor: zorunluEksik === 0,
      };
    } catch (err) {
      throw mapPgError(err, 'Yetkinlik karşılaştırma');
    }
  },
};

export const stajFilterRepo = {
  async listFiltered({ yetkinlik_id, sektor_id, firma_id, min_seviye, durum } = {}) {
    try {
      const conditions = [];
      const params = [];

      if (sektor_id) {
        const sid = validateId(sektor_id, 'sektor_id');
        params.push(sid);
        conditions.push(
          `EXISTS (SELECT 1 FROM firma_sektor fsx WHERE fsx.firma_id = st.firma_id AND fsx.sektor_id = $${params.length})`
        );
      }

      if (firma_id) {
        const fid = validateId(firma_id, 'firma_id');
        params.push(fid);
        conditions.push(`st.firma_id = $${params.length}`);
      }

      if (durum === 'Açık' || durum === 'Kapalı') {
        params.push(durum);
        conditions.push(`st.durum = $${params.length}`);
      }

      if (yetkinlik_id || min_seviye) {
        const subConds = ['sy.staj_id = st.staj_id'];
        if (yetkinlik_id) {
          const yid = validateId(yetkinlik_id, 'yetkinlik_id');
          params.push(yid);
          subConds.push(`sy.yetkinlik_id = $${params.length}`);
        }
        if (min_seviye) {
          const lvl = requireIntInRange(min_seviye, 'Minimum seviye', 1, 5);
          params.push(lvl);
          subConds.push(`sy.min_seviye >= $${params.length}`);
        }
        conditions.push(`EXISTS (SELECT 1 FROM staj_yetkinlik sy WHERE ${subConds.join(' AND ')})`);
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const { rows } = await pool.query(
        `SELECT st.staj_id, st.firma_id, f.ad AS firma_ad, ${sektorAdSql('st.firma_id')} AS sektor_ad,
                st.baslik, st.aciklama, st.durum,
                ${STAJ_TARIH_SQL},
                (st.son_basvuru_tarihi IS NOT NULL AND st.son_basvuru_tarihi < CURRENT_DATE) AS suresi_doldu,
                COALESCE(
                  STRING_AGG(y.ad || ' (' || sy2.min_seviye || CASE WHEN sy2.zorunlu THEN '' ELSE ', tercih' END || ')',
                             ', ' ORDER BY y.ad),
                  ''
                ) AS yetkinlik_ozeti
         FROM staj st
         JOIN firma f ON f.firma_id = st.firma_id
         LEFT JOIN staj_yetkinlik sy2 ON sy2.staj_id = st.staj_id
         LEFT JOIN yetkinlik y ON y.yetkinlik_id = sy2.yetkinlik_id
         ${whereSql}
         GROUP BY st.staj_id, st.firma_id, f.ad, st.baslik, st.aciklama, st.durum
         ORDER BY st.staj_id ASC`,
        params
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Staj filtreleme');
    }
  },
};

export const raporRepo = {
  async enCokTalepEdilenYetkinlikler({ sektor_id } = {}) {
    try {
      const params = [];
      let whereSql = '';
      if (sektor_id) {
        const sid = validateId(sektor_id, 'sektor_id');
        params.push(sid);
        whereSql = `WHERE EXISTS (SELECT 1 FROM firma_sektor fsx WHERE fsx.firma_id = f.firma_id AND fsx.sektor_id = $1)`;
      }

      const { rows } = await pool.query(
        `SELECT y.yetkinlik_id,
                y.ad AS yetkinlik_ad,
                y.kategori,
                COUNT(DISTINCT sy.staj_id)::int AS pozisyon_sayisi,
                ROUND(AVG(sy.min_seviye)::numeric, 1) AS ortalama_min_seviye
         FROM staj_yetkinlik sy
         JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
         JOIN staj st ON st.staj_id = sy.staj_id
         JOIN firma f ON f.firma_id = st.firma_id
         ${whereSql}
         GROUP BY y.yetkinlik_id, y.ad, y.kategori
         ORDER BY pozisyon_sayisi DESC, ortalama_min_seviye DESC, y.ad ASC`,
        params
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'En çok talep edilen yetkinlikler raporu');
    }
  },

  async ogrenciYetkinlikBosluklari({ sektor_id, staj_id, danisman_id } = {}) {
    try {
      const params = [];
      const conds = [];

      if (sektor_id) {
        const sid = validateId(sektor_id, 'sektor_id');
        params.push(sid);
        conds.push(
          `EXISTS (SELECT 1 FROM firma_sektor fsx WHERE fsx.firma_id = f.firma_id AND fsx.sektor_id = $${params.length})`
        );
      }
      if (staj_id) {
        const stid = validateId(staj_id, 'staj_id');
        params.push(stid);
        conds.push(`st.staj_id = $${params.length}`);
      }

      const whereSql = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
      const ogrCond = danismanFilter(danisman_id, params);
      const ogrWhere = ogrCond ? `WHERE ${ogrCond}` : '';

      const { rows: yetkinlikBosluklari } = await pool.query(
        `WITH gerekli AS (
           SELECT sy.yetkinlik_id, MAX(sy.min_seviye) AS hedef_seviye
           FROM staj_yetkinlik sy
           JOIN staj st ON st.staj_id = sy.staj_id
           JOIN firma f ON f.firma_id = st.firma_id
           ${whereSql}
           GROUP BY sy.yetkinlik_id
         )
         SELECT y.yetkinlik_id,
                y.ad AS yetkinlik_ad,
                y.kategori,
                g.hedef_seviye,
                COUNT(o.ogrenci_id) FILTER (
                  WHERE oy.seviye IS NULL OR oy.seviye < g.hedef_seviye
                )::int AS eksik_ogrenci_sayisi,
                COUNT(o.ogrenci_id)::int AS toplam_ogrenci
         FROM gerekli g
         JOIN yetkinlik y ON y.yetkinlik_id = g.yetkinlik_id
         CROSS JOIN (SELECT * FROM ogrenci o ${ogrWhere}) o
         LEFT JOIN ogrenci_yetkinlik oy
                ON oy.ogrenci_id = o.ogrenci_id
               AND oy.yetkinlik_id = g.yetkinlik_id
         GROUP BY y.yetkinlik_id, y.ad, y.kategori, g.hedef_seviye
         ORDER BY eksik_ogrenci_sayisi DESC, y.ad ASC`,
        params
      );

      const { rows: ikiVeyaFazlaEksikOgrenciler } = await pool.query(
        `WITH gerekli AS (
           SELECT sy.yetkinlik_id, MAX(sy.min_seviye) AS hedef_seviye
           FROM staj_yetkinlik sy
           JOIN staj st ON st.staj_id = sy.staj_id
           JOIN firma f ON f.firma_id = st.firma_id
           ${whereSql}
           GROUP BY sy.yetkinlik_id
         )
         SELECT o.ogrenci_id,
                o.ad,
                o.soyad,
                o.bolum,
                o.sinif,
                COUNT(g.yetkinlik_id)::int AS eksik_sayisi,
                STRING_AGG(y.ad || ' (hedef ' || g.hedef_seviye || ')', ', ' ORDER BY y.ad) AS eksik_yetkinlikler
         FROM ogrenci o
         CROSS JOIN gerekli g
         JOIN yetkinlik y ON y.yetkinlik_id = g.yetkinlik_id
         LEFT JOIN ogrenci_yetkinlik oy
                ON oy.ogrenci_id = o.ogrenci_id
               AND oy.yetkinlik_id = g.yetkinlik_id
         WHERE (oy.seviye IS NULL OR oy.seviye < g.hedef_seviye)
               ${ogrCond ? `AND ${ogrCond}` : ''}
         GROUP BY o.ogrenci_id, o.ad, o.soyad, o.bolum, o.sinif
         HAVING COUNT(g.yetkinlik_id) >= 2
         ORDER BY eksik_sayisi DESC, o.ogrenci_id ASC`,
        params
      );

      return {
        yetkinlikBosluklari,
        ikiVeyaFazlaEksikOgrenciler,
      };
    } catch (err) {
      throw mapPgError(err, 'Öğrenci yetkinlik boşlukları raporu');
    }
  },
};

export const dashboardRepo = {
  async listYetkinlikWithUsage({ q, kategori } = {}) {
    try {
      const conds = [];
      const params = [];

      if (q && q.trim()) {
        params.push(`%${q.trim()}%`);
        conds.push(`(y.ad ILIKE $${params.length} OR COALESCE(y.aciklama, '') ILIKE $${params.length})`);
      }
      if (kategori && kategori.trim()) {
        params.push(kategori.trim());
        conds.push(`y.kategori = $${params.length}`);
      }

      const whereSql = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
      const { rows } = await pool.query(
        `SELECT y.yetkinlik_id,
                y.ad,
                y.kategori,
                y.aciklama,
                COUNT(DISTINCT oy.ogrenci_id)::int AS ogrenci_sayisi,
                COUNT(DISTINCT sy.staj_id)::int AS staj_sayisi
         FROM yetkinlik y
         LEFT JOIN ogrenci_yetkinlik oy ON oy.yetkinlik_id = y.yetkinlik_id
         LEFT JOIN staj_yetkinlik sy ON sy.yetkinlik_id = y.yetkinlik_id
         ${whereSql}
         GROUP BY y.yetkinlik_id, y.ad, y.kategori, y.aciklama
         ORDER BY y.yetkinlik_id ASC`,
        params
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Yetkinlik arama');
    }
  },

  async listYetkinlikKategorileri() {
    const { rows } = await pool.query(
      `SELECT DISTINCT kategori FROM yetkinlik ORDER BY kategori ASC`
    );
    return rows.map((r) => r.kategori);
  },

  async listOgrenciFiltered({ q, sinif, danisman_id } = {}) {
    try {
      const conds = [];
      const params = [];
      const dCond = danismanFilter(danisman_id, params);
      if (dCond) conds.push(dCond);

      if (q && q.trim()) {
        params.push(`%${q.trim()}%`);
        conds.push(
          `(o.ad ILIKE $${params.length} OR o.soyad ILIKE $${params.length} OR o.bolum ILIKE $${params.length} OR o.eposta ILIKE $${params.length})`
        );
      }
      if (sinif) {
        const s = requireIntInRange(sinif, 'Sınıf', 1, 4);
        params.push(s);
        conds.push(`o.sinif = $${params.length}`);
      }

      const whereSql = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
      const { rows } = await pool.query(
        `SELECT o.ogrenci_id,
                o.ad,
                o.soyad,
                o.eposta,
                o.bolum,
                o.sinif,
                COUNT(oy.yetkinlik_id)::int AS yetkinlik_sayisi,
                COALESCE(
                  STRING_AGG(y.ad || ' (' || oy.seviye || ')', ', ' ORDER BY oy.seviye DESC, y.ad ASC),
                  ''
                ) AS yetkinlik_ozeti
         FROM ogrenci o
         LEFT JOIN ogrenci_yetkinlik oy ON oy.ogrenci_id = o.ogrenci_id
         LEFT JOIN yetkinlik y ON y.yetkinlik_id = oy.yetkinlik_id
         ${whereSql}
         GROUP BY o.ogrenci_id, o.ad, o.soyad, o.eposta, o.bolum, o.sinif
         ORDER BY o.ogrenci_id ASC`,
        params
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Öğrenci listeleme');
    }
  },

  async getStudentBestMatches(ogrenciId) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const { rows } = await pool.query(
        `SELECT st.staj_id,
                st.baslik,
                f.ad AS firma_ad,
                st.durum,
                COUNT(sy.yetkinlik_id)::int AS toplam_sart,
                COUNT(sy.yetkinlik_id) FILTER (
                  WHERE oy.seviye IS NOT NULL AND oy.seviye >= sy.min_seviye
                )::int AS karsilanan_sart
         FROM staj st
         JOIN firma f ON f.firma_id = st.firma_id
         LEFT JOIN staj_yetkinlik sy ON sy.staj_id = st.staj_id
         LEFT JOIN ogrenci_yetkinlik oy
                ON oy.yetkinlik_id = sy.yetkinlik_id
               AND oy.ogrenci_id = $1
         WHERE st.durum = 'Açık'
         GROUP BY st.staj_id, st.baslik, f.ad, st.durum
         ORDER BY
           CASE WHEN COUNT(sy.yetkinlik_id) = 0 THEN -1
                ELSE (COUNT(sy.yetkinlik_id) FILTER (WHERE oy.seviye IS NOT NULL AND oy.seviye >= sy.min_seviye)::float / COUNT(sy.yetkinlik_id))
           END DESC,
           st.staj_id ASC`,
        [oid]
      );
      return rows.map((r) => ({
        ...r,
        uyum_yuzdesi: r.toplam_sart > 0 ? Math.round((r.karsilanan_sart / r.toplam_sart) * 100) : null,
      }));
    } catch (err) {
      throw mapPgError(err, 'Staj uyumluluk özeti');
    }
  },

  async getFirmaStajSummary(firmaId) {
    try {
      const fid = validateId(firmaId, 'firma_id');
      const { rows } = await pool.query(
        `SELECT st.staj_id,
                st.baslik,
                st.durum,
                COUNT(DISTINCT sy.yetkinlik_id)::int AS yetkinlik_sayisi,
                COALESCE(
                  STRING_AGG(DISTINCT y.ad, ', ' ORDER BY y.ad),
                  ''
                ) AS yetkinlik_listesi
         FROM staj st
         LEFT JOIN staj_yetkinlik sy ON sy.staj_id = st.staj_id
         LEFT JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
         WHERE st.firma_id = $1
         GROUP BY st.staj_id, st.baslik, st.durum
         ORDER BY st.staj_id ASC`,
        [fid]
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Firma staj özeti');
    }
  },

  async getFirmaDetail(firmaId) {
    try {
      const fid = validateId(firmaId, 'firma_id');
      const { rows: firmaRows } = await pool.query(
        `SELECT f.firma_id, f.ad, f.sehir, f.web_sitesi,
                ${sektorAdSql('f.firma_id')} AS sektor_ad,
                COALESCE((SELECT JSON_AGG(JSON_BUILD_OBJECT('sektor_id', s.sektor_id, 'ad', s.ad, 'aciklama', s.aciklama)
                                          ORDER BY s.ad)
                          FROM firma_sektor fs JOIN sektor s ON s.sektor_id = fs.sektor_id
                          WHERE fs.firma_id = f.firma_id), '[]'::json) AS sektorler
         FROM firma f
         WHERE f.firma_id = $1`,
        [fid]
      );
      const firma = firmaRows[0];
      if (!firma) return null;

      const [{ rows: stajlar }, { rows: yetkinlikler }, { rows: temsilciler }] = await Promise.all([
        pool.query(
          `SELECT st.staj_id, st.baslik, st.aciklama, st.durum, st.kontenjan,
                  TO_CHAR(st.son_basvuru_tarihi, 'YYYY-MM-DD') AS son_basvuru_tarihi,
                  COALESCE(
                    STRING_AGG(y.ad || ' (' || sy.min_seviye || ')', ', ' ORDER BY y.ad),
                    ''
                  ) AS yetkinlik_ozeti
           FROM staj st
           LEFT JOIN staj_yetkinlik sy ON sy.staj_id = st.staj_id
           LEFT JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
           WHERE st.firma_id = $1
           GROUP BY st.staj_id, st.baslik, st.aciklama, st.durum, st.kontenjan, st.son_basvuru_tarihi
           ORDER BY st.staj_id ASC`,
          [fid]
        ),
        pool.query(
          `SELECT y.yetkinlik_id, y.ad AS yetkinlik_ad, y.kategori,
                  COUNT(DISTINCT sy.staj_id)::int AS ilan_sayisi,
                  MAX(sy.min_seviye)::int AS max_min_seviye
           FROM staj st
           JOIN staj_yetkinlik sy ON sy.staj_id = st.staj_id
           JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
           WHERE st.firma_id = $1
           GROUP BY y.yetkinlik_id, y.ad, y.kategori
           ORDER BY ilan_sayisi DESC, max_min_seviye DESC, y.ad ASC`,
          [fid]
        ),
        // Temsilcilerin yalnızca adı gösterilir; e-posta ve parola bilgisi döndürülmez.
        pool.query(
          `SELECT ad_soyad FROM kullanici
           WHERE rol = 'firma' AND firma_id = $1
           ORDER BY ad_soyad ASC`,
          [fid]
        ),
      ]);

      return { firma, stajlar, yetkinlikler, temsilciler: temsilciler.map((t) => t.ad_soyad) };
    } catch (err) {
      throw mapPgError(err, 'Firma detay');
    }
  },

  async getStajMatchingStudents(stajId, { danisman_id } = {}) {
    try {
      const sid = validateId(stajId, 'staj_id');
      const params = [sid];
      const dCond = danismanFilter(danisman_id, params);
      const { rows } = await pool.query(
        `WITH req AS (
           SELECT sy.yetkinlik_id, y.ad AS yetkinlik_ad, sy.min_seviye, sy.zorunlu
           FROM staj_yetkinlik sy
           JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
           WHERE sy.staj_id = $1
         )
         SELECT o.ogrenci_id,
                o.ad,
                o.soyad,
                o.bolum,
                o.sinif,
                COUNT(req.yetkinlik_id)::int AS toplam_sart,
                COUNT(req.yetkinlik_id) FILTER (
                  WHERE oy.seviye IS NOT NULL AND oy.seviye >= req.min_seviye
                )::int AS karsilanan_sart,
                COUNT(req.yetkinlik_id) FILTER (
                  WHERE req.zorunlu AND (oy.seviye IS NULL OR oy.seviye < req.min_seviye)
                )::int AS zorunlu_eksik,
                COALESCE(
                  STRING_AGG(
                    CASE WHEN oy.seviye IS NULL OR oy.seviye < req.min_seviye
                         THEN req.yetkinlik_ad || ' (hedef ' || req.min_seviye
                              || CASE WHEN req.zorunlu THEN '' ELSE ', tercih' END || ')'
                    END,
                    ', ' ORDER BY req.yetkinlik_ad
                  ),
                  ''
                ) AS eksik_ozet
         FROM ogrenci o
         CROSS JOIN req
         LEFT JOIN ogrenci_yetkinlik oy
                ON oy.ogrenci_id = o.ogrenci_id
               AND oy.yetkinlik_id = req.yetkinlik_id
         ${dCond ? `WHERE ${dCond}` : ''}
         GROUP BY o.ogrenci_id, o.ad, o.soyad, o.bolum, o.sinif
         ORDER BY
           (COUNT(req.yetkinlik_id) FILTER (WHERE oy.seviye IS NOT NULL AND oy.seviye >= req.min_seviye)::float / NULLIF(COUNT(req.yetkinlik_id), 0)) DESC,
           o.ogrenci_id ASC`,
        params
      );
      return rows.map((r) => ({
        ...r,
        uyum_yuzdesi: r.toplam_sart > 0 ? Math.round((r.karsilanan_sart / r.toplam_sart) * 100) : null,
      }));
    } catch (err) {
      throw mapPgError(err, 'İlana uygun öğrenciler');
    }
  },
};

// Öğrencinin staj ilanına başvurusu (basvuru ara tablosu).
const BASVURU_DURUMLARI = ['Beklemede', 'Kabul', 'Red'];

const BASVURU_SELECT = `SELECT b.ogrenci_id, b.staj_id, b.durum,
                TO_CHAR(b.basvuru_tarihi, 'YYYY-MM-DD') AS basvuru_tarihi,
                o.ad AS ogrenci_ad, o.soyad AS ogrenci_soyad, o.bolum, o.sinif,
                st.baslik, st.durum AS staj_durum, st.kontenjan, st.firma_id,
                f.ad AS firma_ad
         FROM basvuru b
         JOIN ogrenci o ON o.ogrenci_id = b.ogrenci_id
         JOIN staj st ON st.staj_id = b.staj_id
         JOIN firma f ON f.firma_id = st.firma_id`;

export const basvuruRepo = {
  // kapsam: { ogrenci_id } | { firma_id } | { danisman_id } | { staj_id }
  async list(kapsam = {}) {
    try {
      const params = [];
      const conds = [];
      for (const [key, col] of [
        ['ogrenci_id', 'b.ogrenci_id'],
        ['firma_id', 'st.firma_id'],
        ['danisman_id', 'o.danisman_id'],
        ['staj_id', 'b.staj_id'],
      ]) {
        if (kapsam[key] !== undefined && kapsam[key] !== null && kapsam[key] !== '') {
          params.push(validateId(kapsam[key], key));
          conds.push(`${col} = $${params.length}`);
        }
      }
      const { rows } = await pool.query(
        `${BASVURU_SELECT}
         ${conds.length ? `WHERE ${conds.join(' AND ')}` : ''}
         ORDER BY b.basvuru_tarihi DESC, st.baslik ASC, o.soyad ASC`,
        params
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Başvuru listeleme');
    }
  },

  async get(ogrenciId, stajId) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const sid = validateId(stajId, 'staj_id');
      const { rows } = await pool.query(
        `${BASVURU_SELECT} WHERE b.ogrenci_id = $1 AND b.staj_id = $2`,
        [oid, sid]
      );
      return rows[0] || null;
    } catch (err) {
      throw mapPgError(err, 'Başvuru');
    }
  },

  async create(ogrenciId, stajId) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const sid = validateId(stajId, 'staj_id');
      const { rows: stajRows } = await pool.query(
        `SELECT durum,
                (son_basvuru_tarihi IS NOT NULL AND son_basvuru_tarihi < CURRENT_DATE) AS suresi_doldu
         FROM staj WHERE staj_id = $1`,
        [sid]
      );
      const staj = stajRows[0];
      if (!staj) throw new AppError('Staj ilanı bulunamadı.', 'NOT_FOUND', 404);
      if (staj.durum !== 'Açık') {
        throw new AppError('Bu ilan başvuruya kapalı.', 'BASVURU_KAPALI', 400);
      }
      if (staj.suresi_doldu) {
        throw new AppError('Bu ilanın son başvuru tarihi geçti.', 'BASVURU_KAPALI', 400);
      }
      const { rows } = await pool.query(
        `INSERT INTO basvuru (ogrenci_id, staj_id) VALUES ($1, $2)
         RETURNING ogrenci_id, staj_id, durum`,
        [oid, sid]
      );
      return rows[0];
    } catch (err) {
      if (err.code === '23505') {
        throw new AppError('Bu ilana zaten başvurdunuz.', 'DUPLICATE_RECORD', 409);
      }
      throw mapPgError(err, 'Başvuru');
    }
  },

  // Öğrenci yalnızca 'Beklemede' durumundaki başvurusunu geri çekebilir.
  async withdraw(ogrenciId, stajId) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const sid = validateId(stajId, 'staj_id');
      const { rows } = await pool.query(
        `DELETE FROM basvuru
         WHERE ogrenci_id = $1 AND staj_id = $2 AND durum = 'Beklemede'
         RETURNING staj_id`,
        [oid, sid]
      );
      if (!rows[0]) {
        throw new AppError('Yalnızca beklemedeki başvurular geri çekilebilir.', 'NOT_FOUND', 404);
      }
      return { deleted: true };
    } catch (err) {
      throw mapPgError(err, 'Başvuru geri çekme');
    }
  },

  // Firma kendi ilanına gelen başvurunun durumunu değiştirir.
  // Kabul sayısı kontenjanı aşamaz; staj satırı kilitlenerek eşzamanlı kabuller sıraya alınır.
  async setDurum(ogrenciId, stajId, durum, firmaId) {
    let client;
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const sid = validateId(stajId, 'staj_id');
      const fid = validateId(firmaId, 'firma_id');
      if (!BASVURU_DURUMLARI.includes(durum)) {
        throw new ValidationError("Durum 'Beklemede', 'Kabul' veya 'Red' olmalıdır.");
      }
      client = await pool.connect();
      await client.query('BEGIN');
      const { rows: stajRows } = await client.query(
        `SELECT firma_id, kontenjan FROM staj WHERE staj_id = $1 FOR UPDATE`,
        [sid]
      );
      const staj = stajRows[0];
      if (!staj) throw new AppError('Staj ilanı bulunamadı.', 'NOT_FOUND', 404);
      if (Number(staj.firma_id) !== fid) {
        throw new AppError('Bu ilanın başvurularını değiştirme yetkiniz yok.', 'FORBIDDEN', 403);
      }
      if (durum === 'Kabul' && staj.kontenjan !== null) {
        const { rows: cnt } = await client.query(
          `SELECT COUNT(*)::int AS n FROM basvuru
           WHERE staj_id = $1 AND durum = 'Kabul' AND ogrenci_id <> $2`,
          [sid, oid]
        );
        if (cnt[0].n >= staj.kontenjan) {
          throw new AppError(
            `Kontenjan dolu (${staj.kontenjan} kişi). Önce başka bir kabulü geri alın.`,
            'KONTENJAN_DOLU',
            409
          );
        }
      }
      const { rows } = await client.query(
        `UPDATE basvuru SET durum = $1
         WHERE ogrenci_id = $2 AND staj_id = $3
         RETURNING ogrenci_id, staj_id, durum`,
        [durum, oid, sid]
      );
      if (!rows[0]) throw new AppError('Başvuru bulunamadı.', 'NOT_FOUND', 404);
      await client.query('COMMIT');
      return rows[0];
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      throw mapPgError(err, 'Başvuru durumu');
    } finally {
      if (client) client.release();
    }
  },
};

export const analyticsRepo = {
  async getSkillMapData(ogrenciId = null) {
    try {
      const [
        sektorRes,
        firmaRes,
        firmaSektorRes,
        stajRes,
        yetkinlikRes,
        stajYetkinlikRes,
        ogrenciYetkinlikRes,
      ] = await Promise.all([
        pool.query(`SELECT sektor_id, ad, aciklama FROM sektor ORDER BY ad ASC`),
        pool.query(`SELECT firma_id, ad, sehir FROM firma ORDER BY ad ASC`),
        pool.query(`SELECT firma_id, sektor_id FROM firma_sektor`),
        pool.query(
          `SELECT staj_id, firma_id, baslik, durum, kontenjan
           FROM staj ORDER BY durum ASC, baslik ASC`
        ),
        pool.query(`SELECT yetkinlik_id, ad, kategori FROM yetkinlik ORDER BY kategori ASC, ad ASC`),
        pool.query(`SELECT staj_id, yetkinlik_id, min_seviye, zorunlu FROM staj_yetkinlik`),
        ogrenciId
          ? pool.query(
              `SELECT yetkinlik_id, seviye FROM ogrenci_yetkinlik WHERE ogrenci_id = $1`,
              [validateId(ogrenciId, 'ogrenci_id')]
            )
          : Promise.resolve({ rows: [] }),
      ]);

      return {
        sektorler: sektorRes.rows,
        firmalar: firmaRes.rows,
        firmaSektorler: firmaSektorRes.rows,
        stajlar: stajRes.rows,
        yetkinlikler: yetkinlikRes.rows,
        stajYetkinlikler: stajYetkinlikRes.rows,
        ogrenciYetkinlikler: ogrenciYetkinlikRes.rows,
      };
    } catch (err) {
      throw mapPgError(err, 'Yetkinlik haritası');
    }
  },

  async getSimulatorData(ogrenciId) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const [ogrRes, ytkRes, ogrYtkRes, stajRes, stajYtkRes] = await Promise.all([
        pool.query(`SELECT ogrenci_id, ad, soyad, bolum, sinif FROM ogrenci WHERE ogrenci_id = $1`, [oid]),
        pool.query(`SELECT yetkinlik_id, ad, kategori FROM yetkinlik ORDER BY kategori ASC, ad ASC`),
        pool.query(`SELECT yetkinlik_id, seviye FROM ogrenci_yetkinlik WHERE ogrenci_id = $1`, [oid]),
        pool.query(
          `SELECT st.staj_id, st.baslik, st.durum, st.kontenjan, f.ad AS firma_ad
           FROM staj st
           JOIN firma f ON f.firma_id = st.firma_id
           WHERE st.durum = 'Açık'
           ORDER BY st.staj_id ASC`
        ),
        pool.query(
          `SELECT sy.staj_id, sy.yetkinlik_id, y.ad AS yetkinlik_ad, sy.min_seviye, sy.zorunlu
           FROM staj_yetkinlik sy
           JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
           JOIN staj st ON st.staj_id = sy.staj_id
           WHERE st.durum = 'Açık'
           ORDER BY sy.zorunlu DESC, y.ad ASC`
        ),
      ]);

      return {
        ogrenci: ogrRes.rows[0] || null,
        yetkinlikler: ytkRes.rows,
        ogrenciYetkinlikler: ogrYtkRes.rows,
        stajlar: stajRes.rows,
        stajYetkinlikler: stajYtkRes.rows,
      };
    } catch (err) {
      throw mapPgError(err, 'Yetkinlik simülatörü');
    }
  },

  async getAdvisorHeatmap({ sektor_id, staj_id, danisman_id } = {}) {
    try {
      const ogrParams = [];
      let ogrWhere = '';
      if (danisman_id) {
        ogrParams.push(validateId(danisman_id, 'danisman_id'));
        ogrWhere = `WHERE o.danisman_id = $1`;
      }

      const stajParams = [`Açık`];
      const stajConds = [`st.durum = $1`];
      if (sektor_id) {
        stajParams.push(validateId(sektor_id, 'sektor_id'));
        stajConds.push(
          `EXISTS (SELECT 1 FROM firma_sektor fs WHERE fs.firma_id = st.firma_id AND fs.sektor_id = $${stajParams.length})`
        );
      }
      if (staj_id) {
        stajParams.push(validateId(staj_id, 'staj_id'));
        stajConds.push(`st.staj_id = $${stajParams.length}`);
      }

      const [ogrRes, stajRes, oyRes, syRes] = await Promise.all([
        pool.query(
          `SELECT o.ogrenci_id, o.ad, o.soyad, o.sinif
           FROM ogrenci o
           ${ogrWhere}
           ORDER BY o.ogrenci_id ASC`,
          ogrParams
        ),
        pool.query(
          `SELECT st.staj_id, st.baslik, f.ad AS firma_ad
           FROM staj st
           JOIN firma f ON f.firma_id = st.firma_id
           WHERE ${stajConds.join(' AND ')}
           ORDER BY st.staj_id ASC`,
          stajParams
        ),
        pool.query(`SELECT ogrenci_id, yetkinlik_id, seviye FROM ogrenci_yetkinlik`),
        pool.query(`SELECT staj_id, yetkinlik_id, min_seviye, zorunlu FROM staj_yetkinlik`),
      ]);

      const skillByStudent = new Map();
      for (const r of oyRes.rows) {
        if (!skillByStudent.has(r.ogrenci_id)) skillByStudent.set(r.ogrenci_id, new Map());
        skillByStudent.get(r.ogrenci_id).set(r.yetkinlik_id, r.seviye);
      }

      const reqsByStaj = new Map();
      for (const r of syRes.rows) {
        if (!reqsByStaj.has(r.staj_id)) reqsByStaj.set(r.staj_id, []);
        reqsByStaj.get(r.staj_id).push(r);
      }

      const matrix = ogrRes.rows.map((o) => {
        const stuSkills = skillByStudent.get(o.ogrenci_id) || new Map();
        const cells = stajRes.rows.map((st) => {
          const reqs = reqsByStaj.get(st.staj_id) || [];
          if (reqs.length === 0) {
            return { staj_id: st.staj_id, pct: null, met: 0, total: 0, zorunluTam: true };
          }
          let met = 0;
          let zorunluTam = true;
          for (const req of reqs) {
            const lvl = stuSkills.get(req.yetkinlik_id) || 0;
            if (lvl >= req.min_seviye) {
              met += 1;
            } else if (req.zorunlu) {
              zorunluTam = false;
            }
          }
          return {
            staj_id: st.staj_id,
            pct: Math.round((met / reqs.length) * 100),
            met,
            total: reqs.length,
            zorunluTam,
          };
        });
        return { ogrenci: o, cells };
      });

      return { stajlar: stajRes.rows, matrix };
    } catch (err) {
      throw mapPgError(err, 'Uyum ısı haritası');
    }
  },

  async getNotificationsForUser(user) {
    if (!user) return [];
    try {
      if (user.rol === 'ogrenci' && user.ogrenci_id) {
        const { rows } = await pool.query(
          `SELECT b.staj_id, b.durum, TO_CHAR(b.basvuru_tarihi, 'DD.MM.YYYY') AS tarih,
                  st.baslik, f.ad AS firma_ad
           FROM basvuru b
           JOIN staj st ON st.staj_id = b.staj_id
           JOIN firma f ON f.firma_id = st.firma_id
           WHERE b.ogrenci_id = $1 AND b.durum IN ('Kabul', 'Red')
           ORDER BY b.basvuru_tarihi DESC, b.staj_id DESC
           LIMIT 10`,
          [user.ogrenci_id]
        );
        return rows.map((r) => ({
          id: `ogr-${r.staj_id}-${r.durum}`,
          kind: r.durum === 'Kabul' ? 'accepted' : 'rejected',
          title:
            r.durum === 'Kabul'
              ? `${r.baslik} başvurunuz kabul edildi`
              : `${r.baslik} başvurunuz sonuçlandı`,
          sub: `${r.firma_ad} · ${r.tarih}`,
          firma: r.firma_ad,
          baslik: r.baslik,
          durum: r.durum,
          staj_id: r.staj_id,
          href: '/basvurular',
        }));
      }
      if (user.rol === 'firma' && user.firma_id) {
        const { rows } = await pool.query(
          `SELECT b.ogrenci_id, b.staj_id, TO_CHAR(b.basvuru_tarihi, 'DD.MM.YYYY') AS tarih,
                  st.baslik, o.ad || ' ' || o.soyad AS ogrenci_ad
           FROM basvuru b
           JOIN staj st ON st.staj_id = b.staj_id
           JOIN ogrenci o ON o.ogrenci_id = b.ogrenci_id
           WHERE st.firma_id = $1 AND b.durum = 'Beklemede'
           ORDER BY b.basvuru_tarihi DESC, b.ogrenci_id DESC
           LIMIT 10`,
          [user.firma_id]
        );
        return rows.map((r) => ({
          id: `frm-${r.staj_id}-${r.ogrenci_id}`,
          kind: 'pending',
          title: `${r.ogrenci_ad} başvuru yaptı`,
          sub: `${r.baslik} · ${r.tarih}`,
          firma: user.firma_ad || '',
          baslik: r.baslik,
          durum: 'Beklemede',
          staj_id: r.staj_id,
          href: `/stajlar/${r.staj_id}`,
        }));
      }
      if (user.rol === 'danisman' && user.danisman_id) {
        const { rows } = await pool.query(
          `SELECT b.ogrenci_id, b.staj_id, b.durum, TO_CHAR(b.basvuru_tarihi, 'DD.MM.YYYY') AS tarih,
                  st.baslik, f.ad AS firma_ad, o.ad || ' ' || o.soyad AS ogrenci_ad
           FROM basvuru b
           JOIN ogrenci o ON o.ogrenci_id = b.ogrenci_id
           JOIN staj st ON st.staj_id = b.staj_id
           JOIN firma f ON f.firma_id = st.firma_id
           WHERE o.danisman_id = $1
           ORDER BY b.basvuru_tarihi DESC, b.staj_id DESC
           LIMIT 8`,
          [user.danisman_id]
        );
        return rows.map((r) => ({
          id: `dan-${r.ogrenci_id}-${r.staj_id}-${r.durum}`,
          kind: r.durum === 'Kabul' ? 'accepted' : r.durum === 'Red' ? 'rejected' : 'pending',
          title: `${r.ogrenci_ad} · ${r.durum}`,
          sub: `${r.firma_ad} — ${r.baslik}`,
          firma: r.firma_ad,
          baslik: r.baslik,
          durum: r.durum,
          staj_id: r.staj_id,
          href: '/basvurular',
        }));
      }
      return [];
    } catch {
      return [];
    }
  },

  async getStajTimeline() {
    try {
      const { rows } = await pool.query(
        `SELECT st.staj_id,
                st.baslik,
                st.durum,
                st.kontenjan,
                st.son_basvuru_tarihi,
                st.baslangic_tarihi,
                st.bitis_tarihi,
                f.firma_id,
                f.ad AS firma_ad,
                COUNT(b.ogrenci_id) FILTER (WHERE b.durum = 'Kabul')::int AS kabul_sayisi,
                COUNT(b.ogrenci_id)::int AS toplam_basvuru,
                COALESCE(
                  STRING_AGG(DISTINCT s.ad, ', ' ORDER BY s.ad),
                  ''
                ) AS sektor_ozeti
         FROM staj st
         JOIN firma f ON f.firma_id = st.firma_id
         LEFT JOIN firma_sektor fs ON fs.firma_id = f.firma_id
         LEFT JOIN sektor s ON s.sektor_id = fs.sektor_id
         LEFT JOIN basvuru b ON b.staj_id = st.staj_id
         GROUP BY st.staj_id, st.baslik, st.durum, st.kontenjan,
                  st.son_basvuru_tarihi, st.baslangic_tarihi, st.bitis_tarihi,
                  f.firma_id, f.ad
         ORDER BY
           CASE WHEN st.durum = 'Açık' THEN 0 ELSE 1 END ASC,
           st.son_basvuru_tarihi ASC NULLS LAST,
           st.staj_id ASC`
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Staj takvimi');
    }
  },

  async compareTwoInternships(ogrenciId, stajAId, stajBId) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const aid = validateId(stajAId, 'staj_a');
      const bid = validateId(stajBId, 'staj_b');

      const [stajRes, reqRes, stuRes] = await Promise.all([
        pool.query(
          `SELECT st.staj_id, st.baslik, st.aciklama, st.durum, st.kontenjan,
                  st.son_basvuru_tarihi, st.baslangic_tarihi, st.bitis_tarihi,
                  f.firma_id, f.ad AS firma_ad, f.sehir,
                  COUNT(b.ogrenci_id) FILTER (WHERE b.durum = 'Kabul')::int AS kabul_sayisi,
                  COALESCE(STRING_AGG(DISTINCT s.ad, ', ' ORDER BY s.ad), '') AS sektor_ozeti
           FROM staj st
           JOIN firma f ON f.firma_id = st.firma_id
           LEFT JOIN firma_sektor fs ON fs.firma_id = f.firma_id
           LEFT JOIN sektor s ON s.sektor_id = fs.sektor_id
           LEFT JOIN basvuru b ON b.staj_id = st.staj_id
           WHERE st.staj_id IN ($1, $2)
           GROUP BY st.staj_id, st.baslik, st.aciklama, st.durum, st.kontenjan,
                    st.son_basvuru_tarihi, st.baslangic_tarihi, st.bitis_tarihi,
                    f.firma_id, f.ad, f.sehir`,
          [aid, bid]
        ),
        pool.query(
          `SELECT sy.staj_id, sy.yetkinlik_id, y.ad AS yetkinlik_ad, y.kategori, sy.min_seviye, sy.zorunlu
           FROM staj_yetkinlik sy
           JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
           WHERE sy.staj_id IN ($1, $2)
           ORDER BY y.ad ASC`,
          [aid, bid]
        ),
        pool.query(
          `SELECT yetkinlik_id, seviye FROM ogrenci_yetkinlik WHERE ogrenci_id = $1`,
          [oid]
        ),
      ]);

      const stajA = stajRes.rows.find((r) => Number(r.staj_id) === aid) || null;
      const stajB = stajRes.rows.find((r) => Number(r.staj_id) === bid) || null;
      if (!stajA || !stajB) return null;

      const stuMap = new Map(stuRes.rows.map((r) => [r.yetkinlik_id, Number(r.seviye)]));
      const reqsA = reqRes.rows.filter((r) => Number(r.staj_id) === aid);
      const reqsB = reqRes.rows.filter((r) => Number(r.staj_id) === bid);

      const calc = (reqs) => {
        if (reqs.length === 0) return { pct: 100, met: 0, total: 0, zorunluTam: true };
        let met = 0;
        let zorunluTam = true;
        for (const r of reqs) {
          const lv = stuMap.get(r.yetkinlik_id) || 0;
          if (lv >= r.min_seviye) met += 1;
          else if (r.zorunlu) zorunluTam = false;
        }
        return { pct: Math.round((met / reqs.length) * 100), met, total: reqs.length, zorunluTam };
      };

      const skillIds = new Map();
      for (const r of [...reqsA, ...reqsB]) {
        if (!skillIds.has(r.yetkinlik_id)) {
          skillIds.set(r.yetkinlik_id, { yetkinlik_id: r.yetkinlik_id, ad: r.yetkinlik_ad, kategori: r.kategori });
        }
      }
      const mapA = new Map(reqsA.map((r) => [r.yetkinlik_id, r]));
      const mapB = new Map(reqsB.map((r) => [r.yetkinlik_id, r]));

      const rows = Array.from(skillIds.values())
        .sort((x, y) => x.ad.localeCompare(y.ad, 'tr'))
        .map((sk) => ({
          ...sk,
          ogrenciSeviye: stuMap.get(sk.yetkinlik_id) || 0,
          reqA: mapA.get(sk.yetkinlik_id) || null,
          reqB: mapB.get(sk.yetkinlik_id) || null,
        }));

      return {
        stajA: { ...stajA, stats: calc(reqsA) },
        stajB: { ...stajB, stats: calc(reqsB) },
        rows,
      };
    } catch (err) {
      throw mapPgError(err, 'İki staj kıyaslama');
    }
  },

  async getStudentInternshipsWithGaps(ogrenciId) {
    try {
      const oid = validateId(ogrenciId, 'ogrenci_id');
      const [ogrenci, ogrSkillsRes, stajRes, reqRes] = await Promise.all([
        ogrenciRepo.getById(oid),
        pool.query(
          `SELECT oy.yetkinlik_id, oy.seviye, y.ad AS yetkinlik_ad, y.kategori
           FROM ogrenci_yetkinlik oy
           JOIN yetkinlik y ON y.yetkinlik_id = oy.yetkinlik_id
           WHERE oy.ogrenci_id = $1
           ORDER BY y.ad ASC`,
          [oid]
        ),
        pool.query(
          `SELECT st.staj_id, st.baslik, st.durum,
                  TO_CHAR(st.son_basvuru_tarihi, 'YYYY-MM-DD') AS son_basvuru_tarihi, f.ad AS firma_ad
           FROM staj st
           JOIN firma f ON f.firma_id = st.firma_id
           ORDER BY st.durum ASC, st.staj_id ASC`
        ),
        pool.query(
          `SELECT sy.staj_id, sy.yetkinlik_id, sy.min_seviye, sy.zorunlu,
                  y.ad AS yetkinlik_ad, y.kategori
           FROM staj_yetkinlik sy
           JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
           ORDER BY sy.zorunlu DESC, sy.min_seviye DESC, y.ad ASC`
        ),
      ]);

      const skillMap = new Map(ogrSkillsRes.rows.map((r) => [Number(r.yetkinlik_id), Number(r.seviye)]));
      const byStaj = new Map();
      for (const r of reqRes.rows) {
        const sid = Number(r.staj_id);
        if (!byStaj.has(sid)) byStaj.set(sid, []);
        const ogrSeviye = skillMap.get(Number(r.yetkinlik_id)) ?? 0;
        byStaj.get(sid).push({
          yetkinlik_id: Number(r.yetkinlik_id),
          yetkinlik_ad: r.yetkinlik_ad,
          kategori: r.kategori,
          min_seviye: Number(r.min_seviye),
          zorunlu: Boolean(r.zorunlu),
          ogrenci_seviye: ogrSeviye,
          fark: Math.max(0, Number(r.min_seviye) - ogrSeviye),
        });
      }

      const internships = stajRes.rows
        .map((st) => {
          const skills = byStaj.get(Number(st.staj_id)) || [];
          const met = skills.filter((s) => s.fark === 0).length;
          return {
            staj_id: Number(st.staj_id),
            baslik: st.baslik,
            firma_ad: st.firma_ad,
            durum: st.durum,
            son_basvuru_tarihi: st.son_basvuru_tarihi || null,
            uyum_yuzdesi: skills.length > 0 ? Math.round((met / skills.length) * 100) : 0,
            skills,
          };
        })
        .filter((st) => st.skills.length > 0);

      return { ogrenci, ogrenciSkills: ogrSkillsRes.rows, internships };
    } catch (err) {
      throw mapPgError(err, 'Öğrenci öğrenme ve mülakat verisi');
    }
  },

  async getRadarDataset(user) {
    try {
      const [sektorRes, sektorSkillRes, stajRes, stajSkillRes, ogrRes, ogrSkillRes] = await Promise.all([
        pool.query(`SELECT sektor_id, ad FROM sektor ORDER BY ad ASC`),
        pool.query(
          `SELECT fs.sektor_id, sy.yetkinlik_id, y.ad AS yetkinlik_ad, y.kategori,
                  ROUND(AVG(sy.min_seviye)::numeric, 2)::float AS ort_seviye,
                  COUNT(*)::int AS talep_sayisi
           FROM firma_sektor fs
           JOIN staj st ON st.firma_id = fs.firma_id
           JOIN staj_yetkinlik sy ON sy.staj_id = st.staj_id
           JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
           GROUP BY fs.sektor_id, sy.yetkinlik_id, y.ad, y.kategori
           ORDER BY talep_sayisi DESC, ort_seviye DESC, y.ad ASC`
        ),
        pool.query(
          `SELECT st.staj_id, st.baslik, st.firma_id, st.durum, f.ad AS firma_ad
           FROM staj st
           JOIN firma f ON f.firma_id = st.firma_id
           ORDER BY st.durum ASC, st.baslik ASC`
        ),
        pool.query(
          `SELECT sy.staj_id, sy.yetkinlik_id, y.ad AS yetkinlik_ad, y.kategori,
                  sy.min_seviye::float AS seviye, sy.zorunlu
           FROM staj_yetkinlik sy
           JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
           ORDER BY sy.zorunlu DESC, sy.min_seviye DESC, y.ad ASC`
        ),
        user?.rol === 'ogrenci'
          ? pool.query(
              `SELECT ogrenci_id, ad, soyad, bolum, sinif FROM ogrenci WHERE ogrenci_id = $1`,
              [user.ogrenci_id]
            )
          : user?.rol === 'danisman'
            ? pool.query(
                `SELECT ogrenci_id, ad, soyad, bolum, sinif FROM ogrenci WHERE danisman_id = $1 ORDER BY ad ASC`,
                [user.danisman_id]
              )
            : Promise.resolve({ rows: [] }),
        user?.rol === 'ogrenci'
          ? pool.query(
              `SELECT oy.ogrenci_id, oy.yetkinlik_id, y.ad AS yetkinlik_ad, oy.seviye::float AS seviye
               FROM ogrenci_yetkinlik oy
               JOIN yetkinlik y ON y.yetkinlik_id = oy.yetkinlik_id
               WHERE oy.ogrenci_id = $1`,
              [user.ogrenci_id]
            )
          : user?.rol === 'danisman'
            ? pool.query(
                `SELECT oy.ogrenci_id, oy.yetkinlik_id, y.ad AS yetkinlik_ad, oy.seviye::float AS seviye
                 FROM ogrenci_yetkinlik oy
                 JOIN ogrenci o ON o.ogrenci_id = oy.ogrenci_id
                 JOIN yetkinlik y ON y.yetkinlik_id = oy.yetkinlik_id
                 WHERE o.danisman_id = $1`,
                [user.danisman_id]
              )
            : Promise.resolve({ rows: [] }),
      ]);

      const sektorler = sektorRes.rows
        .map((s) => ({
          sektor_id: Number(s.sektor_id),
          ad: s.ad,
          skills: sektorSkillRes.rows
            .filter((r) => Number(r.sektor_id) === Number(s.sektor_id))
            .map((r) => ({
              yetkinlik_id: Number(r.yetkinlik_id),
              ad: r.yetkinlik_ad,
              seviye: Number(r.ort_seviye),
              talep: Number(r.talep_sayisi),
            })),
        }))
        .filter((s) => s.skills.length >= 3);

      const stajlar = stajRes.rows
        .map((st) => ({
          staj_id: Number(st.staj_id),
          baslik: st.baslik,
          firma_ad: st.firma_ad,
          durum: st.durum,
          isOwn: user?.rol === 'firma' && Number(st.firma_id) === Number(user.firma_id),
          skills: stajSkillRes.rows
            .filter((r) => Number(r.staj_id) === Number(st.staj_id))
            .map((r) => ({
              yetkinlik_id: Number(r.yetkinlik_id),
              ad: r.yetkinlik_ad,
              seviye: Number(r.seviye),
              zorunlu: Boolean(r.zorunlu),
            })),
        }))
        .filter((st) => st.skills.length >= 3);

      const ogrenciler = ogrRes.rows.map((o) => ({
        ogrenci_id: Number(o.ogrenci_id),
        ad_soyad: `${o.ad} ${o.soyad}`,
        bolum: o.bolum,
        sinif: o.sinif,
        skills: ogrSkillRes.rows
          .filter((r) => Number(r.ogrenci_id) === Number(o.ogrenci_id))
          .map((r) => ({
            yetkinlik_id: Number(r.yetkinlik_id),
            ad: r.yetkinlik_ad,
            seviye: Number(r.seviye),
          })),
      }));

      return { sektorler, stajlar, ogrenciler };
    } catch (err) {
      throw mapPgError(err, 'Yetkinlik radarı verisi');
    }
  },
};

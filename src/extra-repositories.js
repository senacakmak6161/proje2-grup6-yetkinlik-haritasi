import { pool } from './db.js';
import { AppError, sektorAdSql } from './repositories.js';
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

export const ogrenciRepo = {
  async list() {
    try {
      const { rows } = await pool.query(
        `SELECT o.ogrenci_id, o.ad, o.soyad, o.eposta, o.bolum, o.sinif,
                COUNT(oy.yetkinlik_id)::int AS yetkinlik_sayisi
         FROM ogrenci o
         LEFT JOIN ogrenci_yetkinlik oy ON oy.ogrenci_id = o.ogrenci_id
         GROUP BY o.ogrenci_id, o.ad, o.soyad, o.eposta, o.bolum, o.sinif
         ORDER BY o.ogrenci_id ASC`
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
        `SELECT ogrenci_id, ad, soyad, eposta, bolum, sinif
         FROM ogrenci WHERE ogrenci_id = $1`,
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
      const { rows } = await pool.query(
        `INSERT INTO ogrenci (ad, soyad, eposta, bolum, sinif)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ogrenci_id, ad, soyad, eposta, bolum, sinif`,
        [ad, soyad, eposta, bolum, sinif]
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

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        `UPDATE ogrenci
         SET ad = $1, soyad = $2, eposta = $3, bolum = $4, sinif = $5
         WHERE ogrenci_id = $6
         RETURNING ogrenci_id, ad, soyad, eposta, bolum, sinif`,
        [ad, soyad, eposta, bolum, sinif, validId]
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
                st.baslik, st.aciklama, st.durum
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
        `SELECT sy.staj_id, sy.yetkinlik_id, y.ad AS yetkinlik_ad, y.kategori, sy.min_seviye
         FROM staj_yetkinlik sy
         JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
         WHERE sy.staj_id = $1
         ORDER BY y.ad ASC`,
        [validId]
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Staj yetkinlik listeleme');
    }
  },

  async add(stajId, yetkinlikId, minSeviye) {
    try {
      const sid = validateId(stajId, 'staj_id');
      const yid = validateId(yetkinlikId, 'yetkinlik_id');
      const lvl = requireIntInRange(minSeviye, 'Minimum seviye', 1, 5);
      const { rows } = await pool.query(
        `INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_seviye)
         VALUES ($1, $2, $3)
         RETURNING staj_id, yetkinlik_id, min_seviye`,
        [sid, yid, lvl]
      );
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Staj yetkinlik ekleme');
    }
  },

  async update(stajId, yetkinlikId, minSeviye) {
    try {
      const sid = validateId(stajId, 'staj_id');
      const yid = validateId(yetkinlikId, 'yetkinlik_id');
      const lvl = requireIntInRange(minSeviye, 'Minimum seviye', 1, 5);
      const { rows } = await pool.query(
        `UPDATE staj_yetkinlik
         SET min_seviye = $1
         WHERE staj_id = $2 AND yetkinlik_id = $3
         RETURNING staj_id, yetkinlik_id, min_seviye`,
        [lvl, sid, yid]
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
                oy.seviye AS ogrenci_seviye
         FROM staj_yetkinlik sy
         JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
         LEFT JOIN ogrenci_yetkinlik oy
                ON oy.yetkinlik_id = sy.yetkinlik_id
               AND oy.ogrenci_id = $1
         WHERE sy.staj_id = $2
         ORDER BY y.ad ASC`,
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

      return {
        ogrenci,
        staj,
        toplam,
        karsilanan,
        eksik,
        uyumYuzdesi,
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
                COALESCE(
                  STRING_AGG(y.ad || ' (' || sy2.min_seviye || ')', ', ' ORDER BY y.ad),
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

  async ogrenciYetkinlikBosluklari({ sektor_id, staj_id } = {}) {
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
         CROSS JOIN ogrenci o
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
         WHERE oy.seviye IS NULL OR oy.seviye < g.hedef_seviye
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

  async listOgrenciFiltered({ q, sinif } = {}) {
    try {
      const conds = [];
      const params = [];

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

      const [{ rows: stajlar }, { rows: yetkinlikler }] = await Promise.all([
        pool.query(
          `SELECT st.staj_id, st.baslik, st.aciklama, st.durum,
                  COALESCE(
                    STRING_AGG(y.ad || ' (' || sy.min_seviye || ')', ', ' ORDER BY y.ad),
                    ''
                  ) AS yetkinlik_ozeti
           FROM staj st
           LEFT JOIN staj_yetkinlik sy ON sy.staj_id = st.staj_id
           LEFT JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
           WHERE st.firma_id = $1
           GROUP BY st.staj_id, st.baslik, st.aciklama, st.durum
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
      ]);

      return { firma, stajlar, yetkinlikler };
    } catch (err) {
      throw mapPgError(err, 'Firma detay');
    }
  },

  async getStajMatchingStudents(stajId) {
    try {
      const sid = validateId(stajId, 'staj_id');
      const { rows } = await pool.query(
        `WITH req AS (
           SELECT sy.yetkinlik_id, y.ad AS yetkinlik_ad, sy.min_seviye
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
                COALESCE(
                  STRING_AGG(
                    CASE WHEN oy.seviye IS NULL OR oy.seviye < req.min_seviye
                         THEN req.yetkinlik_ad || ' (hedef ' || req.min_seviye || ')'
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
         GROUP BY o.ogrenci_id, o.ad, o.soyad, o.bolum, o.sinif
         ORDER BY
           (COUNT(req.yetkinlik_id) FILTER (WHERE oy.seviye IS NOT NULL AND oy.seviye >= req.min_seviye)::float / NULLIF(COUNT(req.yetkinlik_id), 0)) DESC,
           o.ogrenci_id ASC`,
        [sid]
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

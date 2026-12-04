import { pool } from './db.js';
import {
  validateId,
  validateFirmaInput,
  validateStajInput,
  validateYetkinlikInput,
  ValidationError,
} from './validate.js';

export class AppError extends Error {
  constructor(message, code = 'DB_ERROR', status = 400) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
  }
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
        `${entityLabel}: ilişkili kayıt bulunamadı veya bağlı kayıtlar olduğu için silme/işlem engellendi.`,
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

// Firma–sektör ilişkisi firma_sektor ara tablosunda tutulur (çoktan çoğa).
// Aşağıdaki alt sorgular bir firmanın sektörlerini tek satırda döndürür;
// `firmaIdExpr` dış sorgudaki firma kimliği ifadesidir (ör. f.firma_id, st.firma_id).
export function sektorIdsSql(firmaIdExpr) {
  return `COALESCE((SELECT ARRAY_AGG(fs.sektor_id ORDER BY fs.sektor_id)
           FROM firma_sektor fs WHERE fs.firma_id = ${firmaIdExpr}), '{}')`;
}

export function sektorAdSql(firmaIdExpr) {
  return `COALESCE((SELECT STRING_AGG(s.ad, ', ' ORDER BY s.ad)
           FROM firma_sektor fs JOIN sektor s ON s.sektor_id = fs.sektor_id
           WHERE fs.firma_id = ${firmaIdExpr}), '')`;
}

// Firmanın sektörlerini verilen listeyle değiştirir (aynı transaction içinde çağrılır).
export async function replaceFirmaSektorleri(client, firmaId, sektorIds) {
  await client.query(`DELETE FROM firma_sektor WHERE firma_id = $1`, [firmaId]);
  await client.query(
    `INSERT INTO firma_sektor (firma_id, sektor_id)
     SELECT $1, UNNEST($2::int[])`,
    [firmaId, sektorIds]
  );
}

export const firmaRepo = {
  async create(input) {
    let client;
    try {
      const d = validateFirmaInput(input);
      client = await pool.connect();
      await client.query('BEGIN');
      const { rows } = await client.query(
        `INSERT INTO firma (ad, sehir, web_sitesi)
         VALUES ($1, $2, $3)
         RETURNING firma_id, ad, sehir, web_sitesi`,
        [d.ad, d.sehir, d.web_sitesi]
      );
      await replaceFirmaSektorleri(client, rows[0].firma_id, d.sektor_ids);
      await client.query('COMMIT');
      return { ...rows[0], sektor_ids: d.sektor_ids };
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      throw mapPgError(err, 'Firma');
    } finally {
      if (client) client.release();
    }
  },

  async list() {
    try {
      const { rows } = await pool.query(
        `SELECT f.firma_id, f.ad,
                ${sektorIdsSql('f.firma_id')} AS sektor_ids,
                ${sektorAdSql('f.firma_id')} AS sektor_ad,
                COALESCE((SELECT ARRAY_AGG(s.ad ORDER BY s.ad)
                          FROM firma_sektor fs JOIN sektor s ON s.sektor_id = fs.sektor_id
                          WHERE fs.firma_id = f.firma_id), '{}') AS sektor_adlari,
                f.sehir, f.web_sitesi
         FROM firma f
         ORDER BY f.firma_id ASC`
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Firma listeleme');
    }
  },

  async getById(id) {
    try {
      const validId = validateId(id, 'firma_id');
      const { rows } = await pool.query(
        `SELECT f.firma_id, f.ad,
                ${sektorIdsSql('f.firma_id')} AS sektor_ids,
                f.sehir, f.web_sitesi
         FROM firma f WHERE f.firma_id = $1`,
        [validId]
      );
      return rows[0] || null;
    } catch (err) {
      throw mapPgError(err, 'Firma');
    }
  },

  async update(id, input) {
    let client;
    try {
      const validId = validateId(id, 'firma_id');
      const d = validateFirmaInput(input);
      client = await pool.connect();
      await client.query('BEGIN');
      const { rows } = await client.query(
        `UPDATE firma
         SET ad = $1, sehir = $2, web_sitesi = $3
         WHERE firma_id = $4
         RETURNING firma_id, ad, sehir, web_sitesi`,
        [d.ad, d.sehir, d.web_sitesi, validId]
      );
      if (!rows[0]) {
        throw new AppError('Güncellenecek firma bulunamadı.', 'NOT_FOUND', 404);
      }
      await replaceFirmaSektorleri(client, validId, d.sektor_ids);
      await client.query('COMMIT');
      return { ...rows[0], sektor_ids: d.sektor_ids };
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      throw mapPgError(err, 'Firma güncelleme');
    } finally {
      if (client) client.release();
    }
  },

  async remove(id) {
    try {
      const validId = validateId(id, 'firma_id');
      const { rows } = await pool.query(
        `DELETE FROM firma WHERE firma_id = $1 RETURNING firma_id`,
        [validId]
      );
      if (!rows[0]) {
        throw new AppError('Silinecek firma bulunamadı.', 'NOT_FOUND', 404);
      }
      return { deleted: true, firma_id: rows[0].firma_id };
    } catch (err) {
      throw mapPgError(err, 'Firma silme');
    }
  },
};

// Tarih sütunları metin (YYYY-AA-GG) olarak döndürülür; saat dilimi kayması olmaz.
export const STAJ_TARIH_SQL = `TO_CHAR(st.son_basvuru_tarihi, 'YYYY-MM-DD') AS son_basvuru_tarihi,
                TO_CHAR(st.baslangic_tarihi, 'YYYY-MM-DD') AS baslangic_tarihi,
                TO_CHAR(st.bitis_tarihi, 'YYYY-MM-DD') AS bitis_tarihi,
                st.kontenjan`;

const STAJ_RETURNING = `staj_id, firma_id, baslik, aciklama, durum,
                   TO_CHAR(son_basvuru_tarihi, 'YYYY-MM-DD') AS son_basvuru_tarihi,
                   TO_CHAR(baslangic_tarihi, 'YYYY-MM-DD') AS baslangic_tarihi,
                   TO_CHAR(bitis_tarihi, 'YYYY-MM-DD') AS bitis_tarihi,
                   kontenjan`;

export const stajRepo = {
  async create(input) {
    try {
      const d = validateStajInput(input);
      const { rows } = await pool.query(
        `INSERT INTO staj (firma_id, baslik, aciklama, durum,
                           son_basvuru_tarihi, baslangic_tarihi, bitis_tarihi, kontenjan)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING ${STAJ_RETURNING}`,
        [d.firma_id, d.baslik, d.aciklama, d.durum,
         d.son_basvuru_tarihi, d.baslangic_tarihi, d.bitis_tarihi, d.kontenjan]
      );
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Staj');
    }
  },

  async list() {
    try {
      const { rows } = await pool.query(
        `SELECT st.staj_id, st.firma_id, f.ad AS firma_ad, st.baslik, st.aciklama, st.durum,
                ${STAJ_TARIH_SQL}
         FROM staj st
         JOIN firma f ON f.firma_id = st.firma_id
         ORDER BY st.staj_id ASC`
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Staj listeleme');
    }
  },

  async getById(id) {
    try {
      const validId = validateId(id, 'staj_id');
      const { rows } = await pool.query(
        `SELECT ${STAJ_RETURNING}
         FROM staj WHERE staj_id = $1`,
        [validId]
      );
      return rows[0] || null;
    } catch (err) {
      throw mapPgError(err, 'Staj');
    }
  },

  async update(id, input) {
    try {
      const validId = validateId(id, 'staj_id');
      const d = validateStajInput(input);
      const { rows } = await pool.query(
        `UPDATE staj
         SET firma_id = $1, baslik = $2, aciklama = $3, durum = $4,
             son_basvuru_tarihi = $5, baslangic_tarihi = $6, bitis_tarihi = $7, kontenjan = $8
         WHERE staj_id = $9
         RETURNING ${STAJ_RETURNING}`,
        [d.firma_id, d.baslik, d.aciklama, d.durum,
         d.son_basvuru_tarihi, d.baslangic_tarihi, d.bitis_tarihi, d.kontenjan, validId]
      );
      if (!rows[0]) {
        throw new AppError('Güncellenecek staj bulunamadı.', 'NOT_FOUND', 404);
      }
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Staj güncelleme');
    }
  },

  async remove(id) {
    try {
      const validId = validateId(id, 'staj_id');
      const { rows } = await pool.query(
        `DELETE FROM staj WHERE staj_id = $1 RETURNING staj_id`,
        [validId]
      );
      if (!rows[0]) {
        throw new AppError('Silinecek staj bulunamadı.', 'NOT_FOUND', 404);
      }
      return { deleted: true, staj_id: rows[0].staj_id };
    } catch (err) {
      throw mapPgError(err, 'Staj silme');
    }
  },
};

export const yetkinlikRepo = {
  async create(input) {
    try {
      const d = validateYetkinlikInput(input);
      const { rows } = await pool.query(
        `INSERT INTO yetkinlik (ad, kategori, aciklama)
         VALUES ($1, $2, $3)
         RETURNING yetkinlik_id, ad, kategori, aciklama`,
        [d.ad, d.kategori, d.aciklama]
      );
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Yetkinlik');
    }
  },

  async list() {
    try {
      const { rows } = await pool.query(
        `SELECT yetkinlik_id, ad, kategori, aciklama
         FROM yetkinlik
         ORDER BY yetkinlik_id ASC`
      );
      return rows;
    } catch (err) {
      throw mapPgError(err, 'Yetkinlik listeleme');
    }
  },

  async getById(id) {
    try {
      const validId = validateId(id, 'yetkinlik_id');
      const { rows } = await pool.query(
        `SELECT yetkinlik_id, ad, kategori, aciklama
         FROM yetkinlik WHERE yetkinlik_id = $1`,
        [validId]
      );
      return rows[0] || null;
    } catch (err) {
      throw mapPgError(err, 'Yetkinlik');
    }
  },

  async update(id, input) {
    try {
      const validId = validateId(id, 'yetkinlik_id');
      const d = validateYetkinlikInput(input);
      const { rows } = await pool.query(
        `UPDATE yetkinlik
         SET ad = $1, kategori = $2, aciklama = $3
         WHERE yetkinlik_id = $4
         RETURNING yetkinlik_id, ad, kategori, aciklama`,
        [d.ad, d.kategori, d.aciklama, validId]
      );
      if (!rows[0]) {
        throw new AppError('Güncellenecek yetkinlik bulunamadı.', 'NOT_FOUND', 404);
      }
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Yetkinlik güncelleme');
    }
  },

  async remove(id) {
    try {
      const validId = validateId(id, 'yetkinlik_id');
      const { rows } = await pool.query(
        `DELETE FROM yetkinlik WHERE yetkinlik_id = $1 RETURNING yetkinlik_id`,
        [validId]
      );
      if (!rows[0]) {
        throw new AppError('Silinecek yetkinlik bulunamadı.', 'NOT_FOUND', 404);
      }
      return { deleted: true, yetkinlik_id: rows[0].yetkinlik_id };
    } catch (err) {
      throw mapPgError(err, 'Yetkinlik silme');
    }
  },
};
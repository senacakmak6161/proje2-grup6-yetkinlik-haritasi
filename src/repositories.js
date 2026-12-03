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

export const firmaRepo = {
  async create(input) {
    try {
      const d = validateFirmaInput(input);
      const { rows } = await pool.query(
        `INSERT INTO firma (ad, sektor_id, sehir, web_sitesi)
         VALUES ($1, $2, $3, $4)
         RETURNING firma_id, ad, sektor_id, sehir, web_sitesi`,
        [d.ad, d.sektor_id, d.sehir, d.web_sitesi]
      );
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Firma');
    }
  },

  async list() {
    try {
      const { rows } = await pool.query(
        `SELECT f.firma_id, f.ad, f.sektor_id, s.ad AS sektor_ad, f.sehir, f.web_sitesi
         FROM firma f
         JOIN sektor s ON s.sektor_id = f.sektor_id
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
        `SELECT firma_id, ad, sektor_id, sehir, web_sitesi
         FROM firma WHERE firma_id = $1`,
        [validId]
      );
      return rows[0] || null;
    } catch (err) {
      throw mapPgError(err, 'Firma');
    }
  },

  async update(id, input) {
    try {
      const validId = validateId(id, 'firma_id');
      const d = validateFirmaInput(input);
      const { rows } = await pool.query(
        `UPDATE firma
         SET ad = $1, sektor_id = $2, sehir = $3, web_sitesi = $4
         WHERE firma_id = $5
         RETURNING firma_id, ad, sektor_id, sehir, web_sitesi`,
        [d.ad, d.sektor_id, d.sehir, d.web_sitesi, validId]
      );
      if (!rows[0]) {
        throw new AppError('Güncellenecek firma bulunamadı.', 'NOT_FOUND', 404);
      }
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Firma güncelleme');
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

export const stajRepo = {
  async create(input) {
    try {
      const d = validateStajInput(input);
      const { rows } = await pool.query(
        `INSERT INTO staj (firma_id, baslik, aciklama, durum)
         VALUES ($1, $2, $3, $4)
         RETURNING staj_id, firma_id, baslik, aciklama, durum`,
        [d.firma_id, d.baslik, d.aciklama, d.durum]
      );
      return rows[0];
    } catch (err) {
      throw mapPgError(err, 'Staj');
    }
  },

  async list() {
    try {
      const { rows } = await pool.query(
        `SELECT st.staj_id, st.firma_id, f.ad AS firma_ad, st.baslik, st.aciklama, st.durum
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
        `SELECT staj_id, firma_id, baslik, aciklama, durum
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
         SET firma_id = $1, baslik = $2, aciklama = $3, durum = $4
         WHERE staj_id = $5
         RETURNING staj_id, firma_id, baslik, aciklama, durum`,
        [d.firma_id, d.baslik, d.aciklama, d.durum, validId]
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
import crypto from 'node:crypto';
import { pool } from './db.js';

const SESSION_COOKIE = 'yetkinlik_sid';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Demo1234!';
const sessions = new Map();

export function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plainPassword, storedHash) {
  if (typeof plainPassword !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, keyHex] = parts;
  const derived = crypto.scryptSync(plainPassword, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

// seed.sql yer tutucularını gerçek scrypt özetine çevirir (zaten hash'lenmiş satırlara dokunmaz)
export async function ensureDemoPasswordHashes() {
  const { rows } = await pool.query(
    `SELECT kullanici_id, parola_ozeti
     FROM kullanici
     WHERE parola_ozeti LIKE 'SENTETIK-OZET-GECERSIZ-%'`
  );
  for (const row of rows) {
    const hashed = hashPassword(DEMO_PASSWORD);
    await pool.query(
      `UPDATE kullanici SET parola_ozeti = $1 WHERE kullanici_id = $2`,
      [hashed, row.kullanici_id]
    );
  }
}

export async function authenticateUser(eposta, parola) {
  if (typeof eposta !== 'string' || typeof parola !== 'string') return null;
  const cleanEmail = eposta.trim().toLowerCase();
  if (!cleanEmail || !parola) return null;

  const { rows } = await pool.query(
    `SELECT k.kullanici_id, k.eposta, k.parola_ozeti, k.rol, k.ogrenci_id, k.firma_id,
            o.ad AS ogrenci_ad, o.soyad AS ogrenci_soyad,
            f.ad AS firma_ad
     FROM kullanici k
     LEFT JOIN ogrenci o ON o.ogrenci_id = k.ogrenci_id
     LEFT JOIN firma f ON f.firma_id = k.firma_id
     WHERE LOWER(k.eposta) = $1`,
    [cleanEmail]
  );

  const user = rows[0];
  if (!user) return null;
  if (!verifyPassword(parola, user.parola_ozeti)) return null;

  return {
    kullanici_id: user.kullanici_id,
    eposta: user.eposta,
    rol: user.rol,
    ogrenci_id: user.ogrenci_id,
    firma_id: user.firma_id,
    displayName:
      user.rol === 'ogrenci'
        ? `${user.ogrenci_ad} ${user.ogrenci_soyad}`
        : user.rol === 'firma'
          ? user.firma_ad
          : 'Danışman',
  };
}

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

export function createSession(res, user) {
  const sid = crypto.randomBytes(32).toString('hex');
  sessions.set(sid, user);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(sid)}; HttpOnly; SameSite=Lax; Path=/`
  );
  return sid;
}

export function destroySession(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[SESSION_COOKIE];
  if (sid) {
    sessions.delete(sid);
  }
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
  );
}

export function attachSession(req, _res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[SESSION_COOKIE];
  req.user = sid && sessions.has(sid) ? sessions.get(sid) : null;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    const nextUrl = encodeURIComponent(req.originalUrl || '/');
    return res.redirect(`/giris?sonraki=${nextUrl}`);
  }
  return next();
}

export function getDemoPasswordHint() {
  return DEMO_PASSWORD;
}

export async function registerUser(input) {
  const rol = ['ogrenci', 'firma', 'danisman'].includes(input.rol) ? input.rol : 'ogrenci';
  const eposta = typeof input.eposta === 'string' ? input.eposta.trim().toLowerCase() : '';
  const parola = typeof input.parola === 'string' ? input.parola : '';
  const parolaTekrar = typeof input.parola_tekrar === 'string' ? input.parola_tekrar : '';

  const errors = [];
  if (!eposta || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta)) {
    errors.push('Geçerli bir e-posta adresi girin.');
  }
  if (parola.length < 6) {
    errors.push('Parola en az 6 karakter olmalıdır.');
  } else if (parola !== parolaTekrar) {
    errors.push('Parola ve parola tekrarı eşleşmiyor.');
  }

  let ad = '';
  let soyad = '';
  let bolum = '';
  let sinif = null;
  let firmaAd = '';
  let sektorId = null;
  let sehir = null;
  let webSitesi = null;

  if (rol === 'ogrenci') {
    ad = typeof input.ad === 'string' ? input.ad.trim() : '';
    soyad = typeof input.soyad === 'string' ? input.soyad.trim() : '';
    bolum = typeof input.bolum === 'string' ? input.bolum.trim() : '';
    sinif = Number(input.sinif);
    if (!ad) errors.push('Ad alanı zorunludur.');
    if (!soyad) errors.push('Soyad alanı zorunludur.');
    if (!bolum) errors.push('Bölüm alanı zorunludur.');
    if (!Number.isInteger(sinif) || sinif < 1 || sinif > 4) {
      errors.push('Sınıf 1 ile 4 arasında olmalıdır.');
    }
  } else if (rol === 'firma') {
    firmaAd = typeof input.firma_ad === 'string' ? input.firma_ad.trim() : '';
    sektorId = Number(input.sektor_id);
    sehir = typeof input.sehir === 'string' && input.sehir.trim() ? input.sehir.trim() : null;
    webSitesi = typeof input.web_sitesi === 'string' && input.web_sitesi.trim() ? input.web_sitesi.trim() : null;
    if (!firmaAd) errors.push('Firma adı zorunludur.');
    if (!Number.isInteger(sektorId) || sektorId <= 0) errors.push('Sektör seçimi zorunludur.');
  }

  if (errors.length > 0) {
    const err = new Error('Kayıt bilgileri geçersiz.');
    err.status = 400;
    err.errors = errors;
    throw err;
  }

  const hash = hashPassword(parola);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let ogrenciId = null;
    let firmaId = null;
    let displayName = 'Danışman';

    if (rol === 'ogrenci') {
      const ogrRes = await client.query(
        `INSERT INTO ogrenci (ad, soyad, eposta, bolum, sinif)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ogrenci_id`,
        [ad, soyad, eposta, bolum, sinif]
      );
      ogrenciId = ogrRes.rows[0].ogrenci_id;
      displayName = `${ad} ${soyad}`;
    } else if (rol === 'firma') {
      const firmaRes = await client.query(
        `INSERT INTO firma (ad, sektor_id, sehir, web_sitesi)
         VALUES ($1, $2, $3, $4)
         RETURNING firma_id`,
        [firmaAd, sektorId, sehir, webSitesi]
      );
      firmaId = firmaRes.rows[0].firma_id;
      displayName = firmaAd;
    }

    const userRes = await client.query(
      `INSERT INTO kullanici (eposta, parola_ozeti, rol, ogrenci_id, firma_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING kullanici_id`,
      [eposta, hash, rol, ogrenciId, firmaId]
    );

    await client.query('COMMIT');
    return {
      kullanici_id: userRes.rows[0].kullanici_id,
      eposta,
      rol,
      ogrenci_id: ogrenciId,
      firma_id: firmaId,
      displayName,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      const conflict = new Error(
        err.constraint && err.constraint.includes('firma')
          ? 'Bu firma adı zaten kayıtlı.'
          : 'Bu e-posta adresi zaten kayıtlı.'
      );
      conflict.status = 409;
      throw conflict;
    }
    throw err;
  } finally {
    client.release();
  }
}

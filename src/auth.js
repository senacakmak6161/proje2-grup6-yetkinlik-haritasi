import crypto from 'node:crypto';
import { pool } from './db.js';
import { replaceFirmaSektorleri } from './repositories.js';
import { validateSektorIds } from './validate.js';

const SESSION_COOKIE = 'yetkinlik_sid';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Demo1234!';
const ADVISOR_CODE = process.env.ADVISOR_INVITE_CODE || 'DANISMAN-2026';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function signSession(user) {
  const { _notifications, ...cleanUser } = user;
  const payload = Buffer.from(
    JSON.stringify({ ...cleanUser, exp: Date.now() + SESSION_TTL_MS })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySession(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || !data.kullanici_id || typeof data.exp !== 'number' || data.exp < Date.now()) {
      return null;
    }
    const { exp, ...user } = data;
    return user;
  } catch {
    return null;
  }
}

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
  if (!cleanEmail || !parola || parola.length > 128) return null;

  const { rows } = await pool.query(
    `SELECT k.kullanici_id, k.eposta, k.parola_ozeti, k.rol, k.ogrenci_id, k.firma_id,
            k.danisman_id, k.ad_soyad,
            o.ad AS ogrenci_ad, o.soyad AS ogrenci_soyad,
            f.ad AS firma_ad,
            d.ad AS danisman_ad, d.soyad AS danisman_soyad, d.unvan AS danisman_unvan
     FROM kullanici k
     LEFT JOIN ogrenci o ON o.ogrenci_id = k.ogrenci_id
     LEFT JOIN firma f ON f.firma_id = k.firma_id
     LEFT JOIN danisman d ON d.danisman_id = k.danisman_id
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
    danisman_id: user.danisman_id,
    firma_ad: user.firma_ad || null,
    displayName:
      user.rol === 'ogrenci'
        ? `${user.ogrenci_ad} ${user.ogrenci_soyad}`
        : user.rol === 'firma'
          ? user.ad_soyad || user.firma_ad
          : [user.danisman_unvan, user.danisman_ad, user.danisman_soyad].filter(Boolean).join(' ') || 'Danışman',
  };
}

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const raw = part.slice(idx + 1).trim();
    let val = raw;
    try {
      val = decodeURIComponent(raw);
    } catch {
      val = raw;
    }
    result[key] = val;
  }
  return result;
}

export function createSession(res, user) {
  const token = signSession(user);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
  );
  return token;
}

export function destroySession(_req, res) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
  );
}

export function attachSession(req, _res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  req.user = token ? verifySession(token) : null;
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

export async function changePassword(kullaniciId, currentPassword, newPassword, confirmPassword) {
  const errors = [];
  if (!currentPassword) errors.push('Mevcut parola zorunludur.');
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    errors.push('Yeni parola en az 6 karakter olmalıdır.');
  } else if (newPassword.length > 128) {
    errors.push('Yeni parola en fazla 128 karakter olabilir.');
  } else if (newPassword !== confirmPassword) {
    errors.push('Yeni parola ve tekrarı eşleşmiyor.');
  }
  if (errors.length > 0) {
    const err = new Error('Parola bilgileri geçersiz.');
    err.status = 400;
    err.errors = errors;
    throw err;
  }

  const { rows } = await pool.query(
    `SELECT parola_ozeti FROM kullanici WHERE kullanici_id = $1`,
    [kullaniciId]
  );
  if (!rows[0] || !verifyPassword(currentPassword, rows[0].parola_ozeti)) {
    const err = new Error('Mevcut parolanız hatalı.');
    err.status = 400;
    throw err;
  }

  const nextHash = hashPassword(newPassword);
  await pool.query(
    `UPDATE kullanici SET parola_ozeti = $1 WHERE kullanici_id = $2`,
    [nextHash, kullaniciId]
  );
}

export async function registerUser(input) {
  const rol = ['ogrenci', 'firma', 'danisman'].includes(input.rol) ? input.rol : 'ogrenci';
  const eposta = typeof input.eposta === 'string' ? input.eposta.trim().toLowerCase() : '';
  const parola = typeof input.parola === 'string' ? input.parola : '';
  const parolaTekrar = typeof input.parola_tekrar === 'string' ? input.parola_tekrar : '';

  const errors = [];
  if (!eposta || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta)) {
    errors.push('Geçerli bir e-posta adresi girin.');
  } else if (eposta.length > 255) {
    errors.push('E-posta adresi en fazla 255 karakter olabilir.');
  }
  if (parola.length < 6) {
    errors.push('Parola en az 6 karakter olmalıdır.');
  } else if (parola.length > 128) {
    errors.push('Parola en fazla 128 karakter olabilir.');
  } else if (parola !== parolaTekrar) {
    errors.push('Parola ve parola tekrarı eşleşmiyor.');
  }

  let ad = '';
  let soyad = '';
  let bolum = '';
  let sinif = null;
  let firmaAd = '';
  let sektorIds = [];
  let sehir = null;
  let webSitesi = null;
  let danismanId = null;
  let temsilciAdSoyad = '';
  let unvan = null;

  if (rol === 'ogrenci') {
    ad = typeof input.ad === 'string' ? input.ad.trim() : '';
    soyad = typeof input.soyad === 'string' ? input.soyad.trim() : '';
    bolum = typeof input.bolum === 'string' ? input.bolum.trim() : '';
    sinif = Number(input.sinif);
    if (!ad) errors.push('Ad alanı zorunludur.');
    else if (ad.length > 100) errors.push('Ad en fazla 100 karakter olabilir.');
    if (!soyad) errors.push('Soyad alanı zorunludur.');
    else if (soyad.length > 100) errors.push('Soyad en fazla 100 karakter olabilir.');
    if (!bolum) errors.push('Bölüm alanı zorunludur.');
    else if (bolum.length > 150) errors.push('Bölüm en fazla 150 karakter olabilir.');
    if (!Number.isInteger(sinif) || sinif < 1 || sinif > 4) {
      errors.push('Sınıf 1 ile 4 arasında olmalıdır.');
    }
    if (input.danisman_id !== undefined && input.danisman_id !== '') {
      danismanId = Number(input.danisman_id);
      if (!Number.isInteger(danismanId) || danismanId <= 0) {
        errors.push('Geçerli bir danışman seçin.');
        danismanId = null;
      }
    }
  } else if (rol === 'firma') {
    temsilciAdSoyad = typeof input.temsilci_ad_soyad === 'string' ? input.temsilci_ad_soyad.trim() : '';
    if (!temsilciAdSoyad) errors.push('Temsilci adı soyadı zorunludur.');
    else if (temsilciAdSoyad.length > 150) errors.push('Temsilci adı soyadı en fazla 150 karakter olabilir.');
    firmaAd = typeof input.firma_ad === 'string' ? input.firma_ad.trim() : '';
    try {
      sektorIds = validateSektorIds(input.sektor_id);
    } catch {
      sektorIds = [];
    }
    sehir = typeof input.sehir === 'string' && input.sehir.trim() ? input.sehir.trim() : null;
    webSitesi = typeof input.web_sitesi === 'string' && input.web_sitesi.trim() ? input.web_sitesi.trim() : null;
    if (!firmaAd) errors.push('Firma adı zorunludur.');
    else if (firmaAd.length > 150) errors.push('Firma adı en fazla 150 karakter olabilir.');
    if (sektorIds.length === 0) errors.push('En az bir sektör seçilmelidir.');
    if (sehir && sehir.length > 100) errors.push('Şehir en fazla 100 karakter olabilir.');
    if (webSitesi && webSitesi.length > 255) errors.push('Web sitesi en fazla 255 karakter olabilir.');
  } else if (rol === 'danisman') {
    ad = typeof input.d_ad === 'string' ? input.d_ad.trim() : '';
    soyad = typeof input.d_soyad === 'string' ? input.d_soyad.trim() : '';
    bolum = typeof input.d_bolum === 'string' ? input.d_bolum.trim() : '';
    unvan = typeof input.d_unvan === 'string' && input.d_unvan.trim() ? input.d_unvan.trim() : null;
    if (!ad) errors.push('Ad alanı zorunludur.');
    else if (ad.length > 100) errors.push('Ad en fazla 100 karakter olabilir.');
    if (!soyad) errors.push('Soyad alanı zorunludur.');
    else if (soyad.length > 100) errors.push('Soyad en fazla 100 karakter olabilir.');
    if (!bolum) errors.push('Bölüm alanı zorunludur.');
    else if (bolum.length > 150) errors.push('Bölüm en fazla 150 karakter olabilir.');
    if (unvan && unvan.length > 50) errors.push('Unvan en fazla 50 karakter olabilir.');
    const girilenKod = typeof input.danisman_kodu === 'string' ? input.danisman_kodu.trim().toUpperCase() : '';
    if (!girilenKod) {
      errors.push('Danışman (akademisyen) doğrulama kodu zorunludur.');
    } else {
      const a = crypto.createHash('sha256').update(girilenKod).digest();
      const b = crypto.createHash('sha256').update(ADVISOR_CODE.toUpperCase()).digest();
      if (!crypto.timingSafeEqual(a, b)) {
        errors.push('Danışman doğrulama kodu hatalı. Bölüm başkanlığından alınan yetki kodunu girin.');
      }
    }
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
    let yeniDanismanId = null;
    let firmaAdi = null;
    let displayName = 'Danışman';

    if (rol === 'ogrenci') {
      const ogrRes = await client.query(
        `INSERT INTO ogrenci (ad, soyad, eposta, bolum, sinif, danisman_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ogrenci_id`,
        [ad, soyad, eposta, bolum, sinif, danismanId]
      );
      ogrenciId = ogrRes.rows[0].ogrenci_id;
      displayName = `${ad} ${soyad}`;
    } else if (rol === 'firma') {
      const firmaRes = await client.query(
        `INSERT INTO firma (ad, sehir, web_sitesi)
         VALUES ($1, $2, $3)
         RETURNING firma_id`,
        [firmaAd, sehir, webSitesi]
      );
      firmaId = firmaRes.rows[0].firma_id;
      await replaceFirmaSektorleri(client, firmaId, sektorIds);
      firmaAdi = firmaAd;
      displayName = temsilciAdSoyad;
    } else if (rol === 'danisman') {
      const dRes = await client.query(
        `INSERT INTO danisman (ad, soyad, eposta, unvan, bolum)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING danisman_id`,
        [ad, soyad, eposta, unvan, bolum]
      );
      yeniDanismanId = dRes.rows[0].danisman_id;
      displayName = [unvan, ad, soyad].filter(Boolean).join(' ');
    }

    const userRes = await client.query(
      `INSERT INTO kullanici (eposta, parola_ozeti, rol, ogrenci_id, firma_id, danisman_id, ad_soyad)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING kullanici_id`,
      [eposta, hash, rol, ogrenciId, firmaId, yeniDanismanId, rol === 'firma' ? temsilciAdSoyad : null]
    );

    await client.query('COMMIT');
    return {
      kullanici_id: userRes.rows[0].kullanici_id,
      eposta,
      rol,
      ogrenci_id: ogrenciId,
      firma_id: firmaId,
      danisman_id: yeniDanismanId,
      firma_ad: firmaAdi,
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
    if (err.code === '23503') {
      const badRef = new Error(rol === 'ogrenci' ? 'Seçilen danışman bulunamadı.' : 'Seçilen sektör bulunamadı.');
      badRef.status = 400;
      throw badRef;
    }
    throw err;
  } finally {
    client.release();
  }
}

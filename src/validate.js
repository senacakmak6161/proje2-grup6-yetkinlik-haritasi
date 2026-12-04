export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.code = 'VALIDATION_ERROR';
    this.status = 400;
  }
}

function requireNonEmptyString(val, fieldName, maxLen) {
  if (typeof val !== 'string' || val.trim().length === 0) {
    throw new ValidationError(`${fieldName} zorunludur ve boş olamaz.`);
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

function requirePositiveInt(val, fieldName) {
  if (typeof val === 'boolean' || val === null || val === undefined || val === '') {
    throw new ValidationError(`${fieldName} pozitif tam sayı olmalıdır.`);
  }
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ValidationError(`${fieldName} pozitif tam sayı olmalıdır.`);
  }
  return num;
}

export function validateId(id, fieldName = 'id') {
  return requirePositiveInt(id, fieldName);
}

// Tek değer, dizi veya virgüllü metin olarak gelen sektör kimliklerini
// tekrarsız bir tam sayı listesine çevirir; en az bir sektör zorunludur.
export function validateSektorIds(val) {
  let list;
  if (Array.isArray(val)) list = val;
  else if (typeof val === 'string') list = val.split(',');
  else if (val === null || val === undefined) list = [];
  else list = [val];
  const ids = list
    .map((v) => (typeof v === 'string' ? v.trim() : v))
    .filter((v) => v !== '' && v !== null && v !== undefined)
    .map((v) => requirePositiveInt(v, 'sektor_id'));
  const unique = [...new Set(ids)];
  if (unique.length === 0) {
    throw new ValidationError('En az bir sektör seçilmelidir.');
  }
  if (unique.length > 20) {
    throw new ValidationError('En fazla 20 sektör seçilebilir.');
  }
  return unique;
}

export function validateFirmaInput(input) {
  return {
    ad: requireNonEmptyString(input?.ad, 'Firma adı', 150),
    sektor_ids: validateSektorIds(input?.sektor_ids ?? input?.sektor_id),
    sehir: optionalString(input?.sehir, 'Şehir', 100),
    web_sitesi: optionalString(input?.web_sitesi, 'Web sitesi', 255),
  };
}

// YYYY-AA-GG biçimindeki isteğe bağlı tarihi doğrular; boşsa null döner.
export function optionalDate(val, fieldName) {
  if (val === undefined || val === null || val === '') return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) throw new ValidationError(`${fieldName} geçerli bir tarih olmalıdır.`);
    return val.toISOString().slice(0, 10);
  }
  const s = String(val).trim();
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) throw new ValidationError(`${fieldName} YYYY-AA-GG biçiminde olmalıdır.`);
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) {
    throw new ValidationError(`${fieldName} geçerli bir tarih olmalıdır.`);
  }
  return s;
}

function optionalPositiveInt(val, fieldName, max) {
  if (val === undefined || val === null || val === '') return null;
  const num = requirePositiveInt(val, fieldName);
  if (max && num > max) throw new ValidationError(`${fieldName} en fazla ${max} olabilir.`);
  return num;
}

export function validateStajInput(input) {
  const durum = requireNonEmptyString(input?.durum, 'Durum', 10);
  if (durum !== 'Açık' && durum !== 'Kapalı') {
    throw new ValidationError("Durum yalnızca 'Açık' veya 'Kapalı' olabilir.");
  }
  const son_basvuru_tarihi = optionalDate(input?.son_basvuru_tarihi, 'Son başvuru tarihi');
  const baslangic_tarihi = optionalDate(input?.baslangic_tarihi, 'Başlangıç tarihi');
  const bitis_tarihi = optionalDate(input?.bitis_tarihi, 'Bitiş tarihi');
  if (baslangic_tarihi && bitis_tarihi && bitis_tarihi < baslangic_tarihi) {
    throw new ValidationError('Bitiş tarihi başlangıç tarihinden önce olamaz.');
  }
  return {
    firma_id: requirePositiveInt(input?.firma_id, 'firma_id'),
    baslik: requireNonEmptyString(input?.baslik, 'Staj başlığı', 150),
    aciklama: optionalString(input?.aciklama, 'Açıklama', 1000),
    durum,
    son_basvuru_tarihi,
    baslangic_tarihi,
    bitis_tarihi,
    kontenjan: optionalPositiveInt(input?.kontenjan, 'Kontenjan', 1000),
  };
}

export function validateYetkinlikInput(input) {
  return {
    ad: requireNonEmptyString(input?.ad, 'Yetkinlik adı', 100),
    kategori: requireNonEmptyString(input?.kategori, 'Kategori', 100),
    aciklama: optionalString(input?.aciklama, 'Açıklama', 500),
  };
}
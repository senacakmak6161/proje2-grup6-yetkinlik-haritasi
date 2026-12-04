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

export function validateStajInput(input) {
  const durum = requireNonEmptyString(input?.durum, 'Durum', 10);
  if (durum !== 'Açık' && durum !== 'Kapalı') {
    throw new ValidationError("Durum yalnızca 'Açık' veya 'Kapalı' olabilir.");
  }
  return {
    firma_id: requirePositiveInt(input?.firma_id, 'firma_id'),
    baslik: requireNonEmptyString(input?.baslik, 'Staj başlığı', 150),
    aciklama: optionalString(input?.aciklama, 'Açıklama', 1000),
    durum,
  };
}

export function validateYetkinlikInput(input) {
  return {
    ad: requireNonEmptyString(input?.ad, 'Yetkinlik adı', 100),
    kategori: requireNonEmptyString(input?.kategori, 'Kategori', 100),
    aciklama: optionalString(input?.aciklama, 'Açıklama', 500),
  };
}
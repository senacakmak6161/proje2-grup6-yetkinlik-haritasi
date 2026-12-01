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

export function validateFirmaInput(input) {
  return {
    ad: requireNonEmptyString(input?.ad, 'Firma adı', 150),
    sektor_id: requirePositiveInt(input?.sektor_id, 'sektor_id'),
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
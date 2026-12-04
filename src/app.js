import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  attachSession,
  authenticateUser,
  changePassword,
  createSession,
  destroySession,
  getDemoPasswordHint,
  registerUser,
  requireAuth,
} from './auth.js';
import { AppError, firmaRepo, stajRepo, yetkinlikRepo } from './repositories.js';
import {
  dashboardRepo,
  karsilastirmaRepo,
  ogrenciRepo,
  raporRepo,
  sektorRepo,
  stajFilterRepo,
  stajYetkinlikRepo,
} from './extra-repositories.js';
import { ValidationError } from './validate.js';
import {
  renderCvRehberiPage,
  renderErrorPage,
  renderFirmaDetail,
  renderFirmaForm,
  renderFirmaList,
  renderHomePage,
  renderKarsilastirmaPage,
  renderLoginPage,
  renderRegisterPage,
  renderOgrenciDetail,
  renderOgrenciForm,
  renderOgrenciList,
  renderPasswordPage,
  renderRaporlarPage,
  renderSektorForm,
  renderSektorList,
  renderStajDetail,
  renderStajForm,
  renderStajList,
  renderYetkinlikForm,
  renderYetkinlikList,
} from './views.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function parsePositiveInt(val) {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function parseIntInRange(val, min, max) {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  if (!Number.isInteger(num) || num < min || num > max) return null;
  return num;
}

function sendForbidden(res, user, detail = 'Bu işlem için yetkiniz yok.') {
  return res.status(403).send(
    renderErrorPage({
      status: 403,
      title: 'Yetkiniz Yok',
      message: detail,
      user,
    })
  );
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.rol)) {
      return sendForbidden(res, req.user);
    }
    return next();
  };
}

function collectYetkinlikFieldErrors(body) {
  const errors = {};
  const ad = typeof body.ad === 'string' ? body.ad.trim() : '';
  const kategori = typeof body.kategori === 'string' ? body.kategori.trim() : '';
  const aciklama = typeof body.aciklama === 'string' ? body.aciklama.trim() : '';

  if (!ad) errors.ad = 'Yetkinlik adı zorunludur ve boş bırakılamaz.';
  else if (ad.length > 100) errors.ad = 'Yetkinlik adı en fazla 100 karakter olabilir.';

  if (!kategori) errors.kategori = 'Kategori zorunludur ve boş bırakılamaz.';
  else if (kategori.length > 100) errors.kategori = 'Kategori en fazla 100 karakter olabilir.';

  if (aciklama.length > 500) errors.aciklama = 'Açıklama en fazla 500 karakter olabilir.';
  return errors;
}

// Formdan tek değer ya da dizi olarak gelen sektör seçimlerini geçerli kimlik listesine çevirir.
function toSektorIdList(val) {
  const list = Array.isArray(val) ? val : val === undefined || val === null ? [] : [val];
  return [...new Set(list.map((v) => parsePositiveInt(v)).filter(Boolean))];
}

function collectSektorFieldErrors(body) {
  const errors = {};
  const ad = typeof body.ad === 'string' ? body.ad.trim() : '';
  const aciklama = typeof body.aciklama === 'string' ? body.aciklama.trim() : '';

  if (!ad) errors.ad = 'Sektör adı zorunludur ve boş bırakılamaz.';
  else if (ad.length > 100) errors.ad = 'Sektör adı en fazla 100 karakter olabilir.';

  if (aciklama.length > 500) errors.aciklama = 'Açıklama en fazla 500 karakter olabilir.';
  return errors;
}

function collectFirmaFieldErrors(body) {
  const errors = {};
  const ad = typeof body.ad === 'string' ? body.ad.trim() : '';
  const sektorIds = toSektorIdList(body.sektor_id);
  const sehir = typeof body.sehir === 'string' ? body.sehir.trim() : '';
  const webSitesi = typeof body.web_sitesi === 'string' ? body.web_sitesi.trim() : '';

  if (!ad) errors.ad = 'Firma adı zorunludur ve boş bırakılamaz.';
  else if (ad.length > 150) errors.ad = 'Firma adı en fazla 150 karakter olabilir.';

  if (sektorIds.length === 0) errors.sektor_id = 'En az bir sektör seçilmelidir.';
  if (sehir.length > 100) errors.sehir = 'Şehir en fazla 100 karakter olabilir.';
  if (webSitesi.length > 255) errors.web_sitesi = 'Web sitesi en fazla 255 karakter olabilir.';
  return errors;
}

function collectStajFieldErrors(body) {
  const errors = {};
  const firmaId = parsePositiveInt(body.firma_id);
  const baslik = typeof body.baslik === 'string' ? body.baslik.trim() : '';
  const durum = typeof body.durum === 'string' ? body.durum.trim() : '';
  const aciklama = typeof body.aciklama === 'string' ? body.aciklama.trim() : '';

  if (!firmaId) errors.firma_id = 'Geçerli bir firma seçilmelidir.';
  if (!baslik) errors.baslik = 'Staj başlığı zorunludur ve boş bırakılamaz.';
  else if (baslik.length > 150) errors.baslik = 'Staj başlığı en fazla 150 karakter olabilir.';

  if (durum !== 'Açık' && durum !== 'Kapalı') {
    errors.durum = "İlan durumu yalnızca 'Açık' veya 'Kapalı' olabilir.";
  }
  if (aciklama.length > 1000) errors.aciklama = 'Açıklama en fazla 1000 karakter olabilir.';
  return errors;
}

function collectOgrenciFieldErrors(body) {
  const errors = {};
  const ad = typeof body.ad === 'string' ? body.ad.trim() : '';
  const soyad = typeof body.soyad === 'string' ? body.soyad.trim() : '';
  const eposta = typeof body.eposta === 'string' ? body.eposta.trim() : '';
  const bolum = typeof body.bolum === 'string' ? body.bolum.trim() : '';
  const sinif = parseIntInRange(body.sinif, 1, 4);

  if (!ad) errors.ad = 'Ad zorunludur ve boş bırakılamaz.';
  else if (ad.length > 100) errors.ad = 'Ad en fazla 100 karakter olabilir.';

  if (!soyad) errors.soyad = 'Soyad zorunludur ve boş bırakılamaz.';
  else if (soyad.length > 100) errors.soyad = 'Soyad en fazla 100 karakter olabilir.';

  if (!eposta) errors.eposta = 'E-posta zorunludur ve boş bırakılamaz.';
  else if (!eposta.includes('@') || eposta.length > 255) {
    errors.eposta = 'Geçerli bir e-posta adresi girin (en fazla 255 karakter).';
  }

  if (!bolum) errors.bolum = 'Bölüm zorunludur ve boş bırakılamaz.';
  else if (bolum.length > 150) errors.bolum = 'Bölüm en fazla 150 karakter olabilir.';

  if (!sinif) errors.sinif = 'Sınıf 1 ile 4 arasında seçilmelidir.';
  return errors;
}

function extractFlash(req) {
  return {
    successMessage: typeof req.query.mesaj === 'string' ? req.query.mesaj : '',
    errorMessage: typeof req.query.hata === 'string' ? req.query.hata : '',
  };
}

function getHttpStatus(err) {
  if (err instanceof ValidationError) return 400;
  if (err instanceof AppError) return err.status || 400;
  return 500;
}

function safeRedirectTarget(raw) {
  if (
    typeof raw === 'string' &&
    raw.startsWith('/') &&
    !raw.startsWith('//') &&
    !raw.includes('\\') &&
    !raw.startsWith('/giris') &&
    !raw.startsWith('/kayit') &&
    !raw.startsWith('/cikis')
  ) {
    return raw;
  }
  return '/';
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });

  app.use(express.urlencoded({ extended: false }));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use(attachSession);

  app.get('/giris', (req, res) => {
    if (req.user) {
      return res.redirect('/');
    }
    const { successMessage, errorMessage } = extractFlash(req);
    const sonraki = safeRedirectTarget(req.query.sonraki);
    return res.send(
      renderLoginPage({
        successMessage,
        errorMessage,
        demoPassword: getDemoPasswordHint(),
        sonraki,
      })
    );
  });

  app.post('/giris', async (req, res, next) => {
    try {
      const eposta = typeof req.body.eposta === 'string' ? req.body.eposta.trim() : '';
      const parola = typeof req.body.parola === 'string' ? req.body.parola : '';
      const sonraki = safeRedirectTarget(req.body.sonraki);

      const user = await authenticateUser(eposta, parola);
      if (!user) {
        return res.status(401).send(
          renderLoginPage({
            values: { eposta },
            errorMessage: 'E-posta veya parola hatalı.',
            demoPassword: getDemoPasswordHint(),
            sonraki,
          })
        );
      }

      createSession(res, user);
      return res.redirect(sonraki);
    } catch (err) {
      return next(err);
    }
  });

  app.post('/cikis', (req, res) => {
    destroySession(req, res);
    const mesaj = encodeURIComponent('Oturumunuz güvenli biçimde kapatıldı.');
    return res.redirect(`/giris?mesaj=${mesaj}`);
  });

  app.get('/kayit', async (req, res, next) => {
    if (req.user) {
      return res.redirect('/');
    }
    try {
      const sektorler = await sektorRepo.list();
      return res.send(renderRegisterPage({ sektorler }));
    } catch (err) {
      return next(err);
    }
  });

  app.post('/kayit', async (req, res, next) => {
    try {
      const user = await registerUser(req.body);
      createSession(res, user);
      const mesaj = encodeURIComponent('Hesabınız oluşturuldu, hoş geldiniz.');
      return res.redirect(`/?mesaj=${mesaj}`);
    } catch (err) {
      if (err.status === 400 || err.status === 409) {
        const sektorler = await sektorRepo.list();
        return res.status(err.status).send(
          renderRegisterPage({
            values: req.body,
            errorMessage: err.message,
            errorList: err.errors || [],
            sektorler,
          })
        );
      }
      return next(err);
    }
  });

  app.use(requireAuth);

  app.get('/', async (req, res, next) => {
    try {
      const [ogrenciler, yetkinlikler, sektorler, firmalar, stajlar, topYetkinlikler] = await Promise.all([
        dashboardRepo.listOgrenciFiltered(),
        yetkinlikRepo.list(),
        sektorRepo.list(),
        firmaRepo.list(),
        stajRepo.list(),
        raporRepo.enCokTalepEdilenYetkinlikler(),
      ]);

      const [studentMatches, firmaStajlar] = await Promise.all([
        req.user.rol === 'ogrenci' ? dashboardRepo.getStudentBestMatches(req.user.ogrenci_id) : Promise.resolve([]),
        req.user.rol === 'firma' ? dashboardRepo.getFirmaStajSummary(req.user.firma_id) : Promise.resolve([]),
      ]);

      res.send(
        renderHomePage({
          user: req.user,
          stajlar,
          yetkinlikler,
          topYetkinlikler,
          ogrenciler,
          studentMatches,
          firmaStajlar,
          counts: {
            ogrenci: ogrenciler.length,
            yetkinlik: yetkinlikler.length,
            sektor: sektorler.length,
            firma: firmalar.length,
            staj: stajlar.length,
          },
        })
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/ogrenciler', requireRole('danisman'), async (req, res, next) => {
    try {
      const sinifVal = parseIntInRange(req.query.sinif, 1, 4);
      const filters = {
        q: typeof req.query.q === 'string' ? req.query.q.trim() : '',
        sinif: sinifVal ? String(sinifVal) : '',
      };
      const items = await dashboardRepo.listOgrenciFiltered(filters);
      const { successMessage, errorMessage } = extractFlash(req);
      res.send(renderOgrenciList({ items, filters, user: req.user, successMessage, errorMessage }));
    } catch (err) {
      next(err);
    }
  });

  app.get('/ogrenciler/:id', requireRole('ogrenci', 'danisman'), async (req, res, next) => {
    try {
      const targetId = parsePositiveInt(req.params.id);
      if (!targetId) {
        return res.status(400).send(
          renderErrorPage({ status: 400, title: 'Geçersiz Kimlik', message: 'ogrenci_id pozitif tam sayı olmalıdır.', user: req.user })
        );
      }
      if (req.user.rol === 'ogrenci' && Number(req.user.ogrenci_id) !== targetId) {
        return sendForbidden(res, req.user, 'Başka bir öğrencinin profilini görüntüleme yetkiniz yok.');
      }

      const ogrenci = await ogrenciRepo.getById(targetId);
      if (!ogrenci) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Öğrenci Bulunamadı', message: 'Öğrenci kaydı bulunamadı.', user: req.user })
        );
      }
      const [yetkinlikler, tumYetkinlikler] = await Promise.all([
        ogrenciRepo.listYetkinlikler(ogrenci.ogrenci_id),
        yetkinlikRepo.list(),
      ]);
      const { successMessage, errorMessage } = extractFlash(req);
      return res.send(
        renderOgrenciDetail({
          ogrenci,
          yetkinlikler,
          tumYetkinlikler,
          user: req.user,
          successMessage,
          errorMessage,
        })
      );
    } catch (err) {
      return next(err);
    }
  });

  app.get('/ogrenciler/:id/duzenle', requireRole('ogrenci'), async (req, res, next) => {
    try {
      const targetId = parsePositiveInt(req.params.id);
      if (!targetId || Number(req.user.ogrenci_id) !== targetId) {
        return sendForbidden(res, req.user, 'Başka bir öğrencinin profilini düzenleme yetkiniz yok.');
      }
      const item = await ogrenciRepo.getById(targetId);
      if (!item) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Öğrenci Bulunamadı', message: 'Öğrenci kaydı bulunamadı.', user: req.user })
        );
      }
      return res.send(renderOgrenciForm({ mode: 'edit', id: item.ogrenci_id, values: item, user: req.user }));
    } catch (err) {
      return next(err);
    }
  });

  app.post('/ogrenciler/:id/duzenle', requireRole('ogrenci'), async (req, res, next) => {
    const targetId = parsePositiveInt(req.params.id);
    if (!targetId || Number(req.user.ogrenci_id) !== targetId) {
      return sendForbidden(res, req.user, 'Başka bir öğrencinin profilini düzenleme yetkiniz yok.');
    }
    const values = {
      ad: req.body.ad || '',
      soyad: req.body.soyad || '',
      eposta: req.body.eposta || '',
      bolum: req.body.bolum || '',
      sinif: req.body.sinif || '',
    };
    const fieldErrors = collectOgrenciFieldErrors(req.body);
    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).send(
        renderOgrenciForm({
          mode: 'edit',
          id: targetId,
          values,
          fieldErrors,
          errorMessage: 'Öğrenci bilgileri eksik veya hatalı. Lütfen kontrol edin.',
          user: req.user,
        })
      );
    }

    try {
      const updated = await ogrenciRepo.update(targetId, { ...values, sinif: Number(values.sinif) });
      req.user.displayName = `${updated.ad} ${updated.soyad}`;
      req.user.eposta = updated.eposta;
      createSession(res, req.user);
      const mesaj = encodeURIComponent(`Profil bilgileriniz güncellendi.`);
      return res.redirect(`/ogrenciler/${updated.ogrenci_id}?mesaj=${mesaj}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const extraErrors = {};
        if (err.code === 'DUPLICATE_RECORD') {
          extraErrors.eposta = 'Bu e-posta adresi başka bir öğrenciye ait.';
        }
        return res.status(getHttpStatus(err)).send(
          renderOgrenciForm({
            mode: 'edit',
            id: targetId,
            values,
            fieldErrors: extraErrors,
            errorMessage: err.message,
            user: req.user,
          })
        );
      }
      return next(err);
    }
  });

  app.post('/ogrenciler/:id/yetkinlikler', requireRole('ogrenci'), async (req, res, next) => {
    const targetId = parsePositiveInt(req.params.id);
    if (!targetId || Number(req.user.ogrenci_id) !== targetId) {
      return sendForbidden(res, req.user, 'Başka bir öğrencinin yetkinliklerini değiştirme yetkiniz yok.');
    }
    try {
      const yetkinlikId = parsePositiveInt(req.body.yetkinlik_id);
      const seviye = parseIntInRange(req.body.seviye, 1, 5);
      if (!yetkinlikId) {
        return res.redirect(`/ogrenciler/${targetId}?hata=${encodeURIComponent('Lütfen geçerli bir yetkinlik seçin.')}`);
      }
      if (!seviye) {
        return res.redirect(`/ogrenciler/${targetId}?hata=${encodeURIComponent('Yetkinlik seviyesi 1 ile 5 arasında olmalıdır.')}`);
      }
      await ogrenciRepo.addYetkinlik(targetId, yetkinlikId, seviye);
      return res.redirect(`/ogrenciler/${targetId}?mesaj=${encodeURIComponent('Yetkinlik profilinize eklendi.')}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const hata =
          err.code === 'DUPLICATE_RECORD'
            ? 'Bu yetkinlik zaten profilinizde kayıtlı. Seviyesini tablodan güncelleyebilirsiniz.'
            : err.message;
        return res.redirect(`/ogrenciler/${targetId}?hata=${encodeURIComponent(hata)}`);
      }
      return next(err);
    }
  });

  app.post('/ogrenciler/:id/yetkinlikler/:yetkinlikId/guncelle', requireRole('ogrenci'), async (req, res, next) => {
    const targetId = parsePositiveInt(req.params.id);
    if (!targetId || Number(req.user.ogrenci_id) !== targetId) {
      return sendForbidden(res, req.user, 'Başka bir öğrencinin yetkinliklerini değiştirme yetkiniz yok.');
    }
    try {
      const seviye = parseIntInRange(req.body.seviye, 1, 5);
      if (!seviye) {
        return res.redirect(`/ogrenciler/${targetId}?hata=${encodeURIComponent('Yetkinlik seviyesi 1 ile 5 arasında olmalıdır.')}`);
      }
      await ogrenciRepo.updateYetkinlik(targetId, req.params.yetkinlikId, seviye);
      return res.redirect(`/ogrenciler/${targetId}?mesaj=${encodeURIComponent('Yetkinlik seviyesi güncellendi.')}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        return res.redirect(`/ogrenciler/${targetId}?hata=${encodeURIComponent(err.message)}`);
      }
      return next(err);
    }
  });

  app.post('/ogrenciler/:id/yetkinlikler/:yetkinlikId/sil', requireRole('ogrenci'), async (req, res, next) => {
    const targetId = parsePositiveInt(req.params.id);
    if (!targetId || Number(req.user.ogrenci_id) !== targetId) {
      return sendForbidden(res, req.user, 'Başka bir öğrencinin yetkinliklerini silme yetkiniz yok.');
    }
    try {
      await ogrenciRepo.removeYetkinlik(targetId, req.params.yetkinlikId);
      return res.redirect(`/ogrenciler/${targetId}?mesaj=${encodeURIComponent('Yetkinlik profilinizden kaldırıldı.')}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        return res.redirect(`/ogrenciler/${targetId}?hata=${encodeURIComponent(err.message)}`);
      }
      return next(err);
    }
  });

  app.get('/yetkinlikler', async (req, res, next) => {
    try {
      const filters = {
        q: typeof req.query.q === 'string' ? req.query.q.trim() : '',
        kategori: typeof req.query.kategori === 'string' ? req.query.kategori.trim() : '',
      };
      const [items, kategoriler] = await Promise.all([
        dashboardRepo.listYetkinlikWithUsage(filters),
        dashboardRepo.listYetkinlikKategorileri(),
      ]);
      const { successMessage, errorMessage } = extractFlash(req);
      res.send(renderYetkinlikList({ items, kategoriler, filters, user: req.user, successMessage, errorMessage }));
    } catch (err) {
      next(err);
    }
  });

  app.get('/yetkinlikler/yeni', requireRole('danisman'), (req, res) => {
    res.send(renderYetkinlikForm({ mode: 'create', user: req.user }));
  });

  app.post('/yetkinlikler', requireRole('danisman'), async (req, res, next) => {
    const values = {
      ad: req.body.ad || '',
      kategori: req.body.kategori || '',
      aciklama: req.body.aciklama || '',
    };
    const fieldErrors = collectYetkinlikFieldErrors(req.body);
    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).send(
        renderYetkinlikForm({
          mode: 'create',
          values,
          fieldErrors,
          errorMessage: 'Formdaki zorunlu veya hatalı alanları düzeltip tekrar deneyin.',
          user: req.user,
        })
      );
    }

    try {
      const created = await yetkinlikRepo.create(values);
      return res.redirect(`/yetkinlikler?mesaj=${encodeURIComponent(`"${created.ad}" yetkinliği başarıyla eklendi.`)}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const extraErrors = {};
        if (err.code === 'DUPLICATE_RECORD') {
          extraErrors.ad = 'Bu isimde bir yetkinlik zaten kayıtlı. Farklı bir yetkinlik adı girin.';
        }
        return res.status(getHttpStatus(err)).send(
          renderYetkinlikForm({ mode: 'create', values, fieldErrors: extraErrors, errorMessage: err.message, user: req.user })
        );
      }
      return next(err);
    }
  });

  app.get('/yetkinlikler/:id/duzenle', requireRole('danisman'), async (req, res, next) => {
    try {
      const item = await yetkinlikRepo.getById(req.params.id);
      if (!item) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Yetkinlik Bulunamadı', message: 'Yetkinlik kaydı bulunamadı.', user: req.user })
        );
      }
      return res.send(renderYetkinlikForm({ mode: 'edit', id: item.yetkinlik_id, values: item, user: req.user }));
    } catch (err) {
      if (err instanceof ValidationError) {
        return res.status(400).send(
          renderErrorPage({ status: 400, title: 'Geçersiz Kimlik', message: err.message, user: req.user })
        );
      }
      return next(err);
    }
  });

  app.post('/yetkinlikler/:id/duzenle', requireRole('danisman'), async (req, res, next) => {
    const values = {
      ad: req.body.ad || '',
      kategori: req.body.kategori || '',
      aciklama: req.body.aciklama || '',
    };
    const fieldErrors = collectYetkinlikFieldErrors(req.body);
    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).send(
        renderYetkinlikForm({
          mode: 'edit',
          id: req.params.id,
          values,
          fieldErrors,
          errorMessage: 'Formdaki zorunlu veya hatalı alanları düzeltip tekrar deneyin.',
          user: req.user,
        })
      );
    }

    try {
      const updated = await yetkinlikRepo.update(req.params.id, values);
      return res.redirect(`/yetkinlikler?mesaj=${encodeURIComponent(`"${updated.ad}" yetkinliği güncellendi.`)}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        if (err.code === 'NOT_FOUND') {
          return res.status(404).send(
            renderErrorPage({ status: 404, title: 'Yetkinlik Bulunamadı', message: err.message, user: req.user })
          );
        }
        const extraErrors = {};
        if (err.code === 'DUPLICATE_RECORD') extraErrors.ad = 'Bu isimde başka bir yetkinlik zaten kayıtlı.';
        return res.status(getHttpStatus(err)).send(
          renderYetkinlikForm({ mode: 'edit', id: req.params.id, values, fieldErrors: extraErrors, errorMessage: err.message, user: req.user })
        );
      }
      return next(err);
    }
  });

  app.post('/yetkinlikler/:id/sil', requireRole('danisman'), async (req, res, next) => {
    try {
      await yetkinlikRepo.remove(req.params.id);
      return res.redirect(`/yetkinlikler?mesaj=${encodeURIComponent('Yetkinlik kaydı başarıyla silindi.')}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const hata =
          err.code === 'FOREIGN_KEY_CONFLICT'
            ? 'Bu yetkinlik bir öğrenci veya staj ilanı tarafından kullanıldığı için silinemez.'
            : err.message;
        return res.redirect(`/yetkinlikler?hata=${encodeURIComponent(hata)}`);
      }
      return next(err);
    }
  });

  app.get('/sektorler', requireRole('danisman'), async (req, res, next) => {
    try {
      const items = await sektorRepo.list();
      const { successMessage, errorMessage } = extractFlash(req);
      res.send(renderSektorList({ items, user: req.user, successMessage, errorMessage }));
    } catch (err) {
      next(err);
    }
  });

  app.get('/sektorler/yeni', requireRole('danisman'), (req, res) => {
    res.send(renderSektorForm({ mode: 'create', user: req.user }));
  });

  app.post('/sektorler', requireRole('danisman'), async (req, res, next) => {
    const values = { ad: req.body.ad || '', aciklama: req.body.aciklama || '' };
    const fieldErrors = collectSektorFieldErrors(req.body);
    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).send(
        renderSektorForm({
          mode: 'create',
          values,
          fieldErrors,
          errorMessage: 'Sektör bilgileri eksik veya hatalı. Lütfen kontrol edin.',
          user: req.user,
        })
      );
    }
    try {
      const created = await sektorRepo.create(values);
      return res.redirect(`/sektorler?mesaj=${encodeURIComponent(`"${created.ad}" sektörü başarıyla eklendi.`)}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const extraErrors = {};
        if (err.code === 'DUPLICATE_RECORD') extraErrors.ad = 'Bu isimde bir sektör zaten kayıtlı.';
        return res.status(getHttpStatus(err)).send(
          renderSektorForm({ mode: 'create', values, fieldErrors: extraErrors, errorMessage: err.message, user: req.user })
        );
      }
      return next(err);
    }
  });

  app.get('/sektorler/:id/duzenle', requireRole('danisman'), async (req, res, next) => {
    try {
      const item = await sektorRepo.getById(req.params.id);
      if (!item) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Sektör Bulunamadı', message: 'Sektör kaydı bulunamadı.', user: req.user })
        );
      }
      return res.send(renderSektorForm({ mode: 'edit', id: item.sektor_id, values: item, user: req.user }));
    } catch (err) {
      if (err instanceof ValidationError) {
        return res.status(400).send(
          renderErrorPage({ status: 400, title: 'Geçersiz Kimlik', message: err.message, user: req.user })
        );
      }
      return next(err);
    }
  });

  app.post('/sektorler/:id/duzenle', requireRole('danisman'), async (req, res, next) => {
    const values = { ad: req.body.ad || '', aciklama: req.body.aciklama || '' };
    const fieldErrors = collectSektorFieldErrors(req.body);
    if (Object.keys(fieldErrors).length > 0) {
      return res.status(400).send(
        renderSektorForm({
          mode: 'edit',
          id: req.params.id,
          values,
          fieldErrors,
          errorMessage: 'Sektör bilgileri eksik veya hatalı. Lütfen kontrol edin.',
          user: req.user,
        })
      );
    }
    try {
      const updated = await sektorRepo.update(req.params.id, values);
      return res.redirect(`/sektorler?mesaj=${encodeURIComponent(`"${updated.ad}" sektörü güncellendi.`)}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        if (err.code === 'NOT_FOUND') {
          return res.status(404).send(
            renderErrorPage({ status: 404, title: 'Sektör Bulunamadı', message: err.message, user: req.user })
          );
        }
        const extraErrors = {};
        if (err.code === 'DUPLICATE_RECORD') extraErrors.ad = 'Bu isimde başka bir sektör zaten kayıtlı.';
        return res.status(getHttpStatus(err)).send(
          renderSektorForm({ mode: 'edit', id: req.params.id, values, fieldErrors: extraErrors, errorMessage: err.message, user: req.user })
        );
      }
      return next(err);
    }
  });

  app.post('/sektorler/:id/sil', requireRole('danisman'), async (req, res, next) => {
    try {
      await sektorRepo.remove(req.params.id);
      return res.redirect(`/sektorler?mesaj=${encodeURIComponent('Sektör kaydı başarıyla silindi.')}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const hata =
          err.code === 'FOREIGN_KEY_CONFLICT'
            ? 'Bu sektöre bağlı firmalar bulunduğu için sektör silinemez.'
            : err.message;
        return res.redirect(`/sektorler?hata=${encodeURIComponent(hata)}`);
      }
      return next(err);
    }
  });

  app.get('/firmalar', requireRole('ogrenci', 'firma', 'danisman'), async (req, res, next) => {
    try {
      let items = await firmaRepo.list();
      if (req.user.rol === 'firma') {
        items = items.filter((f) => Number(f.firma_id) === Number(req.user.firma_id));
      }
      const { successMessage, errorMessage } = extractFlash(req);
      res.send(renderFirmaList({ items, user: req.user, successMessage, errorMessage }));
    } catch (err) {
      next(err);
    }
  });

  app.get('/firmalar/:id', requireRole('ogrenci', 'firma', 'danisman'), async (req, res, next) => {
    try {
      const targetId = parsePositiveInt(req.params.id);
      if (!targetId) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Firma Bulunamadı', message: 'Firma kaydı bulunamadı.', user: req.user })
        );
      }
      const detail = await dashboardRepo.getFirmaDetail(targetId);
      if (!detail) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Firma Bulunamadı', message: 'Firma kaydı bulunamadı.', user: req.user })
        );
      }
      return res.send(renderFirmaDetail({ detail, user: req.user }));
    } catch (err) {
      return next(err);
    }
  });

  app.get('/firmalar/:id/duzenle', requireRole('firma'), async (req, res, next) => {
    try {
      const targetId = parsePositiveInt(req.params.id);
      if (!targetId || Number(req.user.firma_id) !== targetId) {
        return sendForbidden(res, req.user, 'Başka bir firmanın profilini düzenleme yetkiniz yok.');
      }
      const [item, sektorler] = await Promise.all([firmaRepo.getById(targetId), sektorRepo.list()]);
      if (!item) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Firma Bulunamadı', message: 'Firma kaydı bulunamadı.', user: req.user })
        );
      }
      return res.send(renderFirmaForm({ mode: 'edit', id: item.firma_id, values: item, sektorler, user: req.user }));
    } catch (err) {
      return next(err);
    }
  });

  app.post('/firmalar/:id/duzenle', requireRole('firma'), async (req, res, next) => {
    const targetId = parsePositiveInt(req.params.id);
    if (!targetId || Number(req.user.firma_id) !== targetId) {
      return sendForbidden(res, req.user, 'Başka bir firmanın profilini düzenleme yetkiniz yok.');
    }
    const values = {
      ad: req.body.ad || '',
      sektor_ids: toSektorIdList(req.body.sektor_id),
      sehir: req.body.sehir || '',
      web_sitesi: req.body.web_sitesi || '',
    };
    const fieldErrors = collectFirmaFieldErrors(req.body);
    try {
      const sektorler = await sektorRepo.list();
      if (Object.keys(fieldErrors).length > 0) {
        return res.status(400).send(
          renderFirmaForm({
            mode: 'edit',
            id: targetId,
            values,
            sektorler,
            fieldErrors,
            errorMessage: 'Firma bilgileri eksik veya hatalı. Lütfen kontrol edin.',
            user: req.user,
          })
        );
      }
      const updated = await firmaRepo.update(targetId, {
        ad: values.ad,
        sektor_ids: values.sektor_ids,
        sehir: values.sehir,
        web_sitesi: values.web_sitesi,
      });
      req.user.displayName = updated.ad;
      createSession(res, req.user);
      return res.redirect(`/firmalar?mesaj=${encodeURIComponent(`"${updated.ad}" firması güncellendi.`)}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const sektorler = await sektorRepo.list();
        const extraErrors = {};
        if (err.code === 'DUPLICATE_RECORD') extraErrors.ad = 'Bu isimde başka bir firma zaten kayıtlı.';
        return res.status(getHttpStatus(err)).send(
          renderFirmaForm({ mode: 'edit', id: targetId, values, sektorler, fieldErrors: extraErrors, errorMessage: err.message, user: req.user })
        );
      }
      return next(err);
    }
  });

  app.post('/firmalar/:id/sil', requireRole('firma'), async (req, res, next) => {
    const targetId = parsePositiveInt(req.params.id);
    if (!targetId || Number(req.user.firma_id) !== targetId) {
      return sendForbidden(res, req.user, 'Başka bir firmayı silme yetkiniz yok.');
    }
    try {
      await firmaRepo.remove(targetId);
      destroySession(req, res);
      return res.redirect(`/giris?mesaj=${encodeURIComponent('Firma kaydı silindi ve oturumunuz kapatıldı.')}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const hata =
          err.code === 'FOREIGN_KEY_CONFLICT'
            ? 'Bu firmaya bağlı staj ilanları veya temsilci hesapları bulunduğu için firma silinemez.'
            : err.message;
        return res.redirect(`/firmalar?hata=${encodeURIComponent(hata)}`);
      }
      return next(err);
    }
  });

  app.get('/stajlar', async (req, res, next) => {
    try {
      const yId = parsePositiveInt(req.query.yetkinlik_id);
      const sId = parsePositiveInt(req.query.sektor_id);
      const fId = parsePositiveInt(req.query.firma_id);
      const minLvl = parseIntInRange(req.query.min_seviye, 1, 5);
      const rawDurum = typeof req.query.durum === 'string' ? req.query.durum.trim() : '';
      const filters = {
        yetkinlik_id: yId ? String(yId) : '',
        sektor_id: sId ? String(sId) : '',
        firma_id: fId ? String(fId) : '',
        min_seviye: minLvl ? String(minLvl) : '',
        durum: rawDurum === 'Açık' || rawDurum === 'Kapalı' ? rawDurum : '',
      };

      const [items, yetkinlikler, sektorler, firmalar] = await Promise.all([
        stajFilterRepo.listFiltered(filters),
        yetkinlikRepo.list(),
        sektorRepo.list(),
        firmaRepo.list(),
      ]);
      const { successMessage, errorMessage } = extractFlash(req);
      res.send(
        renderStajList({
          items,
          yetkinlikler,
          sektorler,
          firmalar,
          filters,
          user: req.user,
          successMessage,
          errorMessage,
        })
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/stajlar/yeni', requireRole('firma'), async (req, res, next) => {
    try {
      const ownFirma = await firmaRepo.getById(req.user.firma_id);
      res.send(renderStajForm({ mode: 'create', firmalar: ownFirma ? [ownFirma] : [], user: req.user }));
    } catch (err) {
      next(err);
    }
  });

  app.post('/stajlar', requireRole('firma'), async (req, res, next) => {
    const requestedFirmaId = parsePositiveInt(req.body.firma_id);
    if (requestedFirmaId && requestedFirmaId !== Number(req.user.firma_id)) {
      return sendForbidden(res, req.user, 'Başka bir firma adına staj ilanı açma yetkiniz yok.');
    }
    const values = {
      firma_id: String(req.user.firma_id),
      baslik: req.body.baslik || '',
      durum: req.body.durum || '',
      aciklama: req.body.aciklama || '',
    };
    const fieldErrors = collectStajFieldErrors(values);

    try {
      const ownFirma = await firmaRepo.getById(req.user.firma_id);
      if (Object.keys(fieldErrors).length > 0) {
        return res.status(400).send(
          renderStajForm({
            mode: 'create',
            values,
            firmalar: ownFirma ? [ownFirma] : [],
            fieldErrors,
            errorMessage: 'Staj ilanı bilgileri eksik veya hatalı. Lütfen kontrol edin.',
            user: req.user,
          })
        );
      }

      const created = await stajRepo.create({
        firma_id: Number(req.user.firma_id),
        baslik: values.baslik,
        durum: values.durum,
        aciklama: values.aciklama,
      });
      return res.redirect(`/stajlar/${created.staj_id}?mesaj=${encodeURIComponent(`"${created.baslik}" staj pozisyonu oluşturuldu.`)}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const ownFirma = await firmaRepo.getById(req.user.firma_id);
        return res.status(getHttpStatus(err)).send(
          renderStajForm({
            mode: 'create',
            values,
            firmalar: ownFirma ? [ownFirma] : [],
            errorMessage: err.message,
            user: req.user,
          })
        );
      }
      return next(err);
    }
  });

  app.get('/stajlar/:id', async (req, res, next) => {
    try {
      const staj = await stajYetkinlikRepo.getStajDetail(req.params.id);
      if (!staj) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Staj Pozisyonu Bulunamadı', message: 'Staj pozisyonu bulunamadı.', user: req.user })
        );
      }
      const canSeeCandidates =
        req.user.rol === 'danisman' ||
        (req.user.rol === 'firma' && Number(req.user.firma_id) === Number(staj.firma_id));
      const [yetkinlikler, tumYetkinlikler, matchingStudents] = await Promise.all([
        stajYetkinlikRepo.listByStaj(staj.staj_id),
        yetkinlikRepo.list(),
        canSeeCandidates ? dashboardRepo.getStajMatchingStudents(staj.staj_id) : Promise.resolve([]),
      ]);
      const { successMessage, errorMessage } = extractFlash(req);
      return res.send(
        renderStajDetail({
          staj,
          yetkinlikler,
          tumYetkinlikler,
          matchingStudents,
          user: req.user,
          successMessage,
          errorMessage,
        })
      );
    } catch (err) {
      if (err instanceof ValidationError) {
        return res.status(400).send(
          renderErrorPage({ status: 400, title: 'Geçersiz Kimlik', message: err.message, user: req.user })
        );
      }
      return next(err);
    }
  });

  app.get('/stajlar/:id/duzenle', requireRole('firma'), async (req, res, next) => {
    try {
      const stajId = parsePositiveInt(req.params.id);
      const item = stajId ? await stajRepo.getById(stajId) : null;
      if (!item) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Staj Pozisyonu Bulunamadı', message: 'Staj pozisyonu bulunamadı.', user: req.user })
        );
      }
      if (Number(item.firma_id) !== Number(req.user.firma_id)) {
        return sendForbidden(res, req.user, 'Başka bir firmanın staj ilanını düzenleme yetkiniz yok.');
      }
      const ownFirma = await firmaRepo.getById(req.user.firma_id);
      return res.send(
        renderStajForm({
          mode: 'edit',
          id: item.staj_id,
          values: item,
          firmalar: ownFirma ? [ownFirma] : [],
          user: req.user,
        })
      );
    } catch (err) {
      return next(err);
    }
  });

  app.post('/stajlar/:id/duzenle', requireRole('firma'), async (req, res, next) => {
    try {
      const stajId = parsePositiveInt(req.params.id);
      const existing = stajId ? await stajRepo.getById(stajId) : null;
      if (!existing) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Staj Pozisyonu Bulunamadı', message: 'Staj pozisyonu bulunamadı.', user: req.user })
        );
      }
      if (Number(existing.firma_id) !== Number(req.user.firma_id)) {
        return sendForbidden(res, req.user, 'Başka bir firmanın staj ilanını düzenleme yetkiniz yok.');
      }

      const values = {
        firma_id: String(req.user.firma_id),
        baslik: req.body.baslik || '',
        durum: req.body.durum || '',
        aciklama: req.body.aciklama || '',
      };
      const fieldErrors = collectStajFieldErrors(values);
      const ownFirma = await firmaRepo.getById(req.user.firma_id);
      if (Object.keys(fieldErrors).length > 0) {
        return res.status(400).send(
          renderStajForm({
            mode: 'edit',
            id: existing.staj_id,
            values,
            firmalar: ownFirma ? [ownFirma] : [],
            fieldErrors,
            errorMessage: 'Staj ilanı bilgileri eksik veya hatalı. Lütfen kontrol edin.',
            user: req.user,
          })
        );
      }

      const updated = await stajRepo.update(existing.staj_id, {
        firma_id: Number(req.user.firma_id),
        baslik: values.baslik,
        durum: values.durum,
        aciklama: values.aciklama,
      });
      return res.redirect(`/stajlar?mesaj=${encodeURIComponent(`"${updated.baslik}" staj pozisyonu güncellendi.`)}`);
    } catch (err) {
      return next(err);
    }
  });

  app.post('/stajlar/:id/sil', requireRole('firma'), async (req, res, next) => {
    try {
      const stajId = parsePositiveInt(req.params.id);
      const existing = stajId ? await stajRepo.getById(stajId) : null;
      if (!existing) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Staj Pozisyonu Bulunamadı', message: 'Staj pozisyonu bulunamadı.', user: req.user })
        );
      }
      if (Number(existing.firma_id) !== Number(req.user.firma_id)) {
        return sendForbidden(res, req.user, 'Başka bir firmanın staj ilanını silme yetkiniz yok.');
      }
      await stajRepo.remove(existing.staj_id);
      return res.redirect(`/stajlar?mesaj=${encodeURIComponent('Staj pozisyonu başarıyla silindi.')}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        return res.redirect(`/stajlar?hata=${encodeURIComponent(err.message)}`);
      }
      return next(err);
    }
  });

  app.post('/stajlar/:id/yetkinlikler', requireRole('firma'), async (req, res, next) => {
    try {
      const stajId = parsePositiveInt(req.params.id);
      const existing = stajId ? await stajRepo.getById(stajId) : null;
      if (!existing) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Staj Pozisyonu Bulunamadı', message: 'Staj pozisyonu bulunamadı.', user: req.user })
        );
      }
      if (Number(existing.firma_id) !== Number(req.user.firma_id)) {
        return sendForbidden(res, req.user, 'Başka bir firmanın staj yetkinliklerini değiştirme yetkiniz yok.');
      }
      const yetkinlikId = parsePositiveInt(req.body.yetkinlik_id);
      const minSeviye = parseIntInRange(req.body.min_seviye, 1, 5);
      if (!yetkinlikId) {
        return res.redirect(`/stajlar/${existing.staj_id}?hata=${encodeURIComponent('Lütfen geçerli bir yetkinlik seçin.')}`);
      }
      if (!minSeviye) {
        return res.redirect(`/stajlar/${existing.staj_id}?hata=${encodeURIComponent('Minimum seviye 1 ile 5 arasında olmalıdır.')}`);
      }
      await stajYetkinlikRepo.add(existing.staj_id, yetkinlikId, minSeviye);
      return res.redirect(`/stajlar/${existing.staj_id}?mesaj=${encodeURIComponent('Gerekli yetkinlik staj pozisyonuna eklendi.')}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const hata =
          err.code === 'DUPLICATE_RECORD'
            ? 'Bu yetkinlik bu pozisyona zaten eklenmiş.'
            : err.message;
        return res.redirect(`/stajlar/${req.params.id}?hata=${encodeURIComponent(hata)}`);
      }
      return next(err);
    }
  });

  app.post('/stajlar/:id/yetkinlikler/:yetkinlikId/guncelle', requireRole('firma'), async (req, res, next) => {
    const stajId = parsePositiveInt(req.params.id);
    if (!stajId) {
      return res.status(404).send(
        renderErrorPage({ status: 404, title: 'Staj Pozisyonu Bulunamadı', message: 'Staj pozisyonu bulunamadı.', user: req.user })
      );
    }
    try {
      const existing = await stajRepo.getById(stajId);
      if (!existing) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Staj Pozisyonu Bulunamadı', message: 'Staj pozisyonu bulunamadı.', user: req.user })
        );
      }
      if (Number(existing.firma_id) !== Number(req.user.firma_id)) {
        return sendForbidden(res, req.user, 'Başka bir firmanın staj yetkinliklerini değiştirme yetkiniz yok.');
      }
      const minSeviye = parseIntInRange(req.body.min_seviye, 1, 5);
      if (!minSeviye) {
        return res.redirect(`/stajlar/${existing.staj_id}?hata=${encodeURIComponent('Minimum seviye 1 ile 5 arasında olmalıdır.')}`);
      }
      await stajYetkinlikRepo.update(existing.staj_id, req.params.yetkinlikId, minSeviye);
      return res.redirect(`/stajlar/${existing.staj_id}?mesaj=${encodeURIComponent('Minimum yetkinlik seviyesi güncellendi.')}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        return res.redirect(`/stajlar/${stajId}?hata=${encodeURIComponent(err.message)}`);
      }
      return next(err);
    }
  });

  app.post('/stajlar/:id/yetkinlikler/:yetkinlikId/sil', requireRole('firma'), async (req, res, next) => {
    const stajId = parsePositiveInt(req.params.id);
    if (!stajId) {
      return res.status(404).send(
        renderErrorPage({ status: 404, title: 'Staj Pozisyonu Bulunamadı', message: 'Staj pozisyonu bulunamadı.', user: req.user })
      );
    }
    try {
      const existing = await stajRepo.getById(stajId);
      if (!existing) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Staj Pozisyonu Bulunamadı', message: 'Staj pozisyonu bulunamadı.', user: req.user })
        );
      }
      if (Number(existing.firma_id) !== Number(req.user.firma_id)) {
        return sendForbidden(res, req.user, 'Başka bir firmanın staj yetkinliklerini silme yetkiniz yok.');
      }
      await stajYetkinlikRepo.remove(existing.staj_id, req.params.yetkinlikId);
      return res.redirect(`/stajlar/${existing.staj_id}?mesaj=${encodeURIComponent('Yetkinlik şartı pozisyondan kaldırıldı.')}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        return res.redirect(`/stajlar/${stajId}?hata=${encodeURIComponent(err.message)}`);
      }
      return next(err);
    }
  });

  app.get('/karsilastirma', requireRole('ogrenci', 'danisman'), async (req, res, next) => {
    try {
      const [ogrenciler, stajlar] = await Promise.all([
        req.user.rol === 'danisman' ? ogrenciRepo.list() : Promise.resolve([]),
        stajRepo.list(),
      ]);

      const selectedOgrenciId =
        req.user.rol === 'ogrenci'
          ? String(req.user.ogrenci_id)
          : typeof req.query.ogrenci_id === 'string'
            ? req.query.ogrenci_id.trim()
            : '';
      const selectedStajId = typeof req.query.staj_id === 'string' ? req.query.staj_id.trim() : '';

      let result = null;
      let errorMessage = '';

      if (selectedOgrenciId && selectedStajId) {
        try {
          result = await karsilastirmaRepo.compare(selectedOgrenciId, selectedStajId);
        } catch (err) {
          if (err instanceof ValidationError || err instanceof AppError) {
            errorMessage = err.message;
          } else {
            throw err;
          }
        }
      }

      res.send(
        renderKarsilastirmaPage({
          ogrenciler,
          stajlar,
          selectedOgrenciId,
          selectedStajId,
          result,
          errorMessage,
          user: req.user,
        })
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/cv-rehberi', requireRole('ogrenci'), async (req, res, next) => {
    try {
      const targetId = req.user.ogrenci_id;
      const [ogrenci, yetkinlikler, topYetkinlikler] = await Promise.all([
        ogrenciRepo.getById(targetId),
        ogrenciRepo.listYetkinlikler(targetId),
        raporRepo.enCokTalepEdilenYetkinlikler(),
      ]);
      if (!ogrenci) {
        return res.status(404).send(
          renderErrorPage({ status: 404, title: 'Öğrenci Bulunamadı', message: 'Öğrenci kaydı bulunamadı.', user: req.user })
        );
      }

      res.send(
        renderCvRehberiPage({
          ogrenci,
          yetkinlikler,
          topYetkinlikler,
          user: req.user,
        })
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/raporlar', requireRole('danisman'), async (req, res, next) => {
    try {
      const sId = parsePositiveInt(req.query.sektor_id);
      const stId = parsePositiveInt(req.query.staj_id);
      const filters = {
        sektor_id: sId ? String(sId) : '',
        staj_id: stId ? String(stId) : '',
      };

      const [sektorler, stajlar, talepRaporu, boslukRaporu] = await Promise.all([
        sektorRepo.list(),
        stajRepo.list(),
        raporRepo.enCokTalepEdilenYetkinlikler({ sektor_id: filters.sektor_id || undefined }),
        raporRepo.ogrenciYetkinlikBosluklari({
          sektor_id: filters.sektor_id || undefined,
          staj_id: filters.staj_id || undefined,
        }),
      ]);

      res.send(
        renderRaporlarPage({
          sektorler,
          stajlar,
          filters,
          talepRaporu,
          boslukRaporu,
          user: req.user,
        })
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/raporlar/csv', requireRole('danisman'), async (req, res, next) => {
    try {
      const sId = parsePositiveInt(req.query.sektor_id);
      const stId = parsePositiveInt(req.query.staj_id);
      const sektor_id = sId ? String(sId) : undefined;
      const staj_id = stId ? String(stId) : undefined;

      const [talepRaporu, boslukRaporu] = await Promise.all([
        raporRepo.enCokTalepEdilenYetkinlikler({ sektor_id }),
        raporRepo.ogrenciYetkinlikBosluklari({ sektor_id, staj_id }),
      ]);

      const esc = (v) => {
        let s = String(v ?? '');
        if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
        return `"${s.replace(/"/g, '""')}"`;
      };
      const lines = [
        'Bölüm,Yetkinlik / Öğrenci,Kategori / Bölüm,Değer 1,Değer 2',
        ...talepRaporu.map((r) =>
          [esc('Talep'), esc(r.yetkinlik_ad), esc(r.kategori), esc(`${r.pozisyon_sayisi} pozisyon`), esc(`ort ${r.ortalama_min_seviye}/5`)].join(',')
        ),
        ...boslukRaporu.yetkinlikBosluklari.map((r) =>
          [esc('Yetkinlik Boşluğu'), esc(r.yetkinlik_ad), esc(r.kategori), esc(`hedef ${r.hedef_seviye}/5`), esc(`${r.eksik_ogrenci_sayisi}/${r.toplam_ogrenci} eksik`)].join(',')
        ),
        ...boslukRaporu.ikiVeyaFazlaEksikOgrenciler.map((r) =>
          [esc('Eksik Öğrenci (2+)'), esc(`${r.ad} ${r.soyad}`), esc(`${r.bolum} (${r.sinif}. sınıf)`), esc(`${r.eksik_sayisi} eksik`), esc(r.eksik_yetkinlikler)].join(',')
        ),
      ];

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="yetkinlik-raporu.csv"');
      res.send(`\uFEFF${lines.join('\r\n')}`);
    } catch (err) {
      next(err);
    }
  });

  app.get('/hesap/parola', (req, res) => {
    const { successMessage, errorMessage } = extractFlash(req);
    res.send(renderPasswordPage({ user: req.user, successMessage, errorMessage }));
  });

  app.post('/hesap/parola', async (req, res, next) => {
    try {
      await changePassword(
        req.user.kullanici_id,
        req.body.mevcut_parola,
        req.body.yeni_parola,
        req.body.yeni_parola_tekrar
      );
      return res.redirect(`/hesap/parola?mesaj=${encodeURIComponent('Parolanız güncellendi.')}`);
    } catch (err) {
      if (err.status === 400) {
        return res.status(400).send(
          renderPasswordPage({
            user: req.user,
            errorMessage: err.message,
            errorList: err.errors || [],
          })
        );
      }
      return next(err);
    }
  });

  app.use((req, res) => {
    res.status(404).send(
      renderErrorPage({
        status: 404,
        title: 'Sayfa Bulunamadı',
        message: 'Aradığınız sayfa bulunamadı veya taşınmış olabilir.',
        user: req.user,
      })
    );
  });

  app.use((err, req, res, _next) => {
    console.error('Beklenmeyen sunucu hatası:', err);
    res.status(500).send(
      renderErrorPage({
        status: 500,
        title: 'Sunucu Hatası',
        message: 'İşlem sırasında beklenmeyen bir hata oluştu. Veri tabanı bağlantısını kontrol edip tekrar deneyin.',
        user: req.user,
      })
    );
  });

  return app;
}

export default createApp();

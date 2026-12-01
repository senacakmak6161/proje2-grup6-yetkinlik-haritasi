import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
import { AppError, firmaRepo, stajRepo, yetkinlikRepo } from './repositories.js';
import { ValidationError } from './validate.js';
import {
  renderErrorPage,
  renderFirmaForm,
  renderFirmaList,
  renderHomePage,
  renderStajForm,
  renderStajList,
  renderYetkinlikForm,
  renderYetkinlikList,
} from './views.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function listSektorler() {
  const { rows } = await pool.query(
    'SELECT sektor_id, ad, aciklama FROM sektor ORDER BY sektor_id ASC'
  );
  return rows;
}

function parsePositiveInt(val) {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function collectYetkinlikFieldErrors(body) {
  const errors = {};
  const ad = typeof body.ad === 'string' ? body.ad.trim() : '';
  const kategori = typeof body.kategori === 'string' ? body.kategori.trim() : '';
  const aciklama = typeof body.aciklama === 'string' ? body.aciklama.trim() : '';

  if (!ad) {
    errors.ad = 'Yetkinlik adı zorunludur ve boş bırakılamaz.';
  } else if (ad.length > 100) {
    errors.ad = 'Yetkinlik adı en fazla 100 karakter olabilir.';
  }

  if (!kategori) {
    errors.kategori = 'Kategori zorunludur ve boş bırakılamaz.';
  } else if (kategori.length > 100) {
    errors.kategori = 'Kategori en fazla 100 karakter olabilir.';
  }

  if (aciklama.length > 500) {
    errors.aciklama = 'Açıklama en fazla 500 karakter olabilir.';
  }

  return errors;
}

function collectFirmaFieldErrors(body) {
  const errors = {};
  const ad = typeof body.ad === 'string' ? body.ad.trim() : '';
  const sektorId = parsePositiveInt(body.sektor_id);
  const sehir = typeof body.sehir === 'string' ? body.sehir.trim() : '';
  const webSitesi = typeof body.web_sitesi === 'string' ? body.web_sitesi.trim() : '';

  if (!ad) {
    errors.ad = 'Firma adı zorunludur ve boş bırakılamaz.';
  } else if (ad.length > 150) {
    errors.ad = 'Firma adı en fazla 150 karakter olabilir.';
  }

  if (!sektorId) {
    errors.sektor_id = 'Geçerli bir sektör seçilmelidir.';
  }

  if (sehir.length > 100) {
    errors.sehir = 'Şehir en fazla 100 karakter olabilir.';
  }

  if (webSitesi.length > 255) {
    errors.web_sitesi = 'Web sitesi en fazla 255 karakter olabilir.';
  }

  return errors;
}

function collectStajFieldErrors(body) {
  const errors = {};
  const firmaId = parsePositiveInt(body.firma_id);
  const baslik = typeof body.baslik === 'string' ? body.baslik.trim() : '';
  const durum = typeof body.durum === 'string' ? body.durum.trim() : '';
  const aciklama = typeof body.aciklama === 'string' ? body.aciklama.trim() : '';

  if (!firmaId) {
    errors.firma_id = 'Geçerli bir firma seçilmelidir.';
  }

  if (!baslik) {
    errors.baslik = 'Staj başlığı zorunludur ve boş bırakılamaz.';
  } else if (baslik.length > 150) {
    errors.baslik = 'Staj başlığı en fazla 150 karakter olabilir.';
  }

  if (durum !== 'Açık' && durum !== 'Kapalı') {
    errors.durum = "İlan durumu yalnızca 'Açık' veya 'Kapalı' olabilir.";
  }

  if (aciklama.length > 1000) {
    errors.aciklama = 'Açıklama en fazla 1000 karakter olabilir.';
  }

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

export function createApp() {
  const app = express();

  app.use(express.urlencoded({ extended: false }));
  app.use(express.static(path.join(__dirname, 'public')));

  // Ana Sayfa
  app.get('/', async (_req, res, next) => {
    try {
      const [yetkinlikler, firmalar, stajlar] = await Promise.all([
        yetkinlikRepo.list(),
        firmaRepo.list(),
        stajRepo.list(),
      ]);
      res.send(
        renderHomePage({
          counts: {
            yetkinlik: yetkinlikler.length,
            firma: firmalar.length,
            staj: stajlar.length,
          },
        })
      );
    } catch (err) {
      next(err);
    }
  });

  // --- YETKİNLİKLER ---
  app.get('/yetkinlikler', async (req, res, next) => {
    try {
      const items = await yetkinlikRepo.list();
      const { successMessage, errorMessage } = extractFlash(req);
      res.send(renderYetkinlikList({ items, successMessage, errorMessage }));
    } catch (err) {
      next(err);
    }
  });

  app.get('/yetkinlikler/yeni', (_req, res) => {
    res.send(renderYetkinlikForm({ mode: 'create' }));
  });

  app.post('/yetkinlikler', async (req, res, next) => {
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
        })
      );
    }

    try {
      const created = await yetkinlikRepo.create(values);
      const mesaj = encodeURIComponent(`"${created.ad}" yetkinliği başarıyla eklendi.`);
      return res.redirect(`/yetkinlikler?mesaj=${mesaj}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const extraErrors = {};
        if (err.code === 'DUPLICATE_RECORD') {
          extraErrors.ad = 'Bu isimde bir yetkinlik zaten kayıtlı. Farklı bir yetkinlik adı girin.';
        }
        return res.status(getHttpStatus(err)).send(
          renderYetkinlikForm({
            mode: 'create',
            values,
            fieldErrors: extraErrors,
            errorMessage: err.message,
          })
        );
      }
      return next(err);
    }
  });

  app.get('/yetkinlikler/:id/duzenle', async (req, res, next) => {
    try {
      const item = await yetkinlikRepo.getById(req.params.id);
      if (!item) {
        return res.status(404).send(
          renderErrorPage({
            status: 404,
            title: 'Yetkinlik Bulunamadı',
            message: 'Düzenlemek istediğiniz yetkinlik kaydı bulunamadı.',
          })
        );
      }
      return res.send(
        renderYetkinlikForm({
          mode: 'edit',
          id: item.yetkinlik_id,
          values: item,
        })
      );
    } catch (err) {
      if (err instanceof ValidationError) {
        return res.status(400).send(
          renderErrorPage({
            status: 400,
            title: 'Geçersiz Kimlik',
            message: err.message,
          })
        );
      }
      return next(err);
    }
  });

  app.post('/yetkinlikler/:id/duzenle', async (req, res, next) => {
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
        })
      );
    }

    try {
      const updated = await yetkinlikRepo.update(req.params.id, values);
      const mesaj = encodeURIComponent(`"${updated.ad}" yetkinliği güncellendi.`);
      return res.redirect(`/yetkinlikler?mesaj=${mesaj}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        if (err.code === 'NOT_FOUND') {
          return res.status(404).send(
            renderErrorPage({
              status: 404,
              title: 'Yetkinlik Bulunamadı',
              message: err.message,
            })
          );
        }
        const extraErrors = {};
        if (err.code === 'DUPLICATE_RECORD') {
          extraErrors.ad = 'Bu isimde başka bir yetkinlik zaten kayıtlı.';
        }
        return res.status(getHttpStatus(err)).send(
          renderYetkinlikForm({
            mode: 'edit',
            id: req.params.id,
            values,
            fieldErrors: extraErrors,
            errorMessage: err.message,
          })
        );
      }
      return next(err);
    }
  });

  app.post('/yetkinlikler/:id/sil', async (req, res, next) => {
    try {
      await yetkinlikRepo.remove(req.params.id);
      const mesaj = encodeURIComponent('Yetkinlik kaydı başarıyla silindi.');
      return res.redirect(`/yetkinlikler?mesaj=${mesaj}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const hata = encodeURIComponent(
          err.code === 'FOREIGN_KEY_CONFLICT'
            ? 'Bu yetkinlik bir öğrenci veya staj ilanı tarafından kullanıldığı için silinemez.'
            : err.message
        );
        return res.redirect(`/yetkinlikler?hata=${hata}`);
      }
      return next(err);
    }
  });

  // --- FİRMALAR ---
  app.get('/firmalar', async (req, res, next) => {
    try {
      const items = await firmaRepo.list();
      const { successMessage, errorMessage } = extractFlash(req);
      res.send(renderFirmaList({ items, successMessage, errorMessage }));
    } catch (err) {
      next(err);
    }
  });

  app.get('/firmalar/yeni', async (_req, res, next) => {
    try {
      const sektorler = await listSektorler();
      res.send(renderFirmaForm({ mode: 'create', sektorler }));
    } catch (err) {
      next(err);
    }
  });

  app.post('/firmalar', async (req, res, next) => {
    const values = {
      ad: req.body.ad || '',
      sektor_id: req.body.sektor_id || '',
      sehir: req.body.sehir || '',
      web_sitesi: req.body.web_sitesi || '',
    };
    const fieldErrors = collectFirmaFieldErrors(req.body);

    try {
      const sektorler = await listSektorler();
      if (Object.keys(fieldErrors).length > 0) {
        return res.status(400).send(
          renderFirmaForm({
            mode: 'create',
            values,
            sektorler,
            fieldErrors,
            errorMessage: 'Firma bilgileri eksik veya hatalı. Lütfen kontrol edin.',
          })
        );
      }

      const created = await firmaRepo.create({
        ad: values.ad,
        sektor_id: Number(values.sektor_id),
        sehir: values.sehir,
        web_sitesi: values.web_sitesi,
      });
      const mesaj = encodeURIComponent(`"${created.ad}" firması başarıyla eklendi.`);
      return res.redirect(`/firmalar?mesaj=${mesaj}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const sektorler = await listSektorler();
        const extraErrors = {};
        if (err.code === 'DUPLICATE_RECORD') {
          extraErrors.ad = 'Bu isimde bir firma zaten kayıtlı.';
        } else if (err.code === 'FOREIGN_KEY_CONFLICT') {
          extraErrors.sektor_id = 'Seçilen sektör veri tabanında bulunamadı.';
        }
        return res.status(getHttpStatus(err)).send(
          renderFirmaForm({
            mode: 'create',
            values,
            sektorler,
            fieldErrors: extraErrors,
            errorMessage: err.message,
          })
        );
      }
      return next(err);
    }
  });

  app.get('/firmalar/:id/duzenle', async (req, res, next) => {
    try {
      const [item, sektorler] = await Promise.all([
        firmaRepo.getById(req.params.id),
        listSektorler(),
      ]);
      if (!item) {
        return res.status(404).send(
          renderErrorPage({
            status: 404,
            title: 'Firma Bulunamadı',
            message: 'Düzenlemek istediğiniz firma kaydı bulunamadı.',
          })
        );
      }
      return res.send(
        renderFirmaForm({
          mode: 'edit',
          id: item.firma_id,
          values: item,
          sektorler,
        })
      );
    } catch (err) {
      if (err instanceof ValidationError) {
        return res.status(400).send(
          renderErrorPage({
            status: 400,
            title: 'Geçersiz Kimlik',
            message: err.message,
          })
        );
      }
      return next(err);
    }
  });

  app.post('/firmalar/:id/duzenle', async (req, res, next) => {
    const values = {
      ad: req.body.ad || '',
      sektor_id: req.body.sektor_id || '',
      sehir: req.body.sehir || '',
      web_sitesi: req.body.web_sitesi || '',
    };
    const fieldErrors = collectFirmaFieldErrors(req.body);

    try {
      const sektorler = await listSektorler();
      if (Object.keys(fieldErrors).length > 0) {
        return res.status(400).send(
          renderFirmaForm({
            mode: 'edit',
            id: req.params.id,
            values,
            sektorler,
            fieldErrors,
            errorMessage: 'Firma bilgileri eksik veya hatalı. Lütfen kontrol edin.',
          })
        );
      }

      const updated = await firmaRepo.update(req.params.id, {
        ad: values.ad,
        sektor_id: Number(values.sektor_id),
        sehir: values.sehir,
        web_sitesi: values.web_sitesi,
      });
      const mesaj = encodeURIComponent(`"${updated.ad}" firması güncellendi.`);
      return res.redirect(`/firmalar?mesaj=${mesaj}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        if (err.code === 'NOT_FOUND') {
          return res.status(404).send(
            renderErrorPage({
              status: 404,
              title: 'Firma Bulunamadı',
              message: err.message,
            })
          );
        }
        const sektorler = await listSektorler();
        const extraErrors = {};
        if (err.code === 'DUPLICATE_RECORD') {
          extraErrors.ad = 'Bu isimde başka bir firma zaten kayıtlı.';
        } else if (err.code === 'FOREIGN_KEY_CONFLICT') {
          extraErrors.sektor_id = 'Seçilen sektör veri tabanında bulunamadı.';
        }
        return res.status(getHttpStatus(err)).send(
          renderFirmaForm({
            mode: 'edit',
            id: req.params.id,
            values,
            sektorler,
            fieldErrors: extraErrors,
            errorMessage: err.message,
          })
        );
      }
      return next(err);
    }
  });

  app.post('/firmalar/:id/sil', async (req, res, next) => {
    try {
      await firmaRepo.remove(req.params.id);
      const mesaj = encodeURIComponent('Firma kaydı başarıyla silindi.');
      return res.redirect(`/firmalar?mesaj=${mesaj}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const hata = encodeURIComponent(
          err.code === 'FOREIGN_KEY_CONFLICT'
            ? 'Bu firmaya bağlı staj ilanları veya temsilci hesapları bulunduğu için firma silinemez.'
            : err.message
        );
        return res.redirect(`/firmalar?hata=${hata}`);
      }
      return next(err);
    }
  });

  // --- STAJLAR ---
  app.get('/stajlar', async (req, res, next) => {
    try {
      const items = await stajRepo.list();
      const { successMessage, errorMessage } = extractFlash(req);
      res.send(renderStajList({ items, successMessage, errorMessage }));
    } catch (err) {
      next(err);
    }
  });

  app.get('/stajlar/yeni', async (_req, res, next) => {
    try {
      const firmalar = await firmaRepo.list();
      res.send(renderStajForm({ mode: 'create', firmalar }));
    } catch (err) {
      next(err);
    }
  });

  app.post('/stajlar', async (req, res, next) => {
    const values = {
      firma_id: req.body.firma_id || '',
      baslik: req.body.baslik || '',
      durum: req.body.durum || '',
      aciklama: req.body.aciklama || '',
    };
    const fieldErrors = collectStajFieldErrors(req.body);

    try {
      const firmalar = await firmaRepo.list();
      if (Object.keys(fieldErrors).length > 0) {
        return res.status(400).send(
          renderStajForm({
            mode: 'create',
            values,
            firmalar,
            fieldErrors,
            errorMessage: 'Staj ilanı bilgileri eksik veya hatalı. Lütfen kontrol edin.',
          })
        );
      }

      const created = await stajRepo.create({
        firma_id: Number(values.firma_id),
        baslik: values.baslik,
        durum: values.durum,
        aciklama: values.aciklama,
      });
      const mesaj = encodeURIComponent(`"${created.baslik}" staj pozisyonu oluşturuldu.`);
      return res.redirect(`/stajlar?mesaj=${mesaj}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const firmalar = await firmaRepo.list();
        const extraErrors = {};
        if (err.code === 'FOREIGN_KEY_CONFLICT') {
          extraErrors.firma_id = 'Seçilen firma veri tabanında bulunamadı.';
        }
        return res.status(getHttpStatus(err)).send(
          renderStajForm({
            mode: 'create',
            values,
            firmalar,
            fieldErrors: extraErrors,
            errorMessage: err.message,
          })
        );
      }
      return next(err);
    }
  });

  app.get('/stajlar/:id/duzenle', async (req, res, next) => {
    try {
      const [item, firmalar] = await Promise.all([
        stajRepo.getById(req.params.id),
        firmaRepo.list(),
      ]);
      if (!item) {
        return res.status(404).send(
          renderErrorPage({
            status: 404,
            title: 'Staj Pozisyonu Bulunamadı',
            message: 'Düzenlemek istediğiniz staj pozisyonu bulunamadı.',
          })
        );
      }
      return res.send(
        renderStajForm({
          mode: 'edit',
          id: item.staj_id,
          values: item,
          firmalar,
        })
      );
    } catch (err) {
      if (err instanceof ValidationError) {
        return res.status(400).send(
          renderErrorPage({
            status: 400,
            title: 'Geçersiz Kimlik',
            message: err.message,
          })
        );
      }
      return next(err);
    }
  });

  app.post('/stajlar/:id/duzenle', async (req, res, next) => {
    const values = {
      firma_id: req.body.firma_id || '',
      baslik: req.body.baslik || '',
      durum: req.body.durum || '',
      aciklama: req.body.aciklama || '',
    };
    const fieldErrors = collectStajFieldErrors(req.body);

    try {
      const firmalar = await firmaRepo.list();
      if (Object.keys(fieldErrors).length > 0) {
        return res.status(400).send(
          renderStajForm({
            mode: 'edit',
            id: req.params.id,
            values,
            firmalar,
            fieldErrors,
            errorMessage: 'Staj ilanı bilgileri eksik veya hatalı. Lütfen kontrol edin.',
          })
        );
      }

      const updated = await stajRepo.update(req.params.id, {
        firma_id: Number(values.firma_id),
        baslik: values.baslik,
        durum: values.durum,
        aciklama: values.aciklama,
      });
      const mesaj = encodeURIComponent(`"${updated.baslik}" staj pozisyonu güncellendi.`);
      return res.redirect(`/stajlar?mesaj=${mesaj}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        if (err.code === 'NOT_FOUND') {
          return res.status(404).send(
            renderErrorPage({
              status: 404,
              title: 'Staj Pozisyonu Bulunamadı',
              message: err.message,
            })
          );
        }
        const firmalar = await firmaRepo.list();
        const extraErrors = {};
        if (err.code === 'FOREIGN_KEY_CONFLICT') {
          extraErrors.firma_id = 'Seçilen firma veri tabanında bulunamadı.';
        }
        return res.status(getHttpStatus(err)).send(
          renderStajForm({
            mode: 'edit',
            id: req.params.id,
            values,
            firmalar,
            fieldErrors: extraErrors,
            errorMessage: err.message,
          })
        );
      }
      return next(err);
    }
  });

  app.post('/stajlar/:id/sil', async (req, res, next) => {
    try {
      await stajRepo.remove(req.params.id);
      const mesaj = encodeURIComponent('Staj pozisyonu başarıyla silindi.');
      return res.redirect(`/stajlar?mesaj=${mesaj}`);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AppError) {
        const hata = encodeURIComponent(err.message);
        return res.redirect(`/stajlar?hata=${hata}`);
      }
      return next(err);
    }
  });

  // 404 Handler
  app.use((_req, res) => {
    res.status(404).send(
      renderErrorPage({
        status: 404,
        title: 'Sayfa Bulunamadı',
        message: 'Aradığınız sayfa bulunamadı veya taşınmış olabilir.',
      })
    );
  });

  // 500 Handler
  app.use((err, _req, res, _next) => {
    console.error('Beklenmeyen sunucu hatası:', err);
    res.status(500).send(
      renderErrorPage({
        status: 500,
        title: 'Sunucu Hatası',
        message: 'İşlem sırasında beklenmeyen bir hata oluştu. Veri tabanı bağlantısını kontrol edip tekrar deneyin.',
      })
    );
  });

  return app;
}

export default createApp();

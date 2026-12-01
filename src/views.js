export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderAlerts({ successMessage, errorMessage, errorList }) {
  let html = '';
  if (successMessage) {
    html += `
      <div class="alert alert-success" role="status">
        <span class="alert-title">İşlem Başarılı</span>
        ${escapeHtml(successMessage)}
      </div>
    `;
  }
  if (errorMessage || (Array.isArray(errorList) && errorList.length > 0)) {
    const itemsHtml =
      Array.isArray(errorList) && errorList.length > 0
        ? `<ul>${errorList.map((msg) => `<li>${escapeHtml(msg)}</li>`).join('')}</ul>`
        : '';
    html += `
      <div class="alert alert-error" role="alert">
        <span class="alert-title">İşlem Tamamlanamadı</span>
        ${errorMessage ? escapeHtml(errorMessage) : 'Lütfen aşağıdaki alanları kontrol edin.'}
        ${itemsHtml}
      </div>
    `;
  }
  return html;
}

export function renderLayout({ title, activeNav = '', content, successMessage = '', errorMessage = '', errorList = [] }) {
  const navItems = [
    { key: 'home', href: '/', label: 'Ana Sayfa' },
    { key: 'yetkinlikler', href: '/yetkinlikler', label: 'Yetkinlikler' },
    { key: 'firmalar', href: '/firmalar', label: 'Firmalar' },
    { key: 'stajlar', href: '/stajlar', label: 'Stajlar' },
  ];

  const navHtml = navItems
    .map(
      (item) =>
        `<li><a href="${item.href}" class="${activeNav === item.key ? 'active' : ''}">${escapeHtml(item.label)}</a></li>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} · Yetkinlik Haritası</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <header class="navbar">
    <div class="navbar-inner">
      <a href="/" class="brand">
        <span class="brand-badge">Grup 6</span>
        <span>Staj ve Sektör Yetkinlik Haritası</span>
      </a>
      <nav aria-label="Ana gezinme">
        <ul class="nav-links">
          ${navHtml}
        </ul>
      </nav>
    </div>
  </header>

  <main class="container">
    ${renderAlerts({ successMessage, errorMessage, errorList })}
    ${content}
  </main>

  <footer class="footer">
    <span>Proje 2 · İlişkisel Veri Tabanı Uygulaması (PostgreSQL + Express)</span>
    <span>Temel CRUD ve Doğrulama Arayüzü</span>
  </footer>
</body>
</html>`;
}

export function renderHomePage({ counts }) {
  const content = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Yönetim Paneli</h1>
        <p class="page-subtitle">Yetkinlik sözlüğü, firma profilleri ve staj pozisyonlarını tek yerden yönetin.</p>
      </div>
    </div>

    <section class="stats-grid">
      <article class="stat-card">
        <div>
          <div class="stat-label">Yetkinlik Sözlüğü</div>
          <div class="stat-value">${escapeHtml(counts.yetkinlik)}</div>
          <p class="stat-desc">Programlama dilleri, veri tabanları, araçlar ve genel beceriler.</p>
        </div>
        <div class="stat-actions">
          <a href="/yetkinlikler" class="btn btn-secondary">Listeyi Gör</a>
          <a href="/yetkinlikler/yeni" class="btn btn-primary">+ Yeni Yetkinlik</a>
        </div>
      </article>

      <article class="stat-card">
        <div>
          <div class="stat-label">Firmalar</div>
          <div class="stat-value">${escapeHtml(counts.firma)}</div>
          <p class="stat-desc">Sektörlere bağlı staj açan kurum ve kuruluşlar.</p>
        </div>
        <div class="stat-actions">
          <a href="/firmalar" class="btn btn-secondary">Listeyi Gör</a>
          <a href="/firmalar/yeni" class="btn btn-primary">+ Yeni Firma</a>
        </div>
      </article>

      <article class="stat-card">
        <div>
          <div class="stat-label">Staj Pozisyonları</div>
          <div class="stat-value">${escapeHtml(counts.staj)}</div>
          <p class="stat-desc">Firmalara bağlı açık ve kapalı staj ilanları.</p>
        </div>
        <div class="stat-actions">
          <a href="/stajlar" class="btn btn-secondary">Listeyi Gör</a>
          <a href="/stajlar/yeni" class="btn btn-primary">+ Yeni Staj</a>
        </div>
      </article>
    </section>

    <section class="info-box">
      <h2>Hızlı Kullanım Notları</h2>
      <ul>
        <li><strong>Zorunlu Alan ve Veri Doğrulama:</strong> Eksik veya geçersiz veri gönderildiğinde ilgili alan vurgulanır ve açıklayıcı hata mesajı gösterilir.</li>
        <li><strong>Tekrarlı Kayıt Koruması:</strong> Aynı adla ikinci bir firma veya yetkinlik eklenmeye çalışıldığında benzersizlik uyarısı verilir.</li>
        <li><strong>İlişkisel Bütünlük (RESTRICT):</strong> Öğrenci ya da staj tarafından kullanılan bir yetkinlik veya staj ilanı bulunan bir firma silinmek istendiğinde sistem silmeyi engeller ve kullanıcıyı bilgilendirir.</li>
      </ul>
    </section>
  `;

  return renderLayout({
    title: 'Ana Sayfa',
    activeNav: 'home',
    content,
  });
}

export function renderYetkinlikList({ items, successMessage, errorMessage }) {
  const rowsHtml =
    items.length === 0
      ? `<tr><td colspan="5" class="empty-state">Henüz kayıtlı yetkinlik bulunmuyor.</td></tr>`
      : items
          .map(
            (item) => `
          <tr>
            <td class="text-muted">#${escapeHtml(item.yetkinlik_id)}</td>
            <td><strong>${escapeHtml(item.ad)}</strong></td>
            <td><span class="badge badge-category">${escapeHtml(item.kategori)}</span></td>
            <td>${item.aciklama ? escapeHtml(item.aciklama) : '<span class="text-muted">—</span>'}</td>
            <td class="actions-cell">
              <div class="actions-group">
                <a href="/yetkinlikler/${escapeHtml(item.yetkinlik_id)}/duzenle" class="btn btn-secondary btn-sm">Düzenle</a>
                <form method="POST" action="/yetkinlikler/${escapeHtml(item.yetkinlik_id)}/sil" class="inline-form">
                  <button type="submit" class="btn btn-danger btn-sm">Sil</button>
                </form>
              </div>
            </td>
          </tr>
        `
          )
          .join('');

  const content = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Yetkinlikler</h1>
        <p class="page-subtitle">Sistemdeki teknoloji ve alan yetkinliği sözlüğü (${escapeHtml(items.length)} kayıt)</p>
      </div>
      <a href="/yetkinlikler/yeni" class="btn btn-primary">+ Yeni Yetkinlik</a>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Yetkinlik Adı</th>
              <th>Kategori</th>
              <th>Açıklama</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;

  return renderLayout({
    title: 'Yetkinlikler',
    activeNav: 'yetkinlikler',
    content,
    successMessage,
    errorMessage,
  });
}

export function renderYetkinlikForm({ mode = 'create', id = null, values = {}, fieldErrors = {}, errorMessage = '' }) {
  const isEdit = mode === 'edit';
  const title = isEdit ? 'Yetkinlik Düzenle' : 'Yeni Yetkinlik Ekle';
  const action = isEdit ? `/yetkinlikler/${escapeHtml(id)}/duzenle` : '/yetkinlikler';
  const errorList = Object.values(fieldErrors);

  const content = `
    <div class="page-header">
      <div>
        <h1 class="page-title">${title}</h1>
        <p class="page-subtitle">${isEdit ? 'Mevcut yetkinlik bilgilerini güncelleyin.' : 'Sözlüğe yeni bir teknoloji veya alan yetkinliği ekleyin.'}</p>
      </div>
      <a href="/yetkinlikler" class="btn btn-secondary">← Listeye Dön</a>
    </div>

    <div class="card form-card">
      <div class="card-body">
        <form method="POST" action="${action}" novalidate>
          <div class="form-group">
            <label for="ad" class="form-label">Yetkinlik Adı <span class="required-mark">*</span></label>
            <input
              type="text"
              id="ad"
              name="ad"
              maxlength="100"
              value="${escapeHtml(values.ad)}"
              placeholder="Örn. TypeScript, PostgreSQL, Docker"
              class="form-control ${fieldErrors.ad ? 'input-error' : ''}"
            />
            ${fieldErrors.ad ? `<div class="field-error">${escapeHtml(fieldErrors.ad)}</div>` : '<div class="field-hint">En fazla 100 karakter, benzersiz olmalıdır.</div>'}
          </div>

          <div class="form-group">
            <label for="kategori" class="form-label">Kategori <span class="required-mark">*</span></label>
            <input
              type="text"
              id="kategori"
              name="kategori"
              list="kategori-onerileri"
              maxlength="100"
              value="${escapeHtml(values.kategori)}"
              placeholder="Örn. Programlama dili, Veri tabanı, Araç"
              class="form-control ${fieldErrors.kategori ? 'input-error' : ''}"
            />
            <datalist id="kategori-onerileri">
              <option value="Programlama dili"></option>
              <option value="Veri tabanı"></option>
              <option value="Araç"></option>
              <option value="Genel beceri"></option>
              <option value="Çerçeve / Kütüphane"></option>
            </datalist>
            ${fieldErrors.kategori ? `<div class="field-error">${escapeHtml(fieldErrors.kategori)}</div>` : '<div class="field-hint">Önerilenlerden seçebilir veya kendi kategorinizi yazabilirsiniz.</div>'}
          </div>

          <div class="form-group">
            <label for="aciklama" class="form-label">Açıklama</label>
            <textarea
              id="aciklama"
              name="aciklama"
              maxlength="500"
              placeholder="İsteğe bağlı kısa açıklama (en fazla 500 karakter)"
              class="form-control ${fieldErrors.aciklama ? 'input-error' : ''}"
            >${escapeHtml(values.aciklama)}</textarea>
            ${fieldErrors.aciklama ? `<div class="field-error">${escapeHtml(fieldErrors.aciklama)}</div>` : ''}
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary">${isEdit ? 'Değişiklikleri Kaydet' : 'Yetkinliği Kaydet'}</button>
            <a href="/yetkinlikler" class="btn btn-secondary">İptal</a>
          </div>
        </form>
      </div>
    </div>
  `;

  return renderLayout({
    title,
    activeNav: 'yetkinlikler',
    content,
    errorMessage,
    errorList,
  });
}

export function renderFirmaList({ items, successMessage, errorMessage }) {
  const rowsHtml =
    items.length === 0
      ? `<tr><td colspan="6" class="empty-state">Henüz kayıtlı firma bulunmuyor.</td></tr>`
      : items
          .map(
            (item) => `
          <tr>
            <td class="text-muted">#${escapeHtml(item.firma_id)}</td>
            <td><strong>${escapeHtml(item.ad)}</strong></td>
            <td><span class="badge badge-category">${escapeHtml(item.sektor_ad)}</span></td>
            <td>${item.sehir ? escapeHtml(item.sehir) : '<span class="text-muted">—</span>'}</td>
            <td>${item.web_sitesi ? `<code>${escapeHtml(item.web_sitesi)}</code>` : '<span class="text-muted">—</span>'}</td>
            <td class="actions-cell">
              <div class="actions-group">
                <a href="/firmalar/${escapeHtml(item.firma_id)}/duzenle" class="btn btn-secondary btn-sm">Düzenle</a>
                <form method="POST" action="/firmalar/${escapeHtml(item.firma_id)}/sil" class="inline-form">
                  <button type="submit" class="btn btn-danger btn-sm">Sil</button>
                </form>
              </div>
            </td>
          </tr>
        `
          )
          .join('');

  const content = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Firmalar</h1>
        <p class="page-subtitle">Staj ilanı açan kurumlar ve bağlı oldukları sektörler (${escapeHtml(items.length)} kayıt)</p>
      </div>
      <a href="/firmalar/yeni" class="btn btn-primary">+ Yeni Firma</a>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Firma Adı</th>
              <th>Sektör</th>
              <th>Şehir</th>
              <th>Web Sitesi</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;

  return renderLayout({
    title: 'Firmalar',
    activeNav: 'firmalar',
    content,
    successMessage,
    errorMessage,
  });
}

export function renderFirmaForm({ mode = 'create', id = null, values = {}, sektorler = [], fieldErrors = {}, errorMessage = '' }) {
  const isEdit = mode === 'edit';
  const title = isEdit ? 'Firma Düzenle' : 'Yeni Firma Ekle';
  const action = isEdit ? `/firmalar/${escapeHtml(id)}/duzenle` : '/firmalar';
  const errorList = Object.values(fieldErrors);

  const selectedSektor = values.sektor_id ? String(values.sektor_id) : '';
  const sektorOptions = sektorler
    .map(
      (s) =>
        `<option value="${escapeHtml(s.sektor_id)}" ${selectedSektor === String(s.sektor_id) ? 'selected' : ''}>${escapeHtml(s.ad)}</option>`
    )
    .join('');

  const content = `
    <div class="page-header">
      <div>
        <h1 class="page-title">${title}</h1>
        <p class="page-subtitle">${isEdit ? 'Firma profil bilgilerini güncelleyin.' : 'Sisteme yeni bir firma profili ekleyin.'}</p>
      </div>
      <a href="/firmalar" class="btn btn-secondary">← Listeye Dön</a>
    </div>

    <div class="card form-card">
      <div class="card-body">
        <form method="POST" action="${action}" novalidate>
          <div class="form-group">
            <label for="ad" class="form-label">Firma Adı <span class="required-mark">*</span></label>
            <input
              type="text"
              id="ad"
              name="ad"
              maxlength="150"
              value="${escapeHtml(values.ad)}"
              placeholder="Örn. Örnek Teknoloji A.Ş."
              class="form-control ${fieldErrors.ad ? 'input-error' : ''}"
            />
            ${fieldErrors.ad ? `<div class="field-error">${escapeHtml(fieldErrors.ad)}</div>` : '<div class="field-hint">En fazla 150 karakter, benzersiz olmalıdır.</div>'}
          </div>

          <div class="form-group">
            <label for="sektor_id" class="form-label">Sektör <span class="required-mark">*</span></label>
            <select
              id="sektor_id"
              name="sektor_id"
              class="form-control ${fieldErrors.sektor_id ? 'input-error' : ''}"
            >
              <option value="">-- Sektör seçin --</option>
              ${sektorOptions}
            </select>
            ${fieldErrors.sektor_id ? `<div class="field-error">${escapeHtml(fieldErrors.sektor_id)}</div>` : ''}
          </div>

          <div class="form-group">
            <label for="sehir" class="form-label">Şehir</label>
            <input
              type="text"
              id="sehir"
              name="sehir"
              maxlength="100"
              value="${escapeHtml(values.sehir)}"
              placeholder="Örn. İstanbul, Ankara, Trabzon"
              class="form-control ${fieldErrors.sehir ? 'input-error' : ''}"
            />
            ${fieldErrors.sehir ? `<div class="field-error">${escapeHtml(fieldErrors.sehir)}</div>` : ''}
          </div>

          <div class="form-group">
            <label for="web_sitesi" class="form-label">Web Sitesi</label>
            <input
              type="text"
              id="web_sitesi"
              name="web_sitesi"
              maxlength="255"
              value="${escapeHtml(values.web_sitesi)}"
              placeholder="Örn. https://ornek-firma.example"
              class="form-control ${fieldErrors.web_sitesi ? 'input-error' : ''}"
            />
            ${fieldErrors.web_sitesi ? `<div class="field-error">${escapeHtml(fieldErrors.web_sitesi)}</div>` : ''}
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary">${isEdit ? 'Değişiklikleri Kaydet' : 'Firmayı Kaydet'}</button>
            <a href="/firmalar" class="btn btn-secondary">İptal</a>
          </div>
        </form>
      </div>
    </div>
  `;

  return renderLayout({
    title,
    activeNav: 'firmalar',
    content,
    errorMessage,
    errorList,
  });
}

export function renderStajList({ items, successMessage, errorMessage }) {
  const rowsHtml =
    items.length === 0
      ? `<tr><td colspan="6" class="empty-state">Henüz kayıtlı staj pozisyonu bulunmuyor.</td></tr>`
      : items
          .map((item) => {
            const badgeClass = item.durum === 'Açık' ? 'badge-open' : 'badge-closed';
            return `
          <tr>
            <td class="text-muted">#${escapeHtml(item.staj_id)}</td>
            <td><strong>${escapeHtml(item.baslik)}</strong></td>
            <td>${escapeHtml(item.firma_ad)}</td>
            <td>${item.aciklama ? escapeHtml(item.aciklama) : '<span class="text-muted">—</span>'}</td>
            <td><span class="badge ${badgeClass}">${escapeHtml(item.durum)}</span></td>
            <td class="actions-cell">
              <div class="actions-group">
                <a href="/stajlar/${escapeHtml(item.staj_id)}/duzenle" class="btn btn-secondary btn-sm">Düzenle</a>
                <form method="POST" action="/stajlar/${escapeHtml(item.staj_id)}/sil" class="inline-form">
                  <button type="submit" class="btn btn-danger btn-sm">Sil</button>
                </form>
              </div>
            </td>
          </tr>
        `;
          })
          .join('');

  const content = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Staj Pozisyonları</h1>
        <p class="page-subtitle">Firmalara bağlı açık ve kapalı staj ilanları (${escapeHtml(items.length)} kayıt)</p>
      </div>
      <a href="/stajlar/yeni" class="btn btn-primary">+ Yeni Staj</a>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Staj Başlığı</th>
              <th>Firma</th>
              <th>Açıklama</th>
              <th>Durum</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;

  return renderLayout({
    title: 'Staj Pozisyonları',
    activeNav: 'stajlar',
    content,
    successMessage,
    errorMessage,
  });
}

export function renderStajForm({ mode = 'create', id = null, values = {}, firmalar = [], fieldErrors = {}, errorMessage = '' }) {
  const isEdit = mode === 'edit';
  const title = isEdit ? 'Staj Pozisyonu Düzenle' : 'Yeni Staj Pozisyonu Ekle';
  const action = isEdit ? `/stajlar/${escapeHtml(id)}/duzenle` : '/stajlar';
  const errorList = Object.values(fieldErrors);

  const selectedFirma = values.firma_id ? String(values.firma_id) : '';
  const firmaOptions = firmalar
    .map(
      (f) =>
        `<option value="${escapeHtml(f.firma_id)}" ${selectedFirma === String(f.firma_id) ? 'selected' : ''}>${escapeHtml(f.ad)}</option>`
    )
    .join('');

  const currentDurum = values.durum !== undefined ? String(values.durum) : 'Açık';

  const content = `
    <div class="page-header">
      <div>
        <h1 class="page-title">${title}</h1>
        <p class="page-subtitle">${isEdit ? 'Staj ilanı bilgilerini güncelleyin.' : 'Bir firmaya bağlı yeni bir staj pozisyonu oluşturun.'}</p>
      </div>
      <a href="/stajlar" class="btn btn-secondary">← Listeye Dön</a>
    </div>

    <div class="card form-card">
      <div class="card-body">
        <form method="POST" action="${action}" novalidate>
          <div class="form-group">
            <label for="firma_id" class="form-label">Firma <span class="required-mark">*</span></label>
            <select
              id="firma_id"
              name="firma_id"
              class="form-control ${fieldErrors.firma_id ? 'input-error' : ''}"
            >
              <option value="">-- Firma seçin --</option>
              ${firmaOptions}
            </select>
            ${fieldErrors.firma_id ? `<div class="field-error">${escapeHtml(fieldErrors.firma_id)}</div>` : ''}
          </div>

          <div class="form-group">
            <label for="baslik" class="form-label">Staj Başlığı <span class="required-mark">*</span></label>
            <input
              type="text"
              id="baslik"
              name="baslik"
              maxlength="150"
              value="${escapeHtml(values.baslik)}"
              placeholder="Örn. Full Stack Stajyeri"
              class="form-control ${fieldErrors.baslik ? 'input-error' : ''}"
            />
            ${fieldErrors.baslik ? `<div class="field-error">${escapeHtml(fieldErrors.baslik)}</div>` : '<div class="field-hint">En fazla 150 karakter.</div>'}
          </div>

          <div class="form-group">
            <label for="durum" class="form-label">İlan Durumu <span class="required-mark">*</span></label>
            <select
              id="durum"
              name="durum"
              class="form-control ${fieldErrors.durum ? 'input-error' : ''}"
            >
              <option value="">-- Durum seçin --</option>
              <option value="Açık" ${currentDurum === 'Açık' ? 'selected' : ''}>Açık</option>
              <option value="Kapalı" ${currentDurum === 'Kapalı' ? 'selected' : ''}>Kapalı</option>
            </select>
            ${fieldErrors.durum ? `<div class="field-error">${escapeHtml(fieldErrors.durum)}</div>` : ''}
          </div>

          <div class="form-group">
            <label for="aciklama" class="form-label">Açıklama</label>
            <textarea
              id="aciklama"
              name="aciklama"
              maxlength="1000"
              placeholder="Pozisyon sorumlulukları ve kısa açıklama (en fazla 1000 karakter)"
              class="form-control ${fieldErrors.aciklama ? 'input-error' : ''}"
            >${escapeHtml(values.aciklama)}</textarea>
            ${fieldErrors.aciklama ? `<div class="field-error">${escapeHtml(fieldErrors.aciklama)}</div>` : ''}
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary">${isEdit ? 'Değişiklikleri Kaydet' : 'Staj Pozisyonunu Kaydet'}</button>
            <a href="/stajlar" class="btn btn-secondary">İptal</a>
          </div>
        </form>
      </div>
    </div>
  `;

  return renderLayout({
    title,
    activeNav: 'stajlar',
    content,
    errorMessage,
    errorList,
  });
}

export function renderErrorPage({ status = 404, title = 'Sayfa Bulunamadı', message }) {
  const content = `
    <div class="card form-card">
      <div class="card-body">
        <h1 class="page-title">${escapeHtml(status)} · ${escapeHtml(title)}</h1>
        <p class="page-subtitle" style="margin-top: 0.75rem;">${escapeHtml(message)}</p>
        <div class="form-actions">
          <a href="/" class="btn btn-primary">Ana Sayfaya Dön</a>
        </div>
      </div>
    </div>
  `;

  return renderLayout({
    title,
    activeNav: '',
    content,
  });
}

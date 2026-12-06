import {
  renderColumnChart,
  renderDonutChart,
  renderRadarChart,
  renderScoreRing,
  renderSkillProfileChart,
  renderStackedGapChart,
} from './charts.js';

// Firma formlarında sektör seçimi: birden çok sektör işaretlenebilir (firma_sektor ara tablosu).
function selectedSektorIds(values = {}) {
  const v = values.sektor_ids ?? values.sektor_id;
  const list = Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v];
  return list.map(String);
}

function renderSektorCheckboxes(sektorler, values, hasError = false) {
  const selected = new Set(selectedSektorIds(values));
  const items = sektorler
    .map(
      (s) => `<label class="sektor-secenek">
            <input type="checkbox" name="sektor_id" value="${escapeHtml(s.sektor_id)}" ${selected.has(String(s.sektor_id)) ? 'checked' : ''} />
            <span>${escapeHtml(s.ad)}</span>
          </label>`
    )
    .join('');
  return `<div class="sektor-secim${hasError ? ' input-error' : ''}" role="group" aria-label="Sektörler">${items}</div>`;
}

function renderSektorTags(names) {
  const list = Array.isArray(names) ? names : String(names || '').split(', ').filter(Boolean);
  if (list.length === 0) return '<span class="text-muted">—</span>';
  return list.map((ad) => `<span class="tag">${escapeHtml(ad)}</span>`).join(' ');
}

// 'YYYY-AA-GG' → 'GG.AA.YYYY'; boşsa tire döner.
function formatTarih(val) {
  if (!val) return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(val));
  return m ? `${m[3]}.${m[2]}.${m[1]}` : String(val);
}

function renderZorunluTag(zorunlu) {
  return zorunlu
    ? '<span class="tag tag-zorunlu">Zorunlu</span>'
    : '<span class="tag tag-tercih">Tercih</span>';
}

function renderBasvuruDurum(durum) {
  const cls = durum === 'Kabul' ? 'durum-kabul' : durum === 'Red' ? 'durum-red' : 'durum-beklemede';
  return `<span class="durum-rozet ${cls}">${escapeHtml(durum)}</span>`;
}

function renderDanismanOptions(danismanlar = [], selected = '') {
  return danismanlar
    .map(
      (d) =>
        `<option value="${escapeHtml(d.danisman_id)}" ${String(selected) === String(d.danisman_id) ? 'selected' : ''}>${escapeHtml([d.unvan, d.ad, d.soyad].filter(Boolean).join(' '))} · ${escapeHtml(d.bolum)}</option>`
    )
    .join('');
}

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatLevel(level) {
  const num = Number(level);
  if (num >= 1 && num <= 2) return `${num}/5 (Başlangıç)`;
  if (num === 3) return `3/5 (Orta)`;
  if (num >= 4 && num <= 5) return `${num}/5 (İleri)`;
  return String(level);
}

function renderLevelMeter(level, tone = 'neutral') {
  const num = Number(level) || 0;
  const bars = [1, 2, 3, 4, 5]
    .map((n) => `<span class="${n <= num ? 'on' : ''}"></span>`)
    .join('');
  const label = num === 0 ? 'Yok (0/5)' : formatLevel(num);
  return `<span class="level-meter"><span class="level-bars ${tone}">${bars}</span><span>${escapeHtml(label)}</span></span>`;
}

function roleLabel(rol) {
  if (rol === 'ogrenci') return 'Öğrenci';
  if (rol === 'danisman') return 'Danışman';
  if (rol === 'firma') return 'Firma';
  return rol || '';
}

function getInitials(name) {
  if (!name) return 'YH';
  const parts = String(name).trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();
}

function renderLogoSvg() {
  return `<span class="brand-mark" aria-hidden="true">
    <svg class="brand-svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="2.5 6 8.5 3 15.5 6 21.5 3 21.5 18 15.5 21 8.5 18 2.5 21" opacity="0.72"></polygon>
      <line x1="8.5" y1="3" x2="8.5" y2="18" opacity="0.45"></line>
      <line x1="15.5" y1="6" x2="15.5" y2="21" opacity="0.45"></line>
      <circle cx="5.5" cy="15.5" r="1.8" fill="currentColor" stroke="none"></circle>
      <path class="brand-route" d="M5.5 15.5 C9 11.5, 12.5 15, 18 8.5" stroke="#22c55e" stroke-width="2.6"></path>
      <circle class="brand-halo" cx="18" cy="8.5" r="4.4" fill="#22c55e" stroke="none"></circle>
      <circle class="brand-pin" cx="18" cy="8.5" r="2.5" fill="#22c55e" stroke="#ffffff" stroke-width="1"></circle>
    </svg>
  </span>`;
}

function renderLevelOptions(selected) {
  const labels = {
    1: '1 - Başlangıç',
    2: '2 - Başlangıç+',
    3: '3 - Orta',
    4: '4 - İleri',
    5: '5 - Uzman',
  };
  return [1, 2, 3, 4, 5]
    .map(
      (n) =>
        `<option value="${n}" ${String(selected) === String(n) ? 'selected' : ''}>${labels[n]}</option>`
    )
    .join('');
}

function renderAlerts({ successMessage, errorMessage, errorList }) {
  let html = '';
  if (successMessage) {
    html += `<div class="notice notice-ok" role="status">${escapeHtml(successMessage)}</div>`;
  }
  if (errorMessage || (Array.isArray(errorList) && errorList.length > 0)) {
    const itemsHtml =
      Array.isArray(errorList) && errorList.length > 0
        ? `<ul>${errorList.map((msg) => `<li>${escapeHtml(msg)}</li>`).join('')}</ul>`
        : '';
    html += `
      <div class="notice notice-err" role="alert">
        ${escapeHtml(errorMessage || 'Lütfen aşağıdaki alanları kontrol edin.')}
        ${itemsHtml}
      </div>
    `;
  }
  return html;
}

function getNavGroupsForUser(user) {
  if (!user) return [];
  if (user.rol === 'ogrenci') {
    return [
      {
        label: 'Genel',
        items: [
          { key: 'home', href: '/', label: 'Ana Sayfa' },
          { key: 'ogrenciler', href: `/ogrenciler/${user.ogrenci_id}`, label: 'Profilim' },
        ],
      },
      {
        label: 'Keşfet',
        items: [
          { key: 'stajlar', href: '/stajlar', label: 'Staj İlanları' },
          { key: 'firmalar', href: '/firmalar', label: 'Firmalar' },
          { key: 'yetkinlikler', href: '/yetkinlikler', label: 'Yetkinlik Sözlüğü' },
          { key: 'basvurular', href: '/basvurular', label: 'Başvurularım' },
          { key: 'takvim', href: '/takvim', label: 'Staj Takvimi' },
          { key: 'harita', href: '/harita', label: 'Yetkinlik Haritası' },
          { key: 'radar', href: '/radar', label: 'Yetkinlik Radarı' },
          { key: 'ogrenme-plani', href: '/ogrenme-plani', label: 'Öğrenme Planı' },
          { key: 'mulakat-kocu', href: '/mulakat-kocu', label: 'Mülakat Stüdyosu' },
          { key: 'simulator', href: '/simulator', label: 'Simülatör' },
          { key: 'staj-kiyasla', href: '/staj-kiyasla', label: 'İki İlanı Kıyasla' },
          { key: 'karsilastirma', href: '/karsilastirma', label: 'Yetkinlik Karşılaştır' },
          { key: 'cv', href: '/cv-rehberi', label: 'CV Rehberi' },
        ],
      },
    ];
  }
  if (user.rol === 'firma') {
    return [
      {
        label: 'Genel',
        items: [
          { key: 'home', href: '/', label: 'Ana Sayfa' },
          { key: 'firmalar', href: '/firmalar', label: 'Firma Profilim' },
        ],
      },
      {
        label: 'İlanlar',
        items: [
          { key: 'stajlar', href: '/stajlar', label: 'Staj İlanları' },
          { key: 'basvurular', href: '/basvurular', label: 'Gelen Başvurular' },
          { key: 'takvim', href: '/takvim', label: 'Staj Takvimi' },
          { key: 'yetkinlikler', href: '/yetkinlikler', label: 'Yetkinlik Sözlüğü' },
          { key: 'harita', href: '/harita', label: 'Yetkinlik Haritası' },
          { key: 'radar', href: '/radar', label: 'Yetkinlik Radarı' },
        ],
      },
    ];
  }
  return [
    {
      label: 'Genel',
      items: [{ key: 'home', href: '/', label: 'Ana Sayfa' }],
    },
    {
      label: 'Veri Yönetimi',
      items: [
        { key: 'ogrenciler', href: '/ogrenciler', label: 'Öğrencilerim' },
        { key: 'basvurular', href: '/basvurular', label: 'Başvurular' },
        { key: 'yetkinlikler', href: '/yetkinlikler', label: 'Yetkinlikler' },
        { key: 'sektorler', href: '/sektorler', label: 'Sektörler' },
        { key: 'firmalar', href: '/firmalar', label: 'Firmalar' },
        { key: 'stajlar', href: '/stajlar', label: 'Stajlar' },
      ],
    },
    {
      label: 'Analiz',
      items: [
        { key: 'takvim', href: '/takvim', label: 'Staj Takvimi' },
        { key: 'harita', href: '/harita', label: 'Yetkinlik Haritası' },
        { key: 'radar', href: '/radar', label: 'Yetkinlik Radarı' },
        { key: 'ogrenme-plani', href: '/ogrenme-plani', label: 'Öğrenme Planı' },
        { key: 'karsilastirma', href: '/karsilastirma', label: 'Karşılaştırma' },
        { key: 'raporlar', href: '/raporlar', label: 'Raporlar' },
      ],
    },
  ];
}

function renderNavIcon(key) {
  const icons = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    ogrenciler: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    yetkinlikler: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    sektorler: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    firmalar: '<path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>',
    stajlar: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
    karsilastirma: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6 3"/>',
    raporlar: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    basvurular: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    harita: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 16.5 15.8 7.5"/><path d="M8.5 18h7"/>',
    simulator: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    takvim: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    'staj-kiyasla': '<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/>',
    cv: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
    'ogrenme-plani': '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6H15a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h6.5"/>',
    'mulakat-kocu': '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="13" y2="13"/>',
    radar: '<polygon points="12 2 21 8.5 17.5 19.5 6.5 19.5 3 8.5"/><polygon points="12 7 16.5 10.5 14.8 16 9.2 16 7.5 10.5"/>',
  };
  const body = icons[key] || '<circle cx="12" cy="12" r="4"/>';
  return `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function renderLayout({
  title,
  activeNav = '',
  topAction = '',
  content,
  user = null,
  successMessage = '',
  errorMessage = '',
  errorList = [],
}) {
  const groups = getNavGroupsForUser(user);
  const navHtml = groups
    .map(
      (g) => `
      <div class="nav-group">
        <div class="nav-group-label">${escapeHtml(g.label)}</div>
        <ul class="nav-list">
          ${g.items
            .map(
              (item) =>
                `<li><a href="${item.href}" class="${activeNav === item.key ? 'active' : ''}">${renderNavIcon(item.key)}<span>${escapeHtml(item.label)}</span></a></li>`
            )
            .join('')}
        </ul>
      </div>
    `
    )
    .join('');

  const roleText = roleLabel(user?.rol);
  const footHtml = user
    ? `
      <div class="sidebar-foot">
        <div class="user-meta">
          <span class="avatar">${escapeHtml(getInitials(user.displayName))}</span>
          <div style="min-width:0;">
            <div class="user-name">${escapeHtml(user.displayName)}</div>
            ${user.displayName !== roleText ? `<div class="user-role">${escapeHtml(user.rol === 'firma' && user.firma_ad ? `${roleText} · ${user.firma_ad}` : roleText)}</div>` : ''}
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:2px;flex-shrink:0;">
          <a href="/hesap/parola" class="btn btn-ghost" title="Parola Değiştir">Parola</a>
          <form method="POST" action="/cikis" class="inline-form">
            <button type="submit" class="btn btn-ghost">Çıkış</button>
          </form>
        </div>
      </div>
    `
    : '';

  const notifs = Array.isArray(user?._notifications) ? user._notifications : [];
  const notifJson = JSON.stringify(notifs).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
  const notifHtml = user
    ? `
      <div class="notif-wrap" id="yh-notif-wrap">
        <button type="button" class="notif-btn" id="yh-notif-btn" aria-label="Bildirimler" aria-expanded="false">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
          <span class="notif-badge" id="yh-notif-badge" style="display:none;">0</span>
        </button>
        <div class="notif-menu" id="yh-notif-menu" style="display:none;">
          <div class="notif-menu-head">
            <strong>Bildirimler</strong>
            <button type="button" class="link-btn" id="yh-notif-readall" style="font-size:11.5px;color:var(--ink-3);">Tümünü okundu yap</button>
          </div>
          <div class="notif-list" id="yh-notif-list"></div>
        </div>
      </div>
    `
    : '';

  const notifModalHtml = user
    ? `
      <div id="yh-arrive" class="yh-arrive" style="display:none;" role="dialog" aria-modal="true" aria-label="Başvuru sonucu">
        <div class="yh-arrive-card">
          <div class="yh-map-frame">
            <svg class="yh-route-svg" viewBox="0 0 640 270" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="640" height="270" fill="#18181c"/>
              <path d="M0 70 C95 54, 160 100, 250 86 C340 72, 420 30, 520 52 C575 64, 610 50, 640 38 L640 0 L0 0 Z" fill="#1e1e24"/>
              <path d="M0 212 C110 188, 195 232, 315 208 C425 184, 515 228, 640 196 L640 270 L0 270 Z" fill="#1d1d23"/>
              <path d="M0 135 C130 128, 220 158, 350 140 C465 126, 550 155, 640 146" stroke="rgba(255,255,255,0.06)" stroke-width="5"/>
              <path d="M0 48 H640 M0 104 H640 M0 176 H640 M0 232 H640 M105 0 V270 M300 0 V270 M525 0 V270" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>

              <path id="yh-arrive-track" d="M78 196 C150 194, 174 114, 256 118 C332 122, 352 178, 430 144 C478 122, 502 78, 554 74" stroke="rgba(255,255,255,0.18)" stroke-width="2.5" stroke-dasharray="6 6" stroke-linecap="round"/>
              <path id="yh-arrive-path" class="yh-arrive-path" d="M78 196 C150 194, 174 114, 256 118 C332 122, 352 178, 430 144 C478 122, 502 78, 554 74" stroke="#22c55e" stroke-width="3.6" stroke-linecap="round"/>

              <circle id="yh-arrive-dot" class="yh-arrive-dot" r="5.5" fill="#22c55e" stroke="#ffffff" stroke-width="2">
                <animateMotion id="yh-arrive-motion" dur="1.15s" begin="indefinite" fill="freeze" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1">
                  <mpath href="#yh-arrive-track"/>
                </animateMotion>
              </circle>

              <g class="yh-anode yh-anode-1">
                <circle cx="78" cy="196" r="5.5" fill="#18181c" stroke="#ffffff" stroke-width="2.2"/>
                <rect x="44" y="212" width="68" height="20" rx="4" fill="rgba(20,20,23,0.9)" stroke="rgba(255,255,255,0.14)"/>
                <text x="78" y="226" text-anchor="middle" fill="#f4f4f5" font-size="10.5" font-weight="600">Öğrenci</text>
              </g>
              <g class="yh-anode yh-anode-2">
                <circle cx="256" cy="118" r="5" fill="#18181c" stroke="#d4d4d8" stroke-width="2"/>
                <rect x="212" y="84" width="88" height="20" rx="4" fill="rgba(20,20,23,0.9)" stroke="rgba(255,255,255,0.12)"/>
                <text x="256" y="98" text-anchor="middle" fill="#d4d4d8" font-size="10.5">Yetkinlikler</text>
              </g>
              <g class="yh-anode yh-anode-3">
                <circle cx="430" cy="144" r="5" fill="#18181c" stroke="#d4d4d8" stroke-width="2"/>
                <rect x="392" y="160" width="76" height="20" rx="4" fill="rgba(20,20,23,0.9)" stroke="rgba(255,255,255,0.12)"/>
                <text x="430" y="174" text-anchor="middle" fill="#d4d4d8" font-size="10.5">Başvuru</text>
              </g>
              <g class="yh-anode yh-anode-4" id="yh-arrive-dest">
                <circle class="yh-burst-ring yh-burst-1" cx="554" cy="74" r="14" fill="none" stroke="#22c55e" stroke-width="2"/>
                <circle class="yh-burst-ring yh-burst-2" cx="554" cy="74" r="14" fill="none" stroke="#22c55e" stroke-width="1.5"/>
                <path id="yh-arrive-pin" d="M554 44 C544 44 538 50 538 59 C538 70 554 82 554 82 C554 82 570 70 570 59 C570 50 564 44 554 44 Z" fill="#16a34a" stroke="#ffffff" stroke-width="1.8"/>
                <path id="yh-arrive-check" d="M548 59 L552.5 63.5 L560.5 55" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
                <rect id="yh-arrive-pill" x="506" y="92" width="96" height="22" rx="4" fill="rgba(22,163,74,0.25)" stroke="rgba(34,197,94,0.65)"/>
                <text id="yh-arrive-label" x="554" y="107" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="700">Kabul Edildi!</text>
              </g>
            </svg>
          </div>
          <div class="yh-arrive-body">
            <div class="yh-arrive-eyebrow" id="yh-arrive-eyebrow">HEDEFE ULAŞILDI</div>
            <h2 class="yh-arrive-title" id="yh-arrive-title"></h2>
            <p class="yh-arrive-sub" id="yh-arrive-sub"></p>
            <div class="yh-arrive-actions" id="yh-arrive-actions"></div>
          </div>
        </div>
      </div>
      <script>
        (function () {
          var NOTIFS = ${notifJson};
          var USER_ROLE = ${JSON.stringify(user.rol)};
          var STORAGE_KEY = 'yh_read_notifs_' + ${JSON.stringify(user.kullanici_id)};
          var btn = document.getElementById('yh-notif-btn');
          var badge = document.getElementById('yh-notif-badge');
          var menu = document.getElementById('yh-notif-menu');
          var listEl = document.getElementById('yh-notif-list');
          var readAllBtn = document.getElementById('yh-notif-readall');
          var modal = document.getElementById('yh-arrive');
          if (!btn || !menu || !listEl) return;

          function getReadSet() {
            try { return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')); }
            catch (e) { return new Set(); }
          }
          function saveReadSet(set) {
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set))); } catch (e) {}
          }
          function esc(s) {
            return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
          }

          function renderNotifs() {
            var readSet = getReadSet();
            var unread = NOTIFS.filter(function (n) { return !readSet.has(n.id); }).length;
            if (unread > 0) {
              badge.textContent = unread;
              badge.style.display = 'inline-flex';
              btn.classList.add('has-unread');
            } else {
              badge.style.display = 'none';
              btn.classList.remove('has-unread');
            }

            if (NOTIFS.length === 0) {
              listEl.innerHTML = '<div class="notif-empty">Henüz yeni bildirim yok.</div>';
              return;
            }

            listEl.innerHTML = NOTIFS.map(function (n, idx) {
              var isUnread = !readSet.has(n.id);
              var dotCls = n.kind === 'accepted' ? 'ok' : n.kind === 'rejected' ? 'err' : 'wait';
              return '<button type="button" class="notif-item ' + (isUnread ? 'unread' : '') + '" data-idx="' + idx + '">' +
                '<span class="notif-dot ' + dotCls + '"></span>' +
                '<span class="notif-text">' +
                  '<span class="notif-title">' + esc(n.title) + '</span>' +
                  '<span class="notif-sub">' + esc(n.sub) + '</span>' +
                '</span>' +
              '</button>';
            }).join('');

            listEl.querySelectorAll('.notif-item').forEach(function (el) {
              el.addEventListener('click', function () {
                var item = NOTIFS[Number(el.getAttribute('data-idx'))];
                if (!item) return;
                var s = getReadSet();
                s.add(item.id);
                saveReadSet(s);
                renderNotifs();
                menu.style.display = 'none';
                btn.setAttribute('aria-expanded', 'false');

                if (USER_ROLE === 'ogrenci' && (item.kind === 'accepted' || item.kind === 'rejected')) {
                  openArrivalModal(item);
                } else {
                  window.location.href = item.href;
                }
              });
            });
          }

          function openArrivalModal(item) {
            var ok = item.kind === 'accepted';
            var path = document.getElementById('yh-arrive-path');
            var dot = document.getElementById('yh-arrive-dot');
            var pin = document.getElementById('yh-arrive-pin');
            var pill = document.getElementById('yh-arrive-pill');
            var label = document.getElementById('yh-arrive-label');
            var check = document.getElementById('yh-arrive-check');
            var color = ok ? '#22c55e' : '#d97706';

            path.setAttribute('stroke', color);
            dot.setAttribute('fill', color);
            pin.setAttribute('fill', ok ? '#16a34a' : '#d97706');
            pill.setAttribute('fill', ok ? 'rgba(22,163,74,0.25)' : 'rgba(217,119,6,0.22)');
            pill.setAttribute('stroke', ok ? 'rgba(34,197,94,0.65)' : 'rgba(245,158,11,0.6)');
            label.textContent = ok ? 'Kabul Edildi!' : 'Yeni Rota';
            check.setAttribute('d', ok ? 'M548 59 L552.5 63.5 L560.5 55' : 'M550 55 L558 63 M558 55 L550 63');
            modal.querySelectorAll('.yh-burst-ring').forEach(function (r) { r.setAttribute('stroke', color); });

            document.getElementById('yh-arrive-eyebrow').textContent = ok ? 'HEDEFE ULAŞILDI' : 'BAŞVURU SONUCU';
            document.getElementById('yh-arrive-eyebrow').style.color = ok ? '#4ade80' : '#fbbf24';
            document.getElementById('yh-arrive-title').textContent = item.firma + ' · ' + item.baslik;
            document.getElementById('yh-arrive-sub').textContent = ok
              ? 'Tebrikler! Staj başvurunuz firma tarafından kabul edildi. Rotanız başarıyla hedefe ulaştı.'
              : 'Bu ilan için değerlendirme olumsuz sonuçlandı. Simülatörde eksik yetkinliklerinizi test edip yeni ilanlara hazırlanabilirsiniz.';

            document.getElementById('yh-arrive-actions').innerHTML = ok
              ? '<a href="/basvurular" class="btn btn-ok-solid">Başvurularıma Git</a><button type="button" class="btn btn-dark-ghost" id="yh-arrive-close">Kapat</button>'
              : '<a href="/simulator" class="btn btn-ok-solid">Simülatörde Geliştir</a><a href="/karsilastirma?staj_id=' + item.staj_id + '" class="btn btn-dark-ghost">Eksikleri Gör</a><button type="button" class="btn btn-dark-ghost" id="yh-arrive-close">Kapat</button>';

            document.getElementById('yh-arrive-close').addEventListener('click', closeArrivalModal);

            modal.style.display = 'flex';
            modal.classList.remove('yh-arrive-run');
            void modal.offsetWidth;
            modal.classList.add('yh-arrive-run');
            var motion = document.getElementById('yh-arrive-motion');
            if (motion && motion.beginElement) motion.beginElement();
          }

          function closeArrivalModal() {
            modal.style.display = 'none';
            modal.classList.remove('yh-arrive-run');
          }

          modal.addEventListener('click', function (e) {
            if (e.target === modal) closeArrivalModal();
          });

          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var open = menu.style.display === 'block';
            menu.style.display = open ? 'none' : 'block';
            btn.setAttribute('aria-expanded', open ? 'false' : 'true');
          });

          readAllBtn.addEventListener('click', function () {
            var s = getReadSet();
            NOTIFS.forEach(function (n) { s.add(n.id); });
            saveReadSet(s);
            renderNotifs();
          });

          document.addEventListener('click', function (e) {
            if (!document.getElementById('yh-notif-wrap').contains(e.target)) {
              menu.style.display = 'none';
              btn.setAttribute('aria-expanded', 'false');
            }
          });

          renderNotifs();
        })();
      </script>
    `
    : '';

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} · YetkinHarita</title>
  <script>try{if(localStorage.getItem('yh_theme')==='dark')document.documentElement.classList.add('theme-dark');}catch(e){}</script>
  <link rel="stylesheet" href="/style.css" />
</head>
<body class="role-${escapeHtml(user?.rol || 'guest')}">
  <div class="app-shell">
    <aside class="sidebar">
      <div class="sidebar-head">
        <a href="/" class="brand">${renderLogoSvg()}<span>YetkinHarita</span></a>
      </div>
      <nav class="sidebar-nav" aria-label="Ana menü">${navHtml}</nav>
      ${footHtml}
    </aside>

    <div class="main-area">
      <header class="topbar">
        <div class="breadcrumb">
          <span>YetkinHarita</span>
          <span>/</span>
          <strong>${escapeHtml(title)}</strong>
        </div>
        <div class="topbar-right">
          <button type="button" class="notif-btn" id="yh-theme-btn" title="Tema Değiştir" aria-label="Tema Değiştir">
            <svg class="icon-moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            <svg class="icon-sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
          </button>
          ${notifHtml}${topAction}
        </div>
      </header>

      <main class="page-body">
        ${renderAlerts({ successMessage, errorMessage, errorList })}
        ${content}
      </main>
    </div>
  </div>
  ${notifModalHtml}
  <script>
    (function () {
      var tbtn = document.getElementById('yh-theme-btn');
      if (tbtn) {
        tbtn.addEventListener('click', function () {
          var dark = document.documentElement.classList.toggle('theme-dark');
          try { localStorage.setItem('yh_theme', dark ? 'dark' : 'light'); } catch (e) {}
        });
      }
    })();
  </script>
</body>
</html>`;
}

export function renderLoginPage({ values = {}, errorMessage = '', successMessage = '', demoPassword = '', sonraki = '/' }) {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Giriş · YetkinHarita</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <div id="yh-intro" class="yh-intro" aria-hidden="true">
    <div class="yh-intro-box">
      <div class="yh-map-frame">
        <svg class="yh-route-svg" viewBox="0 0 640 310" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="640" height="310" fill="#18181c"/>

          <path d="M0 78 C95 62, 160 112, 250 96 C340 80, 420 35, 520 58 C575 70, 610 56, 640 44 L640 0 L0 0 Z" fill="#1e1e24"/>
          <path d="M0 245 C110 218, 195 268, 315 240 C425 214, 515 262, 640 226 L640 310 L0 310 Z" fill="#1d1d23"/>
          <path d="M120 120 L215 110 L235 178 L145 190 Z" fill="#222228" opacity="0.7"/>
          <path d="M355 82 L470 72 L488 152 L372 162 Z" fill="#222228" opacity="0.65"/>
          <path d="M250 185 L345 175 L362 232 L262 240 Z" fill="#212127" opacity="0.65"/>

          <path d="M0 155 C130 148, 220 180, 350 162 C465 146, 550 178, 640 168" stroke="rgba(255,255,255,0.07)" stroke-width="6"/>
          <path d="M170 0 C182 95, 165 195, 192 310" stroke="rgba(255,255,255,0.05)" stroke-width="4"/>
          <path d="M430 0 C412 105, 448 205, 422 310" stroke="rgba(255,255,255,0.05)" stroke-width="4"/>

          <path d="M0 52 H640 M0 112 H640 M0 202 H640 M0 264 H640 M85 0 V310 M275 0 V310 M545 0 V310" stroke="rgba(255,255,255,0.045)" stroke-width="1"/>
          <path d="M30 280 Q150 220 260 250 T510 190 T635 120" stroke="rgba(255,255,255,0.04)" stroke-width="1.2"/>
          <path d="M10 95 Q140 135 280 75 T590 95" stroke="rgba(255,255,255,0.04)" stroke-width="1.2"/>

          <path id="yh-route-track" class="yh-route-bg" d="M88 228 C156 226, 178 134, 258 138 C332 142, 352 204, 428 168 C472 146, 498 92, 548 86" stroke="rgba(255,255,255,0.2)" stroke-width="2.5" stroke-dasharray="6 6" stroke-linecap="round"/>
          <path class="yh-route-path" d="M88 228 C156 226, 178 134, 258 138 C332 142, 352 204, 428 168 C472 146, 498 92, 548 86" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>

          <circle class="yh-route-dot" r="5" fill="#16a34a" stroke="#ffffff" stroke-width="2">
            <animateMotion id="yh-dot-motion" dur="1.25s" begin="indefinite" fill="freeze" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1">
              <mpath href="#yh-route-track"/>
            </animateMotion>
          </circle>

          <g class="yh-node yh-node-1">
            <circle cx="88" cy="228" r="11" fill="#ffffff" fill-opacity="0.1"/>
            <circle cx="88" cy="228" r="5.5" fill="#18181c" stroke="#ffffff" stroke-width="2.5"/>
            <rect x="52" y="246" width="72" height="22" rx="4" fill="rgba(20,20,23,0.88)" stroke="rgba(255,255,255,0.14)"/>
            <text x="88" y="261" text-anchor="middle" fill="#f4f4f5" font-size="11" font-weight="600">Öğrenci</text>
          </g>

          <g class="yh-node yh-node-2">
            <circle cx="258" cy="138" r="5" fill="#18181c" stroke="#d4d4d8" stroke-width="2"/>
            <rect x="214" y="102" width="88" height="22" rx="4" fill="rgba(20,20,23,0.88)" stroke="rgba(255,255,255,0.12)"/>
            <text x="258" y="117" text-anchor="middle" fill="#d4d4d8" font-size="11">Yetkinlikler</text>
          </g>

          <g class="yh-node yh-node-3">
            <circle cx="428" cy="168" r="5" fill="#18181c" stroke="#d4d4d8" stroke-width="2"/>
            <rect x="385" y="184" width="86" height="22" rx="4" fill="rgba(20,20,23,0.88)" stroke="rgba(255,255,255,0.12)"/>
            <text x="428" y="199" text-anchor="middle" fill="#d4d4d8" font-size="11">Eşleştirme</text>
          </g>

          <g class="yh-node yh-node-4">
            <circle cx="548" cy="86" r="15" fill="#16a34a" fill-opacity="0.22"/>
            <path d="M548 58 C539 58 533 64 533 72 C533 82 548 93 548 93 C548 93 563 82 563 72 C563 64 557 58 548 58 Z" fill="#16a34a" stroke="#ffffff" stroke-width="1.8"/>
            <circle cx="548" cy="72" r="4" fill="#ffffff"/>
            <rect x="520" y="104" width="56" height="22" rx="4" fill="rgba(22,163,74,0.2)" stroke="rgba(22,163,74,0.55)"/>
            <text x="548" y="119" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">Staj</text>
          </g>
        </svg>
      </div>

      <div class="yh-intro-brand">
        ${renderLogoSvg()}
        <span>YetkinHarita</span>
      </div>
    </div>
  </div>

  <div class="login-shell">
    <aside class="login-aside">
      <div>
        <a href="/giris" class="brand">${renderLogoSvg()}<span>YetkinHarita</span></a>
        <h2>Staj ve sektör yetkinlik takibi</h2>
        <p>Öğrenci yetkinliklerini firma ve pozisyon beklentileriyle karşılaştırın, eksik alanları raporlayın.</p>
      </div>

      <div class="demo-accounts demo-box">
        <div class="demo-accounts-head">
          <span class="demo-accounts-title">Test hesapları</span>
          <span class="demo-pass-tag">Parola: ${escapeHtml(demoPassword)}</span>
        </div>

        <div class="demo-tabs" role="tablist">
          <button type="button" class="demo-tab active" data-demo-tab="ogrenci" onclick="switchDemoTab('ogrenci')">Öğrenci</button>
          <button type="button" class="demo-tab" data-demo-tab="danisman" onclick="switchDemoTab('danisman')">Danışman</button>
          <button type="button" class="demo-tab" data-demo-tab="firma" onclick="switchDemoTab('firma')">Firma</button>
        </div>

        <div class="demo-pane" data-demo-pane="ogrenci">
          <button type="button" class="demo-card" onclick="fillDemo('kerem.aydin@okul.example')">
            <span class="demo-card-name">Kerem Aydın</span>
            <code>kerem.aydin@okul.example</code>
          </button>
          <button type="button" class="demo-card" onclick="fillDemo('zeynep.kaya@okul.example')">
            <span class="demo-card-name">Zeynep Kaya</span>
            <code>zeynep.kaya@okul.example</code>
          </button>
        </div>

        <div class="demo-pane" data-demo-pane="danisman" style="display:none;">
          <button type="button" class="demo-card" onclick="fillDemo('danisman@okul.example')">
            <span class="demo-card-name">Dr. Öğr. Üyesi Ayşe Yılmaz</span>
            <code>danisman@okul.example</code>
          </button>
          <button type="button" class="demo-card" onclick="fillDemo('danisman2@okul.example')">
            <span class="demo-card-name">Öğr. Gör. Hakan Öztürk</span>
            <code>danisman2@okul.example</code>
          </button>
        </div>

        <div class="demo-pane" data-demo-pane="firma" style="display:none;">
          <button type="button" class="demo-card" onclick="fillDemo('temsilci1@kurgu-yazilim.example')">
            <span class="demo-card-name">Kurgu Yazılım · Can Erdem</span>
            <code>temsilci1@kurgu-yazilim.example</code>
          </button>
          <button type="button" class="demo-card" onclick="fillDemo('temsilci1@hayali-finans.example')">
            <span class="demo-card-name">Hayali Finans · Gizem Tuna</span>
            <code>temsilci1@hayali-finans.example</code>
          </button>
        </div>
      </div>
    </aside>

    <main class="login-main">
      <div class="login-card">
        <h1>Sisteme Giriş</h1>
        <p class="page-sub">Hesap rolünüz giriş yaptığınızda otomatik belirlenir.</p>
        ${renderAlerts({ successMessage, errorMessage })}

        <form method="POST" action="/giris" novalidate>
          <input type="hidden" name="sonraki" value="${escapeHtml(sonraki)}" />
          <div class="form-group">
            <label for="eposta" class="form-label">E-posta <span class="req">*</span></label>
            <input type="email" id="eposta" name="eposta" value="${escapeHtml(values.eposta)}" placeholder="ad@okul.example" class="form-control" autocomplete="username" />
          </div>
          <div class="form-group">
            <label for="parola" class="form-label">Parola <span class="req">*</span></label>
            <input type="password" id="parola" name="parola" placeholder="Parolanız" class="form-control" autocomplete="current-password" />
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;">Giriş Yap</button>
        </form>
        <p class="auth-switch">Hesabınız yok mu? <a href="/kayit">Kayıt Ol</a></p>
      </div>
    </main>
  </div>
  <script>
    function fillDemo(email) {
      document.getElementById('eposta').value = email;
      document.getElementById('parola').value = ${JSON.stringify(demoPassword)};
    }
    function switchDemoTab(role) {
      document.querySelectorAll('[data-demo-tab]').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-demo-tab') === role);
      });
      document.querySelectorAll('[data-demo-pane]').forEach(function (pane) {
        pane.style.display = pane.getAttribute('data-demo-pane') === role ? '' : 'none';
      });
    }
    function playIntro() {
      var el = document.getElementById('yh-intro');
      if (!el) return;
      if (${errorMessage ? 'true' : 'false'}) {
        el.style.display = 'none';
        return;
      }
      el.style.display = 'flex';
      el.classList.remove('yh-intro-hide', 'yh-intro-run');
      void el.offsetWidth;
      el.classList.add('yh-intro-run');
      var motion = document.getElementById('yh-dot-motion');
      if (motion && motion.beginElement) motion.beginElement();
      setTimeout(function () {
        el.classList.add('yh-intro-hide');
        setTimeout(function () { el.style.display = 'none'; }, 420);
      }, 1900);
    }
    playIntro();
  </script>
</body>
</html>`;
}

export function renderRegisterPage({ values = {}, errorMessage = '', errorList = [], sektorler = [], danismanlar = [] }) {
  const rol = ['ogrenci', 'firma', 'danisman'].includes(values.rol) ? values.rol : 'ogrenci';
  const sektorSecimi = renderSektorCheckboxes(sektorler, values);

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kayıt Ol · YetkinHarita</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <div class="login-shell">
    <aside class="login-aside">
      <div>
        <a href="/giris" class="brand">${renderLogoSvg()}<span>YetkinHarita</span></a>
        <h2>Yeni hesap oluşturun</h2>
        <p>Öğrenci, firma temsilcisi veya danışman olarak kaydolup yetkinlik haritasını hemen kullanmaya başlayabilirsiniz.</p>
      </div>

      <div class="demo-accounts">
        <div class="demo-accounts-title">Rol kapsamı</div>
        <div class="demo-row">
          <div>Öğrenci · Profil, yetkinlik karşılaştırma ve CV rehberi</div>
        </div>
        <div class="demo-row">
          <div>Firma · Firma profili ve staj ilanı yönetimi</div>
        </div>
        <div class="demo-row">
          <div>Danışman · Kendi öğrencileri, başvuruları ve raporlar</div>
        </div>
      </div>
    </aside>

    <main class="login-main">
      <div class="login-card register-card">
        <h1>Kayıt Ol</h1>
        <p class="page-sub">Hesap türünü seçip bilgilerinizi girin.</p>
        ${renderAlerts({ errorMessage, errorList })}

        <form method="POST" action="/kayit" novalidate>
          <div class="role-tabs" role="radiogroup" aria-label="Hesap rolü">
            <label class="role-tab ${rol === 'ogrenci' ? 'active' : ''}">
              <input type="radio" name="rol" value="ogrenci" ${rol === 'ogrenci' ? 'checked' : ''} onchange="switchRole('ogrenci')" />
              <span>Öğrenci</span>
            </label>
            <label class="role-tab ${rol === 'firma' ? 'active' : ''}">
              <input type="radio" name="rol" value="firma" ${rol === 'firma' ? 'checked' : ''} onchange="switchRole('firma')" />
              <span>Firma</span>
            </label>
            <label class="role-tab ${rol === 'danisman' ? 'active' : ''}">
              <input type="radio" name="rol" value="danisman" ${rol === 'danisman' ? 'checked' : ''} onchange="switchRole('danisman')" />
              <span>Danışman</span>
            </label>
          </div>

          <div id="fields-ogrenci" style="${rol === 'ogrenci' ? '' : 'display:none;'}">
            <div class="form-row-2">
              <div class="form-group">
                <label for="ad" class="form-label">Ad <span class="req">*</span></label>
                <input type="text" id="ad" name="ad" value="${escapeHtml(values.ad)}" placeholder="Adınız" class="form-control" />
              </div>
              <div class="form-group">
                <label for="soyad" class="form-label">Soyad <span class="req">*</span></label>
                <input type="text" id="soyad" name="soyad" value="${escapeHtml(values.soyad)}" placeholder="Soyadınız" class="form-control" />
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label for="bolum" class="form-label">Bölüm <span class="req">*</span></label>
                <input type="text" id="bolum" name="bolum" value="${escapeHtml(values.bolum)}" placeholder="Bilgisayar Mühendisliği" class="form-control" />
              </div>
              <div class="form-group">
                <label for="sinif" class="form-label">Sınıf <span class="req">*</span></label>
                <select id="sinif" name="sinif" class="form-control">
                  ${[1, 2, 3, 4]
                    .map((n) => `<option value="${n}" ${String(values.sinif || 3) === String(n) ? 'selected' : ''}>${n}. Sınıf</option>`)
                    .join('')}
                </select>
              </div>
            </div>
            <div class="form-group">
              <label for="danisman_id" class="form-label">Danışman</label>
              <select id="danisman_id" name="danisman_id" class="form-control">
                <option value="">Henüz belli değil</option>
                ${renderDanismanOptions(danismanlar, values.danisman_id)}
              </select>
              <div class="form-hint">Danışmanınız staj başvurularınızı ve yetkinlik gelişiminizi izleyebilir.</div>
            </div>
          </div>

          <div id="fields-firma" style="${rol === 'firma' ? '' : 'display:none;'}">
            <div class="form-group">
              <label for="temsilci_ad_soyad" class="form-label">Temsilci Adı Soyadı <span class="req">*</span></label>
              <input type="text" id="temsilci_ad_soyad" name="temsilci_ad_soyad" maxlength="150" value="${escapeHtml(values.temsilci_ad_soyad)}" placeholder="Hesabı kullanacak kişi" class="form-control" />
            </div>
            <div class="form-group">
              <label for="firma_ad" class="form-label">Firma Adı <span class="req">*</span></label>
              <input type="text" id="firma_ad" name="firma_ad" value="${escapeHtml(values.firma_ad)}" placeholder="Örnek Teknoloji A.Ş." class="form-control" />
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <div class="form-label">Sektörler <span class="req">*</span></div>
                ${sektorSecimi}
                <div class="form-hint">Firmanızın faaliyet gösterdiği tüm sektörleri işaretleyin.</div>
              </div>
              <div class="form-group">
                <label for="sehir" class="form-label">Şehir</label>
                <input type="text" id="sehir" name="sehir" value="${escapeHtml(values.sehir)}" placeholder="İstanbul" class="form-control" />
              </div>
            </div>
            <div class="form-group">
              <label for="web_sitesi" class="form-label">Web Sitesi</label>
              <input type="text" id="web_sitesi" name="web_sitesi" value="${escapeHtml(values.web_sitesi)}" placeholder="https://ornek.com" class="form-control" />
            </div>
          </div>

          <div id="fields-danisman" style="${rol === 'danisman' ? '' : 'display:none;'}">
            <div class="form-row-2">
              <div class="form-group">
                <label for="d_ad" class="form-label">Ad <span class="req">*</span></label>
                <input type="text" id="d_ad" name="d_ad" maxlength="100" value="${escapeHtml(values.d_ad)}" class="form-control" />
              </div>
              <div class="form-group">
                <label for="d_soyad" class="form-label">Soyad <span class="req">*</span></label>
                <input type="text" id="d_soyad" name="d_soyad" maxlength="100" value="${escapeHtml(values.d_soyad)}" class="form-control" />
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label for="d_unvan" class="form-label">Unvan</label>
                <input type="text" id="d_unvan" name="d_unvan" maxlength="50" value="${escapeHtml(values.d_unvan)}" placeholder="Dr. Öğr. Üyesi" class="form-control" />
              </div>
              <div class="form-group">
                <label for="d_bolum" class="form-label">Bölüm <span class="req">*</span></label>
                <input type="text" id="d_bolum" name="d_bolum" maxlength="150" value="${escapeHtml(values.d_bolum)}" placeholder="Yazılım Geliştirme" class="form-control" />
              </div>
            </div>
            <div class="form-group">
              <label for="danisman_kodu" class="form-label">Akademisyen Doğrulama Kodu <span class="req">*</span></label>
              <input type="text" id="danisman_kodu" name="danisman_kodu" value="${escapeHtml(values.danisman_kodu)}" placeholder="Bölüm başkanlığı yetki kodu" class="form-control" />
              <div class="form-hint">Danışman hesabı yalnızca bölüm başkanlığından alınan doğrulama koduyla açılır.</div>
            </div>
          </div>

          <div class="form-group">
            <label for="eposta" class="form-label">E-posta <span class="req">*</span></label>
            <input type="email" id="eposta" name="eposta" value="${escapeHtml(values.eposta)}" placeholder="ad@okul.example" class="form-control" autocomplete="username" />
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label for="parola" class="form-label">Parola <span class="req">*</span></label>
              <input type="password" id="parola" name="parola" placeholder="En az 6 karakter" class="form-control" autocomplete="new-password" />
            </div>
            <div class="form-group">
              <label for="parola_tekrar" class="form-label">Parola Tekrar <span class="req">*</span></label>
              <input type="password" id="parola_tekrar" name="parola_tekrar" placeholder="Tekrar girin" class="form-control" autocomplete="new-password" />
            </div>
          </div>

          <button type="submit" class="btn btn-primary" style="width:100%;">Hesap Oluştur</button>
        </form>
        <p class="auth-switch">Zaten hesabınız var mı? <a href="/giris">Giriş Yap</a></p>
      </div>
    </main>
  </div>
  <script>
    function switchRole(role) {
      document.getElementById('fields-ogrenci').style.display = role === 'ogrenci' ? '' : 'none';
      document.getElementById('fields-firma').style.display = role === 'firma' ? '' : 'none';
      document.getElementById('fields-danisman').style.display = role === 'danisman' ? '' : 'none';
      document.querySelectorAll('.role-tab').forEach(function (tab) {
        var input = tab.querySelector('input');
        tab.classList.toggle('active', input && input.value === role);
      });
    }
  </script>
</body>
</html>`;
}

export function renderHomePage({
  counts,
  stajlar = [],
  yetkinlikler = [],
  topYetkinlikler = [],
  ogrenciler = [],
  studentMatches = [],
  firmaStajlar = [],
  user,
}) {
  const metrics = [];
  if (user.rol === 'danisman') {
    metrics.push(
      { label: 'Öğrenci', num: counts.ogrenci, href: '/ogrenciler', link: 'Listele' },
      { label: 'Yetkinlik', num: counts.yetkinlik, href: '/yetkinlikler', link: 'Yönet' },
      { label: 'Sektör', num: counts.sektor, href: '/sektorler', link: 'Yönet' },
      { label: 'Firma', num: counts.firma, href: '/firmalar', link: 'Görüntüle' },
      { label: 'Staj İlanı', num: counts.staj, href: '/stajlar', link: 'Filtrele' }
    );
  } else if (user.rol === 'ogrenci') {
    metrics.push(
      { label: 'Açık Staj İlanı', num: stajlar.filter((s) => s.durum === 'Açık').length, href: '/stajlar?durum=A%C3%A7%C4%B1k', link: 'İncele' },
      { label: 'Toplam İlan', num: counts.staj, href: '/stajlar', link: 'Filtrele' },
      { label: 'Yetkinlik Sözlüğü', num: counts.yetkinlik, href: '/yetkinlikler', link: 'Görüntüle' },
      { label: 'Firma', num: counts.firma, href: '/firmalar', link: 'Görüntüle' }
    );
  } else {
    metrics.push(
      { label: 'Firmanızın İlanları', num: firmaStajlar.length, href: `/stajlar?firma_id=${user.firma_id}`, link: 'Yönet' },
      { label: 'Toplam Staj İlanı', num: counts.staj, href: '/stajlar', link: 'Listele' },
      { label: 'Yetkinlik Sözlüğü', num: counts.yetkinlik, href: '/yetkinlikler', link: 'Görüntüle' },
      { label: 'Sektör', num: counts.sektor, href: '/firmalar', link: 'Firmam' }
    );
  }

  const metricHtml = metrics
    .map(
      (m) => `
      <div class="metric-item">
        <div class="metric-label">${escapeHtml(m.label)}</div>
        <div class="metric-num">${escapeHtml(m.num)}</div>
        <a href="${m.href}" class="metric-link">${escapeHtml(m.link)} →</a>
      </div>
    `
    )
    .join('');

  const quickItems =
    user.rol === 'ogrenci'
      ? [
          { href: `/ogrenciler/${user.ogrenci_id}`, text: 'Yetkinliklerimi güncelle' },
          { href: '/karsilastirma', text: 'Pozisyonla yetkinlik karşılaştır' },
          { href: '/cv-rehberi', text: 'CV hazırlama rehberi ve önizleme' },
          { href: '/stajlar?durum=A%C3%A7%C4%B1k', text: 'Açık staj ilanlarını gör' },
        ]
      : user.rol === 'firma'
        ? [
            { href: '/stajlar/yeni', text: 'Yeni staj ilanı aç' },
            { href: '/firmalar', text: 'Firma bilgilerimi düzenle' },
            { href: '/stajlar', text: 'Tüm staj ilanlarını gör' },
            { href: '/yetkinlikler', text: 'Yetkinlik sözlüğüne bak' },
          ]
        : [
            { href: '/raporlar', text: 'Talep ve boşluk raporlarını aç' },
            { href: '/karsilastirma', text: 'Öğrenci–pozisyon karşılaştır' },
            { href: '/yetkinlikler/yeni', text: 'Yeni yetkinlik ekle' },
            { href: '/sektorler/yeni', text: 'Yeni sektör ekle' },
          ];

  const maxDemand = Math.max(1, ...topYetkinlikler.map((y) => Number(y.pozisyon_sayisi) || 0));
  const demandRows =
    topYetkinlikler.length === 0
      ? `<tr><td colspan="3" class="empty-state">Henüz pozisyon yetkinliği tanımlanmamış.</td></tr>`
      : topYetkinlikler
          .slice(0, 5)
          .map((y) => {
            const pct = Math.round((Number(y.pozisyon_sayisi) / maxDemand) * 100);
            return `
          <tr>
            <td><a href="/stajlar?yetkinlik_id=${escapeHtml(y.yetkinlik_id)}"><strong>${escapeHtml(y.yetkinlik_ad)}</strong></a></td>
            <td>
              <div class="bar-cell">
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
                <span>${escapeHtml(y.pozisyon_sayisi)} ilan</span>
              </div>
            </td>
            <td class="text-muted">ort. ${escapeHtml(y.ortalama_min_seviye)}/5</td>
          </tr>
        `;
          })
          .join('');

  let primaryBlock = '';
  if (user.rol === 'ogrenci') {
    const matchRows =
      studentMatches.length === 0
        ? `<tr><td colspan="4" class="empty-state">Açık staj ilanı bulunmuyor.</td></tr>`
        : studentMatches
            .map((m) => {
              const pctClass =
                m.uyum_yuzdesi === null ? '' : m.uyum_yuzdesi >= 75 ? 'pct-high' : m.uyum_yuzdesi >= 40 ? 'pct-mid' : 'pct-low';
              const barColor =
                m.uyum_yuzdesi === null ? '#d4d4d8' : m.uyum_yuzdesi >= 75 ? '#16a34a' : m.uyum_yuzdesi >= 40 ? '#d97706' : '#dc2626';
              const width = m.uyum_yuzdesi === null ? 0 : m.uyum_yuzdesi;
              return `
            <tr>
              <td>
                <a href="/stajlar/${escapeHtml(m.staj_id)}"><strong>${escapeHtml(m.baslik)}</strong></a>
                <div class="text-muted" style="font-size:12px;">${escapeHtml(m.firma_ad)}</div>
              </td>
              <td>
                ${
                  m.uyum_yuzdesi === null
                    ? '<span class="text-muted">Şart tanımlanmamış</span>'
                    : `<div class="bar-cell">
                        <div class="bar-track"><div class="bar-fill" style="width:${width}%;background:${barColor};"></div></div>
                        <span class="pct-badge ${pctClass}">%${escapeHtml(m.uyum_yuzdesi)}</span>
                      </div>`
                }
              </td>
              <td class="text-muted" style="font-size:12.5px;">
                ${m.uyum_yuzdesi === null ? '—' : `${escapeHtml(m.karsilanan_sart)}/${escapeHtml(m.toplam_sart)} şart`}
              </td>
              <td style="text-align:right;"><a href="/karsilastirma?staj_id=${escapeHtml(m.staj_id)}">Karşılaştır</a></td>
            </tr>
          `;
            })
            .join('');

    primaryBlock = `
      <section>
        <div class="section-title">
          <span>Açık İlanlarla Uyumunuz</span>
          <a href="/karsilastirma" style="font-size:12.5px;font-weight:500;">Karşılaştırma ekranı</a>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Pozisyon</th>
                <th>Uyum Oranı</th>
                <th>Karşılanan</th>
                <th></th>
              </tr>
            </thead>
            <tbody>${matchRows}</tbody>
          </table>
        </div>
      </section>
    `;
  } else if (user.rol === 'danisman') {
    const ogrenciRows =
      ogrenciler.length === 0
        ? `<tr><td colspan="3" class="empty-state">Kayıtlı öğrenci yok.</td></tr>`
        : ogrenciler
            .slice(0, 6)
            .map(
              (o) => `
            <tr>
              <td><a href="/ogrenciler/${escapeHtml(o.ogrenci_id)}"><strong>${escapeHtml(o.ad)} ${escapeHtml(o.soyad)}</strong></a><div class="text-muted" style="font-size:12px;">${escapeHtml(o.bolum)} · ${escapeHtml(o.sinif)}. sınıf</div></td>
              <td style="font-size:12.5px;">${o.yetkinlik_ozeti ? escapeHtml(o.yetkinlik_ozeti) : '<span class="text-muted">Yetkinlik girilmemiş</span>'}</td>
              <td style="text-align:right;"><a href="/karsilastirma?ogrenci_id=${escapeHtml(o.ogrenci_id)}">Karşılaştır</a></td>
            </tr>
          `
            )
            .join('');

    primaryBlock = `
      <section>
        <div class="section-title">
          <span>Öğrenci Yetkinlik Özeti</span>
          <a href="/ogrenciler" style="font-size:12.5px;font-weight:500;">Tüm öğrenciler</a>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Öğrenci</th>
                <th>Yetkinlikler</th>
                <th></th>
              </tr>
            </thead>
            <tbody>${ogrenciRows}</tbody>
          </table>
        </div>
      </section>
    `;
  } else {
    const reqRows =
      firmaStajlar.length === 0
        ? `<tr><td colspan="4" class="empty-state">Henüz ilanınız yok.</td></tr>`
        : firmaStajlar
            .map(
              (s) => `
            <tr>
              <td><a href="/stajlar/${escapeHtml(s.staj_id)}"><strong>${escapeHtml(s.baslik)}</strong></a></td>
              <td><span class="status-dot ${s.durum === 'Açık' ? 'status-open' : 'status-closed'}">${escapeHtml(s.durum)}</span></td>
              <td style="font-size:12.5px;">${s.yetkinlik_listesi ? escapeHtml(s.yetkinlik_listesi) : '<span class="text-muted">Henüz tanımlanmadı</span>'}</td>
              <td style="text-align:right;"><a href="/stajlar/${escapeHtml(s.staj_id)}">Yetkinlikler</a></td>
            </tr>
          `
            )
            .join('');

    primaryBlock = `
      <section>
        <div class="section-title">
          <span>İlanlarınızın Yetkinlik Şartları</span>
          <a href="/stajlar/yeni" style="font-size:12.5px;font-weight:500;">+ Yeni ilan</a>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>İlan</th>
                <th>Durum</th>
                <th>İstenen Yetkinlikler</th>
                <th></th>
              </tr>
            </thead>
            <tbody>${reqRows}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  const demandChartBlock = `
    <section>
      <div class="section-title">
        <span>Yetkinlik Talep Grafiği</span>
        ${user.rol === 'danisman' ? '<a href="/raporlar" style="font-size:12.5px;font-weight:500;">Detaylı rapor</a>' : '<a href="/yetkinlikler" style="font-size:12.5px;font-weight:500;">Sözlük</a>'}
      </div>
      ${renderColumnChart(topYetkinlikler.slice(0, 6))}
    </section>
  `;

  const bannerCta =
    user.rol === 'ogrenci'
      ? `<a href="/karsilastirma" class="btn btn-secondary btn-sm">Yetkinlik Karşılaştır →</a>`
      : user.rol === 'firma'
        ? `<a href="/stajlar/yeni" class="btn btn-secondary btn-sm">+ Yeni Staj İlanı</a>`
        : `<a href="/raporlar" class="btn btn-secondary btn-sm">Raporları Aç →</a>`;

  const content = `
    <section class="home-banner">
      <div class="home-banner-content">
        <div class="home-banner-role">${escapeHtml(roleLabel(user.rol))} Paneli</div>
        <h1 class="home-banner-title">Hoş geldiniz, ${escapeHtml(user.displayName)}</h1>
        <p class="home-banner-sub">Rolünüze özel eşleştirme özeti, yetkinlik dağılımları ve talep grafikleri aşağıda yer alır.</p>
      </div>
      <div class="home-banner-action">${bannerCta}</div>
    </section>

    <div class="metric-strip">${metricHtml}</div>

    <div class="home-columns">
      ${primaryBlock}

      <aside>
        <div class="section-title"><span>Yetkinlik Dağılımı</span></div>
        <div class="chart-box" style="margin-bottom:16px;">
          ${renderDonutChart(
            Object.entries(
              yetkinlikler.reduce((acc, y) => {
                acc[y.kategori] = (acc[y.kategori] || 0) + 1;
                return acc;
              }, {})
            ).map(([label, value]) => ({ label, value })),
            'yetkinlik'
          )}
        </div>

        <div class="section-title"><span>Hızlı İşlemler</span></div>
        <ul class="quick-links">
          ${quickItems.map((q) => `<li><a href="${q.href}"><span>${escapeHtml(q.text)}</span><span class="text-muted">→</span></a></li>`).join('')}
        </ul>
      </aside>
    </div>

    <div class="home-lower">
      <section>
        <div class="section-title">
          <span>En Çok Aranan Yetkinlikler</span>
          ${user.rol === 'danisman' ? '<a href="/raporlar" style="font-size:12.5px;font-weight:500;">Raporu aç</a>' : ''}
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Yetkinlik</th>
                <th>İlan Sayısı</th>
                <th>Ort. Min.</th>
              </tr>
            </thead>
            <tbody>${demandRows}</tbody>
          </table>
        </div>
      </section>

      ${demandChartBlock}
    </div>
  `;

  return renderLayout({
    title: 'Ana Sayfa',
    activeNav: 'home',
    content,
    user,
  });
}

export function renderYetkinlikList({
  items,
  kategoriler = [],
  filters = {},
  user,
  successMessage,
  errorMessage,
}) {
  const canManage = user?.rol === 'danisman';
  const hasFilter = Boolean(filters.q || filters.kategori);

  const kategoriOpts = kategoriler
    .map(
      (k) =>
        `<option value="${escapeHtml(k)}" ${filters.kategori === k ? 'selected' : ''}>${escapeHtml(k)}</option>`
    )
    .join('');

  const rowsHtml =
    items.length === 0
      ? `<tr><td colspan="${canManage ? 6 : 5}" class="empty-state">${
          hasFilter ? 'Arama kriterine uyan yetkinlik bulunamadı.' : 'Kayıtlı yetkinlik yok.'
        }</td></tr>`
      : items
          .map(
            (item) => `
          <tr>
            <td class="col-id">#${escapeHtml(item.yetkinlik_id)}</td>
            <td><strong>${escapeHtml(item.ad)}</strong></td>
            <td><span class="tag">${escapeHtml(item.kategori)}</span></td>
            <td>${item.aciklama ? escapeHtml(item.aciklama) : '<span class="text-muted">—</span>'}</td>
            <td class="text-muted" style="white-space:nowrap;">${escapeHtml(item.ogrenci_sayisi ?? 0)} öğrenci · ${escapeHtml(item.staj_sayisi ?? 0)} ilan</td>
            ${
              canManage
                ? `<td>
                    <div class="row-actions">
                      <a href="/yetkinlikler/${escapeHtml(item.yetkinlik_id)}/duzenle">Düzenle</a>
                      <form method="POST" action="/yetkinlikler/${escapeHtml(item.yetkinlik_id)}/sil" class="inline-form">
                        <button type="submit" class="link-btn">Sil</button>
                      </form>
                    </div>
                  </td>`
                : ''
            }
          </tr>
        `
          )
          .join('');

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Yetkinlik Sözlüğü</h1>
        <p class="page-sub">${escapeHtml(items.length)} kayıt${canManage ? '' : ' · salt okunur'}</p>
      </div>
    </div>

    <form method="GET" action="/yetkinlikler" class="filter-bar">
      <div class="filter-field" style="flex:1 1 220px;">
        <label for="y_q">Yetkinlik Ara</label>
        <input type="text" id="y_q" name="q" value="${escapeHtml(filters.q || '')}" placeholder="Ad veya açıklama..." class="form-control" />
      </div>
      <div class="filter-field" style="flex:0 1 200px;">
        <label for="y_kat">Kategori</label>
        <select id="y_kat" name="kategori" class="form-control">
          <option value="">Tümü</option>
          ${kategoriOpts}
        </select>
      </div>
      <div style="display:flex;gap:6px;">
        <button type="submit" class="btn btn-primary">Ara</button>
        ${hasFilter ? '<a href="/yetkinlikler" class="btn btn-secondary">Temizle</a>' : ''}
      </div>
    </form>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Yetkinlik</th>
            <th>Kategori</th>
            <th>Açıklama</th>
            <th>Kullanım</th>
            ${canManage ? '<th>İşlemler</th>' : ''}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;

  return renderLayout({
    title: 'Yetkinlikler',
    activeNav: 'yetkinlikler',
    topAction: canManage ? '<a href="/yetkinlikler/yeni" class="btn btn-primary btn-sm">+ Yeni Yetkinlik</a>' : '',
    content,
    user,
    successMessage,
    errorMessage,
  });
}

export function renderYetkinlikForm({ mode = 'create', id = null, values = {}, fieldErrors = {}, errorMessage = '', user }) {
  const isEdit = mode === 'edit';
  const title = isEdit ? 'Yetkinlik Düzenle' : 'Yeni Yetkinlik';
  const action = isEdit ? `/yetkinlikler/${escapeHtml(id)}/duzenle` : '/yetkinlikler';

  const content = `
    <div class="page-head">
      <h1 class="page-title">${title}</h1>
      <a href="/yetkinlikler" class="btn btn-secondary btn-sm">Listeye dön</a>
    </div>

    <form method="POST" action="${action}" class="form-box" novalidate>
      <div class="form-group">
        <label for="ad" class="form-label">Yetkinlik Adı <span class="req">*</span></label>
        <input type="text" id="ad" name="ad" maxlength="100" value="${escapeHtml(values.ad)}" placeholder="TypeScript, PostgreSQL, Docker" class="form-control ${fieldErrors.ad ? 'input-error' : ''}" />
        ${fieldErrors.ad ? `<div class="field-error">${escapeHtml(fieldErrors.ad)}</div>` : ''}
      </div>

      <div class="form-group">
        <label for="kategori" class="form-label">Kategori <span class="req">*</span></label>
        <input type="text" id="kategori" name="kategori" list="kategori-onerileri" maxlength="100" value="${escapeHtml(values.kategori)}" placeholder="Programlama dili, Veri tabanı, Araç" class="form-control ${fieldErrors.kategori ? 'input-error' : ''}" />
        <datalist id="kategori-onerileri">
          <option value="Programlama dili"></option>
          <option value="Veri tabanı"></option>
          <option value="Araç"></option>
          <option value="Genel beceri"></option>
        </datalist>
        ${fieldErrors.kategori ? `<div class="field-error">${escapeHtml(fieldErrors.kategori)}</div>` : ''}
      </div>

      <div class="form-group">
        <label for="aciklama" class="form-label">Açıklama</label>
        <textarea id="aciklama" name="aciklama" maxlength="500" class="form-control ${fieldErrors.aciklama ? 'input-error' : ''}">${escapeHtml(values.aciklama)}</textarea>
        ${fieldErrors.aciklama ? `<div class="field-error">${escapeHtml(fieldErrors.aciklama)}</div>` : ''}
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary">${isEdit ? 'Güncelle' : 'Kaydet'}</button>
        <a href="/yetkinlikler" class="btn btn-secondary">İptal</a>
      </div>
    </form>
  `;

  return renderLayout({ title, activeNav: 'yetkinlikler', content, user, errorMessage, errorList: Object.values(fieldErrors) });
}

export function renderSektorList({ items, user, successMessage, errorMessage }) {
  const rowsHtml =
    items.length === 0
      ? `<tr><td colspan="5" class="empty-state">Kayıtlı sektör yok.</td></tr>`
      : items
          .map(
            (item) => `
          <tr>
            <td class="col-id">#${escapeHtml(item.sektor_id)}</td>
            <td><strong>${escapeHtml(item.ad)}</strong></td>
            <td>${item.aciklama ? escapeHtml(item.aciklama) : '<span class="text-muted">—</span>'}</td>
            <td>${escapeHtml(item.firma_sayisi)}</td>
            <td>
              <div class="row-actions">
                <a href="/sektorler/${escapeHtml(item.sektor_id)}/duzenle">Düzenle</a>
                <form method="POST" action="/sektorler/${escapeHtml(item.sektor_id)}/sil" class="inline-form">
                  <button type="submit" class="link-btn">Sil</button>
                </form>
              </div>
            </td>
          </tr>
        `
          )
          .join('');

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Sektörler</h1>
        <p class="page-sub">${escapeHtml(items.length)} kayıt</p>
      </div>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Sektör</th>
            <th>Açıklama</th>
            <th>Firma Sayısı</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;

  return renderLayout({
    title: 'Sektörler',
    activeNav: 'sektorler',
    topAction: '<a href="/sektorler/yeni" class="btn btn-primary btn-sm">+ Yeni Sektör</a>',
    content,
    user,
    successMessage,
    errorMessage,
  });
}

export function renderSektorForm({ mode = 'create', id = null, values = {}, fieldErrors = {}, errorMessage = '', user }) {
  const isEdit = mode === 'edit';
  const title = isEdit ? 'Sektör Düzenle' : 'Yeni Sektör';
  const action = isEdit ? `/sektorler/${escapeHtml(id)}/duzenle` : '/sektorler';

  const content = `
    <div class="page-head">
      <h1 class="page-title">${title}</h1>
      <a href="/sektorler" class="btn btn-secondary btn-sm">Listeye dön</a>
    </div>

    <form method="POST" action="${action}" class="form-box" novalidate>
      <div class="form-group">
        <label for="ad" class="form-label">Sektör Adı <span class="req">*</span></label>
        <input type="text" id="ad" name="ad" maxlength="100" value="${escapeHtml(values.ad)}" class="form-control ${fieldErrors.ad ? 'input-error' : ''}" />
        ${fieldErrors.ad ? `<div class="field-error">${escapeHtml(fieldErrors.ad)}</div>` : ''}
      </div>

      <div class="form-group">
        <label for="aciklama" class="form-label">Açıklama</label>
        <textarea id="aciklama" name="aciklama" maxlength="500" class="form-control ${fieldErrors.aciklama ? 'input-error' : ''}">${escapeHtml(values.aciklama)}</textarea>
        ${fieldErrors.aciklama ? `<div class="field-error">${escapeHtml(fieldErrors.aciklama)}</div>` : ''}
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary">${isEdit ? 'Güncelle' : 'Kaydet'}</button>
        <a href="/sektorler" class="btn btn-secondary">İptal</a>
      </div>
    </form>
  `;

  return renderLayout({ title, activeNav: 'sektorler', content, user, errorMessage, errorList: Object.values(fieldErrors) });
}

export function renderFirmaList({ items, user, successMessage, errorMessage }) {
  const isFirma = user?.rol === 'firma';
  const rowsHtml =
    items.length === 0
      ? `<tr><td colspan="6" class="empty-state">Kayıtlı firma yok.</td></tr>`
      : items
          .map((item) => {
            const canEditOwn = isFirma && Number(user.firma_id) === Number(item.firma_id);
            return `
          <tr>
            <td class="col-id">#${escapeHtml(item.firma_id)}</td>
            <td><a href="/firmalar/${escapeHtml(item.firma_id)}"><strong>${escapeHtml(item.ad)}</strong></a></td>
            <td>${renderSektorTags(item.sektor_adlari ?? item.sektor_ad)}</td>
            <td>${item.sehir ? escapeHtml(item.sehir) : '<span class="text-muted">—</span>'}</td>
            <td>${item.web_sitesi ? `<code>${escapeHtml(item.web_sitesi)}</code>` : '<span class="text-muted">—</span>'}</td>
            <td>
              ${
                canEditOwn
                  ? `<div class="row-actions">
                      <a href="/firmalar/${escapeHtml(item.firma_id)}">Detay</a>
                      <a href="/firmalar/${escapeHtml(item.firma_id)}/duzenle">Düzenle</a>
                      <form method="POST" action="/firmalar/${escapeHtml(item.firma_id)}/sil" class="inline-form">
                        <button type="submit" class="link-btn">Sil</button>
                      </form>
                    </div>`
                  : `<div class="row-actions">
                      <a href="/firmalar/${escapeHtml(item.firma_id)}">Hakkında</a>
                      <a href="/stajlar?firma_id=${escapeHtml(item.firma_id)}">İlanları gör</a>
                    </div>`
              }
            </td>
          </tr>
        `;
          })
          .join('');

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">${isFirma ? 'Firma Profilim' : 'Firmalar'}</h1>
        <p class="page-sub">${escapeHtml(items.length)} kayıt</p>
      </div>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Firma</th>
            <th>Sektör</th>
            <th>Şehir</th>
            <th>Web Sitesi</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;

  return renderLayout({ title: isFirma ? 'Firma Profilim' : 'Firmalar', activeNav: 'firmalar', content, user, successMessage, errorMessage });
}

export function renderFirmaDetail({ detail, user }) {
  const { firma, stajlar, yetkinlikler, temsilciler = [] } = detail;
  const isOwnFirma = user?.rol === 'firma' && Number(user.firma_id) === Number(firma.firma_id);
  const openCount = stajlar.filter((s) => s.durum === 'Açık').length;

  const skillRows =
    yetkinlikler.length === 0
      ? `<p class="text-muted" style="font-size:13px;margin:0;">Bu firma için henüz pozisyon yetkinliği tanımlanmamış.</p>`
      : `<div class="skill-bar-list">
          ${yetkinlikler
            .map(
              (y) => `
            <div>
              <div class="skill-bar-head">
                <span class="skill-bar-name">${escapeHtml(y.yetkinlik_ad)} <span class="tag" style="margin-left:4px;">${escapeHtml(y.kategori)}</span></span>
                <span class="skill-bar-meta">${escapeHtml(y.ilan_sayisi)} ilan · min ${escapeHtml(y.max_min_seviye)}/5</span>
              </div>
              ${renderLevelMeter(y.max_min_seviye)}
            </div>
          `
            )
            .join('')}
        </div>`;

  const stajRows =
    stajlar.length === 0
      ? `<tr><td colspan="4" class="empty-state">Bu firmaya ait staj ilanı bulunmuyor.</td></tr>`
      : stajlar
          .map(
            (s) => `
          <tr>
            <td>
              <a href="/stajlar/${escapeHtml(s.staj_id)}"><strong>${escapeHtml(s.baslik)}</strong></a>
              ${s.aciklama ? `<div class="text-muted" style="font-size:12px;">${escapeHtml(s.aciklama)}</div>` : ''}
            </td>
            <td style="font-size:12.5px;">${s.yetkinlik_ozeti ? escapeHtml(s.yetkinlik_ozeti) : '<span class="text-muted">—</span>'}</td>
            <td><span class="status-dot ${s.durum === 'Açık' ? 'status-open' : 'status-closed'}">${escapeHtml(s.durum)}</span>
              ${s.son_basvuru_tarihi ? `<div class="text-muted" style="font-size:11.5px;">Son başvuru: ${formatTarih(s.son_basvuru_tarihi)}</div>` : ''}</td>
            <td style="text-align:right;">
              <div class="row-actions" style="justify-content:flex-end;">
                <a href="/stajlar/${escapeHtml(s.staj_id)}">Detay</a>
                ${user?.rol === 'ogrenci' ? `<a href="/karsilastirma?staj_id=${escapeHtml(s.staj_id)}">Karşılaştır</a>` : ''}
              </div>
            </td>
          </tr>
        `
          )
          .join('');

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">${escapeHtml(firma.ad)}</h1>
        <p class="page-sub">${escapeHtml(firma.sektor_ad)}${firma.sehir ? ` · ${escapeHtml(firma.sehir)}` : ''}</p>
      </div>
      <div style="display:flex;gap:8px;">
        ${isOwnFirma ? `<a href="/firmalar/${escapeHtml(firma.firma_id)}/duzenle" class="btn btn-primary btn-sm">Profili Düzenle</a>` : ''}
        <a href="/firmalar" class="btn btn-secondary btn-sm">Firmalara dön</a>
      </div>
    </div>

    <div class="detail-split">
      <section>
        <div class="section-title"><span>Firma Hakkında</span></div>
        <table class="meta-table">
          <tbody>
            <tr><th>Firma Adı</th><td><strong>${escapeHtml(firma.ad)}</strong></td></tr>
            <tr><th>Sektörler</th><td>${renderSektorTags((firma.sektorler || []).map((s) => s.ad))}</td></tr>
            <tr><th>Faaliyet Alanı</th><td>${
              (firma.sektorler || []).some((s) => s.aciklama)
                ? (firma.sektorler || [])
                    .filter((s) => s.aciklama)
                    .map((s) => `<div><strong>${escapeHtml(s.ad)}:</strong> ${escapeHtml(s.aciklama)}</div>`)
                    .join('')
                : '<span class="text-muted">—</span>'
            }</td></tr>
            <tr><th>Şehir</th><td>${firma.sehir ? escapeHtml(firma.sehir) : '<span class="text-muted">Belirtilmemiş</span>'}</td></tr>
            <tr><th>Web Sitesi</th><td>${firma.web_sitesi ? `<code>${escapeHtml(firma.web_sitesi)}</code>` : '<span class="text-muted">Belirtilmemiş</span>'}</td></tr>
            <tr><th>Temsilciler</th><td>${temsilciler.length ? temsilciler.map((t) => escapeHtml(t)).join(', ') : '<span class="text-muted">Kayıtlı temsilci yok</span>'}</td></tr>
            <tr><th>Staj İlanları</th><td>${escapeHtml(stajlar.length)} toplam · ${escapeHtml(openCount)} açık</td></tr>
          </tbody>
        </table>
      </section>

      <aside class="side-panel">
        <h2>Firmada Aranan Yetkinlikler</h2>
        ${skillRows}
      </aside>
    </div>

    <section>
      <div class="section-title">
        <span>Firmanın Staj Pozisyonları (${escapeHtml(stajlar.length)})</span>
        <a href="/stajlar?firma_id=${escapeHtml(firma.firma_id)}" style="font-size:12.5px;font-weight:500;">İlanlarda filtrele</a>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Pozisyon</th>
              <th>Gerekli Yetkinlikler</th>
              <th>Durum</th>
              <th></th>
            </tr>
          </thead>
          <tbody>${stajRows}</tbody>
        </table>
      </div>
    </section>
  `;

  return renderLayout({ title: firma.ad, activeNav: 'firmalar', content, user });
}

export function renderFirmaForm({ mode = 'create', id = null, values = {}, sektorler = [], fieldErrors = {}, errorMessage = '', user }) {
  const isEdit = mode === 'edit';
  const title = isEdit ? 'Firma Düzenle' : 'Yeni Firma';
  const action = isEdit ? `/firmalar/${escapeHtml(id)}/duzenle` : '/firmalar';
  const sektorSecimi = renderSektorCheckboxes(sektorler, values, Boolean(fieldErrors.sektor_id));

  const content = `
    <div class="page-head">
      <h1 class="page-title">${title}</h1>
      <a href="/firmalar" class="btn btn-secondary btn-sm">Listeye dön</a>
    </div>

    <form method="POST" action="${action}" class="form-box" novalidate>
      <div class="form-group">
        <label for="ad" class="form-label">Firma Adı <span class="req">*</span></label>
        <input type="text" id="ad" name="ad" maxlength="150" value="${escapeHtml(values.ad)}" class="form-control ${fieldErrors.ad ? 'input-error' : ''}" />
        ${fieldErrors.ad ? `<div class="field-error">${escapeHtml(fieldErrors.ad)}</div>` : ''}
      </div>

      <div class="form-group">
        <div class="form-label">Sektörler <span class="req">*</span></div>
        ${sektorSecimi}
        <div class="form-hint">Birden fazla sektör seçebilirsiniz.</div>
        ${fieldErrors.sektor_id ? `<div class="field-error">${escapeHtml(fieldErrors.sektor_id)}</div>` : ''}
      </div>

      <div class="form-group">
        <label for="sehir" class="form-label">Şehir</label>
        <input type="text" id="sehir" name="sehir" maxlength="100" value="${escapeHtml(values.sehir)}" class="form-control ${fieldErrors.sehir ? 'input-error' : ''}" />
        ${fieldErrors.sehir ? `<div class="field-error">${escapeHtml(fieldErrors.sehir)}</div>` : ''}
      </div>

      <div class="form-group">
        <label for="web_sitesi" class="form-label">Web Sitesi</label>
        <input type="text" id="web_sitesi" name="web_sitesi" maxlength="255" value="${escapeHtml(values.web_sitesi)}" class="form-control ${fieldErrors.web_sitesi ? 'input-error' : ''}" />
        ${fieldErrors.web_sitesi ? `<div class="field-error">${escapeHtml(fieldErrors.web_sitesi)}</div>` : ''}
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary">${isEdit ? 'Güncelle' : 'Kaydet'}</button>
        <a href="/firmalar" class="btn btn-secondary">İptal</a>
      </div>
    </form>
  `;

  return renderLayout({ title, activeNav: 'firmalar', content, user, errorMessage, errorList: Object.values(fieldErrors) });
}

export function renderStajList({
  items,
  yetkinlikler = [],
  sektorler = [],
  firmalar = [],
  filters = {},
  user,
  successMessage,
  errorMessage,
}) {
  const isFirma = user?.rol === 'firma';
  const isStudent = user?.rol === 'ogrenci';
  const hasFilter = Boolean(
    filters.yetkinlik_id || filters.sektor_id || filters.firma_id || filters.min_seviye || filters.durum
  );

  const yetkinlikOpts = yetkinlikler
    .map((y) => `<option value="${escapeHtml(y.yetkinlik_id)}" ${String(filters.yetkinlik_id) === String(y.yetkinlik_id) ? 'selected' : ''}>${escapeHtml(y.ad)}</option>`)
    .join('');

  const sektorOpts = sektorler
    .map((s) => `<option value="${escapeHtml(s.sektor_id)}" ${String(filters.sektor_id) === String(s.sektor_id) ? 'selected' : ''}>${escapeHtml(s.ad)}</option>`)
    .join('');

  const firmaOpts = firmalar
    .map((f) => `<option value="${escapeHtml(f.firma_id)}" ${String(filters.firma_id) === String(f.firma_id) ? 'selected' : ''}>${escapeHtml(f.ad)}</option>`)
    .join('');

  const rowsHtml =
    items.length === 0
      ? `<tr><td colspan="6" class="empty-state">${
          hasFilter ? 'Seçili filtrelere uyan sonuç bulunamadı.' : 'Kayıtlı staj ilanı yok.'
        }</td></tr>`
      : items
          .map((item) => {
            const canEditOwn = isFirma && Number(user.firma_id) === Number(item.firma_id);
            return `
          <tr data-staj-row="${escapeHtml(item.staj_id)}">
            <td class="col-id">#${escapeHtml(item.staj_id)}</td>
            <td>
              <div style="display:flex;align-items:center;gap:6px;">
                ${
                  isStudent
                    ? `<button type="button" class="fav-btn" data-fav-staj="${escapeHtml(item.staj_id)}" title="İlanı kaydet" aria-label="İlanı kaydet">☆</button>`
                    : ''
                }
                <a href="/stajlar/${escapeHtml(item.staj_id)}"><strong>${escapeHtml(item.baslik)}</strong></a>
              </div>
            </td>
            <td>${escapeHtml(item.firma_ad)} <span class="text-muted">· ${escapeHtml(item.sektor_ad)}</span></td>
            <td>${item.yetkinlik_ozeti ? escapeHtml(item.yetkinlik_ozeti) : '<span class="text-muted">—</span>'}</td>
            <td><span class="status-dot ${item.durum === 'Açık' ? 'status-open' : 'status-closed'}">${escapeHtml(item.durum)}</span>
              ${item.son_basvuru_tarihi ? `<div class="text-muted" style="font-size:11.5px;${item.suresi_doldu ? 'color:var(--err);' : ''}">Son başvuru: ${formatTarih(item.son_basvuru_tarihi)}</div>` : ''}
              ${item.kontenjan ? `<div class="text-muted" style="font-size:11.5px;">Kontenjan: ${escapeHtml(item.kontenjan)}</div>` : ''}</td>
            <td>
              <div class="row-actions">
                <a href="/stajlar/${escapeHtml(item.staj_id)}">${canEditOwn ? 'Yetkinlikler' : 'Detay'}</a>
                ${
                  canEditOwn
                    ? `<a href="/stajlar/${escapeHtml(item.staj_id)}/duzenle">Düzenle</a>
                       <form method="POST" action="/stajlar/${escapeHtml(item.staj_id)}/sil" class="inline-form">
                         <button type="submit" class="link-btn">Sil</button>
                       </form>`
                    : ''
                }
              </div>
            </td>
          </tr>
        `;
          })
          .join('');

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Staj Pozisyonları</h1>
        <p class="page-sub">${escapeHtml(items.length)} ilan listeleniyor</p>
      </div>
      ${
        isStudent
          ? '<button type="button" id="yh-fav-filter" class="btn btn-secondary btn-sm">★ Kaydettiklerim (<span id="yh-fav-count">0</span>)</button>'
          : ''
      }
    </div>

    <form method="GET" action="/stajlar" class="filter-bar">
      <div class="filter-field">
        <label for="f_yetkinlik">Yetkinlik</label>
        <select id="f_yetkinlik" name="yetkinlik_id" class="form-control">
          <option value="">Tümü</option>
          ${yetkinlikOpts}
        </select>
      </div>
      <div class="filter-field">
        <label for="f_sektor">Sektör</label>
        <select id="f_sektor" name="sektor_id" class="form-control">
          <option value="">Tümü</option>
          ${sektorOpts}
        </select>
      </div>
      <div class="filter-field">
        <label for="f_firma">Firma</label>
        <select id="f_firma" name="firma_id" class="form-control">
          <option value="">Tümü</option>
          ${firmaOpts}
        </select>
      </div>
      <div class="filter-field">
        <label for="f_seviye">Min. Düzey</label>
        <select id="f_seviye" name="min_seviye" class="form-control">
          <option value="">Tümü</option>
          ${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${String(filters.min_seviye) === String(n) ? 'selected' : ''}>${n}+</option>`).join('')}
        </select>
      </div>
      <div class="filter-field">
        <label for="f_durum">Durum</label>
        <select id="f_durum" name="durum" class="form-control">
          <option value="">Tümü</option>
          <option value="Açık" ${filters.durum === 'Açık' ? 'selected' : ''}>Açık</option>
          <option value="Kapalı" ${filters.durum === 'Kapalı' ? 'selected' : ''}>Kapalı</option>
        </select>
      </div>
      <div style="display:flex;gap:6px;">
        <button type="submit" class="btn btn-primary">Filtrele</button>
        ${hasFilter ? '<a href="/stajlar" class="btn btn-secondary">Temizle</a>' : ''}
      </div>
    </form>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Başlık</th>
            <th>Firma / Sektör</th>
            <th>Gerekli Yetkinlikler</th>
            <th>Durum / Tarih</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    ${
      isStudent
        ? `<script>
            (function () {
              var KEY = 'yh_fav_staj_' + ${JSON.stringify(user.ogrenci_id)};
              var filterBtn = document.getElementById('yh-fav-filter');
              var countEl = document.getElementById('yh-fav-count');
              var onlySaved = false;

              function getFavs() {
                try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]').map(String)); }
                catch (e) { return new Set(); }
              }
              function saveFavs(set) {
                try { localStorage.setItem(KEY, JSON.stringify(Array.from(set))); } catch (e) {}
              }
              function sync() {
                var favs = getFavs();
                if (countEl) countEl.textContent = favs.size;
                document.querySelectorAll('[data-fav-staj]').forEach(function (btn) {
                  var id = btn.getAttribute('data-fav-staj');
                  var on = favs.has(id);
                  btn.classList.toggle('saved', on);
                  btn.textContent = on ? '★' : '☆';
                  btn.title = on ? 'Kayıtlılardan çıkar' : 'İlanı kaydet';
                });
                document.querySelectorAll('[data-staj-row]').forEach(function (tr) {
                  var id = tr.getAttribute('data-staj-row');
                  tr.style.display = onlySaved && !favs.has(id) ? 'none' : '';
                });
                if (filterBtn) {
                  filterBtn.classList.toggle('btn-primary', onlySaved);
                  filterBtn.classList.toggle('btn-secondary', !onlySaved);
                }
              }

              document.querySelectorAll('[data-fav-staj]').forEach(function (btn) {
                btn.addEventListener('click', function () {
                  var id = btn.getAttribute('data-fav-staj');
                  var favs = getFavs();
                  if (favs.has(id)) favs.delete(id);
                  else favs.add(id);
                  saveFavs(favs);
                  sync();
                });
              });

              if (filterBtn) {
                filterBtn.addEventListener('click', function () {
                  onlySaved = !onlySaved;
                  sync();
                });
              }

              sync();
            })();
          </script>`
        : ''
    }
  `;

  return renderLayout({
    title: 'Stajlar',
    activeNav: 'stajlar',
    topAction: isFirma ? '<a href="/stajlar/yeni" class="btn btn-primary btn-sm">+ Yeni Staj</a>' : '',
    content,
    user,
    successMessage,
    errorMessage,
  });
}

export function renderStajForm({ mode = 'create', id = null, values = {}, firmalar = [], fieldErrors = {}, errorMessage = '', user }) {
  const isEdit = mode === 'edit';
  const title = isEdit ? 'Staj Düzenle' : 'Yeni Staj İlanı';
  const action = isEdit ? `/stajlar/${escapeHtml(id)}/duzenle` : '/stajlar';
  const selectedFirma = values.firma_id ? String(values.firma_id) : user?.firma_id ? String(user.firma_id) : '';
  const firmaOptions = firmalar
    .map((f) => `<option value="${escapeHtml(f.firma_id)}" ${selectedFirma === String(f.firma_id) ? 'selected' : ''}>${escapeHtml(f.ad)}</option>`)
    .join('');
  const currentDurum = values.durum !== undefined ? String(values.durum) : 'Açık';

  const content = `
    <div class="page-head">
      <h1 class="page-title">${title}</h1>
      <a href="/stajlar" class="btn btn-secondary btn-sm">Listeye dön</a>
    </div>

    <form method="POST" action="${action}" class="form-box" novalidate>
      <div class="form-group">
        <label for="firma_id" class="form-label">Firma <span class="req">*</span></label>
        <select id="firma_id" name="firma_id" class="form-control ${fieldErrors.firma_id ? 'input-error' : ''}">
          ${firmaOptions}
        </select>
        ${fieldErrors.firma_id ? `<div class="field-error">${escapeHtml(fieldErrors.firma_id)}</div>` : ''}
      </div>

      <div class="form-group">
        <label for="baslik" class="form-label">Staj Başlığı <span class="req">*</span></label>
        <input type="text" id="baslik" name="baslik" maxlength="150" value="${escapeHtml(values.baslik)}" class="form-control ${fieldErrors.baslik ? 'input-error' : ''}" />
        ${fieldErrors.baslik ? `<div class="field-error">${escapeHtml(fieldErrors.baslik)}</div>` : ''}
      </div>

      <div class="form-group">
        <label for="durum" class="form-label">Durum <span class="req">*</span></label>
        <select id="durum" name="durum" class="form-control ${fieldErrors.durum ? 'input-error' : ''}">
          <option value="">Seçin</option>
          <option value="Açık" ${currentDurum === 'Açık' ? 'selected' : ''}>Açık</option>
          <option value="Kapalı" ${currentDurum === 'Kapalı' ? 'selected' : ''}>Kapalı</option>
        </select>
        ${fieldErrors.durum ? `<div class="field-error">${escapeHtml(fieldErrors.durum)}</div>` : ''}
      </div>

      <div class="form-group">
        <label for="aciklama" class="form-label">Açıklama</label>
        <textarea id="aciklama" name="aciklama" maxlength="1000" class="form-control ${fieldErrors.aciklama ? 'input-error' : ''}">${escapeHtml(values.aciklama)}</textarea>
        ${fieldErrors.aciklama ? `<div class="field-error">${escapeHtml(fieldErrors.aciklama)}</div>` : ''}
      </div>

      <div class="form-row-2">
        <div class="form-group">
          <label for="son_basvuru_tarihi" class="form-label">Son Başvuru Tarihi</label>
          <input type="date" id="son_basvuru_tarihi" name="son_basvuru_tarihi" value="${escapeHtml(values.son_basvuru_tarihi)}" class="form-control ${fieldErrors.son_basvuru_tarihi ? 'input-error' : ''}" />
          ${fieldErrors.son_basvuru_tarihi ? `<div class="field-error">${escapeHtml(fieldErrors.son_basvuru_tarihi)}</div>` : ''}
        </div>
        <div class="form-group">
          <label for="kontenjan" class="form-label">Kontenjan</label>
          <input type="number" id="kontenjan" name="kontenjan" min="1" max="1000" value="${escapeHtml(values.kontenjan)}" placeholder="Sınırsız" class="form-control ${fieldErrors.kontenjan ? 'input-error' : ''}" />
          ${fieldErrors.kontenjan ? `<div class="field-error">${escapeHtml(fieldErrors.kontenjan)}</div>` : ''}
        </div>
      </div>
      <div class="form-row-2">
        <div class="form-group">
          <label for="baslangic_tarihi" class="form-label">Staj Başlangıcı</label>
          <input type="date" id="baslangic_tarihi" name="baslangic_tarihi" value="${escapeHtml(values.baslangic_tarihi)}" class="form-control ${fieldErrors.baslangic_tarihi ? 'input-error' : ''}" />
          ${fieldErrors.baslangic_tarihi ? `<div class="field-error">${escapeHtml(fieldErrors.baslangic_tarihi)}</div>` : ''}
        </div>
        <div class="form-group">
          <label for="bitis_tarihi" class="form-label">Staj Bitişi</label>
          <input type="date" id="bitis_tarihi" name="bitis_tarihi" value="${escapeHtml(values.bitis_tarihi)}" class="form-control ${fieldErrors.bitis_tarihi ? 'input-error' : ''}" />
          ${fieldErrors.bitis_tarihi ? `<div class="field-error">${escapeHtml(fieldErrors.bitis_tarihi)}</div>` : ''}
        </div>
      </div>
      <div class="form-hint" style="margin-top:-6px;margin-bottom:14px;">Tarihler ve kontenjan isteğe bağlıdır. Son başvuru tarihi geçen ilana yeni başvuru alınmaz.</div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary">${isEdit ? 'Güncelle' : 'Kaydet'}</button>
        <a href="/stajlar" class="btn btn-secondary">İptal</a>
      </div>
    </form>
  `;

  return renderLayout({ title, activeNav: 'stajlar', content, user, errorMessage, errorList: Object.values(fieldErrors) });
}

export function renderStajDetail({
  staj,
  yetkinlikler,
  tumYetkinlikler,
  matchingStudents = [],
  basvurular = [],
  benimBasvurum = null,
  user,
  successMessage = '',
  errorMessage = '',
}) {
  const canEdit = user?.rol === 'firma' && Number(user.firma_id) === Number(staj.firma_id);
  const basvuruAcik = staj.durum === 'Açık' && !staj.suresi_doldu;
  const kontenjanDolu = staj.kontenjan !== null && staj.kontenjan !== undefined && Number(staj.kabul_sayisi) >= Number(staj.kontenjan);
  const canCompare = user?.rol === 'ogrenci' || user?.rol === 'danisman';
  const assignedIds = new Set(yetkinlikler.map((y) => y.yetkinlik_id));
  const availableOptions = tumYetkinlikler
    .filter((y) => !assignedIds.has(y.yetkinlik_id))
    .map((y) => `<option value="${escapeHtml(y.yetkinlik_id)}">${escapeHtml(y.ad)} (${escapeHtml(y.kategori)})</option>`)
    .join('');

  const rowsHtml =
    yetkinlikler.length === 0
      ? `<tr><td colspan="${canEdit ? 5 : 4}" class="empty-state">Bu pozisyon için henüz yetkinlik şartı tanımlanmamış.</td></tr>`
      : yetkinlikler
          .map(
            (item) => `
          <tr>
            <td><strong>${escapeHtml(item.yetkinlik_ad)}</strong></td>
            <td><span class="tag">${escapeHtml(item.kategori)}</span></td>
            <td>
              ${
                canEdit
                  ? `<form method="POST" action="/stajlar/${escapeHtml(staj.staj_id)}/yetkinlikler/${escapeHtml(item.yetkinlik_id)}/guncelle" class="level-form">
                      <select name="min_seviye" class="level-select">${renderLevelOptions(item.min_seviye)}</select>
                      <select name="zorunlu" class="level-select" aria-label="Şart türü">
                        <option value="evet" ${item.zorunlu ? 'selected' : ''}>Zorunlu</option>
                        <option value="hayir" ${item.zorunlu ? '' : 'selected'}>Tercih</option>
                      </select>
                      <button type="submit" class="btn btn-secondary btn-sm">Kaydet</button>
                    </form>`
                  : renderLevelMeter(item.min_seviye, 'neutral')
              }
            </td>
            <td>${renderZorunluTag(item.zorunlu)}</td>
            ${
              canEdit
                ? `<td>
                    <form method="POST" action="/stajlar/${escapeHtml(staj.staj_id)}/yetkinlikler/${escapeHtml(item.yetkinlik_id)}/sil" class="inline-form">
                      <button type="submit" class="link-btn">Kaldır</button>
                    </form>
                  </td>`
                : ''
            }
          </tr>
        `
          )
          .join('');

  const topAction = [
    canCompare ? `<a href="/karsilastirma?staj_id=${escapeHtml(staj.staj_id)}" class="btn btn-primary btn-sm">Yetkinlik Karşılaştır</a>` : '',
    canEdit ? `<a href="/stajlar/${escapeHtml(staj.staj_id)}/duzenle" class="btn btn-secondary btn-sm">İlanı Düzenle</a>` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">${escapeHtml(staj.baslik)}</h1>
        <p class="page-sub">${escapeHtml(staj.firma_ad)} · ${escapeHtml(staj.sektor_ad)}</p>
      </div>
      <a href="/stajlar" class="btn btn-secondary btn-sm">Stajlara dön</a>
    </div>

    <div class="${canEdit ? 'detail-split' : ''}" style="${canEdit ? '' : 'margin-bottom:24px;'}">
      <table class="meta-table">
        <tr><th>Firma</th><td>${escapeHtml(staj.firma_ad)}</td></tr>
        <tr><th>Sektör</th><td>${escapeHtml(staj.sektor_ad)}</td></tr>
        <tr><th>Durum</th><td><span class="status-dot ${staj.durum === 'Açık' ? 'status-open' : 'status-closed'}">${escapeHtml(staj.durum)}</span></td></tr>
        <tr><th>Son Başvuru</th><td>${formatTarih(staj.son_basvuru_tarihi)}${staj.suresi_doldu ? ' <span class="text-muted">(süresi doldu)</span>' : ''}</td></tr>
        <tr><th>Staj Dönemi</th><td>${staj.baslangic_tarihi || staj.bitis_tarihi ? `${formatTarih(staj.baslangic_tarihi)} – ${formatTarih(staj.bitis_tarihi)}` : '—'}</td></tr>
        <tr><th>Kontenjan</th><td>${staj.kontenjan ? `${escapeHtml(staj.kontenjan)} kişi · ${escapeHtml(staj.kabul_sayisi)} kabul${kontenjanDolu ? ' <span class="text-muted">(dolu)</span>' : ''}` : 'Sınırsız'}</td></tr>
        <tr><th>Başvuru</th><td>${escapeHtml(staj.basvuru_sayisi)} başvuru</td></tr>
        <tr><th>Açıklama</th><td>${staj.aciklama ? escapeHtml(staj.aciklama) : '—'}</td></tr>
      </table>

      ${
        canEdit
          ? `<div class="side-panel">
              <h2>Gerekli Yetkinlik Ekle</h2>
              <form method="POST" action="/stajlar/${escapeHtml(staj.staj_id)}/yetkinlikler" novalidate>
                <div class="form-group">
                  <label for="yetkinlik_id" class="form-label">Yetkinlik <span class="req">*</span></label>
                  <select id="yetkinlik_id" name="yetkinlik_id" class="form-control">
                    <option value="">Seçin</option>
                    ${availableOptions}
                  </select>
                </div>
                <div class="form-group">
                  <label for="min_seviye" class="form-label">Minimum Seviye</label>
                  <select id="min_seviye" name="min_seviye" class="form-control">${renderLevelOptions(3)}</select>
                </div>
                <div class="form-group">
                  <label for="zorunlu" class="form-label">Şart Türü</label>
                  <select id="zorunlu" name="zorunlu" class="form-control">
                    <option value="evet">Zorunlu (olmazsa olmaz)</option>
                    <option value="hayir">Tercih sebebi (olsa iyi olur)</option>
                  </select>
                </div>
                <button type="submit" class="btn btn-primary btn-sm" style="width:100%;" ${availableOptions ? '' : 'disabled'}>Pozisyona Ekle</button>
              </form>
            </div>`
          : ''
      }
    </div>

    ${
      yetkinlikler.length > 0
        ? `<div style="margin-bottom:22px;">${renderSkillProfileChart(yetkinlikler, 'min_seviye', 'Pozisyon Minimum Seviye Profili')}</div>`
        : ''
    }

    <div class="section-title"><span>Gerekli Yetkinlikler (${escapeHtml(yetkinlikler.length)})</span></div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Yetkinlik</th>
            <th>Kategori</th>
            <th>Minimum Seviye</th>
            <th>Tür</th>
            ${canEdit ? '<th>İşlem</th>' : ''}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>

    ${renderStajBasvuruBolumu({ staj, user, basvurular, benimBasvurum, basvuruAcik, kontenjanDolu, canEdit })}

    ${
      matchingStudents.length > 0
        ? `
    <section style="margin-top:28px;">
      <div class="section-title"><span>İlana En Uygun Öğrenciler (${escapeHtml(matchingStudents.length)})</span></div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Öğrenci</th>
              <th>Bölüm / Sınıf</th>
              <th>Uyum Oranı</th>
              <th>Eksik Yetkinlikler</th>
              ${user?.rol === 'danisman' ? '<th></th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${matchingStudents
              .map((m) => {
                const pctClass = m.uyum_yuzdesi >= 75 ? 'pct-high' : m.uyum_yuzdesi >= 40 ? 'pct-mid' : 'pct-low';
                const barColor = m.uyum_yuzdesi >= 75 ? '#16a34a' : m.uyum_yuzdesi >= 40 ? '#d97706' : '#dc2626';
                return `
              <tr>
                <td><strong>${escapeHtml(m.ad)} ${escapeHtml(m.soyad)}</strong></td>
                <td class="text-muted" style="font-size:12.5px;">${escapeHtml(m.bolum)} · ${escapeHtml(m.sinif)}. sınıf</td>
                <td>
                  <div class="bar-cell">
                    <div class="bar-track"><div class="bar-fill" style="width:${m.uyum_yuzdesi}%;background:${barColor};"></div></div>
                    <span class="pct-badge ${pctClass}">%${escapeHtml(m.uyum_yuzdesi)}</span>
                    <span class="text-muted" style="font-size:12px;">(${escapeHtml(m.karsilanan_sart)}/${escapeHtml(m.toplam_sart)})</span>
                  </div>
                </td>
                <td style="font-size:12.5px;">${m.eksik_ozet ? escapeHtml(m.eksik_ozet) : '<span style="color:var(--ok);font-weight:500;">Tüm şartları karşılıyor</span>'}
                  ${m.eksik_ozet && m.zorunlu_eksik === 0 ? '<div style="color:var(--ok);font-size:12px;">Zorunlu şartların hepsi tamam</div>' : ''}</td>
                ${user?.rol === 'danisman' ? `<td style="text-align:right;"><a href="/karsilastirma?ogrenci_id=${escapeHtml(m.ogrenci_id)}&staj_id=${escapeHtml(staj.staj_id)}">Detay</a></td>` : ''}
              </tr>
            `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
    `
        : ''
    }
  `;

  return renderLayout({
    title: staj.baslik,
    activeNav: 'stajlar',
    topAction,
    content,
    user,
    successMessage,
    errorMessage,
  });
}

// Staj detayındaki başvuru bölümü: öğrenci için başvur/geri çek, firma ve danışman için liste.
function renderStajBasvuruBolumu({ staj, user, basvurular, benimBasvurum, basvuruAcik, kontenjanDolu, canEdit }) {
  if (user?.rol === 'ogrenci') {
    if (benimBasvurum) {
      return `<div class="notice notice-info" style="margin-top:20px;">
          Bu ilana ${formatTarih(benimBasvurum.basvuru_tarihi)} tarihinde başvurdunuz. Durum: ${renderBasvuruDurum(benimBasvurum.durum)}
          ${
            benimBasvurum.durum === 'Beklemede'
              ? `<form method="POST" action="/stajlar/${escapeHtml(staj.staj_id)}/basvuru/geri-cek" class="inline-form" style="margin-left:8px;">
                   <button type="submit" class="link-btn">Başvuruyu geri çek</button>
                 </form>`
              : ''
          }
        </div>`;
    }
    if (!basvuruAcik) {
      return `<div class="notice notice-info" style="margin-top:20px;">Bu ilan şu anda başvuruya kapalı.</div>`;
    }
    return `<form method="POST" action="/stajlar/${escapeHtml(staj.staj_id)}/basvur" style="margin-top:20px;">
        <button type="submit" class="btn btn-primary">Bu İlana Başvur</button>
        ${kontenjanDolu ? '<span class="text-muted" style="margin-left:8px;font-size:12.5px;">Kontenjan şu an dolu; başvurunuz beklemeye alınır.</span>' : ''}
      </form>`;
  }
  if (!canEdit && user?.rol !== 'danisman') return '';
  const baslik = canEdit ? 'Gelen Başvurular' : 'Öğrencilerimin Başvuruları';
  const rows =
    basvurular.length === 0
      ? `<tr><td colspan="${canEdit ? 4 : 3}" class="empty-state">Henüz başvuru yok.</td></tr>`
      : basvurular
          .map(
            (b) => `
          <tr>
            <td><strong>${escapeHtml(b.ogrenci_ad)} ${escapeHtml(b.ogrenci_soyad)}</strong>
              <div class="text-muted" style="font-size:12px;">${escapeHtml(b.bolum)} · ${escapeHtml(b.sinif)}. sınıf</div></td>
            <td>${formatTarih(b.basvuru_tarihi)}</td>
            <td>${renderBasvuruDurum(b.durum)}</td>
            ${canEdit ? `<td>${renderBasvuruDurumForm(b)}</td>` : ''}
          </tr>`
          )
          .join('');
  return `
    <section style="margin-top:28px;">
      <div class="section-title"><span>${baslik} (${escapeHtml(basvurular.length)})</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Öğrenci</th><th>Tarih</th><th>Durum</th>${canEdit ? '<th>Karar</th>' : ''}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>`;
}

function renderBasvuruDurumForm(b, donus = '') {
  return `<form method="POST" action="/stajlar/${escapeHtml(b.staj_id)}/basvurular/${escapeHtml(b.ogrenci_id)}/durum" class="level-form">
      ${donus ? `<input type="hidden" name="donus" value="${escapeHtml(donus)}" />` : ''}
      <select name="durum" class="level-select" aria-label="Başvuru durumu">
        ${['Beklemede', 'Kabul', 'Red'].map((d) => `<option value="${d}" ${b.durum === d ? 'selected' : ''}>${d}</option>`).join('')}
      </select>
      <button type="submit" class="btn btn-secondary btn-sm">Kaydet</button>
    </form>`;
}

export function renderBasvuruListPage({ items = [], user, successMessage = '', errorMessage = '' }) {
  const rol = user?.rol;
  const title = rol === 'ogrenci' ? 'Başvurularım' : rol === 'firma' ? 'Gelen Başvurular' : 'Öğrencilerimin Başvuruları';
  const sub =
    rol === 'ogrenci'
      ? 'Başvurduğunuz staj ilanları ve güncel durumları.'
      : rol === 'firma'
        ? 'Firmanızın ilanlarına gelen başvurular. Kabul sayısı ilanın kontenjanını aşamaz.'
        : 'Danışmanı olduğunuz öğrencilerin staj başvuruları.';
  const sayac = (d) => items.filter((b) => b.durum === d).length;
  const colCount = rol === 'ogrenci' ? 5 : 6;

  const rows =
    items.length === 0
      ? `<tr><td colspan="${colCount}" class="empty-state">${
          rol === 'ogrenci' ? 'Henüz bir ilana başvurmadınız. <a href="/stajlar">Staj ilanlarına göz atın.</a>' : 'Gösterilecek başvuru yok.'
        }</td></tr>`
      : items
          .map((b) => {
            const ogrenciHucre =
              rol === 'ogrenci'
                ? ''
                : `<td><strong>${rol === 'danisman' ? `<a href="/ogrenciler/${escapeHtml(b.ogrenci_id)}">${escapeHtml(b.ogrenci_ad)} ${escapeHtml(b.ogrenci_soyad)}</a>` : `${escapeHtml(b.ogrenci_ad)} ${escapeHtml(b.ogrenci_soyad)}`}</strong>
                    <div class="text-muted" style="font-size:12px;">${escapeHtml(b.bolum)} · ${escapeHtml(b.sinif)}. sınıf</div></td>`;
            let islem = '';
            if (rol === 'ogrenci' && b.durum === 'Beklemede') {
              islem = `<form method="POST" action="/stajlar/${escapeHtml(b.staj_id)}/basvuru/geri-cek" class="inline-form">
                  <input type="hidden" name="donus" value="liste" />
                  <button type="submit" class="link-btn">Geri çek</button>
                </form>`;
            } else if (rol === 'firma') {
              islem = renderBasvuruDurumForm(b, 'liste');
            } else if (rol === 'danisman') {
              islem = `<a href="/karsilastirma?ogrenci_id=${escapeHtml(b.ogrenci_id)}&staj_id=${escapeHtml(b.staj_id)}">Karşılaştır</a>`;
            }
            return `
          <tr>
            ${ogrenciHucre}
            <td><a href="/stajlar/${escapeHtml(b.staj_id)}"><strong>${escapeHtml(b.baslik)}</strong></a>
              <div class="text-muted" style="font-size:12px;">${escapeHtml(b.firma_ad)}${b.kontenjan ? ` · kontenjan ${escapeHtml(b.kontenjan)}` : ''}</div></td>
            <td>${formatTarih(b.basvuru_tarihi)}</td>
            <td>${renderBasvuruDurum(b.durum)}</td>
            <td>${islem}</td>
          </tr>`;
          })
          .join('');

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">${title}</h1>
        <p class="page-sub">${sub}</p>
      </div>
    </div>
    <div class="basvuru-ozet">
      <span>${renderBasvuruDurum('Beklemede')} ${sayac('Beklemede')}</span>
      <span>${renderBasvuruDurum('Kabul')} ${sayac('Kabul')}</span>
      <span>${renderBasvuruDurum('Red')} ${sayac('Red')}</span>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            ${rol === 'ogrenci' ? '' : '<th>Öğrenci</th>'}
            <th>İlan</th>
            <th>Başvuru Tarihi</th>
            <th>Durum</th>
            <th>${rol === 'firma' ? 'Karar' : 'İşlem'}</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;

  return renderLayout({ title, activeNav: 'basvurular', content, user, successMessage, errorMessage });
}

export function renderOgrenciList({ items, filters = {}, user, successMessage, errorMessage }) {
  const hasFilter = Boolean(filters.q || filters.sinif);
  const rowsHtml =
    items.length === 0
      ? `<tr><td colspan="6" class="empty-state">${
          hasFilter ? 'Arama kriterine uyan öğrenci bulunamadı.' : 'Kayıtlı öğrenci yok.'
        }</td></tr>`
      : items
          .map(
            (item) => `
          <tr>
            <td class="col-id">#${escapeHtml(item.ogrenci_id)}</td>
            <td>
              <a href="/ogrenciler/${escapeHtml(item.ogrenci_id)}"><strong>${escapeHtml(item.ad)} ${escapeHtml(item.soyad)}</strong></a>
              <div class="text-muted" style="font-size:12px;">${escapeHtml(item.eposta)}</div>
            </td>
            <td>${escapeHtml(item.bolum)}</td>
            <td>${escapeHtml(item.sinif)}. sınıf</td>
            <td style="font-size:12.5px;">${item.yetkinlik_ozeti ? escapeHtml(item.yetkinlik_ozeti) : '<span class="text-muted">Yetkinlik yok</span>'}</td>
            <td>
              <div class="row-actions">
                <a href="/ogrenciler/${escapeHtml(item.ogrenci_id)}">Profil</a>
                <a href="/karsilastirma?ogrenci_id=${escapeHtml(item.ogrenci_id)}">Karşılaştır</a>
              </div>
            </td>
          </tr>
        `
          )
          .join('');

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Öğrencilerim</h1>
        <p class="page-sub">Danışmanı olduğunuz ${escapeHtml(items.length)} öğrenci</p>
      </div>
    </div>

    <form method="GET" action="/ogrenciler" class="filter-bar">
      <div class="filter-field" style="flex:1 1 240px;">
        <label for="o_q">Öğrenci veya Bölüm Ara</label>
        <input type="text" id="o_q" name="q" value="${escapeHtml(filters.q || '')}" placeholder="Ad, soyad, bölüm veya e-posta..." class="form-control" />
      </div>
      <div class="filter-field" style="flex:0 1 150px;">
        <label for="o_sinif">Sınıf</label>
        <select id="o_sinif" name="sinif" class="form-control">
          <option value="">Tümü</option>
          ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${String(filters.sinif) === String(n) ? 'selected' : ''}>${n}. Sınıf</option>`).join('')}
        </select>
      </div>
      <div style="display:flex;gap:6px;">
        <button type="submit" class="btn btn-primary">Filtrele</button>
        ${hasFilter ? '<a href="/ogrenciler" class="btn btn-secondary">Temizle</a>' : ''}
      </div>
    </form>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Öğrenci</th>
            <th>Bölüm</th>
            <th>Sınıf</th>
            <th>Yetkinlik Özeti</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;

  return renderLayout({ title: 'Öğrenciler', activeNav: 'ogrenciler', content, user, successMessage, errorMessage });
}

export function renderOgrenciForm({ mode = 'create', id = null, values = {}, danismanlar = [], fieldErrors = {}, errorMessage = '', user }) {
  const isEdit = mode === 'edit';
  const title = isEdit ? 'Profili Düzenle' : 'Yeni Öğrenci';
  const action = isEdit ? `/ogrenciler/${escapeHtml(id)}/duzenle` : '/ogrenciler';
  const selectedSinif = values.sinif ? String(values.sinif) : '';

  const content = `
    <div class="page-head">
      <h1 class="page-title">${title}</h1>
      <a href="/ogrenciler/${escapeHtml(id || '')}" class="btn btn-secondary btn-sm">Geri dön</a>
    </div>

    <form method="POST" action="${action}" class="form-box" novalidate>
      <div class="form-group">
        <label for="ad" class="form-label">Ad <span class="req">*</span></label>
        <input type="text" id="ad" name="ad" maxlength="100" value="${escapeHtml(values.ad)}" class="form-control ${fieldErrors.ad ? 'input-error' : ''}" />
        ${fieldErrors.ad ? `<div class="field-error">${escapeHtml(fieldErrors.ad)}</div>` : ''}
      </div>
      <div class="form-group">
        <label for="soyad" class="form-label">Soyad <span class="req">*</span></label>
        <input type="text" id="soyad" name="soyad" maxlength="100" value="${escapeHtml(values.soyad)}" class="form-control ${fieldErrors.soyad ? 'input-error' : ''}" />
        ${fieldErrors.soyad ? `<div class="field-error">${escapeHtml(fieldErrors.soyad)}</div>` : ''}
      </div>
      <div class="form-group">
        <label for="eposta" class="form-label">E-posta <span class="req">*</span></label>
        <input type="email" id="eposta" name="eposta" maxlength="255" value="${escapeHtml(values.eposta)}" class="form-control ${fieldErrors.eposta ? 'input-error' : ''}" />
        ${fieldErrors.eposta ? `<div class="field-error">${escapeHtml(fieldErrors.eposta)}</div>` : ''}
      </div>
      <div class="form-group">
        <label for="bolum" class="form-label">Bölüm <span class="req">*</span></label>
        <input type="text" id="bolum" name="bolum" maxlength="150" value="${escapeHtml(values.bolum)}" class="form-control ${fieldErrors.bolum ? 'input-error' : ''}" />
        ${fieldErrors.bolum ? `<div class="field-error">${escapeHtml(fieldErrors.bolum)}</div>` : ''}
      </div>
      <div class="form-group">
        <label for="sinif" class="form-label">Sınıf <span class="req">*</span></label>
        <select id="sinif" name="sinif" class="form-control ${fieldErrors.sinif ? 'input-error' : ''}">
          <option value="">Seçin</option>
          <option value="1" ${selectedSinif === '1' ? 'selected' : ''}>1. Sınıf</option>
          <option value="2" ${selectedSinif === '2' ? 'selected' : ''}>2. Sınıf</option>
          <option value="3" ${selectedSinif === '3' ? 'selected' : ''}>3. Sınıf</option>
          <option value="4" ${selectedSinif === '4' ? 'selected' : ''}>4. Sınıf</option>
        </select>
        ${fieldErrors.sinif ? `<div class="field-error">${escapeHtml(fieldErrors.sinif)}</div>` : ''}
      </div>
      <div class="form-group">
        <label for="danisman_id" class="form-label">Danışman</label>
        <select id="danisman_id" name="danisman_id" class="form-control ${fieldErrors.danisman_id ? 'input-error' : ''}">
          <option value="">Henüz belli değil</option>
          ${renderDanismanOptions(danismanlar, values.danisman_id)}
        </select>
        ${fieldErrors.danisman_id ? `<div class="field-error">${escapeHtml(fieldErrors.danisman_id)}</div>` : ''}
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary">Kaydet</button>
        <a href="/ogrenciler/${escapeHtml(id || '')}" class="btn btn-secondary">İptal</a>
      </div>
    </form>
  `;

  return renderLayout({ title, activeNav: 'ogrenciler', content, user, errorMessage, errorList: Object.values(fieldErrors) });
}

export function renderOgrenciDetail({
  ogrenci,
  yetkinlikler,
  tumYetkinlikler,
  basvurular = [],
  user,
  successMessage = '',
  errorMessage = '',
}) {
  const canEdit = user?.rol === 'ogrenci' && Number(user.ogrenci_id) === Number(ogrenci.ogrenci_id);
  const assignedIds = new Set(yetkinlikler.map((y) => y.yetkinlik_id));
  const availableOptions = tumYetkinlikler
    .filter((y) => !assignedIds.has(y.yetkinlik_id))
    .map((y) => `<option value="${escapeHtml(y.yetkinlik_id)}">${escapeHtml(y.ad)} (${escapeHtml(y.kategori)})</option>`)
    .join('');

  const avgLevel =
    yetkinlikler.length > 0
      ? (yetkinlikler.reduce((sum, y) => sum + Number(y.seviye), 0) / yetkinlikler.length).toFixed(1)
      : '—';

  const rowsHtml =
    yetkinlikler.length === 0
      ? `<tr><td colspan="${canEdit ? 4 : 3}" class="empty-state">Henüz yetkinlik atanmamış.</td></tr>`
      : yetkinlikler
          .map(
            (item) => `
          <tr>
            <td><strong>${escapeHtml(item.yetkinlik_ad)}</strong></td>
            <td><span class="tag">${escapeHtml(item.kategori)}</span></td>
            <td>
              ${
                canEdit
                  ? `<form method="POST" action="/ogrenciler/${escapeHtml(ogrenci.ogrenci_id)}/yetkinlikler/${escapeHtml(item.yetkinlik_id)}/guncelle" class="level-form">
                      <select name="seviye" class="level-select">${renderLevelOptions(item.seviye)}</select>
                      <button type="submit" class="btn btn-secondary btn-sm">Kaydet</button>
                    </form>`
                  : renderLevelMeter(item.seviye, 'neutral')
              }
            </td>
            ${
              canEdit
                ? `<td>
                    <form method="POST" action="/ogrenciler/${escapeHtml(ogrenci.ogrenci_id)}/yetkinlikler/${escapeHtml(item.yetkinlik_id)}/sil" class="inline-form">
                      <button type="submit" class="link-btn">Kaldır</button>
                    </form>
                  </td>`
                : ''
            }
          </tr>
        `
          )
          .join('');

  const topAction = [
    `<a href="/karsilastirma?ogrenci_id=${escapeHtml(ogrenci.ogrenci_id)}" class="btn btn-primary btn-sm">Stajla Karşılaştır</a>`,
    canEdit ? `<a href="/ogrenciler/${escapeHtml(ogrenci.ogrenci_id)}/duzenle" class="btn btn-secondary btn-sm">Profili Düzenle</a>` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">${escapeHtml(ogrenci.ad)} ${escapeHtml(ogrenci.soyad)}</h1>
        <p class="page-sub">${escapeHtml(ogrenci.bolum)} · ${escapeHtml(ogrenci.sinif)}. sınıf</p>
      </div>
      ${user?.rol === 'danisman' ? '<a href="/ogrenciler" class="btn btn-secondary btn-sm">Öğrencilere dön</a>' : ''}
    </div>

    <div class="${canEdit ? 'detail-split' : ''}" style="${canEdit ? '' : 'margin-bottom:24px;'}">
      <table class="meta-table">
        <tr><th>E-posta</th><td><code>${escapeHtml(ogrenci.eposta)}</code></td></tr>
        <tr><th>Bölüm</th><td>${escapeHtml(ogrenci.bolum)}</td></tr>
        <tr><th>Sınıf</th><td>${escapeHtml(ogrenci.sinif)}. sınıf</td></tr>
        <tr><th>Danışman</th><td>${ogrenci.danisman_ad ? escapeHtml(ogrenci.danisman_ad) : '<span class="text-muted">Atanmamış</span>'}</td></tr>
        <tr><th>Başvurular</th><td>${
          basvurular.length === 0
            ? '<span class="text-muted">Başvuru yok</span>'
            : basvurular
                .map((b) => `<div><a href="/stajlar/${escapeHtml(b.staj_id)}">${escapeHtml(b.baslik)}</a> <span class="text-muted">(${escapeHtml(b.firma_ad)})</span> ${renderBasvuruDurum(b.durum)}</div>`)
                .join('')
        }</td></tr>
        <tr><th>Yetkinlik Özeti</th><td><strong>${escapeHtml(yetkinlikler.length)}</strong> kayıt (ort. ${escapeHtml(avgLevel)}/5)</td></tr>
      </table>

      ${
        canEdit
          ? `<div class="side-panel">
              <h2>Yetkinlik Ekle</h2>
              <form method="POST" action="/ogrenciler/${escapeHtml(ogrenci.ogrenci_id)}/yetkinlikler" novalidate>
                <div class="form-group">
                  <label for="yetkinlik_id" class="form-label">Yetkinlik <span class="req">*</span></label>
                  <select id="yetkinlik_id" name="yetkinlik_id" class="form-control">
                    <option value="">Seçin</option>
                    ${availableOptions}
                  </select>
                </div>
                <div class="form-group">
                  <label for="seviye" class="form-label">Seviye</label>
                  <select id="seviye" name="seviye" class="form-control">${renderLevelOptions(3)}</select>
                </div>
                <button type="submit" class="btn btn-primary btn-sm" style="width:100%;" ${availableOptions ? '' : 'disabled'}>Profile Ekle</button>
              </form>
            </div>`
          : ''
      }
    </div>

    ${
      yetkinlikler.length > 0
        ? `<div style="margin-bottom:22px;">${renderSkillProfileChart(yetkinlikler, 'seviye', 'Öğrenci Yetkinlik Profili Grafiği')}</div>`
        : ''
    }

    <div class="section-title"><span>Sahip Olunan Yetkinlikler (${escapeHtml(yetkinlikler.length)})</span></div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Yetkinlik</th>
            <th>Kategori</th>
            <th>Seviye</th>
            ${canEdit ? '<th>İşlem</th>' : ''}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;

  return renderLayout({
    title: `${ogrenci.ad} ${ogrenci.soyad}`,
    activeNav: 'ogrenciler',
    topAction,
    content,
    user,
    successMessage,
    errorMessage,
  });
}

export function renderKarsilastirmaPage({
  ogrenciler,
  stajlar,
  selectedOgrenciId = '',
  selectedStajId = '',
  result = null,
  errorMessage = '',
  user,
}) {
  const isStudent = user?.rol === 'ogrenci';
  const ogrenciOptions = ogrenciler
    .map(
      (o) =>
        `<option value="${escapeHtml(o.ogrenci_id)}" ${String(selectedOgrenciId) === String(o.ogrenci_id) ? 'selected' : ''}>${escapeHtml(o.ad)} ${escapeHtml(o.soyad)} (${escapeHtml(o.bolum)} · ${escapeHtml(o.sinif)}. sınıf)</option>`
    )
    .join('');

  const stajOptions = stajlar
    .map(
      (s) =>
        `<option value="${escapeHtml(s.staj_id)}" ${String(selectedStajId) === String(s.staj_id) ? 'selected' : ''}>${escapeHtml(s.baslik)} — ${escapeHtml(s.firma_ad)} [${escapeHtml(s.durum)}]</option>`
    )
    .join('');

  let resultHtml = '';
  if (result) {
    if (result.toplam === 0) {
      resultHtml = `
        <div class="notice notice-info" role="status">
          <strong>Gerekli Yetkinlik Tanımlı Değil:</strong> ${escapeHtml(result.staj.baslik)} (${escapeHtml(result.staj.firma_ad)}) pozisyonu için henüz yetkinlik şartı girilmemiş.
        </div>
      `;
    } else {
      const karsilananRows =
        result.karsilanan.length === 0
          ? `<tr><td colspan="3" class="empty-state">Karşılanan yetkinlik yok.</td></tr>`
          : result.karsilanan
              .map(
                (item) => `
              <tr>
                <td><strong>${escapeHtml(item.yetkinlik_ad)}</strong> ${renderZorunluTag(item.zorunlu)}<div class="text-muted" style="font-size:12px;">${escapeHtml(item.kategori)}</div></td>
                <td>${renderLevelMeter(item.ogrenci_seviye, 'ok')}</td>
                <td>${escapeHtml(item.min_seviye)}/5</td>
              </tr>
            `
              )
              .join('');

      const eksikRows =
        result.eksik.length === 0
          ? `<tr><td colspan="3" class="empty-state">Eksik yetkinlik yok.</td></tr>`
          : result.eksik
              .map(
                (item) => `
              <tr>
                <td><strong>${escapeHtml(item.yetkinlik_ad)}</strong> ${renderZorunluTag(item.zorunlu)}<div class="text-muted" style="font-size:12px;">${escapeHtml(item.kategori)}</div></td>
                <td>${renderLevelMeter(item.ogrenci_seviye ?? 0, 'miss')}</td>
                <td><strong>${escapeHtml(item.min_seviye)}/5</strong> <span class="text-muted">(+${escapeHtml(item.fark)})</span></td>
              </tr>
            `
              )
              .join('');

      const allCompared = [...result.karsilanan, ...result.eksik].sort((a, b) =>
        a.yetkinlik_ad.localeCompare(b.yetkinlik_ad, 'tr')
      );

      resultHtml = `
        <div class="compare-summary-bar">
          <div class="compare-pct">%${escapeHtml(result.uyumYuzdesi)}</div>
          <div class="compare-progress">
            <div style="font-size:13px;"><strong>${escapeHtml(result.ogrenci.ad)} ${escapeHtml(result.ogrenci.soyad)}</strong> → ${escapeHtml(result.staj.baslik)} <span class="text-muted">(${escapeHtml(result.staj.firma_ad)})</span></div>
            <div class="compare-progress-track">
              <div class="compare-progress-fill" style="width:${escapeHtml(result.uyumYuzdesi)}%;"></div>
            </div>
          </div>
          <div class="compare-counts">
            <span style="color:var(--ok);font-weight:600;">${escapeHtml(result.karsilanan.length)} karşılıyor</span>
            <span style="color:var(--err);font-weight:600;">${escapeHtml(result.eksik.length)} eksik</span>
          </div>
        </div>
        <div class="notice ${result.zorunlulariKarsiliyor ? 'notice-ok' : 'notice-err'}" role="status">
          ${
            result.zorunlulariKarsiliyor
              ? `Zorunlu şartların hepsi karşılanıyor.${result.tercihEksik > 0 ? ` ${escapeHtml(result.tercihEksik)} tercih sebebi yetkinlik eksik (başvuruya engel değil).` : ''}`
              : `${escapeHtml(result.zorunluEksik)} zorunlu şart eksik. Başvurmadan önce bunlara öncelik verin.`
          }
        </div>

        <div class="compare-visual-grid">
          <div>
            <div class="section-title"><span>Yetkinlik Haritası</span></div>
            ${renderRadarChart(allCompared)}
          </div>

          <div style="display:flex;flex-direction:column;gap:20px;">
            <section>
              <div class="section-title"><span style="color:var(--ok);">Karşılıyor (${escapeHtml(result.karsilanan.length)})</span></div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Yetkinlik</th>
                      <th>Öğrenci</th>
                      <th>Min.</th>
                    </tr>
                  </thead>
                  <tbody>${karsilananRows}</tbody>
                </table>
              </div>
            </section>

            <section>
              <div class="section-title"><span style="color:var(--err);">Eksik Yetkinlikler (${escapeHtml(result.eksik.length)})</span></div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Yetkinlik</th>
                      <th>Mevcut</th>
                      <th>Hedef</th>
                    </tr>
                  </thead>
                  <tbody>${eksikRows}</tbody>
                </table>
              </div>
            </section>
          </div>
        </div>

        ${
          result.eksik.length > 0
            ? `<div class="advice-box">
                <h3>Öncelikli Gelişim Sırası</h3>
                <ol>
                  ${[...result.eksik]
                    .sort((a, b) => Number(b.zorunlu) - Number(a.zorunlu) || a.fark - b.fark)
                    .map(
                      (item) =>
                        `<li><strong>${escapeHtml(item.yetkinlik_ad)}</strong>: ${
                          item.ogrenci_seviye === null
                            ? `Temel düzeyden başlayıp ${escapeHtml(item.min_seviye)}/5 seviyesine çıkarılmalı.`
                            : `Mevcut ${escapeHtml(item.ogrenci_seviye)}/5 seviyesinden ${escapeHtml(item.min_seviye)}/5 seviyesine (+${escapeHtml(item.fark)} seviye) yükseltilmeli.`
                        }</li>`
                    )
                    .join('')}
                </ol>
              </div>`
            : ''
        }
      `;
    }
  }

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Yetkinlik Karşılaştırması</h1>
        <p class="page-sub">${
          isStudent
            ? 'Kendi yetkinliklerinizi seçtiğiniz staj pozisyonuyla karşılaştırın.'
            : 'Öğrenci ve staj pozisyonu seçerek karşılanan ve eksik yetkinlikleri inceleyin.'
        }</p>
      </div>
    </div>

    <form method="GET" action="/karsilastirma" class="filter-bar">
      <div class="filter-field" style="flex:1 1 240px;">
        <label for="ogrenci_id">Öğrenci</label>
        ${
          isStudent
            ? `<input type="hidden" name="ogrenci_id" value="${escapeHtml(user.ogrenci_id)}" />
               <input type="text" class="form-control" value="${escapeHtml(user.displayName)}" disabled />`
            : `<select id="ogrenci_id" name="ogrenci_id" class="form-control">
                 <option value="">Seçin</option>
                 ${ogrenciOptions}
               </select>`
        }
      </div>
      <div class="filter-field" style="flex:1 1 260px;">
        <label for="staj_id">Staj Pozisyonu</label>
        <select id="staj_id" name="staj_id" class="form-control">
          <option value="">Seçin</option>
          ${stajOptions}
        </select>
      </div>
      <div>
        <button type="submit" class="btn btn-primary">Karşılaştır</button>
      </div>
    </form>

    ${resultHtml}
  `;

  return renderLayout({ title: 'Karşılaştırma', activeNav: 'karsilastirma', content, user, errorMessage });
}

export function renderRaporlarPage({
  sektorler = [],
  stajlar = [],
  filters = {},
  talepRaporu = [],
  boslukRaporu = { yetkinlikBosluklari: [], ikiVeyaFazlaEksikOgrenciler: [] },
  heatmap = { stajlar: [], matrix: [] },
  user,
  errorMessage = '',
}) {
  const sektorOpts = sektorler
    .map((s) => `<option value="${escapeHtml(s.sektor_id)}" ${String(filters.sektor_id) === String(s.sektor_id) ? 'selected' : ''}>${escapeHtml(s.ad)}</option>`)
    .join('');

  const stajOpts = stajlar
    .map((s) => `<option value="${escapeHtml(s.staj_id)}" ${String(filters.staj_id) === String(s.staj_id) ? 'selected' : ''}>${escapeHtml(s.baslik)} — ${escapeHtml(s.firma_ad)}</option>`)
    .join('');

  const maxPoz = Math.max(1, ...talepRaporu.map((r) => Number(r.pozisyon_sayisi) || 0));

  const talepRows =
    talepRaporu.length === 0
      ? `<tr><td colspan="4" class="empty-state">Seçili kapsamda talep edilen yetkinlik bulunamadı.</td></tr>`
      : talepRaporu
          .map((r) => {
            const pct = Math.round((Number(r.pozisyon_sayisi) / maxPoz) * 100);
            return `
          <tr>
            <td><strong>${escapeHtml(r.yetkinlik_ad)}</strong></td>
            <td><span class="tag">${escapeHtml(r.kategori)}</span></td>
            <td>
              <div class="bar-cell">
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
                <span><strong>${escapeHtml(r.pozisyon_sayisi)}</strong> pozisyon</span>
              </div>
            </td>
            <td>${escapeHtml(r.ortalama_min_seviye)} / 5</td>
          </tr>
        `;
          })
          .join('');

  const boslukRows =
    boslukRaporu.yetkinlikBosluklari.length === 0
      ? `<tr><td colspan="4" class="empty-state">Seçili kapsam için tanımlı gerekli yetkinlik yok.</td></tr>`
      : boslukRaporu.yetkinlikBosluklari
          .map((r) => {
            const pct = r.toplam_ogrenci > 0 ? Math.round((r.eksik_ogrenci_sayisi / r.toplam_ogrenci) * 100) : 0;
            return `
          <tr>
            <td><strong>${escapeHtml(r.yetkinlik_ad)}</strong></td>
            <td><span class="tag">${escapeHtml(r.kategori)}</span></td>
            <td>${renderLevelMeter(r.hedef_seviye, 'neutral')}</td>
            <td>
              <div class="bar-cell">
                <div class="bar-track"><div class="bar-fill bar-fill-err" style="width:${pct}%;"></div></div>
                <span>${escapeHtml(r.eksik_ogrenci_sayisi)} / ${escapeHtml(r.toplam_ogrenci)}</span>
              </div>
            </td>
          </tr>
        `;
          })
          .join('');

  const ogrenciEksikRows =
    boslukRaporu.ikiVeyaFazlaEksikOgrenciler.length === 0
      ? `<tr><td colspan="5" class="empty-state">En az iki eksik yetkinliği olan öğrenci yok.</td></tr>`
      : boslukRaporu.ikiVeyaFazlaEksikOgrenciler
          .map(
            (r) => `
          <tr>
            <td><a href="/ogrenciler/${escapeHtml(r.ogrenci_id)}"><strong>${escapeHtml(r.ad)} ${escapeHtml(r.soyad)}</strong></a></td>
            <td>${escapeHtml(r.bolum)}</td>
            <td>${escapeHtml(r.sinif)}. sınıf</td>
            <td style="color:var(--err);font-weight:600;">${escapeHtml(r.eksik_sayisi)}</td>
            <td>${escapeHtml(r.eksik_yetkinlikler)}</td>
          </tr>
        `
          )
          .join('');

  const hasFilter = Boolean(filters.sektor_id || filters.staj_id);
  const csvParams = new URLSearchParams();
  if (filters.sektor_id) csvParams.set('sektor_id', filters.sektor_id);
  if (filters.staj_id) csvParams.set('staj_id', filters.staj_id);
  const csvHref = `/raporlar/csv${csvParams.toString() ? `?${csvParams.toString()}` : ''}`;

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Raporlar</h1>
        <p class="page-sub">En çok talep edilen yetkinlikler ve öğrenci boşluk analizi</p>
      </div>
      <div style="display:flex;gap:8px;" class="no-print">
        <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">Yazdır / PDF</button>
        <a href="${csvHref}" class="btn btn-secondary btn-sm">CSV İndir</a>
      </div>
    </div>

    <form method="GET" action="/raporlar" class="filter-bar">
      <div class="filter-field" style="flex:1 1 200px;">
        <label for="r_sektor">Sektör</label>
        <select id="r_sektor" name="sektor_id" class="form-control">
          <option value="">Tüm Sektörler</option>
          ${sektorOpts}
        </select>
      </div>
      <div class="filter-field" style="flex:1 1 240px;">
        <label for="r_staj">Pozisyon</label>
        <select id="r_staj" name="staj_id" class="form-control">
          <option value="">Tüm Pozisyonlar</option>
          ${stajOpts}
        </select>
      </div>
      <div style="display:flex;gap:6px;">
        <button type="submit" class="btn btn-primary">Uygula</button>
        ${hasFilter ? '<a href="/raporlar" class="btn btn-secondary">Temizle</a>' : ''}
      </div>
    </form>

    <div class="charts-two-col">
      ${renderColumnChart(talepRaporu)}
      ${renderStackedGapChart(boslukRaporu.yetkinlikBosluklari)}
    </div>

    ${
      heatmap.matrix.length > 0 && heatmap.stajlar.length > 0
        ? `
    <section class="report-block">
      <div class="section-title">
        <span>Öğrenci × Açık Staj Uyum Isı Haritası</span>
        <span class="text-muted" style="font-size:12px;">Hücreye tıklayarak karşılaştırmaya gidin</span>
      </div>
      <div class="table-wrap">
        <table class="heatmap-table">
          <thead>
            <tr>
              <th>Öğrenci</th>
              ${heatmap.stajlar
                .map(
                  (st) =>
                    `<th title="${escapeHtml(st.baslik)} (${escapeHtml(st.firma_ad)})">${escapeHtml(
                      st.baslik.length > 16 ? `${st.baslik.slice(0, 15)}…` : st.baslik
                    )}</th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            ${heatmap.matrix
              .map(
                (row) => `
              <tr>
                <td><a href="/ogrenciler/${escapeHtml(row.ogrenci.ogrenci_id)}"><strong>${escapeHtml(row.ogrenci.ad)} ${escapeHtml(row.ogrenci.soyad)}</strong></a></td>
                ${row.cells
                  .map((c) => {
                    const cls =
                      c.pct === null ? 'hm-none' : c.pct >= 75 ? 'hm-high' : c.pct >= 40 ? 'hm-mid' : 'hm-low';
                    const text = c.pct === null ? '—' : `%${c.pct}`;
                    return `<td class="hm-cell-td"><a href="/karsilastirma?ogrenci_id=${escapeHtml(row.ogrenci.ogrenci_id)}&staj_id=${escapeHtml(c.staj_id)}" class="hm-cell ${cls}" title="${c.pct === null ? 'Şart tanımlı değil' : `${c.met}/${c.total} şart`}">${text}</a></td>`;
                  })
                  .join('')}
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
    `
        : ''
    }

    <section class="report-block">
      <div class="section-title"><span>En Çok Talep Edilen Yetkinlikler</span></div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Yetkinlik</th>
              <th>Kategori</th>
              <th>Pozisyon Sayısı</th>
              <th>Ort. Min. Seviye</th>
            </tr>
          </thead>
          <tbody>${talepRows}</tbody>
        </table>
      </div>
    </section>

    <section class="report-block">
      <div class="section-title"><span>Yetkinlik Bazlı Öğrenci Boşlukları</span></div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Yetkinlik</th>
              <th>Kategori</th>
              <th>Hedef Seviye</th>
              <th>Eksik Öğrenci</th>
            </tr>
          </thead>
          <tbody>${boslukRows}</tbody>
        </table>
      </div>
    </section>

    <section class="report-block">
      <div class="section-title"><span style="color:var(--err);">En Az İki Gerekli Yetkinliği Eksik Öğrenciler</span></div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Öğrenci</th>
              <th>Bölüm</th>
              <th>Sınıf</th>
              <th>Eksik</th>
              <th>Eksik Yetkinlikler</th>
            </tr>
          </thead>
          <tbody>${ogrenciEksikRows}</tbody>
        </table>
      </div>
    </section>
  `;

  return renderLayout({ title: 'Raporlar', activeNav: 'raporlar', content, user, errorMessage });
}

export function renderErrorPage({ status = 404, title = 'Sayfa Bulunamadı', message, user = null }) {
  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">${escapeHtml(status)} · ${escapeHtml(title)}</h1>
        <p class="page-sub">${escapeHtml(message)}</p>
      </div>
    </div>
    <a href="${user ? '/' : '/giris'}" class="btn btn-primary btn-sm">${user ? 'Ana sayfaya dön' : 'Giriş sayfasına git'}</a>
  `;

  return renderLayout({ title, activeNav: '', content, user });
}

export function renderCvRehberiPage({ ogrenci = null, yetkinlikler = [], topYetkinlikler = [], user }) {
  const byCategory = {};
  for (const y of yetkinlikler) {
    if (!byCategory[y.kategori]) byCategory[y.kategori] = [];
    byCategory[y.kategori].push(`${y.yetkinlik_ad} (${y.seviye}/5)`);
  }

  const topNames = new Set(topYetkinlikler.slice(0, 3).map((t) => t.yetkinlik_ad));
  const hasTopSkill = yetkinlikler.some((y) => topNames.has(y.yetkinlik_ad));
  const hasStrongSkill = yetkinlikler.some((y) => Number(y.seviye) >= 4);
  const categoryCount = Object.keys(byCategory).length;

  const checks = [
    { ok: Boolean(ogrenci && ogrenci.ad && ogrenci.eposta && ogrenci.bolum), text: 'Temel profil ve bölüm bilgileri eksiksiz' },
    { ok: yetkinlikler.length >= 3, text: `En az 3 teknik/genel yetkinlik tanımlı (mevcut: ${yetkinlikler.length})` },
    { ok: categoryCount >= 2, text: `Birden fazla kategoride yetkinlik var (mevcut: ${categoryCount} kategori)` },
    { ok: hasStrongSkill, text: 'En az bir yetkinlikte ileri düzey (4/5 veya 5/5) uzmanlık' },
    { ok: hasTopSkill, text: 'Sektörde en çok aranan ilk 3 yetkinlikten en az biri mevcut' },
  ];

  const score = ogrenci ? Math.round((checks.filter((c) => c.ok).length / checks.length) * 100) : 0;

  const skillGroupHtml =
    Object.keys(byCategory).length === 0
      ? '<p class="text-muted" style="font-size:13px;margin:0;">Henüz yetkinlik eklenmemiş. Profilinizden yetkinlik eklediğinizde burada kategorilere ayrılmış biçimde görünür.</p>'
      : Object.entries(byCategory)
          .map(
            ([kat, list]) =>
              `<div class="cv-skill-group"><strong>${escapeHtml(kat)}:</strong> ${escapeHtml(list.join(', '))}</div>`
          )
          .join('');

  const topDemandNames = topYetkinlikler
    .slice(0, 4)
    .map((t) => t.yetkinlik_ad)
    .join(', ');

  const previewHtml = ogrenci
    ? `
      <div class="cv-top-grid">
        <aside class="cv-readiness">
          <div class="cv-readiness-head">
            ${renderScoreRing(score, 'CV Skoru')}
            <div>
              <div style="font-weight:700;font-size:14px;">CV Hazırlık Durumu</div>
              <div class="text-muted" style="font-size:12px;">Profil verilerinizden hesaplanır.</div>
            </div>
          </div>
          <ul class="check-list">
            ${checks
              .map(
                (c) => `
              <li>
                <span class="check-mark ${c.ok ? 'check-ok' : 'check-miss'}">${c.ok ? '✓' : '!'}</span>
                <span>${escapeHtml(c.text)}</span>
              </li>
            `
              )
              .join('')}
          </ul>
          ${
            user?.rol === 'ogrenci'
              ? `<div style="margin-top:12px;"><a href="/ogrenciler/${escapeHtml(ogrenci.ogrenci_id)}" class="btn btn-secondary btn-sm" style="width:100%;">Yetkinliklerimi Düzenle</a></div>`
              : ''
          }
        </aside>

        <section>
          <div class="section-title no-print">
            <span>Profilinizden Otomatik CV Taslağı</span>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">Yazdır / PDF Kaydet</button>
          </div>

          <article class="cv-sheet">
            <div class="cv-sheet-header">
              <h2 class="cv-sheet-name">${escapeHtml(ogrenci.ad)} ${escapeHtml(ogrenci.soyad)}</h2>
              <div class="cv-sheet-contact">${escapeHtml(ogrenci.eposta)} · ${escapeHtml(ogrenci.bolum)}</div>
            </div>

            <div class="cv-sheet-section">
              <h3>Eğitim</h3>
              <div style="font-size:13px;"><strong>${escapeHtml(ogrenci.bolum)}</strong> — ${escapeHtml(ogrenci.sinif)}. Sınıf Lisans Öğrencisi</div>
            </div>

            <div class="cv-sheet-section">
              <h3>Teknik ve Genel Yetkinlikler</h3>
              ${skillGroupHtml}
            </div>

            <div class="cv-sheet-section">
              <h3>Proje Örneği (Şablon)</h3>
              <div style="font-size:13px;color:var(--ink-2);">
                <strong>Proje Adı (GitHub bağlantısı)</strong> — Kullanılan teknolojilerle çözülen problemi, kendi üstlendiğiniz rolü ve somut sonucu 2 maddede yazın.
              </div>
            </div>
          </article>
        </section>
      </div>
    `
    : '';

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Staj CV Hazırlama Rehberi</h1>
        <p class="page-sub">Teknik staj başvuruları için profilinizle eşleşen taslak ve uygulama notları</p>
      </div>
    </div>

    ${previewHtml}

    <section class="cv-guide-section">
      <div class="section-title"><span>Teknik Staj CV'si İçin Temel Kurallar</span></div>
      <div class="cv-guide-grid">
        <div class="guide-block">
          <h3>Tek Sayfa ve Sade Biçim</h3>
          <p>Staj başvurularında işe alım ekipleri bir özgeçmişe ilk bakışta 15–20 saniye ayırır. Karmaşık iki sütunlu grafik şablonlar yerine düz metin okunabilirliği yüksek tek sayfa düzeni tercih edin.</p>
          <ul>
            <li>PDF formatında ve ad-soyad-cv.pdf adıyla gönderin.</li>
            <li>Fotoğraf, TC kimlik numarası veya tam ev adresi eklemeyin.</li>
            <li>GitHub, LinkedIn ve varsa canlı proje bağlantısını üst kısma koyun.</li>
          </ul>
        </div>

        <div class="guide-block">
          <h3>Yetkinlikleri İlanla Hizalayın</h3>
          <p>Sistemdeki mevcut ilanlarda en sık istenen yetkinlikler: <strong>${escapeHtml(topDemandNames || 'Python, SQL, Git')}</strong>.</p>
          <ul>
            <li>Yetkinlikleri düz liste yerine kategoriye göre gruplayın (Diller, Veri Tabanı, Araçlar).</li>
            <li>Hiç proje geliştirmediğiniz teknolojileri sadece adını duydunuz diye eklemeyin.</li>
            <li>Başvurmadan önce Karşılaştırma ekranından eksik seviyenizi kontrol edin.</li>
          </ul>
        </div>

        <div class="guide-block">
          <h3>Projeleri Somut Maddelerle Anlatın</h3>
          <p>Stajyer adaylarında iş deneyimi yerine okul ve kişisel projeler belirleyicidir. Ne yaptığınızı genel ifadelerle değil, teknoloji ve sonuçla yazın.</p>
          <ul>
            <li>Zayıf: "Web sitesi yaptım ve veritabanı kullandım."</li>
            <li>Güçlü: "Node.js ve PostgreSQL ile 8 tablolu yetkinlik haritası geliştirdim; parametreli sorgular ve rol bazlı yetkilendirme ekledim."</li>
          </ul>
        </div>
      </div>
    </section>
  `;

  return renderLayout({
    title: 'CV Rehberi',
    activeNav: 'cv',
    content,
    user,
  });
}

export function renderPasswordPage({ user, successMessage = '', errorMessage = '', errorList = [] }) {
  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Parola Değiştir</h1>
        <p class="page-sub">${escapeHtml(user.eposta)} hesabının parolasını güncelleyin.</p>
      </div>
      <a href="/" class="btn btn-secondary btn-sm">Ana sayfaya dön</a>
    </div>

    <form method="POST" action="/hesap/parola" class="form-box" novalidate>
      <div class="form-group">
        <label for="mevcut_parola" class="form-label">Mevcut Parola <span class="req">*</span></label>
        <input type="password" id="mevcut_parola" name="mevcut_parola" class="form-control" autocomplete="current-password" />
      </div>
      <div class="form-group">
        <label for="yeni_parola" class="form-label">Yeni Parola <span class="req">*</span></label>
        <input type="password" id="yeni_parola" name="yeni_parola" placeholder="En az 6 karakter" class="form-control" autocomplete="new-password" />
      </div>
      <div class="form-group">
        <label for="yeni_parola_tekrar" class="form-label">Yeni Parola Tekrar <span class="req">*</span></label>
        <input type="password" id="yeni_parola_tekrar" name="yeni_parola_tekrar" class="form-control" autocomplete="new-password" />
      </div>
      <div class="form-actions">
        <button type="submit" class="btn btn-primary">Parolayı Güncelle</button>
        <a href="/" class="btn btn-secondary">İptal</a>
      </div>
    </form>
  `;

  return renderLayout({
    title: 'Parola Değiştir',
    content,
    user,
    successMessage,
    errorMessage,
    errorList,
  });
}

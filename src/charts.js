import { escapeHtml } from './views.js';

const PALETTE = ['#18181b', '#0f766e', '#2563eb', '#d97706', '#7c3aed', '#0891b2'];

export function renderDonutChart(segments, centerLabel = '') {
  const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
  if (total <= 0) return '';

  const size = 148;
  const cx = size / 2;
  const cy = size / 2;
  const r = 52;
  const stroke = 18;
  const circumference = 2 * Math.PI * r;

  let offset = 0;
  const circles = segments
    .map((seg, i) => {
      const val = Number(seg.value) || 0;
      const len = (val / total) * circumference;
      const color = seg.color || PALETTE[i % PALETTE.length];
      const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-dasharray="${len.toFixed(2)} ${(circumference - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
      offset += len;
      return el;
    })
    .join('');

  const legend = segments
    .map((seg, i) => {
      const color = seg.color || PALETTE[i % PALETTE.length];
      const pct = Math.round(((Number(seg.value) || 0) / total) * 100);
      return `
        <li class="chart-legend-item">
          <span class="chart-swatch" style="background:${color};"></span>
          <span class="chart-legend-label">${escapeHtml(seg.label)}</span>
          <span class="chart-legend-val">${escapeHtml(seg.value)} <span class="text-muted">(%${pct})</span></span>
        </li>
      `;
    })
    .join('');

  return `
    <div class="donut-wrap">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Dağılım grafiği">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e4e4e7" stroke-width="${stroke}" />
        ${circles}
        <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="20" font-weight="700" fill="#18181b">${escapeHtml(total)}</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="11" fill="#71717a">${escapeHtml(centerLabel)}</text>
      </svg>
      <ul class="chart-legend">${legend}</ul>
    </div>
  `;
}

export function renderRadarChart(items) {
  if (!items || items.length === 0) return '';

  if (items.length < 3) {
    return renderCompareBarChart(items);
  }

  const w = 380;
  const h = 290;
  const cx = w / 2;
  const cy = h / 2 + 4;
  const maxR = 96;
  const count = items.length;

  function pointAt(index, level) {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const ratio = Math.max(0, Math.min(5, Number(level) || 0)) / 5;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  }

  const rings = [1, 2, 3, 4, 5]
    .map((lvl) => {
      const pts = items.map((_, i) => pointAt(i, lvl).map((v) => v.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="#e4e4e7" stroke-width="1" />`;
    })
    .join('');

  const axes = items
    .map((item, i) => {
      const [x, y] = pointAt(i, 5);
      const [lx, ly] = pointAt(i, 5.85);
      const anchor = lx < cx - 10 ? 'end' : lx > cx + 10 ? 'start' : 'middle';
      return `
        <line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#e4e4e7" stroke-width="1" />
        <text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anchor}" font-size="11.5" font-weight="600" fill="#27272a">${escapeHtml(item.yetkinlik_ad)}</text>
      `;
    })
    .join('');

  const targetPts = items.map((item, i) => pointAt(i, item.min_seviye).map((v) => v.toFixed(1)).join(',')).join(' ');
  const studentPts = items.map((item, i) => pointAt(i, item.ogrenci_seviye ?? 0).map((v) => v.toFixed(1)).join(',')).join(' ');

  const studentDots = items
    .map((item, i) => {
      const [x, y] = pointAt(i, item.ogrenci_seviye ?? 0);
      const ok = item.ogrenci_seviye !== null && item.ogrenci_seviye >= item.min_seviye;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="${ok ? '#16a34a' : '#dc2626'}" stroke="#ffffff" stroke-width="1.2" />`;
    })
    .join('');

  return `
    <div class="chart-box">
      <svg viewBox="0 0 ${w} ${h}" class="svg-chart" role="img" aria-label="Yetkinlik radar grafiği">
        ${rings}
        ${axes}
        <polygon points="${targetPts}" fill="rgba(24,24,27,0.06)" stroke="#52525b" stroke-width="1.6" stroke-dasharray="4 3" />
        <polygon points="${studentPts}" fill="rgba(22,163,74,0.2)" stroke="#15803d" stroke-width="2" />
        ${studentDots}
      </svg>
      <div class="chart-inline-legend">
        <span><i class="swatch-line" style="background:#15803d;"></i>Öğrenci seviyesi</span>
        <span><i class="swatch-dash"></i>Pozisyon minimumu</span>
      </div>
    </div>
  `;
}

function renderCompareBarChart(items) {
  const rows = items
    .map((item) => {
      const sLvl = item.ogrenci_seviye ?? 0;
      const mLvl = item.min_seviye;
      const ok = sLvl >= mLvl;
      return `
        <div class="cmp-bar-row">
          <div class="cmp-bar-name">${escapeHtml(item.yetkinlik_ad)}</div>
          <div class="cmp-bar-tracks">
            <div class="cmp-bar-line">
              <div class="cmp-bar-fill ${ok ? 'ok' : 'miss'}" style="width:${(sLvl / 5) * 100}%;"></div>
              <span>Öğrenci: ${sLvl}/5</span>
            </div>
            <div class="cmp-bar-line">
              <div class="cmp-bar-fill target" style="width:${(mLvl / 5) * 100}%;"></div>
              <span>Hedef: ${mLvl}/5</span>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
  return `<div class="chart-box">${rows}</div>`;
}

export function renderColumnChart(items) {
  if (!items || items.length === 0) return '';
  const data = items.slice(0, 7);
  const maxVal = Math.max(1, ...data.map((d) => Number(d.pozisyon_sayisi) || 0));

  const w = 480;
  const h = 210;
  const padLeft = 28;
  const padBottom = 42;
  const padTop = 20;
  const chartW = w - padLeft - 16;
  const chartH = h - padTop - padBottom;
  const slotW = chartW / data.length;
  const barW = Math.min(38, slotW * 0.56);

  const gridLines = [0, 0.5, 1]
    .map((ratio) => {
      const y = padTop + chartH * (1 - ratio);
      const val = Math.round(maxVal * ratio);
      return `
        <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${w - 10}" y2="${y.toFixed(1)}" stroke="#e4e4e7" stroke-width="1" />
        <text x="${padLeft - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="#71717a">${val}</text>
      `;
    })
    .join('');

  const bars = data
    .map((d, i) => {
      const val = Number(d.pozisyon_sayisi) || 0;
      const barH = (val / maxVal) * chartH;
      const x = padLeft + i * slotW + (slotW - barW) / 2;
      const y = padTop + chartH - barH;
      const shortName = d.yetkinlik_ad.length > 10 ? `${d.yetkinlik_ad.slice(0, 9)}…` : d.yetkinlik_ad;
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="2" fill="#18181b" />
        <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="#18181b">${val}</text>
        <text x="${(x + barW / 2).toFixed(1)}" y="${h - 18}" text-anchor="middle" font-size="10.5" fill="#52525b">${escapeHtml(shortName)}</text>
      `;
    })
    .join('');

  return `
    <div class="chart-box">
      <div class="chart-caption">Pozisyon başına yetkinlik talebi</div>
      <svg viewBox="0 0 ${w} ${h}" class="svg-chart" role="img" aria-label="Talep edilen yetkinlikler sütun grafiği">
        ${gridLines}
        ${bars}
      </svg>
    </div>
  `;
}

export function renderStackedGapChart(items) {
  if (!items || items.length === 0) return '';
  const data = items.slice(0, 7);

  const rows = data
    .map((d) => {
      const total = Number(d.toplam_ogrenci) || 1;
      const miss = Number(d.eksik_ogrenci_sayisi) || 0;
      const ok = Math.max(0, total - miss);
      const okPct = Math.round((ok / total) * 100);
      const missPct = 100 - okPct;
      return `
        <div class="stack-row">
          <div class="stack-label">
            <span>${escapeHtml(d.yetkinlik_ad)}</span>
            <span class="text-muted">${ok} hazır · ${miss} eksik</span>
          </div>
          <div class="stack-track">
            ${okPct > 0 ? `<div class="stack-ok" style="width:${okPct}%;"></div>` : ''}
            ${missPct > 0 ? `<div class="stack-miss" style="width:${missPct}%;"></div>` : ''}
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="chart-box">
      <div class="chart-caption">Öğrenci yeterlilik oranı</div>
      <div class="stack-list">${rows}</div>
      <div class="chart-inline-legend">
        <span><i class="swatch-line" style="background:#16a34a;"></i>Karşılayan</span>
        <span><i class="swatch-line" style="background:#dc2626;"></i>Eksik</span>
      </div>
    </div>
  `;
}

export function renderSkillProfileChart(items, levelKey = 'seviye', caption = 'Yetkinlik Seviye Grafiği') {
  if (!items || items.length === 0) return '';

  const rows = items
    .map((item) => {
      const val = Math.max(0, Math.min(5, Number(item[levelKey]) || 0));
      const pct = (val / 5) * 100;
      const color = val >= 4 ? '#15803d' : val === 3 ? '#1d4ed8' : '#71717a';
      return `
        <div class="skill-bar-row">
          <div class="skill-bar-head">
            <span class="skill-bar-name">${escapeHtml(item.yetkinlik_ad)}</span>
            <span class="skill-bar-meta">${escapeHtml(item.kategori)} · <strong>${val}/5</strong></span>
          </div>
          <div class="skill-bar-track">
            <div class="skill-bar-fill" style="width:${pct}%;background:${color};"></div>
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="chart-box">
      <div class="chart-caption">${escapeHtml(caption)}</div>
      <div class="skill-bar-list">${rows}</div>
    </div>
  `;
}

export function renderScoreRing(score, label = 'Hazırlık') {
  const pct = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const size = 112;
  const cx = size / 2;
  const cy = size / 2;
  const r = 42;
  const stroke = 10;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  const color = pct >= 75 ? '#15803d' : pct >= 45 ? '#d97706' : '#dc2626';

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Hazırlık puanı %${pct}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e4e4e7" stroke-width="${stroke}" />
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${(c - dash).toFixed(1)}" transform="rotate(-90 ${cx} ${cy})" />
      <text x="${cx}" y="${cy + 2}" text-anchor="middle" font-size="20" font-weight="700" fill="#18181b">%${pct}</text>
      <text x="${cx}" y="${cy + 17}" text-anchor="middle" font-size="10.5" fill="#71717a">${escapeHtml(label)}</text>
    </svg>
  `;
}

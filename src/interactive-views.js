import { escapeHtml, renderLayout } from './views.js';

function safeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function renderSkillMapPage({ data, user }) {
  const isStudent = user?.rol === 'ogrenci';
  const payload = safeJsonForScript({
    ...data,
    userRole: user?.rol || '',
  });

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">İnteraktif Yetkinlik Haritası</h1>
        <p class="page-sub">Sektör, firma, staj pozisyonu ve yetkinlik ilişkilerini canlı ağ üzerinde inceleyin; bir düğüme tıklayarak tüm bağlantılı zinciri vurgulayın.</p>
      </div>
      ${isStudent ? '<a href="/simulator" class="btn btn-primary btn-sm">Yetkinlik Simülatörü →</a>' : ''}
    </div>

    <div class="map-toolbar">
      <input type="text" id="map-search" class="form-control" placeholder="Düğüm ara (ör. Python, Kurgu Yazılım, Backend...)" style="max-width:300px;" />
      <label class="map-check"><input type="checkbox" id="map-only-open" checked /><span>Yalnızca açık ilanlar</span></label>
      <label class="map-check"><input type="checkbox" id="map-only-req" /><span>Yalnızca zorunlu şartlar</span></label>
      <button type="button" id="map-reset" class="btn btn-secondary btn-sm">Seçimi Temizle</button>
    </div>

    <div class="map-legend">
      <span><i class="map-dot" style="background:#18181b;"></i> Sektör / Firma</span>
      <span><i class="map-dot" style="background:#1d4ed8;"></i> Açık Staj</span>
      <span><i class="map-dot" style="background:#a1a1aa;"></i> Kapalı Staj</span>
      ${
        isStudent
          ? '<span><i class="map-dot" style="background:#16a34a;"></i> Sahip olduğun yetkinlik</span><span><i class="map-dot" style="background:#dc2626;"></i> Eksik yetkinlik</span>'
          : '<span><i class="map-dot" style="background:#16a34a;"></i> Yetkinlik</span>'
      }
      <span class="text-muted" style="margin-left:auto;">Kesikli çizgi: tercih sebebi şart</span>
    </div>

    <div class="map-grid">
      <div class="map-canvas-wrap">
        <svg id="yh-network-svg" class="map-svg" role="img" aria-label="İnteraktif yetkinlik haritası"></svg>
      </div>

      <aside class="side-panel map-inspector" id="map-inspector">
        <h2>Düğüm Detayı</h2>
        <p class="text-muted" style="font-size:13px;margin:0;">Harita üzerindeki herhangi bir sektöre, firmaya, staj pozisyonuna veya yetkinliğe tıklayarak bağlı olduğu tüm kayıtları görün.</p>
      </aside>
    </div>

    <script>
      (function () {
        var DATA = ${payload};
        var svg = document.getElementById('yh-network-svg');
        var inspector = document.getElementById('map-inspector');
        var searchEl = document.getElementById('map-search');
        var onlyOpenEl = document.getElementById('map-only-open');
        var onlyReqEl = document.getElementById('map-only-req');
        var resetBtn = document.getElementById('map-reset');

        var studentSkills = {};
        (DATA.ogrenciYetkinlikler || []).forEach(function (r) {
          studentSkills[r.yetkinlik_id] = Number(r.seviye);
        });

        var selectedKey = null;

        function esc(str) {
          return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        }

        function buildGraph() {
          var onlyOpen = onlyOpenEl.checked;
          var onlyReq = onlyReqEl.checked;
          var q = (searchEl.value || '').trim().toLowerCase();

          var stajlar = DATA.stajlar.filter(function (s) {
            return !onlyOpen || s.durum === 'Açık';
          });
          var stajIdSet = new Set(stajlar.map(function (s) { return s.staj_id; }));

          var syEdges = DATA.stajYetkinlikler.filter(function (e) {
            if (!stajIdSet.has(e.staj_id)) return false;
            if (onlyReq && !e.zorunlu) return false;
            return true;
          });

          var cols = [
            { title: 'SEKTÖRLER', x: 18, w: 155, items: DATA.sektorler.map(function (s) {
              return { key: 'sektor:' + s.sektor_id, id: s.sektor_id, type: 'sektor', label: s.ad, sub: s.aciklama || '' };
            })},
            { title: 'FİRMALAR', x: 220, w: 175, items: DATA.firmalar.map(function (f) {
              return { key: 'firma:' + f.firma_id, id: f.firma_id, type: 'firma', label: f.ad, sub: f.sehir || '' };
            })},
            { title: 'STAJ POZİSYONLARI', x: 445, w: 195, items: stajlar.map(function (st) {
              return { key: 'staj:' + st.staj_id, id: st.staj_id, type: 'staj', label: st.baslik, durum: st.durum, firma_id: st.firma_id, kontenjan: st.kontenjan };
            })},
            { title: 'YETKİNLİKLER', x: 690, w: 175, items: DATA.yetkinlikler.map(function (y) {
              return { key: 'yetkinlik:' + y.yetkinlik_id, id: y.yetkinlik_id, type: 'yetkinlik', label: y.ad, kategori: y.kategori, seviye: studentSkills[y.yetkinlik_id] || 0 };
            })}
          ];

          var maxCount = Math.max.apply(null, cols.map(function (c) { return c.items.length; }).concat([4]));
          var rowH = 44;
          var topPad = 46;
          var totalH = topPad + maxCount * rowH + 20;
          var totalW = 885;

          var nodeMap = {};
          cols.forEach(function (col) {
            var colH = col.items.length * rowH;
            var startY = topPad + (maxCount * rowH - colH) / 2;
            col.items.forEach(function (item, idx) {
              item.x = col.x;
              item.y = startY + idx * rowH;
              item.w = col.w;
              item.h = 32;
              item.cxLeft = item.x;
              item.cxRight = item.x + item.w;
              item.cy = item.y + item.h / 2;
              item.matchesSearch = !q || item.label.toLowerCase().indexOf(q) !== -1;
              nodeMap[item.key] = item;
            });
          });

          var edges = [];
          DATA.firmaSektorler.forEach(function (fs) {
            var a = nodeMap['sektor:' + fs.sektor_id];
            var b = nodeMap['firma:' + fs.firma_id];
            if (a && b) edges.push({ from: a.key, to: b.key, kind: 'sf', zorunlu: true });
          });
          stajlar.forEach(function (st) {
            var a = nodeMap['firma:' + st.firma_id];
            var b = nodeMap['staj:' + st.staj_id];
            if (a && b) edges.push({ from: a.key, to: b.key, kind: 'fst', zorunlu: true });
          });
          syEdges.forEach(function (sy) {
            var a = nodeMap['staj:' + sy.staj_id];
            var b = nodeMap['yetkinlik:' + sy.yetkinlik_id];
            if (a && b) edges.push({ from: a.key, to: b.key, kind: 'sy', min: sy.min_seviye, zorunlu: Boolean(sy.zorunlu) });
          });

          if (selectedKey && !nodeMap[selectedKey]) selectedKey = null;

          var activeNodes = null;
          var activeEdgeIdx = new Set();
          if (selectedKey) {
            activeNodes = new Set([selectedKey]);
            var fwd = {};
            var rev = {};
            edges.forEach(function (e, i) {
              (fwd[e.from] = fwd[e.from] || []).push({ next: e.to, idx: i });
              (rev[e.to] = rev[e.to] || []).push({ next: e.from, idx: i });
            });
            function walk(start, adj) {
              var queue = [start];
              var seen = new Set([start]);
              while (queue.length) {
                var cur = queue.shift();
                (adj[cur] || []).forEach(function (step) {
                  activeNodes.add(step.next);
                  activeEdgeIdx.add(step.idx);
                  if (!seen.has(step.next)) {
                    seen.add(step.next);
                    queue.push(step.next);
                  }
                });
              }
            }
            walk(selectedKey, fwd);
            walk(selectedKey, rev);
          }

          svg.setAttribute('viewBox', '0 0 ' + totalW + ' ' + totalH);
          var out = [];

          cols.forEach(function (col) {
            out.push('<text x="' + col.x + '" y="24" font-size="10.5" font-weight="700" letter-spacing="0.06em" fill="#71717a">' + col.title + '</text>');
          });

          edges.forEach(function (e, idx) {
            var a = nodeMap[e.from];
            var b = nodeMap[e.to];
            var midX = (a.cxRight + b.cxLeft) / 2;
            var d = 'M ' + a.cxRight + ' ' + a.cy + ' C ' + midX + ' ' + a.cy + ', ' + midX + ' ' + b.cy + ', ' + b.cxLeft + ' ' + b.cy;
            var isHit = activeNodes ? activeEdgeIdx.has(idx) : true;
            var stroke = activeNodes && isHit ? (e.kind === 'sy' ? '#16a34a' : '#18181b') : '#a1a1aa';
            var op = activeNodes ? (isHit ? 0.9 : 0.1) : (q ? 0.2 : 0.38);
            var sw = activeNodes && isHit ? 2.2 : 1.3;
            var dash = e.zorunlu ? '' : ' stroke-dasharray="4 3"';
            out.push('<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + sw + '" opacity="' + op + '"' + dash + ' />');
          });

          Object.keys(nodeMap).forEach(function (key) {
            var n = nodeMap[key];
            var isSelected = key === selectedKey;
            var isActive = activeNodes ? activeNodes.has(key) : n.matchesSearch;
            var opacity = isActive ? 1 : 0.2;
            var fill = isSelected ? '#18181b' : '#ffffff';
            var textFill = isSelected ? '#ffffff' : '#18181b';
            var border = isSelected ? '#18181b' : '#d4d4d8';
            var dotColor = '#18181b';

            if (n.type === 'staj') {
              dotColor = n.durum === 'Açık' ? '#1d4ed8' : '#a1a1aa';
            } else if (n.type === 'yetkinlik') {
              if (DATA.userRole === 'ogrenci') {
                dotColor = n.seviye > 0 ? '#16a34a' : '#dc2626';
                if (!isSelected && n.seviye > 0) border = '#86efac';
              } else {
                dotColor = '#16a34a';
              }
            }

            var shortLabel = n.label.length > 20 ? n.label.slice(0, 19) + '…' : n.label;
            var badge = '';
            if (n.type === 'yetkinlik' && DATA.userRole === 'ogrenci' && n.seviye > 0) {
              badge = '<text x="' + (n.x + n.w - 8) + '" y="' + (n.cy + 4) + '" text-anchor="end" font-size="10" font-weight="700" fill="' + (isSelected ? '#86efac' : '#15803d') + '">' + n.seviye + '/5</text>';
            }

            out.push(
              '<g class="map-node" data-key="' + esc(key) + '" opacity="' + opacity + '" style="cursor:pointer;">' +
                '<rect x="' + n.x + '" y="' + n.y + '" width="' + n.w + '" height="' + n.h + '" rx="5" fill="' + fill + '" stroke="' + border + '" stroke-width="' + (isSelected ? 2 : 1.2) + '" />' +
                '<circle cx="' + (n.x + 12) + '" cy="' + n.cy + '" r="4" fill="' + dotColor + '" />' +
                '<text x="' + (n.x + 22) + '" y="' + (n.cy + 4) + '" font-size="11.5" font-weight="600" fill="' + textFill + '">' + esc(shortLabel) + '</text>' +
                badge +
              '</g>'
            );
          });

          svg.innerHTML = out.join('');

          svg.querySelectorAll('.map-node').forEach(function (g) {
            g.addEventListener('click', function () {
              var k = g.getAttribute('data-key');
              selectedKey = selectedKey === k ? null : k;
              renderInspector(selectedKey ? nodeMap[selectedKey] : null, edges, nodeMap);
              buildGraph();
            });
          });

          if (selectedKey && nodeMap[selectedKey]) {
            renderInspector(nodeMap[selectedKey], edges, nodeMap);
          }
        }

        function renderInspector(node, edges, nodeMap) {
          if (!node) {
            inspector.innerHTML = '<h2>Düğüm Detayı</h2><p class="text-muted" style="font-size:13px;margin:0;">Harita üzerindeki herhangi bir düğüme tıklayarak bağlantılarını ve hızlı işlemleri görebilirsiniz.</p>';
            return;
          }

          var typeNames = { sektor: 'Sektör', firma: 'Firma', staj: 'Staj Pozisyonu', yetkinlik: 'Yetkinlik' };
          var direct = [];
          edges.forEach(function (e) {
            if (e.from === node.key && nodeMap[e.to]) {
              direct.push({ target: nodeMap[e.to], edge: e });
            } else if (e.to === node.key && nodeMap[e.from]) {
              direct.push({ target: nodeMap[e.from], edge: e });
            }
          });

          var actions = [];
          if (node.type === 'sektor') {
            actions.push('<a href="/stajlar?sektor_id=' + node.id + '" class="btn btn-primary btn-sm">Bu sektördeki ilanlar</a>');
          } else if (node.type === 'firma') {
            actions.push('<a href="/firmalar/' + node.id + '" class="btn btn-primary btn-sm">Firma Hakkında</a>');
            actions.push('<a href="/stajlar?firma_id=' + node.id + '" class="btn btn-secondary btn-sm">İlanları</a>');
          } else if (node.type === 'staj') {
            actions.push('<a href="/stajlar/' + node.id + '" class="btn btn-primary btn-sm">İlan Detayı</a>');
            if (DATA.userRole === 'ogrenci' || DATA.userRole === 'danisman') {
              actions.push('<a href="/karsilastirma?staj_id=' + node.id + '" class="btn btn-secondary btn-sm">Karşılaştır</a>');
            }
          } else if (node.type === 'yetkinlik') {
            actions.push('<a href="/stajlar?yetkinlik_id=' + node.id + '" class="btn btn-primary btn-sm">Bu yetkinliği isteyenler</a>');
            if (DATA.userRole === 'ogrenci') {
              actions.push('<a href="/simulator" class="btn btn-secondary btn-sm">Simülatörde dene</a>');
            }
          }

          var meta = '';
          if (node.type === 'staj') {
            meta = '<div class="text-muted" style="font-size:12.5px;margin-bottom:10px;">Durum: <strong>' + esc(node.durum) + '</strong>' + (node.kontenjan ? ' · Kontenjan: ' + node.kontenjan : '') + '</div>';
          } else if (node.type === 'yetkinlik') {
            meta = '<div class="text-muted" style="font-size:12.5px;margin-bottom:10px;">Kategori: ' + esc(node.kategori) + (DATA.userRole === 'ogrenci' ? ' · Mevcut seviyen: <strong>' + node.seviye + '/5</strong>' : '') + '</div>';
          } else if (node.sub) {
            meta = '<div class="text-muted" style="font-size:12.5px;margin-bottom:10px;">' + esc(node.sub) + '</div>';
          }

          var listHtml = direct.length === 0
            ? '<p class="text-muted" style="font-size:12.5px;">Doğrudan bağlantı yok.</p>'
            : '<ul class="map-conn-list">' + direct.map(function (item) {
                var extra = item.edge.kind === 'sy'
                  ? ' <span class="text-muted">(min ' + item.edge.min + '/5' + (item.edge.zorunlu ? '' : ', tercih') + ')</span>'
                  : '';
                return '<li><span class="tag">' + esc(typeNames[item.target.type]) + '</span> <strong>' + esc(item.target.label) + '</strong>' + extra + '</li>';
              }).join('') + '</ul>';

          inspector.innerHTML =
            '<div style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#71717a;margin-bottom:4px;">' + esc(typeNames[node.type]) + '</div>' +
            '<h2 style="margin:0 0 6px;font-size:16px;">' + esc(node.label) + '</h2>' +
            meta +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;">' + actions.join('') + '</div>' +
            '<div style="font-size:12px;font-weight:600;margin-bottom:6px;">Doğrudan Bağlantılar (' + direct.length + ')</div>' +
            listHtml;
        }

        searchEl.addEventListener('input', buildGraph);
        onlyOpenEl.addEventListener('change', buildGraph);
        onlyReqEl.addEventListener('change', buildGraph);
        resetBtn.addEventListener('click', function () {
          selectedKey = null;
          searchEl.value = '';
          renderInspector(null, [], {});
          buildGraph();
        });

        buildGraph();
      })();
    </script>
  `;

  return renderLayout({
    title: 'Yetkinlik Haritası',
    activeNav: 'harita',
    content,
    user,
  });
}

export function renderSimulatorPage({ data, user }) {
  const payload = safeJsonForScript({
    yetkinlikler: data.yetkinlikler,
    ogrenciYetkinlikler: data.ogrenciYetkinlikler,
    stajlar: data.stajlar,
    stajYetkinlikler: data.stajYetkinlikler,
  });

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Canlı Yetkinlik Simülatörü</h1>
        <p class="page-sub">Seviyelerinizi geçici olarak kaydırın; veri tabanına dokunmadan hangi staj ilanlarının açıldığını anında görün.</p>
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" id="sim-reset" class="btn btn-secondary btn-sm">Mevcut Seviyelere Sıfırla</button>
        <a href="/ogrenciler/${escapeHtml(user.ogrenci_id)}" class="btn btn-primary btn-sm">Profilimi Güncelle</a>
      </div>
    </div>

    <div class="sim-summary" id="sim-summary"></div>
    <div class="advice-box" id="sim-roi" style="margin-top:0;margin-bottom:20px;"></div>

    <div class="sim-grid">
      <section class="side-panel">
        <div class="section-title" style="margin-bottom:10px;">
          <span>Yetkinlik Seviyeleri (0–5)</span>
          <span class="text-muted" style="font-size:12px;">Geçici simülasyon</span>
        </div>
        <div id="sim-sliders" class="sim-slider-list"></div>
      </section>

      <section>
        <div class="section-title">
          <span>Açık Staj İlanlarına Canlı Uyum</span>
          <a href="/stajlar?durum=A%C3%A7%C4%B1k" style="font-size:12.5px;font-weight:500;">Tüm ilanlar</a>
        </div>
        <div id="sim-results" class="sim-results"></div>
      </section>
    </div>

    <script>
      (function () {
        var DATA = ${payload};
        var baseLevels = {};
        DATA.yetkinlikler.forEach(function (y) { baseLevels[y.yetkinlik_id] = 0; });
        DATA.ogrenciYetkinlikler.forEach(function (r) { baseLevels[r.yetkinlik_id] = Number(r.seviye); });

        var curLevels = Object.assign({}, baseLevels);
        var reqsByStaj = {};
        DATA.stajYetkinlikler.forEach(function (r) {
          (reqsByStaj[r.staj_id] = reqsByStaj[r.staj_id] || []).push(r);
        });

        function esc(str) {
          return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        }

        function evaluate(levels) {
          var readyCount = 0;
          var pctSum = 0;
          var pctN = 0;
          var list = DATA.stajlar.map(function (st) {
            var reqs = reqsByStaj[st.staj_id] || [];
            if (reqs.length === 0) {
              readyCount += 1;
              return { staj: st, reqs: [], pct: 100, met: 0, total: 0, zorunluTam: true, details: [] };
            }
            var met = 0;
            var zorunluTam = true;
            var details = reqs.map(function (r) {
              var lv = levels[r.yetkinlik_id] || 0;
              var ok = lv >= r.min_seviye;
              if (ok) met += 1;
              else if (r.zorunlu) zorunluTam = false;
              return { ad: r.yetkinlik_ad, min: r.min_seviye, lv: lv, ok: ok, zorunlu: Boolean(r.zorunlu) };
            });
            var pct = Math.round((met / reqs.length) * 100);
            pctSum += pct;
            pctN += 1;
            if (zorunluTam) readyCount += 1;
            return { staj: st, reqs: reqs, pct: pct, met: met, total: reqs.length, zorunluTam: zorunluTam, details: details };
          });
          list.sort(function (a, b) {
            if (a.zorunluTam !== b.zorunluTam) return a.zorunluTam ? -1 : 1;
            return b.pct - a.pct;
          });
          return {
            readyCount: readyCount,
            avgPct: pctN > 0 ? Math.round(pctSum / pctN) : 0,
            list: list
          };
        }

        function findBestNextMove(levels, currentReady) {
          var best = null;
          DATA.yetkinlikler.forEach(function (y) {
            var cur = levels[y.yetkinlik_id] || 0;
            if (cur >= 5) return;
            for (var target = cur + 1; target <= 5; target++) {
              var trial = Object.assign({}, levels);
              trial[y.yetkinlik_id] = target;
              var ev = evaluate(trial);
              var gain = ev.readyCount - currentReady;
              var avgGain = ev.avgPct;
              if (gain > 0) {
                if (!best || gain > best.gain || (gain === best.gain && (target - cur) < (best.target - best.cur))) {
                  best = { ad: y.ad, cur: cur, target: target, gain: gain, avgPct: avgGain };
                }
                break;
              }
            }
          });
          return best;
        }

        var baseEval = evaluate(baseLevels);

        function renderSliders() {
          var box = document.getElementById('sim-sliders');
          box.innerHTML = DATA.yetkinlikler.map(function (y) {
            var cur = curLevels[y.yetkinlik_id] || 0;
            var base = baseLevels[y.yetkinlik_id] || 0;
            var diff = cur - base;
            var diffTag = diff > 0
              ? '<span style="color:#16a34a;font-weight:700;">+' + diff + '</span>'
              : diff < 0
                ? '<span style="color:#dc2626;font-weight:700;">' + diff + '</span>'
                : '<span class="text-muted">mevcut</span>';
            return '<div class="sim-slider-row">' +
              '<div class="sim-slider-head">' +
                '<span><strong>' + esc(y.ad) + '</strong> <span class="text-muted" style="font-size:11.5px;">' + esc(y.kategori) + '</span></span>' +
                '<span class="sim-slider-val" id="val-' + y.yetkinlik_id + '">' + cur + '/5 · ' + diffTag + '</span>' +
              '</div>' +
              '<input type="range" min="0" max="5" step="1" value="' + cur + '" data-id="' + y.yetkinlik_id + '" class="sim-range" />' +
            '</div>';
          }).join('');

          box.querySelectorAll('.sim-range').forEach(function (input) {
            input.addEventListener('input', function () {
              var id = Number(input.getAttribute('data-id'));
              curLevels[id] = Number(input.value);
              var cur = curLevels[id];
              var base = baseLevels[id] || 0;
              var diff = cur - base;
              var diffTag = diff > 0
                ? '<span style="color:#16a34a;font-weight:700;">+' + diff + '</span>'
                : diff < 0
                  ? '<span style="color:#dc2626;font-weight:700;">' + diff + '</span>'
                  : '<span class="text-muted">mevcut</span>';
              document.getElementById('val-' + id).innerHTML = cur + '/5 · ' + diffTag;
              renderResults();
            });
          });
        }

        function renderResults() {
          var ev = evaluate(curLevels);
          var readyDiff = ev.readyCount - baseEval.readyCount;
          var pctDiff = ev.avgPct - baseEval.avgPct;

          document.getElementById('sim-summary').innerHTML =
            '<div class="sim-kpi">' +
              '<div class="metric-label">Zorunlu Şartı Tamamlanan İlan</div>' +
              '<div class="metric-num">' + ev.readyCount + ' / ' + DATA.stajlar.length +
                (readyDiff > 0 ? ' <span class="sim-delta-ok">+' + readyDiff + ' yeni</span>' : readyDiff < 0 ? ' <span class="sim-delta-err">' + readyDiff + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="sim-kpi">' +
              '<div class="metric-label">Ortalama Uyum Oranı</div>' +
              '<div class="metric-num">%' + ev.avgPct +
                (pctDiff > 0 ? ' <span class="sim-delta-ok">+' + pctDiff + '%</span>' : pctDiff < 0 ? ' <span class="sim-delta-err">' + pctDiff + '%</span>' : '') +
              '</div>' +
            '</div>';

          var nextMove = findBestNextMove(curLevels, ev.readyCount);
          var roiEl = document.getElementById('sim-roi');
          if (nextMove) {
            roiEl.innerHTML = '<h3>En Yüksek Etkili Sonraki Adım</h3><p style="margin:0;font-size:13px;"><strong>' + esc(nextMove.ad) + '</strong> seviyesini <strong>' + nextMove.cur + '/5</strong> düzeyinden <strong>' + nextMove.target + '/5</strong> düzeyine çıkarırsanız <strong>+' + nextMove.gain + ' açık staj ilanının</strong> tüm zorunlu şartlarını karşılamış olursunuz.</p>';
          } else {
            roiEl.innerHTML = '<h3>Durum Özeti</h3><p style="margin:0;font-size:13px;">Bu simülasyon düzeyinde tüm açık ilanların zorunlu şartları tamamlanmış durumda ya da tek bir beceri artışı yeni ilan açmıyor.</p>';
          }

          document.getElementById('sim-results').innerHTML = ev.list.map(function (item) {
            var color = item.pct >= 75 ? '#16a34a' : item.pct >= 40 ? '#d97706' : '#dc2626';
            var statusTag = item.zorunluTam
              ? '<span class="sim-pill-ok">Zorunlu şartlar tamam</span>'
              : '<span class="sim-pill-miss">Eksik zorunlu şart var</span>';
            var pills = item.details.length === 0
              ? '<span class="text-muted" style="font-size:12px;">Özel yetkinlik şartı tanımlanmamış</span>'
              : item.details.map(function (d) {
                  return '<span class="sim-skill-pill ' + (d.ok ? 'ok' : (d.zorunlu ? 'miss' : 'pref')) + '">' +
                    esc(d.ad) + ' ' + d.lv + '/' + d.min + (d.zorunlu ? '' : ' (tercih)') +
                  '</span>';
                }).join('');

            return '<div class="sim-card">' +
              '<div class="sim-card-head">' +
                '<div>' +
                  '<a href="/stajlar/' + item.staj.staj_id + '"><strong>' + esc(item.staj.baslik) + '</strong></a>' +
                  '<div class="text-muted" style="font-size:12px;">' + esc(item.staj.firma_ad) + '</div>' +
                '</div>' +
                '<div style="display:flex;align-items:center;gap:8px;">' +
                  statusTag +
                  '<strong style="font-variant-numeric:tabular-nums;color:' + color + ';">%' + item.pct + '</strong>' +
                '</div>' +
              '</div>' +
              '<div class="bar-track" style="margin:8px 0 10px;"><div class="bar-fill" style="width:' + item.pct + '%;background:' + color + ';transition:width 0.2s ease;"></div></div>' +
              '<div class="sim-pill-row">' + pills + '</div>' +
            '</div>';
          }).join('');
        }

        document.getElementById('sim-reset').addEventListener('click', function () {
          curLevels = Object.assign({}, baseLevels);
          renderSliders();
          renderResults();
        });

        renderSliders();
        renderResults();
      })();
    </script>
  `;

  return renderLayout({
    title: 'Yetkinlik Simülatörü',
    activeNav: 'simulator',
    content,
    user,
  });
}


function formatTrDate(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()}`;
}

function diffDaysFromToday(val) {
  if (!val) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((targetUtc - todayUtc) / 86400000);
}

export function renderTakvimPage({ items = [], user }) {
  const openItems = items.filter((i) => i.durum === 'Açık');
  const upcomingCount = openItems.filter((i) => {
    const d = diffDaysFromToday(i.son_basvuru_tarihi);
    return d !== null && d >= 0 && d <= 30;
  }).length;
  const totalQuota = openItems.reduce((sum, i) => sum + (Number(i.kontenjan) || 0), 0);
  const totalAccepted = openItems.reduce((sum, i) => sum + (Number(i.kabul_sayisi) || 0), 0);

  const validStarts = items.map((i) => (i.baslangic_tarihi ? new Date(i.baslangic_tarihi).getTime() : null)).filter(Boolean);
  const validEnds = items.map((i) => (i.bitis_tarihi ? new Date(i.bitis_tarihi).getTime() : null)).filter(Boolean);
  const minTs = validStarts.length ? Math.min(...validStarts) : Date.now();
  const maxTs = validEnds.length ? Math.max(...validEnds) : minTs + 90 * 86400000;
  const spanTs = Math.max(1, maxTs - minTs);

  const cardsHtml =
    items.length === 0
      ? `<div class="empty-state">Takvimde gösterilecek staj ilanı yok.</div>`
      : items
          .map((item) => {
            const leftDays = diffDaysFromToday(item.son_basvuru_tarihi);
            let deadlineBadge = '<span class="tl-badge tl-none">Son başvuru yok</span>';
            if (item.durum !== 'Açık') {
              deadlineBadge = '<span class="tl-badge tl-closed">İlan kapalı</span>';
            } else if (leftDays !== null) {
              if (leftDays < 0) deadlineBadge = `<span class="tl-badge tl-closed">Süresi doldu (${formatTrDate(item.son_basvuru_tarihi)})</span>`;
              else if (leftDays === 0) deadlineBadge = `<span class="tl-badge tl-urgent">Bugün son gün</span>`;
              else if (leftDays <= 14) deadlineBadge = `<span class="tl-badge tl-urgent">Son ${leftDays} gün · ${formatTrDate(item.son_basvuru_tarihi)}</span>`;
              else deadlineBadge = `<span class="tl-badge tl-open">${leftDays} gün kaldı · ${formatTrDate(item.son_basvuru_tarihi)}</span>`;
            }

            let ganttHtml = '<span class="text-muted" style="font-size:12px;">Dönem tarihi belirtilmemiş</span>';
            if (item.baslangic_tarihi && item.bitis_tarihi) {
              const sTs = new Date(item.baslangic_tarihi).getTime();
              const eTs = new Date(item.bitis_tarihi).getTime();
              const leftPct = Math.max(0, Math.min(92, ((sTs - minTs) / spanTs) * 100));
              const widthPct = Math.max(8, Math.min(100 - leftPct, ((eTs - sTs) / spanTs) * 100));
              ganttHtml = `
                <div class="tl-gantt-dates">${formatTrDate(item.baslangic_tarihi)} → ${formatTrDate(item.bitis_tarihi)}</div>
                <div class="tl-gantt-track">
                  <div class="tl-gantt-bar ${item.durum === 'Açık' ? 'open' : 'closed'}" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%;"></div>
                </div>
              `;
            }

            const quotaHtml = item.kontenjan
              ? `${escapeHtml(item.kabul_sayisi)}/${escapeHtml(item.kontenjan)} kabul`
              : `${escapeHtml(item.toplam_basvuru)} başvuru`;

            return `
              <div class="tl-row">
                <div class="tl-main">
                  <div class="tl-head">
                    <div>
                      <a href="/stajlar/${escapeHtml(item.staj_id)}"><strong>${escapeHtml(item.baslik)}</strong></a>
                      <span class="text-muted" style="font-size:12.5px;margin-left:6px;">${escapeHtml(item.firma_ad)}</span>
                    </div>
                    ${deadlineBadge}
                  </div>
                  <div class="tl-meta">
                    <span>${item.sektor_ozeti ? escapeHtml(item.sektor_ozeti) : '—'}</span>
                    <span>·</span>
                    <span>${quotaHtml}</span>
                  </div>
                </div>
                <div class="tl-gantt">${ganttHtml}</div>
                <div class="tl-actions">
                  <a href="/stajlar/${escapeHtml(item.staj_id)}" class="btn btn-secondary btn-sm">Detay</a>
                  ${user?.rol === 'ogrenci' ? `<a href="/karsilastirma?staj_id=${escapeHtml(item.staj_id)}" class="btn btn-ghost">Uyum</a>` : ''}
                </div>
              </div>
            `;
          })
          .join('');

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Staj Takvimi ve Zaman Çizelgesi</h1>
        <p class="page-sub">İlanların son başvuru geri sayımları, staj dönem aralıkları ve kontenjan durumu</p>
      </div>
      ${user?.rol === 'ogrenci' ? '<a href="/staj-kiyasla" class="btn btn-primary btn-sm">İki İlanı Kıyasla →</a>' : ''}
    </div>

    <div class="metric-strip">
      <div class="metric-item"><div class="metric-label">Açık Staj İlanı</div><div class="metric-num">${escapeHtml(openItems.length)}</div></div>
      <div class="metric-item"><div class="metric-label">30 Gün İçinde Son Başvuru</div><div class="metric-num">${escapeHtml(upcomingCount)}</div></div>
      <div class="metric-item"><div class="metric-label">Açık İlan Kontenjanı</div><div class="metric-num">${escapeHtml(totalQuota)}</div></div>
      <div class="metric-item"><div class="metric-label">Kabul Edilen</div><div class="metric-num">${escapeHtml(totalAccepted)}</div></div>
    </div>

    <div class="tl-list">${cardsHtml}</div>
  `;

  return renderLayout({
    title: 'Staj Takvimi',
    activeNav: 'takvim',
    content,
    user,
  });
}

export function renderStajKiyaslaPage({ stajlar = [], selectedA = '', selectedB = '', comparison = null, user }) {
  const opts = (selected) =>
    stajlar
      .map(
        (s) =>
          `<option value="${escapeHtml(s.staj_id)}" ${String(selected) === String(s.staj_id) ? 'selected' : ''}>${escapeHtml(s.baslik)} — ${escapeHtml(s.firma_ad)} (${escapeHtml(s.durum)})</option>`
      )
      .join('');

  let bodyHtml = '<div class="empty-state">Yan yana kıyaslamak için yukarıdan iki farklı staj ilanı seçin.</div>';

  if (comparison) {
    const { stajA, stajB, rows } = comparison;
    const winA = stajA.stats.pct > stajB.stats.pct;
    const winB = stajB.stats.pct > stajA.stats.pct;

    const renderCard = (st, isWinner, slot) => {
      const color = st.stats.pct >= 75 ? '#16a34a' : st.stats.pct >= 40 ? '#d97706' : '#dc2626';
      return `
        <div class="vs-card ${isWinner ? 'vs-winner' : ''}">
          <div class="vs-card-top">
            <span class="tag">${slot}. İlan</span>
            ${isWinner ? '<span class="sim-pill-ok">Daha yüksek uyum</span>' : ''}
          </div>
          <h2 style="margin:8px 0 2px;font-size:16.5px;"><a href="/stajlar/${escapeHtml(st.staj_id)}">${escapeHtml(st.baslik)}</a></h2>
          <div class="text-muted" style="font-size:12.5px;margin-bottom:12px;">${escapeHtml(st.firma_ad)}${st.sehir ? ` · ${escapeHtml(st.sehir)}` : ''}</div>
          <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:4px;">
            <strong style="font-size:24px;color:${color};font-variant-numeric:tabular-nums;">%${escapeHtml(st.stats.pct)}</strong>
            <span class="text-muted" style="font-size:12px;">${escapeHtml(st.stats.met)}/${escapeHtml(st.stats.total)} şart karşılandı</span>
          </div>
          <div class="bar-track" style="margin-bottom:14px;"><div class="bar-fill" style="width:${st.stats.pct}%;background:${color};"></div></div>
          <table class="meta-table" style="font-size:12.5px;">
            <tbody>
              <tr><th>Sektör</th><td>${st.sektor_ozeti ? escapeHtml(st.sektor_ozeti) : '—'}</td></tr>
              <tr><th>Durum</th><td><span class="status-dot ${st.durum === 'Açık' ? 'status-open' : 'status-closed'}">${escapeHtml(st.durum)}</span></td></tr>
              <tr><th>Son Başvuru</th><td>${st.son_basvuru_tarihi ? formatTrDate(st.son_basvuru_tarihi) : 'Belirtilmemiş'}</td></tr>
              <tr><th>Staj Dönemi</th><td>${st.baslangic_tarihi && st.bitis_tarihi ? `${formatTrDate(st.baslangic_tarihi)} – ${formatTrDate(st.bitis_tarihi)}` : 'Belirtilmemiş'}</td></tr>
              <tr><th>Kontenjan</th><td>${st.kontenjan ? `${escapeHtml(st.kabul_sayisi)}/${escapeHtml(st.kontenjan)} dolu` : 'Sınır yok'}</td></tr>
            </tbody>
          </table>
          <div style="margin-top:12px;display:flex;gap:8px;">
            <a href="/stajlar/${escapeHtml(st.staj_id)}" class="btn btn-primary btn-sm">İlana Git / Başvur</a>
            <a href="/karsilastirma?staj_id=${escapeHtml(st.staj_id)}" class="btn btn-secondary btn-sm">Detaylı Analiz</a>
          </div>
        </div>
      `;
    };

    const renderReqCell = (req, stuLvl) => {
      if (!req) return '<span class="text-muted">İstenmiyor</span>';
      const ok = stuLvl >= req.min_seviye;
      const cls = ok ? 'ok' : req.zorunlu ? 'miss' : 'pref';
      return `<span class="sim-skill-pill ${cls}">min ${req.min_seviye}/5 · ${ok ? 'Karşılıyor' : req.zorunlu ? 'Eksik (Zorunlu)' : 'Eksik (Tercih)'}</span>`;
    };

    const matrixRows =
      rows.length === 0
        ? `<tr><td colspan="4" class="empty-state">Seçilen iki ilanda da özel yetkinlik şartı tanımlanmamış.</td></tr>`
        : rows
            .map(
              (r) => `
            <tr>
              <td><strong>${escapeHtml(r.ad)}</strong> <span class="tag" style="margin-left:4px;">${escapeHtml(r.kategori)}</span></td>
              <td style="font-variant-numeric:tabular-nums;font-weight:600;">${r.ogrenciSeviye > 0 ? `${r.ogrenciSeviye}/5` : '<span class="text-muted">0/5 (Yok)</span>'}</td>
              <td>${renderReqCell(r.reqA, r.ogrenciSeviye)}</td>
              <td>${renderReqCell(r.reqB, r.ogrenciSeviye)}</td>
            </tr>
          `
            )
            .join('');

    bodyHtml = `
      <div class="vs-grid">
        ${renderCard(stajA, winA, 1)}
        ${renderCard(stajB, winB, 2)}
      </div>

      <section style="margin-top:24px;">
        <div class="section-title"><span>Yetkinlik Şartları Kıyaslama Tablosu</span></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Yetkinlik</th>
                <th>Senin Seviyen</th>
                <th>1. İlan (${escapeHtml(stajA.baslik)})</th>
                <th>2. İlan (${escapeHtml(stajB.baslik)})</th>
              </tr>
            </thead>
            <tbody>${matrixRows}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">İki Staj Pozisyonunu Kıyasla</h1>
        <p class="page-sub">İki farklı staj ilanını kendi yetkinliklerin, tarihleri ve kontenjanlarıyla yan yana karşılaştır.</p>
      </div>
    </div>

    <form method="GET" action="/staj-kiyasla" class="filter-bar">
      <div class="filter-field" style="flex:1 1 260px;">
        <label for="staj_a">1. Staj İlanı</label>
        <select id="staj_a" name="a" class="form-control">${opts(selectedA)}</select>
      </div>
      <div class="filter-field" style="flex:1 1 260px;">
        <label for="staj_b">2. Staj İlanı</label>
        <select id="staj_b" name="b" class="form-control">${opts(selectedB)}</select>
      </div>
      <div>
        <button type="submit" class="btn btn-primary">Kıyasla</button>
      </div>
    </form>

    ${bodyHtml}
  `;

  return renderLayout({
    title: 'İki İlanı Kıyasla',
    activeNav: 'staj-kiyasla',
    content,
    user,
  });
}

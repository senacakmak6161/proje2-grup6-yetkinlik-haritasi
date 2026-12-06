import { escapeHtml, renderLayout } from './views.js';

function safeJson(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function renderRoadmapPage({ data, ogrenciler = [], selectedOgrenciId = null, user }) {
  const isAdvisor = user?.rol === 'danisman';
  const payload = safeJson({
    ogrenciId: data.ogrenci ? Number(data.ogrenci.ogrenci_id) : 0,
    ogrenciAd: data.ogrenci ? `${data.ogrenci.ad} ${data.ogrenci.soyad}` : '',
    internships: data.internships,
  });

  const advisorSelector = isAdvisor
    ? `<form method="GET" action="/ogrenme-plani" class="creative-inline-form">
         <label for="rm-ogr" class="form-label" style="margin:0;">Öğrenci</label>
         <select id="rm-ogr" name="ogrenci_id" class="form-control" style="width:auto;min-width:210px;" onchange="this.form.submit()">
           ${ogrenciler
             .map(
               (o) =>
                 `<option value="${escapeHtml(o.ogrenci_id)}" ${Number(o.ogrenci_id) === Number(selectedOgrenciId) ? 'selected' : ''}>${escapeHtml(o.ad)} ${escapeHtml(o.soyad)} (${escapeHtml(o.sinif)}. sınıf)</option>`
             )
             .join('')}
         </select>
       </form>`
    : '';

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Öğrenme Planı ve Yol Haritası</h1>
        <p class="page-sub">Hedef staj ilanını ve haftalık çalışma süreni seç; eksik yetkinliklerine göre hafta hafta çalışma planı ve tahmini hazır olma tarihi oluşturulsun.</p>
      </div>
      ${advisorSelector}
    </div>

    ${
      data.internships.length === 0
        ? `<div class="notice notice-info">Yol haritası oluşturmak için yetkinlik şartı tanımlanmış staj ilanı bulunamadı.</div>`
        : `
    <div class="creative-controls">
      <div class="creative-control-group" style="flex:1;min-width:240px;">
        <label for="rm-staj" class="form-label">Hedef Staj İlanı</label>
        <select id="rm-staj" class="form-control">
          ${data.internships
            .map(
              (st) =>
                `<option value="${escapeHtml(st.staj_id)}">${escapeHtml(st.baslik)} — ${escapeHtml(st.firma_ad)} (%${escapeHtml(st.uyum_yuzdesi)} uyum${st.durum === 'Kapalı' ? ', Kapalı' : ''})</option>`
            )
            .join('')}
        </select>
      </div>
      <div class="creative-control-group" style="min-width:240px;">
        <label for="rm-hours" class="form-label">Haftalık Çalışma Süresi: <strong id="rm-hours-val">10 saat</strong></label>
        <input type="range" id="rm-hours" class="sim-range" min="4" max="30" step="2" value="10" />
      </div>
    </div>

    <div class="roadmap-kpi-grid" id="rm-kpis"></div>
    <div id="rm-deadline-alert"></div>
    <div id="rm-timeline" class="roadmap-timeline"></div>

    <script>
      (function () {
        var DATA = ${payload};
        var stajSel = document.getElementById('rm-staj');
        var hoursEl = document.getElementById('rm-hours');
        var hoursVal = document.getElementById('rm-hours-val');
        var kpisEl = document.getElementById('rm-kpis');
        var alertEl = document.getElementById('rm-deadline-alert');
        var timelineEl = document.getElementById('rm-timeline');

        var TASKS_BY_CAT = {
          'Programlama': ['Temel sözdizimi ve küçük algoritma alıştırmaları', 'Orta ölçekli bir konsol veya servis modülü geliştirme', 'Kod inceleme, hata yönetimi ve birim test yazma'],
          'Veritabanı': ['Tablo tasarımı, birincil/yabancı anahtar ve JOIN pratikleri', 'İndeksleme, sorgu planı analizi ve işlem (transaction) yönetimi', 'Gerçekçi bir veri modeli üzerinde raporlama sorguları'],
          'Web': ['Bileşen mimarisi ve durum yönetimi uygulaması', 'API entegrasyonu, doğrulama ve hata durumları', 'Performans, erişilebilirlik ve duyarlı arayüz düzenlemesi'],
          'DevOps': ['Konteynerleştirme ve yerel geliştirme ortamı kurulumu', 'Otomatik test ve derleme hattı (CI) yapılandırması', 'Loglama, ortam değişkenleri ve dağıtım pratiği'],
          'Veri Bilimi': ['Veri temizleme ve keşifsel analiz defteri oluşturma', 'Özellik mühendisliği ve temel model karşılaştırması', 'Model doğrulama metrikleri ve görsel sunum hazırlama'],
        };

        function esc(s) {
          return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }

        function storageKey(stajId) {
          return 'yh_roadmap_' + DATA.ogrenciId + '_' + stajId;
        }

        function loadChecks(stajId) {
          try { return JSON.parse(localStorage.getItem(storageKey(stajId)) || '{}'); } catch (e) { return {}; }
        }

        function saveChecks(stajId, map) {
          try { localStorage.setItem(storageKey(stajId), JSON.stringify(map)); } catch (e) {}
        }

        function buildSteps(skill) {
          var pool = TASKS_BY_CAT[skill.kategori] || [
            skill.yetkinlik_ad + ' temel kavramlarını ve resmi dokümantasyonu tara',
            skill.yetkinlik_ad + ' ile küçük bir uygulama örneği geliştir',
            'Projede ' + skill.yetkinlik_ad + ' kullanımını belgeleyip test et'
          ];
          var steps = [];
          for (var i = 0; i < skill.fark; i++) {
            var targetLvl = skill.ogrenci_seviye + i + 1;
            var label = pool[Math.min(i, pool.length - 1)];
            steps.push({
              id: skill.yetkinlik_id + '_' + targetLvl,
              skill: skill.yetkinlik_ad,
              kategori: skill.kategori,
              zorunlu: skill.zorunlu,
              fromLvl: targetLvl - 1,
              toLvl: targetLvl,
              hours: skill.zorunlu ? 6 : 4,
              task: label,
            });
          }
          return steps;
        }

        function formatDateTr(d) {
          return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
        }

        function render() {
          var stajId = Number(stajSel.value);
          var hoursPerWeek = Number(hoursEl.value);
          hoursVal.textContent = hoursPerWeek + ' saat';
          var staj = DATA.internships.find(function (s) { return s.staj_id === stajId; }) || DATA.internships[0];
          if (!staj) return;

          var missing = staj.skills.filter(function (s) { return s.fark > 0; });
          missing.sort(function (a, b) {
            if (a.zorunlu !== b.zorunlu) return a.zorunlu ? -1 : 1;
            return b.fark - a.fark;
          });

          var allSteps = [];
          missing.forEach(function (s) { allSteps = allSteps.concat(buildSteps(s)); });
          var checks = loadChecks(staj.staj_id);

          var totalHours = allSteps.reduce(function (sum, st) { return sum + st.hours; }, 0);
          var doneSteps = allSteps.filter(function (st) { return Boolean(checks[st.id]); });
          var doneHours = doneSteps.reduce(function (sum, st) { return sum + st.hours; }, 0);
          var remHours = Math.max(0, totalHours - doneHours);
          var totalWeeks = remHours > 0 ? Math.ceil(remHours / hoursPerWeek) : 0;
          var readyDate = new Date();
          readyDate.setDate(readyDate.getDate() + totalWeeks * 7);
          var progressPct = allSteps.length > 0 ? Math.round((doneSteps.length / allSteps.length) * 100) : 100;

          kpisEl.innerHTML =
            '<div class="roadmap-kpi"><span class="text-muted">Mevcut Uyum</span><strong>%' + esc(staj.uyum_yuzdesi) + '</strong></div>' +
            '<div class="roadmap-kpi"><span class="text-muted">Kalan Çalışma</span><strong>' + esc(remHours) + ' saat</strong></div>' +
            '<div class="roadmap-kpi"><span class="text-muted">Tahmini Süre</span><strong>' + (totalWeeks === 0 ? 'Hazırsın' : totalWeeks + ' hafta') + '</strong></div>' +
            '<div class="roadmap-kpi"><span class="text-muted">Plan İlerlemesi</span><strong>%' + esc(progressPct) + ' (' + doneSteps.length + '/' + allSteps.length + ')</strong></div>';

          if (staj.son_basvuru_tarihi && totalWeeks > 0) {
            var deadline = new Date(staj.son_basvuru_tarihi + 'T23:59:59');
            if (readyDate > deadline) {
              alertEl.innerHTML = '<div class="notice notice-warn" style="margin-bottom:16px;">Tahmini hazır olma tarihi (' + esc(formatDateTr(readyDate)) + '), ilanın son başvuru tarihinden (' + esc(formatDateTr(deadline)) + ') sonraya denk geliyor. Haftalık çalışma süresini artırmayı veya önce zorunlu şartlara odaklanmayı dene.</div>';
            } else {
              alertEl.innerHTML = '<div class="notice notice-success" style="margin-bottom:16px;">Bu tempoyla tahmini hazır olma tarihin ' + esc(formatDateTr(readyDate)) + ' — son başvuru tarihinden (' + esc(formatDateTr(deadline)) + ') önce yetişiyor.</div>';
            }
          } else {
            alertEl.innerHTML = '';
          }

          if (allSteps.length === 0) {
            timelineEl.innerHTML = '<div class="notice notice-success">Bu ilanın tüm yetkinlik şartlarını şimdiden karşılıyorsun. Doğrudan <a href="/stajlar/' + esc(staj.staj_id) + '">ilan detayına gidip başvurabilir</a> veya <a href="/mulakat-kocu">Mülakat Stüdyosu</a> ile teknik pratik yapabilirsin.</div>';
            return;
          }

          var weeks = [];
          var currentWeek = { num: 1, used: 0, items: [] };
          allSteps.forEach(function (step) {
            if (currentWeek.used > 0 && currentWeek.used + step.hours > hoursPerWeek) {
              weeks.push(currentWeek);
              currentWeek = { num: currentWeek.num + 1, used: 0, items: [] };
            }
            currentWeek.items.push(step);
            currentWeek.used += step.hours;
          });
          if (currentWeek.items.length > 0) weeks.push(currentWeek);

          timelineEl.innerHTML = weeks.map(function (w) {
            var wDone = w.items.filter(function (it) { return Boolean(checks[it.id]); }).length;
            return '<div class="roadmap-week">' +
              '<div class="roadmap-week-head">' +
                '<div><strong>Hafta ' + w.num + '</strong> <span class="text-muted">· ' + w.used + ' saat</span></div>' +
                '<span class="tag">' + wDone + '/' + w.items.length + ' tamamlandı</span>' +
              '</div>' +
              '<div class="roadmap-week-list">' +
                w.items.map(function (it) {
                  var checked = Boolean(checks[it.id]);
                  return '<label class="roadmap-task' + (checked ? ' done' : '') + '">' +
                    '<input type="checkbox" data-step-id="' + esc(it.id) + '" ' + (checked ? 'checked' : '') + ' />' +
                    '<div class="roadmap-task-body">' +
                      '<div class="roadmap-task-top">' +
                        '<strong>' + esc(it.skill) + '</strong>' +
                        '<span class="tag">' + it.fromLvl + ' → ' + it.toLvl + '</span>' +
                        '<span class="tag ' + (it.zorunlu ? 'tag-req' : '') + '">' + (it.zorunlu ? 'Zorunlu' : 'Tercih') + '</span>' +
                        '<span class="text-muted" style="font-size:12px;">' + it.hours + ' sa</span>' +
                      '</div>' +
                      '<div class="text-muted" style="font-size:12.5px;">' + esc(it.task) + '</div>' +
                    '</div>' +
                  '</label>';
                }).join('') +
              '</div>' +
            '</div>';
          }).join('');

          timelineEl.querySelectorAll('input[data-step-id]').forEach(function (cb) {
            cb.addEventListener('change', function () {
              var map = loadChecks(staj.staj_id);
              map[cb.getAttribute('data-step-id')] = cb.checked;
              saveChecks(staj.staj_id, map);
              render();
            });
          });
        }

        stajSel.addEventListener('change', render);
        hoursEl.addEventListener('input', render);
        render();
      })();
    </script>`
    }
  `;

  return renderLayout({ title: 'Öğrenme Planı', activeNav: 'ogrenme-plani', content, user });
}

export function renderInterviewCoachPage({ data, user }) {
  const payload = safeJson({
    internships: data.internships,
  });

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Mülakat Hazırlık Stüdyosu</h1>
        <p class="page-sub">Hedef staj ilanının yetkinlik şartlarına ve kendi eksiklerine göre özelleştirilmiş süreli teknik mülakat provası yap.</p>
      </div>
    </div>

    ${
      data.internships.length === 0
        ? `<div class="notice notice-info">Mülakat provası için yetkinlik şartı tanımlanmış ilan bulunamadı.</div>`
        : `
    <div class="creative-controls">
      <div class="creative-control-group" style="flex:1;min-width:260px;">
        <label for="ic-staj" class="form-label">Prova Yapılacak Staj İlanı</label>
        <select id="ic-staj" class="form-control">
          ${data.internships
            .map(
              (st) =>
                `<option value="${escapeHtml(st.staj_id)}">${escapeHtml(st.baslik)} — ${escapeHtml(st.firma_ad)} (%${escapeHtml(st.uyum_yuzdesi)} uyum)</option>`
            )
            .join('')}
        </select>
      </div>
      <div class="creative-control-group" style="align-self:flex-end;">
        <button type="button" id="ic-start" class="btn btn-primary">Provayı Başlat</button>
      </div>
    </div>

    <div id="ic-stage" class="coach-stage"></div>

    <script>
      (function () {
        var DATA = ${payload};
        var stajSel = document.getElementById('ic-staj');
        var startBtn = document.getElementById('ic-start');
        var stage = document.getElementById('ic-stage');

        var BANK = {
          'python': [
            { q: 'Python list comprehension ile generator expression arasındaki bellek ve performans farkı nedir?', hint: 'List comprehension tüm elemanları bellekte oluşturur; generator ise lazy evaluation ile tek tek üretir, büyük veri akışlarında bellek tasarrufu sağlar.' },
            { q: 'Bir Python uygulamasında bağımlılık çakışmalarını önlemek için nasıl bir çalışma ortamı kurarsın?', hint: 'venv veya conda ile izole sanal ortam, sabitlenmiş requirements.txt / pyproject.toml kullanımı.' },
          ],
          'sql': [
            { q: 'INNER JOIN ile LEFT JOIN arasındaki temel fark nedir? Hangi durumda LEFT JOIN tercih edilir?', hint: 'INNER JOIN yalnızca eşleşen satırları döner; LEFT JOIN sol tablodaki tüm kayıtları korur ve eşleşmeyen sağ sütunları NULL getirir.' },
            { q: 'Yavaş çalışan bir SELECT sorgusunu hızlandırmak için hangi adımları izlersin?', hint: 'EXPLAIN ANALYZE ile sorgu planını inceleme, WHERE/JOIN sütunlarına uygun indeks ekleme, gereksiz SELECT * kullanımını kaldırma.' },
          ],
          'postgresql': [
            { q: 'PostgreSQL içinde FOREIGN KEY kısıtında ON DELETE RESTRICT ile ON DELETE CASCADE farkı nedir?', hint: 'RESTRICT bağlı alt kayıt varsa silmeyi engeller; CASCADE ana kayıt silinince bağlı alt kayıtları da otomatik siler.' },
            { q: 'Transaction (BEGIN / COMMIT / ROLLBACK) neden kritik bir veritabanı mekanizmasıdır?', hint: 'ACID ilkeleri gereği birden çok adımdan oluşan işlemlerin ya tamamen gerçekleşmesini ya da hata anında geri alınmasını garanti eder.' },
          ],
          'javascript': [
            { q: 'JavaScript event loop mekanizmasında Promise (microtask) ile setTimeout (macrotask) hangi sırayla çalışır?', hint: 'Call stack boşaldığında önce microtask kuyruğu (Promise.then) tamamen boşaltılır, ardından macrotask kuyruğundaki setTimeout çalıştırılır.' },
            { q: 'async/await kullanırken birden fazla bağımsız API isteğini paralel çalıştırmak için ne yaparsın?', hint: 'Tek tek await etmek yerine Promise.all([...]) kullanarak toplam bekleme süresini en uzun isteğe indirirsin.' },
          ],
          'react': [
            { q: 'React bileşenlerinde key prop neden liste elemanlarında benzersiz bir kimlik olmalıdır?', hint: 'Reconciliation sırasında hangi öğenin eklendiğini, taşındığını veya silindiğini doğru eşleştirmek ve state kaymasını önlemek için.' },
          ],
          'docker': [
            { q: 'Docker imajı (image) ile konteyner (container) arasındaki fark nedir?', hint: 'Image salt okunur şablondur; container bu imajdan türetilen, çalışan ve yazılabilir katmana sahip canlı örnektir.' },
          ],
          'git': [
            { q: 'Bir ekipte çalışırken git merge ile git rebase arasındaki farkı nasıl açıklarsın?', hint: 'Merge iki dalı yeni bir birleştirme commit ile birleştirir ve geçmişi korur; rebase commitleri hedef dalın ucuna yeniden uygulayarak doğrusal geçmiş üretir.' },
          ],
          'java': [
            { q: 'Java dilinde interface ile abstract class ne zaman birbirine tercih edilir?', hint: 'Ortak davranış sözleşmesi ve çoklu kalıtım gerektiğinde interface; ortak durum (field) ve kısmi gövde paylaşımı gerektiğinde abstract class seçilir.' },
          ],
          'node.js': [
            { q: 'Node.js tek iş parçacıklı (single-threaded) olmasına rağmen yüksek eşzamanlı I/O isteklerini nasıl karşılar?', hint: 'Non-blocking I/O ve libuv olay döngüsü sayesinde dosya/ağ beklemeleri ana iş parçacığını bloklamadan arka planda yönetilir.' },
          ],
        };

        var deck = [];
        var idx = 0;
        var scores = [];
        var secondsLeft = 90;
        var timerId = null;
        var timerRunning = false;

        function esc(s) {
          return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }

        function stopTimer() {
          if (timerId) { clearInterval(timerId); timerId = null; }
          timerRunning = false;
        }

        function buildDeck(staj) {
          var ordered = staj.skills.slice().sort(function (a, b) {
            if ((a.fark > 0) !== (b.fark > 0)) return a.fark > 0 ? -1 : 1;
            if (a.zorunlu !== b.zorunlu) return a.zorunlu ? -1 : 1;
            return b.min_seviye - a.min_seviye;
          });
          var list = [];
          ordered.forEach(function (sk) {
            var key = sk.yetkinlik_ad.toLowerCase();
            var pool = BANK[key];
            if (!pool) {
              Object.keys(BANK).forEach(function (k) {
                if (!pool && key.indexOf(k) !== -1) pool = BANK[k];
              });
            }
            var item = pool
              ? pool[list.length % pool.length]
              : {
                  q: sk.yetkinlik_ad + ' alanında ' + sk.min_seviye + '/5 seviyesinde beklenen bir projede karşılaştığın veya karşılaşabileceğin en kritik teknik zorluk nedir ve nasıl çözersin?',
                  hint: 'Somut bir senaryo, seçtiğin araç/yöntemin gerekçesi ve sonucu nasıl ölçtüğünü (STAR yöntemiyle) anlat.',
                };
            list.push({
              skill: sk.yetkinlik_ad,
              kategori: sk.kategori,
              kritik: sk.fark > 0,
              zorunlu: sk.zorunlu,
              mevcut: sk.ogrenci_seviye,
              hedef: sk.min_seviye,
              q: item.q,
              hint: item.hint,
            });
          });
          return list;
        }

        function renderIntro() {
          stopTimer();
          var staj = DATA.internships.find(function (s) { return s.staj_id === Number(stajSel.value); }) || DATA.internships[0];
          if (!staj) return;
          var preview = buildDeck(staj);
          var kritikCount = preview.filter(function (p) { return p.kritik; }).length;
          stage.innerHTML =
            '<div class="coach-card">' +
              '<div class="coach-card-head">' +
                '<div><strong>' + esc(staj.baslik) + '</strong> <span class="text-muted">· ' + esc(staj.firma_ad) + '</span></div>' +
                '<span class="tag">' + preview.length + ' soru</span>' +
              '</div>' +
              '<p class="text-muted" style="margin:8px 0 14px;font-size:13.5px;">Bu provada ilanın gerçek yetkinlik şartlarından üretilen <strong>' + preview.length + '</strong> teknik soru var. Bunların <strong>' + kritikCount + '</strong> tanesi seviye eksiğin olan kritik odak alanlarından seçildi.</p>' +
              '<div class="coach-tags">' +
                preview.map(function (p) {
                  return '<span class="tag ' + (p.kritik ? 'tag-req' : '') + '">' + esc(p.skill) + ' (' + p.mevcut + '/' + p.hedef + ')</span>';
                }).join('') +
              '</div>' +
            '</div>';
        }

        function renderQuestion() {
          stopTimer();
          var q = deck[idx];
          secondsLeft = 90;
          stage.innerHTML =
            '<div class="coach-card">' +
              '<div class="coach-card-head">' +
                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                  '<span class="tag">Soru ' + (idx + 1) + ' / ' + deck.length + '</span>' +
                  '<strong>' + esc(q.skill) + '</strong>' +
                  '<span class="tag ' + (q.kritik ? 'tag-req' : '') + '">' + (q.kritik ? 'Kritik Odak (' + q.mevcut + '/' + q.hedef + ')' : 'Güçlü Alan (' + q.mevcut + '/' + q.hedef + ')') + '</span>' +
                '</div>' +
                '<div class="coach-timer">' +
                  '<span id="ic-time">01:30</span>' +
                  '<button type="button" id="ic-toggle-timer" class="btn btn-secondary btn-sm">Duraklat</button>' +
                '</div>' +
              '</div>' +
              '<div class="coach-question">' + esc(q.q) + '</div>' +
              '<div style="margin:14px 0;">' +
                '<button type="button" id="ic-show-hint" class="btn btn-secondary btn-sm">Beklenen Cevap İpucunu Göster</button>' +
                '<div id="ic-hint" class="coach-hint" style="display:none;">' + esc(q.hint) + '</div>' +
              '</div>' +
              '<div class="coach-rate">' +
                '<span class="text-muted" style="font-size:12.5px;">Bu soruyu nasıl yanıtladın?</span>' +
                '<div class="coach-rate-btns">' +
                  '<button type="button" class="btn btn-secondary btn-sm" data-rate="0">Zorlandım</button>' +
                  '<button type="button" class="btn btn-secondary btn-sm" data-rate="50">Kısmen Hazırım</button>' +
                  '<button type="button" class="btn btn-primary btn-sm" data-rate="100">Net Yanıtladım</button>' +
                '</div>' +
              '</div>' +
            '</div>';

          var timeEl = document.getElementById('ic-time');
          var tBtn = document.getElementById('ic-toggle-timer');
          var hintBtn = document.getElementById('ic-show-hint');
          var hintBox = document.getElementById('ic-hint');

          function fmt(sec) {
            var m = Math.floor(sec / 60);
            var s = sec % 60;
            return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
          }

          function tick() {
            if (secondsLeft > 0) {
              secondsLeft--;
              timeEl.textContent = fmt(secondsLeft);
            } else {
              stopTimer();
              timeEl.textContent = 'Süre doldu';
              tBtn.textContent = 'Bitti';
            }
          }

          timerRunning = true;
          timerId = setInterval(tick, 1000);

          tBtn.addEventListener('click', function () {
            if (secondsLeft <= 0) return;
            if (timerRunning) {
              stopTimer();
              tBtn.textContent = 'Devam Et';
            } else {
              timerRunning = true;
              timerId = setInterval(tick, 1000);
              tBtn.textContent = 'Duraklat';
            }
          });

          hintBtn.addEventListener('click', function () {
            var open = hintBox.style.display === 'block';
            hintBox.style.display = open ? 'none' : 'block';
            hintBtn.textContent = open ? 'Beklenen Cevap İpucunu Göster' : 'İpucunu Gizle';
          });

          stage.querySelectorAll('[data-rate]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              scores.push({ item: q, score: Number(btn.getAttribute('data-rate')) });
              idx++;
              if (idx < deck.length) renderQuestion();
              else renderSummary();
            });
          });
        }

        function renderSummary() {
          stopTimer();
          var avg = scores.length > 0 ? Math.round(scores.reduce(function (s, x) { return s + x.score; }, 0) / scores.length) : 0;
          var pctClass = avg >= 75 ? 'pct-high' : avg >= 45 ? 'pct-mid' : 'pct-low';
          stage.innerHTML =
            '<div class="coach-card">' +
              '<div class="coach-card-head">' +
                '<div><strong>Mülakat Provası Tamamlandı</strong></div>' +
                '<span class="pct-badge ' + pctClass + '">Hazırlık Skoru: %' + avg + '</span>' +
              '</div>' +
              '<div class="table-wrap" style="margin-top:14px;">' +
                '<table>' +
                  '<thead><tr><th>Yetkinlik</th><th>Durum</th><th>Öz Değerlendirme</th></tr></thead>' +
                  '<tbody>' +
                    scores.map(function (s) {
                      var label = s.score === 100 ? 'Hazır' : s.score === 50 ? 'Geliştirilmeli' : 'Tekrar Gerekli';
                      var cls = s.score === 100 ? 'pct-high' : s.score === 50 ? 'pct-mid' : 'pct-low';
                      return '<tr><td><strong>' + esc(s.item.skill) + '</strong></td><td>' + (s.item.kritik ? 'Kritik odak' : 'Güçlü alan') + '</td><td><span class="pct-badge ' + cls + '">' + label + '</span></td></tr>';
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>' +
              '<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">' +
                '<button type="button" id="ic-retry" class="btn btn-primary btn-sm">Tekrar Başlat</button>' +
                '<a href="/ogrenme-plani" class="btn btn-secondary btn-sm">Öğrenme Planına Git</a>' +
              '</div>' +
            '</div>';
          document.getElementById('ic-retry').addEventListener('click', startSession);
        }

        function startSession() {
          var staj = DATA.internships.find(function (s) { return s.staj_id === Number(stajSel.value); }) || DATA.internships[0];
          if (!staj) return;
          deck = buildDeck(staj);
          idx = 0;
          scores = [];
          renderQuestion();
        }

        stajSel.addEventListener('change', renderIntro);
        startBtn.addEventListener('click', startSession);
        renderIntro();
      })();
    </script>`
    }
  `;

  return renderLayout({ title: 'Mülakat Stüdyosu', activeNav: 'mulakat-kocu', content, user });
}

export function renderRadarPage({ data, user }) {
  const rol = user?.rol || '';
  const payload = safeJson({ rol, ...data });

  const ownStajlar = rol === 'firma' ? data.stajlar.filter((s) => s.isOwn) : data.stajlar;
  const sub =
    rol === 'firma'
      ? 'Kendi staj ilanlarının istediği yetkinlik profilini sektör ortalamalarıyla interaktif radar grafiği üzerinde karşılaştır.'
      : rol === 'danisman'
        ? 'Danışmanı olduğun öğrencilerin yetkinlik profilini hedef sektör ortalaması veya belirli bir staj ilanıyla radar grafiği üzerinde kıyasla.'
        : 'Kendi yetkinlik profilini sektör ortalamaları veya hedeflediğin bir staj ilanıyla çok eksenli radar grafiği üzerinde karşılaştır.';

  const content = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Yetkinlik Radarı</h1>
        <p class="page-sub">${sub}</p>
      </div>
    </div>

    <div class="creative-controls">
      ${
        rol === 'danisman'
          ? `<div class="creative-control-group" style="min-width:210px;">
               <label for="rad-left" class="form-label">Öğrenci (Yeşil Alan)</label>
               <select id="rad-left" class="form-control">
                 ${data.ogrenciler.map((o) => `<option value="${escapeHtml(o.ogrenci_id)}">${escapeHtml(o.ad_soyad)}</option>`).join('')}
               </select>
             </div>`
          : rol === 'firma'
            ? `<div class="creative-control-group" style="min-width:220px;">
                 <label for="rad-left" class="form-label">Firma İlanı (Yeşil Alan)</label>
                 <select id="rad-left" class="form-control">
                   ${ownStajlar.map((s) => `<option value="${escapeHtml(s.staj_id)}">${escapeHtml(s.baslik)}</option>`).join('')}
                 </select>
               </div>`
            : ''
      }
      <div class="creative-control-group" style="min-width:190px;">
        <label for="rad-mode" class="form-label">Karşılaştırma Hedefi</label>
        <select id="rad-mode" class="form-control">
          <option value="sektor">Sektör Ortalaması</option>
          ${rol !== 'firma' ? '<option value="staj">Staj İlanı</option>' : ''}
        </select>
      </div>
      <div class="creative-control-group" style="flex:1;min-width:220px;">
        <label for="rad-right" class="form-label">Hedef Seçimi (Turuncu Alan)</label>
        <select id="rad-right" class="form-control"></select>
      </div>
    </div>

    <div class="radar-layout">
      <div class="radar-canvas-card">
        <div class="radar-legend">
          <span><i class="radar-dot" style="background:#16a34a;"></i> <span id="rad-leg-left">Profil</span></span>
          <span><i class="radar-dot" style="background:#d97706;"></i> <span id="rad-leg-right">Hedef</span></span>
        </div>
        <div id="rad-svg-wrap" class="radar-svg-wrap"></div>
      </div>
      <div class="radar-side" id="rad-insights"></div>
    </div>

    <script>
      (function () {
        var DATA = ${payload};
        var leftSel = document.getElementById('rad-left');
        var modeSel = document.getElementById('rad-mode');
        var rightSel = document.getElementById('rad-right');
        var svgWrap = document.getElementById('rad-svg-wrap');
        var insightsEl = document.getElementById('rad-insights');
        var legLeft = document.getElementById('rad-leg-left');
        var legRight = document.getElementById('rad-leg-right');

        function esc(s) {
          return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }

        function populateRight() {
          var mode = modeSel.value;
          var list = mode === 'sektor' ? DATA.sektorler : DATA.stajlar;
          rightSel.innerHTML = list.map(function (it) {
            var id = mode === 'sektor' ? it.sektor_id : it.staj_id;
            var label = mode === 'sektor' ? it.ad + ' (' + it.skills.length + ' yetkinlik)' : it.baslik + ' — ' + it.firma_ad;
            return '<option value="' + id + '">' + esc(label) + '</option>';
          }).join('');
        }

        function renderRadar() {
          var mode = modeSel.value;
          var rightId = Number(rightSel.value);
          var rightObj = (mode === 'sektor' ? DATA.sektorler : DATA.stajlar).find(function (x) {
            return (mode === 'sektor' ? x.sektor_id : x.staj_id) === rightId;
          });

          var leftObj = null;
          var leftLabel = '';
          if (DATA.rol === 'ogrenci') {
            leftObj = DATA.ogrenciler[0];
            leftLabel = leftObj ? leftObj.ad_soyad : 'Profilim';
          } else if (DATA.rol === 'danisman') {
            leftObj = DATA.ogrenciler.find(function (o) { return o.ogrenci_id === Number(leftSel && leftSel.value); }) || DATA.ogrenciler[0];
            leftLabel = leftObj ? leftObj.ad_soyad : 'Öğrenci';
          } else {
            var own = DATA.stajlar.filter(function (s) { return s.isOwn; });
            leftObj = own.find(function (s) { return s.staj_id === Number(leftSel && leftSel.value); }) || own[0];
            leftLabel = leftObj ? leftObj.baslik : 'İlanım';
          }

          if (!leftObj || !rightObj) {
            svgWrap.innerHTML = '<div class="empty-state">Radar çizmek için yeterli yetkinlik verisi bulunamadı.</div>';
            insightsEl.innerHTML = '';
            return;
          }

          var rightLabel = mode === 'sektor' ? rightObj.ad + ' Ortalaması' : rightObj.baslik;
          legLeft.textContent = leftLabel;
          legRight.textContent = rightLabel;

          var axes = rightObj.skills.slice(0, 8);
          var leftMap = {};
          leftObj.skills.forEach(function (s) { leftMap[s.yetkinlik_id] = s.seviye; });

          var n = axes.length;
          var cx = 210, cy = 200, maxR = 135;
          function pt(i, val) {
            var angle = (Math.PI * 2 * i) / n - Math.PI / 2;
            var r = (Math.min(5, Math.max(0, val)) / 5) * maxR;
            return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
          }

          var gridSvg = '';
          for (var ring = 1; ring <= 5; ring++) {
            var pts = [];
            for (var i = 0; i < n; i++) {
              var p = pt(i, ring);
              pts.push(p.x.toFixed(1) + ',' + p.y.toFixed(1));
            }
            gridSvg += '<polygon points="' + pts.join(' ') + '" fill="none" stroke="var(--line)" stroke-width="1" />';
          }

          var axisSvg = '';
          var leftPts = [];
          var rightPts = [];
          var dotsSvg = '';

          axes.forEach(function (ax, i) {
            var end = pt(i, 5);
            axisSvg += '<line x1="' + cx + '" y1="' + cy + '" x2="' + end.x.toFixed(1) + '" y2="' + end.y.toFixed(1) + '" stroke="var(--line)" stroke-width="1" />';
            var lbl = pt(i, 5.85);
            var anchor = lbl.x < cx - 12 ? 'end' : lbl.x > cx + 12 ? 'start' : 'middle';
            axisSvg += '<text x="' + lbl.x.toFixed(1) + '" y="' + (lbl.y + 4).toFixed(1) + '" text-anchor="' + anchor + '" class="radar-label">' + esc(ax.ad) + '</text>';

            var lv = Number(leftMap[ax.yetkinlik_id] || 0);
            var rv = Number(ax.seviye || 0);
            var lp = pt(i, lv);
            var rp = pt(i, rv);
            leftPts.push(lp.x.toFixed(1) + ',' + lp.y.toFixed(1));
            rightPts.push(rp.x.toFixed(1) + ',' + rp.y.toFixed(1));

            dotsSvg += '<circle cx="' + rp.x.toFixed(1) + '" cy="' + rp.y.toFixed(1) + '" r="4" fill="#d97706"><title>' + esc(ax.ad) + ' — Hedef: ' + rv.toFixed(1) + '/5</title></circle>';
            dotsSvg += '<circle cx="' + lp.x.toFixed(1) + '" cy="' + lp.y.toFixed(1) + '" r="4.5" fill="#16a34a"><title>' + esc(ax.ad) + ' — ' + esc(leftLabel) + ': ' + lv.toFixed(1) + '/5</title></circle>';
          });

          svgWrap.innerHTML =
            '<svg viewBox="0 0 420 400" class="radar-svg" role="img" aria-label="Yetkinlik Radar Grafiği">' +
              gridSvg +
              axisSvg +
              '<polygon points="' + rightPts.join(' ') + '" fill="rgba(217,119,6,0.16)" stroke="#d97706" stroke-width="2" />' +
              '<polygon points="' + leftPts.join(' ') + '" fill="rgba(22,163,74,0.22)" stroke="#16a34a" stroke-width="2.2" />' +
              dotsSvg +
            '</svg>';

          var rows = axes.map(function (ax) {
            var lv = Number(leftMap[ax.yetkinlik_id] || 0);
            var rv = Number(ax.seviye || 0);
            var diff = Number((lv - rv).toFixed(1));
            return { ad: ax.ad, lv: lv, rv: rv, diff: diff };
          });
          var strongest = rows.slice().sort(function (a, b) { return b.diff - a.diff; })[0];
          var biggestGap = rows.slice().sort(function (a, b) { return a.diff - b.diff; })[0];

          insightsEl.innerHTML =
            '<div class="radar-insight-box">' +
              '<div class="text-muted" style="font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;">En Güçlü Eksen</div>' +
              '<div style="font-weight:600;margin-top:3px;">' + esc(strongest.ad) + ' (' + strongest.lv.toFixed(1) + ' / ' + strongest.rv.toFixed(1) + ')</div>' +
            '</div>' +
            '<div class="radar-insight-box">' +
              '<div class="text-muted" style="font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;">En Büyük Gelişim Alanı</div>' +
              '<div style="font-weight:600;margin-top:3px;">' + esc(biggestGap.ad) + ' (' + biggestGap.lv.toFixed(1) + ' / ' + biggestGap.rv.toFixed(1) + ')</div>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table>' +
                '<thead><tr><th>Yetkinlik</th><th>Profil</th><th>Hedef</th><th>Fark</th></tr></thead>' +
                '<tbody>' +
                  rows.map(function (r) {
                    var cls = r.diff >= 0 ? 'pct-high' : r.diff >= -1 ? 'pct-mid' : 'pct-low';
                    var sign = r.diff > 0 ? '+' : '';
                    return '<tr><td><strong>' + esc(r.ad) + '</strong></td><td>' + r.lv.toFixed(1) + '</td><td>' + r.rv.toFixed(1) + '</td><td><span class="pct-badge ' + cls + '">' + sign + r.diff.toFixed(1) + '</span></td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>';
        }

        populateRight();
        if (leftSel) leftSel.addEventListener('change', renderRadar);
        modeSel.addEventListener('change', function () { populateRight(); renderRadar(); });
        rightSel.addEventListener('change', renderRadar);
        renderRadar();
      })();
    </script>
  `;

  return renderLayout({ title: 'Yetkinlik Radarı', activeNav: 'radar', content, user });
}

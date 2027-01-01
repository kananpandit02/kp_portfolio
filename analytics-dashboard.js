(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const NS = 'http://www.w3.org/2000/svg';

  const savedTheme = (() => { try { return localStorage.getItem('kp-verse-theme'); } catch { return ''; } })();
  root.dataset.kpTheme = savedTheme === 'dark' ? 'dark' : 'light';
  const toggleTheme = () => {
    root.dataset.kpTheme = root.dataset.kpTheme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('kp-verse-theme', root.dataset.kpTheme); } catch {}
    if (report) renderDailyChart(report.daily || []);
  };
  $('ka-theme')?.addEventListener('click', toggleTheme);
  $('ka-auth-theme')?.addEventListener('click', toggleTheme);

  let authMode = 'none'; // 'none' | 'neon-auth' | 'token'
  let token = '';
  let report = null;
  let activeTab = 'visitors';
  let pending = false;
  let requestVersion = 0;
  let dailyView = 'chart';
  const cache = { messages: [], enquiries: [], waitlist: [], rag: [], kai: [], kaiModes: [] };
  const filters = { messages: 'all', enquiries: 'all' };
  const searches = { messages: '', enquiries: '', waitlist: '', rag: '' };

  const VIEW_TITLES = {
    visitors: 'Overview',
    messages: 'Contact Messages',
    enquiries: 'Enquiries',
    waitlist: 'Product Waitlist',
    kai: 'KAI Health',
    announcements: 'Announcements',
    greetings: 'Festivals & Greetings',
    notices: 'Daily Notices',
    controls: 'Site Controls',
    rag: 'RAG Knowledge'
  };
  const PAGE_LABELS = { index: 'Home', 'case-studies': 'Applied Work' };
  const MESSAGE_STATUSES = ['new', 'read', 'replied', 'archived'];
  const ENQUIRY_STATUSES = ['new', 'replied', 'won', 'closed'];
  const MODE_LABELS = { personal: 'ASK KAI', recruitment: 'Recruitment', business: 'Business', research: 'Research', auto: 'Auto' };

  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = String(text);
    if (cls) node.className = cls;
    return node;
  };
  const svgEl = (tag, attrs = {}) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  };
  const fmt = n => (Number.isSafeInteger(n) && n >= 0 ? n.toLocaleString('en-IN') : '—');
  const pct = (part, total) => (total > 0 ? Math.round((part / total) * 100) : 0);
  const fmtDate = v => {
    const d = new Date(v);
    return Number.isFinite(d.getTime())
      ? d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
      : '';
  };

  function toast(msg, isError = false) {
    const wrap = $('ka-toasts');
    if (!wrap) return;
    const item = el('div', msg, isError ? 'ka-toast is-err' : 'ka-toast');
    wrap.append(item);
    setTimeout(() => item.remove(), 3000);
  }

  function setStatus(msg, tone) {
    const n = $('ka-status');
    if (!n) return;
    n.textContent = msg;
    if (tone) n.dataset.tone = tone;
    else delete n.dataset.tone;
  }

  function setBadge(id, value) {
    const b = $(id);
    if (!b) return;
    if (Number.isSafeInteger(value) && value > 0) {
      b.textContent = String(value);
      b.hidden = false;
    } else b.hidden = true;
  }

  function authHeaders() {
    const h = { 'Content-Type': 'application/json' };
    if (authMode === 'token' && token) h.Authorization = 'Bearer ' + token;
    return h;
  }

  async function apiFetch(url, options = {}) {
    return fetch(url, {
      credentials: 'same-origin',
      ...options,
      headers: { ...authHeaders(), ...(options.headers || {}) }
    });
  }

  // Confirm delete dialog
  let confirmResolver = null;
  const confirmDialog = $('ka-confirm-dialog');
  $('ka-confirm-cancel')?.addEventListener('click', () => { confirmDialog?.close(); confirmResolver?.(false); });
  $('ka-confirm-ok')?.addEventListener('click', () => { confirmDialog?.close(); confirmResolver?.(true); });
  function confirmDelete(label) {
    if (!confirmDialog || typeof confirmDialog.showModal !== 'function') {
      return Promise.resolve(window.confirm(`Delete ${label}?`));
    }
    $('ka-confirm-title').textContent = `Delete ${label}?`;
    return new Promise(resolve => {
      confirmResolver = resolve;
      confirmDialog.showModal();
    });
  }

  // Health Pill
  async function loadHealth() {
    const pill = $('ka-health-pill'), text = $('ka-health-text');
    if (!pill || !text) return;
    try {
      const r = await fetch('/api/health', { cache: 'no-store' });
      const d = await r.json().catch(() => null);
      if (d?.ok) {
        const docs = d.checks?.pgvector?.documents ?? 0;
        const ms = d.checks?.neon?.latencyMs;
        text.textContent = `Neon ok · ${docs} chunks${Number.isFinite(ms) ? ` · ${ms}ms` : ''}`;
        pill.classList.add('is-ok');
      } else {
        text.textContent = 'Backend degraded';
        pill.classList.remove('is-ok');
      }
    } catch {
      text.textContent = 'Health unavailable';
      pill.classList.remove('is-ok');
    }
  }

  // Password visibility toggle
  document.querySelectorAll('[data-toggle-pw]').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = $(btn.dataset.togglePw);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Hide' : 'Show';
    });
  });

  // Auth mode tabs
  document.querySelectorAll('[data-auth-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.authMode;
      document.querySelectorAll('[data-auth-mode]').forEach(b => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      $('ka-login-password').hidden = mode !== 'password';
      $('ka-login').hidden = mode !== 'token';
      if ($('ka-forgot-form')) $('ka-forgot-form').hidden = true;
      if ($('ka-reset-form')) $('ka-reset-form').hidden = true;
      setStatus('');
    });
  });

  // Sparkline SVG
  function sparkline(values, color) {
    const svg = svgEl('svg', { viewBox: '0 0 120 28', class: 'ka-spark', 'aria-hidden': 'true' });
    const pts = values.slice(-14);
    if (pts.length < 2) return svg;
    const max = Math.max(1, ...pts);
    const coords = pts.map((v, i) => [
      (i / (pts.length - 1)) * 118 + 1,
      25 - (v / max) * 21
    ]);
    const lineD = coords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const areaD = `${lineD} L119 27 L1 27 Z`;
    svg.append(
      svgEl('path', { d: areaD, fill: color, opacity: '0.16' }),
      svgEl('path', { d: lineD, fill: 'none', stroke: color, 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    );
    return svg;
  }

  // Dual-series Area + Line Chart
  function renderDailyChart(daily) {
    const box = $('ka-daily-chart');
    if (!box) return;
    box.replaceChildren();
    if (!daily.length) {
      box.append(el('p', 'No tracked activity in this period yet.', 'ka-empty'));
      return;
    }
    const W = 680, H = 225, PL = 36, PR = 14, PT = 16, PB = 30;
    const cw = W - PL - PR, ch = H - PT - PB;
    const max = Math.max(4, ...daily.map(d => Math.max(d.views || 0, d.visitors || 0)));
    const xAt = i => PL + (daily.length === 1 ? cw / 2 : (i / (daily.length - 1)) * cw);
    const yAt = v => PT + ch - (v / max) * ch;

    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ka-chart-svg', role: 'img', 'aria-label': 'Daily visitors and page views chart' });
    const defs = svgEl('defs');
    const gViews = svgEl('linearGradient', { id: 'kaGradV', x1: '0', y1: '0', x2: '0', y2: '1' });
    gViews.append(svgEl('stop', { offset: '0%', 'stop-color': '#7c3aed', 'stop-opacity': '0.32' }), svgEl('stop', { offset: '100%', 'stop-color': '#7c3aed', 'stop-opacity': '0.02' }));
    const gVis = svgEl('linearGradient', { id: 'kaGradU', x1: '0', y1: '0', x2: '0', y2: '1' });
    gVis.append(svgEl('stop', { offset: '0%', 'stop-color': '#06b6d4', 'stop-opacity': '0.26' }), svgEl('stop', { offset: '100%', 'stop-color': '#06b6d4', 'stop-opacity': '0.02' }));
    defs.append(gViews, gVis);
    svg.append(defs);

    const gridColor = root.dataset.kpTheme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(24,22,42,0.08)';
    const labelColor = root.dataset.kpTheme === 'dark' ? '#9ca7c7' : '#64607c';
    for (let s = 0; s <= 4; s++) {
      const val = Math.round((max / 4) * s);
      const y = yAt(val);
      svg.append(svgEl('line', { x1: PL, y1: y, x2: W - PR, y2: y, stroke: gridColor, 'stroke-dasharray': s === 0 ? '' : '3 4' }));
      const t = svgEl('text', { x: PL - 6, y: y + 4, 'text-anchor': 'end', fill: labelColor, 'font-size': '10' });
      t.textContent = String(val);
      svg.append(t);
    }

    const mkPath = key => daily.map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)} ${yAt(d[key] || 0).toFixed(1)}`).join(' ');
    const mkArea = key => `${mkPath(key)} L${xAt(daily.length - 1).toFixed(1)} ${PT + ch} L${xAt(0).toFixed(1)} ${PT + ch} Z`;
    const lastIdx = daily.length - 1;
    svg.append(
      svgEl('path', { d: mkArea('views'), fill: 'url(#kaGradV)', class: 'ka-chart-area' }),
      svgEl('path', { d: mkArea('visitors'), fill: 'url(#kaGradU)', class: 'ka-chart-area' }),
      svgEl('path', { d: mkPath('views'), fill: 'none', stroke: '#7c3aed', 'stroke-width': '2.4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: '100', class: 'ka-chart-line' }),
      svgEl('path', { d: mkPath('visitors'), fill: 'none', stroke: '#06b6d4', 'stroke-width': '2.4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: '100', class: 'ka-chart-line' }),
      svgEl('circle', { cx: xAt(lastIdx).toFixed(1), cy: yAt(daily[lastIdx].views || 0).toFixed(1), r: '5', class: 'ka-chart-live-dot' })
    );

    const step = Math.max(1, Math.ceil(daily.length / 6));
    daily.forEach((d, i) => {
      if (i % step === 0 || i === daily.length - 1) {
        const lbl = svgEl('text', { x: xAt(i), y: H - 8, 'text-anchor': 'middle', fill: labelColor, 'font-size': '10' });
        lbl.textContent = String(d.day || '').slice(5);
        svg.append(lbl);
      }
    });

    const tip = el('div', '', 'ka-chart-tooltip');
    tip.hidden = true;
    const marker = svgEl('line', { x1: 0, y1: PT, x2: 0, y2: PT + ch, stroke: '#7c3aed', 'stroke-dasharray': '3 3', opacity: '0' });
    svg.append(marker);

    daily.forEach((d, i) => {
      const hit = svgEl('rect', { x: xAt(i) - (cw / Math.max(1, daily.length)) / 2, y: PT, width: Math.max(10, cw / Math.max(1, daily.length)), height: ch, fill: 'transparent' });
      hit.addEventListener('pointerenter', () => {
        marker.setAttribute('x1', xAt(i));
        marker.setAttribute('x2', xAt(i));
        marker.setAttribute('opacity', '0.7');
        tip.textContent = `${d.day} · ${fmt(d.views)} views · ${fmt(d.visitors)} browsers`;
        tip.style.left = `${(xAt(i) / W) * 100}%`;
        tip.style.top = `${(Math.min(yAt(d.views || 0), yAt(d.visitors || 0)) / H) * 100}%`;
        tip.hidden = false;
      });
      svg.append(hit);
    });
    svg.addEventListener('pointerleave', () => { marker.setAttribute('opacity', '0'); tip.hidden = true; });

    const legend = el('div', undefined, 'ka-chart-legend');
    const l1 = el('span'); l1.innerHTML = '<i class="ka-legend-dot" style="background:#7c3aed"></i>Page views';
    const l2 = el('span'); l2.innerHTML = '<i class="ka-legend-dot" style="background:#06b6d4"></i>Unique browsers';
    legend.append(l1, l2);

    box.append(svg, tip, legend);
  }

  // Device Donut SVG
  function renderDonut(rows) {
    const box = $('ka-devices-donut');
    if (!box) return;
    box.replaceChildren();
    const valid = (rows || []).filter(r => Number.isSafeInteger(r.count) && r.count > 0);
    const total = valid.reduce((a, b) => a + b.count, 0);
    if (!total) return;
    const colors = ['#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];
    const R = 58, C = 2 * Math.PI * R;
    const svg = svgEl('svg', { viewBox: '0 0 150 150', class: 'ka-donut-svg', role: 'img', 'aria-label': 'Device breakdown donut chart' });
    let offset = 0;
    valid.forEach((r, idx) => {
      const len = (r.count / total) * C;
      const seg = svgEl('circle', {
        cx: 75, cy: 75, r: R, fill: 'none',
        class: 'ka-donut-seg',
        stroke: colors[idx % colors.length], 'stroke-width': 18,
        'stroke-dasharray': `${len.toFixed(2)} ${C.toFixed(2)}`,
        'stroke-dashoffset': (-offset).toFixed(2),
        transform: 'rotate(-90 75 75)'
      });
      svg.append(seg);
      offset += len;
    });
    const num = svgEl('text', { x: 75, y: 74, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': '22', 'font-weight': '700' });
    num.textContent = fmt(total);
    const cap = svgEl('text', { x: 75, y: 92, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': '10', opacity: '0.65' });
    cap.textContent = 'visits';
    svg.append(num, cap);
    box.append(svg);
  }

  function renderBars(id, rows) {
    const target = $(id);
    if (!target) return;
    target.replaceChildren();
    const valid = (rows || []).filter(r => typeof r.label === 'string' && Number.isSafeInteger(r.count) && r.count >= 0);
    if (!valid.length) { target.append(el('p', 'No tracked activity in this period.', 'ka-empty')); return; }
    const total = valid.reduce((a, b) => a + b.count, 0);
    const max = Math.max(1, ...valid.map(r => r.count));
    valid.forEach(r => {
      const bar = el('div', undefined, 'ka-bar');
      const row = el('div', undefined, 'ka-bar-row');
      const num = el('span', undefined, 'ka-bar-num');
      num.append(el('strong', fmt(r.count)), el('small', `${pct(r.count, total)}%`));
      row.append(el('span', PAGE_LABELS[r.label] || r.label, 'ka-bar-label'), num);
      const track = el('div', undefined, 'ka-track');
      const fill = el('span');
      fill.style.width = (r.count / max) * 100 + '%';
      track.append(fill);
      bar.append(row, track);
      target.append(bar);
    });
  }

  function renderSplitMeter(id, aLabel, aVal, bLabel, bVal, aCls, bCls) {
    const box = $(id);
    if (!box) return;
    box.replaceChildren();
    const total = aVal + bVal;
    const wrap = el('div', undefined, 'ka-split');
    const track = el('div', undefined, 'ka-split-track');
    const fa = el('div', undefined, aCls); fa.style.width = total ? `${pct(aVal, total)}%` : '0%';
    const fb = el('div', undefined, bCls); fb.style.width = total ? `${100 - pct(aVal, total)}%` : '0%';
    track.append(fa, fb);
    const stats = el('div', undefined, 'ka-split-stats');
    const s1 = el('span'); s1.append(el('strong', `${fmt(aVal)} (${pct(aVal, total)}%)`), document.createTextNode(` ${aLabel}`));
    const s2 = el('span'); s2.append(el('strong', `${fmt(bVal)} (${total ? 100 - pct(aVal, total) : 0}%)`), document.createTextNode(` ${bLabel}`));
    stats.append(s1, s2);
    wrap.append(track, stats);
    box.append(wrap);
  }

  function render(data) {
    const daily = Array.isArray(data.daily) ? data.daily : [];
    const os = data.ownerSummary || {};
    const up = os.kai_up || 0, down = os.kai_down || 0;
    const kaiTotal = up + down;
    const kaiSat = kaiTotal ? `${pct(up, kaiTotal)}%` : '—';

    const kpis = [
      { label: 'Unique browsers', value: fmt(data.totals.visitors), icon: '◎', color: '#06b6d4', spark: daily.map(d => d.visitors || 0) },
      { label: 'Page views', value: fmt(data.totals.views), icon: '◈', color: '#7c3aed', spark: daily.map(d => d.views || 0) },
      { label: 'Business views', value: fmt(data.totals.business), icon: '✦', color: '#2563eb', sub: 'Innovation Hub intent' },
      { label: 'Resume clicks', value: fmt(data.totals.resume), icon: '↓', color: '#059669', sub: 'CV downloads' },
      { label: 'KAI opens', value: fmt(data.totals.kai), icon: '∑', color: '#9333ea', sub: 'Assistant sessions' },
      { label: 'Confirmed enquiries', value: fmt(data.totals.enquiries), icon: '✓', color: '#0891b2', sub: `${fmt(os.new_enquiries || 0)} unread` },
      { label: 'KAI satisfaction', value: kaiSat, icon: '👍', color: '#10b981', sub: `${fmt(up)} up · ${fmt(down)} down` },
      { label: 'Waitlist signups', value: fmt(os.waitlist_count || 0), icon: '★', color: '#d97706', sub: `${fmt(os.new_messages || 0)} unread messages` },
      { label: 'APK downloads', value: '—', icon: '🤖', color: '#059669', sub: 'All KP ToolVerse releases' }
    ];

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const animateNum = (node, rawValue) => {
      const m = String(rawValue || '').match(/^([0-9,]+)(%)?$/);
      if (!m || reducedMotion) { node.textContent = rawValue; return; }
      const target = Number(m[1].replaceAll(',', ''));
      const suffix = m[2] || '';
      if (!Number.isFinite(target) || target === 0) { node.textContent = rawValue; return; }
      const start = performance.now();
      const dur = 620;
      const tick = now => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        node.textContent = Math.round(target * eased).toLocaleString('en-IN') + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    // Populate live GitHub Release APK download count on the APK KPI card + releases panel
    const loadApkReleases = () => {
      const box = $('ka-apk-releases');
      fetch('https://api.github.com/repos/kananpandit02/kp_portfolio/releases', { cache: 'no-store' })
        .then(r => r.ok ? r.json() : null)
        .then(list => {
          if (!Array.isArray(list)) return;
          let grand = 0;
          const rows = [];
          list.forEach(rel => {
            (rel.assets || []).filter(a => /\.apk$/i.test(a.name || '')).forEach(a => {
              const cnt = Number(a.download_count) || 0;
              grand += cnt;
              rows.push({ tag: rel.tag_name || rel.name || 'Release', name: a.name, count: cnt, sizeMb: ((Number(a.size) || 0) / 1048576).toFixed(1), url: a.browser_download_url });
            });
          });
          const apkCard = Array.from(document.querySelectorAll('.ka-metric')).find(c => /APK downloads/i.test(c.textContent || ''));
          const valNode = apkCard?.querySelector('.ka-metric-val, strong');
          if (valNode) valNode.textContent = fmt(grand);
          if (!box) return;
          box.replaceChildren();
          if (!rows.length) {
            box.append(el('p', 'No APK releases found yet.', 'ka-empty'));
            return;
          }
          const maxC = Math.max(1, ...rows.map(r => r.count));
          rows.forEach(r => {
            const row = el('div', '', 'ka-bar-row');
            row.style.cssText = 'display:grid;gap:6px;padding:10px 0;border-bottom:1px solid var(--ka-line, rgba(148,163,184,.2))';
            const top = el('div');
            top.style.cssText = 'display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:.88rem';
            const link = el('a', `${r.tag} · ${r.name} (${r.sizeMb} MB)`);
            link.href = r.url; link.target = '_blank'; link.rel = 'noopener';
            link.style.cssText = 'font-weight:700;color:inherit;text-decoration:none';
            const num = el('strong', `${fmt(r.count)} DLs`);
            top.append(link, num);
            const track = el('div');
            track.style.cssText = 'height:8px;border-radius:999px;background:rgba(148,163,184,.2);overflow:hidden';
            const fill = el('div');
            fill.style.cssText = `height:100%;width:${Math.max(4, Math.round((r.count / maxC) * 100))}%;background:linear-gradient(90deg,#10b981,#06b6d4);border-radius:999px`;
            track.append(fill);
            row.append(top, track);
            box.append(row);
          });
          const tot = el('p', `Total APK downloads across ${rows.length} release(s): ${fmt(grand)}`);
          tot.style.cssText = 'margin:10px 0 0;font-size:.82rem;font-weight:700;opacity:.8';
          box.append(tot);
        }).catch(() => {
          if (box) box.replaceChildren(el('p', 'Unable to reach GitHub Releases API right now.', 'ka-empty'));
        });
    };

    const runHealthCheck = () => {
      const box = $('ka-health-strip');
      if (!box) return;
      const targets = [
        { label: 'ToolVerse Hub', url: '/daily-tools.html' },
        { label: 'Analytics Summary API', url: '/api/analytics?action=summary' },
        { label: 'Android Asset Links', url: '/.well-known/assetlinks.json' },
        { label: 'GitHub APK Releases', url: 'https://api.github.com/repos/kananpandit02/kp_portfolio/releases/latest' }
      ];
      box.replaceChildren();
      targets.forEach(t => {
        const row = el('div');
        row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--ka-line, rgba(148,163,184,.2));font-size:.88rem';
        const left = el('span', t.label);
        left.style.fontWeight = '700';
        const badge = el('span', 'Checking…');
        badge.style.cssText = 'font-weight:800;font-size:.8rem;padding:3px 10px;border-radius:999px;background:rgba(148,163,184,.18)';
        row.append(left, badge);
        box.append(row);
        const t0 = performance.now();
        fetch(t.url, { cache: 'no-store' })
          .then(res => {
            const ms = Math.round(performance.now() - t0);
            badge.textContent = res.ok ? `● OK · ${ms}ms` : `● HTTP ${res.status}`;
            badge.style.background = res.ok ? 'rgba(16,185,129,.18)' : 'rgba(239,68,68,.18)';
            badge.style.color = res.ok ? '#059669' : '#dc2626';
          })
          .catch(() => {
            badge.textContent = '● Offline';
            badge.style.background = 'rgba(239,68,68,.18)';
            badge.style.color = '#dc2626';
          });
      });
    };

    setTimeout(() => { loadApkReleases(); runHealthCheck(); }, 50);
    const hcBtn = $('ka-health-recheck');
    if (hcBtn && !hcBtn.dataset.bound) {
      hcBtn.dataset.bound = '1';
      hcBtn.addEventListener('click', runHealthCheck);
    }

    const grid = document.querySelector('.ka-metrics');
    grid.replaceChildren();
    kpis.forEach(k => {
      const c = el('article', undefined, 'ka-card ka-metric');
      c.style.setProperty('--m-c', k.color);
      const top = el('div', undefined, 'ka-metric-top');
      top.append(el('span', k.label, 'ka-metric-label'), el('span', k.icon, 'ka-metric-icon'));
      const valEl = el('strong', k.value, 'ka-metric-val');
      c.append(top, valEl);
      animateNum(valEl, k.value);
      if (k.spark) c.append(sparkline(k.spark, k.color));
      else if (k.sub) c.append(el('span', k.sub, 'ka-metric-sub'));
      grid.append(c);
    });

    $('ka-since').textContent = `Tracking since ${new Date(data.since).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })} · All times IST`;
    $('ka-auth-method').textContent = data.authMethod === 'neon-auth' ? 'Neon Auth session' : 'Access token';

    renderDailyChart(daily);
    const tbl = el('table'), thead = el('thead'), hr = el('tr');
    ['Date', 'Unique browsers', 'Page views'].forEach(t => hr.append(el('th', t)));
    thead.append(hr); tbl.append(thead);
    const tb = el('tbody');
    [...daily].reverse().forEach(r => {
      const tr = el('tr');
      tr.append(el('td', r.day), el('td', fmt(r.visitors)), el('td', fmt(r.views)));
      tb.append(tr);
    });
    tbl.append(tb);
    $('ka-daily').replaceChildren(tbl);

    renderDonut(data.devices);
    renderBars('ka-devices', data.devices);
    renderBars('ka-pages', data.pages);
    renderBars('ka-sources', data.sources);
    renderBars('ka-countries', data.countries);
    renderSplitMeter('ka-retention', 'new', data.totals.new || 0, 'returning', data.totals.returning || 0, 'ka-split-a', 'ka-split-b');
    renderSplitMeter('ka-kai-meter', 'helpful', up, 'not helpful', down, 'ka-split-ok', 'ka-split-bad');

    setBadge('ka-badge-messages', os.new_messages);
    setBadge('ka-badge-enquiries', os.new_enquiries);
    setBadge('ka-badge-waitlist', os.waitlist_count);
    setBadge('ka-badge-kai', kaiTotal);
    setBadge('ka-badge-rag', os.rag_sources);

    $('ka-report').hidden = false;
    $('ka-auth-gate').hidden = true;
    loadHealth();
  }

  function showTab(name) {
    activeTab = name;
    const nav = document.querySelector('.ka-nav');
    const tab = nav?.querySelector('[data-ka-tab="'+name+'"]');
    if (tab && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft += tab.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - tab.offsetWidth)/2;
    }
    if ($('ka-view-title')) $('ka-view-title').textContent = VIEW_TITLES[name] || 'Overview';
    document.querySelectorAll('[data-ka-tab]').forEach(btn => {
      const on = btn.dataset.kaTab === name;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    ['visitors', 'messages', 'enquiries', 'waitlist', 'kai', 'announcements', 'greetings', 'notices', 'controls', 'rag'].forEach(k => {
      const p = $('ka-panel-' + k);
      if (p) p.hidden = k !== name;
    });
    if (authMode !== 'none' && name === 'announcements') loadAnnouncements();
    else if (authMode !== 'none' && name === 'greetings') loadGreetings();
    else if (authMode !== 'none' && name === 'notices') loadDailyNotices();
    else if (authMode !== 'none' && name === 'controls') loadSiteControls();
    else if (authMode !== 'none' && name !== 'visitors') loadRecords(name);
  }

  function renderFilterChips(table, statuses) {
    const wrap = document.querySelector(`[data-ka-filter="${table}"]`);
    if (!wrap) return;
    wrap.replaceChildren();
    ['all', ...statuses].forEach(st => {
      const b = el('button', st, filters[table] === st ? 'ka-filter-chip is-active' : 'ka-filter-chip');
      b.type = 'button';
      b.addEventListener('click', () => {
        filters[table] = st;
        renderFilterChips(table, statuses);
        paintRecords(table);
      });
      wrap.append(b);
    });
  }

  function skeletons(target, n = 3) {
    target.replaceChildren(...Array.from({ length: n }, () => el('div', '', 'ka-skel')));
  }

  async function updateStatus(table, id, status, select) {
    select.disabled = true;
    try {
      const r = await apiFetch('/api/admin/records', { method: 'POST', body: JSON.stringify({ action: 'updateStatus', table, id, status }) });
      if (r.status === 401) { lock('Session expired. Please sign in again.'); return; }
      if (!r.ok) throw Error();
      const row = cache[table].find(x => x.id === id);
      if (row) row.status = status;
      toast(`Status updated to "${status}"`);
      if (table === 'messages') setBadge('ka-badge-messages', cache.messages.filter(x => x.status === 'new').length);
      if (table === 'enquiries') setBadge('ka-badge-enquiries', cache.enquiries.filter(x => x.status === 'new').length);
    } catch { toast('Could not update status', true); }
    finally { select.disabled = false; }
  }

  async function deleteRecord(table, id, label) {
    if (!(await confirmDelete(label))) return;
    try {
      const r = await apiFetch('/api/admin/records', { method: 'POST', body: JSON.stringify({ action: 'delete', table, id }) });
      if (r.status === 401) { lock('Session expired. Please sign in again.'); return; }
      if (!r.ok) throw Error();
      cache[table] = cache[table].filter(x => x.id !== id);
      paintRecords(table);
      toast('Record deleted');
    } catch { toast('Could not delete record', true); }
  }

  function statusSelect(table, id, current, options) {
    const sel = el('select');
    options.forEach(v => { const o = el('option', v); o.value = v; if (v === current) o.selected = true; sel.append(o); });
    sel.setAttribute('aria-label', 'Status');
    sel.addEventListener('change', () => updateStatus(table, id, sel.value, sel));
    return sel;
  }

  function copyBtn(text, label = 'Copy email') {
    const b = el('button', label, 'ka-mini-btn');
    b.type = 'button';
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); toast(`Copied ${text}`); }
      catch { toast('Copy unavailable', true); }
    });
    return b;
  }

  function paintRecords(table) {
    const q = (searches[table] || '').trim().toLowerCase();
    if (table === 'waitlist') {
      const target = $('ka-waitlist-list');
      const rows = cache.waitlist.filter(r => !q || `${r.product_slug} ${r.email} ${r.note || ''}`.toLowerCase().includes(q));
      setBadge('ka-badge-waitlist', cache.waitlist.length);
      if (!rows.length) { target.replaceChildren(el('p', q ? 'No matching signups.' : 'No waitlist signups yet.', 'ka-empty')); return; }
      const tbl = el('table'), thead = el('thead'), hr = el('tr');
      ['Product', 'Email', 'Note', 'Joined', 'Actions'].forEach(t => hr.append(el('th', t)));
      thead.append(hr); tbl.append(thead);
      const tb = el('tbody');
      rows.forEach(item => {
        const tr = el('tr');
        const act = el('td');
        const wrap = el('div', undefined, 'ka-record-actions');
        wrap.append(copyBtn(item.email, 'Copy'));
        const del = el('button', 'Delete', 'ka-mini-btn del');
        del.type = 'button';
        del.addEventListener('click', () => deleteRecord('waitlist', item.id, item.email));
        wrap.append(del); act.append(wrap);
        tr.append(el('td', item.product_slug), el('td', item.email), el('td', item.note || '—'), el('td', fmtDate(item.created_at)), act);
        tb.append(tr);
      });
      tbl.append(tb); target.replaceChildren(tbl);
      return;
    }

    if (table === 'rag') {
      const target = $('ka-rag-list');
      const rows = cache.rag.filter(r => !q || `${r.url} ${r.source_id} ${r.source_type}`.toLowerCase().includes(q));
      if (!rows.length) { target.replaceChildren(el('p', 'No matching RAG sources.', 'ka-empty')); return; }
      const tbl = el('table'), thead = el('thead'), hr = el('tr');
      ['Source', 'Type', 'Chunks', 'Updated'].forEach(t => hr.append(el('th', t)));
      thead.append(hr); tbl.append(thead);
      const tb = el('tbody');
      rows.forEach(item => {
        const tr = el('tr');
        tr.append(el('td', item.url || item.source_id), el('td', item.source_type), el('td', fmt(item.chunk_count)), el('td', fmtDate(item.updated_at)));
        tb.append(tr);
      });
      tbl.append(tb); target.replaceChildren(tbl);
      return;
    }

    if (table === 'kai') {
      const mBox = $('ka-kai-modes'), lBox = $('ka-kai-list');
      mBox.replaceChildren();
      if (!cache.kaiModes.length) mBox.append(el('p', 'No KAI ratings recorded yet.', 'ka-empty'));
      else {
        cache.kaiModes.forEach(m => {
          const total = (m.up || 0) + (m.down || 0);
          const bar = el('div', undefined, 'ka-bar');
          const row = el('div', undefined, 'ka-bar-row');
          row.append(el('span', MODE_LABELS[m.mode] || m.mode), el('strong', `${pct(m.up || 0, total)}% helpful (${m.up || 0}👍 / ${m.down || 0}👎)`));
          const track = el('div', undefined, 'ka-split-track');
          const fa = el('div', undefined, 'ka-split-ok'); fa.style.width = `${pct(m.up || 0, total)}%`;
          const fb = el('div', undefined, 'ka-split-bad'); fb.style.width = `${total ? 100 - pct(m.up || 0, total) : 0}%`;
          track.append(fa, fb); bar.append(row, track); mBox.append(bar);
        });
      }
      if (!cache.kai.length) { lBox.replaceChildren(el('p', 'No ratings yet.', 'ka-empty')); return; }
      const tbl = el('table'), thead = el('thead'), hr = el('tr');
      ['Rating', 'Mode', 'Page', 'Time'].forEach(t => hr.append(el('th', t)));
      thead.append(hr); tbl.append(thead);
      const tb = el('tbody');
      cache.kai.forEach(item => {
        const tr = el('tr');
        const badge = el('span', item.rating === 'up' ? '👍 Helpful' : '👎 Not helpful', item.rating === 'up' ? 'ka-chip ok' : 'ka-chip bad');
        const td = el('td'); td.append(badge);
        tr.append(td, el('td', MODE_LABELS[item.mode] || item.mode), el('td', item.page || '/'), el('td', fmtDate(item.created_at)));
        tb.append(tr);
      });
      tbl.append(tb); lBox.replaceChildren(tbl);
      return;
    }

    // messages or enquiries
    const target = table === 'messages' ? $('ka-messages-list') : $('ka-enquiries-list');
    const stFilter = filters[table] || 'all';
    const rows = cache[table].filter(item => {
      if (stFilter !== 'all' && item.status !== stFilter) return false;
      if (!q) return true;
      return JSON.stringify(item).toLowerCase().includes(q);
    });
    if (!rows.length) { target.replaceChildren(el('p', q || stFilter !== 'all' ? 'No matching records.' : 'No records yet.', 'ka-empty')); return; }
    const wrap = el('div', undefined, 'ka-records');
    rows.forEach(item => {
      const card = el('article', undefined, 'ka-record');
      const head = el('div', undefined, 'ka-record-head');
      const titleWrap = el('div');
      const meta = el('div', undefined, 'ka-record-meta');
      if (table === 'messages') {
        titleWrap.append(el('strong', item.name));
        meta.append(el('span', item.email), item.phone ? el('span', item.phone) : el('span', ''), el('span', fmtDate(item.created_at)), el('span', item.email_sent ? 'Email sent' : 'Email pending', item.email_sent ? 'ka-chip ok' : 'ka-chip'));
        titleWrap.append(meta);
        head.append(titleWrap, statusSelect('messages', item.id, item.status, MESSAGE_STATUSES));
        card.append(head, el('p', item.message, 'ka-record-body'));
        const actions = el('div', undefined, 'ka-record-actions');
        const reply = el('a', 'Reply', 'ka-mini-btn');
        reply.href = `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent('Re: Your message on KP Verse')}`;
        const del = el('button', 'Delete', 'ka-mini-btn del');
        del.type = 'button';
        del.addEventListener('click', () => deleteRecord('messages', item.id, `message from ${item.name}`));
        actions.append(reply, copyBtn(item.email), del);
        card.append(actions);
      } else {
        titleWrap.append(el('strong', `${item.title} · ${item.reference}`));
        meta.append(el('span', item.name), el('span', item.email), el('span', `${item.source} · ${item.client_type}`), el('span', `${item.budget} · ${item.timeline}`), el('span', fmtDate(item.created_at)), el('span', item.email_sent ? 'Email sent' : 'Email pending', item.email_sent ? 'ka-chip ok' : 'ka-chip'));
        titleWrap.append(meta);
        head.append(titleWrap, statusSelect('enquiries', item.id, item.status, ENQUIRY_STATUSES));
        const svcs = el('div', undefined, 'ka-record-meta');
        (Array.isArray(item.services) ? item.services : []).forEach(s => svcs.append(el('span', s, 'ka-chip')));
        card.append(head, svcs, el('p', item.requirements, 'ka-record-body'));
        const actions = el('div', undefined, 'ka-record-actions');
        const reply = el('a', 'Reply', 'ka-mini-btn');
        reply.href = `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(`Re: ${item.title} (${item.reference})`)}`;
        const del = el('button', 'Delete', 'ka-mini-btn del');
        del.type = 'button';
        del.addEventListener('click', () => deleteRecord('enquiries', item.id, item.reference));
        actions.append(reply, copyBtn(item.email), copyBtn(item.reference, 'Copy ID'), del);
        card.append(actions);
      }
      wrap.append(card);
    });
    target.replaceChildren(wrap);
  }

  async function loadRecords(table) {
    if (authMode === 'none') return;
    const target = table === 'messages' ? $('ka-messages-list')
      : table === 'enquiries' ? $('ka-enquiries-list')
        : table === 'waitlist' ? $('ka-waitlist-list')
          : table === 'kai' ? $('ka-kai-list')
            : $('ka-rag-list');
    if (target) skeletons(target, table === 'messages' || table === 'enquiries' ? 3 : 2);
    try {
      const r = await apiFetch('/api/admin/records', { method: 'POST', body: JSON.stringify({ action: 'list', table }) });
      if (r.status === 401) { lock('Session expired. Please sign in again.'); return; }
      if (!r.ok) throw Error();
      const data = await r.json();
      cache[table] = Array.isArray(data.rows) ? data.rows : [];
      if (table === 'kai') cache.kaiModes = Array.isArray(data.modes) ? data.modes : [];
      if (table === 'rag') {
        $('ka-rag-summary').textContent = `Total live chunks in Neon pgvector: ${fmt(data.totalChunks)} across ${fmt(cache.rag.length)} sources.`;
        setBadge('ka-badge-rag', cache.rag.length);
      }
      paintRecords(table);
    } catch {
      if (target) target.replaceChildren(el('p', 'Could not load records right now.', 'ka-empty'));
    }
  }

  async function lock(message = 'Signed out.') {
    greetingEditor?.reset();
    annDirty=false;
    annBefore.clear();
    $('ka-ann-list').replaceChildren();
    const prevMode = authMode;
    if (typeof liveTimer !== 'undefined' && liveTimer) { clearInterval(liveTimer); liveTimer = null; }
    if (typeof liveOn !== 'undefined') liveOn = false;
    $('ka-auto-live')?.setAttribute('aria-pressed', 'false');
    if ($('ka-auto-text')) $('ka-auto-text').textContent = 'Live: Off';
    requestVersion++; authMode = 'none'; token = ''; report = null; pending = false;
    $('ka-token').value = ''; $('ka-password').value = '';
    $('ka-auth-gate').hidden = false; $('ka-report').hidden = true;
    setStatus(message);
    if (prevMode === 'neon-auth') {
      try { await fetch('/api/auth?action=logout', { method: 'POST', credentials: 'same-origin' }); } catch {}
    }
  }

  async function loadDashboard() {
    if (pending || authMode === 'none') return;
    pending = true;
    const version = ++requestVersion;
    $('ka-refresh').disabled = true; $('ka-export').disabled = true;
    setStatus('Loading Owner Hub…');
    try {
      const r = await apiFetch('/api/analytics?action=admin', {
        method: 'POST',
        body: JSON.stringify({ days: Number($('ka-range').value) })
      });
      if (version !== requestVersion) return;
      if (r.status === 401) { lock('Access denied. Check your credentials.', 'error'); return; }
      if (!r.ok) throw Error();
      const data = await r.json();
      if (version !== requestVersion) return;
      if (!data.totals || !Number.isFinite(Date.parse(data.since))) throw Error();
      report = data;
      render(data);
      $('ka-token').value = ''; $('ka-password').value = '';
      setStatus('');
    } catch {
      if (version === requestVersion) {
        if ($('ka-report').hidden) setStatus('Owner Hub unavailable right now.', 'error');
        else toast('Refresh failed', true);
      }
    } finally {
      if (version === requestVersion) {
        pending = false;
        $('ka-refresh').disabled = false; $('ka-export').disabled = false;
      }
    }
  }

  // Export CSV (current tab!)
  function exportCsv() {
    const cell = v => { let s = String(v ?? ''); if (/^[=+@\-\t\r]/.test(s)) s = "'" + s; return '"' + s.replaceAll('"', '""') + '"'; };
    let rows = [], name = 'kp-verse-analytics.csv';
    if (activeTab === 'visitors' && report) {
      rows = [['Category', 'Label', 'Value'], ...Object.entries(report.totals).map(([k, v]) => ['Summary', k, v])];
      (report.daily || []).forEach(d => { rows.push(['Daily visitors', d.day, d.visitors], ['Daily views', d.day, d.views]); });
      ['pages', 'devices', 'sources', 'countries'].forEach(k => (report[k] || []).forEach(r => rows.push([k, r.label, r.count])));
    } else if (activeTab === 'waitlist') {
      name = 'kp-verse-waitlist.csv';
      rows = [['Product', 'Email', 'Note', 'Joined'], ...cache.waitlist.map(r => [r.product_slug, r.email, r.note, r.created_at])];
    } else if (activeTab === 'messages') {
      name = 'kp-verse-messages.csv';
      rows = [['Name', 'Email', 'Phone', 'Status', 'Message', 'Created'], ...cache.messages.map(r => [r.name, r.email, r.phone, r.status, r.message, r.created_at])];
    } else if (activeTab === 'enquiries') {
      name = 'kp-verse-enquiries.csv';
      rows = [['Reference', 'Title', 'Name', 'Email', 'Client Type', 'Status', 'Created'], ...cache.enquiries.map(r => [r.reference, r.title, r.name, r.email, r.client_type, r.status, r.created_at])];
    } else if (activeTab === 'rag') {
      name = 'kp-verse-rag-sources.csv';
      rows = [['URL', 'Type', 'Chunks', 'Updated'], ...cache.rag.map(r => [r.url || r.source_id, r.source_type, r.chunk_count, r.updated_at])];
    }
    if (!rows.length) { toast('Nothing to export yet', true); return; }
    const url = URL.createObjectURL(new Blob([rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    const a = el('a'); a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Exported ${name}`);
  }

  // Event bindings
  renderFilterChips('messages', MESSAGE_STATUSES);
  renderFilterChips('enquiries', ENQUIRY_STATUSES);
  document.querySelectorAll('[data-ka-tab]').forEach(btn => btn.addEventListener('click', () => showTab(btn.dataset.kaTab)));
  document.querySelectorAll('[data-ka-reload]').forEach(btn => btn.addEventListener('click', () => loadRecords(btn.dataset.kaReload)));
  document.querySelectorAll('[data-ka-search]').forEach(inp => inp.addEventListener('input', () => {
    searches[inp.dataset.kaSearch] = inp.value;
    paintRecords(inp.dataset.kaSearch);
  }));
  document.querySelectorAll('[data-range]').forEach(btn => btn.addEventListener('click', () => {
    $('ka-range').value = btn.dataset.range;
    document.querySelectorAll('[data-range]').forEach(b => b.classList.toggle('is-active', b === btn));
    loadDashboard();
  }));
  document.querySelectorAll('[data-daily-view]').forEach(btn => btn.addEventListener('click', () => {
    dailyView = btn.dataset.dailyView;
    document.querySelectorAll('[data-daily-view]').forEach(b => b.classList.toggle('is-active', b === btn));
    $('ka-daily-chart').hidden = dailyView !== 'chart';
    $('ka-daily').hidden = dailyView !== 'table';
  }));
  // Announcements Control Panel (live via Neon site_settings)
  const ANN_CATS = ['Business', 'Innovation', 'Career', 'Research', 'Projects', 'Website update', 'General'];
  const ANN_PRIOS = ['important', 'warning', 'success', 'info'];
  const ANN_CHANS = ['ticker', 'banner', 'popup', 'center'];
  let greetingEditor;
  async function loadGreetings() {
    try {
      const { createGreetingEditor } = await import('./greetings-admin.mjs');
      greetingEditor ??= createGreetingEditor(apiFetch, toast);
      await greetingEditor.load();
    } catch { toast('Could not open greetings. Please try again.', true); }
  }
  const toolTargets = new Map([
    ['tools/bengali-calendar.html', 'Bengali Calendar · বাংলা পঞ্জিকা'],
    ['daily-tools.html#app-update', 'App Update · Android']
  ]);
  const ANN_LINKS = [
    ...toolTargets.keys(),
    'business.html', 'business.html#enquiry', 'projects.html', 'case-studies.html',
    'experience.html', 'skills.html', 'education.html', 'about.html', 'contact.html', 'index.html'
  ];
  let annState = { enabled: true, tickerSpeed: 42, popupDelayMs: 6000, announcements: [] };
  let annDirty=false, annCounts={}, editor, annLoading=false;
  const annBefore=new Map();
  const remember=()=>{annBefore.clear();for(const a of annState.announcements)annBefore.set(a.id,JSON.stringify(a));};
  function touchNotice(){
    annDirty=true;
    $('ka-ann-updated').textContent='Unsaved changes';
  }
  function filterNotices(){
    const query=$('notice-search').value.toLowerCase().trim(),status=$('notice-state').value;
    let count=0;
    [...$('ka-ann-list').querySelectorAll('.ka-ann-card')].forEach((card,i)=>{
      const a=annState.announcements[i];
      card.hidden=!!((status&&status!==(a.state||'live'))||![a.title,a.message,a.id,a.category,a.kind].join(' ').toLowerCase().includes(query));
      if(!card.hidden)count++;
    });
    $('notice-match').textContent=count+' of '+annState.announcements.length;
  }
  $('notice-search').oninput=filterNotices;
  $('notice-state').onchange=filterNotices;
  for(const [id,key] of [['ka-ann-enabled','enabled'],['ka-ann-speed','tickerSpeed'],['ka-ann-delay','popupDelayMs']]){
    $(id).oninput=()=>{annState[key]=key==='enabled'?$(id).checked:Number($(id).value);touchNotice();};
  }
  function addDraft(source){
    if(!editor||annLoading)return;
    if(annState.announcements.length>=25)return toast('Limit of 25 announcements reached.',true);
    $('notice-search').value=$('notice-state').value='';
    annState.announcements.unshift({...JSON.parse(JSON.stringify(source)),id:'notice-'+Date.now().toString(36),version:1,state:'draft'});
    touchNotice();renderAnnouncementsEditor();
  }

  function renderAnnouncementsEditor() {
    $('ka-ann-enabled').checked = Boolean(annState.enabled);
    $('ka-ann-speed').value = String(annState.tickerSpeed ?? 42);
    $('ka-ann-delay').value = String(annState.popupDelayMs ?? 6000);
    setBadge('ka-badge-announcements', annState.announcements.length);
    const list = $('ka-ann-list');
    list.replaceChildren();
    if (!annState.announcements.length) {
      filterNotices();
      list.append(el('p', 'No announcements configured. Click "+ Add announcement" to create one.', 'ka-empty'));
      return;
    }
    annState.announcements.forEach((item, idx) => {
      const card = el('article', undefined, 'ka-ann-card');
      const head = el('div', undefined, 'ka-ann-card-head');
      const left = el('div', undefined, 'ka-record-meta');
      left.append(el('strong', `#${idx + 1} · ${item.id}`), el('span', `v${item.version || 1}`, 'ka-chip'));
      const btns = el('div', undefined, 'ka-record-actions');
      const up = el('button', '↑', 'ka-mini-btn'); up.type = 'button'; up.disabled = idx === 0;
      up.setAttribute('aria-label', 'Move up');
      up.addEventListener('click', () => { const t = annState.announcements[idx - 1]; annState.announcements[idx - 1] = item; annState.announcements[idx] = t; renderAnnouncementsEditor(); });
      const dn = el('button', '↓', 'ka-mini-btn'); dn.type = 'button'; dn.disabled = idx === annState.announcements.length - 1;
      dn.setAttribute('aria-label', 'Move down');
      dn.addEventListener('click', () => { const t = annState.announcements[idx + 1]; annState.announcements[idx + 1] = item; annState.announcements[idx] = t; renderAnnouncementsEditor(); });
      const del = el('button', 'Remove', 'ka-mini-btn del'); del.type = 'button';
      del.addEventListener('click', () => { if(confirm('Remove this notice when changes are saved?')){annState.announcements.splice(idx, 1);touchNotice();renderAnnouncementsEditor();} });
      for(const move of [up,dn])move.addEventListener('click',touchNotice);
      btns.append(up, dn, del);
      head.append(left, btns);

      const grid = el('div', undefined, 'ka-ann-grid');
      const field = (label, inputEl, full = false) => {
        const w = el('label', label, full ? 'ka-lbl full' : 'ka-lbl');
        w.append(inputEl); return w;
      };
      const titleInp = el('input'); titleInp.type = 'text'; titleInp.maxLength = 120; titleInp.value = item.title || '';
      titleInp.addEventListener('input', () => { item.title = titleInp.value; });
      const ctaInp = el('input'); ctaInp.type = 'text'; ctaInp.maxLength = 60; ctaInp.value = item.cta || '';
      ctaInp.addEventListener('input', () => { item.cta = ctaInp.value; });
      const msgInp = el('textarea'); msgInp.maxLength = 450; msgInp.value = item.message || '';
      msgInp.addEventListener('input', () => { item.message = msgInp.value; });

      const catSel = el('select');
      ANN_CATS.forEach(c => { const o = el('option', c); o.value = c; o.selected = c === item.category; catSel.append(o); });
      catSel.addEventListener('change', () => { item.category = catSel.value; });
      const prioSel = el('select');
      ANN_PRIOS.forEach(p => { const o = el('option', p); o.value = p; o.selected = p === item.priority; prioSel.append(o); });
      prioSel.addEventListener('change', () => { item.priority = prioSel.value; });
      const hrefSel = el('select');
      const hrefChoices = ANN_LINKS.includes(item.href) ? ANN_LINKS : [item.href, ...ANN_LINKS];
      hrefChoices.forEach(h => { const o = el('option', toolTargets.get(h) || h); o.value = h; o.selected = h === item.href; hrefSel.append(o); });
      hrefSel.addEventListener('change', () => { item.href = hrefSel.value; });

      const chans = el('div', undefined, 'ka-ann-checks full');
      chans.append(el('span', 'Show in:', 'ka-metric-label'));
      ANN_CHANS.forEach(ch => {
        const lbl = el('label');
        const cb = el('input'); cb.type = 'checkbox';
        cb.checked = Array.isArray(item.channels) && item.channels.includes(ch);
        cb.addEventListener('change', () => {
          const set = new Set(Array.isArray(item.channels) ? item.channels : []);
          if (cb.checked) set.add(ch); else set.delete(ch);
          item.channels = [...set];
        });
        lbl.append(cb, document.createTextNode(ch));
        chans.append(lbl);
      });

      grid.append(
        field('Title (max 120)', titleInp, true),
        field('Message (max 450)', msgInp, true),
        field('Button label', ctaInp),
        field('Target link', hrefSel),
        field('Category', catSel),
        field('Priority', prioSel),
        chans
      );
      card.append(head, grid);
      editor.enhance({card,head,btns,grid,field,hrefSel,ctaInp,item,counts:annCounts[item.id],duplicate:()=>addDraft(item),changed:touchNotice});
      list.append(card);
    });
    filterNotices();
  }

  async function loadAnnouncements() {
    if(annDirty||annLoading)return;
    annLoading=true;
    $('ka-ann-add').disabled=$('ka-ann-save').disabled=true;
    const list = $('ka-ann-list');
    if (list) skeletons(list, 2);
    try {
      editor=await import('./notice-editor.mjs');
      const r = await apiFetch('/api/admin/records', { method: 'POST', body: JSON.stringify({ action: 'getAnnouncements' }) });
      if (r.status === 401) { lock('Session expired. Please sign in again.'); return; }
      if (!r.ok) throw Error();
      const data = await r.json();
      const cfg = data.config || {};
      if(authMode==='none')return;
      annCounts=data.counts||{};
      annState = {
        enabled: Boolean(cfg.enabled),
        tickerSpeed: Number(cfg.tickerSpeed) || 42,
        popupDelayMs: Number(cfg.popupDelayMs) || 6000,
        announcements: Array.isArray(cfg.announcements) ? cfg.announcements.map(a => ({ ...a, channels: [...(a.channels || [])], pages: [...(a.pages || ['*'])], popupPages: [...(a.popupPages || ['index'])] })) : []
      };
      remember();
      if (data.updatedAt) $('ka-ann-updated').textContent = 'Last saved '+fmtDate(data.updatedAt);
      renderAnnouncementsEditor();
      $('ka-ann-add').disabled=$('ka-ann-save').disabled=false;
    } catch {
      if (list) list.replaceChildren(el('p', 'Could not load announcements right now.', 'ka-empty'));
    } finally {annLoading=false;}
  }

  $('ka-ann-add')?.addEventListener('click', () => {
    addDraft({
      category: 'Website update', priority: 'info',
      title: 'New update on KP Verse',
      message: 'Share a short announcement message for visitors.',
      cta: 'Explore Now', href: 'none',once:true,
      start: null, end: null, pages: ['*'], popupPages: ['daily-tools'],
      channels: ['ticker', 'center']
    });
  });

  $('ka-ann-save')?.addEventListener('click', async () => {
    const btn = $('ka-ann-save');
    try{annState.announcements.forEach(editor.checkNotice);}catch(e){toast(e.message,true);return;}
    $('ka-ann-add').disabled=$('ka-ann-list').inert=true;
    $('ka-ann-enabled').closest('.ka-ann-globals').inert=true;
    btn.disabled = true;
    const payload = {
      enabled: $('ka-ann-enabled').checked,
      tickerSpeed: Number($('ka-ann-speed').value) || 42,
      popupDelayMs: Number($('ka-ann-delay').value) || 6000,
      announcements: annState.announcements.map(a => ({
        ...a,
        version: Math.min(9999, (Number(a.version) || 1) + (annBefore.has(a.id)&&annBefore.get(a.id)!==JSON.stringify(a)?1:0))
      }))
    };
    try {
      const r = await apiFetch('/api/admin/records', { method: 'POST', body: JSON.stringify({ action: 'saveAnnouncements', config: payload }) });
      const data = await r.json().catch(() => null);
      if (r.status === 401) { lock('Session expired. Please sign in again.'); return; }
      if (!r.ok || !data?.ok) { toast(data?.error || 'Could not save announcements', true); return; }
      annState = data.config;
      annDirty=false;remember();
      $('ka-ann-updated').textContent = 'Last saved '+fmtDate(data.updatedAt);
      renderAnnouncementsEditor();
      toast('Changes saved. Drafts remain private.');
    } catch {
      toast('Save failed — try again', true);
    } finally {
      $('ka-ann-add').disabled=$('ka-ann-list').inert=false;
      $('ka-ann-enabled').closest('.ka-ann-globals').inert=false;
      btn.disabled = false;
    }
  });

  let liveTimer = null;
  let liveOn = false;
  const liveBtn = $('ka-auto-live');
  const liveText = $('ka-auto-text');
  const setLive = on => {
    liveOn = Boolean(on);
    if (liveBtn) liveBtn.setAttribute('aria-pressed', String(liveOn));
    if (liveText) liveText.textContent = liveOn ? 'Live: 60s' : 'Live: Off';
    if (liveTimer) { clearInterval(liveTimer); liveTimer = null; }
    if (liveOn && authMode !== 'none') {
      liveTimer = setInterval(() => {
        if (document.hidden || authMode === 'none') return;
        loadDashboard();
        if (activeTab === 'announcements') loadAnnouncements();
        else if (activeTab !== 'visitors' && activeTab !== 'greetings') loadRecords(activeTab);
      }, 60000);
    }
  };
  liveBtn?.addEventListener('click', () => {
    setLive(!liveOn);
    toast(liveOn ? 'Live auto-refresh enabled (every 60s)' : 'Live auto-refresh paused');
  });

  // Site Controls (live availability, KAI, public links, 12 planned products)
  const PLANNED_PRODUCTS = [
    ['docmind-cited-pdf-notes-assistant', 'DocMind — Cited PDF & Notes Assistant'],
    ['voicemock-ai-interview-speaking-coach', 'VoiceMock — AI Interview & Speaking Coach'],
    ['mathstep-interactive-math-ml-tutor', 'MathStep — Interactive Math & ML Tutor'],
    ['resumelens-job-fit-ats-analyzer', 'ResumeLens — Job-Fit & ATS Analyzer'],
    ['apipulse-ai-endpoint-regression-tester', 'APIPulse — AI Endpoint & Regression Tester'],
    ['dataspark-instant-csv-insights-lab', 'DataSpark — Instant CSV Insights Lab'],
    ['voicenote-ai-speak-to-clean-notes', 'VoiceNote AI — Speak to Clean Notes'],
    ['studyspark-notes-to-flashcards-quiz', 'StudySpark — Notes to Flashcards & Quiz'],
    ['visionlab-smart-photo-doc-toolbox', 'VisionLab — Smart Photo & Doc Toolbox'],
    ['codeexplain-ai-code-error-helper', 'CodeExplain AI — Code & Error Helper'],
    ['meetingbrief-transcript-to-action-mom', 'MeetingBrief — Transcript to Action MOM'],
    ['ideavalidator-startup-mvp-planner', 'IdeaValidator — Startup & MVP Planner']
  ];
  let ctrlState = {
    availability: { visible: true, text: 'Open to AI/ML & Generative AI opportunities', tone: 'emerald' },
    kai: { enabled: true, model: 'openrouter/free' },
    links: { resume: '', github: '', linkedin: '' },
    upiSupport: { enabled: true, upiId: 'kananpandit@upi', payeeName: 'Kanan Pandit', amount: '', note: 'Support KP Daily Tools' },
    products: {}
  };

  function renderSiteControls() {
    $('ka-ctrl-avail-visible').checked = ctrlState.availability?.visible !== false;
    $('ka-ctrl-avail-text').value = ctrlState.availability?.text || '';
    $('ka-ctrl-avail-tone').value = ctrlState.availability?.tone || 'emerald';
    $('ka-ctrl-kai-enabled').checked = ctrlState.kai?.enabled !== false;
    $('ka-ctrl-kai-model').value = ctrlState.kai?.model || 'openrouter/free';
    $('ka-ctrl-resume').value = ctrlState.links?.resume || '';
    $('ka-ctrl-github').value = ctrlState.links?.github || '';
    $('ka-ctrl-linkedin').value = ctrlState.links?.linkedin || '';
    if ($('ka-ctrl-upi-enabled')) {
      $('ka-ctrl-upi-enabled').checked = ctrlState.upiSupport?.enabled !== false;
      $('ka-ctrl-upi-id').value = ctrlState.upiSupport?.upiId || 'kananpandit@upi';
      $('ka-ctrl-upi-name').value = ctrlState.upiSupport?.payeeName || 'Kanan Pandit';
      $('ka-ctrl-upi-amount').value = ctrlState.upiSupport?.amount || '';
      $('ka-ctrl-upi-note').value = ctrlState.upiSupport?.note || 'Support KP Daily Tools';
    }

    const list = $('ka-ctrl-products');
    list.replaceChildren();
    PLANNED_PRODUCTS.forEach(([slug, title]) => {
      const ov = ctrlState.products?.[slug] || { status: 'soon', url: '' };
      const row = el('div', undefined, 'ka-ann-grid');
      row.style.cssText = 'padding:10px;border-radius:10px;background:var(--ka-surface);border:1px solid var(--ka-border)';
      const stLbl = el('label', title, 'ka-lbl');
      const sel = el('select');
      [['soon', 'Planned'], ['beta', 'Beta'], ['live', 'Live Now']].forEach(([v, label]) => {
        const o = el('option', label); o.value = v; o.selected = v === (ov.status || 'soon'); sel.append(o);
      });
      sel.addEventListener('change', () => {
        ctrlState.products[slug] = { status: sel.value, url: urlInp.value.trim() };
      });
      stLbl.append(sel);
      const uLbl = el('label', 'Live URL (optional https://)', 'ka-lbl');
      const urlInp = el('input'); urlInp.type = 'text'; urlInp.placeholder = 'https://...'; urlInp.value = ov.url || '';
      urlInp.addEventListener('input', () => {
        ctrlState.products[slug] = { status: sel.value, url: urlInp.value.trim() };
      });
      uLbl.append(urlInp);
      row.append(stLbl, uLbl);
      list.append(row);
    });
  }

  const upiField = key => $('ka-ctrl-upi-' + key);
  const preview = $('ka-upi-code');
  const details = $('ka-upi-details');
  let qrLoading = false, previewTimer;
  function upiError() {
    if (!upiField('enabled').checked) return '';
    if (!/^[^@\s]+@[^@\s]+$/.test(upiField('id').value.trim())) return 'Enter a UPI ID such as name@bank.';
    if (!upiField('name').value.trim()) return 'Enter the recipient name.';
    const amount = upiField('amount').value.trim();
    if (amount && (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount)<1)) return 'Enter ₹1 or more with up to two decimal places, or leave the amount blank.';
    return '';
  }
  function previewUpi() {
    clearTimeout(previewTimer);
    preview.hidden = true;
    preview.replaceChildren();
    if (!upiField('enabled').checked) {
      details.textContent = 'Support Us is switched off in this draft.';
      return;
    }
    const error = upiError();
    if (error) { details.textContent = error; return; }
    if (!window.qrcode) {
      details.textContent = 'Preparing preview…';
      if (qrLoading) return;
      qrLoading = true;
      const script = document.createElement('script');
      script.src = '/tools/vendor/qrcode-1.4.4.js';
      script.onload = () => { qrLoading = false; previewUpi(); };
      script.onerror = () => { qrLoading = false; details.textContent = 'Preview unavailable. Check your connection and edit a field to retry.'; };
      document.head.append(script);
      return;
    }
    const pa = upiField('id').value.trim(), pn = upiField('name').value.trim();
    const amount = upiField('amount').value.trim();
    const params = new URLSearchParams({pa,pn});
    if (amount) params.set('am',Number(amount).toFixed(2));
    params.set('cu','INR');
    params.set('tn',upiField('note').value.trim() || 'Support KP Daily Tools');
    details.textContent = [pn,pa,amount ? '₹'+amount : 'Any amount'].join(' · ');
    try {
      const code = window.qrcode(0,'M');
      code.addData('upi://pay?'+params.toString().replaceAll('+','%20'));
      code.make();
      preview.innerHTML = code.createSvgTag(4,16);
      preview.hidden = false;
    } catch { details.textContent = 'Unable to generate this QR. Check the payment details.'; }
  }
  $('ka-upi').addEventListener('input',()=>{
    preview.hidden = true;
    details.textContent = '';
    clearTimeout(previewTimer);
    previewTimer = setTimeout(previewUpi,180);
  });

  async function loadSiteControls() {
    $('ka-ctrl-save').disabled = true;
    try {
      const r = await apiFetch('/api/admin/records', { method: 'POST', body: JSON.stringify({ action: 'getSiteControls' }) });
      if (r.status === 401) { lock('Session expired. Please sign in again.'); return; }
      if (!r.ok) throw Error();
      const data = await r.json();
      ctrlState = {
        availability: { visible: true, text: 'Open to AI/ML & Generative AI opportunities', tone: 'emerald', ...(data.config?.availability || {}) },
        kai: { enabled: true, model: 'openrouter/free', ...(data.config?.kai || {}) },
        links: { resume: '', github: '', linkedin: '', ...(data.config?.links || {}) },
        upiSupport: { enabled: true, upiId: 'kananpandit@upi', payeeName: 'Kanan Pandit', amount: '', note: 'Support KP Daily Tools', ...(data.config?.upiSupport || {}) },
        products: { ...(data.config?.products || {}) }
      };
      if (data.updatedAt) $('ka-ctrl-updated').textContent = `Last published ${fmtDate(data.updatedAt)} · Live across KP Verse within ~30–60s.`;
      renderSiteControls();
      previewUpi();
      $('ka-ctrl-save').disabled = false;
    } catch {
      toast('Could not load Site Controls', true);
    }
  }

  $('ka-ctrl-save')?.addEventListener('click', async () => {
    const btn = $('ka-ctrl-save');
    if (upiError()) {
      previewUpi();
      $('ka-upi').focus();
      return;
    }
    btn.disabled = true;
    const payload = {
      availability: {
        visible: $('ka-ctrl-avail-visible').checked,
        text: $('ka-ctrl-avail-text').value.trim(),
        tone: $('ka-ctrl-avail-tone').value
      },
      kai: {
        enabled: $('ka-ctrl-kai-enabled').checked,
        model: $('ka-ctrl-kai-model').value
      },
      links: {
        resume: $('ka-ctrl-resume').value.trim(),
        github: $('ka-ctrl-github').value.trim(),
        linkedin: $('ka-ctrl-linkedin').value.trim()
      },
      upiSupport: {
        enabled: $('ka-ctrl-upi-enabled')?.checked !== false,
        upiId: $('ka-ctrl-upi-id')?.value.trim() || 'kananpandit@upi',
        payeeName: $('ka-ctrl-upi-name')?.value.trim() || 'Kanan Pandit',
        amount: $('ka-ctrl-upi-amount')?.value.trim() || '',
        note: $('ka-ctrl-upi-note')?.value.trim() || 'Support KP Daily Tools'
      },
      products: ctrlState.products
    };
    try {
      const r = await apiFetch('/api/admin/records', { method: 'POST', body: JSON.stringify({ action: 'saveSiteControls', config: payload }) });
      const data = await r.json().catch(() => null);
      if (r.status === 401) { lock('Session expired. Please sign in again.'); return; }
      if (!r.ok || !data?.ok) { toast(data?.error || 'Could not save controls', true); return; }
      ctrlState = data.config;
      $('ka-ctrl-updated').textContent = `Last published ${fmtDate(data.updatedAt)} · Live across KP Verse within ~30–60s.`;
      renderSiteControls();
      previewUpi();
      toast('Site controls published live!');
    } catch {
      toast('Save failed — try again', true);
    } finally {
      btn.disabled = false;
    }
  });

  // Daily Notice Board (form-fill dates & customer notices on daily-tools.html)
  const NOT_CATS = ['Admission', 'Exam', 'Scholarship', 'Govt Portal', 'General'];
  const NOT_STATS = [['active', 'New / Active'], ['upcoming', 'Upcoming'], ['closing', 'Closing Soon'], ['closed', 'Closed / Archive']];
  const NOT_LINKS = ['contact.html#contact', 'business.html#enquiry', 'daily-tools.html'];
  let notState = { enabled: true, notices: [] };

  function renderDailyNoticesEditor() {
    $('ka-not-enabled').checked = notState.enabled !== false;
    setBadge('ka-badge-notices', notState.notices.length);
    const list = $('ka-not-list');
    list.replaceChildren();
    if (!notState.notices.length) {
      list.append(el('p', 'No notices yet. Click "+ Add notice" to publish a form-fill date.', 'ka-empty'));
      return;
    }
    notState.notices.forEach((item, idx) => {
      const card = el('article', undefined, 'ka-ann-card');
      const head = el('div', undefined, 'ka-ann-card-head');
      const left = el('div', undefined, 'ka-record-meta');
      left.append(el('strong', `#${idx + 1} · ${item.startLabel || 'Today'}`), el('span', item.category || 'General', 'ka-chip'));
      const btns = el('div', undefined, 'ka-record-actions');
      const up = el('button', '↑', 'ka-mini-btn'); up.type = 'button'; up.disabled = idx === 0;
      up.addEventListener('click', () => { const t = notState.notices[idx - 1]; notState.notices[idx - 1] = item; notState.notices[idx] = t; renderDailyNoticesEditor(); });
      const dn = el('button', '↓', 'ka-mini-btn'); dn.type = 'button'; dn.disabled = idx === notState.notices.length - 1;
      dn.addEventListener('click', () => { const t = notState.notices[idx + 1]; notState.notices[idx + 1] = item; notState.notices[idx] = t; renderDailyNoticesEditor(); });
      const del = el('button', 'Remove', 'ka-mini-btn del'); del.type = 'button';
      del.addEventListener('click', () => { notState.notices.splice(idx, 1); renderDailyNoticesEditor(); });
      btns.append(up, dn, del);
      head.append(left, btns);

      const grid = el('div', undefined, 'ka-ann-grid');
      const field = (label, inp, full = false) => { const w = el('label', label, full ? 'ka-lbl full' : 'ka-lbl'); w.append(inp); return w; };
      const titleInp = el('input'); titleInp.type = 'text'; titleInp.maxLength = 140; titleInp.value = item.title || '';
      titleInp.addEventListener('input', () => { item.title = titleInp.value; });
      const detInp = el('textarea'); detInp.maxLength = 400; detInp.value = item.details || '';
      detInp.addEventListener('input', () => { item.details = detInp.value; });
      const startInp = el('input'); startInp.type = 'text'; startInp.maxLength = 40; startInp.placeholder = 'e.g. From 24 Dec'; startInp.value = item.startLabel || '';
      startInp.addEventListener('input', () => { item.startLabel = startInp.value; });
      const endInp = el('input'); endInp.type = 'text'; endInp.maxLength = 40; endInp.placeholder = 'e.g. Last Date 15 Jan'; endInp.value = item.endLabel || '';
      endInp.addEventListener('input', () => { item.endLabel = endInp.value; });
      const catSel = el('select');
      NOT_CATS.forEach(c => { const o = el('option', c); o.value = c; o.selected = c === item.category; catSel.append(o); });
      catSel.addEventListener('change', () => { item.category = catSel.value; });
      const stSel = el('select');
      NOT_STATS.forEach(([v, lbl]) => { const o = el('option', lbl); o.value = v; o.selected = v === item.status; stSel.append(o); });
      stSel.addEventListener('change', () => { item.status = stSel.value; });
      const ctaInp = el('input'); ctaInp.type = 'text'; ctaInp.maxLength = 60; ctaInp.value = item.cta || '';
      ctaInp.addEventListener('input', () => { item.cta = ctaInp.value; });
      const hrefSel = el('select');
      NOT_LINKS.forEach(h => { const o = el('option', h); o.value = h; o.selected = h === item.href; hrefSel.append(o); });
      hrefSel.addEventListener('change', () => { item.href = hrefSel.value; });
      const titleBnInp = el('input'); titleBnInp.type = 'text'; titleBnInp.maxLength = 180; titleBnInp.placeholder = 'বাংলায় শিরোনাম (ঐচ্ছিক)'; titleBnInp.value = item.titleBn || '';
      titleBnInp.addEventListener('input', () => { item.titleBn = titleBnInp.value; });
      const detBnInp = el('textarea'); detBnInp.maxLength = 480; detBnInp.placeholder = 'বাংলায় বিস্তারিত (ঐচ্ছিক)'; detBnInp.value = item.detailsBn || '';
      detBnInp.addEventListener('input', () => { item.detailsBn = detBnInp.value; });
      const startBnInp = el('input'); startBnInp.type = 'text'; startBnInp.maxLength = 50; startBnInp.placeholder = 'যেমন: ০২ জানু থেকে'; startBnInp.value = item.startLabelBn || '';
      startBnInp.addEventListener('input', () => { item.startLabelBn = startBnInp.value; });
      const ctaBnInp = el('input'); ctaBnInp.type = 'text'; ctaBnInp.maxLength = 70; ctaBnInp.placeholder = 'যেমন: যোগাযোগ করুন'; ctaBnInp.value = item.ctaBn || '';
      ctaBnInp.addEventListener('input', () => { item.ctaBn = ctaBnInp.value; });
      const titleHiInp = el('input'); titleHiInp.type = 'text'; titleHiInp.maxLength = 180; titleHiInp.placeholder = 'हिन्दी शीर्षक (वैकल्पिक)'; titleHiInp.value = item.titleHi || '';
      titleHiInp.addEventListener('input', () => { item.titleHi = titleHiInp.value; });
      const detHiInp = el('textarea'); detHiInp.maxLength = 480; detHiInp.placeholder = 'हिन्दी विवरण (वैकल्पिक)'; detHiInp.value = item.detailsHi || '';
      detHiInp.addEventListener('input', () => { item.detailsHi = detHiInp.value; });
      const startHiInp = el('input'); startHiInp.type = 'text'; startHiInp.maxLength = 50; startHiInp.placeholder = 'जैसे: 02 जन से'; startHiInp.value = item.startLabelHi || '';
      startHiInp.addEventListener('input', () => { item.startLabelHi = startHiInp.value; });
      const ctaHiInp = el('input'); ctaHiInp.type = 'text'; ctaHiInp.maxLength = 70; ctaHiInp.placeholder = 'जैसे: संपर्क करें'; ctaHiInp.value = item.ctaHi || '';
      ctaHiInp.addEventListener('input', () => { item.ctaHi = ctaHiInp.value; });

      grid.append(
        field('Notice Title', titleInp, true),
        field('Details / Documents needed', detInp, true),
        field('Start Date label', startInp),
        field('Last Date / Status note', endInp),
        field('Category', catSel),
        field('Status', stSel),
        field('Button label', ctaInp),
        field('Target link', hrefSel),
        field('Title (বাংলা · optional)', titleBnInp, true),
        field('Details (বাংলা · optional)', detBnInp, true),
        field('Start Date (বাংলা · optional)', startBnInp),
        field('Button (বাংলা · optional)', ctaBnInp),
        field('Title (हिन्दी · optional)', titleHiInp, true),
        field('Details (हिन्दी · optional)', detHiInp, true),
        field('Start Date (हिन्दी · optional)', startHiInp),
        field('Button (हिन्दी · optional)', ctaHiInp)
      );
      card.append(head, grid);
      list.append(card);
    });
  }

  async function loadDailyNotices() {
    const list = $('ka-not-list');
    if (list) skeletons(list, 2);
    try {
      const r = await apiFetch('/api/admin/records', { method: 'POST', body: JSON.stringify({ action: 'getDailyNotices' }) });
      if (r.status === 401) { lock('Session expired. Please sign in again.'); return; }
      if (!r.ok) throw Error();
      const data = await r.json();
      notState = {
        enabled: data.config?.enabled !== false,
        notices: Array.isArray(data.config?.notices) ? data.config.notices.map(n => ({ ...n })) : []
      };
      if (data.updatedAt) $('ka-not-updated').textContent = `Last published ${fmtDate(data.updatedAt)} · Live on daily-tools.html (~30s).`;
      renderDailyNoticesEditor();
    } catch {
      if (list) list.replaceChildren(el('p', 'Could not load notices right now.', 'ka-empty'));
    }
  }

  $('ka-not-add')?.addEventListener('click', () => {
    notState.notices.unshift({
      id: 'notice-' + Date.now().toString(36).slice(-5),
      category: 'Admission',
      status: 'active',
      startLabel: 'From Today',
      endLabel: 'Open',
      title: 'New Form-Fill & Application Notice',
      details: 'Share start date, required documents, and how visitors can request assistance.',
      cta: 'Request Form-Fill Help',
      href: 'contact.html#contact'
    });
    renderDailyNoticesEditor();
  });

  $('ka-not-save')?.addEventListener('click', async () => {
    const btn = $('ka-not-save');
    btn.disabled = true;
    const payload = { enabled: $('ka-not-enabled').checked, notices: notState.notices };
    try {
      const r = await apiFetch('/api/admin/records', { method: 'POST', body: JSON.stringify({ action: 'saveDailyNotices', config: payload }) });
      const data = await r.json().catch(() => null);
      if (r.status === 401) { lock('Session expired. Please sign in again.'); return; }
      if (!r.ok || !data?.ok) { toast(data?.error || 'Could not save notices', true); return; }
      notState = data.config;
      $('ka-not-updated').textContent = `Last published ${fmtDate(data.updatedAt)} · Live on daily-tools.html (~30s).`;
      renderDailyNoticesEditor();
      toast('Daily notices published live!');
    } catch {
      toast('Save failed — try again', true);
    } finally {
      btn.disabled = false;
    }
  });

  $('ka-refresh').addEventListener('click', () => { loadDashboard(); if (activeTab === 'announcements') loadAnnouncements(); else if (activeTab === 'greetings') loadGreetings(); else if (activeTab === 'notices') loadDailyNotices(); else if (activeTab === 'controls') loadSiteControls(); else if (activeTab !== 'visitors') loadRecords(activeTab); });
  $('ka-export').addEventListener('click', exportCsv);
  $('ka-lock').addEventListener('click', () => lock());

  // Password login (Neon Auth)
  $('ka-login-password').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('ka-email').value.trim();
    const password = $('ka-password').value;
    if (!email || !password) return;
    $('ka-signin-btn').disabled = true;
    setStatus('Signing in securely…');
    try {
      const r = await fetch('/api/auth?action=login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await r.json().catch(() => null);
      if (!r.ok || !data?.ok) {
        const fallbackMsg = r.status === 401
          ? 'Invalid email or password.'
          : `Sign-in failed (HTTP ${r.status}). Restart vercel dev and retry.`;
        setStatus(data?.error || fallbackMsg, 'error');
        return;
      }
      authMode = 'neon-auth';
      token = '';
      if (data.name) $('ka-owner-name').textContent = data.name;
      loadDashboard();
    } catch {
      setStatus('Sign-in service unavailable right now.', 'error');
    } finally {
      $('ka-signin-btn').disabled = false;
    }
  });

  // Token login (fallback)
  $('ka-login').addEventListener('submit', e => {
    e.preventDefault();
    const val = $('ka-token').value.trim();
    if (val.length < 32) { setStatus('Token must be at least 32 characters.', 'error'); return; }
    authMode = 'token';
    token = val;
    loadDashboard();
  });

  // Forgot password & Reset password (Neon Auth)
  let resetToken = '';
  const showAuthForm = id => {
    ['ka-login-password', 'ka-login', 'ka-forgot-form', 'ka-reset-form'].forEach(fid => {
      const f = $(fid);
      if (f) f.hidden = fid !== id;
    });
  };
  $('ka-forgot-link')?.addEventListener('click', () => {
    showAuthForm('ka-forgot-form');
    setStatus('');
    $('ka-forgot-email')?.focus();
  });
  $('ka-back-signin')?.addEventListener('click', () => {
    showAuthForm('ka-login-password');
    setStatus('');
  });
  $('ka-reset-cancel')?.addEventListener('click', () => {
    resetToken = '';
    showAuthForm('ka-login-password');
    setStatus('');
  });
  $('ka-forgot-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('ka-forgot-email').value.trim();
    if (!email) return;
    $('ka-forgot-btn').disabled = true;
    setStatus('Sending reset link…');
    try {
      const r = await fetch('/api/auth?action=forgot-password', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await r.json().catch(() => null);
      if (!r.ok) {
        setStatus(data?.error || 'Could not send reset link.', 'error');
        return;
      }
      setStatus(data?.message || 'Check your email for the reset link.', 'ok');
    } catch {
      setStatus('Reset service unavailable right now.', 'error');
    } finally {
      $('ka-forgot-btn').disabled = false;
    }
  });
  $('ka-reset-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const newPassword = $('ka-new-password').value;
    const confirmPassword = $('ka-confirm-password').value;
    if (newPassword.length < 8) { setStatus('Password must be at least 8 characters.', 'error'); return; }
    if (newPassword !== confirmPassword) { setStatus('Passwords do not match.', 'error'); return; }
    $('ka-reset-btn').disabled = true;
    setStatus('Updating password…');
    try {
      const r = await fetch('/api/auth?action=reset-password', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword })
      });
      const data = await r.json().catch(() => null);
      if (!r.ok || !data?.ok) {
        setStatus(data?.error || 'Invalid or expired reset link.', 'error');
        return;
      }
      resetToken = '';
      $('ka-new-password').value = '';
      $('ka-confirm-password').value = '';
      showAuthForm('ka-login-password');
      setStatus(data.message || 'Password updated! Sign in now.', 'ok');
    } catch {
      setStatus('Reset service unavailable right now.', 'error');
    } finally {
      $('ka-reset-btn').disabled = false;
    }
  });

  // Detect reset token in URL (?token=...) or auto-restore Neon Auth session
  (async () => {
    const params = new URLSearchParams(location.search);
    const urlToken = params.get('token');
    if (urlToken) {
      resetToken = urlToken;
      try { history.replaceState({}, '', location.pathname); } catch {}
      showAuthForm('ka-reset-form');
      setStatus('Enter your new password below.');
      $('ka-new-password')?.focus();
      return;
    }
    try {
      const r = await fetch('/api/auth?action=session', { credentials: 'same-origin', cache: 'no-store' });
      const data = await r.json().catch(() => null);
      if (data?.authenticated) {
        authMode = data.method || 'neon-auth';
        loadDashboard();
      }
    } catch {}
  })();
})();

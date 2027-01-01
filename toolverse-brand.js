// Only ToolVerse loads this file. Resolve the saved appearance before the first paint.
(() => {
  'use strict';
  const root = document.documentElement;
  try { root.dataset.kpTheme = localStorage.getItem('kp-verse-theme') === 'dark' ? 'dark' : 'light'; } catch {}
  const SHORT_META={
    'pdf-merge':['PDF Studio','Merge, compress, sign'],
    'image-kb':['Image Studio','Resize KB, passport, blur'],
    'form-pad':['Form & Sign','Self-attested, letters'],
    'bengali-calendar':['বাংলা পঞ্জিকা','Date, tithi & holidays'],
    'greetings':['Greetings','Wishes & wedding cards'],
    'qr':['QR & Chat','UPI QR, scan, WhatsApp'],
    'age':['Calculator','Age, rashi & land area'],
    'math-studio':['Math Studio','Graph, solver & units'],
    'investment-calc':['SIP & FD','FD, RD, SIP & PPF'],
    'calc':['EMI & %','Discount, loan & %'],
    'gst-invoice':['Bills & GST','Invoice, receipt, notice'],
    'biodata-maker':['Career & CV','Biodata, resume, ATS'],
    'words':['Word Count','Words, chars & case'],
    'hardware-tester':['Device Test','Keys, mic, cam, screen']
  };
  const REAL_ICONS={
    'pdf-merge':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rp1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f87171"/><stop offset="100%" stop-color="#b91c1c"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rp1)"/><ellipse cx="24" cy="0" rx="28" ry="16" fill="rgba(255,255,255,.22)"/><path d="M13 10h15l8 8v19a2.5 2.5 0 0 1-2.5 2.5h-20.5a2.5 2.5 0 0 1-2.5-2.5v-24.5a2.5 2.5 0 0 1 2.5-2.5z" fill="#fff"/><path d="M28 10v8h8z" fill="#fecaca"/><rect x="14.5" y="23.5" width="19" height="11" rx="2.5" fill="#dc2626"/><text x="24" y="32" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="8.2" fill="#fff">PDF</text></svg>`,
    'image-kb':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="ri1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0369a1"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#ri1)"/><ellipse cx="24" cy="0" rx="28" ry="16" fill="rgba(255,255,255,.22)"/><circle cx="33" cy="14" r="5" fill="#fde047"/><path d="M0 36 L15 21 L25 31 L33 23 L48 37 V48 H0 Z" fill="#10b981"/><path d="M0 38 L16 23 L26 35 L18 48 H0 Z" fill="#059669" opacity=".88"/></svg>`,
    'form-pad':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rf1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#14b8a6"/><stop offset="100%" stop-color="#0f766e"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rf1)"/><ellipse cx="24" cy="0" rx="28" ry="16" fill="rgba(255,255,255,.22)"/><rect x="11" y="10" width="24" height="29" rx="4" fill="#fff"/><rect x="15" y="16" width="14" height="2.4" rx="1.2" fill="#99f6e4"/><rect x="15" y="21" width="11" height="2.4" rx="1.2" fill="#cbd5e1"/><path d="M15 32 Q19 26 23 32 T31 31" fill="none" stroke="#0f766e" stroke-width="2.2" stroke-linecap="round"/><path d="M35 12l4 4-13 13-5.5 1.5 1.5-5.5z" fill="#fef08a" stroke="#0f766e" stroke-width="1"/></svg>`,
    'bengali-calendar':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rc1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fb7185"/><stop offset="100%" stop-color="#be123c"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rc1)"/><rect x="9" y="11" width="30" height="28" rx="5" fill="#fff"/><path d="M9 16a5 5 0 0 1 5-5h20a5 5 0 0 1 5 5v5H9z" fill="#e11d48"/><rect x="15" y="7" width="4" height="8" rx="2" fill="#e2e8f0"/><rect x="29" y="7" width="4" height="8" rx="2" fill="#e2e8f0"/><rect x="14" y="25" width="5" height="4.5" rx="1" fill="#cbd5e1"/><rect x="21.5" y="25" width="5" height="4.5" rx="1" fill="#e11d48"/><rect x="29" y="25" width="5" height="4.5" rx="1" fill="#cbd5e1"/><rect x="14" y="31.5" width="5" height="4.5" rx="1" fill="#cbd5e1"/><rect x="21.5" y="31.5" width="5" height="4.5" rx="1" fill="#cbd5e1"/><rect x="29" y="31.5" width="5" height="4.5" rx="1" fill="#94a3b8"/></svg>`,
    'greetings':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a855f7"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rg1)"/><ellipse cx="24" cy="0" rx="28" ry="16" fill="rgba(255,255,255,.22)"/><rect x="10" y="16" width="28" height="20" rx="4" fill="#fff"/><path d="M10 19l14 10 14-10" fill="none" stroke="#db2777" stroke-width="2.6" stroke-linejoin="round"/><circle cx="24" cy="27" r="4" fill="#f43f5e"/></svg>`,
    'qr':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rq1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#0f766e"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rq1)"/><rect x="9" y="9" width="30" height="30" rx="6" fill="#fff"/><rect x="12.5" y="12.5" width="9" height="9" rx="1.5" fill="none" stroke="#0f172a" stroke-width="2.2"/><rect x="15.3" y="15.3" width="3.4" height="3.4" fill="#0f172a"/><rect x="26.5" y="12.5" width="9" height="9" rx="1.5" fill="none" stroke="#0f172a" stroke-width="2.2"/><rect x="29.3" y="15.3" width="3.4" height="3.4" fill="#0f172a"/><rect x="12.5" y="26.5" width="9" height="9" rx="1.5" fill="none" stroke="#0f172a" stroke-width="2.2"/><rect x="15.3" y="29.3" width="3.4" height="3.4" fill="#0f172a"/><rect x="26.5" y="26.5" width="4" height="4" fill="#0284c7"/><rect x="31.5" y="31.5" width="4" height="4" fill="#0f172a"/><rect x="26.5" y="31.5" width="3" height="4" fill="#0f172a"/></svg>`,
    'age':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="ra1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#ra1)"/><rect x="11" y="9" width="26" height="9" rx="3" fill="#94a3b8" opacity=".9"/><circle cx="15.5" cy="24" r="3" fill="#e2e8f0"/><circle cx="24" cy="24" r="3" fill="#e2e8f0"/><circle cx="15.5" cy="32" r="3" fill="#e2e8f0"/><circle cx="24" cy="32" r="3" fill="#e2e8f0"/><circle cx="15.5" cy="39" r="2.2" fill="#94a3b8"/><circle cx="24" cy="39" r="2.2" fill="#94a3b8"/><rect x="30" y="21" width="7" height="19" rx="3.5" fill="#f59e0b"/></svg>`,
    'math-studio':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rm1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#ea580c"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rm1)"/><rect x="9" y="9" width="30" height="30" rx="6" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.45)" stroke-width="1"/><path d="M12 33 Q19 13 26 26 T37 14" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="26" cy="26" r="2.8" fill="#fef08a"/></svg>`,
    'investment-calc':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rs1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#047857"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rs1)"/><rect x="11" y="26" width="6" height="12" rx="2" fill="rgba(255,255,255,.65)"/><rect x="21" y="20" width="6" height="18" rx="2" fill="rgba(255,255,255,.82)"/><rect x="31" y="13" width="6" height="25" rx="2" fill="#fff"/><path d="M11 22 L21 15 L35 9" fill="none" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    'calc':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="re1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#re1)"/><line x1="34" y1="14" x2="14" y2="34" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="4.8" fill="#fff"/><circle cx="31.5" cy="31.5" r="4.8" fill="#fde047"/></svg>`,
    'gst-invoice':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rb1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#475569"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rb1)"/><path d="M13 9h22v29l-3.7-2.5-3.6 2.5-3.7-2.5-3.6 2.5-3.7-2.5-3.7 2.5z" fill="#fff"/><rect x="17" y="15" width="14" height="2.6" rx="1.3" fill="#0f172a"/><rect x="17" y="21" width="10" height="2.2" rx="1.1" fill="#94a3b8"/><rect x="17" y="26.5" width="14" height="2.6" rx="1.3" fill="#10b981"/></svg>`,
    'biodata-maker':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rv1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6366f1"/><stop offset="100%" stop-color="#3730a3"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rv1)"/><rect x="11" y="9" width="26" height="30" rx="4" fill="#fff"/><circle cx="24" cy="18" r="4.2" fill="#4f46e5"/><path d="M17 28c0-3.5 3.1-5.5 7-5.5s7 2 7 5.5" fill="#c7d2fe"/><rect x="15.5" y="31.5" width="17" height="2.4" rx="1.2" fill="#cbd5e1"/></svg>`,
    'words':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rw1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#6d28d9"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rw1)"/><text x="24" y="32" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="22" letter-spacing="-1" fill="#fff">Aa</text></svg>`,
    'hardware-tester':`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rh1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#64748b"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#rh1)"/><circle cx="24" cy="24" r="11" fill="#0f172a" stroke="#94a3b8" stroke-width="2"/><circle cx="24" cy="24" r="6" fill="#38bdf8"/><circle cx="21.8" cy="21.8" r="2" fill="#e0f2fe"/><circle cx="36" cy="12" r="2.2" fill="#fde047"/></svg>`
  };

  const ids = {
    'image-resizer':'image-kb', 'qr-generator':'qr', 'age-calculator':'age',
    'percentage-emi':'calc', 'word-counter':'words', 'ssc-photo-resizer':'image-kb',
    'pdf-editor':'pdf-merge', 'pdf-reader':'pdf-merge'
  };
  const file = url => String(url).split(/[?#]/)[0].split('/').pop().replace(/\.html$/, '');
  const idFor = url => ids[file(url)] || file(url);
  const name = url => SHORT_META[idFor(url)]?.[0];
  let nextId = 0;
  function icon(url) {
    const svg = REAL_ICONS[idFor(url)];
    if (!svg) return '';
    // An icon may appear simultaneously in the page, drawer and active search.
    const prefix = 'tv'+(++nextId)+'-';
    return svg.replaceAll('id="', 'id="'+prefix).replaceAll('url(#','url(#'+prefix);
  }
  window.kpIdentity = {SHORT_META, REAL_ICONS, name, icon, idFor};
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.tv-header .kp-theme');
    const update = () => {
      const dark = root.dataset.kpTheme === 'dark';
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Switch to light appearance' : 'Switch to dark appearance');
      button.title = button.getAttribute('aria-label');
    };
    update();
    button.addEventListener('click', () => {
      root.dataset.kpTheme = root.dataset.kpTheme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('kp-verse-theme', root.dataset.kpTheme); } catch {}
      update();
    });
    document.querySelectorAll('.ks-return,.pdf-return').forEach(link => {
      const title = name(link.href.split('#')[0]);
      if (!title) return;
      link.innerHTML = '<span aria-hidden="true">←</span><span class="tv-studio-mark" aria-hidden="true">'+icon(link.href)+'</span>'+title;
    });
  });
})();

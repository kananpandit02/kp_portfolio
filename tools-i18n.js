(() => {
  const apkRoot = 'https://github.com/kananpandit02/kp_portfolio/releases/download/';
  const bundledApk = apkRoot + 'v2.2.1/KP-ToolVerse-v2.2.1.apk';
  const isReleaseApk = url => typeof url === 'string' && url.startsWith(apkRoot)
    && /^[\w.-]+\/[\w.+-]+\.apk$/i.test(url.slice(apkRoot.length))
    && new URL(url).href === url;
  let checkingApk;
  async function latestApk() {
    const cacheKey = 'kp-last-release-apk';
    let cached;
    try { cached = JSON.parse(localStorage.getItem(cacheKey)); } catch {}
    const fallback = isReleaseApk(cached?.url) ? cached.url : bundledApk;
    if (checkingApk) return checkingApk;
    checkingApk = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      try {
        const response = await fetch('https://api.github.com/repos/kananpandit02/kp_portfolio/releases/latest', {
          signal: controller.signal, cache: 'no-cache'
        });
        if (!response.ok) return fallback;
        const release = await response.json();
        const file = release.assets?.find(a => a.state === 'uploaded' && isReleaseApk(a.browser_download_url));
        if (!file || release.draft || release.prerelease) return fallback;
        const url = file.browser_download_url;
        try { localStorage.setItem(cacheKey, JSON.stringify({url})); } catch {}
        return url;
      } catch { return fallback; }
      finally { clearTimeout(timeout); }
    })();
    try { return await checkingApk; } finally { checkingApk = null; }
  }

  /* Bootstrap Icons 1.13.1 · https://icons.getbootstrap.com/
   * The MIT License (MIT)
   *
   * Copyright (c) 2019-2024 The Bootstrap Authors
   *
   * Permission is hereby granted, free of charge, to any person obtaining a copy
   * of this software and associated documentation files (the "Software"), to deal
   * in the Software without restriction, including without limitation the rights
   * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   * copies of the Software, and to permit persons to whom the Software is
   * furnished to do so, subject to the following conditions:
   *
   * The above copyright notice and this permission notice shall be included in
   * all copies or substantial portions of the Software.
   *
   * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
   * THE SOFTWARE.
   */
  window.kpShareApp = async () => {
    if (document.getElementById('kp-apk-share')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'kp-apk-share';
    dialog.setAttribute('aria-labelledby', 'kp-apk-title');
    dialog.innerHTML = `
      <style>
        #kp-apk-share{box-sizing:border-box;width:min(408px,94vw);max-height:90vh;overflow:auto;padding:20px;border:1px solid rgba(15,23,42,.12);border-radius:20px;background:#ffffff;color:#0f172a;box-shadow:0 24px 64px rgba(15,23,42,.22);font-family:Inter,"Noto Sans Bengali",system-ui,sans-serif}
        [data-kp-theme="dark"] #kp-apk-share{background:#12151c;color:#f8fafc;border-color:rgba(255,255,255,.12);box-shadow:0 24px 64px rgba(0,0,0,.55)}
        #kp-apk-share::backdrop{background:rgba(15,23,42,.55);backdrop-filter:blur(4px)}
        #kp-apk-share header{display:flex;align-items:center;justify-content:space-between;gap:10px}
        #kp-apk-share h2{margin:0;font-size:1.1rem;font-weight:700;letter-spacing:-.02em}
        #kp-apk-share p{margin:8px 0 14px;font-size:.88rem;opacity:.75;overflow-wrap:anywhere}
        #kp-apk-share .share-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
        #kp-apk-share :is(a,button){display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;background:#f5f6f8;color:inherit;border:1px solid rgba(15,23,42,.1);border-radius:12px;padding:8px 10px;font:inherit;font-size:.9rem;font-weight:600;cursor:pointer;text-decoration:none;transition:transform .12s ease,background .15s ease}
        [data-kp-theme="dark"] #kp-apk-share :is(a,button){background:#1a1f29;border-color:rgba(255,255,255,.1)}
        #kp-apk-share :is(a,button):active{transform:scale(.98)}
        #kp-apk-share header button{width:38px;min-height:38px;padding:0;font-size:1.25rem;border-radius:50%}
        #kp-apk-share .share-grid :is(a,button){min-width:0;overflow-wrap:anywhere;line-height:1.3}
        #kp-apk-share .share-grid svg{flex:none;width:19px;height:19px}
        #kp-apk-share .bi-whatsapp{color:#16a34a}
        #kp-apk-share .bi-telegram{color:#0284c7}
        #kp-apk-share .bi-envelope-fill{color:#e11d48}
        #kp-apk-share .bi-chat-dots-fill{color:#64748b}
        #kp-apk-share .bi-share-fill{color:inherit}
        @media(max-width:375px){#kp-apk-share .share-grid :is(a,button){flex-direction:column;padding:11px 4px;gap:5px}}
        #kp-apk-share button[data-copy]{background:#0f172a;color:#fff;border-color:transparent}
        [data-kp-theme="dark"] #kp-apk-share button[data-copy]{background:#f8fafc;color:#0f172a;border-color:transparent}
        #kp-apk-share [hidden]{display:none!important}
        #kp-apk-share input{border:1px solid rgba(15,23,42,.14);border-radius:10px;width:100%;box-sizing:border-box;background:transparent;color:inherit;margin-top:12px;padding:10px;font-size:14px}
        [data-kp-theme="dark"] #kp-apk-share input{border-color:rgba(255,255,255,.16)}
      </style>
      <header><h2 id="kp-apk-title">Share KP ToolVerse</h2><button type="button" aria-label="Close share menu">×</button></header>
      <p role="status">Getting the Android APK link…</p>
      <div class="share-grid" hidden>
        <a data-wa><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="22" height="22" fill="currentColor" class="bi bi-whatsapp" viewBox="0 0 16 16"><path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232"/></svg>WhatsApp</a>
        <a data-mail><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="22" height="22" fill="currentColor" class="bi bi-envelope-fill" viewBox="0 0 16 16"><path d="M.05 3.555A2 2 0 0 1 2 2h12a2 2 0 0 1 1.95 1.555L8 8.414zM0 4.697v7.104l5.803-3.558zM6.761 8.83l-6.57 4.027A2 2 0 0 0 2 14h12a2 2 0 0 0 1.808-1.144l-6.57-4.027L8 9.586zm3.436-.586L16 11.801V4.697z"/></svg>Email</a>
        <a data-tg><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="22" height="22" fill="currentColor" class="bi bi-telegram" viewBox="0 0 16 16"><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8.287 5.906q-1.168.486-4.666 2.01-.567.225-.595.442c-.03.243.275.339.69.47l.175.055c.408.133.958.288 1.243.294q.39.01.868-.32 3.269-2.206 3.374-2.23c.05-.012.12-.026.166.016s.042.12.037.141c-.03.129-1.227 1.241-1.846 1.817-.193.18-.33.307-.358.336a8 8 0 0 1-.188.186c-.38.366-.664.64.015 1.088.327.216.589.393.85.571.284.194.568.387.936.629q.14.092.27.187c.331.236.63.448.997.414.214-.02.435-.22.547-.82.265-1.417.786-4.486.906-5.751a1.4 1.4 0 0 0-.013-.315.34.34 0 0 0-.114-.217.53.53 0 0 0-.31-.093c-.3.005-.763.166-2.984 1.09"/></svg>Telegram</a>
        <a data-sms><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="22" height="22" fill="currentColor" class="bi bi-chat-dots-fill" viewBox="0 0 16 16"><path d="M16 8c0 3.866-3.582 7-8 7a9 9 0 0 1-2.347-.306c-.584.296-1.925.864-4.181 1.234-.2.032-.352-.176-.273-.362.354-.836.674-1.95.77-2.966C.744 11.37 0 9.76 0 8c0-3.866 3.582-7 8-7s8 3.134 8 7M5 8a1 1 0 1 0-2 0 1 1 0 0 0 2 0m4 0a1 1 0 1 0-2 0 1 1 0 0 0 2 0m3 1a1 1 0 1 0 0-2 1 1 0 0 0 0 2"/></svg>SMS</a>
        <button type="button" data-copy><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="22" height="22" fill="currentColor" class="bi bi-link-45deg" viewBox="0 0 16 16"><path d="M4.715 6.542 3.343 7.914a3 3 0 1 0 4.243 4.243l1.828-1.829A3 3 0 0 0 8.586 5.5L8 6.086a1 1 0 0 0-.154.199 2 2 0 0 1 .861 3.337L6.88 11.45a2 2 0 1 1-2.83-2.83l.793-.792a4 4 0 0 1-.128-1.287z"/><path d="M6.586 4.672A3 3 0 0 0 7.414 9.5l.775-.776a2 2 0 0 1-.896-3.346L9.12 3.55a2 2 0 1 1 2.83 2.83l-.793.792c.112.42.155.855.128 1.287l1.372-1.372a3 3 0 1 0-4.243-4.243z"/></svg>Copy link</button>
        <button type="button" data-more><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="22" height="22" fill="currentColor" class="bi bi-share-fill" viewBox="0 0 16 16"><path d="M11 2.5a2.5 2.5 0 1 1 .603 1.628l-6.718 3.12a2.5 2.5 0 0 1 0 1.504l6.718 3.12a2.5 2.5 0 1 1-.488.876l-6.718-3.12a2.5 2.5 0 1 1 0-3.256l6.718-3.12A2.5 2.5 0 0 1 11 2.5"/></svg>More apps</button>
      </div>
      <input aria-label="Direct APK download link" readonly hidden>`;
    document.body.append(dialog);
    const find = selector => dialog.querySelector(selector);
    const status = find('[role=status]');
    find('header button').onclick = () => dialog.close();
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
    dialog.onclose = () => dialog.remove();
    dialog.showModal();
    const url = await latestApk();
    if (!dialog.open) return;
    const title = 'KP ToolVerse for Android';
    const text = 'Download KP ToolVerse for Android (APK)';
    const body = encodeURIComponent(text + '\n' + url);
    status.textContent = 'Direct download · ' + url.split('/').pop();
    find('[data-wa]').href = 'https://wa.me/?text=' + body;
    find('[data-mail]').href = 'mailto:?subject=' + encodeURIComponent(title) + '&body=' + body;
    find('[data-tg]').href = 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
    find('[data-sms]').href = 'sms:' + (/iPhone|iPad|iPod/i.test(navigator.userAgent) ? '&' : '?') + 'body=' + body;
    const input = find('input');
    input.value = url;
    const manualCopy = () => {
      input.hidden = false;
      input.focus(); input.select();
      status.textContent = 'Copy the selected APK link to share it.';
    };
    find('[data-copy]').onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = 'APK link copied!';
      } catch { manualCopy(); }
    };
    const more = find('[data-more]');
    if (!navigator.share) {
      more.hidden = true;
      find('[data-copy]').style.gridColumn = '1 / -1';
    }
    more.onclick = async () => {
      try { await navigator.share({title, text, url}); }
      catch (e) { if (e.name !== 'AbortError') manualCopy(); }
    };
    find('.share-grid').hidden = false;
  };
  const KEY = 'kp_tools_lang';
  const LANGS = ['en', 'bn', 'hi'];
  const params = new URLSearchParams(location.search);
  const qLang = (params.get('lang') || '').toLowerCase();
  let lang = LANGS.includes(qLang) ? qLang : 'en';
  if (!LANGS.includes(qLang)) {
    try {
      const saved = localStorage.getItem(KEY);
      if (LANGS.includes(saved)) lang = saved;
    } catch {}
  } else {
    try { localStorage.setItem(KEY, lang); } catch {}
  }

  // Auto-load Notification Bell & Announcements on all /tools/* pages (bell only, hides ticker for clean workspace)
  if (location.pathname.startsWith('/tools/')) {
    document.documentElement.classList.add('kp-in-tool');
    if (!document.querySelector('link[href*="announcements.css"]')) {
      const ac = document.createElement('link');
      ac.rel = 'stylesheet';
      ac.href = '/announcements.css';
      document.head.appendChild(ac);
    }
    if (!document.querySelector('script[src*="announcements.js"]')) {
      const as = document.createElement('script');
      as.type = 'module';
      as.src = '/announcements.js';
      document.head.appendChild(as);
    }
  }

  // Load shared pro UI polish & Bengali + Devanagari fonts once
  if (!document.querySelector('link[data-kp-tools-ui]')) {
    const ui = document.createElement('link');
    ui.rel = 'stylesheet';
    ui.dataset.kpToolsUi = '1';
    ui.href = '/tools-ui.css?v=20270102e';
    document.head.appendChild(ui);
  }
  // Instant top progress bar + smart slow-load indicator (>650ms) + ultra-light 8ms haptic tap tick
  if (!window.__kpLiveFeedbackInit) {
    window.__kpLiveFeedbackInit = true;
    const ensureBar = () => {
      let b = document.getElementById('kp-top-prog');
      if (!b) {
        b = document.createElement('div');
        b.id = 'kp-top-prog';
        b.setAttribute('aria-hidden', 'true');
        document.body.append(b);
      }
      return b;
    };
    const ensurePill = () => {
      let p = document.getElementById('kp-slow-pill');
      if (!p) {
        p = document.createElement('div');
        p.id = 'kp-slow-pill';
        p.setAttribute('role', 'status');
        p.innerHTML = '<i></i><span>Opening…</span>';
        document.body.append(p);
      }
      return p;
    };
    let slowTm = 0;
    const startNav = () => {
      const b = ensureBar();
      b.className = 'is-run';
      clearTimeout(slowTm);
      slowTm = setTimeout(() => {
        ensurePill().classList.add('show');
      }, 650);
    };
    const clearNav = () => {
      clearTimeout(slowTm);
      const b = document.getElementById('kp-top-prog');
      if (b) b.className = '';
      const p = document.getElementById('kp-slow-pill');
      if (p) p.classList.remove('show');
    };
    window.addEventListener('pageshow', clearNav);
    document.addEventListener('click', (e) => {
      const btn = e.target.closest?.('.dt-bottom-nav a,.dt-bottom-nav button,.kp-dr-link,.kp-fav-btn,#dt-tools-grid .hub-product-card,.dt-lp-tile');
      if (btn && navigator.vibrate) { try { navigator.vibrate(8); } catch {} }
      const a = e.target.closest?.('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
      const href = a.getAttribute('href') || '';
      if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('upi:')) return;
      try {
        const u = new URL(href, location.origin);
        if (u.origin === location.origin && (u.pathname !== location.pathname || u.search !== location.search)) {
          startNav();
        }
      } catch {}
    }, true);
  }
  if (!window.kpToast) {
    window.kpToast = function(msg, type) {
      let t = document.getElementById('kp-live-toast');
      if (!t) {
        t = document.createElement('div');
        t.id = 'kp-live-toast';
        t.className = 'kp-live-toast';
        t.setAttribute('role', 'status');
        t.setAttribute('aria-live', 'polite');
        t.innerHTML = '<i></i><span></span>';
        document.body.append(t);
      }
      const cls = type || (/error|fail|could not|offline/i.test(String(msg)) ? 'err' : /soon|info/i.test(String(msg)) ? 'info' : '');
      t.className = 'kp-live-toast' + (cls ? ' ' + cls : '');
      const sp = t.querySelector('span'); if (sp) sp.textContent = String(msg);
      clearTimeout(window.__kpToastTm);
      requestAnimationFrame(() => t.classList.add('show'));
      window.__kpToastTm = setTimeout(() => t.classList.remove('show'), 2200);
    };
  }
  if (!document.querySelector('link[data-kp-indic-fonts]')) {
    const lk = document.createElement('link');
    lk.rel = 'stylesheet';
    lk.dataset.kpIndicFonts = '1';
    lk.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap';
    document.head.appendChild(lk);
  }

  const COMMON = {
    en: {
      backHome: '← Back to Home',
      backTools: '← All Free Daily Tools',
      allToolsNav: 'All Tools',
      wsPreview: 'Tool Workspace (Preview Layout)',
      wsPreviewSub: 'Layout preview — tell Kanan which tools to activate first.',
      wsReady: 'Ready to Activate',
      wsPrivate: '🔒 100% In-Browser · Zero Server Uploads',
      custBadge: 'Customer Assistance Notice',
      custTitle: 'Need help with an online form, document prep, or fee payment?',
      custDesc: "If you're applying for exams, admissions, scholarships, or government portals and need help resizing photos/PDFs, filling online forms, or completing steps accurately, you can request direct assistance.",
      custBtn1: 'Request Online Form Help →',
      custBtn2: 'Enquiry Form →',
      moreTools: 'More Free Daily Tools',
      faqTitle: 'Quick FAQ',
      openTool: 'Use Tool Free →',
      previewSlot: 'Live Now'
    },
    bn: {
      backHome: '← হোমে ফিরে যান',
      backTools: '← সব ফ্রি দৈনিক টুলস',
      allToolsNav: 'সব টুলস',
      wsPreview: 'টুল ওয়ার্কস্পেস (প্রিভিউ)',
      wsPreviewSub: 'লেআউট প্রিভিউ — কোন টুলটি আগে চালু করতে চান জানান।',
      wsReady: 'চালু করার জন্য প্রস্তুত',
      wsPrivate: '🔒 ১০০% ব্রাউজারে চলে · কোনো ফাইল আপলোড হয় না',
      custBadge: 'গ্রাহক সহায়তা নোটিশ',
      custTitle: 'অনলাইন ফর্ম ফিলাপ, ডকুমেন্ট বা ফি পেমেন্টে সাহায্য লাগবে?',
      custDesc: 'পরীক্ষা, কলেজ ভর্তি, বৃত্তি বা সরকারি পোর্টালের ফর্ম ফিলাপ, ছবি/PDF সাইজ ঠিক করা বা আবেদন ফি পেমেন্টে সাহায্য চাইলে সরাসরি যোগাযোগ করতে পারেন।',
      custBtn1: 'অনলাইন ফর্ম সাহায্য নিন →',
      custBtn2: 'এনকোয়ারি ফর্ম →',
      moreTools: 'আরও ফ্রি দৈনিক টুলস',
      faqTitle: 'সাধারণ প্রশ্ন',
      openTool: 'বিনামূল্যে ব্যবহার করুন →',
      previewSlot: 'এখন চালু'
    },
    hi: {
      backHome: '← होम पर वापस जाएं',
      backTools: '← सभी फ्री दैनिक टूल्स',
      allToolsNav: 'सभी टूल्स',
      wsPreview: 'टूल वर्कस्पेस (प्रीव्यू लेआउट)',
      wsPreviewSub: 'लेआउट प्रीव्यू — बताएं कि पहले कौन-सा टूल चालू करना है।',
      wsReady: 'शुरू करने के लिए तैयार',
      wsPrivate: '🔒 100% ब्राउज़र में · कोई फ़ाइल अपलोड नहीं',
      custBadge: 'ग्राहक सहायता सूचना',
      custTitle: 'ऑनलाइन फ़ॉर्म, डॉक्यूमेंट या फ़ीस पेमेंट में मदद चाहिए?',
      custDesc: 'परीक्षा, कॉलेज एडमिशन, स्कॉलरशिप या सरकारी पोर्टल के ऑनलाइन फ़ॉर्म भरने, फ़ोटो/PDF साइज ठीक करने या फ़ीस पेमेंट के लिए सीधे मदद ले सकते हैं।',
      custBtn1: 'ऑनलाइन फ़ॉर्म मदद लें →',
      custBtn2: 'पूछताछ फ़ॉर्म →',
      moreTools: 'और फ्री दैनिक टूल्स',
      faqTitle: 'त्वरित प्रश्न',
      openTool: 'मुफ़्त इस्तेमाल करें →',
      previewSlot: 'अभी चालू'
    }
  };

  const HUB = {
    en: {
      pill: 'KP ToolVerse · Free & Private',
      h1: 'Your Daily Tool Studio.',
      heroP: 'PDF, Photo, Forms, Calendar & Calculators — fast, offline-ready, 100% private.',
      btnBrowse: 'Open Studios ↓',
      btnNotices: 'Notices ↓',
      btnSuggest: 'Feedback →',
      wsQuickTitle: '⚡ Most Used Everyday Tools',
      dropTitle: 'Choose a tool above or below to open its dedicated page',
      dropSub: 'Each tool has its own clean URL (e.g. /tools/pdf-merge.html) for fast access and Google search indexing.',
      catKicker: '30 Live Utilities · 100% In-Browser & Free',
      catTitle: 'All 30 Everyday Tools',
      catSub: 'Clean, zero-login utilities built for students, professionals, offices, and everyday tasks worldwide — search or filter below.',
      sugTitle: 'Need another daily tool added?',
      sugSub: 'Tell me what everyday utility would save you time — simple, fast, and 100% free.',
      sugBtn: 'Request a Daily Tool →'
    },
    bn: {
      pill: 'ToolVerse · দ্রুত, ফ্রি ও ১০০% নিরাপদ',
      h1: "KP's ToolVerse-এ স্বাগতম — আপনার দৈনন্দিন কাজের স্মার্ট সমাধান।",
      heroP: 'দৈনন্দিন সব কাজ করুন কয়েক সেকেন্ডে — নির্দিষ্ট KB-তে ছবি, PDF মার্জ বা আনলক, ৪×৬ শিট, QR কোড, আবেদনপত্র ও বিল সম্পূর্ণ নিরাপদে সরাসরি আপনার ব্রাউজারে।',
      btnBrowse: 'সব টুল দেখুন ↓',
      btnNotices: '📢 লাইভ পরীক্ষা ও ফর্ম নোটিশ ↓',
      btnSuggest: 'নতুন টুল চান? →',
      wsQuickTitle: '⚡ সবচেয়ে বেশি ব্যবহৃত টুলস',
      dropTitle: 'উপরে বা নিচে থেকে যেকোনো টুল বেছে নিয়ে তার পেজ খুলুন',
      dropSub: 'প্রতিটি টুলের নিজস্ব URL রয়েছে (যেমন /tools/pdf-merge.html) যাতে সহজে শেয়ার ও সার্চ করা যায়।',
      catKicker: '৩০টি লাইভ টুল · ১০০% ব্রাউজারে ও ফ্রি',
      catTitle: 'সব ৩০টি দৈনিক টুলস',
      catSub: 'ছাত্র-ছাত্রী, অফিস, পেশাদার ও সবার দৈনন্দিন কাজের জন্য লগইন ছাড়াই পরিচ্ছন্ন ফ্রি টুলস — নিচে সার্চ বা ফিল্টার করুন।',
      sugTitle: 'আরও কোনো দৈনিক টুল যোগ করা দরকার?',
      sugSub: 'আপনার কাজের জন্য কোন টুলটি সবচেয়ে দরকারি তা জানান — সহজ, দ্রুত এবং ১০০% ফ্রি।',
      sugBtn: 'নতুন টুলের অনুরোধ করুন →'
    },
    hi: {
      pill: 'ToolVerse · तेज़, फ्री और 100% सुरक्षित',
      h1: "KP's ToolVerse में आपका स्वागत है — आपके रोज़मर्रा के कामों का स्मार्ट समाधान।",
      heroP: 'रोज़मर्रा के हर काम को कुछ ही सेकंड में हल करें — सटीक KB फ़ोटो, PDF मर्ज या अनलॉक, 4×6 शीट, QR कोड, पत्र और इनवॉइस 100% सुरक्षित अपने ब्राउज़र में।',
      btnBrowse: 'सभी टूल्स देखें ↓',
      btnNotices: '📢 लाइव परीक्षा और फ़ॉर्म नोटिस ↓',
      btnSuggest: 'नया टूल सुझाएं →',
      wsQuickTitle: '⚡ सबसे ज़्यादा इस्तेमाल होने वाले टूल्स',
      dropTitle: 'ऊपर या नीचे से कोई भी टूल चुनें और उसका पेज खोलें',
      dropSub: 'हर टूल का अपना अलग URL है (जैसे /tools/pdf-merge.html) ताकि आसानी से खोला और खोजा जा सके।',
      catKicker: '30 लाइव टूल्स · 100% ब्राउज़र में और फ्री',
      catTitle: 'सभी 30 दैनिक टूल्स',
      catSub: 'छात्रों, प्रोफेशनल्स, ऑफिस और दुनिया भर के रोज़मर्रा के कामों के लिए बिना लॉगिन साफ़-सुथरे टूल्स — नीचे खोजें या फ़िल्टर करें।',
      sugTitle: 'कोई और दैनिक टूल जोड़ना है?',
      sugSub: 'बताएं कि कौन-सा टूल आपका समय बचाएगा — सरल, तेज़ और 100% फ्री।',
      sugBtn: 'नए टूल का अनुरोध करें →'
    }
  };

  const TOOLS = {
    age: {
      en: {title:'Calculator Studio — Age, Rashi, Area & Daily',desc:'Exact age, Moon sign, numerology, state-wise land area, tile/paint, date diff, BMI & fuel cost.'},
      bn: {title:'ক্যালকুলেটর স্টুডিও — বয়স, রাশি, জমি ও দৈনন্দিন',desc:'সঠিক বয়স, জন্মরাশি, মূলাঙ্ক, রাজ্যভিত্তিক জমির মাপ, টাইলস/রঙ, BMI ও পেট্রোল খরচ।'},
      hi: {title:'कैलकुलेटर स्टूडियो — आयु, राशि, क्षेत्रफल और दैनिक',desc:'सही आयु, चंद्र राशि, मूलांक, राज्यवार ज़मीन, टाइल्स/पेंट, BMI और ईंधन खर्च।'}
    },
    math: {
      en: {title:'Math Studio',desc:'3-curve Graph Plotter, Scientific Calculator, Equation Solver, 2×2 Matrix, Stats & Unit Converter.'},
      bn: {title:'ম্যাথ স্টুডিও',desc:'গ্রাফ প্লটার, সায়েন্টিফিক ক্যালকুলেটর, সমীকরণ সমাধান, ম্যাট্রিক্স, পরিসংখ্যান ও একক রূপান্তর।'},
      hi: {title:'मैथ स्टूडियो',desc:'ग्राफ प्लॉटर, साइंटिफिक कैलकुलेटर, समीकरण सॉल्वर, मैट्रिक्स, सांख्यिकी और यूनिट कन्वर्टर।'}
    },
    pdf: {
      en:{title:'PDF Studio',desc:'Merge, split, compress, convert, organize, sign and print PDFs in one place.'},
      bn:{title:'পিডিএফ স্টুডিও',desc:'PDF জুড়ুন, ভাগ করুন, সাইজ কমান, ছবি বদলান ও সই করুন।'},
      hi:{title:'पीडीएफ स्टूडियो',desc:'PDF जोड़ें, बाँटें, छोटा करें और हस्ताक्षर करें।'}
    },
    kb: {
      en: { title: 'Image Studio', desc: 'Exact-KB resize, crop, filters, passport sheet, photo+sign, signature cleaner, privacy blur, ID card sheet and batch ZIP.' },
      bn: { title: 'ইমেজ স্টুডিও', desc: 'সঠিক KB সাইজ, ক্রপ, ফিল্টার, পাসপোর্ট শিট, ছবি+সই, স্বাক্ষর পরিষ্কার, ব্লার ও আইডি কার্ড শিট।' },
      hi: { title: 'इमेज स्टूडियो', desc: 'सटीक KB रिसाइज़, क्रॉप, फ़िल्टर, पासपोर्ट शीट, फ़ोटो+साइन, सिग्नेचर क्लीनर, ब्लर और ID कार्ड शीट।' }
    },
    qr: {
      en: { title: 'QR & Chat Studio', desc: 'Create UPI posters, Link/Wi-Fi/vCard QR, scan QR codes via camera or image & send direct WhatsApp messages.' },
      bn: { title: 'QR ও চ্যাট স্টুডিও', desc: 'UPI পোস্টার, লিংক/ওয়াই-ফাই QR তৈরি, স্ক্যান ও নম্বর সেভ না করেই হোয়াটসঅ্যাপ চ্যাট।' },
      hi: { title: 'QR और चैट स्टूडियो', desc: 'UPI पोस्टर, लिंक/वाई-फ़ाई QR बनाएं, स्कैन करें और बिना नंबर सेव किए WhatsApp चैट करें।' }
    },
    word: {
      en: { title: 'Word Counter & Case Converter', desc: 'Count words, characters, sentences, and reading time instantly, plus convert text to UPPERCASE, lowercase, or Title Case.' },
      bn: { title: 'ওয়ার্ড কাউন্টার ও কেস কনভার্টার', desc: 'শব্দ, অক্ষর, বাক্য ও পড়ার সময় হিসাব করুন এবং লেখাকে সহজে UPPERCASE, lowercase বা Title Case-এ বদলান।' },
      hi: { title: 'वर्ड काउंटर और केस कन्वर्टर', desc: 'शब्द, अक्षर, वाक्य और पढ़ने का समय गिनें, तथा टेक्स्ट को UPPERCASE, lowercase या Title Case में बदलें।' }
    },
    emi: {
      en: { title: 'Percentage, Discount & EMI Calculator', desc: 'Calculate percentages, shopping discounts, GST amounts, and monthly loan EMIs quickly on any device.' },
      bn: { title: 'শতাংশ, ডিসকাউন্ট ও EMI ক্যালকুলেটর', desc: 'শতাংশ, শপিং ডিসকাউন্ট, GST এবং মাসিক লোনের EMI হিসাব করুন কয়েক সেকেন্ডে।' },
      hi: { title: 'प्रतिशत, छूट और EMI कैलकुलेटर', desc: 'प्रतिशत, शॉपिंग डिस्काउंट, GST और मासिक लोन EMI कुछ ही सेकंड में निकालें।' }
    },
    sheet: {
      en: { title: 'Passport Photo 4×6 Printable Sheet', desc: 'Upload 1 photo → create a 6, 8, or 24-photo 4×6 / A4 sheet with cut lines ready to print anywhere.' },
      bn: { title: 'পাসপোর্ট সাইজ ৪×৬ ফটো শিট মেকার', desc: '১টি ছবি আপলোড করে ৬, ৮ বা ২৪ কপি পাসপোর্ট ফটোর প্রিন্ট-রেডি শিট বানান কয়েক সেকেন্ডে।' },
      hi: { title: 'पासपोर्ट फ़ोटो 4×6 प्रिंट शीट मेकर', desc: '1 फ़ोटो अपलोड करें और 6, 8 या 24 कॉपी की प्रिंट-रेडी पासपोर्ट शीट बनाएं।' }
    },
    sign: {
      en: { title: 'Signature Background Remover', desc: 'Snap a phone photo of your paper signature → strip paper background → download transparent PNG.' },
      bn: { title: 'স্বাক্ষর ব্যাকগ্রাউন্ড রিমুভার (PNG)', desc: 'সাদা কাগজে সইয়ের ছবি থেকে ব্যাকগ্রাউন্ড সরিয়ে স্বচ্ছ PNG ডাউনলোড করুন।' },
      hi: { title: 'हस्ताक्षर बैकग्राउंड रिमूवर (PNG)', desc: 'कागज़ पर किए हस्ताक्षर से बैकग्राउंड हटाकर साफ़ ट्रांसपेरेंट PNG डाउनलोड करें।' }
    },
    blur: {
      en: { title: 'Aadhaar & Screenshot Privacy Blur', desc: 'Drag blur or blackout boxes over sensitive ID numbers, phones, or faces before sharing safely.' },
      bn: { title: 'আধার ও স্ক্রিনশট প্রাইভেসি ব্লার', desc: 'শেয়ার করার আগে আইডি নম্বর বা ব্যক্তিগত তথ্য সহজে ব্লার বা কালো বক্স দিয়ে ঢাকুন।' },
      hi: { title: 'आधार और स्क्रीनशॉट प्राइवेसी ब्लर', desc: 'शेयर करने से पहले ज़रूरी नंबर या चेहरे को सुरक्षित तरीके से ब्लर करें।' }
    },
    wa: {
      en: { title: 'WhatsApp Direct Chat (No Save)', desc: 'Message any mobile number on WhatsApp immediately without saving temporary contacts.' },
      bn: { title: 'নম্বর সেভ না করে WhatsApp চ্যাট', desc: 'ফোনে নম্বর সেভ না করেই সরাসরি WhatsApp মেসেজ পাঠান ও লিঙ্ক কপি করুন।' },
      hi: { title: 'बिना नंबर सेव किए WhatsApp चैट', desc: 'फ़ोन में नंबर सेव किए बिना सीधे WhatsApp चैट शुरू करें।' }
    },
    pdfCompress: {
      en: { title: 'PDF Compressor', desc: 'Pick a size limit, reduce PDF size and compare quality before saving.' },
      bn: { title: 'PDF কম্প্রেসর', desc: 'সাইজের সীমা বেছে PDF ছোট করুন, তারপর মান যাচাই করে সেভ করুন।' },
      hi: { title: 'PDF कंप्रेसर', desc: 'मार्कशीट, सर्टिफिकेट या रिज़्यूमे PDF को ब्राउज़र में ही 100 KB, 200 KB या 500 KB तक छोटा करें।' }
    },
    ats: {
      en: { title: 'Offline Resume ATS & Keyword Matcher', desc: 'Compare your PDF or text resume against any Job Description to find missing keywords and ATS checks — 100% locally.' },
      bn: { title: 'অফলাইন রিজিউম ATS ও কীওয়ার্ড ম্যাচ', desc: 'কোনো সার্ভারে আপলোড ছাড়াই জব ডেসক্রিপশনের সাথে আপনার রিজিউমের কীওয়ার্ড ও ATS স্কোর যাচাই করুন।' },
      hi: { title: 'ऑफ़लाइन रिज़्यूमे ATS और कीवर्ड मैचर', desc: 'बिना किसी सर्वर पर अपलोड किए जॉब डिस्क्रिप्शन के साथ अपने रिज़्यूमे का ATS स्कोर और मिसिंग कीवर्ड जांचें।' }
    },
    unit: {
      en: { title: 'Unit & Indian Land Area Converter', desc: 'Convert Bigha, Katha, Decimal (Satak), Sq. Ft, Acre, Hectare, Length, Weight, Temperature, and Data Storage live.' },
      bn: { title: 'ইউনিট ও ভারতীয় জমির মাপ কনভার্টার', desc: 'বিঘা, কাঠা, শতক/ডেসিমেল, স্কয়ার ফুট, একর, দৈর্ঘ্য, ওজন ও তাপমাত্রার তাৎক্ষণিক হিসাব করুন।' },
      hi: { title: 'यूनिट और भारतीय भूमि माप कन्वर्टर', desc: 'बीघा, कट्ठा, डिसमिल, वर्ग फुट, एकड़, हेक्टेयर, लंबाई, वजन और तापमान तुरंत बदलें।' }
    },
    letter: {
      en: { title: 'Bengali & English Letter Maker', desc: 'Ready-to-print application letters for Gram Panchayat Pradhan, BDO, Bank Manager, School Principal, and Police Station (GD).' },
      bn: { title: 'বাংলা ও ইংরেজি আবেদনপত্র মেকার', desc: 'গ্রাম পঞ্চায়েত প্রধান, BDO, ব্যাংক ম্যানেজার, স্কুল ও থানার (GD) জন্য রেডি চিঠি তৈরি ও প্রিন্ট করুন।' },
      hi: { title: 'बंगाली और अंग्रेज़ी आवेदन पत्र मेकर', desc: 'ग्राम पंचायत प्रधान, BDO, बैंक मैनेजर, स्कूल और पुलिस स्टेशन (GD) के लिए तुरंत आवेदन पत्र बनाएं।' }
    },
    idCard: {
      en: { title: 'ID / PVC Card Print Sheet Maker', desc: 'Place Front & Back of Aadhaar, PAN, Voter ID, or Driving License on A4 or 4×6 at exact 85.6×54mm size.' },
      bn: { title: 'ID / PVC কার্ড প্রিন্ট শিট মেকার', desc: 'আধার, প্যান বা ভোটার কার্ডের সামনের ও পিছনের দিক সঠিক সাইজে A4 বা ৪×৬ শিটে সাজিয়ে প্রিন্ট করুন।' },
      hi: { title: 'ID / PVC कार्ड प्रिंट शीट मेकर', desc: 'आधार, पैन या वोटर कार्ड के फ्रंट और बैक को सही साइज़ में A4 या 4×6 शीट पर प्रिंट के लिए तैयार करें।' }
    },
    photoSign: {
      en: { title: 'Photo + Signature Joiner', desc: 'Combine Passport Photo and Signature into 1 single JPG under exact KB (50 KB, 80 KB, 100 KB) for govt & exam portals.' },
      bn: { title: 'ফটো ও স্বাক্ষর জয়েনার (১টি ছবি)', desc: 'পাসপোর্ট ফটো ও সই একসাথে জোড়া লাগিয়ে সরকারি ফর্মের জন্য নির্দিষ্ট KB-তে ১টি JPG বানান।' },
      hi: { title: 'फ़ोटो + हस्ताक्षर जॉइनर', desc: 'पासपोर्ट फ़ोटो और साइन को जोड़कर सरकारी फ़ॉर्म के लिए सटीक KB में 1 JPG बनाएं।' }
    },
    scanFix: {
      en: { title: 'Document & Mark-Sheet Scan Fix', desc: 'Turn dark or yellow phone photos of mark sheets, deeds, and certificates into crisp white-paper scans.' },
      bn: { title: 'ডকুমেন্ট ও মার্কশিট স্ক্যান এনহ্যান্সার', desc: 'ফোনে তোলা অন্ধকার বা হলদেটে ডকুমেন্টের ছবিকে পরিষ্কার সাদা স্ক্যানের মতো উজ্জ্বল করুন।' },
      hi: { title: 'डॉक्यूमेंट और मार्कशीट स्कैन एनहांसर', desc: 'फ़ोन से खींची धुंधली या पीली फ़ोटो को साफ़ सफेद स्कैन जैसा बनाएं।' }
    },
    biodata: {
      en: { title: 'Career & Docs Studio', desc: 'Printable Job Resume & Marriage Biodata, offline ATS keyword matcher & Bengali/English letters.' },
      bn: { title: 'ক্যারিয়ার ও চিঠি স্টুডিও', desc: 'চাকরি ও বিয়ের বায়োডাটা, অফলাইন ATS স্কোর এবং বাংলা ও ইংরেজি আবেদনপত্র।' },
      hi: { title: 'करियर और लेटर स्टूडियो', desc: 'रिज़्यूमे व मैरिज बायोडाटा, ऑफ़लाइन ATS स्कोर और आवेदन पत्र।' }
    },
    receipt: {
      en: { title: 'Receipt Maker & Cash Note Counter', desc: 'Print or WhatsApp itemized customer bills plus count ₹500–₹10 cash notes & UPI tally at closing.' },
      bn: { title: 'বিল রসিদ ও ক্যাশ নোট কাউন্টার', desc: 'গ্রাহকের বিল প্রিন্ট বা WhatsApp করুন এবং দিনের শেষে ₹৫০০–₹১০ নোট ও UPI হিসাব মেলাতে ব্যবহার করুন।' },
      hi: { title: 'बिल रसीद और कैश नोट काउंटर', desc: 'ग्राहक का बिल प्रिंट या WhatsApp करें और दिन के अंत में ₹500–₹10 नोट व UPI जोड़ें।' }
    },
    pdfOrg: {
      en: { title: 'PDF Page Rotator & Deleter', desc: 'Fix upside-down or sideways scanned pages, delete blank pages, and reorder PDF pages visually.' },
      bn: { title: 'PDF পেজ রোটেটর ও ডিলিটার', desc: 'উল্টো বা বাঁকা স্ক্যান করা PDF পেজ সোজা করুন, অপ্রয়োজনীয় পেজ ডিলিট ও ক্রম ঠিক করুন।' },
      hi: { title: 'PDF पेज रोटेटर और डिलीटर', desc: 'उलटे या तिरछे स्कैन किए गए PDF पेज घुमाएं, खाली पेज हटाएं और क्रम बदलें।' }
    },
    stamp: {
      en: { title: 'SELF ATTESTED & Watermark Stamper', desc: 'Stamp “SELF ATTESTED”, “FOR BANK KYC ONLY”, or custom watermark + date onto any ID copy.' },
      bn: { title: 'SELF ATTESTED ও ওয়াটারমার্ক স্ট্যাম্প', desc: 'আধার বা সার্টিফিকেটের কপিতে “SELF ATTESTED” বা কাস্টম স্ট্যাম্প ও তারিখ বসান।' },
      hi: { title: 'SELF ATTESTED और वॉटरमार्क स्टैम्प', desc: 'आधार या डॉक्यूमेंट कॉपी पर “SELF ATTESTED” या कस्टम वॉटरमार्क व तारीख़ लगाएं।' }
    },
    pdfNup: {
      en: { title: 'PDF Print Layout', desc: 'Fit 2, 4, 6 or 8 pages per sheet. Preview your print layout.' },
      bn: { title: '২-ইন-১ ও ৪-ইন-১ PDF পেপার সেভার', desc: 'নোটস প্রিন্টের খরচ কমাতে ১টি A4 কাগজে ২টি বা ৪টি PDF পেজ একসাথে সাজান।' },
      hi: { title: '2-इन-1 और 4-इन-1 PDF पेपर सेवर', desc: 'नोट्स प्रिंट का खर्च बचाने के लिए 1 A4 शीट पर 2 या 4 PDF पेज सेट करें।' }
    },
    gstInv: {
      en: { title: 'Business & Bill Studio', desc: 'A4 GST invoices, cash note counter, bank cheque words helper & printable TO-LET/notice posters.' },
      bn: { title: 'বিল ও ব্যবসা স্টুডিও', desc: 'A4 GST বিল, নোট গণনা, চেকে কথায় টাকা ও TO-LET/নোটিশ পোস্টার।' },
      hi: { title: 'बिल और बिज़नेस स्टूडियो', desc: 'A4 GST बिल, नोट काउंटर, चेक शब्द सहायक और TO-LET/नोटिस पोस्टर।' }
    },
    cheque: {
      en: { title: 'Bank Cheque & Challan Helper', desc: 'Convert Rupees to exact English words (Lakhs & Crores) with a live visual cheque placement guide.' },
      bn: { title: 'ব্যাংক চেক ও চালান হেল্পার', desc: 'লক্ষ ও কোটি অনুযায়ী টাকার অঙ্ক সঠিক ইংরেজি কথায় দেখুন ও চেক লেখার গাইড পান।' },
      hi: { title: 'बैंक चेक और चालान हेल्पर', desc: 'लाख और करोड़ में रुपये को सही अंग्रेज़ी शब्दों में बदलें और चेक भरने की गाइड देखें।' }
    },
    formPad: {
      en: { title: 'Form Studio', desc: 'Govt, exam & college form helper: document checklists, self-attested stamper, scratchpad, formatters, letters & quick file prep.' },
      bn: { title: 'ফর্ম স্টুডিও', desc: 'সরকারি, পরীক্ষা ও কলেজ ফর্মের চেকলিস্ট, সেলফ অ্যাটেস্টেড স্ট্যাম্প, স্ক্র্যাচপ্যাড, ফরম্যাটার ও আবেদনপত্র।' },
      hi: { title: 'फ़ॉर्म स्टूडियो', desc: 'सरकारी, परीक्षा और कॉलेज फ़ॉर्म चेकलिस्ट, सेल्फ़ अटेस्टेड स्टैम्प, स्क्रैचपैड, फ़ॉर्मैटर और आवेदन।' }
    },
    pdfUnlock: {
      en: { title: 'e-Aadhaar & Bank PDF Unlocker', desc: 'Enter your known PDF password once to save an unlocked, print-ready copy for e-Aadhaar, e-PAN, or Bank PDFs.' },
      bn: { title: 'ই-আধার ও ব্যাংক PDF আনলকার', desc: 'আপনার জানা পাসওয়ার্ড দিয়ে ই-আধার বা ব্যাংক PDF-এর লক সরিয়ে প্রিন্ট-রেডি PDF ডাউনলোড করুন।' },
      hi: { title: 'ई-आधार और बैंक PDF अनलॉकर', desc: 'अपना पासवर्ड डालकर ई-आधार, ई-पैन या बैंक PDF को प्रिंट और मर्ज के लिए अनलॉक करें।' }
    },
    invest: {
      en: { title: 'FD, RD, SIP & PPF Calculator', desc: 'Compare Bank Fixed Deposit, Post Office RD, PPF, and Monthly SIP — see exact invested amount vs maturity value.' },
      bn: { title: 'FD, RD, SIP ও PPF ক্যালকুলেটর', desc: 'ব্যাংক FD, পোস্ট অফিস RD, PPF এবং মাসিক SIP-এর মেয়াদ শেষে প্রাপ্ত টাকার হিসাব করুন।' },
      hi: { title: 'FD, RD, SIP और PPF कैलकुलेटर', desc: 'बैंक FD, पोस्ट ऑफिस RD, PPF और मासिक SIP का मैच्योरिटी अमाउंट तुरंत निकालें।' }
    },
    qrScan: {
      en: { title: 'QR Code Reader (Image / Webcam)', desc: 'Decode any QR code from a WhatsApp screenshot, photo, or PC webcam right on your monitor — no phone needed.' },
      bn: { title: 'QR কোড স্ক্যানার (ছবি / ওয়েবক্যাম)', desc: 'হোয়াটসঅ্যাপ স্ক্রিনশট বা ওয়েবক্যাম থেকে সরাসরি কম্পিউটারেই যেকোনো QR কোড পড়ুন।' },
      hi: { title: 'QR कोड स्कैनर (इमेज / वेबकैम)', desc: 'व्हाट्सएप स्क्रीनशॉट या वेबकैम से सीधे कंप्यूटर पर कोई भी QR कोड पढ़ें।' }
    },
    notice: {
      en: { title: 'TO-LET & Notice Poster Maker', desc: 'Create bold Bengali & English A4 flyers for Room Rent (ঘর ভাড়া), Tuition Batches, or Shop Notices in 20 seconds.' },
      bn: { title: 'ঘর ভাড়া (TO-LET) ও নোটিশ পোস্টার মেকার', desc: 'ঘর ভাড়া, টিউশন ব্যাচ বা দোকানের জরুরি বিজ্ঞপ্তির জন্য বাংলা ও ইংরেজি A4 পোস্টার বানান।' },
      hi: { title: 'TO-LET और नोटिस पोस्टर मेकर', desc: 'किराए के कमरे (TO-LET), ट्यूशन या दुकान के नोटिस के लिए A4 पोस्टर 20 सेकंड में बनाएं।' }
    },
    hwTest: {
      en: { title: 'PC Keyboard, Mic, Cam & Screen Test', desc: '5-second browser diagnostic for stuck keys, microphone audio level, webcam feed, and dead screen pixels.' },
      bn: { title: 'পিসি কিবোর্ড, মাইক, ক্যামেরা ও স্ক্রিন টেস্ট', desc: 'কিবোর্ড বাটন, মাইক্রোফোন, ওয়েবক্যাম এবং মনিটরের ডেড পিক্সেল ৫ সেকেন্ডে পরীক্ষা করুন।' },
      hi: { title: 'PC कीबोर्ड, माइक, कैमरा और स्क्रीन टेस्ट', desc: 'कीबोर्ड बटन, माइक आवाज, वेबकैम और स्क्रीन डेड पिक्सल 5 सेकंड में जांचें।' }
    }
  };

  function detectToolKey() {
    const p = location.pathname.toLowerCase();
    if (p.includes('age-calculator')) return 'age';
    if (p.includes('math-studio')) return 'math';
    if (p.includes('pdf-merge') || p.includes('pdf-editor')) return 'pdf';
    if (p.includes('image-resizer')) return 'kb';
    if (p.includes('qr-generator')) return 'qr';
    if (p.includes('word-counter')) return 'word';
    if (p.includes('percentage-emi')) return 'emi';
    if (p.includes('passport-sheet')) return 'sheet';
    if (p.includes('signature-cleaner')) return 'sign';
    if (p.includes('privacy-blur')) return 'blur';
    if (p.includes('whatsapp-direct')) return 'wa';
    if (p.includes('pdf-compressor')) return 'pdfCompress';
    if (p.includes('ats-checker')) return 'ats';
    if (p.includes('unit-converter')) return 'unit';
    if (p.includes('letter-maker')) return 'letter';
    if (p.includes('id-card-sheet')) return 'idCard';
    if (p.includes('photo-sign-joiner')) return 'photoSign';
    if (p.includes('biodata-maker')) return 'biodata';
    if (p.includes('receipt-cash')) return 'receipt';
    if (p.includes('pdf-organizer')) return 'pdfOrg';
    if (p.includes('self-attested')) return 'stamp';
    if (p.includes('pdf-nup')) return 'pdfNup';
    if (p.includes('gst-invoice')) return 'gstInv';
    if (p.includes('cheque-helper')) return 'cheque';
    if (p.includes('form-pad')) return 'formPad';
    if (p.includes('pdf-unlocker')) return 'pdfUnlock';
    if (p.includes('investment-calc')) return 'invest';
    if (p.includes('qr-scanner')) return 'qrScan';
    if (p.includes('notice-maker')) return 'notice';
    if (p.includes('hardware-tester')) return 'hwTest';
    return null;
  }

  function injectBar() {
    const nav = document.querySelector('.hub-back-nav');
    if (!nav || document.getElementById('kp-global-lang')) return;
    const bar = document.createElement('div');
    bar.id = 'kp-global-lang';
    bar.className = 'hub-filter-bar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Select language / ভাষা / भाषा');
    bar.style.margin = '0';
    [['en', 'EN'], ['bn', 'বাংলা'], ['hi', 'हिन्दी']].forEach(([code, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.kplang = code;
      b.textContent = label;
      b.classList.toggle('active', code === lang);
      b.setAttribute('aria-pressed', String(code === lang));
      b.addEventListener('click', () => setLang(code));
      bar.append(b);
    });
    const right = document.createElement('div');
    right.className = 'kp-nav-right';
    right.append(bar);
    const siBtn = document.createElement('button');
    siBtn.type = 'button';
    siBtn.id = 'kp-top-signin';
    siBtn.className = 'kp-top-signin';
    siBtn.setAttribute('aria-label', 'Sign in or Register (Coming soon)');
    siBtn.innerHTML = '<span class="kp-ts-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg></span><span>Sign in / Register</span><span class="kp-ts-soon">SOON</span>';
    siBtn.addEventListener('click', () => {
      const drBtn = document.getElementById('kp-dr-login-btn');
      if (drBtn) { drBtn.click(); return; }
      alert('Account Login, Register & Cloud Sync is coming soon to KP ToolVerse!');
    });
    right.append(siBtn);
    nav.append(right);
  }

  function updateLinks() {
    document.querySelectorAll('a[href]').forEach(a => {
      const raw = a.getAttribute('href') || '';
      if (!/^\/?(?:daily-tools|tools\/[a-z0-9-]+)\.html(?:\?|$|#)/.test(raw)) return;
      try {
        const u = new URL(a.href, location.origin);
        if (lang === 'en') u.searchParams.delete('lang');
        else u.searchParams.set('lang', lang);
        a.href = u.pathname + u.search + u.hash;
      } catch {}
    });
  }

  function pageLabels(dict) {
    if (lang !== 'en' || !document.getElementById('age-calc')) return dict[lang] || dict.en;
    return Object.fromEntries(Object.entries(dict.en).map(([key,value]) => {
      const bn = dict.bn?.[key];
      return [key, typeof bn === 'string' && bn !== value ? value + ' (' + bn + ')' : value];
    }));
  }

  function applyPage() {
    const c = pageLabels(COMMON);
    document.documentElement.lang = lang === 'bn' ? 'bn' : lang === 'hi' ? 'hi' : 'en';
    const main = document.querySelector('main');
    if (main) main.style.fontFamily = "'DM Sans', 'Noto Sans Bengali', 'Noto Sans Devanagari', system-ui, sans-serif";

    const back = document.querySelector('.hub-back-link');
    const isHub = location.pathname.toLowerCase().includes('daily-tools') || !detectToolKey();
    if (back) back.textContent = isHub ? c.backHome : c.backTools;

    const toolKey = detectToolKey();
    if(back && document.body.classList.contains('ks-page'))back.textContent=lang==='hi'?'← सभी टूल':lang==='bn'?'← সব টুল':'← Tools (সব টুল)';
    if (isHub) {
      const h = HUB[lang] || HUB.en;
      const pill = document.querySelector('.hub-live-pill');
      if (pill) {
        const dot = pill.querySelector('.hub-live-dot');
        pill.replaceChildren(...(dot ? [dot] : []), document.createTextNode(h.pill));
      }
      const h1 = document.getElementById('dt-hero-title');
      if (h1?.querySelector('#kp-hero-rot')) h1.setAttribute('aria-label', h.h1);
      else if (h1) h1.textContent = h.h1;
      const hp = document.querySelector('.hub-hero-copy p');
      if (hp) hp.textContent = h.heroP;
      const btns = document.querySelectorAll('.hub-hero-copy .biz-actions a');
      if (btns[0]) btns[0].textContent = h.btnBrowse;
      if (btns[1]) btns[1].textContent = h.btnNotices;
      if (btns[2]) btns[2].textContent = h.btnSuggest;

      const wsT = document.getElementById('workspace-preview-title');
      if (wsT) wsT.textContent = h.wsQuickTitle;
      const wsPriv = document.querySelector('.dt-pill-private');
      if (wsPriv) wsPriv.textContent = c.wsPrivate;
      const dzS = document.querySelector('.dt-dropzone strong');
      if (dzS) dzS.textContent = h.dropTitle;
      const dzP = document.querySelector('.dt-dropzone span');
      if (dzP) dzP.textContent = h.dropSub;

      const catK = document.querySelector('#tools-catalog .biz-kicker');
      if (catK) catK.textContent = h.catKicker;
      const catT = document.getElementById('dt-catalog-title');
      if (catT) catT.textContent = h.catTitle;
      const catP = catT?.nextElementSibling;
      if (catP) catP.textContent = h.catSub;

      const mapIds = { age: 'age', 'pdf-merge': 'pdf', 'image-kb': 'kb', qr: 'qr', words: 'word', calc: 'emi', 'passport-sheet': 'sheet', 'signature-cleaner': 'sign', 'privacy-blur': 'blur', 'whatsapp-direct': 'wa', 'pdf-compressor': 'pdfCompress', 'ats-checker': 'ats', 'unit-converter': 'unit', 'letter-maker': 'letter', 'id-card-sheet': 'idCard', 'photo-sign-joiner': 'photoSign', 'biodata-maker': 'biodata', 'receipt-cash': 'receipt', 'pdf-organizer': 'pdfOrg', 'self-attested': 'stamp', 'pdf-nup': 'pdfNup', 'gst-invoice': 'gstInv', 'cheque-helper': 'cheque', 'form-pad': 'formPad', 'pdf-unlocker': 'pdfUnlock', 'investment-calc': 'invest', 'qr-scanner': 'qrScan', 'notice-maker': 'notice', 'hardware-tester': 'hwTest' };
      Object.entries(mapIds).forEach(([id, k]) => {
        const card = document.getElementById(id);
        if (!card || !TOOLS[k]) return;
        const t = TOOLS[k][lang] || TOOLS[k].en;
        const st = card.querySelector('.hub-status'); if (st) st.textContent = c.previewSlot;
        const h3 = card.querySelector('h3'); if (h3) h3.textContent = t.title;
        const p = card.querySelector('p'); if (p) p.textContent = t.desc;
        const a = card.querySelector('.biz-btn'); if (a) a.textContent = c.openTool;
      });
      const sugT = document.getElementById('dt-suggest-title');
      if (sugT) {
        sugT.textContent = h.sugTitle;
        const sp = sugT.nextElementSibling; if (sp) sp.textContent = h.sugSub;
        const sBtns = sugT.parentElement?.querySelectorAll('.biz-actions a');
        if (sBtns?.[0]) sBtns[0].textContent = h.sugBtn;
        if (sBtns?.[1]) sBtns[1].textContent = c.backHome;
      }
    } else if (toolKey && TOOLS[toolKey]) {
      const t = pageLabels(TOOLS[toolKey]);
      const h1 = document.getElementById('tool-title');
      if (h1) h1.textContent = t.title;
      const hp = document.querySelector('.hub-hero-copy p');
      if (hp) hp.textContent = t.desc;
      const wsT = document.getElementById('workspace-title');
      if (wsT) wsT.textContent = c.wsPreview;
      const wsSt = wsT?.nextElementSibling;
      if (wsSt) wsSt.textContent = c.wsReady;
      const fh = document.getElementById('form-help-title');
      if (fh) {
        const box = fh.closest('.biz-final');
        const badge = box?.querySelector('.hub-status'); if (badge) badge.textContent = c.custBadge;
        fh.textContent = c.custTitle;
        const fp = fh.nextElementSibling; if (fp) fp.textContent = c.custDesc;
        const fas = box?.querySelectorAll('.biz-actions a');
        if (fas?.[0]) fas[0].textContent = c.custBtn1;
        if (fas?.[1]) fas[1].textContent = c.custBtn2;
      }
      const faqT = document.getElementById('faq-title');
      if (faqT) faqT.textContent = c.faqTitle;
      const moreT = document.getElementById('more-tools-title');
      if (moreT) moreT.textContent = c.moreTools;

      const hrefToKey = [
        ['age-calculator', 'age'], ['pdf-merge', 'pdf'], ['image-resizer', 'kb'],
        ['qr-generator', 'qr'], ['word-counter', 'word'], ['percentage-emi', 'emi'],
        ['pdf-compressor', 'pdfCompress'], ['ats-checker', 'ats'], ['unit-converter', 'unit'],
        ['letter-maker', 'letter'], ['id-card-sheet', 'idCard'], ['photo-sign-joiner', 'photoSign'],
        ['biodata-maker', 'biodata'], ['receipt-cash', 'receipt'], ['pdf-organizer', 'pdfOrg'], ['self-attested', 'stamp'], ['pdf-nup', 'pdfNup'],
        ['gst-invoice', 'gstInv'], ['cheque-helper', 'cheque'], ['form-pad', 'formPad'], ['pdf-unlocker', 'pdfUnlock'],
        ['investment-calc', 'invest'], ['qr-scanner', 'qrScan'], ['notice-maker', 'notice'], ['hardware-tester', 'hwTest']
      ];
      document.querySelectorAll(toolKey === 'age'
        ? 'section[aria-labelledby="more-tools-title"] .biz-grid a'
        : '#more-tools-title ~ .biz-grid a, main section:last-of-type .biz-grid a').forEach(card => {
        const hr = card.getAttribute('href') || '';
        const match = hrefToKey.find(([slug]) => hr.includes(slug));
        if (!match) return;
        const item = pageLabels(TOOLS[match[1]]);
        const st = card.querySelector('.hub-status'); if (st) st.textContent = c.previewSlot;
        const h3 = card.querySelector('h3'); if (h3) h3.textContent = item.title;
        const p = card.querySelector('p'); if (p) p.textContent = item.desc;
      });
    }

    document.querySelectorAll('#kp-global-lang button[data-kplang]').forEach(b => {
      const on = b.dataset.kplang === lang;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    updateLinks();
  }

  function setLang(next) {
    lang = LANGS.includes(next) ? next : 'en';
    window.KP_TOOLS_LANG = lang;
    try { localStorage.setItem(KEY, lang); } catch {}
    try {
      const u = new URL(location.href);
      if (lang === 'en') u.searchParams.delete('lang');
      else u.searchParams.set('lang', lang);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch {}
    applyPage();
    window.dispatchEvent(new CustomEvent('kp:langchange', { detail: { lang } }));
  }

  function injectQuickSearch() {
    if (document.getElementById('tv-qk-dlg')) return;
    const CATALOG = [
      {t:'Image Studio — Resize, Exact KB & Transparent BG',k:'image picture pic photo resize kb pan ssc wbcs ibps rrb neet upsc aadhaar hd restore face crop bg white blue background remove remove bg bg remover transparent transparent picture clear png portrait',u:'/tools/image-resizer.html'},
      {t:'Transparent Picture / Background Remover (Human Photos)',k:'transparent picture transparent photo remove background bg remover clear png cutout portrait human photo',u:'/tools/image-resizer.html#resize'},
      {t:'Passport Photo Sheet (300 DPI)',k:'passport photo picture 4x6 a4 print sheet 35x45 cut hairline',u:'/tools/image-resizer.html#passport'},
      {t:'Signature Cleaner (Pure White & Transparent PNG)',k:'signature sign transparent signature transparent sign clean white png remove background bg remove despeckle pan ssc ibps সই সিগনেচার স্বচ্ছ',u:'/tools/image-resizer.html#sign'},
      {t:'ID / PVC Card Sheet (Front & Back)',k:'id card pvc aadhaar pan voter front back print',u:'/tools/image-resizer.html#idcard'},
      {t:'Photo + Signature Joiner',k:'photo sign signature join merge exam combined',u:'/tools/image-resizer.html#join'},
      {t:'Aadhaar Privacy Blur',k:'blur hide privacy aadhaar redact',u:'/tools/image-resizer.html#blur'},
      {t:'Draw & Text on Photos',k:'draw pen highlight arrow box markup text name annotate photo ছবি আঁকা নাম লিখুন',u:'/tools/image-resizer.html#draw'},
      {t:'Exam Photo & Signature',k:'exam photo signature size ssc upsc ibps wbpsc neet পরীক্ষার ছবি সই',u:'/tools/ssc-photo-resizer.html'},
      {t:'Batch Image Resize & ZIP',k:'batch zip multiple bulk resize convert',u:'/tools/image-resizer.html#batch'},
      {t:'Pro Visual PDF Editor (Rotate & Sign)',k:'pdf edit text replace whiteout redact highlight sign signature rotate rotate signature straighten',u:'/tools/pdf-editor.html'},
      {t:'PDF Studio — Merge, Split & Compress',k:'pdf merge split compress extract unlock protect convert jpg reader night mode',u:'/tools/pdf-merge.html'},
      {t:'KP Greeting & Royal Wedding Card Studio',k:'greeting greetings wishes new year 2027 birthday 20th anniversary wedding marriage invitation card বিয়ের কার্ড বিয়ের কার্ড নববর্ষ জন্মদিন',u:'/tools/greetings.html'},
      {t:'বাংলা পঞ্জিকা — Bengali Calendar & Panjika',k:'bengali calendar panjika holiday marriage biye tithi ekadashi purnima amavasya date converter বাংলা পঞ্জিকা বিবাহ',u:'/tools/bengali-calendar.html'},
      {t:'Form Studio — Self-Attested & Signature Only Stamp',k:'form letter bdo bank police gd leave hindi bengali english self attest self attested stamp kyc signature only only signature hide box add sign pdf',u:'/tools/form-pad.html'},
      {t:'Career Studio — Resume & Biodata (10 Templates)',k:'cv resume biodata marriage biye fresher pdf word template',u:'/tools/biodata-maker.html'},
      {t:'Smart NLP ATS Resume Checker',k:'ats resume checker score keyword pdf match job',u:'/tools/biodata-maker.html#ats'},
      {t:'Business Studio — GST Invoice & Receipt',k:'gst invoice bill receipt upi qr cash note reminder notice poster',u:'/tools/gst-invoice.html'},
      {t:'QR Studio — UPI Poster, Scanner & WhatsApp',k:'qr code upi wifi vcard scan whatsapp bulk mail',u:'/tools/qr-generator.html'},
      {t:'Math Studio — Graph Plotter (3 Curves)',k:'math graph plot integral area roots sin cos tan zoom png',u:'/tools/math-studio.html#graph'},
      {t:'Math Studio — Scientific Calculator',k:'scientific calculator sin cos tan log ln sqrt factorial deg rad',u:'/tools/math-studio.html#sci'},
      {t:'Math Studio — Equation Solver',k:'equation solver quadratic linear roots discriminant',u:'/tools/math-studio.html#solver'},
      {t:'Math Studio — 2×2 Matrix Calculator',k:'matrix determinant inverse transpose multiply',u:'/tools/math-studio.html#matrix'},
      {t:'Math Studio — Statistics & Chart',k:'stats mean median mode variance std dev chart',u:'/tools/math-studio.html#stats'},
      {t:'Calculator Studio — Age & Rashi',k:'age rashi kundli nakshatra numerology birthday',u:'/tools/age-calculator.html'},
      {t:'Land Area Converter (WB / State-Wise)',k:'area land katha bigha decimal shotok acre sqft tile paint',u:'/tools/age-calculator.html#area-calc'},
      {t:'Daily Life — Date Diff, BMI & Fuel Cost',k:'daily date diff bmi weight height fuel petrol trip split',u:'/tools/age-calculator.html#daily-calc'},
      {t:'Percentage, GST & EMI Calculator',k:'percentage marks discount gst loan emi',u:'/tools/percentage-emi.html'},
      {t:'SIP, FD & Compound Interest',k:'sip fd rd investment compound interest',u:'/tools/investment-calc.html'},
      {t:'Word Counter & Text Tools',k:'word counter character text essay',u:'/tools/word-counter.html'},
      {t:'Unit Converter (Math Studio)',k:'unit converter length weight temp speed data',u:'/tools/math-studio.html#units'},
      {t:'Hardware Tester',k:'hardware test mic camera keyboard speaker screen',u:'/tools/hardware-tester.html'}
    ];

    // Save current tool into Recent Tools history (max 6)
    const RKEY = 'tv_recent_tools';
    let recent = [];
    try { recent = JSON.parse(localStorage.getItem(RKEY) || '[]'); if (!Array.isArray(recent)) recent = []; } catch { recent = []; }
    const curPath = location.pathname;
    const matched = CATALOG.find(x => x.u.split('#')[0] === curPath);
    if (matched) {
      recent = [{t: matched.t, u: matched.u}, ...recent.filter(r => r.u !== matched.u)].slice(0, 6);
      try { localStorage.setItem(RKEY, JSON.stringify(recent)); } catch {}
    }

    // Inject compact Search + optional PWA Install buttons in .hub-back-nav
    const nav = document.querySelector('.hub-back-nav');
    const qkBtn = document.createElement('button');
    qkBtn.type = 'button'; qkBtn.id = 'tv-qk-btn';
    qkBtn.innerHTML = '⌕ Search<span class="tv-qk-hint"> (Ctrl+K)</span>';
    qkBtn.style.cssText = 'cursor:pointer;padding:6px 11px;border-radius:999px;border:1.8px solid #191931;background:#ffda70;color:#191931;font:800 12px/1.2 inherit;box-shadow:2px 2px 0 #191931';

    // Device-aware smart App Download / Install buttons (zero user confusion)
    const ua = navigator.userAgent || '';
    const isAndroid = /Android/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    let deferredPrompt = null;
    const apkBtn = document.createElement('a');
    apkBtn.id = 'tv-apk-btn';
    apkBtn.href = bundledApk;
    apkBtn.setAttribute('download', bundledApk.split('/').pop());
    apkBtn.setAttribute('rel', 'noopener');
    apkBtn.setAttribute('title', '100% safe & zero ads — if Chrome shows the standard APK warning, tap Download anyway.');
    apkBtn.textContent = isAndroid ? '🤖 Download Android App' : '🤖 Android APK';
    apkBtn.style.cssText = 'display:inline-flex;align-items:center;cursor:pointer;min-height:36px;padding:7px 14px;border-radius:999px;border:2px solid #191931;background:linear-gradient(120deg,#059669,#0d9488);color:#fff;font:800 12.5px/1.2 inherit;box-shadow:2px 3px 0 #191931;text-decoration:none;letter-spacing:.01em;touch-action:manipulation';

    const apkHint = document.createElement('span');
    apkHint.id = 'tv-apk-hint';
    apkHint.textContent = '100% safe · Tap "Download anyway" if Chrome asks';
    apkHint.style.cssText = 'font:700 10.5px/1.2 inherit;color:#475569;letter-spacing:.01em;white-space:nowrap';
    apkHint.hidden = IS_PWA || isIOS;

    // Fetch latest GitHub Release APK URL, version & size automatically (cached 10 min; public DL count hidden for clean UI — owner sees it in analytics.html)
    if (!IS_PWA && !isIOS) {
      const CKEY = 'tv_apk_latest_meta';
      const applyLatest = (meta) => {
        if (!meta) return;
        if (!isReleaseApk(meta.url)) return;
        apkBtn.href = meta.url;
        try { localStorage.setItem('kp-last-release-apk', JSON.stringify({url:meta.url})); } catch {}
        if (meta.name) apkBtn.setAttribute('download', meta.name);
        const ver = meta.tag ? ` ${meta.tag}` : ' v2.0';
        const sz = meta.mb ? ` (${meta.mb} MB)` : '';
        apkBtn.textContent = isAndroid
          ? `🤖 Download Android App${ver}${sz}`
          : `🤖 Android APK${ver}${sz}`;
      };
      try {
        const hit = JSON.parse(sessionStorage.getItem(CKEY) || 'null');
        if (hit && Date.now() - hit.t < 600000) applyLatest(hit);
        else {
          fetch('https://api.github.com/repos/kananpandit02/kp_portfolio/releases/latest')
            .then(r => r.ok ? r.json() : null)
            .then(rel => {
              const asset = (rel?.assets || []).find(a => /\.apk$/i.test(a.name || ''));
              if (!asset) return;
              const meta = {
                url: asset.browser_download_url || apkBtn.href,
                name: asset.name || 'KP-ToolVerse.apk',
                tag: String(rel?.tag_name || '').trim(),
                mb: asset.size ? (asset.size / 1048576).toFixed(1).replace(/\.0$/, '') : '',
                t: Date.now()
              };
              try { sessionStorage.setItem(CKEY, JSON.stringify(meta)); } catch {}
              applyLatest(meta);
            }).catch(() => {});
        }
      } catch {}
    }

    const instBtn = document.createElement('button');
    instBtn.type = 'button'; instBtn.id = 'tv-pwa-btn';
    instBtn.textContent = isIOS ? '📲 Install on iPhone (ফোনে রাখুন)' : '💻 Install App (ফোনে/PC-তে রাখুন)';
    instBtn.style.cssText = 'cursor:pointer;min-height:36px;padding:7px 14px;border-radius:999px;border:2px solid #191931;background:linear-gradient(120deg,#4f46e5,#7c3aed);color:#fff;font:800 12.5px/1.2 inherit;box-shadow:2px 3px 0 #191931;letter-spacing:.01em;touch-action:manipulation';

    if (IS_PWA) {
      apkBtn.hidden = true;
      instBtn.hidden = true;
    } else if (isAndroid) {
      // Android: highlight only the 1-tap APK download (zero confusion!)
      instBtn.hidden = true;
    } else if (isIOS) {
      // iOS: hide useless Android APK button, show iPhone Safari guide
      apkBtn.hidden = true;
    }
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; });
    window.addEventListener('appinstalled', () => { instBtn.hidden = true; apkBtn.hidden = true; apkHint.hidden = true; });
    instBtn.onclick = async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch {}
        deferredPrompt = null; instBtn.hidden = true;
        return;
      }
      if (isIOS) {
        alert('Install KP ToolVerse on iPhone / iPad:\n1. Tap the Share button (↑) at the bottom of Safari\n2. Scroll down & tap "Add to Home Screen"\n3. Tap "Add" — done! Full-screen app icon ready.');
        return;
      }
      alert('Install KP ToolVerse App:\n• Chrome / Edge (PC): Click ⊕ in address bar or ⋮ → Install KP ToolVerse\n• Android Phone: Use the "Android APK (3.4 MB)" button to install directly!');
    };

    if (nav) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap';
      wrap.append(qkBtn, apkBtn, instBtn);
      if (location.pathname.startsWith('/daily-tools')) {
        const share = document.createElement('button');
        share.type = 'button';
        share.id = 'tv-share-app';
        share.className = 'tv-mini-pill';
        share.textContent = '↗ Share App';
        share.onclick = window.kpShareApp;
        wrap.append(share);
      }
      wrap.append(apkHint);
      nav.append(wrap);
    }

    // Spotlight / Raycast-Style Interactive Quick Search Dialog
    const dlg = document.createElement('dialog');
    dlg.id = 'tv-qk-dlg';
    dlg.className = 'tv-qk-dlg';
    dlg.innerHTML = `
      <div class="tv-qk-head">
        <span class="tv-qk-ico" aria-hidden="true">⌕</span>
        <input id="tv-qk-in" type="search" placeholder="Search or speak: বাংলা ক্যালেন্ডার, ফটো এডিট, PDF…" autocomplete="off" />
        <button type="button" id="tv-qk-mic" aria-label="Voice search (বাংলা / English)" title="Voice search" style="width:34px;height:34px;border-radius:50%;border:1px solid rgba(37,99,235,.28);background:rgba(37,99,235,.10);color:#2563eb;display:grid;place-items:center;cursor:pointer;flex:none;transition:.15s">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
        </button>
        <button type="button" id="tv-qk-x" aria-label="Close search">✕</button>
      </div>
      <div class="tv-qk-chips" id="tv-qk-chips" aria-label="Quick search shortcuts">
        ${['PAN', 'PDF', 'Passport', 'Bigha', 'CV', 'Graph', 'GST', 'Unlock'].map(q => `<button type="button" class="tv-qk-chip" data-q="${q}">${q}</button>`).join('')}
      </div>
      <div class="tv-qk-meta">
        <span id="tv-qk-lbl"></span>
        <button type="button" id="tv-qk-clr" hidden>Clear recent</button>
      </div>
      <div id="tv-qk-list" class="tv-qk-list"></div>
      <div class="tv-qk-foot">↑↓ Navigate · Enter Open · Esc Close</div>
    `;
    document.body.append(dlg);
    const inp = dlg.querySelector('#tv-qk-in');
    const micBtn = dlg.querySelector('#tv-qk-mic');
    const list = dlg.querySelector('#tv-qk-list');
    const lbl = dlg.querySelector('#tv-qk-lbl');
    const clrBtn = dlg.querySelector('#tv-qk-clr');
    let selIdx = -1;

    // Smart Bilingual Natural-Language Matcher (strips filler words + maps Bengali/English synonyms)
    const STOP = new Set(['আমি','আমার','আমাকে','দেখতে','দেখাও','চাই','করব','করবো','করতে','হবে','খোলো','খুলুন','দাও','একটা','একটি','করে','দিয়ে','দিয়ে','জন্য','এই','ওটা','i','want','to','open','show','me','please','need','how','do','make','create','my','the','a','an','for','in','on','with']);
    const SYN = [
      [/ক্যালেন্ডার|পঞ্জিকা|তারিখ|তিথি|পুজো|পূজা|calendar|panjika|tarikh/, 'calendar panjika bengali'],
      [/ফটো|ছবি|পিকচার|ইমেজ|photo|pic|picture|image/, 'image photo picture'],
      [/এডিট|সাজা|রিসাইজ|ছোট|বড়|edit|resize|crop|compress/, 'edit resize crop compress'],
      [/সই|সিগনেচার|স্বাক্ষর|sign|signature/, 'signature sign'],
      [/ট্রান্সপারেন্ট|স্বচ্ছ|ব্যাকগ্রাউন্ড|ব্যাগরাউন্ড|transparent|background|remove\s*bg/, 'transparent background remove bg'],
      [/পিডিএফ|pdf/, 'pdf'],
      [/রোটেট|ঘোরা|rotate|turn|straight/, 'rotate'],
      [/বিয়ের|বিয়ের|বিয়ে|বিবাহ|ম্যারেজ|wedding|marriage|biye/, 'wedding marriage'],
      [/জন্মদিন|বার্থডে|birthday/, 'birthday'],
      [/নববর্ষ|নিউ\s*ইয়ার|new\s*year|2027/, 'new year greeting'],
      [/বয়স|বয়স|হিসাব|age|calculator|calc/, 'age calculator'],
      [/চিঠি|দরখাস্ত|ফর্ম|letter|form|attest/, 'form letter self attested'],
      [/বিল|ইনভয়েস|জিএসটি|bill|invoice|gst/, 'gst invoice bill'],
      [/কিউআর|qr|upi|স্ক্যান|scan/, 'qr upi scan']
    ];
    function smartSearch(raw) {
      const ql = raw.toLowerCase().trim();
      const extra = [];
      SYN.forEach(([re, rep]) => { if (re.test(ql)) extra.push(rep); });
      const tokens = [...ql.split(/[\s,।?!.]+/), ...extra.join(' ').split(/\s+/)]
        .filter(t => t && t.length > 1 && !STOP.has(t));
      const uniq = [...new Set(tokens)];
      if (!uniq.length) return CATALOG.filter(x => (x.t + ' ' + x.k).toLowerCase().includes(ql));
      return CATALOG
        .map(it => {
          const hay = (it.t + ' ' + it.k).toLowerCase();
          let score = hay.includes(ql) ? 6 : 0;
          uniq.forEach(tok => {
            if (it.t.toLowerCase().includes(tok)) score += 3;
            else if (hay.includes(tok)) score += 2;
          });
          return { it, score };
        })
        .filter(x => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map(x => x.it);
    }

    // Voice Search (Web Speech API — 0 KB library! Supports Bengali bn-IN, Hindi hi-IN & English en-IN)
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (micBtn) {
      if (!SR) {
        micBtn.title = 'Voice search not supported in this browser';
        micBtn.style.opacity = '0.45';
      }
      let rec = null, listening = false;
      micBtn.addEventListener('click', () => {
        if (!SR) { lbl.textContent = 'Voice search is not supported in this browser — type to search.'; return; }
        if (listening && rec) { try { rec.stop(); } catch {} return; }
        try {
          rec = new SR();
          const curLang = window.KP_TOOLS_LANG || 'en';
          rec.lang = curLang === 'bn' ? 'bn-IN' : curLang === 'hi' ? 'hi-IN' : 'en-IN';
          rec.interimResults = true;
          rec.maxAlternatives = 1;
          rec.onstart = () => {
            listening = true;
            micBtn.style.background = '#dc2626';
            micBtn.style.color = '#fff';
            micBtn.style.borderColor = '#dc2626';
            lbl.textContent = 'Listening… Speak in বাংলা or English';
          };
          rec.onresult = ev => {
            const txt = Array.from(ev.results).map(r => r[0].transcript).join(' ');
            inp.value = txt;
            renderList();
          };
          rec.onerror = () => {
            lbl.textContent = 'Microphone unavailable or permission denied — please type to search.';
          };
          rec.onend = () => {
            listening = false;
            micBtn.style.background = 'rgba(37,99,235,.10)';
            micBtn.style.color = '#2563eb';
            micBtn.style.borderColor = 'rgba(37,99,235,.28)';
            if (inp.value.trim()) renderList();
          };
          rec.start();
        } catch {
          lbl.textContent = 'Could not start voice search — please type instead.';
        }
      });
    }

    const studioName = it => {
      if (!it.u || it.u.includes('#') || /\/(pdf-editor|pdf-reader|ssc-photo-resizer)\.html/.test(it.u)) return it.t;
      return window.kpIdentity.name(it.u) || it.t;
    };
    const pickIcon = (t, url) => {
      const svg = window.kpIdentity.icon(url);
      if (svg) return '<span class="tv-studio-mark" aria-hidden="true">'+svg+'</span>';
      const sv = (d, bg) => `<span style="width:28px;height:28px;border-radius:8px;display:inline-grid;place-items:center;background:${bg};color:#fff;box-shadow:inset 0 1px 1px rgba(255,255,255,.35)"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></span>`;
      if (/image|photo|passport|signature|blur|id card/i.test(t)) return sv('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>', 'linear-gradient(145deg,#0ea5e9,#0369a1)');
      if (/pdf|scan/i.test(t)) return sv('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15h6"/>', 'linear-gradient(145deg,#ef4444,#b91c1c)');
      if (/calendar|panjika|bengali/i.test(t)) return sv('<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>', 'linear-gradient(145deg,#f43f5e,#be123c)');
      if (/greet|wedding|wish/i.test(t)) return sv('<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18"/>', 'linear-gradient(145deg,#8b5cf6,#6d28d9)');
      if (/calc|age|rashi|area|daily|emi|sip/i.test(t)) return sv('<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 6h8M8 12h2M14 12h2M8 16h2M14 16h2"/>', 'linear-gradient(145deg,#10b981,#047857)');
      if (/math|graph|matrix|solver/i.test(t)) return sv('<path d="M4 19l6-14 4 8 6-6"/>', 'linear-gradient(145deg,#f59e0b,#b45309)');
      if (/career|cv|biodata|ats|letter/i.test(t)) return sv('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>', 'linear-gradient(145deg,#4f46e5,#3730a3)');
      if (/gst|invoice|bill|receipt|cheque/i.test(t)) return sv('<path d="M4 2v20l3-2 3 2 3-2 3 2 4-2V2l-4 2-3-2-3 2-3-2Z"/><path d="M8 9h8M8 13h6"/>', 'linear-gradient(145deg,#334155,#0f172a)');
      if (/qr|whatsapp/i.test(t)) return sv('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/>', 'linear-gradient(145deg,#0f766e,#115e59)');
      if (/form|stamp|notice/i.test(t)) return sv('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>', 'linear-gradient(145deg,#0ea5e9,#0284c7)');
      if (/hardware|device|mic|cam/i.test(t)) return sv('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>', 'linear-gradient(145deg,#475569,#1e293b)');
      if (/word/i.test(t)) return sv('<path d="M4 7V4h16v3M9 20h6M12 4v16"/>', 'linear-gradient(145deg,#6366f1,#4338ca)');
      return sv('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>', 'linear-gradient(145deg,#f97316,#e11d48)');
    };

    function renderList() {
      const q = inp.value.trim().toLowerCase();
      list.replaceChildren();
      selIdx = -1;
      const items = q
        ? smartSearch(q)
        : (recent.length ? recent : CATALOG.slice(0, 8));
      lbl.textContent = q
        ? `${items.length} result${items.length === 1 ? '' : 's'}`
        : (recent.length ? 'Recent Tools (সাম্প্রতিক)' : 'Popular Tools');
      clrBtn.hidden = Boolean(q || !recent.length);
      if (!items.length) {
        const p = document.createElement('p');
        p.textContent = 'No matching tool found — try PDF, PAN, Bigha, or CV.';
        p.className = 'tv-qk-empty';
        list.append(p);
        return;
      }
      items.forEach((it, i) => {
        const a = document.createElement('a');
        a.href = it.u;
        a.className = 'tv-qk-row';
        const ic = document.createElement('span');
        ic.className = 'tv-qk-row-ico';
        ic.setAttribute('aria-hidden', 'true');
        ic.innerHTML = pickIcon(it.t, it.u);
        const tx = document.createElement('span');
        tx.className = 'tv-qk-row-txt';
        tx.textContent = studioName(it);
        const ar = document.createElement('span');
        ar.className = 'tv-qk-row-arr';
        ar.setAttribute('aria-hidden', 'true');
        ar.textContent = '→';
        a.append(ic, tx, ar);
        a.onmouseenter = () => { selIdx = i; highlight(); };
        list.append(a);
      });
    }
    function highlight() {
      Array.from(list.querySelectorAll('a')).forEach((a, i) => {
        a.classList.toggle('is-sel', i === selIdx);
      });
    }
    function openDlg() {
      if (dlg.open) return;
      inp.value = ''; renderList(); dlg.showModal(); inp.focus();
    }
    dlg.querySelectorAll('.tv-qk-chip').forEach(ch => {
      ch.onclick = () => {
        inp.value = ch.dataset.q || '';
        renderList();
        inp.focus();
      };
    });
    clrBtn.onclick = () => {
      recent = [];
      try { localStorage.removeItem(RKEY); } catch {}
      renderList();
      window.kpToast?.('✓ Recent history cleared');
    };
    qkBtn.onclick = openDlg;
    dlg.querySelector('#tv-qk-x').onclick = () => dlg.close();
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    inp.addEventListener('input', renderList);
    inp.addEventListener('keydown', e => {
      const links = list.querySelectorAll('a');
      if (e.key === 'ArrowDown' && links.length) { e.preventDefault(); selIdx = (selIdx + 1) % links.length; highlight(); links[selIdx].scrollIntoView({block:'nearest'}); }
      else if (e.key === 'ArrowUp' && links.length) { e.preventDefault(); selIdx = selIdx <= 0 ? links.length - 1 : selIdx - 1; highlight(); links[selIdx].scrollIntoView({block:'nearest'}); }
      else if (e.key === 'Enter' && links.length) { e.preventDefault(); links[Math.max(0, selIdx)].click(); }
    });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (document.querySelector('dialog[open]:not(#tv-qk-dlg)')) return;
        e.preventDefault();
        dlg.open ? dlg.close() : openDlg();
      }
    });

    // Shared 5-tab flagship mobile bottom navigation bar across ALL ToolVerse pages
    // Home · Pinned · Search (Center Action) · Recent · Menu
    if (!document.querySelector('.dt-bottom-nav')) {
      const p = location.pathname;
      const NAV_LBL = {
        en: ['Home', 'Pinned', 'Search', 'Recent', 'Menu'],
        bn: ['হোম', 'পিন', 'খুঁজুন', 'সাম্প্রতিক', 'মেনু'],
        hi: ['होम', 'पिन', 'खोजें', 'हालिया', 'मेनू']
      };
      const curL = NAV_LBL[lang] ? lang : 'en';
      const labels = NAV_LBL[curL];

      // Compact map for Pinned & Recent IDs → real studio links
      const ID_MAP = {
        'pdf-merge': { t: 'PDF Studio', u: '/tools/pdf-merge.html' },
        'image-kb': { t: 'Image Studio', u: '/tools/image-resizer.html' },
        'form-pad': { t: 'Form & Signature Studio', u: '/tools/form-pad.html' },
        'bengali-calendar': { t: 'বাংলা পঞ্জিকা (Calendar)', u: '/tools/bengali-calendar.html' },
        'age': { t: 'Calculator Studio', u: '/tools/age-calculator.html' },
        'qr': { t: 'QR & Chat Studio', u: '/tools/qr-generator.html' },
        'greetings': { t: 'Greeting & Wedding Studio', u: '/tools/greetings.html' },
        'gst-invoice': { t: 'Business & Bill Studio', u: '/tools/gst-invoice.html' },
        'biodata-maker': { t: 'Career & Docs Studio', u: '/tools/biodata-maker.html' },
        'math-studio': { t: 'Math Studio', u: '/tools/math-studio.html' },
        'investment-calc': { t: 'FD, RD, SIP & PPF', u: '/tools/investment-calc.html' },
        'calc': { t: 'Percentage, Discount & EMI', u: '/tools/percentage-emi.html' },
        'words': { t: 'Word Counter & Case', u: '/tools/word-counter.html' },
        'hardware-tester': { t: 'Hardware Tester', u: '/tools/hardware-tester.html' },
        'passport-sheet': { t: 'Passport Photo 4×6 Sheet', u: '/tools/image-resizer.html#passport' },
        'signature-cleaner': { t: 'Signature Background Remover', u: '/tools/image-resizer.html#sign' },
        'privacy-blur': { t: 'Privacy Blur', u: '/tools/image-resizer.html#blur' },
        'id-card-sheet': { t: 'ID / PVC Card Sheet', u: '/tools/image-resizer.html#idcard' },
        'photo-sign-joiner': { t: 'Photo + Signature Joiner', u: '/tools/image-resizer.html#join' },
        'pdf-compressor': { t: 'PDF Compressor', u: '/tools/pdf-merge.html#compress' },
        'pdf-organizer': { t: 'PDF Page Rotator', u: '/tools/pdf-merge.html#organize' },
        'pdf-nup': { t: 'PDF Print Layout', u: '/tools/pdf-merge.html#print' },
        'pdf-unlocker': { t: 'PDF Unlocker', u: '/tools/pdf-merge.html#unlock' },
        'letter-maker': { t: 'Letter Maker', u: '/tools/form-pad.html#letter' },
        'self-attested': { t: 'Self-Attested Stamp', u: '/tools/form-pad.html#stamp' },
        'whatsapp-direct': { t: 'WhatsApp Direct', u: '/tools/qr-generator.html#whatsapp' },
        'qr-scanner': { t: 'QR Scanner', u: '/tools/qr-generator.html#scan' },
        'receipt-cash': { t: 'Receipt & Cash Counter', u: '/tools/gst-invoice.html#receipt' },
        'cheque-helper': { t: 'Bank Cheque Helper', u: '/tools/gst-invoice.html#cheque' },
        'notice-maker': { t: 'TO-LET & Notice Poster', u: '/tools/gst-invoice.html#notice' },
        'ats-checker': { t: 'Resume ATS Checker', u: '/tools/biodata-maker.html#ats' },
        'unit-converter': { t: 'Unit & Land Converter', u: '/tools/math-studio.html#units' }
      };

      // Shared lightweight Bottom Sheet for Pinned / Recent
      const sheetBg = document.createElement('div');
      sheetBg.className = 'kp-sheet-bg';
      sheetBg.hidden = true;
      const sheet = document.createElement('div');
      sheet.className = 'kp-nav-sheet';
      sheet.hidden = true;
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');
      const closeSheet = () => {
        sheet.classList.remove('is-open');
        sheetBg.classList.remove('is-open');
        setTimeout(() => { sheet.hidden = true; sheetBg.hidden = true; }, 190);
      };
      sheetBg.onclick = closeSheet;
      document.body.append(sheetBg, sheet);

      const openListSheet = (mode) => {
        const isFav = mode === 'pinned';
        let ids = [];
        try { ids = JSON.parse(localStorage.getItem(isFav ? 'kp_fav_tools_v1' : 'kp_recent_tools') || '[]'); if (!Array.isArray(ids)) ids = []; } catch { ids = []; }
        const items = ids.map(id => ID_MAP[id]).filter(Boolean);
        const title = isFav ? (curL === 'bn' ? 'পিন করা টুলস' : 'Pinned Tools') : (curL === 'bn' ? 'সাম্প্রতিক টুলস' : 'Recent Tools');
        const emptyMsg = isFav
          ? 'No pinned tools yet — tap ☆ on any studio card to save it here.'
          : 'No recent tools yet — tools you open appear here automatically.';
        const fallback = [ID_MAP['pdf-merge'], ID_MAP['image-kb'], ID_MAP['form-pad'], ID_MAP['bengali-calendar']];
        const pinnedObjs = ids.map(id => ID_MAP[id] ? { id, ...ID_MAP[id] } : null).filter(Boolean);
        const rows = pinnedObjs.length ? pinnedObjs : fallback.map(it => ({ id: '', ...it }));
        sheet.innerHTML = `
          <div class="kp-sh-grab"></div>
          <div class="kp-sh-head">
            <strong>${title}${isFav && pinnedObjs.length ? ` (${pinnedObjs.length})` : ''}</strong>
            <div style="display:flex;align-items:center;gap:6px">
              ${isFav && pinnedObjs.length ? `<button type="button" class="kp-sh-clear" style="border:0;background:none;color:#e11d48;font:700 12px/1 inherit;cursor:pointer;padding:4px 6px">Clear all</button>` : ''}
              <button type="button" class="kp-sh-x" aria-label="Close">✕</button>
            </div>
          </div>
          ${!pinnedObjs.length ? `<p class="kp-sh-empty">${emptyMsg}</p><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;opacity:.6;margin:6px 0 6px">Quick Suggestions</div>` : ''}
          <div class="kp-sh-list">${rows.map(it =>
            `<div class="kp-sh-row-wrap" style="display:flex;align-items:center;gap:6px"><a class="kp-sh-row" style="flex:1;min-width:0" href="${it.u}">${pickIcon(it.t, it.u)}<span>${studioName(it)}</span><b aria-hidden="true">›</b></a>${isFav && pinnedObjs.length && it.id ? `<button type="button" class="kp-sh-unpin" data-unpin="${it.id}" aria-label="Unpin ${it.t}" title="Unpin" style="width:32px;height:32px;flex:none;border-radius:50%;border:1px solid rgba(225,29,72,.28);background:rgba(225,29,72,.1);color:#e11d48;font-weight:700;cursor:pointer;display:grid;place-items:center">✕</button>` : ''}</div>`
          ).join('')}</div>
        `;
        const clBtn = sheet.querySelector('.kp-sh-clear');
        if (clBtn) clBtn.onclick = () => {
          try { localStorage.setItem('kp_fav_tools_v1', '[]'); } catch {}
          window.dispatchEvent(new CustomEvent('kp:favs-changed'));
          openListSheet('pinned');
        };
        sheet.querySelectorAll('.kp-sh-unpin').forEach(ub => {
          ub.onclick = (ev) => {
            ev.stopPropagation();
            const rmId = ub.dataset.unpin;
            let cur = [];
            try { cur = JSON.parse(localStorage.getItem('kp_fav_tools_v1') || '[]'); if (!Array.isArray(cur)) cur = []; } catch { cur = []; }
            cur = cur.filter(x => x !== rmId);
            try { localStorage.setItem('kp_fav_tools_v1', JSON.stringify(cur)); } catch {}
            window.dispatchEvent(new CustomEvent('kp:favs-changed'));
            openListSheet('pinned');
          };
        });
        sheet.querySelector('.kp-sh-x').onclick = closeSheet;
        sheetBg.hidden = false;
        sheet.hidden = false;
        requestAnimationFrame(() => { sheetBg.classList.add('is-open'); sheet.classList.add('is-open'); });
      };

      const bnav = document.createElement('nav');
      bnav.className = 'dt-bottom-nav';
      bnav.setAttribute('aria-label', 'ToolVerse mobile navigation');
      const items = [
        { svg: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V19a1 1 0 0 0 1 1h4.5v-5.5h3V20H18a1 1 0 0 0 1-1V9.5"/>', lbl: labels[0], href: '/daily-tools.html', active: /\/daily-tools(\.html)?\/?$/i.test(p) },
        { svg: '<polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/>', lbl: labels[1], action: () => openListSheet('pinned') },
        { svg: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', lbl: labels[2], search: true, center: true },
        { svg: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>', lbl: labels[3], action: () => openListSheet('recent') },
        { svg: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>', lbl: labels[4], action: () => { if (typeof window.KP_OPEN_DRAWER === 'function') window.KP_OPEN_DRAWER(); else document.querySelector('.kp-more-btn')?.click(); } }
      ];
      const mkIco = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
      items.forEach(it => {
        if (it.search || it.action) {
          const sb = document.createElement('button');
          sb.type = 'button';
          if (it.center) sb.className = 'is-center-search';
          sb.innerHTML = `<span class="dt-bn-ico" aria-hidden="true">${mkIco(it.svg)}</span><b>${it.lbl}</b>`;
          sb.onclick = it.search ? openDlg : it.action;
          bnav.append(sb);
          return;
        }
        const a = document.createElement('a');
        a.href = it.href;
        if (it.active) { a.className = 'is-active'; a.setAttribute('aria-current', 'page'); }
        const s = document.createElement('span'); s.className = 'dt-bn-ico'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = mkIco(it.svg);
        const b = document.createElement('b'); b.textContent = it.lbl;
        a.append(s, b);
        bnav.append(a);
      });
      document.body.append(bnav);
    }

    // Smart floating Back-to-Top pill (shows after scrolling down 520px)
    if (!document.getElementById('kp-to-top')) {
      const topBtn = document.createElement('button');
      topBtn.type = 'button';
      topBtn.id = 'kp-to-top';
      topBtn.setAttribute('aria-label', 'Back to top');
      topBtn.textContent = '↑';
      topBtn.hidden = true;
      topBtn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
      document.body.append(topBtn);
      let raf = 0;
      window.addEventListener('scroll', () => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          topBtn.hidden = window.scrollY < 520;
          raf = 0;
        });
      }, { passive: true });
    }

    // Reusable Studio Guide (Video-Ready Slot) + 1-Tap Share button on every /tools/* page
    if (location.pathname.startsWith('/tools/') && nav && !document.getElementById('tv-guide-btn')) {
      // Future: paste any YouTube / Shorts / MP4 URL here to light up the video tutorial automatically!
      const STUDIO_VIDEOS = {
        '/tools/image-resizer.html': { title: 'Image Studio', video: '', steps: ['Upload a photo or tap 📷 Camera (Torch + Doc Clean supported).', 'Pick a 1-click preset (PAN, WBCS, Passport) or set exact KB.', 'Adjust Crop / BG / HD Restore, then tap Download.'] },
        '/tools/pdf-merge.html': { title: 'PDF Studio', video: '', steps: ['Choose a PDF tool from the studio cards.', 'Select a file, or open Smart Scan to use the camera.', 'Preview your changes, then download or print. Select PDF Studio to return to the cards.'] },
        '/tools/age-calculator.html': { title: 'Calculator Studio', video: '', steps: ['Switch tabs: Age, Rashi, Numerology, State-wise Area or Daily.', 'Enter your values to see live calculations & SVG visuals.', 'Tap PNG or WhatsApp to share a crisp 1080×1350 card.'] },
        '/tools/math-studio.html': { title: 'Math Studio', video: '', steps: ['Choose Graph Plotter, Scientific, Solver, Matrix, Stats or Units.', 'Plot up to 3 curves with shaded area, zoom & drag-pan.', 'Export your graph as a crisp PNG image anytime.'] },
        '/tools/biodata-maker.html': { title: 'Career & Docs Studio', video: '', steps: ['Choose a free template & role preset or Auto-Write content.', 'Switch to ATS Checker to score your CV (0–100) with tips.', 'Download print-ready PDF or copy your AI prompt.'] },
        '/tools/gst-invoice.html': { title: 'Business & Bill Studio', video: '', steps: ['Add business details, customer info & line items with GST.', 'Preview your clean invoice live with auto totals.', 'Download PDF or send a 1-tap WhatsApp payment reminder.'] },
        '/tools/form-pad.html': { title: 'Form Studio', video: '', steps: ['Pick an official letter/application template or start fresh.', 'Use Polish Official Tone to sharpen wording instantly.', 'Download or print cleanly in EN/BN/HI.'] },
        '/tools/qr-generator.html': { title: 'QR & Chat Studio', video: '', steps: ['Create UPI posters, Wi-Fi/vCard/Link QR or open Direct WhatsApp.', 'Scan any QR using your camera or uploaded image.', 'Save your styled QR poster as high-res PNG.'] }
      };
      const meta = STUDIO_VIDEOS[location.pathname] || {
        title: document.title.split('–')[0].split('|')[0].trim() || 'KP ToolVerse Studio',
        video: '',
        steps: ['Add your file or input inside the workspace above.', 'Adjust presets or options for your exact requirement.', 'Preview live and download or share — 100% private in browser.']
      };

      const gBtn = document.createElement('button');
      gBtn.type = 'button';
      gBtn.id = 'tv-guide-btn';
      gBtn.innerHTML = '<span class="tv-g-dot" aria-hidden="true"></span>▶ How to Use';
      gBtn.className = 'tv-mini-pill';
      gBtn.title = 'Quick guide & video tutorial';

      const shBtn = document.createElement('button');
      shBtn.type = 'button';
      shBtn.id = 'tv-share-btn';
      shBtn.textContent = '↗ Share';
      shBtn.className = 'tv-mini-pill';

      const wrap = nav.lastElementChild;
      if (wrap && wrap.tagName === 'DIV') {
        wrap.prepend(gBtn, shBtn);
      } else {
        nav.append(gBtn, shBtn);
      }

      const gdlg = document.createElement('dialog');
      gdlg.id = 'tv-guide-dlg';
      gdlg.className = 'tv-guide-dlg';
      const rawVideo = (meta.video || '').trim();
      const isDirectVideo = /\.(mp4|webm|ogg)(\?.*)?$/i.test(rawVideo);
      const embedUrl = (!isDirectVideo && rawVideo)
        ? rawVideo.replace('watch?v=', 'embed/').replace('youtu.be/', 'www.youtube.com/embed/').replace('/shorts/', '/embed/')
        : '';
      const ytSrc = embedUrl ? (embedUrl + (embedUrl.includes('?') ? '&' : '?') + 'rel=0&modestbranding=1') : '';
      gdlg.innerHTML = `
        <div class="tv-gd-head">
          <h3>▶ ${meta.title} — How to Use</h3>
          <button type="button" id="tv-gd-x" aria-label="Close guide">✕</button>
        </div>
        <div id="tv-gd-body" class="tv-gd-body">
          ${rawVideo ? '<div class="tv-gd-video" id="tv-gd-video"></div>' : '<div class="tv-gd-ph"><span>🎬</span><b>Video Tutorial Coming Soon</b><small>Short step-by-step demo will play right here inside this popup!</small></div>'}
          <ol class="tv-gd-steps">${meta.steps.map(s => `<li>${s}</li>`).join('')}</ol>
          <div class="tv-gd-trust">🔒 100% Private · ⚡ Instant · Zero Ads · Free Forever</div>
        </div>
      `;
      document.body.append(gdlg);
      gBtn.onclick = () => {
        if (rawVideo) {
          const slot = gdlg.querySelector('#tv-gd-video');
          if (slot && !slot.firstChild) {
            if (isDirectVideo) {
              const v = document.createElement('video');
              v.src = rawVideo;
              v.controls = true;
              v.playsInline = true;
              v.preload = 'metadata';
              v.style.cssText = 'width:100%;height:100%;display:block;background:#000';
              slot.append(v);
            } else {
              slot.innerHTML = `<iframe src="${ytSrc}" title="${meta.title} tutorial" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
            }
          }
        }
        gdlg.showModal();
      };
      gdlg.querySelector('#tv-gd-x').onclick = () => gdlg.close();
      gdlg.addEventListener('click', e => { if (e.target === gdlg) gdlg.close(); });
      gdlg.addEventListener('close', () => {
        const slot = gdlg.querySelector('#tv-gd-video');
        if (slot) {
          const v = slot.querySelector('video');
          if (v) { try { v.pause(); } catch {} }
          slot.replaceChildren();
        }
      });
      if (new URLSearchParams(location.search).get('guide') === '1') {
        setTimeout(() => { try { gBtn.click(); } catch {} }, 260);
      }

      shBtn.onclick = async () => {
        const url = location.href;
        const shareData = { title: meta.title + ' — KP ToolVerse', text: 'Free, fast & 100% private tool: ' + meta.title, url };
        if (navigator.share) {
          try { await navigator.share(shareData); return; } catch {}
        }
        try {
          await navigator.clipboard.writeText(url);
          window.kpToast?.('✓ Tool link copied!');
          const old = shBtn.textContent;
          shBtn.textContent = '✓ Copied!';
          setTimeout(() => { shBtn.textContent = old; }, 1600);
        } catch {
          prompt('Copy this tool link:', url);
        }
      };
    }

    // ★ Pin / Favorite Tools on daily-tools.html (localStorage, zero login)
    const grid = document.getElementById('dt-tools-grid');
    const catalog = document.getElementById('tools-catalog');
    if (grid && catalog && !document.getElementById('dt-fav-strip')) {
      const FKEY = 'tv_fav_tools';
      let favs = [];
      try { favs = JSON.parse(localStorage.getItem(FKEY) || '[]'); if (!Array.isArray(favs)) favs = []; } catch { favs = []; }
      const strip = document.createElement('div');
      strip.id = 'dt-fav-strip';
      strip.className = 'dt-fav-strip';
      strip.hidden = true;
      catalog.prepend(strip);

      const renderFavs = () => {
        strip.replaceChildren();
        const valid = favs.map(id => document.getElementById(id)).filter(Boolean);
        if (!valid.length) { strip.hidden = true; return; }
        strip.hidden = false;
        const lbl = document.createElement('span');
        lbl.className = 'dt-fav-lbl';
        lbl.textContent = '★ Pinned:';
        strip.append(lbl);
        valid.forEach(card => {
          const link = card.querySelector('a.dt-use-btn, a[href]');
          const title = card.querySelector('h3')?.textContent?.trim() || card.id;
          const ico = card.querySelector('.dt-tool-icon')?.textContent?.trim() || '★';
          if (!link) return;
          const pill = document.createElement('a');
          pill.className = 'dt-fav-pill';
          pill.href = link.getAttribute('href');
          pill.textContent = `${ico} ${title.split('—')[0].trim()}`;
          strip.append(pill);
        });
      };

      grid.querySelectorAll('.hub-product-card[id]').forEach(card => {
        const top = card.querySelector('.hub-product-top');
        if (!top || top.querySelector('.dt-star-btn')) return;
        const star = document.createElement('button');
        star.type = 'button';
        star.className = 'dt-star-btn';
        const sync = () => {
          const on = favs.includes(card.id);
          star.textContent = on ? '★' : '☆';
          star.setAttribute('aria-pressed', String(on));
          star.setAttribute('aria-label', (on ? 'Unpin ' : 'Pin ') + card.id);
          star.title = on ? 'Unpin from favorites' : 'Pin to favorites';
        };
        sync();
        star.onclick = e => {
          e.preventDefault();
          e.stopPropagation();
          if (favs.includes(card.id)) {
            favs = favs.filter(x => x !== card.id);
            window.kpToast?.('Removed from Pinned');
          } else {
            favs = [card.id, ...favs].slice(0, 6);
            window.kpToast?.('★ Pinned to Favorites!');
          }
          try { localStorage.setItem(FKEY, JSON.stringify(favs)); } catch {}
          sync();
          renderFavs();
        };
        top.append(star);
      });
      renderFavs();
    }
  }

  // Respect phone's system Dark/Light theme on very first visit (never overrides manual choice)
  try {
    if (!localStorage.getItem('kp-verse-theme') && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      document.documentElement.dataset.kpTheme = 'dark';
      localStorage.setItem('kp-verse-theme', 'dark');
    }
  } catch {}

  // Lightweight unified native toast pill for Copy / Pin / Share feedback
  window.kpToast = (msg) => {
    let t = document.getElementById('kp-ui-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'kp-ui-toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.append(t);
    }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(t._tid);
    t._tid = setTimeout(() => { t.hidden = true; }, 1900);
  };

  // Detect installed PWA / Android standalone app mode (Pure ToolVerse experience)
  const checkStandalone = () =>
    (window.matchMedia && (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches
    )) ||
    window.navigator.standalone === true ||
    document.referrer.startsWith('android-app://') ||
    /KPToolVerseAndroid/i.test(navigator.userAgent || '');
  const IS_PWA = checkStandalone();
  if (IS_PWA) document.documentElement.classList.add('kp-pwa-app');
  if (window.matchMedia) {
    try {
      window.matchMedia('(display-mode: standalone)').addEventListener('change', e => {
        if (e.matches) document.documentElement.classList.add('kp-pwa-app');
      });
    } catch {}
  }

  // Instant link prefetch on hover/touchstart for lag-free tool switching
  (() => {
    const seen = new Set();
    const prefetch = (el) => {
      const a = el?.closest?.('a[href]');
      if (!a) return;
      try {
        const u = new URL(a.getAttribute('href'), location.origin);
        if (u.origin !== location.origin || u.pathname === location.pathname) return;
        if (!(u.pathname === '/daily-tools.html' || u.pathname.startsWith('/tools/'))) return;
        if (seen.has(u.pathname)) return;
        seen.add(u.pathname);
        const lk = document.createElement('link');
        lk.rel = 'prefetch';
        lk.href = u.pathname;
        document.head.appendChild(lk);
      } catch {}
    };
    document.addEventListener('pointerover', e => prefetch(e.target), { passive: true });
    document.addEventListener('touchstart', e => prefetch(e.target), { passive: true });
  })();

  // Track /tools/* studio visits under 'daily-tools' (honors DNT/GPC & opt-out)
  if (location.pathname.startsWith('/tools/') && typeof crypto !== 'undefined' && crypto.randomUUID) {
    window.addEventListener('load', () => {
      try {
        if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
        if (localStorage.getItem('kp-analytics-consent') === 'denied') return;
        let v = localStorage.getItem('kp_visitor_id') || '';
        if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v)) {
          v = crypto.randomUUID();
          localStorage.setItem('kp_visitor_id', v);
        }
        const dev = innerWidth < 640 ? 'mobile' : innerWidth < 1024 ? 'tablet' : 'desktop';
        let src = 'direct';
        if (document.referrer) {
          try {
            const u = new URL(document.referrer);
            src = u.origin === location.origin ? 'internal'
              : /google\.|bing\.|duckduckgo\.|yahoo\./i.test(u.hostname) ? 'search'
              : /facebook\.|instagram\.|linkedin\.|twitter\.|x\.com|t\.co|whatsapp\.|youtube\./i.test(u.hostname) ? 'social'
              : 'external';
          } catch {}
        }
        fetch('/api/analytics?action=event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ consent: true, visitor: v, id: crypto.randomUUID(), kind: 'page_view', page: 'daily-tools', device: dev, source: src }),
          keepalive: true
        }).catch(() => {});
      } catch {}
    });
  }

  // Register KP ToolVerse Service Worker for native 1-click PWA Install & offline fallback
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
  }

  // Keep footer / portfolio credit links opening in a separate browser tab from ToolVerse pages
  // (works in installed APK/PWA AND mobile view so users never lose their ToolVerse workspace).
  function protectPortfolioLinks() {
    const isToolPath = (href) => {
      try {
        const u = new URL(href, location.origin);
        if (u.origin !== location.origin) return false;
        return u.pathname === '/daily-tools.html' || u.pathname.startsWith('/tools/');
      } catch {
        return true;
      }
    };
    document.querySelectorAll('footer a[href], .topbar .brand[href]').forEach((a) => {
      const raw = a.getAttribute('href') || '';
      if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:')) return;
      try {
        const u = new URL(raw, location.origin);
        if (u.origin === location.origin && !isToolPath(raw)) {
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'noopener noreferrer');
        }
      } catch {}
    });

    // Ensure matching developer contact / social icons row on every ToolVerse footer
    const fm = document.querySelector('footer.kp-gw-footer .footer-main');
    if (fm && !fm.querySelector('.footer-socials')) {
      const sn = document.createElement('nav');
      sn.className = 'footer-socials';
      sn.setAttribute('aria-label', 'Developer contact links');
      sn.innerHTML =
        '<a href="https://github.com/kananpandit02" target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub" style="--gw-social:#242936"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.1c-3.12.68-3.78-1.32-3.78-1.32-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.16 1.72 1.16 1 .72 2.5.72 3.27.54.1-.73.39-1.23.71-1.51-2.49-.28-5.1-1.25-5.1-5.54 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.3-2.62 5.25-5.12 5.53.4.35.76 1.03.76 2.08v3.49c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8z"/></svg></a>' +
        '<a href="https://www.linkedin.com/in/kananpandit02/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn" style="--gw-social:#075b9d"><span aria-hidden="true">in</span></a>' +
        '<a href="mailto:kananpandit02@gmail.com" aria-label="Email" title="Email" style="--gw-social:#a94d27"><span aria-hidden="true">✉</span></a>' +
        '<a href="/contact.html" target="_blank" rel="noopener noreferrer" aria-label="Contact Developer" title="Contact Kanan Pandit" style="--gw-social:#08765d"><span aria-hidden="true">💬</span></a>';
      fm.append(sn);
    }

    // Ensure matching developer signature ("Designed & built with ♥ by Kanan Pandit") on every ToolVerse footer
    const fb = document.querySelector('footer.kp-gw-footer .footer-bottom');
    if (fb && !fb.querySelector('.kp-dev-sig')) {
      const sig = document.createElement('span');
      sig.className = 'kp-dev-sig';
      sig.innerHTML = 'Designed &amp; built with <span class="footer-heart" aria-label="love">♥</span> by <a href="/index.html" target="_blank" rel="noopener noreferrer">Kanan Pandit</a>';
      fb.insertBefore(sig, fb.firstChild.nextSibling || null);
    }
  }

  function applyPwaAppShell() {
    if (document.readyState !== 'loading') protectPortfolioLinks();
    if (!IS_PWA) return;
    // Keep non-ToolVerse links (portfolio, resume, blog, etc.) opening in external browser
    // so users never get stranded outside the KP ToolVerse app window.
    const isToolPath = (href) => {
      try {
        const u = new URL(href, location.origin);
        if (u.origin !== location.origin) return false;
        return u.pathname === '/daily-tools.html' || u.pathname.startsWith('/tools/');
      } catch {
        return true;
      }
    };
    document.querySelectorAll('a[href]').forEach((a) => {
      const raw = a.getAttribute('href') || '';
      if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:')) return;
      if (a.closest('.topbar')) return;
      try {
        const u = new URL(raw, location.origin);
        if (u.origin === location.origin && !isToolPath(raw)) {
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'noopener noreferrer');
        }
      } catch {}
    });

    // Mandatory upgrade popup ONLY for installed Android apps strictly older than v2.1.2 (v1.0.0 TWA, v2.0.0, v2.1.0, v2.1.1).
    // v2.1.2+ users get normal optional colorful in-app updates via UpdateChecker.kt!
    const MIN_NATIVE_VER = '2.1.2';
    const uaStr = navigator.userAgent || '';
    const isAndroidUA = /Android/i.test(uaStr);
    const nativeMatch = uaStr.match(/KPToolVerseAndroid\/([\d.]+)/i);
    const isNativeKotlin = Boolean(nativeMatch);
    const verLessThan = (a, b) => {
      const pa = String(a).split('.').map(n => parseInt(n, 10) || 0);
      const pb = String(b).split('.').map(n => parseInt(n, 10) || 0);
      const max = Math.max(pa.length, pb.length);
      for (let i = 0; i < max; i++) {
        const av = pa[i] || 0, bv = pb[i] || 0;
        if (av !== bv) return av < bv;
      }
      return false;
    };
    const needsMandatoryUpdate = isAndroidUA && (
      (isNativeKotlin && verLessThan(nativeMatch[1], MIN_NATIVE_VER)) ||
      (IS_PWA && !isNativeKotlin)
    );
    if (needsMandatoryUpdate && !document.getElementById('kp-force-update-dlg')) {
      const curLabel = isNativeKotlin ? 'v' + nativeMatch[1] : 'v1.0.0';
      const fallbackUrl = 'https://github.com/kananpandit02/kp_portfolio/releases/download/v2.1.2/KP-ToolVerse-v2.1.2.apk';
      const overlay = document.createElement('div');
      overlay.id = 'kp-force-update-dlg';
      overlay.setAttribute('role', 'alertdialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Required update');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px;background:rgba(2,6,23,.82);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:"DM Sans","Noto Sans Bengali",system-ui,sans-serif';
      overlay.innerHTML = `
        <div style="width:min(100%,380px);border-radius:24px;overflow:hidden;background:#0F172A;border:1.5px solid #6366F1;box-shadow:0 24px 60px rgba(0,0,0,.7)">
          <div style="display:flex;align-items:center;gap:12px;padding:18px 20px;background:linear-gradient(135deg,#4C1D95,#1D4ED8,#0E7490)">
            <div style="width:46px;height:46px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:22px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.4)">🚀</div>
            <div>
              <span style="display:inline-block;padding:3px 9px;border-radius:999px;background:#FACC15;color:#0F172A;font-size:10.5px;font-weight:900;letter-spacing:.08em;margin-bottom:5px">REQUIRED · v${MIN_NATIVE_VER}</span>
              <div style="font-size:19px;font-weight:850;color:#fff;line-height:1.15">Update Required</div>
            </div>
          </div>
          <div style="padding:16px 20px 20px">
            <div style="font-size:10.5px;font-weight:800;letter-spacing:.1em;color:#38BDF8;margin-bottom:8px">YOU'RE ON ${curLabel} — UPGRADE TO v${MIN_NATIVE_VER}</div>
            <div style="background:#1E293B;border:1px solid #334155;border-radius:14px;padding:12px 14px;color:#E2E8F0;font-size:13px;line-height:1.55;margin-bottom:16px">
              • Colorful Update Ready popup &amp; instant updater<br>
              • Smaller, faster R8 build (8.4 MB)<br>
              • Offline PDF Search, Print &amp; Night Mode<br>
              • Safer permissions — no uninstall needed!
            </div>
            <a id="kp-force-upd-btn" href="${fallbackUrl}" download="KP-ToolVerse-v2.1.2.apk" rel="noopener" style="display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;border-radius:999px;background:linear-gradient(90deg,#34D399,#38BDF8);color:#0F172A;font-size:14.5px;font-weight:900;text-decoration:none;box-shadow:0 6px 18px rgba(52,211,153,.35)">Update Now →</a>
            <div style="text-align:center;font-size:11px;color:#94A3B8;margin-top:10px">After download, tap notification (or Downloads) → Update.<br>Zero uninstall · Zero data loss from ${curLabel}</div>
          </div>
        </div>
      `;
      document.documentElement.style.overflow = 'hidden';
      document.body.appendChild(overlay);
      // Dynamically swap link to latest GitHub Release APK if newer than v2.1.2
      fetch('https://api.github.com/repos/kananpandit02/kp_portfolio/releases/latest')
        .then(r => r.ok ? r.json() : null)
        .then(rel => {
          const asset = (rel?.assets || []).find(a => /\.apk$/i.test(a.name || ''));
          const btn = document.getElementById('kp-force-upd-btn');
          if (asset?.browser_download_url && btn) {
            btn.href = asset.browser_download_url;
            if (asset.name) btn.setAttribute('download', asset.name);
          }
        }).catch(() => {});
    }

    // Subtle native-style Offline / Back Online status pill
    if (!document.getElementById('kp-pwa-net-toast')) {
      const toast = document.createElement('div');
      toast.id = 'kp-pwa-net-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.hidden = true;
      document.body.appendChild(toast);
      let hideTimer = null;
      const showNet = (msg, ok) => {
        clearTimeout(hideTimer);
        toast.textContent = msg;
        toast.className = ok ? 'kp-pwa-toast-ok' : 'kp-pwa-toast-off';
        toast.hidden = false;
        if (ok) hideTimer = setTimeout(() => { toast.hidden = true; }, 2600);
      };
      if (navigator.onLine === false) showNet('Offline mode — local tools still work ⚡', false);
      window.addEventListener('offline', () => showNet('Offline mode — local tools still work ⚡', false));
      window.addEventListener('online', () => showNet('Back online ✓', true));
    }
  }

  // Native App Shell: Logo Slide-In Drawer (Login-ready) + Top-Right ⋮ 3-Dot Menu (Mobile & Installed App)
  function injectAppShell() {
    const nav = document.querySelector('.topbar .nav');
    if (!nav || document.getElementById('kp-app-drawer')) return;

    const isMobileOrPwa = () =>
      document.documentElement.classList.contains('kp-pwa-app') ||
      (window.matchMedia && window.matchMedia('(max-width: 680px)').matches);

    const notify = msg => {
      if (typeof window.kpToast === 'function') return window.kpToast(msg);
      let t = document.getElementById('kp-ui-toast');
      if (!t) {
        t = document.createElement('div');
        t.id = 'kp-ui-toast';
        t.setAttribute('role', 'status');
        t.setAttribute('aria-live', 'polite');
        document.body.appendChild(t);
      }
      t.textContent = msg;
      t.classList.add('is-show');
      clearTimeout(t._tm);
      t._tm = setTimeout(() => t.classList.remove('is-show'), 2600);
    };

    const doShare = window.kpShareApp;

    // === 1. Left Slide-In Drawer ===
    const bg = document.createElement('div');
    bg.className = 'kp-drawer-bg';
    bg.hidden = true;

    const drawer = document.createElement('aside');
    drawer.id = 'kp-app-drawer';
    drawer.className = 'kp-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'KP ToolVerse menu');
    drawer.setAttribute('aria-hidden', 'true');

    const p = location.pathname;
    const sv = d => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const drawerGroups = [
      ['Documents & Forms', [
        '/tools/pdf-merge.html',
        '/tools/image-resizer.html',
        '/tools/form-pad.html'
      ]],
      ['Everyday & Life', [
        '/tools/bengali-calendar.html',
        '/tools/greetings.html',
        '/tools/qr-generator.html'
      ]],
      ['Money & Calculators', [
        '/tools/age-calculator.html',
        '/tools/math-studio.html',
        '/tools/investment-calc.html',
        '/tools/percentage-emi.html'
      ]],
      ['Work & Utilities', [
        '/tools/gst-invoice.html',
        '/tools/biodata-maker.html',
        '/tools/word-counter.html',
        '/tools/hardware-tester.html'
      ]]
    ];
    const renderDrLink = item => {
      const studio = typeof item === 'string';
      const [ico, bgCol, lbl, href, act] = studio
        ? [window.kpIdentity.icon(item), 'transparent', window.kpIdentity.name(item), item,
           window.kpIdentity.idFor(item) === window.kpIdentity.idFor(p)]
        : item;
      return `<a class="kp-dr-link${act ? ' is-active' : ''}" href="${href}"${act ? ' aria-current="page"' : ''}><span class="kp-dr-ico${studio ? ' tv-studio-mark' : ''}" style="background:${bgCol};color:#fff" aria-hidden="true">${ico}</span><span class="kp-dr-lbl">${lbl}</span><span class="kp-dr-ch" aria-hidden="true">›</span></a>`;
    };
    const isHomeNow = /\/daily-tools(\.html)?\/?$/i.test(p);

    drawer.innerHTML = `
      <div class="kp-dr-head">
        <div class="kp-dr-brand">
          <img src="/kp-toolverse-192.png" alt="" width="34" height="34">
          <div><b>KP ToolVerse</b><span>Free &amp; Private Studio</span></div>
        </div>
        <button type="button" class="kp-dr-close" aria-label="Close menu">✕</button>
      </div>
      <button type="button" class="kp-dr-account" id="kp-dr-login-btn">
        <span class="kp-dr-avatar" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg></span>
        <span class="kp-dr-acc-copy"><strong>Guest User</strong><small>Sign in / Register</small></span>
        <span class="kp-dr-soon">SOON</span>
      </button>
      <div class="kp-dr-scroll">
        ${renderDrLink([sv('<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>'), 'linear-gradient(145deg,#f97316,#e11d48)', 'All Studios (Home)', '/daily-tools.html', isHomeNow])}
        ${drawerGroups.map(([sec, list]) => `<div class="kp-dr-sec">${sec}</div>${list.map(renderDrLink).join('')}`).join('')}
        <div class="kp-dr-sec">Help &amp; Support</div>
        <button type="button" class="kp-dr-link" data-dr-act="support" data-support hidden aria-haspopup="dialog"><span class="kp-dr-ico" style="background:#bc3655;color:white" aria-hidden="true">${sv('<path d="M12 21 3.5 12.5A5.8 5.8 0 0 1 12 4.6a5.8 5.8 0 0 1 8.5 7.9Z"/>')}</span><span class="kp-dr-lbl" data-copy="0">Support Us</span><span class="kp-dr-ch" aria-hidden="true">›</span></button>
        <button type="button" class="kp-dr-link" data-dr-act="guide"><span class="kp-dr-ico" style="background:#475569;color:#fff" aria-hidden="true">${sv('<circle cx="12" cy="12" r="9"/><polygon points="10 8 16 12 10 16 10 8"/>')}</span><span class="kp-dr-lbl">How to Use</span><span class="kp-dr-ch" aria-hidden="true">›</span></button>
        <a class="kp-dr-link" href="/daily-tools.html#tool-feedback"><span class="kp-dr-ico" style="background:#2563eb;color:#fff" aria-hidden="true">${sv('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>')}</span><span class="kp-dr-lbl">Send Feedback</span><span class="kp-dr-ch" aria-hidden="true">›</span></a>
        <button type="button" class="kp-dr-link" data-dr-act="share"><span class="kp-dr-ico" style="background:#7c3aed;color:#fff" aria-hidden="true">${sv('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>')}</span><span class="kp-dr-lbl">Share App</span><span class="kp-dr-ch" aria-hidden="true">›</span></button>
        <button type="button" class="kp-dr-link" data-dr-act="update"><span class="kp-dr-ico" style="background:#0f766e;color:#fff" aria-hidden="true">${sv('<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>')}</span><span class="kp-dr-lbl">Check for Update</span><span class="kp-dr-ch" aria-hidden="true">›</span></button>
        <button type="button" class="kp-dr-link" data-dr-act="privacy"><span class="kp-dr-ico" style="background:#059669;color:#fff" aria-hidden="true">${sv('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>')}</span><span class="kp-dr-lbl">100% Local Privacy</span><span class="kp-dr-ch" aria-hidden="true">›</span></button>
        <div class="kp-dr-sec">Developer</div>
        <a class="kp-dr-link" href="/index.html" target="_blank" rel="noopener noreferrer"><span class="kp-dr-ico" style="background:#1e293b;color:#fff" aria-hidden="true">${sv('<circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/>')}</span><span class="kp-dr-lbl">Kanan Pandit</span><span class="kp-dr-ch" aria-hidden="true">↗</span></a>
        <a class="kp-dr-link" href="/business.html" target="_blank" rel="noopener noreferrer"><span class="kp-dr-ico" style="background:#4338ca;color:#fff" aria-hidden="true">${sv('<path d="M12 2l3 7h7l-5.5 4.2L18.5 21 12 16.8 5.5 21l2-7.8L2 9h7z"/>')}</span><span class="kp-dr-lbl">Projects &amp; Innovation</span><span class="kp-dr-ch" aria-hidden="true">↗</span></a>
        <a class="kp-dr-link" href="/contact.html" target="_blank" rel="noopener noreferrer"><span class="kp-dr-ico" style="background:#0284c7;color:#fff" aria-hidden="true">${sv('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 6l10 7 10-7"/>')}</span><span class="kp-dr-lbl">Contact / Business</span><span class="kp-dr-ch" aria-hidden="true">↗</span></a>
      </div>
      <div class="kp-dr-foot">Free · Safe · Fast · Reliable · ${((navigator.userAgent || '').match(/KPToolVerseAndroid\/([\d.]+)/i)?.[1] ? 'v' + navigator.userAgent.match(/KPToolVerseAndroid\/([\d.]+)/i)[1] : 'v2.2.0')}</div>
    `;

    document.body.append(bg, drawer);

    const openDrawer = () => {
      bg.hidden = false;
      requestAnimationFrame(() => {
        bg.classList.add('is-open');
        drawer.classList.add('is-open');
      });
      drawer.setAttribute('aria-hidden', 'false');
      moreBtn.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('kp-dr-lock');
    };
    window.KP_OPEN_DRAWER = openDrawer;
    const closeDrawer = () => {
      bg.classList.remove('is-open');
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      moreBtn.setAttribute('aria-expanded', 'false');
      document.documentElement.classList.remove('kp-dr-lock');
      setTimeout(() => { if (!drawer.classList.contains('is-open')) bg.hidden = true; }, 220);
    };

    bg.addEventListener('click', closeDrawer);
    drawer.querySelector('.kp-dr-close').addEventListener('click', closeDrawer);
    drawer.querySelector('#kp-dr-login-btn').addEventListener('click', () => {
      notify('Accounts & Cloud Sync coming soon! ✨');
    });
    drawer.querySelectorAll('[data-dr-act="share"]').forEach(b => b.addEventListener('click', () => { closeDrawer(); doShare(); }));

    const checkUpdate = async () => {
      try {
        // Inside Native Kotlin Android app, trigger instant GitHub Release check (bypasses 12h throttle!)
        if (window.KPAndroidUpdater && typeof window.KPAndroidUpdater.checkNow === 'function') {
          window.KPAndroidUpdater.checkNow();
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {});
          }
          return;
        }
        if (!('serviceWorker' in navigator)) return notify('✓ You are on the latest version!');
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return notify('✓ You are on the latest version!');
        await reg.update();
        if (reg.waiting || reg.installing) notify('⟳ Downloading update — reopen app shortly!');
        else notify('✓ You are on the latest version!');
      } catch {
        notify('Could not check updates right now.');
      }
    };
    drawer.querySelectorAll('[data-dr-act="guide"]').forEach(b => b.addEventListener('click', () => {
      closeDrawer();
      const gb = document.getElementById('tv-guide-btn');
      if (gb) { gb.click(); return; }
      openAllGuidesModal();
    }));

    // Universal Interactive "How to Use" Modal covering every Studio
    function openAllGuidesModal() {
      let dlg = document.getElementById('kp-all-guides-dlg');
      if (!dlg) {
        const GUIDE_LIST = [
          ['📄', 'PDF Studio & Reader', '/tools/pdf-merge.html', ['Tap "Read PDF" to open any local PDF in Google Drive-style reader', 'Pinch or double-tap to zoom, use thumbnails (⊞) to jump pages', 'Or merge, split, compress, lock/unlock & sign PDFs — 100% private']],
          ['🖼️', 'Image Studio', '/tools/image-resizer.html', ['Upload any photo or signature from phone/PC', 'Choose exact KB target (e.g. 20 KB / 50 KB) or Passport 4×6 sheet', 'Use HD Restore / Crop & tap Download']],
          ['📷', 'KP Smart Scan', '/tools/image-resizer.html#scan', ['Tap Camera to open full-screen scanner with corner guides', 'Use Light (torch) & Doc Clean / B&W mode for crisp text', 'Save straight as clean PDF or JPG']],
          ['🧮', 'Calc Studio', '/tools/age-calculator.html', ['Enter Date of Birth & cutoff date for exact exam/job age', 'Check Rashi, Numerology, Land Area (Bigha/Katha/Sqft) & EMI/FD', 'Tap Copy to share calculated results']],
          ['∫', 'Math Studio', '/tools/math-studio.html', ['Type equations (e.g. sin(x), x^2) to plot interactive 3-curve graphs', 'Switch tabs for Scientific Calculator, Matrix & Unit Converter', 'Zoom & inspect roots / shaded integrals live']],
          ['📋', 'Form Studio', '/tools/form-pad.html', ['Pick ready templates: BDO / Pradhan Letter, To-Let, Self-Attested', 'Fill simple form fields — preview updates live', 'Print or Download clean PDF in 1 tap']],
          ['📱', 'QR & Chat Studio', '/tools/qr-generator.html', ['Create colorful custom QR codes (UPI, WhatsApp, Wi-Fi, Links)', 'Send direct WhatsApp messages without saving phone numbers', 'Scan QR codes directly via camera or uploaded image']],
          ['💼', 'Business & Bill Studio', '/tools/gst-invoice.html', ['Add shop/client name, items, qty & GST %', 'Auto-calculates subtotal, tax & grand total', 'Download/Print clean invoice or cash receipt']],
          ['🎓', 'Career & Docs Studio', '/tools/ats-checker.html', ['Paste resume & job description for offline ATS keyword match', 'See missing skills & instant score improvement tips', 'Everything stays 100% private in your browser']]
        ];
        dlg = document.createElement('dialog');
        dlg.id = 'kp-all-guides-dlg';
        dlg.className = 'kp-help-dlg';
        dlg.innerHTML = `
          <div class="kp-hlp-head">
            <div><b>▶ How to Use KP ToolVerse</b><small>Tap any studio for quick 3-step guide</small></div>
            <button type="button" class="kp-dr-close" aria-label="Close guides">✕</button>
          </div>
          <div class="kp-hlp-list">
            ${GUIDE_LIST.map(([ico, title, href, steps], i) => `
              <details class="kp-hlp-item"${i === 0 ? ' open' : ''}>
                <summary><span class="kp-dr-ico kp-c-${i}" aria-hidden="true">${ico}</span><strong>${title}</strong><i aria-hidden="true">▾</i></summary>
                <ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol>
                <a class="kp-hlp-open" href="${href.includes('#') ? href.replace('#', '?guide=1#') : href + '?guide=1'}">▶ Open &amp; Watch Guide →</a>
              </details>
            `).join('')}
          </div>
        `;
        document.body.appendChild(dlg);
        dlg.querySelector('.kp-dr-close').onclick = () => dlg.close();
        dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      }
      if (!dlg.open) dlg.showModal();
    }
    drawer.querySelectorAll('[data-dr-act="privacy"]').forEach(b => b.addEventListener('click', () => {
      closeDrawer();
      notify('All files stay 100% on your device — zero upload 🔒');
    }));
    drawer.querySelectorAll('[data-dr-act="update"]').forEach(b => b.addEventListener('click', () => { closeDrawer(); checkUpdate(); }));
    drawer.querySelectorAll('a.kp-dr-link').forEach(a => a.addEventListener('click', closeDrawer));

    // Brand logo acts as drawer trigger on Mobile / Installed App (desktop keeps normal link)
    const brand = nav.querySelector('.brand');
    if (brand) {
      brand.addEventListener('click', e => {
        if (!isMobileOrPwa()) return;
        e.preventDefault();
        openDrawer();
      });
    }

    // === 2. Top-Right ⋮ Button opens the unified Left Slide-In Drawer ===
    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.id = 'kp-more-btn';
    moreBtn.className = 'kp-more-btn';
    moreBtn.setAttribute('aria-label', 'Open menu drawer');
    moreBtn.setAttribute('aria-controls', 'kp-app-drawer');
    moreBtn.setAttribute('aria-expanded', 'false');
    moreBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
    nav.appendChild(moreBtn);
    moreBtn.addEventListener('click', e => {
      e.stopPropagation();
      if (drawer.classList.contains('is-open')) closeDrawer(); else openDrawer();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeDrawer();
    });
  }

  /* Instant Page Feel: Smart Hover/Touch Prefetch + Sleek 3px Top Progress Bar */
  function initInstantNav() {
    if (window.__kpInstantNav) return;
    window.__kpInstantNav = true;
    const st = document.createElement('style');
    st.textContent = '@view-transition{navigation:auto}#kp-nav-bar{position:fixed;top:0;left:0;right:0;height:3px;z-index:2147483000;pointer-events:none;opacity:0;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#6366f1,#ec4899,#f59e0b);box-shadow:0 0 8px rgba(99,102,241,.55);transition:transform .38s cubic-bezier(.16,1,.3,1),opacity .2s ease}a,button,[role="button"]{-webkit-tap-highlight-color:transparent;touch-action:manipulation}.dt-lp-tile:active,.biz-btn:active,.hub-product-card:active,.gr-sbtn:active,.gr-occ:active,.dt-chip:active{transform:scale(.97)!important;transition:transform .08s ease!important}';
    document.head.appendChild(st);
    const bar = document.createElement('div');
    bar.id = 'kp-nav-bar';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    const seen = new Set();
    const canPrefetch = !(navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || '')));
    const internalHref = a => {
      if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return '';
      try {
        const u = new URL(a.href, location.href);
        if (u.origin !== location.origin) return '';
        if (u.pathname === location.pathname && u.search === location.search) return '';
        if (!/\.html$|^\/$/.test(u.pathname)) return '';
        return u.origin + u.pathname + u.search;
      } catch { return ''; }
    };
    const prefetch = e => {
      if (!canPrefetch) return;
      const a = e.target && e.target.closest && e.target.closest('a[href]');
      const url = internalHref(a);
      if (!url || seen.has(url)) return;
      seen.add(url);
      const lk = document.createElement('link');
      lk.rel = 'prefetch'; lk.as = 'document'; lk.href = url;
      document.head.appendChild(lk);
    };
    document.addEventListener('pointerenter', prefetch, true);
    document.addEventListener('touchstart', prefetch, { passive: true, capture: true });

    let t1 = 0, t2 = 0;
    const resetBar = () => {
      clearTimeout(t1); clearTimeout(t2);
      bar.style.opacity = '0'; bar.style.transform = 'scaleX(0)';
    };
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const a = e.target && e.target.closest && e.target.closest('a[href]');
      if (!internalHref(a)) return;
      bar.style.opacity = '1'; bar.style.transform = 'scaleX(0.32)';
      t1 = setTimeout(() => { bar.style.transform = 'scaleX(0.76)'; }, 180);
      t2 = setTimeout(resetBar, 5000);
    }, true);
    window.addEventListener('pageshow', resetBar);
    window.addEventListener('pagehide', resetBar);

    // Subtle Pro-App Offline / Back Online Toast Pill
    const netPill = document.createElement('div');
    netPill.setAttribute('role', 'status');
    netPill.style.cssText = 'position:fixed;left:50%;bottom:74px;transform:translate(-50%,16px);z-index:2147482900;padding:8px 16px;border-radius:999px;font:700 12.5px/1.2 system-ui,sans-serif;color:#fff;background:#0f172a;box-shadow:0 8px 24px rgba(0,0,0,.28);opacity:0;pointer-events:none;transition:opacity .22s ease,transform .22s ease;white-space:nowrap';
    document.body.appendChild(netPill);
    let nt = 0;
    const showNet = (msg, bg, stay) => {
      clearTimeout(nt);
      netPill.textContent = msg; netPill.style.background = bg;
      netPill.style.opacity = '1'; netPill.style.transform = 'translate(-50%,0)';
      if (!stay) nt = setTimeout(() => { netPill.style.opacity = '0'; netPill.style.transform = 'translate(-50%,16px)'; }, 2600);
    };
    window.addEventListener('offline', () => showNet('Offline · Cached tools still work', '#b45309', true));
    window.addEventListener('online', () => showNet('Back online ✓', '#059669', false));
    if (!navigator.onLine) showNet('Offline · Cached tools still work', '#b45309', true);
  }

  window.KP_TOOLS_LANG = lang;
  window.KP_SET_TOOLS_LANG = setLang;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { injectBar(); applyPage(); injectQuickSearch(); applyPwaAppShell(); injectAppShell(); initInstantNav(); });
  } else {
    injectBar(); applyPage(); injectQuickSearch(); applyPwaAppShell(); injectAppShell(); initInstantNav();
  }
})();

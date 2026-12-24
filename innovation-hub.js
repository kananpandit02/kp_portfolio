/* KP Innovation Hub — Lightweight Interactive Motion Layer (zero dependencies, reduced-motion safe) */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');

  // 0. Cinematic HUD portal sweep on open + smooth transition when jumping between hub spaces
  const hubMain = document.querySelector('[data-hub-mood]');
  if (hubMain && !reduced.matches) {
    const moodRoot = getComputedStyle(hubMain);
    const bar = document.createElement('div');
    bar.className = 'hub-portal-flash';
    bar.setAttribute('aria-hidden', 'true');
    bar.style.setProperty('--neon-a', moodRoot.getPropertyValue('--neon-a').trim() || '#22d3ee');
    bar.style.setProperty('--neon-b', moodRoot.getPropertyValue('--neon-b').trim() || '#e879f9');
    document.body.append(bar);
    setTimeout(() => bar.remove(), 1100);

    // Smooth exit transition only for same-origin hub space links
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest?.('a[href]');
      if (!link || link.target === '_blank') return;
      const raw = link.getAttribute('href') || '';
      if (!/^(?:business|hub-products|hub-clients|hub-students|hub-research|hub-startups)\.html$/i.test(raw)) return;
      if (link.href === location.href) return;
      e.preventDefault();
      hubMain.classList.add('hub-page-exit');
      setTimeout(() => { location.href = link.href; }, 175);
    });
    // Ensure back/forward browser cache restores visibility cleanly
    window.addEventListener('pageshow', () => hubMain.classList.remove('hub-page-exit'));
  }

  // 0b. Bold one-by-one spotlight highlight across hub overview AND all 5 sub-pages
  if (!reduced.matches) {
    const startTour = selector => {
      const group = [...document.querySelectorAll(selector)];
      if (group.length < 2) return;
      let idx = -1, paused = false;
      const clear = () => group.forEach(el => el.classList.remove('hub-tour-active'));
      group.forEach(el => {
        el.addEventListener('pointerenter', () => { paused = true; clear(); }, { passive: true });
        el.addEventListener('pointerleave', () => { paused = false; }, { passive: true });
        el.addEventListener('focusin', () => { paused = true; clear(); });
        el.addEventListener('focusout', () => { paused = false; });
      });
      const step = () => {
        if (paused || document.hidden) return;
        const visible = group.filter(el => !el.hidden);
        if (visible.length < 2) { clear(); return; }
        clear();
        idx = (idx + 1) % visible.length;
        visible[idx].classList.add('hub-tour-active');
      };
      setTimeout(() => { step(); setInterval(step, 1300); }, 850);
    };
    startTour('.hub-launchpad .hub-launch-row');
    startTour('#hub-sections .hub-space-card');
    startTour('#product-grid .biz-card');
    startTour('.biz-services .biz-card');
    startTour('main[data-hub-mood="growth"] .biz-grid .biz-card');
    startTour('main[data-hub-mood="precision"] .biz-grid .biz-card');
    startTour('main[data-hub-mood="momentum"] .biz-process li');
  }

  // 1. Cursor spotlight + subtle 3D tilt on desktop pointers
  const interactive = document.querySelectorAll('.hub-studio-hero, .hub-space-card, .biz-card, .hub-launch-row, .biz-process li');
  if (fine.matches && !reduced.matches) {
    interactive.forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const x = ((e.clientX - r.left) / r.width) * 100;
        const y = ((e.clientY - r.top) / r.height) * 100;
        el.style.setProperty('--mx', x.toFixed(1) + '%');
        el.style.setProperty('--my', y.toFixed(1) + '%');
        if (el.matches('.hub-space-card, .biz-card')) {
          const rx = ((y - 50) / 50) * -3.5;
          const ry = ((x - 50) / 50) * 4;
          el.style.setProperty('--rx', rx.toFixed(2) + 'deg');
          el.style.setProperty('--ry', ry.toFixed(2) + 'deg');
        }
      }, { passive: true });
      el.addEventListener('pointerleave', () => {
        el.style.removeProperty('--rx');
        el.style.removeProperty('--ry');
      }, { passive: true });
    });
  }

  // 2. Smooth staggered scroll reveal
  const targets = document.querySelectorAll('.hub-space-card, .biz-card, .biz-process li, .biz-faq details, .biz-final, .hub-proof-bar');
  if (!reduced.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('hub-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    targets.forEach((el, i) => {
      el.classList.add('hub-reveal');
      el.style.setProperty('--hub-delay', Math.min(i % 6, 5) * 65 + 'ms');
      io.observe(el);
    });
    // Safety fallback so nothing ever stays invisible
    setTimeout(() => targets.forEach(el => el.classList.add('hub-in')), 1800);
  }

  // 3. Rotating hero highlight phrase
  const rotator = document.querySelector('[data-hub-rotate]');
  if (rotator && !reduced.matches) {
    const words = rotator.dataset.hubRotate.split('|').map(w => w.trim()).filter(Boolean);
    let idx = 0;
    if (words.length > 1) {
      setInterval(() => {
        if (document.hidden) return;
        rotator.classList.add('hub-swap-out');
        setTimeout(() => {
          idx = (idx + 1) % words.length;
          rotator.textContent = words[idx];
          rotator.classList.remove('hub-swap-out');
        }, 280);
      }, 2800);
    }
  }

  // 4. Interactive product filter pills (hub-products.html)
  const filterBar = document.querySelector('.hub-filter-bar');
  if (filterBar) {
    const buttons = [...filterBar.querySelectorAll('button[data-filter]')];
    const cards = [...document.querySelectorAll('[data-hub-status]')];
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.filter;
        buttons.forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        cards.forEach(card => {
          const show = mode === 'all' || card.dataset.hubStatus === mode;
          card.hidden = !show;
          if (show) card.classList.add('hub-in');
        });
      });
    });
  }

  // 4b. Interactive FAQ category filter pills + smooth one-at-a-time accordion
  const faqFilterBar = document.querySelector('.hub-faq-filters');
  const faqItems = [...document.querySelectorAll('.biz-faq details[data-faq-cat]')];
  if (faqItems.length) {
    faqItems.forEach(item => {
      item.addEventListener('toggle', () => {
        if (item.open) faqItems.forEach(other => { if (other !== item) other.open = false; });
      });
    });
  }
  if (faqFilterBar && faqItems.length) {
    const fBtns = [...faqFilterBar.querySelectorAll('button[data-faq-filter]')];
    fBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.faqFilter;
        fBtns.forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        faqItems.forEach(item => {
          const show = cat === 'all' || item.dataset.faqCat === cat;
          item.hidden = !show;
          if (!show) item.open = false;
        });
      });
    });
  }

  // 4c. Colorful Enquiry Form live progress tracker, smart counter, review strip & copy reference
  const form = document.getElementById('business-enquiry-form');
  if (form) {
    const steps = {
      client: form.querySelector('[data-step="client"]'),
      services: form.querySelector('[data-step="services"]'),
      project: form.querySelector('[data-step="project"]'),
      contact: form.querySelector('[data-step="contact"]')
    };
    const req = document.getElementById('enquiry-requirements');
    const count = document.getElementById('enquiry-char-count');
    const summary = document.getElementById('enquiry-summary');
    const copyBtn = document.getElementById('enquiry-copy-ref');
    const copyStatus = document.getElementById('enquiry-copy-status');
    const refCode = document.getElementById('enquiry-reference');

    const syncFormUI = () => {
      const client = form.querySelector('input[name="clientType"]:checked')?.value || '';
      const svcs = [...form.querySelectorAll('input[name="services"]:checked')].map(x => x.value);
      const title = (form.elements.title?.value || '').trim();
      const body = (req?.value || '').trim();
      const name = (form.elements.name?.value || '').trim();
      const email = form.elements.email;

      steps.client?.classList.toggle('is-done', Boolean(client));
      steps.services?.classList.toggle('is-done', svcs.length > 0);
      steps.project?.classList.toggle('is-done', title.length >= 3 && body.length >= 20);
      steps.contact?.classList.toggle('is-done', name.length >= 2 && Boolean(email?.value.trim()) && email.checkValidity());

      if (count && req) {
        const len = req.value.length;
        if (len === 0) {
          count.textContent = '0 / 3000';
          delete count.dataset.state;
        } else if (len < 20) {
          count.textContent = (20 - len) + ' more chars needed · ' + len + ' / 3000';
          count.dataset.state = 'need';
        } else {
          count.textContent = '✓ Ready · ' + len + ' / 3000';
          count.dataset.state = 'ready';
        }
      }

      if (summary) {
        const pills = [];
        if (client) pills.push(client);
        svcs.forEach(s => pills.push(s));
        summary.replaceChildren();
        if (pills.length) {
          const label = document.createElement('strong');
          label.textContent = 'Selected:';
          summary.append(label);
          pills.forEach(p => {
            const chip = document.createElement('span');
            chip.textContent = p;
            summary.append(chip);
          });
          summary.hidden = false;
        } else {
          summary.hidden = true;
        }
      }
    };

    form.addEventListener('input', syncFormUI);
    form.addEventListener('change', syncFormUI);
    form.addEventListener('reset', () => setTimeout(syncFormUI, 0));
    syncFormUI();

    copyBtn?.addEventListener('click', async () => {
      const value = (refCode?.textContent || '').trim();
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        if (copyStatus) copyStatus.textContent = 'Reference copied to clipboard!';
      } catch {
        if (copyStatus) copyStatus.textContent = 'Copy manually: ' + value;
      }
    });
  }

  // 5. Unique full-page live animated background per space (matches page psychology)
  const main = document.querySelector('[data-hub-mood]');
  if (main && !reduced.matches) {
    const mood = main.dataset.hubMood;
    const canvas = document.createElement('canvas');
    canvas.id = 'hub-mood-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      let w = 0, h = 0, raf = 0, t = 0;
      const dpr = () => Math.min(window.devicePixelRatio || 1, 1.5);
      const isDark = () => document.documentElement.dataset.kpTheme === 'dark';
      const resize = () => {
        w = window.innerWidth; h = window.innerHeight;
        const d = dpr(); canvas.width = w * d; canvas.height = h * d;
        ctx.setTransform(d, 0, 0, d, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize, { passive: true });
      const count = window.innerWidth < 600 ? 28 : 54;
      const items = Array.from({ length: count }, (_, i) => ({
        x: Math.random(), y: Math.random(),
        vx: (Math.random() - 0.5) * 0.0005,
        vy: (Math.random() - 0.5) * 0.0005,
        s: 1.5 + (i % 5) * 0.85,
        p: Math.random() * Math.PI * 2,
        c: i % 3
      }));

      function draw() {
        raf = 0;
        if (document.hidden) return;
        t += 0.014;
        ctx.clearRect(0, 0, w, h);
        const dark = isDark();

        if (mood === 'discovery') {
          // Electric Magenta & Cyan constellation
          const cols = dark ? ['#e879f9', '#22d3ee', '#f0abfc'] : ['#c026d3', '#0891b2', '#7e22ce'];
          for (const a of items) {
            a.x = (a.x + a.vx + 1) % 1; a.y = (a.y + a.vy + 1) % 1;
            const ax = a.x * w, ay = a.y * h;
            ctx.fillStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.55 : 0.35;
            ctx.beginPath(); ctx.arc(ax, ay, a.s, 0, Math.PI * 2); ctx.fill();
            for (const b of items) {
              const dist = Math.hypot(ax - b.x * w, ay - b.y * h);
              if (dist > 0 && dist < 115) {
                ctx.strokeStyle = cols[a.c]; ctx.globalAlpha = (1 - dist / 115) * (dark ? 0.22 : 0.14);
                ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(b.x * w, b.y * h); ctx.stroke();
              }
            }
          }
        } else if (mood === 'products') {
          // Neon Mint & Hyper Blue pulses gliding downward
          const cols = dark ? ['#2ef2b8', '#38bdf8', '#6ee7b7'] : ['#059669', '#2563eb', '#0d9488'];
          items.forEach(a => {
            a.y = (a.y + 0.0014 + a.s * 0.0003) % 1;
            const x = a.x * w, y = a.y * h, len = 26 + a.s * 12;
            const grad = ctx.createLinearGradient(x, y - len, x, y);
            grad.addColorStop(0, 'transparent'); grad.addColorStop(1, cols[a.c]);
            ctx.strokeStyle = grad; ctx.lineWidth = 1.6; ctx.globalAlpha = dark ? 0.55 : 0.35;
            ctx.beginPath(); ctx.moveTo(x, y - len); ctx.lineTo(x, y); ctx.stroke();
            ctx.fillStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.75 : 0.5;
            ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
          });
        } else if (mood === 'trust') {
          // Cyber Gold & Royal Cobalt orbits
          const cols = dark ? ['#facc15', '#60a5fa', '#fde047'] : ['#b45309', '#1d4ed8', '#334155'];
          ctx.save(); ctx.translate(w * 0.82, h * 0.52);
          for (let i = 0; i < 6; i++) {
            const r = Math.min(w, h) * (0.2 + i * 0.11);
            ctx.strokeStyle = cols[i % 3]; ctx.globalAlpha = dark ? 0.22 : 0.14; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
            const ang = t * (0.22 - i * 0.025) + i * 1.1;
            ctx.fillStyle = cols[i % 3]; ctx.globalAlpha = dark ? 0.65 : 0.45;
            ctx.beginPath(); ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r, 3.2, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        } else if (mood === 'growth') {
          // Lime Circuit & Aqua bubbles
          const cols = dark ? ['#a3e635', '#2dd4bf', '#bef264'] : ['#4d7c0f', '#0d9488', '#059669'];
          items.forEach(a => {
            a.y = (a.y - (0.0005 + a.s * 0.00018) + 1) % 1;
            const x = a.x * w + Math.sin(t + a.p) * 14, y = a.y * h;
            ctx.fillStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.26 : 0.18;
            ctx.beginPath(); ctx.arc(x, y, a.s * 3.1, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.45 : 0.3; ctx.lineWidth = 1;
            ctx.stroke();
          });
        } else if (mood === 'precision') {
          // Ice Cyan & Steel Violet radar scanner
          const col = dark ? '#67e8f9' : '#0369a1';
          const scanY = ((t * 48) % (h + 120)) - 60;
          const grad = ctx.createLinearGradient(0, scanY - 50, 0, scanY + 50);
          grad.addColorStop(0, 'transparent'); grad.addColorStop(0.5, col); grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad; ctx.globalAlpha = dark ? 0.14 : 0.09;
          ctx.fillRect(0, scanY - 50, w, 100);
          ctx.fillStyle = col;
          for (let gx = 40; gx < w; gx += 76) {
            for (let gy = 40; gy < h; gy += 76) {
              const near = Math.max(0, 1 - Math.abs(gy - scanY) / 140);
              ctx.globalAlpha = (dark ? 0.16 : 0.11) + near * 0.42;
              ctx.fillRect(gx - 1, gy - 1, 2.2, 2.2);
            }
          }
        } else if (mood === 'momentum') {
          // Laser Coral & Amber Volt launch streaks
          const cols = dark ? ['#fb7185', '#fbbf24', '#f472b6'] : ['#be123c', '#c2410c', '#db2777'];
          items.forEach(a => {
            a.x = (a.x + 0.0022 + a.s * 0.0005) % 1;
            a.y = (a.y - 0.0014 - a.s * 0.0003 + 1) % 1;
            const x = a.x * w, y = a.y * h, len = 28 + a.s * 11;
            const grad = ctx.createLinearGradient(x - len, y + len * 0.65, x, y);
            grad.addColorStop(0, 'transparent'); grad.addColorStop(1, cols[a.c]);
            ctx.strokeStyle = grad; ctx.lineWidth = 2; ctx.globalAlpha = dark ? 0.55 : 0.34;
            ctx.beginPath(); ctx.moveTo(x - len, y + len * 0.65); ctx.lineTo(x, y); ctx.stroke();
          });
        }
        ctx.globalAlpha = 1;
        raf = requestAnimationFrame(draw);
      }
      const sync = () => { if (raf) cancelAnimationFrame(raf); raf = 0; if (!document.hidden) raf = requestAnimationFrame(draw); };
      document.addEventListener('visibilitychange', sync);
      sync();
    }
  }
})();

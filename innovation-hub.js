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
    startTour('#upcoming-products .biz-card');
    startTour('.biz-services .biz-card');
    startTour('#small-business .biz-card');
    startTour('#tracks .biz-card');
    startTour('#session-formats .biz-card');
    startTour('#test-formats .biz-card');
    startTour('#example-areas .biz-card');
    startTour('#student-tools .biz-card');
    startTour('#studies .biz-card');
    startTour('main[data-hub-mood="momentum"] .biz-process li');
    startTour('#mvp-blueprints .biz-card');
  }

  // 0c. Animated Curved SVG Milestone Wave (#why-me, #learning-path, #research-process)
  const whyGrid = document.querySelector('#why-me .biz-grid, #learning-path .biz-grid, #research-process .biz-grid');
  if (whyGrid) {
    const milestones = [...whyGrid.querySelectorAll('.biz-card')];
    if (milestones.length >= 2) {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'hub-curve-svg');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = '<defs><linearGradient id="hub-ms-grad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#facc15"/><stop offset="35%" stop-color="#60a5fa"/><stop offset="70%" stop-color="#34d399"/><stop offset="100%" stop-color="#fb7185"/></linearGradient></defs><path class="hub-curve-track"/><path class="hub-curve-glow" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>';
      const dots = milestones.map(() => {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('class', 'hub-curve-dot');
        c.setAttribute('r', '6');
        svg.append(c);
        return c;
      });
      whyGrid.prepend(svg);
      const track = svg.querySelector('.hub-curve-track');
      const glow = svg.querySelector('.hub-curve-glow');

      const buildCurve = () => {
        const gRect = whyGrid.getBoundingClientRect();
        if (!gRect.width) return;
        svg.setAttribute('viewBox', `0 0 ${gRect.width} 50`);
        const pts = milestones.map(el => {
          const r = el.getBoundingClientRect();
          return { x: r.left - gRect.left + r.width / 2, y: 34 };
        });
        let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y}`;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const midX = (a.x + b.x) / 2;
          const archY = i % 2 === 0 ? 4 : 48;
          d += ` Q ${midX.toFixed(1)} ${archY} ${b.x.toFixed(1)} ${b.y}`;
        }
        track.setAttribute('d', d);
        glow.setAttribute('d', d);
        pts.forEach((p, i) => {
          dots[i].setAttribute('cx', p.x.toFixed(1));
          dots[i].setAttribute('cy', p.y);
        });
      };

      const paint = active => {
        const offset = milestones.length > 1 ? 100 - (active / (milestones.length - 1)) * 100 : 0;
        glow.setAttribute('stroke-dashoffset', offset.toFixed(1));
        milestones.forEach((c, i) => {
          c.classList.toggle('ms-open', i <= active);
          c.classList.toggle('ms-current', i === active);
          dots[i].classList.toggle('is-open', i <= active);
          dots[i].classList.toggle('is-current', i === active);
          dots[i].setAttribute('r', i === active ? '8.5' : i < active ? '6.5' : '5.5');
        });
      };

      buildCurve();
      window.addEventListener('resize', buildCurve, { passive: true });
      if (reduced.matches) {
        paint(milestones.length - 1);
      } else {
        let idx = 0, paused = false, started = false, timer = 0;
        milestones.forEach((c, i) => {
          c.addEventListener('pointerenter', () => { paused = true; paint(i); }, { passive: true });
          c.addEventListener('pointerleave', () => { paused = false; }, { passive: true });
        });
        const begin = () => {
          if (started) return;
          started = true;
          buildCurve();
          paint(0);
          timer = setInterval(() => {
            if (paused || document.hidden) return;
            idx = (idx + 1) % milestones.length;
            paint(idx);
          }, 1300);
        };
        if ('IntersectionObserver' in window) {
          const mio = new IntersectionObserver(entries => {
            if (entries.some(e => e.isIntersecting)) { begin(); mio.disconnect(); }
          }, { threshold: 0.2 });
          mio.observe(whyGrid);
        } else begin();
        setTimeout(begin, 1600);
        window.addEventListener('pagehide', () => clearInterval(timer));
      }
    }
  }

  // 1. Cursor spotlight + subtle 3D tilt on desktop pointers
  const interactive = document.querySelectorAll('.hub-studio-hero:not([data-no-tilt]), .hub-space-card:not([data-no-tilt]), .biz-card:not([data-no-tilt]):not(.ir-wrap), .hub-launch-row:not([data-no-tilt]), .biz-process li:not([data-no-tilt])');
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
    // Support ?demo=1&service=... and ?learn=1&topic=... pre-fill without touching backend fields or auto-submitting
    const params = new URLSearchParams(location.search);
    if (form.elements.title && !form.elements.title.value.trim()) {
      if (params.get('demo') === '1') {
        const svc = params.get('service') || '';
        const safeSvc = ['Generative AI','Agentic AI','Voice AI','Data & ML','Web & API development','Research & consulting'].includes(svc) ? svc : '';
        form.elements.title.value = safeSvc ? 'Demo Request — ' + safeSvc : 'Demo Request';
        const note = document.createElement('p');
        note.className = 'hub-demo-note';
        note.textContent = 'Demo request pre-filled — share your goal or preferred time below and submit when ready.';
        form.prepend(note);
      } else if (params.get('learn') === '1') {
        const topic = params.get('topic') || '';
        const topicMap = {
          'Mathematics Foundations': 'Data & ML',
          'Math for AI & Data Science': 'Data & ML',
          'Exam & Doubt-Clearing Clinics': 'Research & consulting',
          'Python & SQL Foundations': 'Data & ML',
          'Data Science & ML Track': 'Data & ML',
          'Generative AI & RAG Workshop': 'Generative AI',
          'Final-Year Project Mentorship': 'Research & consulting',
          'Resume, GitHub & Interview Prep': 'Research & consulting'
        };
        const safeTopic = Object.prototype.hasOwnProperty.call(topicMap, topic) ? topic : '';
        const mappedSvc = safeTopic ? topicMap[safeTopic] : 'Research & consulting';
        form.elements.title.value = safeTopic ? 'Learning Enquiry — ' + safeTopic : 'Learning & Mentorship Enquiry';
        if (!form.querySelector('input[name="clientType"]:checked')) {
          const ind = form.querySelector('input[name="clientType"][value="Individual"]');
          if (ind) ind.checked = true;
        }
        if (!form.querySelector('input[name="services"]:checked')) {
          const svcBox = form.querySelector(`input[name="services"][value="${mappedSvc}"]`);
          if (svcBox) svcBox.checked = true;
        }
        const note = document.createElement('p');
        note.className = 'hub-demo-note';
        note.textContent = 'Student enquiry pre-filled (Individual + ' + mappedSvc + ' selected) — share your class/level, goal, and preferred schedule below.';
        form.prepend(note);
      }
    }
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
      let w = 0, h = 0, raf = 0, t = 0, mx = 0.5, my = 0.5;
      const dpr = () => Math.min(window.devicePixelRatio || 1, 1.5);
      const isDark = () => document.documentElement.dataset.kpTheme === 'dark';
      const resize = () => {
        w = window.innerWidth; h = window.innerHeight;
        const d = dpr(); canvas.width = w * d; canvas.height = h * d;
        ctx.setTransform(d, 0, 0, d, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize, { passive: true });
      if (fine.matches) {
        window.addEventListener('pointermove', e => {
          mx = e.clientX / (w || 1);
          my = e.clientY / (h || 1);
        }, { passive: true });
      }
      const drawRibbon = (yBase, amp, freq, phase, color, lw, alpha) => {
        ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.globalAlpha = alpha;
        ctx.beginPath();
        const step = Math.max(18, Math.round(w / 56));
        for (let x = 0; x <= w + step; x += step) {
          const y = yBase + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.45 - phase * 0.7) * amp * 0.38;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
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
          // Electric Magenta & Deep Cyan constellation + soft harmonic waves
          const cols = dark ? ['#e879f9', '#22d3ee', '#f0abfc'] : ['#a21caf', '#0e7490', '#6d28d9'];
          const py = (my - 0.5) * 28;
          drawRibbon(h * 0.28 + py, 28, 0.0035, t * 0.62, cols[0], 1.5, dark ? 0.2 : 0.22);
          drawRibbon(h * 0.74 - py * 0.5, 32, 0.003, -t * 0.5 + 1.6, cols[1], 1.5, dark ? 0.18 : 0.2);
          for (const a of items) {
            a.x = (a.x + a.vx + 1) % 1; a.y = (a.y + a.vy + 1) % 1;
            const ax = a.x * w + (mx - 0.5) * 14, ay = a.y * h + (my - 0.5) * 10;
            ctx.fillStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.68 : 0.62;
            ctx.beginPath(); ctx.arc(ax, ay, a.s * 1.1, 0, Math.PI * 2); ctx.fill();
            for (const b of items) {
              const bx = b.x * w + (mx - 0.5) * 14, by = b.y * h + (my - 0.5) * 10;
              const dist = Math.hypot(ax - bx, ay - by);
              if (dist > 0 && dist < 120) {
                ctx.strokeStyle = cols[a.c]; ctx.globalAlpha = (1 - dist / 120) * (dark ? 0.28 : 0.28);
                ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
              }
            }
          }
        } else if (mood === 'products') {
          // Pro AI Lab: flowing signal waves + vertical neon data beams + connected sonar nodes
          const cols = dark ? ['#2ef2b8', '#38bdf8', '#818cf8'] : ['#047857', '#1d4ed8', '#0e7490'];
          const py = (my - 0.5) * 28;
          drawRibbon(h * 0.34 + py, 28, 0.0042, t * 0.85, cols[0], 1.6, dark ? 0.22 : 0.26);
          drawRibbon(h * 0.68 - py * 0.6, 34, 0.0034, -t * 0.65 + 1.4, cols[1], 1.5, dark ? 0.2 : 0.24);
          items.forEach((a, i) => {
            a.y = (a.y + 0.0014 + a.s * 0.0003) % 1;
            const x = a.x * w + (mx - 0.5) * (10 + (i % 4) * 6);
            const y = a.y * h, len = 36 + a.s * 14;
            const grad = ctx.createLinearGradient(x, y - len, x, y);
            grad.addColorStop(0, 'transparent'); grad.addColorStop(1, cols[a.c]);
            ctx.strokeStyle = grad; ctx.lineWidth = dark ? 2 : 2.1; ctx.globalAlpha = dark ? 0.56 : 0.52;
            ctx.beginPath(); ctx.moveTo(x, y - len); ctx.lineTo(x, y); ctx.stroke();
            ctx.fillStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.86 : 0.72;
            ctx.beginPath(); ctx.arc(x, y, dark ? 2.2 : 2.5, 0, Math.PI * 2); ctx.fill();
            if (i % 8 === 0) {
              ctx.strokeStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.28 : 0.32; ctx.lineWidth = 1.2;
              const ring = 8 + ((t * 14 + a.p * 6) % 18);
              ctx.beginPath(); ctx.arc(x, y, ring, 0, Math.PI * 2); ctx.stroke();
            }
          });
        } else if (mood === 'trust') {
          // Executive Sapphire & Champagne Gold: sweeping silk ribbons + rotating precision compass orbits
          const cols = dark ? ['#facc15', '#60a5fa', '#fbbf24'] : ['#92400e', '#1d4ed8', '#334155'];
          const py = (my - 0.5) * 34;
          drawRibbon(h * 0.24 + py * 0.5, 36, 0.0028, t * 0.55, cols[0], 1.8, dark ? 0.24 : 0.28);
          drawRibbon(h * 0.54 - py * 0.4, 44, 0.0023, -t * 0.42 + 2.1, cols[1], 1.7, dark ? 0.22 : 0.25);
          drawRibbon(h * 0.82 + py * 0.3, 30, 0.0031, t * 0.48 + 4.2, cols[2], 1.4, dark ? 0.16 : 0.2);
          ctx.save(); ctx.translate(w * 0.8 + (mx - 0.5) * 32, h * 0.48 + (my - 0.5) * 26);
          for (let i = 0; i < 6; i++) {
            const r = Math.min(w, h) * (0.17 + i * 0.11);
            ctx.strokeStyle = cols[i % 3]; ctx.globalAlpha = dark ? 0.28 : 0.32; ctx.lineWidth = dark ? 1.4 : 1.7;
            ctx.setLineDash(i % 2 === 0 ? [] : [8, 10]);
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
            const ang = t * (0.19 - i * 0.022) + i * 1.1;
            const ox = Math.cos(ang) * r, oy = Math.sin(ang) * r;
            ctx.fillStyle = cols[i % 3]; ctx.globalAlpha = dark ? 0.85 : 0.78;
            ctx.beginPath(); ctx.arc(ox, oy, 4, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = dark ? 0.26 : 0.36;
            ctx.beginPath(); ctx.arc(ox, oy, 10 + Math.sin(t * 2 + i) * 2, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
        } else if (mood === 'growth') {
          // Sunlit Math & Science Atelier: harmonic sine waves + frosted glass bubbles & floating math glyphs
          const cols = dark ? ['#a3e635', '#2dd4bf', '#fde047'] : ['#3f6212', '#0f766e', '#b45309'];
          const py = (my - 0.5) * 26;
          drawRibbon(h * 0.28 + py, 24, 0.0052, t * 0.72, cols[1], 1.5, dark ? 0.24 : 0.28);
          drawRibbon(h * 0.74 - py * 0.6, 28, 0.0044, -t * 0.58 + 1.8, cols[0], 1.5, dark ? 0.22 : 0.26);
          const glyphs = ['∑', 'π', '∫', '√', 'Δ', 'λ', 'θ', '{}', 'f(x)', '∞'];
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          items.forEach((a, i) => {
            a.y = (a.y - (0.0005 + a.s * 0.00018) + 1) % 1;
            const x = a.x * w + Math.sin(t * 0.9 + a.p) * 18 + (mx - 0.5) * (14 + (i % 3) * 8);
            const y = a.y * h;
            if (i % 3 === 0) {
              const rad = 16 + a.s * 3;
              ctx.fillStyle = dark ? 'rgba(15,35,30,.38)' : 'rgba(255,255,255,.55)';
              ctx.strokeStyle = cols[a.c]; ctx.lineWidth = 1.2;
              ctx.globalAlpha = dark ? 0.55 : 0.62;
              ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
              ctx.font = `700 ${Math.round(12 + a.s * 2.2)}px ui-monospace,SFMono-Regular,Menlo,monospace`;
              ctx.fillStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.78 : 0.72;
              ctx.fillText(glyphs[i % glyphs.length], x, y + 0.5);
            } else {
              ctx.fillStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.22 : 0.24;
              ctx.beginPath(); ctx.arc(x, y, a.s * 2.8, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.42 : 0.46; ctx.lineWidth = 1.1;
              ctx.stroke();
            }
          });
        } else if (mood === 'precision') {
          // Research Lab: precision radar sweep + glowing coordinate lattice + linked graph nodes
          const col = dark ? '#67e8f9' : '#0369a1';
          const col2 = dark ? '#a5b4fc' : '#4f46e5';
          const scanY = ((t * 52) % (h + 140)) - 70;
          const grad = ctx.createLinearGradient(0, scanY - 60, 0, scanY + 60);
          grad.addColorStop(0, 'transparent'); grad.addColorStop(0.5, col); grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad; ctx.globalAlpha = dark ? 0.16 : 0.18;
          ctx.fillRect(0, scanY - 60, w, 120);
          ctx.fillStyle = col;
          for (let gx = 44; gx < w; gx += 72) {
            for (let gy = 44; gy < h; gy += 72) {
              const near = Math.max(0, 1 - Math.abs(gy - scanY) / 145);
              ctx.globalAlpha = (dark ? 0.18 : 0.22) + near * 0.5;
              const sz = 2.2 + near * 1.4;
              ctx.fillRect(gx - sz / 2, gy - sz / 2, sz, sz);
            }
          }
          // Subtle connected knowledge-graph nodes echoing GraphRAG dissertation
          const nodes = items.slice(0, 18);
          nodes.forEach((a, i) => {
            a.x = (a.x + a.vx * 0.7 + 1) % 1; a.y = (a.y + a.vy * 0.7 + 1) % 1;
            const ax = a.x * w + (mx - 0.5) * 16, ay = a.y * h + (my - 0.5) * 12;
            ctx.fillStyle = i % 2 === 0 ? col : col2; ctx.globalAlpha = dark ? 0.55 : 0.5;
            ctx.beginPath(); ctx.arc(ax, ay, 2.8, 0, Math.PI * 2); ctx.fill();
            for (let j = i + 1; j < nodes.length; j++) {
              const b = nodes[j];
              const bx = b.x * w + (mx - 0.5) * 16, by = b.y * h + (my - 0.5) * 12;
              const d = Math.hypot(ax - bx, ay - by);
              if (d < 165) {
                ctx.strokeStyle = col2; ctx.globalAlpha = (1 - d / 165) * (dark ? 0.28 : 0.26);
                ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
              }
            }
          });
        } else if (mood === 'momentum') {
          // Startup Launchpad: sweeping upward launch ribbons + glowing coral/amber spark streaks
          const cols = dark ? ['#fb7185', '#fbbf24', '#f472b6'] : ['#be123c', '#c2410c', '#db2777'];
          const py = (my - 0.5) * 30;
          drawRibbon(h * 0.3 + py, 30, 0.0036, t * 0.78, cols[0], 1.7, dark ? 0.24 : 0.26);
          drawRibbon(h * 0.72 - py * 0.5, 34, 0.003, -t * 0.62 + 1.5, cols[1], 1.6, dark ? 0.22 : 0.24);
          items.forEach((a, i) => {
            a.x = (a.x + 0.0021 + a.s * 0.0005) % 1;
            a.y = (a.y - 0.0014 - a.s * 0.0003 + 1) % 1;
            const x = a.x * w + (mx - 0.5) * 14, y = a.y * h, len = 34 + a.s * 12;
            const grad = ctx.createLinearGradient(x - len, y + len * 0.65, x, y);
            grad.addColorStop(0, 'transparent'); grad.addColorStop(1, cols[a.c]);
            ctx.strokeStyle = grad; ctx.lineWidth = dark ? 2.2 : 2.3; ctx.globalAlpha = dark ? 0.62 : 0.56;
            ctx.beginPath(); ctx.moveTo(x - len, y + len * 0.65); ctx.lineTo(x, y); ctx.stroke();
            if (i % 6 === 0) {
              ctx.fillStyle = cols[a.c]; ctx.globalAlpha = dark ? 0.85 : 0.75;
              ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
            }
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

  // 6. One-click Copy Email utility buttons (e.g. hub-students.html closing CTA)
  document.querySelectorAll('[data-copy-email]').forEach(btn => {
    const label = btn.textContent;
    btn.addEventListener('click', async () => {
      const addr = btn.dataset.copyEmail || '';
      if (!addr) return;
      try {
        await navigator.clipboard.writeText(addr);
        btn.textContent = '✓ Email Copied';
      } catch {
        btn.textContent = addr;
      }
      setTimeout(() => { btn.textContent = label; }, 2200);
    });
  });

  // 7. Dedicated Simple Student Enquiry Form (hub-students.html -> existing /api/business-enquiry)
  const stuForm = document.getElementById('student-enquiry-form');
  if (stuForm) {
    const fields = document.getElementById('student-enquiry-fields');
    const submit = document.getElementById('student-enquiry-submit');
    const status = document.getElementById('student-enquiry-status');
    const success = document.getElementById('student-enquiry-success');
    const refEl = document.getElementById('student-enquiry-reference');
    const copyRefBtn = document.getElementById('student-enquiry-copy-ref');
    const copyRefStatus = document.getElementById('student-enquiry-copy-status');
    const goalEl = document.getElementById('student-goal');
    const charCount = document.getElementById('student-char-count');
    const another = document.getElementById('student-enquiry-another');
    const syncStuCount = () => {
      if (!goalEl || !charCount) return;
      const len = goalEl.value.length;
      if (len === 0) { charCount.textContent = '0 / 2000'; delete charCount.dataset.state; }
      else if (len < 10) { charCount.textContent = (10 - len) + ' more chars needed · ' + len + ' / 2000'; charCount.dataset.state = 'need'; }
      else { charCount.textContent = '✓ Ready · ' + len + ' / 2000'; charCount.dataset.state = 'ready'; }
    };
    goalEl?.addEventListener('input', syncStuCount);
    copyRefBtn?.addEventListener('click', async () => {
      const ref = (refEl?.textContent || '').trim();
      if (!ref) return;
      try { await navigator.clipboard.writeText(ref); copyRefStatus.textContent = 'Reference copied.'; }
      catch { copyRefStatus.textContent = 'Copy manually: ' + ref; }
      setTimeout(() => { if (copyRefStatus) copyRefStatus.textContent = ''; }, 2400);
    });
    const svcMap = {
      'Mathematics Foundations': 'Data & ML',
      'Math for AI & Data Science': 'Data & ML',
      'Exam & Doubt-Clearing Clinics': 'Research & consulting',
      'Python & SQL Foundations': 'Data & ML',
      'Data Science & ML Track': 'Data & ML',
      'Generative AI & RAG Workshop': 'Generative AI',
      'Final-Year Project Mentorship': 'Research & consulting',
      'Resume, GitHub & Interview Prep': 'Research & consulting'
    };
    const setStatus = (msg, state = '') => { status.textContent = msg; status.dataset.state = state; };
    let pending = false, previous = '', submissionId = '';

    // Card "Enquire →" buttons pre-select the matching track chip right on this page
    document.querySelectorAll('[data-student-pick]').forEach(link => {
      link.addEventListener('click', () => {
        const track = link.dataset.studentPick;
        const radio = [...stuForm.querySelectorAll('input[name="studentTrack"]')].find(r => r.value === track);
        if (radio) radio.checked = true;
        setTimeout(() => stuForm.elements.studentGoal?.focus({ preventScroll: true }), 450);
      });
    });

    stuForm.addEventListener('input', () => { if (!pending) setStatus(''); });
    stuForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (pending || !stuForm.reportValidity()) return;
      const v = new FormData(stuForm);
      const read = k => String(v.get(k) || '').trim();
      const level = read('studentLevel');
      const track = read('studentTrack');
      const format = read('studentFormat') || 'Not sure yet';
      const school = read('studentSchool');
      const city = read('studentCity');
      const goal = read('studentGoal');
      const name = read('name');
      const email = read('email');
      const phone = read('phone');
      if (!phone || !/^\+?[0-9(). -]+$/.test(phone) || phone.replace(/\D/g, '').length < 7 || phone.replace(/\D/g, '').length > 15) {
        setStatus('Enter a valid Phone / WhatsApp number (7–15 digits).', 'error');
        stuForm.elements.phone?.focus();
        return;
      }
      if (name.length < 2 || goal.length < 10) {
        setStatus('Please enter your name and at least 10 characters describing what you need.', 'error');
        return;
      }
      const mappedService = Object.prototype.hasOwnProperty.call(svcMap, track) ? svcMap[track] : 'Research & consulting';
      const requirements = [
        'Student Level: ' + level,
        'Learning Track: ' + track,
        'Preferred Format: ' + format,
        school ? 'School / College / Class: ' + school : '',
        city ? 'City / Timezone: ' + city : '',
        '',
        'Student Goal / Message:',
        goal
      ].filter(Boolean).join('\n').slice(0, 3000);
      const payload = {
        clientType: 'Individual',
        services: [mappedService],
        title: ('Student Enquiry — ' + track).slice(0, 120),
        requirements,
        budget: 'To be discussed',
        timeline: format === 'Project / Exam Sprint' ? 'Within 2 weeks' : 'Flexible',
        name,
        email,
        company: (school ? level + ' · ' + school : level).slice(0, 140),
        phone,
        consent: v.get('consent') === 'yes',
        website: read('website')
      };
      const fp = JSON.stringify(payload);
      if (previous !== fp || !submissionId) {
        if (!globalThis.crypto?.randomUUID) {
          setStatus('Secure submission is unavailable in this browser. Please email Kanan directly.', 'error');
          return;
        }
        submissionId = crypto.randomUUID();
        previous = fp;
      }
      pending = true;
      fields.disabled = true;
      submit.disabled = true;
      submit.textContent = 'Sending request…';
      stuForm.setAttribute('aria-busy', 'true');
      setStatus('Submitting your learning request. Please wait.');
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch('/api/business-enquiry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, submissionId }),
          signal: controller.signal,
          credentials: 'same-origin'
        });
        const result = await res.json().catch(() => null);
        if (res.ok && result?.ok === true && /^KP-[A-F0-9]{24}$/.test(result.reference)) {
          refEl.textContent = result.reference;
          if (typeof window.kpShowConfirmPopup === 'function') {
            window.kpShowConfirmPopup({
              type: 'student',
              name: payload.name,
              reference: result.reference,
              chips: [payload.company || '', payload.title || '', ...(Array.isArray(payload.services) ? payload.services.slice(0, 2) : [])]
            });
          }
          stuForm.reset(); previous = ''; submissionId = '';
          stuForm.hidden = true; success.hidden = false;
          success.focus({ preventScroll: true });
          success.scrollIntoView({ block: 'nearest', behavior: 'auto' });
          return;
        }
        if (res.status === 429) setStatus('Too many attempts. Please wait a minute and try again.', 'error');
        else if (res.status === 400 || res.status === 413) setStatus(result?.error || 'Please check your details and try again.', 'error');
        else setStatus('Delivery is unavailable right now. Please email kananpandit02@gmail.com directly.', 'error');
      } catch {
        setStatus('Could not send right now. Please retry or email kananpandit02@gmail.com directly.', 'error');
      } finally {
        clearTimeout(timer); pending = false; fields.disabled = false; submit.disabled = false;
        submit.textContent = 'Send Learning Request'; stuForm.removeAttribute('aria-busy');
        if (stuForm.hidden) setStatus('');
      }
    });
    another?.addEventListener('click', () => {
      success.hidden = true; stuForm.hidden = false; refEl.textContent = '';
      stuForm.querySelector('input[name="studentLevel"]')?.focus({ preventScroll: true });
    });
  }

  // 6. Product waitlist ("Notify me when live") on planned hub-products.html cards
  const plannedCards = [...document.querySelectorAll('.hub-product-card[data-hub-status="soon"]')];
  if (plannedCards.length) {
    const slugify = text => String(text || '')
      .toLowerCase()
      .replace(/&/g, ' ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 78)
      .replace(/-+$/, '');

    const injectWaitlistStyles = () => {
      if (document.getElementById('kp-waitlist-style')) return;
      const st = document.createElement('style');
      st.id = 'kp-waitlist-style';
      st.textContent = `
dialog.kp-wl{width:min(92vw,460px);padding:0;border:0;border-radius:22px;overflow:hidden;background:#fff;color:#18162a;box-shadow:0 28px 72px rgba(24,22,42,.3),0 0 0 1px rgba(117,66,206,.2);font-family:inherit;max-height:92vh}
[data-kp-theme="dark"] dialog.kp-wl{background:#151833;color:#edf3ff;box-shadow:0 30px 90px rgba(0,0,0,.62),0 0 0 1px rgba(196,181,253,.28)}
dialog.kp-wl::backdrop{background:rgba(15,12,34,.56);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.kp-wl-head{position:relative;padding:22px 24px 18px;background:linear-gradient(125deg,#5b21b6,#0891b2);color:#fff}
.kp-wl-head h2{margin:6px 34px 4px 0;font-size:1.25rem;line-height:1.25;color:#fff}
.kp-wl-head p{margin:0;font-size:13.5px;line-height:1.45;color:rgba(255,255,255,.9)}
.kp-wl-badge{display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,.2);font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.kp-wl-close{position:absolute;top:14px;right:14px;width:34px;height:34px;border-radius:999px;border:1px solid rgba(255,255,255,.38);background:rgba(0,0,0,.18);color:#fff;font-size:18px;line-height:1;cursor:pointer;display:grid;place-items:center}
.kp-wl-close:hover{background:rgba(0,0,0,.32)}
.kp-wl-form{padding:20px 24px 24px;display:grid;gap:14px}
.kp-wl-field{display:grid;gap:6px}
.kp-wl-field label{font-size:13px;font-weight:650;color:#272440}
[data-kp-theme="dark"] .kp-wl-field label{color:#e2e8ff}
.kp-wl-field input,.kp-wl-field textarea{width:100%;box-sizing:border-box;min-height:44px;padding:10px 13px;border-radius:12px;border:1px solid rgba(117,66,206,.32);background:#f9f7ff;color:#18162a;font:inherit;font-size:14px}
[data-kp-theme="dark"] .kp-wl-field input,[data-kp-theme="dark"] .kp-wl-field textarea{background:rgba(255,255,255,.06);border-color:rgba(196,181,253,.32);color:#edf3ff}
.kp-wl-field textarea{min-height:76px;resize:vertical}
.kp-wl-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none}
.kp-wl-status{margin:0;min-height:18px;font-size:13px;font-weight:600;color:#3d3955}
[data-kp-theme="dark"] .kp-wl-status{color:#d3dbf5}
.kp-wl-status[data-tone="error"]{color:#b91c1c}
[data-kp-theme="dark"] .kp-wl-status[data-tone="error"]{color:#fda4af}
.kp-wl-status[data-tone="success"]{color:#047857}
[data-kp-theme="dark"] .kp-wl-status[data-tone="success"]{color:#6ee7b7}
.kp-wl-actions{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:2px}
.kp-wl-btn{min-height:42px;padding:9px 18px;border-radius:999px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;border:1px solid rgba(117,66,206,.3);background:transparent;color:inherit}
.kp-wl-btn.primary{border:0;background:linear-gradient(110deg,#6d28d9,#0891b2);color:#fff}
.kp-wl-btn[disabled]{opacity:.65;cursor:wait}
dialog.kp-wl :focus-visible{outline:3px solid #0891b2;outline-offset:2px}
.kp-wl-trigger{cursor:pointer}
`;
      document.head.append(st);
    };

    let dialog = null;
    let activeProduct = { slug: '', title: '' };

    const openWaitlist = (title, slug) => {
      injectWaitlistStyles();
      if (dialog) {
        try { dialog.close(); } catch {}
        dialog.remove();
      }
      activeProduct = { title, slug };

      dialog = document.createElement('dialog');
      dialog.className = 'kp-wl';
      dialog.setAttribute('aria-labelledby', 'kp-wl-title');
      dialog.innerHTML = `
        <div class="kp-wl-head">
          <button type="button" class="kp-wl-close" aria-label="Close waitlist dialog">×</button>
          <span class="kp-wl-badge">Planned Product · Early Access</span>
          <h2 id="kp-wl-title">Notify me when live</h2>
          <p class="kp-wl-prod"></p>
        </div>
        <form class="kp-wl-form" novalidate>
          <div class="kp-wl-field">
            <label for="kp-wl-email">Your email address</label>
            <input id="kp-wl-email" name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com">
          </div>
          <div class="kp-wl-field">
            <label for="kp-wl-note">What would make this useful? <span style="font-weight:400;opacity:.75">(optional)</span></label>
            <textarea id="kp-wl-note" name="note" maxlength="500" placeholder="Feature idea or use case..."></textarea>
          </div>
          <div class="kp-wl-hp" aria-hidden="true">
            <label for="kp-wl-website">Website</label>
            <input id="kp-wl-website" name="website" type="text" tabindex="-1" autocomplete="off">
          </div>
          <p class="kp-wl-status" role="status" aria-live="polite"></p>
          <div class="kp-wl-actions">
            <button type="button" class="kp-wl-btn kp-wl-cancel">Cancel</button>
            <button type="submit" class="kp-wl-btn primary kp-wl-submit">Join Waitlist</button>
          </div>
        </form>
      `;

      dialog.querySelector('.kp-wl-prod').textContent = title;
      const closeBtn = dialog.querySelector('.kp-wl-close');
      const cancelBtn = dialog.querySelector('.kp-wl-cancel');
      const formEl = dialog.querySelector('form');
      const emailEl = dialog.querySelector('#kp-wl-email');
      const noteEl = dialog.querySelector('#kp-wl-note');
      const hpEl = dialog.querySelector('#kp-wl-website');
      const statusEl = dialog.querySelector('.kp-wl-status');
      const submitBtn = dialog.querySelector('.kp-wl-submit');

      const setMsg = (msg, tone) => {
        statusEl.textContent = msg;
        if (tone) statusEl.dataset.tone = tone;
        else delete statusEl.dataset.tone;
      };
      const close = () => { try { dialog?.close(); } catch {} };

      closeBtn.addEventListener('click', close);
      cancelBtn.addEventListener('click', close);
      dialog.addEventListener('click', e => {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
      });
      dialog.addEventListener('close', () => { dialog?.remove(); dialog = null; });

      formEl.addEventListener('submit', async e => {
        e.preventDefault();
        const email = emailEl.value.trim();
        if (!email || !emailEl.checkValidity()) {
          setMsg('Enter a valid email address.', 'error');
          emailEl.focus();
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving…';
        setMsg('Adding you to the waitlist…');
        try {
          const res = await fetch('/api/waitlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({
              productSlug: activeProduct.slug,
              email,
              note: noteEl.value.trim(),
              website: hpEl.value
            })
          });
          const data = await res.json().catch(() => null);
          if (res.ok && data?.ok === true) {
            const savedTitle = activeProduct.title;
            close();
            if (typeof window.kpShowConfirmPopup === 'function') {
              window.kpShowConfirmPopup({
                type: 'contact',
                reference: data.productSlug || activeProduct.slug,
                chips: ['Product Waitlist', savedTitle]
              });
            }
            return;
          }
          if (res.status === 429) setMsg('Too many requests. Please wait a minute and try again.', 'error');
          else if (res.status === 400 || res.status === 415) setMsg(data?.error || 'Please check your email and try again.', 'error');
          else setMsg('Waitlist is unavailable right now. Please try again later.', 'error');
        } catch {
          setMsg('Could not reach the waitlist right now. Please try again later.', 'error');
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Join Waitlist';
        }
      });

      document.body.append(dialog);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      emailEl.focus({ preventScroll: true });
    };

    plannedCards.forEach(card => {
      const heading = card.querySelector('h3');
      const actions = card.querySelector('.biz-actions');
      if (!heading || !actions || actions.querySelector('.kp-wl-trigger')) return;
      const title = heading.textContent.trim();
      const slug = slugify(title);
      if (slug.length < 3) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'biz-btn primary sm kp-wl-trigger';
      btn.textContent = 'Notify me when live';
      btn.setAttribute('aria-label', `Notify me when ${title} is live`);
      btn.addEventListener('click', () => openWaitlist(title, slug));
      actions.prepend(btn);
    });
  }
})();

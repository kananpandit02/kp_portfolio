/* KP Verse — Colorful accessible confirmation popup (3 tailored templates: contact | client | student) */
(() => {
  'use strict';

  const THEMES = {
    contact: {
      badge: 'KP Verse · Message Received',
      icon: '✓',
      heading: name => `Thanks for reaching out${name ? ', ' + name : ''}!`,
      lead: 'Your message has been received safely. I will review it personally and reply to you as soon as possible.',
      refLabel: 'Message Reference',
      ctaLabel: 'Explore Projects →',
      ctaHref: 'projects.html',
      note: 'Tip: Save your reference ID above. You can also connect anytime on LinkedIn or GitHub.'
    },
    client: {
      badge: 'KP Innovation Hub · Client Enquiry',
      icon: '✦',
      heading: () => 'Project enquiry received!',
      lead: 'Thank you for sharing your project details. I will review the scope, feasibility, and technical fit, then follow up personally to discuss deliverables and timelines.',
      refLabel: 'Enquiry Reference',
      ctaLabel: 'View Case Studies →',
      ctaHref: 'case-studies.html',
      note: 'No passwords, API keys, or confidential documents needed here — NDAs and detailed specs are discussed after initial alignment.'
    },
    student: {
      badge: 'KP Verse · For Students & Learners',
      icon: '🎓',
      heading: name => `Your learning request is in${name ? ', ' + name : ''}!`,
      lead: "Awesome step! I'll review your goal and get back to you soon with a clear topic roadmap, suitable session format, and schedule options.",
      refLabel: 'Student Reference',
      ctaLabel: 'See Planned Study Tools →',
      ctaHref: 'hub-students.html#student-tools',
      note: 'Academic integrity first: sessions focus on concept clarity, guided practice, code reviews, and mock vivas — never doing graded homework or exams for you.'
    }
  };

  function injectStyles() {
    if (document.getElementById('kp-confirm-popup-style')) return;
    const style = document.createElement('style');
    style.id = 'kp-confirm-popup-style';
    style.textContent = `
dialog.kp-pop{width:min(92vw,520px);padding:0;border:0;border-radius:24px;overflow:hidden;background:#ffffff;color:#18162a;box-shadow:0 28px 80px rgba(24,22,42,.32),0 0 0 1px rgba(117,66,206,.18);font-family:inherit;max-height:92vh}
[data-kp-theme="dark"] dialog.kp-pop{background:#151833;color:#edf3ff;box-shadow:0 30px 90px rgba(0,0,0,.62),0 0 0 1px rgba(196,181,253,.28)}
dialog.kp-pop::backdrop{background:rgba(15,12,34,.58);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}
dialog.kp-pop[data-type="contact"]{--kp-p1:#6d28d9;--kp-p2:#0891b2;--kp-p3:#c026d3;--kp-soft:#f3efff}
dialog.kp-pop[data-type="client"]{--kp-p1:#1d4ed8;--kp-p2:#0e7490;--kp-p3:#4f46e5;--kp-soft:#eff6ff}
dialog.kp-pop[data-type="student"]{--kp-p1:#047857;--kp-p2:#0f766e;--kp-p3:#0284c7;--kp-soft:#ecfdf5}
[data-kp-theme="dark"] dialog.kp-pop[data-type="contact"]{--kp-soft:rgba(167,139,250,.14)}
[data-kp-theme="dark"] dialog.kp-pop[data-type="client"]{--kp-soft:rgba(56,189,248,.14)}
[data-kp-theme="dark"] dialog.kp-pop[data-type="student"]{--kp-soft:rgba(52,211,153,.14)}
.kp-pop-hero{position:relative;overflow:hidden;padding:26px 26px 22px;background:linear-gradient(125deg,var(--kp-p1),var(--kp-p2),var(--kp-p3));background-size:200% 200%;color:#fff;text-align:center}
.kp-pop-close{position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.18);color:#fff;font-size:18px;line-height:1;cursor:pointer;display:grid;place-items:center}
.kp-pop-close:hover{background:rgba(0,0,0,.32)}
.kp-pop-icon{width:64px;height:64px;margin:0 auto 12px;border-radius:999px;display:grid;place-items:center;font-size:30px;font-weight:800;background:rgba(255,255,255,.2);border:2px solid rgba(255,255,255,.65);box-shadow:0 10px 28px rgba(0,0,0,.18)}
.kp-pop-badge{display:inline-block;padding:4px 11px;border-radius:999px;background:rgba(255,255,255,.2);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-bottom:8px}
.kp-pop-hero h2{margin:0;font-size:clamp(1.3rem,4vw,1.65rem);line-height:1.2;color:#fff}
.kp-pop-spark{position:absolute;pointer-events:none;font-size:14px;opacity:.75;color:#fff}
.kp-pop-spark.s1{top:18px;left:22px}.kp-pop-spark.s2{bottom:18px;left:36px;font-size:11px}.kp-pop-spark.s3{bottom:20px;right:30px;font-size:13px}.kp-pop-spark.s4{top:48px;right:46px;font-size:10px}
.kp-pop-body{padding:22px 26px 26px;display:grid;gap:14px}
.kp-pop-lead{margin:0;font-size:14.5px;line-height:1.6;color:#3d3955;text-align:center}
[data-kp-theme="dark"] .kp-pop-lead{color:#d3dbf5}
.kp-pop-ref{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 14px;border-radius:14px;background:var(--kp-soft);border:1.5px dashed var(--kp-p1)}
.kp-pop-ref small{display:block;font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;font-weight:750;color:var(--kp-p1)}
[data-kp-theme="dark"] .kp-pop-ref small{color:#e2e8ff}
.kp-pop-ref code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:14.5px;font-weight:750;word-break:break-all;color:inherit}
.kp-pop-copy{min-height:36px;padding:6px 13px;border-radius:999px;border:1px solid var(--kp-p1);background:#fff;color:var(--kp-p1);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}
[data-kp-theme="dark"] .kp-pop-copy{background:rgba(255,255,255,.08);color:#fff;border-color:rgba(255,255,255,.4)}
.kp-pop-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:7px}
.kp-pop-chip{padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:var(--kp-soft);color:#18162a;border:1px solid rgba(117,66,206,.18)}
[data-kp-theme="dark"] .kp-pop-chip{color:#edf3ff;border-color:rgba(255,255,255,.18)}
.kp-pop-note{margin:0;padding:10px 13px;border-left:3px solid var(--kp-p2);border-radius:6px;background:var(--kp-soft);font-size:12.5px;line-height:1.5;color:#413d57}
[data-kp-theme="dark"] .kp-pop-note{color:#cfd8f5}
.kp-pop-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:4px}
.kp-pop-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 20px;border-radius:999px;font:inherit;font-size:14px;font-weight:700;text-decoration:none;cursor:pointer;border:1px solid transparent}
.kp-pop-btn.primary{background:linear-gradient(110deg,var(--kp-p1),var(--kp-p2));color:#fff}
.kp-pop-btn.secondary{background:transparent;color:inherit;border-color:rgba(117,66,206,.35)}
[data-kp-theme="dark"] .kp-pop-btn.secondary{border-color:rgba(255,255,255,.32)}
dialog.kp-pop :focus-visible{outline:3px solid var(--kp-p2);outline-offset:3px}
@keyframes kpPopIn{from{opacity:0;transform:translateY(18px) scale(.94)}to{opacity:1;transform:none}}
@keyframes kpPopIcon{0%{transform:scale(.5) rotate(-14deg)}60%{transform:scale(1.12) rotate(4deg)}100%{transform:scale(1) rotate(0)}}
@keyframes kpPopGrad{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
@keyframes kpPopFloat{0%,100%{transform:translateY(0) scale(1);opacity:.85}50%{transform:translateY(-6px) scale(1.18);opacity:.45}}
@media(prefers-reduced-motion:no-preference){
  dialog.kp-pop[open]{animation:kpPopIn .32s cubic-bezier(.22,1,.36,1)}
  dialog.kp-pop[open] .kp-pop-icon{animation:kpPopIcon .5s cubic-bezier(.22,1,.36,1) .08s both}
  dialog.kp-pop[open] .kp-pop-hero{animation:kpPopGrad 8s ease-in-out infinite}
  dialog.kp-pop[open] .kp-pop-spark{animation:kpPopFloat 2.8s ease-in-out infinite}
  dialog.kp-pop[open] .kp-pop-spark.s2{animation-delay:-.8s}
  dialog.kp-pop[open] .kp-pop-spark.s3{animation-delay:-1.5s}
  dialog.kp-pop[open] .kp-pop-spark.s4{animation-delay:-2.1s}
}
@media(max-width:460px){.kp-pop-body{padding:18px 18px 22px}.kp-pop-hero{padding:22px 18px 18px}}
`;
    document.head.append(style);
  }

  function make(tag, text, cls) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }

  let activeDialog = null;

  window.kpShowConfirmPopup = function kpShowConfirmPopup(opts = {}) {
    injectStyles();
    const type = THEMES[opts.type] ? opts.type : 'contact';
    const theme = THEMES[type];

    if (activeDialog) {
      try { activeDialog.close(); } catch {}
      activeDialog.remove();
      activeDialog = null;
    }

    const dialog = make('dialog', undefined, 'kp-pop');
    dialog.dataset.type = type;
    dialog.setAttribute('aria-labelledby', 'kp-pop-title');

    const hero = make('div', undefined, 'kp-pop-hero');
    const closeBtn = make('button', '×', 'kp-pop-close');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close confirmation');
    ['s1', 's2', 's3', 's4'].forEach((cls, idx) => {
      const sp = make('span', idx % 2 === 0 ? '✦' : '•', 'kp-pop-spark ' + cls);
      sp.setAttribute('aria-hidden', 'true');
      hero.append(sp);
    });
    const icon = make('div', theme.icon, 'kp-pop-icon');
    icon.setAttribute('aria-hidden', 'true');
    const badge = make('span', theme.badge, 'kp-pop-badge');
    const title = make('h2', theme.heading(String(opts.name || '').trim().split(/\s+/)[0] || ''));
    title.id = 'kp-pop-title';
    hero.append(closeBtn, icon, badge, title);

    const body = make('div', undefined, 'kp-pop-body');
    body.append(make('p', theme.lead, 'kp-pop-lead'));

    const ref = String(opts.reference || '').trim();
    if (ref) {
      const refBox = make('div', undefined, 'kp-pop-ref');
      const refLeft = make('div');
      refLeft.append(make('small', theme.refLabel), make('code', ref));
      const copyBtn = make('button', 'Copy ID', 'kp-pop-copy');
      copyBtn.type = 'button';
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(ref);
          copyBtn.textContent = 'Copied ✓';
          setTimeout(() => { copyBtn.textContent = 'Copy ID'; }, 1800);
        } catch {
          copyBtn.textContent = 'Select ID';
        }
      });
      refBox.append(refLeft, copyBtn);
      body.append(refBox);
    }

    const chips = (Array.isArray(opts.chips) ? opts.chips : []).map(c => String(c || '').trim()).filter(Boolean).slice(0, 6);
    if (chips.length) {
      const chipWrap = make('div', undefined, 'kp-pop-chips');
      chips.forEach(text => chipWrap.append(make('span', text, 'kp-pop-chip')));
      body.append(chipWrap);
    }

    if (theme.note) body.append(make('p', theme.note, 'kp-pop-note'));

    const actions = make('div', undefined, 'kp-pop-actions');
    const doneBtn = make('button', 'Done', 'kp-pop-btn primary');
    doneBtn.type = 'button';
    const ctaLink = make('a', theme.ctaLabel, 'kp-pop-btn secondary');
    ctaLink.href = theme.ctaHref;
    actions.append(doneBtn, ctaLink);
    body.append(actions);

    dialog.append(hero, body);
    document.body.append(dialog);
    activeDialog = dialog;

    const close = () => {
      try { dialog.close(); } catch {}
    };
    closeBtn.addEventListener('click', close);
    doneBtn.addEventListener('click', close);
    dialog.addEventListener('click', e => {
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close();
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (activeDialog === dialog) activeDialog = null;
    });

    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    doneBtn.focus({ preventScroll: true });
  };
})();

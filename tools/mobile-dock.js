/* KP ToolVerse — Reusable Adaptive Mobile Dock & Form Edit/Preview Switch */
(() => {
  'use strict';
  const mq = matchMedia('(max-width: 820px)');
  const page = location.pathname.split('/').pop().replace(/\.html$/, '');

  function makeBtn(label, svgPath, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'kp-ed-btn';
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${svgPath}</svg><span>${label}</span>`;
    b.addEventListener('click', onClick);
    return b;
  }

  /* 1. Image Studio — Compact Mobile Quick-Dock (zero DOM breakage, keeps all IDs intact!) */
  if (page === 'image-resizer') {
    const desk = document.getElementById('is-desk');
    const opts = document.getElementById('is-options');
    const stage = document.getElementById('is-stage-box');
    const build = document.getElementById('is-build');
    const fresh = document.getElementById('is-fresh');
    if (desk && opts && stage) {
      const dock = document.createElement('nav');
      dock.className = 'kp-is-dock';
      dock.setAttribute('aria-label', 'Image editor tools');
      dock.hidden = true;

      const setOpen = (show, target) => {
        if (show) {
          opts.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (target) setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 160);
        } else {
          stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };

      const bBack = makeBtn('Back', '<path d="M15 18l-6-6 6-6"/>', () => fresh?.click());
      const bCtrl = makeBtn('Tools', '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>', () => setOpen(true, opts.querySelector('.is-section:not([hidden])')));
      const bBg = makeBtn('BG', '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 16l5-5 4 4 5-6 4 5"/>', () => setOpen(true, opts.querySelector('.is-bg-box:not([hidden])') || opts));
      const bView = makeBtn('View', '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>', () => setOpen(false));
      const bSave = makeBtn('Save', '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>', () => {
        if (build && !build.hidden) build.click();
        else setOpen(true, build);
      });
      bSave.classList.add('kp-ed-accent');
      dock.append(bBack, bCtrl, bBg, bView, bSave);
      document.body.append(dock);

      const sync = () => {
        const on = mq.matches && desk.classList.contains('active') && location.hash !== '#batch';
        dock.hidden = !on;
        document.body.classList.toggle('kp-has-is-dock', on);
      };
      new MutationObserver(sync).observe(desk, { attributes: true, attributeFilter: ['class'] });
      window.addEventListener('hashchange', sync);
      mq.addEventListener('change', sync);
      sync();
    }
  }

  /* 2. Form / Document Studios — Clean 2-View [ Edit | Preview ] Mobile Switch */
  function attachSwitch(container, formSel, prevSel, editLabel, prevLabel) {
    if (!container || container.dataset.kpSwitched) return;
    const formEl = container.querySelector(formSel);
    const prevEl = container.querySelector(prevSel);
    if (!formEl || !prevEl) return;
    container.dataset.kpSwitched = '1';

    const bar = document.createElement('div');
    bar.className = 'kp-view-switch';
    bar.setAttribute('role', 'tablist');
    const bEdit = document.createElement('button');
    bEdit.type = 'button';
    bEdit.textContent = editLabel || 'Edit Form';
    const bPrev = document.createElement('button');
    bPrev.type = 'button';
    bPrev.textContent = prevLabel || 'Live Preview';
    bar.append(bEdit, bPrev);
    container.before(bar);

    let mode = 'edit';
    const apply = () => {
      if (!mq.matches) {
        formEl.style.display = '';
        prevEl.style.display = '';
        return;
      }
      formEl.style.display = mode === 'edit' ? '' : 'none';
      prevEl.style.display = mode === 'preview' ? '' : 'none';
      bEdit.classList.toggle('act', mode === 'edit');
      bPrev.classList.toggle('act', mode === 'preview');
    };
    bEdit.addEventListener('click', () => { mode = 'edit'; apply(); });
    bPrev.addEventListener('click', () => { mode = 'preview'; apply(); window.scrollTo({ top: Math.max(0, bar.offsetTop - 76), behavior: 'smooth' }); });
    mq.addEventListener('change', apply);
    apply();
  }

  if (page === 'greetings') {
    document.querySelectorAll('.gr-layout').forEach(c => attachSwitch(c, '.gr-controls', '.gr-preview-col', 'Edit Card', 'Preview Card'));
  }
  if (page === 'gst-invoice' || page === 'biodata-maker') {
    document.querySelectorAll('.kps-grid').forEach(c => attachSwitch(c, ':scope > .kps-form, :scope > div:first-child', ':scope > .kps-sheet, :scope > div:last-child', 'Edit Details', 'Preview & PDF'));
  }
})();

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

  // Keep the original inputs and canvas alive across mobile/desktop transitions.
  if (page === 'image-resizer') {
    const get = key => document.getElementById('is-' + key);
    const desk = get('desk'), opts = get('options'), result = get('result');
    const frame = desk.parentElement;
    const panels = {
      Size: ['scaling','Dimensions & file size'], Preset: ['list-checks','Portal presets'],
      Edit: ['crop','Crop, rotate & flip'], BG: ['images','Background'],
      Draw: ['file-pen-line','Draw & add text'], InkColor: ['blend','Color & size'],
      Tone: ['sunrise','Photo adjustments'], Filter: ['blend','Filter & lighting'],
      Paper: ['printer','Paper & copies'], Face: ['user-round-check','Face position & zoom'],
      Layout: ['layout-grid','Print layout'], Blur: ['eraser','Privacy mask'],
      Ink: ['signature','Clean signature'], Join: ['combine','Photo & signature'],
      Text: ['case-sensitive','Name & date'], Batch: ['folder-archive','Batch settings'],
      Files: ['images','Choose images'], Save: ['file-up','Save & share']
    };
    const modes = {
      resize: ['Size','Preset','Edit','BG','Tone'],
      crop: ['Edit','Filter','BG','Tone'],
      draw: ['Draw','InkColor'],
      passport: ['Paper','Face','Layout','BG','Tone'],
      blur: ['Blur'], sign: ['Ink'], join: ['Join','Text'], idcard: ['Paper','Tone'], batch: ['Batch']
    };
    const host = document.createElement('dialog');
    host.id = 'is-editor';
    host.setAttribute('aria-labelledby','is-ed-title');
    host.innerHTML = `<header class="kp-ed-topbar">
      <button type="button" class="kp-ed-back">← Back</button>
      <strong id="is-ed-title" class="kp-ed-top-title"></strong>
      <button type="button" class="kp-ed-save">Save</button></header>
      <div class="is-ed-preview"></div>
      <div class="kp-ed-sheet" id="is-sheet">
        <div class="kp-ed-sheet-head"><h3></h3><button type="button" class="kp-ed-close" aria-label="Close settings">×</button></div>
      </div>
      <nav class="kp-ed-dock" aria-label="Image editor tools"></nav>`;
    desk.after(host);
    const sheet = get('sheet'), dock = host.querySelector('nav');
    const preview = host.querySelector('.is-ed-preview');
    const canvas = get('canvas'), stage = canvas.parentElement;
    const zoom = document.createElement('div');
    zoom.className = 'is-magnify';
    zoom.innerHTML = `<button type="button" aria-label="Zoom out">−</button>
      <button type="button" aria-label="Fit image">100%</button>
      <button type="button" aria-label="Zoom in">+</button>`;
    let scale = 1;
    function magnify(value) {
      scale = Math.max(1, Math.min(4, value));
      stage.classList.remove('is-enlarged');
      if (scale > 1) {
        const width = canvas.getBoundingClientRect().width * scale;
        stage.style.setProperty('--zoom-width', width + 'px');
        stage.classList.add('is-enlarged');
        stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
        stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
      }
      zoom.children[1].textContent = scale * 100 + '%';
      zoom.children[0].disabled = scale === 1;
      zoom.children[2].disabled = scale === 4;
    }
    zoom.children[0].onclick = () => magnify(scale - 0.5);
    zoom.children[1].onclick = () => magnify(1);
    zoom.children[2].onclick = () => magnify(scale + 0.5);
    const origins = new Map();
    function mount(node, parent, panel) {
      const marker = document.createComment(node.id);
      node.before(marker);
      origins.set(node,marker);
      if (panel) node.dataset.panel = panel;
      parent.append(node);
    }

    let active = '', mode = '', pausedMode = '';
    function select(key) {
      if (scale !== 1) magnify(1);
      active = key;
      host.dataset.edActive = key;
      sheet.querySelector('h3').textContent = panels[key]?.[1] || '';
      for (const el of sheet.querySelectorAll('[data-panel]')) {
        el.classList.toggle('is-panel-off', el.dataset.panel !== key);
      }
      for (const btn of dock.children) {
        const on = btn.dataset.key === key;
        btn.classList.toggle('act',on);
        btn.setAttribute('aria-expanded',String(on));
      }
      sheet.scrollTop = 0;
    }
    const files = document.createElement('button');
    files.type = 'button';
    files.className = 'is-chip';
    files.dataset.panel = 'Save';
    files.textContent = 'Change image';
    files.onclick = () => select('Files');
    sheet.append(files);
    function unmount() {
      if (!host.open) return;
      magnify(1);
      zoom.remove();
      host.close();
      host.querySelectorAll('.is-panel-off').forEach(el => el.classList.remove('is-panel-off'));
      host.classList.remove('kp-ed-host');
      for (const [node,marker] of origins) marker.replaceWith(node);
      origins.clear();
      mode = '';
    }
    function sync() {
      // While mobile, the dialog owns editing. Returning the nodes to their
      // desktop parents must never expose a second, inline editor.
      frame.classList.toggle('is-mobile-layout',mq.matches);
      const editable = mq.matches && desk.classList.contains('active') && !desk.closest('.ks-browse');
      if (editable && pausedMode && pausedMode === desk.dataset.mode) return;
      pausedMode = '';
      resume.remove();
      if (!editable) return unmount();
      if (!host.open) {
        mount(get('stage-wrap'),preview);
        get('stage-info').after(zoom);
        magnify(1);
        mount(get('notice'),preview);
        mount(opts,sheet);
        mount(get('drop-single'),sheet,'Files');
        mount(get('drop-dual'),sheet,'Files');
        mount(result,sheet,'Save');
        host.classList.add('kp-ed-host');
        host.showModal();
      }
      if (mode === desk.dataset.mode) return;
      mode = desk.dataset.mode;
      get('ed-title').textContent = desk.dataset.title;
      const keys = [...modes[mode]];
      if (keys.length < 5) keys.push('Files');
      keys.push('Save');
      files.hidden = keys.includes('Files');
      dock.style.setProperty('grid-template-columns', 'repeat('+keys.length+',minmax(0,1fr))','important');
      dock.replaceChildren(...keys.map(key => {
        const btn = makeBtn(key === 'InkColor' ? 'Color' : key, window.kpStudioIcons[panels[key][0]], () => select(active === key ? '' : key));
        btn.dataset.key = key;
        btn.setAttribute('aria-controls',sheet.id);
        return btn;
      }));
      select(!result.hidden ? 'Save' : ['join','idcard'].includes(mode) && get('slot2-prev').hidden ? 'Files' : keys[0]);
    }
    host.querySelector('.kp-ed-close').onclick = () => {
      dock.querySelector('.act')?.focus();
      select('');
    };
    host.querySelector('.kp-ed-save').onclick = () => {
      if (active !== 'Save') select('Save');
      else if (result.hidden) get('build').click();
      else get('dl').click();
    };
    function back() {
      unmount();
      if (mq.matches && desk.classList.contains('active')) {
        pausedMode = desk.dataset.mode;
        resume.querySelector('span').textContent = ({bn:'আবার এডিট করুন',hi:'फिर से एडिट करें'})[document.documentElement.lang] || 'Resume editing';
        frame.querySelector('.is-steps').after(resume);
        resume.focus({preventScroll:true});
        frame.scrollIntoView({block:'nearest',behavior:'instant'});
      }
    }
    host.querySelector('.kp-ed-back').onclick = back;
    host.oncancel = e => { e.preventDefault(); active ? select('') : back(); };
    const resume = makeBtn('Resume editing',window.kpStudioIcons.crop,()=>{
      const panel = active;
      pausedMode = '';
      sync();
      if (host.open && result.hidden) select(panel);
    });
    resume.className = 'is-chip is-resume';
    resume.setAttribute('aria-haspopup','dialog');
    desk.addEventListener('is-files-loaded',()=>{
      pausedMode = '';
      sync();
    });
    const observer = new MutationObserver(sync);
    observer.observe(desk,{attributes:true,attributeFilter:['class','data-mode']});
    observer.observe(document.getElementById('tool-main'),{attributes:true,attributeFilter:['class']});
    new MutationObserver(() => {
      if (host.open && !result.hidden) {
        select('Save');
        result.scrollIntoView({block:'start',behavior:'instant'});
      }
    }).observe(result,{attributes:true,attributeFilter:['hidden']});
    mq.addEventListener('change',sync);
    sync();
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

  /* 3. PDF Studio (pdf-merge.html) — Same native <dialog> mobile editor shell as Image Studio */
  if (page === 'pdf-merge') {
    const studio = document.getElementById('studio');
    const desk = document.getElementById('desk');
    const pagesBox = document.getElementById('pages-box');
    const opts = document.getElementById('options');
    const drop = document.getElementById('drop');
    const result = document.getElementById('result');
    const outCtrl = document.getElementById('output-controls');
    const buildBtn = document.getElementById('build');
    const saveLink = document.getElementById('save');
    const notice = document.getElementById('notice');
    const busy = document.getElementById('busy');
    const workTitle = document.getElementById('work-title');
    if (studio && desk && pagesBox && opts && drop && result && outCtrl) {
      const panels = {
        Layout:   ['layout-grid', 'Page setup'],
        Select:   ['list-checks', 'Page selection'],
        Split:    ['split', 'Split options'],
        Arrange:  ['crop', 'Arrange pages'],
        Print:    ['printer', 'Print sheet options'],
        Size:     ['minimize-2', 'Compress size limit'],
        Format:   ['images', 'Convert format'],
        Edit:     ['file-pen-line', 'Text, watermark & sign'],
        Protect:  ['lock-keyhole', 'Protect PDF'],
        Unlock:   ['lock-keyhole-open', 'Unlock PDF'],
        Files:    ['images', 'Add or change files'],
        Save:     ['file-up', 'Build & download']
      };
      const routeTabs = {
        merge:    ['Layout', 'Files', 'Save'],
        split:    ['Split', 'Select', 'Files', 'Save'],
        organize: ['Arrange', 'Select', 'Files', 'Save'],
        print:    ['Print', 'Layout', 'Files', 'Save'],
        compress: ['Size', 'Files', 'Save'],
        convert:  ['Format', 'Layout', 'Files', 'Save'],
        edit:     ['Edit', 'Select', 'Files', 'Save'],
        security: ['Protect', 'Files', 'Save'],
        unlock:   ['Unlock', 'Files', 'Save']
      };
      const host = document.createElement('dialog');
      host.id = 'ps-editor';
      host.setAttribute('aria-labelledby', 'ps-ed-title');
      host.innerHTML = `<header class="kp-ed-topbar">
        <button type="button" class="kp-ed-back">← Back</button>
        <strong id="ps-ed-title" class="kp-ed-top-title"></strong>
        <button type="button" class="kp-ed-save">Save</button></header>
        <div class="ps-ed-preview"></div>
        <div class="kp-ed-sheet" id="ps-sheet">
          <div class="kp-ed-sheet-head"><h3></h3><button type="button" class="kp-ed-close" aria-label="Close settings">×</button></div>
        </div>
        <nav class="kp-ed-dock" aria-label="PDF editor tools"></nav>`;
      desk.after(host);

      const sheet = host.querySelector('#ps-sheet');
      const dock = host.querySelector('nav');
      const preview = host.querySelector('.ps-ed-preview');
      const zoom = document.createElement('div');
      zoom.className = 'ps-magnify';
      zoom.innerHTML = `<button type="button" aria-label="Zoom out">−</button>
        <button type="button" aria-label="Fit preview">100%</button>
        <button type="button" aria-label="Zoom in">+</button>`;
      let scale = 1;
      function magnify(value) {
        scale = Math.max(1, Math.min(2.5, Math.round(value * 2) / 2));
        host.style.setProperty('--ps-zoom', String(scale));
        preview.classList.toggle('is-enlarged', scale > 1);
        zoom.children[1].textContent = Math.round(scale * 100) + '%';
        zoom.children[0].disabled = scale === 1;
        zoom.children[2].disabled = scale === 2.5;
      }
      zoom.children[0].onclick = () => magnify(scale - 0.5);
      zoom.children[1].onclick = () => magnify(1);
      zoom.children[2].onclick = () => magnify(scale + 0.5);

      const origins = new Map();
      function mount(node, parent, panel) {
        if (!node || origins.has(node)) return;
        const marker = document.createComment(node.id || 'ps-node');
        node.before(marker);
        origins.set(node, marker);
        if (panel) node.dataset.panel = panel;
        parent.append(node);
      }

      const tagPanel = (el, panel) => { if (el) el.dataset.panel = panel; };
      let active = '', mountedRoute = '', pausedRoute = '';

      function applyPanelTags(route) {
        // Clear previous tags inside sheet
        sheet.querySelectorAll('[data-panel]').forEach(el => {
          if (el !== drop && el !== result && el !== outCtrl) delete el.dataset.panel;
        });
        const sec = s => opts.querySelector(`[data-section~="${s}"]`);
        if (route === 'merge')    tagPanel(document.getElementById('layout'), 'Layout');
        if (route === 'split')    { tagPanel(sec('split'), 'Split'); tagPanel(document.getElementById('picker'), 'Select'); }
        if (route === 'organize') { tagPanel(document.getElementById('organizer'), 'Arrange'); tagPanel(document.getElementById('picker'), 'Select'); }
        if (route === 'print')    { tagPanel(sec('print'), 'Print'); tagPanel(document.getElementById('layout'), 'Layout'); }
        if (route === 'compress') tagPanel(sec('compress'), 'Size');
        if (route === 'convert')  { tagPanel(sec('convert'), 'Format'); tagPanel(document.getElementById('layout'), 'Layout'); }
        if (route === 'edit')     { tagPanel(sec('edit'), 'Edit'); tagPanel(document.getElementById('picker'), 'Select'); }
        if (route === 'security') tagPanel(sec('security'), 'Protect');
        if (route === 'unlock')   tagPanel(sec('security'), 'Unlock');
        tagPanel(outCtrl, 'Save');
        tagPanel(result, 'Save');
        tagPanel(drop, 'Files');
      }

      function select(key) {
        if (scale !== 1) magnify(1);
        active = key;
        host.dataset.edActive = key;
        sheet.querySelector('h3').textContent = panels[key]?.[1] || '';
        for (const el of sheet.querySelectorAll('[data-panel]')) {
          el.classList.toggle('ps-panel-off', el.dataset.panel !== key);
        }
        // Auto-open details element inside active tab for zero extra taps
        if (key === 'Layout')  { const d = document.getElementById('layout');    if (d) d.open = true; }
        if (key === 'Select')  { const d = document.getElementById('picker');    if (d) d.open = true; }
        if (key === 'Arrange') { const d = document.getElementById('organizer'); if (d) d.open = true; }
        for (const btn of dock.children) {
          const on = btn.dataset.key === key;
          btn.classList.toggle('act', on);
          btn.setAttribute('aria-expanded', String(on));
        }
        sheet.scrollTop = 0;
      }

      const resume = makeBtn('Resume editing', window.kpStudioIcons.crop, () => {
        const panel = active;
        pausedRoute = '';
        sync();
        if (host.open && result.hidden && panel) select(panel);
      });
      resume.className = 'ps-chip ps-resume';
      resume.setAttribute('aria-haspopup', 'dialog');

      function unmount() {
        if (!host.open) return;
        magnify(1);
        zoom.remove();
        host.close();
        host.querySelectorAll('.ps-panel-off').forEach(el => el.classList.remove('ps-panel-off'));
        host.classList.remove('kp-ed-host');
        for (const [node, marker] of origins) marker.replaceWith(node);
        origins.clear();
        mountedRoute = '';
      }

      function sync() {
        const r = studio.dataset.route || '';
        const hasPages = studio.classList.contains('has-pages');
        const isWs = studio.classList.contains('page-workspace') && !!routeTabs[r];
        const mobileLayout = mq.matches && isWs && hasPages;
        studio.classList.toggle('ps-mobile-layout', mobileLayout);

        if (mobileLayout && pausedRoute && pausedRoute === r) {
          resume.querySelector('span').textContent = ({ bn: 'আবার এডিট করুন', hi: 'फिर से एडिट करें' })[document.documentElement.lang] || 'Resume editing';
          if (!resume.isConnected) desk.before(resume);
          return;
        }
        pausedRoute = '';
        resume.remove();

        if (!mobileLayout) return unmount();
        if (host.open && mountedRoute && mountedRoute !== r) unmount();

        if (!host.open) {
          mount(pagesBox, preview);
          const strip = document.getElementById('page-strip');
          if (strip) strip.before(zoom);
          else preview.append(zoom);
          mount(notice, preview);
          mount(busy, preview);
          mount(opts, sheet);
          // Move picker/organizer into sheet if pdf-studio keeps them in pagesBox for this route
          const picker = document.getElementById('picker');
          const organizer = document.getElementById('organizer');
          if (r === 'edit' && picker && !opts.contains(picker)) mount(picker, sheet, 'Select');
          if (r === 'organize' && picker && !opts.contains(picker)) mount(picker, sheet, 'Select');
          if (r === 'organize' && organizer && !opts.contains(organizer)) mount(organizer, sheet, 'Arrange');
          mount(drop, sheet, 'Files');
          mount(result, sheet, 'Save');
          magnify(1);
          host.classList.add('kp-ed-host');
          host.showModal();
        }

        if (mountedRoute === r) return;
        mountedRoute = r;
        host.querySelector('#ps-ed-title').textContent = workTitle?.textContent || 'PDF Studio';
        applyPanelTags(r);
        const keys = routeTabs[r];
        dock.style.setProperty('grid-template-columns', `repeat(${keys.length}, minmax(0, 1fr))`, 'important');
        dock.replaceChildren(...keys.map(key => {
          const btn = makeBtn(key, window.kpStudioIcons[panels[key][0]], () => select(active === key ? '' : key));
          btn.dataset.key = key;
          btn.setAttribute('aria-controls', sheet.id);
          return btn;
        }));
        select(!result.hidden ? 'Save' : keys[0]);
      }

      host.querySelector('.kp-ed-close').onclick = () => {
        dock.querySelector('.act')?.focus();
        select('');
      };
      host.querySelector('.kp-ed-save').onclick = () => {
        if (active !== 'Save') select('Save');
        else if (!result.hidden && saveLink && saveLink.href) saveLink.click();
        else buildBtn?.click();
      };
      function back() {
        const r = studio.dataset.route || '';
        unmount();
        if (mq.matches && studio.classList.contains('has-pages') && routeTabs[r]) {
          pausedRoute = r;
          sync();
          resume.focus({ preventScroll: true });
        }
      }
      host.querySelector('.kp-ed-back').onclick = back;
      host.oncancel = e => { e.preventDefault(); active ? select('') : back(); };

      const obs = new MutationObserver(sync);
      obs.observe(studio, { attributes: true, attributeFilter: ['class', 'data-route'] });
      new MutationObserver(() => {
        if (host.open && !result.hidden) {
          select('Save');
          result.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
      }).observe(result, { attributes: true, attributeFilter: ['hidden'] });
      mq.addEventListener('change', sync);
      sync();
    }
  }

  /* 4. Visual PDF Editor (pdf-editor.html) — Same native <dialog> mobile editor shell */
  if (page === 'pdf-editor') {
    const pe = document.getElementById('pdf-editor');
    const ws = document.getElementById('pe-workspace');
    const bar = ws?.querySelector('.pe-bar');
    const props = ws?.querySelector('.pe-props');
    const nav = ws?.querySelector('.pe-nav');
    const stageWrap = ws?.querySelector('.pe-stage-wrap');
    const toast = document.getElementById('pe-toast');
    const expBtn = document.getElementById('pe-export');
    if (pe && ws && bar && props && nav && stageWrap) {
      const panels = {
        Tools:  ['file-pen-line', 'Editor tools'],
        Style:  ['blend', 'Font, color & stamp'],
        Export: ['file-up', 'Pages & download']
      };
      const host = document.createElement('dialog');
      host.id = 'pe-editor';
      host.setAttribute('aria-labelledby', 'pe-ed-title');
      host.innerHTML = `<header class="kp-ed-topbar">
        <button type="button" class="kp-ed-back">← Back</button>
        <strong id="pe-ed-title" class="kp-ed-top-title">Visual PDF Editor</strong>
        <button type="button" class="kp-ed-save">Save</button></header>
        <div class="pe-ed-preview"></div>
        <div class="kp-ed-sheet" id="pe-sheet">
          <div class="kp-ed-sheet-head"><h3></h3><button type="button" class="kp-ed-close" aria-label="Close settings">×</button></div>
        </div>
        <nav class="kp-ed-dock" aria-label="Visual PDF editor tools"></nav>`;
      ws.after(host);

      const sheet = host.querySelector('#pe-sheet');
      const dock = host.querySelector('nav');
      const preview = host.querySelector('.pe-ed-preview');
      const origins = new Map();
      function mount(node, parent, panel) {
        if (!node || origins.has(node)) return;
        const marker = document.createComment(node.id || 'pe-node');
        node.before(marker);
        origins.set(node, marker);
        if (panel) node.dataset.panel = panel;
        parent.append(node);
      }

      let active = '', paused = false;
      function select(key) {
        active = key;
        host.dataset.edActive = key;
        sheet.querySelector('h3').textContent = panels[key]?.[1] || '';
        for (const el of sheet.querySelectorAll('[data-panel]')) {
          el.classList.toggle('pe-panel-off', el.dataset.panel !== key);
        }
        for (const btn of dock.children) {
          const on = btn.dataset.key === key;
          btn.classList.toggle('act', on);
          btn.setAttribute('aria-expanded', String(on));
        }
        sheet.scrollTop = 0;
      }

      const resume = makeBtn('Resume editing', window.kpStudioIcons.crop, () => {
        paused = false;
        sync();
      });
      resume.className = 'pe-resume';
      resume.setAttribute('aria-haspopup', 'dialog');

      function unmount() {
        if (!host.open) return;
        host.close();
        host.querySelectorAll('.pe-panel-off').forEach(el => el.classList.remove('pe-panel-off'));
        host.classList.remove('kp-ed-host');
        for (const [node, marker] of origins) marker.replaceWith(node);
        origins.clear();
      }

      const keys = ['Tools', 'Style', 'Export'];
      dock.style.setProperty('grid-template-columns', `repeat(${keys.length}, minmax(0, 1fr))`, 'important');
      dock.replaceChildren(...keys.map(key => {
        const btn = makeBtn(key, window.kpStudioIcons[panels[key][0]], () => select(active === key ? '' : key));
        btn.dataset.key = key;
        btn.setAttribute('aria-controls', sheet.id);
        return btn;
      }));

      function sync() {
        const ready = mq.matches && !ws.hidden;
        pe.classList.toggle('pe-mobile-layout', ready);
        if (ready && paused) {
          resume.querySelector('span').textContent = ({ bn: 'আবার এডিট করুন', hi: 'फिर से एडिट करें' })[document.documentElement.lang] || 'Resume editing';
          if (!resume.isConnected) ws.before(resume);
          return;
        }
        paused = false;
        resume.remove();
        if (!ready) return unmount();
        if (!host.open) {
          mount(stageWrap, preview);
          if (toast) mount(toast, preview);
          mount(bar, sheet, 'Tools');
          mount(props, sheet, 'Style');
          mount(nav, sheet, 'Export');
          host.classList.add('kp-ed-host');
          host.showModal();
          select('Tools');
        }
      }

      host.querySelector('.kp-ed-close').onclick = () => {
        dock.querySelector('.act')?.focus();
        select('');
      };
      host.querySelector('.kp-ed-save').onclick = () => {
        if (active !== 'Export') select('Export');
        else expBtn?.click();
      };
      function back() {
        unmount();
        if (mq.matches && !ws.hidden) {
          paused = true;
          sync();
          resume.focus({ preventScroll: true });
        }
      }
      host.querySelector('.kp-ed-back').onclick = back;
      host.oncancel = e => { e.preventDefault(); active ? select('') : back(); };

      new MutationObserver(sync).observe(ws, { attributes: true, attributeFilter: ['hidden'] });
      mq.addEventListener('change', sync);
      sync();
    }
  }
})();

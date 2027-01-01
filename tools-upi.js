// Shared footer and optional support sheet. No payment or QR is opened automatically.
(() => {
  'use strict';
  const heart = '<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 21 3.5 12.5A5.8 5.8 0 0 1 12 4.6a5.8 5.8 0 0 1 8.5 7.9Z"/></svg>';
  const labels = {
    en:['Support Us','Feedback','Found this useful?','Support KP ToolVerse','Your support helps keep these tools free.','Other amount','Pay via UPI','Show QR','Hide QR','Copy UPI ID','Maybe later','Copied','Enter a valid amount.','QR unavailable. Use the UPI ID instead.','Select and copy the UPI ID above.','Choose amount','If no app opens, use the QR code or copy the UPI ID.'],
    bn:['সাপোর্ট করুন','মতামত','কাজে লেগেছে?','KP ToolVerse-কে সাপোর্ট করুন','আপনার সহায়তায় টুলগুলো বিনামূল্যে রাখা সহজ হয়।','অন্য অঙ্ক','UPI দিয়ে দিন','QR দেখুন','QR লুকান','UPI ID কপি','পরে করব','কপি হয়েছে','সঠিক অঙ্ক লিখুন।','QR পাওয়া যায়নি। UPI ID ব্যবহার করুন।','উপরের UPI ID বেছে কপি করুন।','টাকার অঙ্ক বাছুন','অ্যাপ না খুললে QR দেখুন বা UPI ID কপি করুন।'],
    hi:['सहयोग करें','सुझाव','मदद मिली?','KP ToolVerse का सहयोग करें','आपके सहयोग से ये टूल मुफ़्त रखने में मदद मिलती है।','अन्य राशि','UPI से भुगतान','QR दिखाएँ','QR छिपाएँ','UPI ID कॉपी करें','बाद में','कॉपी हो गया','सही राशि दर्ज करें।','QR उपलब्ध नहीं है। UPI ID इस्तेमाल करें।','ऊपर दी गई UPI ID कॉपी करें।','राशि चुनें','ऐप न खुले तो QR देखें या UPI ID कॉपी करें।']
  };
  const $ = id => document.getElementById(id);
  const text = i => (labels[document.documentElement.lang] || labels.en)[i];
  const footer = $('tv-footer');
  if (!footer) return;
  const support = '<button type="button" class="tv-support-link" data-support hidden aria-haspopup="dialog">'+heart+'<span data-copy="0"></span></button>';
  footer.innerHTML = '<div class="tv-foot-links">'+support+'<a data-copy="1"></a></div><small>KP ToolVerse · Made by <a href="/index.html" target="_blank" rel="noopener">Kanan Pandit</a></small>';
  const feedback = footer.querySelector('[data-copy="1"]');
  const studio = window.kpIdentity.name(location.pathname);
  feedback.href = studio ? '/daily-tools.html?tool='+encodeURIComponent(studio)+'#tool-feedback' : '#tool-feedback';
  feedback.addEventListener('click',()=>{
    const section = $('tool-feedback');
    section?.closest('.kp-acc-wrap')?.querySelector('.kp-acc-bar[aria-expanded="false"]')?.click();
  });
  document.querySelectorAll('[data-support-result]').forEach(result=>{
    result.insertAdjacentHTML('beforeend','<div class="tv-result-support" hidden><span data-copy="2"></span>'+support+'</div>');
  });
  const sheet = document.createElement('dialog');
  sheet.id = 'tv-support';
  sheet.setAttribute('aria-labelledby','tv-support-title');
  sheet.innerHTML = `
    <div class="tv-pay-body">
      <button class="tv-pay-close" type="button" aria-label="Close" data-dismiss>×</button>
      <img src="/kp-toolverse-192.png" width="44" height="44" alt="">
      <h2 id="tv-support-title" data-copy="3"></h2>
      <p data-copy="4"></p>
      <div class="tv-pay-recipient"><strong id="tv-pay-name"></strong><span id="tv-pay-id"></span></div>
      <div id="tv-pay-choices" role="group">
        ${[10,20,50,100].map(n=>'<button type="button" data-amount="'+n+'" aria-pressed="false">₹'+n+'</button>').join('')}
      </div>
      <label class="tv-custom"><span data-copy="5"></span><input id="tv-amount" type="number" min="1" step="0.01" inputmode="decimal" placeholder="₹" required></label>
      <a id="tv-pay" aria-disabled="true"></a>
      <div class="tv-pay-actions">
        <button type="button" id="tv-show-qr" aria-expanded="false" aria-controls="tv-qr"></button>
        <button type="button" id="tv-copy" data-copy="9"></button>
      </div>
      <div id="tv-qr" hidden></div>
      <p role="status" id="tv-pay-status"></p>
      <button type="button" data-dismiss data-copy="10"></button>
    </div>`;
  document.body.append(sheet);
  const amount = $('tv-amount'), pay = $('tv-pay'), qr = $('tv-qr'), toggle = $('tv-show-qr');
  const status = $('tv-pay-status');
  let settings, qrLib, previous;
  function translate() {
    document.querySelectorAll('#tv-footer [data-copy],#tv-support [data-copy],.tv-result-support [data-copy],[data-dr-act="support"] [data-copy]').forEach(node=>{
      node.textContent = text(Number(node.dataset.copy));
    });
    $('tv-pay-choices').setAttribute('aria-label',text(15));
    toggle.textContent = text(qr.hidden ? 7 : 8);
    if (settings) update();
  }
  function hideQr() {
    qr.hidden = true;
    qr.replaceChildren();
    toggle.setAttribute('aria-expanded','false');
    toggle.textContent = text(7);
  }
  function update() {
    hideQr();
    status.textContent = '';
    const value = amount.valueAsNumber;
    const valid = amount.validity.valid && Number.isFinite(value) && value >= 1 && Number.isSafeInteger(Math.round(value*100));
    sheet.querySelectorAll('[data-amount]').forEach(b=>b.setAttribute('aria-pressed',String(valid && Number(b.dataset.amount)===value)));
    pay.textContent = text(6)+(valid?' · ₹'+value:'');
    toggle.disabled = !valid;
    pay.setAttribute('aria-disabled',String(!valid));
    if (!valid) {
      pay.removeAttribute('href');
      if (amount.value || amount.validity.badInput) status.textContent = text(12);
      return;
    }
    const params = {pa:settings.upiId,pn:settings.payeeName,am:value.toFixed(2),cu:'INR',tn:settings.note};
    pay.href = 'upi://pay?'+new URLSearchParams(params).toString().replaceAll('+','%20');
  }
  function loadQr() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (!qrLib) qrLib = new Promise((resolve,reject)=>{
      const script = document.createElement('script');
      script.src = '/tools/vendor/qrcode-1.4.4.js';
      script.onload = ()=>resolve(window.qrcode);
      script.onerror = ()=>{qrLib=null;reject(new Error('QR unavailable'));};
      document.head.append(script);
    });
    return qrLib;
  }
  toggle.onclick = async ()=>{
    if (!qr.hidden) return hideQr();
    const uri = pay.getAttribute('href');
    if (!uri) return;
    qr.hidden = false;
    toggle.setAttribute('aria-expanded','true');
    toggle.textContent = text(8);
    try {
      const factory = await loadQr();
      if (qr.hidden || uri!==pay.getAttribute('href')) return;
      const code = factory(0,'M');
      code.addData(uri);
      code.make();
      qr.innerHTML = code.createSvgTag(4,16);
      qr.scrollIntoView({block:'nearest'});
    } catch { hideQr(); status.textContent = text(13); }
  };
  pay.addEventListener('click',()=>{
    if (pay.hasAttribute('href')) status.textContent = text(16);
  });
  amount.oninput = update;
  sheet.querySelectorAll('[data-amount]').forEach(b=>b.onclick=()=>{amount.value=b.dataset.amount;update();});
  $('tv-copy').onclick = async ()=>{
    try { await navigator.clipboard.writeText(settings.upiId); status.textContent = text(11); }
    catch { status.textContent = text(14); }
  };
  sheet.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=()=>sheet.close());
  sheet.onclick = e=>{if(e.target===sheet)sheet.close();};
  sheet.onclose = ()=>{hideQr();previous?.focus({preventScroll:true});};
  function open(trigger) {
    if (!settings || sheet.open) return;
    previous = trigger.closest('#kp-app-drawer') ? $('kp-more-btn') : trigger;
    if (trigger.closest('#kp-app-drawer')) document.querySelector('.kp-dr-close').click();
    amount.value = settings.amount || '';
    update();
    sheet.showModal();
    sheet.scrollTop = 0;
  }
  function enable(config) {
    if (!config || config.enabled===false || !config.upiId?.trim()) return;
    settings = {upiId:config.upiId.trim(),payeeName:config.payeeName || 'Kanan Pandit',amount:config.amount,note:config.note || 'Support KP ToolVerse'};
    $('tv-pay-name').textContent = settings.payeeName;
    $('tv-pay-id').textContent = settings.upiId;
    document.querySelectorAll('[data-support]').forEach(b=>{b.hidden=false;b.onclick=()=>open(b);});
    document.querySelectorAll('.tv-result-support').forEach(el=>el.hidden=false);
  }
  function init() {
    translate();
    window.addEventListener('kp:langchange',translate);
    fetch('/api/announcements?type=controls',{cache:'no-store'})
      .then(response=>response.ok?response.json():Promise.reject())
      .then(data=>enable(data.upiSupport))
      .catch(()=>{
        // The static local preview does not serve the admin controls endpoint.
        if (['localhost','127.0.0.1'].includes(location.hostname)) enable({upiId:'kananpandit@upi',payeeName:'Kanan Pandit'});
      });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})();

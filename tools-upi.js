(() => {
  const sec = document.getElementById('ir-upi-sec');
  if (!sec) return;
  fetch('/api/announcements?type=controls', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : null))
    .then(d => {
      const u = d?.upiSupport;
      if (!u || u.enabled === false) { sec.hidden = true; return; }
      const id = u.upiId || 'kananpandit@upi';
      const pn = u.payeeName || 'Kanan Pandit';
      const am = (u.amount || '').trim();
      const tn = u.note || 'Support KP Daily Tools';
      const uri = 'upi://pay?pa=' + encodeURIComponent(id) + '&pn=' + encodeURIComponent(pn) + (am ? '&am=' + encodeURIComponent(am) : '') + '&cu=INR&tn=' + encodeURIComponent(tn);

      const code = document.getElementById('ir-upi-code');
      const pay = document.getElementById('ir-upi-pay');
      const cpy = document.getElementById('ir-upi-copy');
      const qrBtn = document.getElementById('ir-upi-qr-btn');
      const qrBox = document.getElementById('ir-upi-qr-box');
      const qrImg = document.getElementById('ir-upi-qr-img');
      const qrCap = document.getElementById('ir-upi-qr-cap');

      if (code) code.textContent = id;
      if (pay) {
        pay.href = uri;
        pay.textContent = am ? 'Support ₹' + am + ' via UPI →' : 'Support via UPI (As You Wish) →';
      }
      if (qrCap) qrCap.textContent = 'Scan with GPay, PhonePe, Paytm · UPI: ' + id;

      cpy?.addEventListener('click', () => {
        const ok = () => { cpy.textContent = 'Copied ✓'; setTimeout(() => { cpy.textContent = 'Copy UPI ID'; }, 1600); };
        if (navigator.clipboard?.writeText) { navigator.clipboard.writeText(id).then(ok).catch(() => {}); return; }
        const ta = document.createElement('textarea');
        ta.value = id; ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); ok(); } catch {}
        ta.remove();
      });

      function drawQr() {
        if (!qrImg || typeof window.qrcode !== 'function') return;
        const qr = window.qrcode(0, 'M');
        qr.addData(uri);
        qr.make();
        qrImg.innerHTML = qr.createSvgTag(4, 0);
        const svg = qrImg.querySelector('svg');
        if (svg) { svg.setAttribute('width', '168'); svg.setAttribute('height', '168'); }
      }

      qrBtn?.addEventListener('click', () => {
        const show = qrBox.hidden;
        qrBox.hidden = !show;
        qrBtn.setAttribute('aria-expanded', String(show));
        qrBtn.textContent = show ? 'Hide UPI QR Code' : 'Show UPI QR Code';
        if (show && !qrImg.hasChildNodes()) {
          if (typeof window.qrcode === 'function') { drawQr(); return; }
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
          s.onload = drawQr;
          s.onerror = () => { qrImg.textContent = 'QR unavailable offline — copy UPI ID: ' + id; };
          document.head.appendChild(s);
        }
      });
    })
    .catch(() => {});
})();

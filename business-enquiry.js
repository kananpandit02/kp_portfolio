(() => {
  'use strict';
  const form = document.getElementById('business-enquiry-form');
  if (!form) return;
  const status = document.getElementById('enquiry-status');
  const success = document.getElementById('enquiry-success');
  const reference = document.getElementById('enquiry-reference');
  const submit = document.getElementById('enquiry-submit');
  const fields = document.getElementById('enquiry-fields');
  const serviceError = document.getElementById('enquiry-service-error');
  const choices = [...form.querySelectorAll('[name="services"]')];
  // KAI can preselect only a public service; no submission or contact data.
  const proposed = new URLSearchParams(location.search).get('service');
  const match = choices.find(choice => choice.value === proposed);
  if (match) match.checked = true;
  let pending = false, previous = '', submissionId = '';
  const setStatus = (message, state='') => {status.textContent = message; status.dataset.state = state;};
  const selected = () => choices.filter(x => x.checked).map(x => x.value);
  const validateServices = (show = false) => {
    const valid = selected().length > 0;
    choices[0].setCustomValidity(valid || !show ? '' : 'Choose at least one service.');
    serviceError.hidden = valid || !show;
    choices.forEach(x => x.setAttribute('aria-invalid', String(!valid && show)));
    return valid;
  };
  choices.forEach(x => x.addEventListener('change', () => validateServices(true)));
  form.addEventListener('input', () => {if (!pending) setStatus('');});
  submit.disabled = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    validateServices(true);
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    const read = name => String(values.get(name) || '').trim();
    const phone = read('phone');
    if (phone && (!/^\+?[0-9(). -]+$/.test(phone) || phone.replace(/\D/g,'').length < 7 || phone.replace(/\D/g,'').length > 15)) {
      setStatus('Enter a valid international phone number or leave it blank.','error');form.elements.phone.focus();return;
    }
    const data = {
      clientType:read('clientType'),services:selected(),title:read('title'),
      requirements:read('requirements'),budget:read('budget'),timeline:read('timeline'),
      name:read('name'),email:read('email'),company:read('company'),phone,
      consent:values.get('consent') === 'yes',website:read('website')
    };
    if (data.name.length < 2 || data.title.length < 3 || data.requirements.length < 20) {
      setStatus('Enter your name, a project title and at least 20 characters of requirements.','error');return;
    }
    const fingerprint = JSON.stringify(data);
    if (previous !== fingerprint || !submissionId) {
      if (!globalThis.crypto?.randomUUID) {setStatus('Secure submission is unavailable in this browser. Please email Kanan directly.','error');return;}
      submissionId = crypto.randomUUID();
      previous = fingerprint;
    }
    pending = true;
    fields.disabled = true;
    submit.disabled = true;
    submit.textContent = 'Sending enquiry…';
    form.setAttribute('aria-busy','true');
    setStatus('Submitting your enquiry. Please wait.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),15000);
    try {
      const response = await fetch('/api/business-enquiry',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,submissionId}),
        signal:controller.signal,credentials:'same-origin'
      });
      const result = await response.json().catch(() => null);
      if (response.ok && result?.ok === true && /^KP-[A-F0-9]{24}$/.test(result.reference)) {
        reference.textContent = result.reference;
        document.dispatchEvent(new Event("kp:enquiry-success"));
        if (typeof window.kpShowConfirmPopup === 'function') {
          window.kpShowConfirmPopup({
            type: 'client',
            name: data.name,
            reference: result.reference,
            chips: [data.clientType, ...(Array.isArray(data.services) ? data.services.slice(0, 3) : []), data.budget, data.timeline]
          });
        }
        form.reset(); previous = ''; submissionId = '';
        form.hidden = true; success.hidden = false;
        success.focus({preventScroll:true});
        success.scrollIntoView({block:'nearest',behavior:'auto'});
        return;
      }
      if (response.status === 429) setStatus('Too many attempts. Please wait a minute and try again.','error');
      else if (response.status === 400 || response.status === 413) setStatus(result?.error || 'Please check your requirements and contact details.','error');
      else setStatus('We couldn’t confirm delivery. Your details are still here. Retry or email Kanan directly.','error');
    } catch {
      setStatus('We couldn’t confirm delivery. Your details are still here. Retry or email Kanan directly.','error');
    } finally {
      clearTimeout(timer);pending = false;fields.disabled = false;submit.disabled = false;
      submit.textContent = 'Submit Project Enquiry';form.removeAttribute('aria-busy');
      if (form.hidden) setStatus('');
    }
  });
  document.getElementById('enquiry-another').addEventListener('click', () => {
    success.hidden = true; form.hidden = false; reference.textContent = ''; validateServices(false);
    form.querySelector('input[name="clientType"]').focus({preventScroll:true});
  });
})();

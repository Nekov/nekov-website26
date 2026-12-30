// Mobile menu. Everything else is plain HTML.
const toggle = document.querySelector('.nav__toggle');
const panel = document.getElementById('nav-panel');
if (toggle && panel) {
  toggle.addEventListener('click', () => {
    const open = panel.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  const close = () => { panel.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); };
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('is-open')) { close(); toggle.focus(); } });
}

// Mentoring programmes: on a phone each one opens on tap; on wider screens all stay open.
const phone = window.matchMedia('(max-width: 860px)');
const programmes = () => document.querySelectorAll('.prog').forEach((d) => {
  d.open = !phone.matches;
  d.firstElementChild.tabIndex = phone.matches ? 0 : -1;
});
phone.addEventListener('change', programmes);
programmes();

// An explicit language choice is remembered and always honoured (see middleware).
document.querySelectorAll('.lang a[data-lang]').forEach((a) => {
  a.addEventListener('click', () => {
    document.cookie = 'lang=' + a.dataset.lang + '; path=/; max-age=31536000; samesite=lax';
  });
});

// The old homepage #past-events list now lives on /trainings/.
if (location.hash === '#past-events' && (location.pathname === '/' || location.pathname === '/en/')) {
  location.replace((location.pathname === '/en/' ? '/en' : '') + '/trainings/#past-events');
}

// Contact form. Without JavaScript it posts natively; with it, errors sit next to their field,
// the button locks while sending, and what was typed stays put if sending fails.
const form = document.getElementById('contact-form');
if (form) {
  const errors = JSON.parse(form.dataset.errors);
  const button = form.querySelector('button[type=submit]');
  const general = form.querySelector('[data-form-error]');
  const label = button.textContent;
  form.noValidate = true;

  // The service buttons pick the hidden topic, which also ends the email subject.
  document.querySelectorAll('[data-topic]').forEach((a) => a.addEventListener('click', () => {
    form.elements.topic.value = a.dataset.topic;
    const subject = form.elements._subject;
    if (subject) subject.value = subject.value.replace(/:[^:]*$/, ': ' + a.dataset.topic);
  }));

  const show = (input, text) => {
    const id = input.id ? input.id + '-error' : 'cf-consent-error';
    let p = document.getElementById(id);
    if (!p) {
      p = document.createElement('p');
      p.id = id;
      p.className = 'form__error';
      (input.closest('label') || input).after(p);
    }
    p.textContent = text || '';
    p.hidden = !text;
    input.setAttribute('aria-invalid', String(Boolean(text)));
    if (text) input.setAttribute('aria-describedby', id); else input.removeAttribute('aria-describedby');
  };

  const validate = () => {
    const { name, email, consent } = form.elements;
    const checks = [
      [name, name.value.trim() ? '' : errors.name],
      [email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? '' : errors.email],
      [consent, consent.checked ? '' : errors.consent],
    ];
    checks.forEach(([input, text]) => show(input, text));
    const first = checks.find(([, text]) => text);
    if (first) first[0].focus();
    return !first;
  };

  form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') show(e.target, ''); });

  const busy = (on) => {
    button.disabled = on;
    button.textContent = on ? button.dataset.sending : label;
  };
  window.addEventListener('pageshow', () => busy(false));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    general.hidden = true;
    if (button.disabled || !validate()) return;
    busy(true);
    const data = new URLSearchParams(new FormData(form));
    const direct = form.action.startsWith('https://formsubmit.co/');
    try {
      const signal = AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined;
      let next;
      if (direct) {
        const next_ = data.get('_next') || form.dataset.next;
        data.delete('_next');
        const res = await fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
          method: 'POST', signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Object.fromEntries(data)),
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok && String(body.success) === 'true') next = next_;
      } else {
        const res = await fetch(form.action, { method: 'POST', signal, body: data });
        if (res.ok && res.redirected) next = res.url;
      }
      if (!next) throw new Error('not sent');
      window.dispatchEvent(new CustomEvent('form:sent'));
      location.assign(next);
    } catch {
      general.textContent = errors.send;
      general.hidden = false;
      busy(false);
    }
  });
}

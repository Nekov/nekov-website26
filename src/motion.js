// Scroll reveal, line drawing and count-up for nekov.com. No dependencies.
// data-rv = reveal this element; data-st = reveal its children one by one;
// data-ln = line that draws from the left; data-n = number that counts up once.
// Without JavaScript, or with reduced motion, everything is simply visible.
class Motion {
constructor(root) { this.root = root; this.start(); }
start() {
  if (!this.root || !window.IntersectionObserver || !this.root.animate) return;
  this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  this.jobs = new Map(); this.done = new Set(); this.counts = new Map();
  const all = new Set(this.root.querySelectorAll('[data-rv]'));
  this.root.querySelectorAll('[data-st]').forEach((g) => [...g.children].forEach((c) => all.add(c)));
  this.items = [...all].filter((el) => { for (let p = el.parentElement; p && p !== this.root; p = p.parentElement) if (all.has(p)) return false; return true; });
  this.io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) this.show(e.target); }), { rootMargin: '0px 0px -8% 0px' });
  this.arm = () => this.prepare(); this.free = () => this.release();
  this.prepare();
  window.addEventListener('resize', this.arm); window.addEventListener('beforeprint', this.free);
  this.mq.addEventListener('change', this.arm);
}
// Content is hidden only while it is below the fold of a page that really scrolls.
prepare() {
  const vh = window.innerHeight;
  if (this.mq.matches || this.root.scrollHeight < vh * 1.15) { this.release(); return; }
  const ease = 'cubic-bezier(.2,.7,.2,1)';
  const tops = new Map(), topOf = (el) => { if (!tops.has(el)) tops.set(el, el.getBoundingClientRect().top); return tops.get(el); };
  const fresh = this.items.filter((el) => !this.jobs.has(el) && !this.done.has(el)).map((el) => {
    const top = topOf(el); let col = 0;
    for (let s = el.previousElementSibling; s; s = s.previousElementSibling) if (Math.abs(topOf(s) - top) < 4) col++;
    return { el, top, col };
  });
  fresh.forEach(({ el, top, col }) => {
    if (top < vh * 0.92) { this.done.add(el); return; }
    const delay = Math.min(col, 4) * 70;
    const list = [el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay, easing: ease, fill: 'backwards' })];
    el.querySelectorAll('[data-ln]').forEach((l) => list.push(l.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 700, delay: delay * 2, easing: ease, fill: 'backwards' })));
    list.forEach((a) => a.pause());
    this.jobs.set(el, list); this.io.observe(el);
  });
}
show(el) {
  const list = this.jobs.get(el); if (!list) return;
  this.io.unobserve(el); this.jobs.delete(el); this.done.add(el);
  list.forEach((a) => a.play());
  el.querySelectorAll('[data-n]').forEach((n) => this.count(n));
}
count(n) {
  const t = n.firstChild; if (!t || t.nodeType !== 3 || this.counts.has(n)) return;
  const end = t.nodeValue, m = end.match(/^(\D*)(\d+)(?:([.,])(\d+))?(.*)$/); if (!m) return;
  const dec = m[4] ? m[4].length : 0, to = parseFloat(m[2] + '.' + (m[4] || 0)), t0 = performance.now(), job = { t, end, id: 0 };
  this.counts.set(n, job);
  const tick = (now) => {
    const p = Math.min(1, Math.max(0, (now - t0) / 900));
    if (p === 1) { t.nodeValue = end; this.counts.delete(n); return; }
    t.nodeValue = m[1] + (to * (1 - Math.pow(1 - p, 3))).toFixed(dec).replace('.', m[3] || '.') + m[5];
    job.id = requestAnimationFrame(tick);
  };
  tick(t0);
}
release() {
  this.jobs.forEach((list, el) => { list.forEach((a) => a.cancel()); this.io.unobserve(el); });
  this.jobs.clear();
  this.counts.forEach((j) => { cancelAnimationFrame(j.id); j.t.nodeValue = j.end; });
  this.counts.clear();
}}
new Motion(document.querySelector('[data-motion]') || document.body);

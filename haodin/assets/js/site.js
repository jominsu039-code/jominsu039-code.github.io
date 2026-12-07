/* HAODIN — interface behaviour (v2: cinematic intro, tilt, magnetic, spotlight) */

const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

/* ---------- cinematic preloader ---------- */
let introStarted = false;
function runIntro() {
  if (introStarted) return;
  introStarted = true;
  const root = document.documentElement;
  const pre = $('#preloader');

  if (!pre || !root.classList.contains('is-preloading')) {
    root.classList.add('is-ready');
    return;
  }

  const barEl = $('#plBar');
  const count = $('#plCount');
  const DURATION = 900;
  const start = performance.now();
  let done = false;
  function finish() {
    if (done) return;
    done = true;
    root.classList.add('is-ready');
    pre.classList.add('is-open');
    window.setTimeout(() => {
      root.classList.remove('is-preloading');
      try { sessionStorage.setItem('haodin-intro', '1'); } catch {}
    }, 1250);
  }

  function tick(now) {
    const p = Math.min(1, (now - start) / DURATION);
    const eased = 1 - Math.pow(1 - p, 3);
    if (count) count.textContent = String(Math.round(eased * 100)).padStart(3, '0');
    if (barEl) barEl.style.width = (eased * 100).toFixed(1) + '%';
    if (p < 1) requestAnimationFrame(tick);
    else finish();
  }
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(tick)));
  window.setTimeout(finish, DURATION + 1600); // failsafe
}

/* start once the document and webfonts are ready, so the 0.9s count is actually painted
   instead of being swallowed by a blocked main thread (the 3D module renders before this) */
function whenPainted(fn) {
  const run = () => requestAnimationFrame(() => requestAnimationFrame(fn));
  const afterFonts = () => {
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fonts, new Promise(r => setTimeout(r, 1200))]).then(() => run());
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', afterFonts, { once: true });
  else afterFonts();
  window.setTimeout(run, 3500); // hard fallback
}
if (document.documentElement.classList.contains('is-preloading')) whenPainted(runIntro);
else runIntro();

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

/* ---------- scroll progress + nav state ---------- */
const bar = $('#progressBar');
const nav = $('#nav');
let ticking = false;

function onScroll() {
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
  if (bar) bar.style.width = (p * 100).toFixed(2) + '%';
  if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 32);
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
}, { passive: true });
onScroll();

/* ---------- mobile menu ---------- */
const toggle = $('#navToggle');
const menu = $('#mobileMenu');

function setMenu(open) {
  if (!toggle || !menu) return;
  toggle.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  menu.classList.toggle('is-open', open);
  menu.setAttribute('aria-hidden', open ? 'false' : 'true');
  document.body.classList.toggle('is-locked', open);
  document.body.classList.toggle('menu-open', open);
}
toggle?.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
$$('#mobileMenu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (menu?.classList.contains('is-open')) setMenu(false);
    closeModal();
  }
});

/* ---------- editorial heading masks (DOM API only — no innerHTML) ---------- */
$$('.h2').forEach(h => {
  const nodes = Array.from(h.childNodes);
  if (!nodes.some(n => n.nodeName === 'BR')) return;

  const line = () => {
    const outer = document.createElement('span');
    outer.className = 'ml';
    const inner = document.createElement('span');
    inner.className = 'mi';
    outer.appendChild(inner);
    return { outer, inner };
  };

  const frag = document.createDocumentFragment();
  let cur = line();
  nodes.forEach(node => {
    if (node.nodeName === 'BR') {
      frag.appendChild(cur.outer);
      cur = line();
      return;
    }
    if (node.nodeType === 3 && !node.textContent.trim()) return;
    cur.inner.appendChild(node);
  });
  frag.appendChild(cur.outer);

  h.textContent = '';
  h.appendChild(frag);
  h.dataset.split = '1';
});

/* ---------- hero exit parallax ---------- */
const heroInner = document.querySelector('.hero-inner');
if (!reduceMotion && heroInner) {
  let hraf = false;
  const heroFade = () => {
    hraf = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    if (y > vh) return;
    heroInner.style.transform = `translate3d(0, ${(y * 0.1).toFixed(1)}px, 0)`;
    heroInner.style.opacity = Math.max(0, 1 - y / (vh * 0.85)).toFixed(3);
  };
  window.addEventListener('scroll', () => { if (!hraf) { hraf = true; requestAnimationFrame(heroFade); } }, { passive: true });
  heroFade();
}

/* ---------- active nav section ---------- */
const sectionIds = ['manifesto', 'pillars', 'works', 'process', 'inquiry'];
const navLinks = $$('.nav-links a');
if ('IntersectionObserver' in window && navLinks.length) {
  const navIo = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      navLinks.forEach(a => a.classList.toggle('is-current', id !== 'hero' && a.getAttribute('href') === '#' + id));
    });
  }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
  ['hero', ...sectionIds].forEach(id => { const el = document.getElementById(id); if (el) navIo.observe(el); });
}

/* ---------- preload hidden practice images ---------- */
window.addEventListener('load', () => {
  const seen = new Set();
  $$('.ppanel img').forEach(img => {
    const src = img.currentSrc || img.getAttribute('src');
    if (!src || seen.has(src)) return;
    seen.add(src);
    const pre = new Image();
    pre.src = src;
  });
});

/* ---------- reveal on scroll ---------- */
const revealEls = $$('[data-reveal]');
if (reduceMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach(el => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const siblings = Array.from(el.parentElement?.children || []);
      const i = Math.min(siblings.filter(s => s.hasAttribute('data-reveal')).indexOf(el), 4);
      el.style.transitionDelay = Math.max(0, i) * 80 + 'ms';
      el.classList.add('is-in');
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  revealEls.forEach(el => io.observe(el));
}

/* ---------- simple parallax on the manifesto image ---------- */
const parallaxEls = $$('.mf-inner img');
if (!reduceMotion && parallaxEls.length) {
  let raf = false;
  const run = () => {
    raf = false;
    parallaxEls.forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const progress = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      img.style.setProperty('--par', (progress * -24).toFixed(1) + 'px');
    });
  };
  window.addEventListener('scroll', () => { if (!raf) { raf = true; requestAnimationFrame(run); } }, { passive: true });
  run();
}

/* ---------- cursor spotlight ---------- */
if (finePointer && !reduceMotion) {
  const spot = $('.spotlight');
  let sx = window.innerWidth / 2, sy = window.innerHeight * 0.3, sraf = false;
  window.addEventListener('pointermove', e => {
    sx = e.clientX; sy = e.clientY;
    document.body.classList.add('has-pointer');
    if (sraf) return;
    sraf = true;
    requestAnimationFrame(() => {
      sraf = false;
      if (!spot) return;
      spot.style.setProperty('--sx', sx + 'px');
      spot.style.setProperty('--sy', sy + 'px');
    });
  }, { passive: true });
}

/* ---------- 3D tilt cards (Works / Practices) ---------- */
if (finePointer && !reduceMotion) {
  const TILT_MAX = 4.2;
  $$('.wcard, .feature, .p-figure').forEach(el => {
    el.classList.add('tilt');

    el.addEventListener('pointerenter', () => el.classList.add('is-tilting'));
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--px', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--py', (py * 100).toFixed(1) + '%');
      el.style.setProperty('--ix', ((px - 0.5) * -16).toFixed(2));
      el.style.setProperty('--iy', ((py - 0.5) * -11).toFixed(2));
      const rx = -(py - 0.5) * TILT_MAX * 2;
      const ry = (px - 0.5) * TILT_MAX * 2;
      el.style.transform = `perspective(1400px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    }, { passive: true });
    el.addEventListener('pointerleave', () => {
      el.classList.remove('is-tilting');
      el.style.transform = '';
      el.style.setProperty('--ix', '0');
      el.style.setProperty('--iy', '0');
      el.style.setProperty('--px', '50%');
      el.style.setProperty('--py', '50%');
    });
  });
}

/* ---------- magnetic buttons ---------- */
if (finePointer && !reduceMotion) {
  $$('.btn, .nav-cta').forEach(btn => {
    btn.classList.add('magnetic');
    const label = btn.querySelector('span');
    btn.addEventListener('pointermove', e => {
      const r = btn.getBoundingClientRect();
      if (!r.width) return;
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      btn.classList.add('is-mag');
      btn.style.transform = `translate3d(${(dx * 13).toFixed(1)}px, ${(dy * 9).toFixed(1)}px, 0)`;
      if (label) label.style.transform = `translate3d(${(dx * 5).toFixed(1)}px, ${(dy * 4).toFixed(1)}px, 0)`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.classList.remove('is-mag');
      btn.style.transform = '';
      if (label) label.style.transform = '';
    });
  });
}

/* ---------- practice tabs ---------- */
const ptabs = $$('.ptab');
const ppanels = $$('.ppanel');

function selectPillar(id) {
  ptabs.forEach(t => {
    const on = t.dataset.tab === id;
    t.classList.toggle('is-active', on);
    t.setAttribute('aria-selected', on ? 'true' : 'false');
    t.tabIndex = on ? 0 : -1;
  });
  ppanels.forEach(p => {
    const on = p.id === 'panel-' + id;
    p.classList.toggle('is-active', on);
    p.hidden = !on;
  });
}
ptabs.forEach((tab, idx) => {
  tab.addEventListener('click', () => selectPillar(tab.dataset.tab));
  tab.addEventListener('keydown', e => {
    if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    let next = idx;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (idx + 1) % ptabs.length;
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (idx - 1 + ptabs.length) % ptabs.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = ptabs.length - 1;
    ptabs[next].focus();
    selectPillar(ptabs[next].dataset.tab);
  });
});

/* ---------- inquiry form ---------- */
const form = $('#inquiryForm');
const formError = $('#formError');
const modal = $('#modal');
const modalBody = $('#modalBody');
const mailBtn = $('#mailBtn');
const copyBtn = $('#copyBtn');
const ftabs = $$('.ftab');
let formKind = 'web';
const KIND_LABEL = { web: '웹사이트 외주', app: '앱 · 미니앱 개발', partner: '제휴 · 기타' };

ftabs.forEach(tab => {
  tab.addEventListener('click', () => {
    formKind = tab.dataset.formtab;
    ftabs.forEach(t => {
      const on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('[data-ftab]', form).forEach(field => {
      const kinds = field.dataset.ftab.split(' ');
      field.hidden = formKind === 'partner' ? !kinds.includes('partner') : !kinds.includes('web');
    });
  });
});

const LIMITS = { name: 80, email: 120, phone: 30, type: 40, ptype: 40, scale: 60, timeline: 80, message: 2000 };

/* strip control characters, collapse stray newlines, trim, and hard-clamp length */
function clean(value, max, multiline) {
  let s = String(value == null ? '' : value);
  s = multiline ? s.replace(/\r\n?/g, '\n') : s.replace(/[\r\n\t]+/g, ' ');
  s = multiline
    ? s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    : s.replace(/[\u0000-\u001F\u007F]/g, '');
  return s.trim().slice(0, max);
}

function fieldValue(name) {
  const el = form?.elements.namedItem(name);
  if (!el || !('value' in el)) return '';
  return clean(el.value, LIMITS[name] || 120, name === 'message');
}

function showError(msg) {
  if (!formError) return;
  formError.textContent = msg;
  formError.hidden = !msg;
}

let lastBody = '';

form?.addEventListener('submit', e => {
  e.preventDefault();
  const name = fieldValue('name');
  const email = fieldValue('email');
  const message = fieldValue('message');
  const phone = fieldValue('phone');
  const type = formKind === 'partner' ? fieldValue('ptype') : fieldValue('type');
  const scale = fieldValue('scale');
  const timeline = fieldValue('timeline');

  if (!name) return showError('이름 또는 회사명을 적어 주세요.');
  if (!email) return showError('답장받을 이메일을 적어 주세요.');
  if (!/^[^\s@<>"'`]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/.test(email)) return showError('이메일 주소 형식을 확인해 주세요.');
  if (message.length < 10) return showError('문의 내용을 조금 더 적어 주세요. (10자 이상)');
  showError('');

  const lines = [
    `[HAODIN ${KIND_LABEL[formKind]} 문의]`,
    '',
    `이름/회사: ${name}`,
    `이메일: ${email}`,
    phone ? `연락처: ${phone}` : '',
    type ? `${formKind === 'partner' ? '제안 유형' : '프로젝트 유형'}: ${type}` : '',
    scale ? `규모: ${scale}` : '',
    timeline ? `희망 일정: ${timeline}` : '',
    '',
    '— 문의 내용 —',
    message,
    '',
    '—',
    '이 문의는 haodin 공식 사이트에서 작성되었습니다.'
  ].filter(Boolean);

  lastBody = lines.join('\n');
  const subject = `[HAODIN] ${KIND_LABEL[formKind]} 문의 — ${name}`;
  mailBtn.href = `mailto:jominsu039@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lastBody)}`;
  modalBody.textContent = lastBody;
  copyBtn.textContent = '내용 복사';

  modal.hidden = false;
  document.body.classList.add('is-locked');
  $('.modal-card', modal)?.focus?.();
  $('.modal-x', modal)?.focus();
});

function closeModal() {
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove('is-locked');
}
$$('[data-close-modal]').forEach(el => el.addEventListener('click', closeModal));

copyBtn?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(lastBody);
    copyBtn.textContent = '복사됨 ✓';
  } catch {
    const ta = document.createElement('textarea');
    ta.value = lastBody;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); copyBtn.textContent = '복사됨 ✓'; }
    catch { copyBtn.textContent = '복사 실패 — 직접 선택해 주세요'; }
    ta.remove();
  }
  setTimeout(() => { copyBtn.textContent = '내용 복사'; }, 2400);
});

/* keep form tab fields consistent on load */
$$('[data-ftab]', form).forEach(field => {
  field.hidden = !field.dataset.ftab.split(' ').includes('web');
});

/* HAODIN — interface behaviour */

const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

function fieldValue(name) {
  const el = form?.elements.namedItem(name);
  return el && 'value' in el ? String(el.value).trim() : '';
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
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return showError('이메일 주소 형식을 확인해 주세요.');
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

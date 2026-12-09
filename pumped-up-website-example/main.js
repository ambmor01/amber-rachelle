// Pumped Up Fitness (concept project): small, progressive touches. The page works without this file.
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // header: solid once the page scrolls
  const head = document.querySelector('.site-head');
  const onScroll = () => head.classList.toggle('scrolled', scrollY > 30);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });

  // mobile menu
  const menu = document.querySelector('.menu'), nav = document.getElementById('nav');
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', open); nav.classList.toggle('open', open);
  });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) { menu.setAttribute('aria-expanded', false); nav.classList.remove('open'); } });

  // gentle reveal on scroll
  const items = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) items.forEach((el) => el.classList.add('in'));
  else {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 60}ms`; io.observe(el); });
  }

  // schedule tabs: open on today, arrow keys move between days
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();
  const today = tabs.find((t) => t.dataset.day === days[now.getDay()]);
  if (today) { select(today); today.insertAdjacentHTML('beforeend', '<span class="today">Today</span>'); }

  // concept form: checks the fields, sends nothing
  const form = document.querySelector('.join-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = form.querySelector('.form-note');
    const bad = [...form.elements].find((el) => el.required && !el.checkValidity());
    if (bad) { bad.focus(); note.classList.remove('ok'); note.textContent = `Please add your ${bad.closest('label').firstChild.textContent.trim().toLowerCase()}.`; return; }
    note.classList.add('ok');
    note.textContent = `You’re in, ${form.elements.name.value.trim()}. (Concept site: nothing was sent.)`;
  });

  // review switch: ?review shows a lime / yellow toggle for comparing the two colour options
  if (/[?&]review/.test(location.search)) {
    const sw = document.querySelector('.review-switch'); sw.hidden = false;
    const btns = sw.querySelectorAll('button');
    const set = (c) => { if (c === 'yellow') doc.dataset.color = 'yellow'; else delete doc.dataset.color; btns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.color === c)); };
    btns.forEach((b) => b.addEventListener('click', () => set(b.dataset.color)));
    set(doc.dataset.color || 'lime');
  }
})();

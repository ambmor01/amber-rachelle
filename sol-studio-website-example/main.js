// Sol Studio (concept): header, menu, reveal on scroll, schedule tabs, the rising sun.
document.documentElement.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// header turns solid after the hero starts to scroll
const head = document.querySelector('.site-head');
const onScroll = () => head.classList.toggle('scrolled', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// phone menu
const menuBtn = document.querySelector('.menu-btn');
menuBtn.addEventListener('click', () => {
  const open = head.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});
document.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => { head.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }));

// gentle fade-up as sections arrive
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// schedule: a sample week (concept)
const WEEK = {
  Mon: [['6:30am', 'Sunrise Flow', 'Maya', '45 min', 'All levels'], ['12:15pm', 'Slow Flow', 'Lena', '60 min', 'Beginners welcome'], ['5:30pm', 'Sculpt', 'Jonah', '50 min', 'All levels']],
  Tue: [['6:30am', 'Sunrise Flow', 'Maya', '45 min', 'All levels'], ['12:15pm', 'Slow Flow', 'Lena', '60 min', 'Beginners welcome'], ['7:30pm', 'Yin & Restore', 'Rosa', '75 min', 'All levels']],
  Wed: [['6:30am', 'Sunrise Flow', 'Maya', '45 min', 'All levels'], ['12:15pm', 'Slow Flow', 'Lena', '60 min', 'Beginners welcome'], ['5:30pm', 'Sculpt', 'Jonah', '50 min', 'All levels']],
  Thu: [['6:30am', 'Sunrise Flow', 'Maya', '45 min', 'All levels'], ['12:15pm', 'Slow Flow', 'Lena', '60 min', 'Beginners welcome'], ['7:30pm', 'Yin & Restore', 'Rosa', '75 min', 'All levels']],
  Fri: [['6:30am', 'Sunrise Flow', 'Maya', '45 min', 'All levels'], ['12:15pm', 'Slow Flow', 'Lena', '60 min', 'Beginners welcome'], ['5:30pm', 'Sculpt', 'Jonah', '50 min', 'All levels']],
  Sat: [['9:00am', 'Slow Flow', 'Lena', '60 min', 'Beginners welcome'], ['11:00am', 'Sculpt', 'Jonah', '50 min', 'All levels']],
  Sun: [['9:00am', 'Outdoor Flow', 'Maya · Balboa Park', '60 min', 'All levels'], ['12:00pm', 'Yin & Restore', 'Rosa', '75 min', 'All levels']],
};
const days = document.querySelector('.days');
const slots = document.querySelector('.slots');
function show(day) {
  days.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', b.dataset.day === day));
  slots.innerHTML = WEEK[day].map(([t, c, who, len, lvl], i) => `
    <div class="slot" style="animation-delay:${i * 60}ms">
      <time>${t}</time>
      <div><b>${c}</b><span>with ${who} · ${len}</span></div>
      <span class="lvl">${lvl}</span>
      <a href="#pricing">Book</a>
    </div>`).join('');
}
if (days) {
  const names = Object.keys(WEEK);
  days.innerHTML = names.map((d) => `<button type="button" role="tab" data-day="${d}">${d}</button>`).join('');
  days.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.day); });
  days.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const btns = [...days.querySelectorAll('button')]; const i = btns.indexOf(document.activeElement);
    const n = btns[(i + (e.key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length]; n.focus(); show(n.dataset.day);
  });
  const today = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
  show(today);
}

// hero A: the next class on the schedule, worked out from the sample week
const next = document.querySelector('.next');
if (next) {
  const order = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const mins = (t) => { const [, h, m, ap] = t.match(/(\d+):(\d+)(am|pm)/); return ((+h % 12) + (ap === 'pm' ? 12 : 0)) * 60 + +m; };
  const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
  outer: for (let k = 0; k < 8; k++) {
    const day = order[(now.getDay() + k) % 7];
    for (const [t, c, who] of WEEK[day]) {
      if (k === 0 && mins(t) <= nowMin) continue;
      const when = k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : { Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' }[day];
      next.querySelector('.next-c').innerHTML = `<b>${c}</b><span>${when} · ${t} · with ${who.split(' · ')[0]}</span>`;
      break outer;
    }
  }
}

// hero B: the sun travels along its arc once; reduced motion shows it already in place
const arc = document.querySelector('.hb-arc');
if (arc && reduce) { arc.pauseAnimations?.(); arc.setCurrentTime?.(3); }

// the sun rises as the last section comes into view
const disc = document.querySelector('.sun-disc');
if (disc && !reduce) {
  const tick = () => {
    const r = disc.parentElement.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height + innerHeight * 0.1)));
    disc.style.setProperty('--rise', `${(1 - p) * 45}%`);
  };
  addEventListener('scroll', tick, { passive: true }); tick();
}

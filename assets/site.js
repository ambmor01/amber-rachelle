// Amber Rachelle site, version 4. Header shadow, current-section link, phone menu, the inquiry form, the work row and its
// previews, the growth loops, the work viewer, reveals, counters.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // header: a shadow once you scroll
  const header = $('[data-header]');
  const onScroll = () => header.classList.toggle('scrolled', header.getBoundingClientRect().top <= 0 && scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // phone menu: opens under the header, closes with the button, a link, or Escape; focus moves in and back
  const burger = $('.burger'), panel = $('#mobile-menu');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) panel.style.top = Math.max(0, header.getBoundingClientRect().bottom) + 'px';
    panel.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) $('a', panel).focus(); else burger.focus({ preventScroll: true });
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', panel).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 900 && !panel.hidden) setMenu(false); });

  // the nav link for the section on screen
  const links = $$('.menu a');
  const so = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((l) => { const s = document.getElementById(l.getAttribute('href').slice(1)); s && so.observe(s); });

  // inquiry form: no server yet, so it opens the visitor's email app with their answers filled in
  const form = $('[data-inquiry]');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form), v = (k) => String(d.get(k) || '').trim();
    const service = form.elements.service.selectedOptions[0]?.text || '';
    const rows = [['Name', () => [v('first'), v('last')].filter(Boolean).join(' ')], ['Email', () => v('email')], ['Phone', () => v('phone')],
      ['Business and website', () => v('business')], ['Monthly ad budget', () => v('adspend')], ['Service', () => service],
      ['What I would like help with', () => v('help')], ['Anything else', () => v('other')]];
    const body = rows.map(([l, f]) => [l, f()]).filter(([, x]) => x).map(([l, x]) => `${l}:\n${x}`).join('\n\n');
    const subject = service + (v('business') ? ': ' + v('business') : '');
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
  // "Apply now" and "Ask about…" buttons: jump to the form, pick the service, and start the "help with" answer with what they clicked
  $$('[data-topic], [data-service]').forEach((a) => a.addEventListener('click', () => {
    if (!form) return;
    if (a.dataset.service) form.elements.service.value = a.dataset.service;
    if (!a.dataset.topic) return;
    const help = form.elements.help, start = a.dataset.topic + ': ';
    if (!help.value.trim() || /^[^:]{1,60}: $/.test(help.value)) help.value = start;
    setTimeout(() => { help.focus({ preventScroll: true }); help.setSelectionRange(help.value.length, help.value.length); }, reduce ? 0 : 700);
  }));

  // "Other work" (her wireframe: "auto scrolls"): a row that slides one card every few seconds while it's on screen. It holds
  // still while you point at it, touch it, tab into it, or have a preview open; the pause button stops it for good, and it
  // never moves on its own for visitors who prefer less motion. The arrows always work.
  $$('[data-carousel]').forEach((c) => {
    const track = $('.ow-track', c), pause = $('.ow-pause', c);
    const stepW = () => { const a = track.children[0], b = track.children[1]; return a && b ? b.offsetLeft - a.offsetLeft : track.clientWidth; };
    const atEnd = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    const go = (dir) => {
      if (dir > 0 && atEnd()) track.scrollTo({ left: 0, behavior: reduce ? 'auto' : 'smooth' });
      else if (dir < 0 && track.scrollLeft <= 4) track.scrollTo({ left: track.scrollWidth, behavior: reduce ? 'auto' : 'smooth' });
      else track.scrollBy({ left: dir * stepW(), behavior: reduce ? 'auto' : 'smooth' });
    };
    $$('[data-dir]', c).forEach((b) => b.addEventListener('click', () => go(+b.dataset.dir)));
    let stopped = reduce, held = false, seen = false, hover = false, focus = false;
    const setStopped = (x) => { stopped = x; pause.setAttribute('aria-pressed', String(x)); pause.setAttribute('aria-label', x ? 'Play the sliding' : 'Pause the sliding'); pause.firstElementChild.textContent = x ? '▶' : '❚❚'; };
    setStopped(stopped);
    pause.addEventListener('click', () => setStopped(!stopped));
    c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
    c.addEventListener('pointerleave', () => { hover = false; });
    track.addEventListener('pointerdown', () => { held = true; });
    addEventListener('pointerup', () => { if (held) setTimeout(() => { held = false; }, 2500); });
    c.addEventListener('focusin', () => { focus = true; });
    c.addEventListener('focusout', (e) => { if (!c.contains(e.relatedTarget)) focus = false; });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.4 }).observe(track);
    setInterval(() => { if (!stopped && seen && !hover && !focus && !held && !document.hidden && !$('dialog[open]')) go(1); }, 3500);
  });

  // the preview for a piece of other work (her wireframe: "click expands into a pop up window"): copies the piece's <template>
  // into one dialog. Escape, the ×, or a click outside closes it; focus goes back to the card.
  const cp = $('dialog.cp');
  if (cp) {
    const body = $('.cp-body', cp);
    let opener = null;
    $$('[data-cp]').forEach((b) => b.addEventListener('click', () => {
      const t = document.getElementById('cp-' + b.dataset.cp);
      if (!t) return;
      body.replaceChildren(t.content.cloneNode(true));
      cp.setAttribute('aria-labelledby', 'cp-t-' + b.dataset.cp);
      opener = b;
      cp.showModal();
      body.scrollTop = 0;
    }));
    $('.cp-close', cp).addEventListener('click', () => cp.close());
    cp.addEventListener('click', (e) => { if (e.target === cp) cp.close(); });
    cp.addEventListener('close', () => { body.replaceChildren(); if (opener) opener.focus({ preventScroll: true }); });
  }

  // the growth loops: the open step lights up on the drawing, and a step on the drawing opens it in the list
  $$('[data-loop]').forEach((sec) => {
    const ds = $$('.loop-steps details', sec), nodes = $$('[data-node]', sec);
    const light = () => { const i = ds.findIndex((d) => d.open); nodes.forEach((n, k) => n.classList.toggle('lit', k === i)); };
    ds.forEach((d) => d.addEventListener('toggle', () => {
      if (d.open) ds.forEach((x) => { if (x !== d) x.open = false; }); // for browsers without <details name>
      light();
    }));
    nodes.forEach((n, k) => n.addEventListener('click', () => { ds[k].open = true; }));
    light();
  });

  // the work viewer: [data-lb] buttons open one dialog. A button carries its own set (data-lb-set, JSON) or belongs to a
  // [data-lb-group], whose pieces it steps through. Escape, the ×, or a click outside the piece closes it; focus goes back.
  const lb = $('.lb');
  if (lb) {
    const img = $('.lb-img', lb), vid = $('.lb-vid', lb), cap = $('.lb-cap', lb), count = $('.lb-count', lb);
    let items = [], at = 0, opener = null;
    const stopVideo = () => { vid.pause(); vid.removeAttribute('src'); vid.load(); };
    const show = (i) => {
      at = (i + items.length) % items.length;
      const it = items[at];
      if (it.type === 'video') {
        img.hidden = true; vid.hidden = false;
        vid.poster = it.poster || ''; vid.src = it.src; vid.setAttribute('aria-label', it.alt || it.cap || '');
        vid.play().catch(() => {});
      } else {
        stopVideo(); vid.hidden = true; img.hidden = false;
        img.src = it.src; img.alt = it.alt || '';
      }
      cap.textContent = it.cap || '';
      count.textContent = `${at + 1} / ${items.length}`;
    };
    $$('[data-lb]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.lbSet) { items = JSON.parse(b.dataset.lbSet); at = 0; }
      else {
        const g = b.closest('[data-lb-group]'), bs = g ? $$('[data-lb]', g) : [b];
        items = bs.map((x) => ({ type: x.dataset.type, src: x.dataset.src, poster: x.dataset.poster, cap: x.dataset.cap, alt: x.dataset.alt }));
        at = bs.indexOf(b);
      }
      opener = b;
      lb.classList.toggle('single', items.length < 2);
      lb.showModal();
      show(at);
    }));
    $('.lb-close', lb).addEventListener('click', () => lb.close());
    $('.lb-prev', lb).addEventListener('click', () => show(at - 1));
    $('.lb-next', lb).addEventListener('click', () => show(at + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb || e.target.classList.contains('lb-stage')) lb.close(); });
    addEventListener('keydown', (e) => {
      if (!lb.open || items.length < 2) return;
      if (e.key === 'ArrowRight') show(at + 1);
      if (e.key === 'ArrowLeft') show(at - 1);
    });
    lb.addEventListener('close', () => { stopVideo(); if (opener) opener.focus({ preventScroll: true }); });
  }
  // the hero reel on a project page plays muted on a loop, unless the visitor prefers less motion (then it gets controls)
  $$('video[data-autoplay]').forEach((v) => { if (reduce) v.controls = true; else v.play().catch(() => { v.controls = true; }); });
  // live pages in a browser frame: a wide frame shows the site's desktop layout (1280 wide) scaled to fit; a narrow frame
  // (tablets, phones) shows the site's own layout for that width, but never narrower than a 390-wide phone (scaled down to
  // fit instead, so the page isn't squeezed below the size it was designed for). Phone frames need nothing.
  $$('[data-demo="browser"]').forEach((d) => {
    const v = d.querySelector('.demo-view'), f = v.querySelector('iframe');
    const fit = () => {
      const w = v.clientWidth, full = w >= 900 ? 1280 : Math.max(w, 390), s = w / full;
      f.style.width = full + 'px'; f.style.height = v.clientHeight / s + 'px'; f.style.transform = s === 1 ? '' : `scale(${s})`;
    };
    fit(); new ResizeObserver(fit).observe(v);
  });
  // several pages in one frame: a pick swaps the page in the frame (without adding a back-button step) and the full-screen link
  $$('.cs-demo').forEach((sec) => {
    const tabs = [...sec.querySelectorAll('[data-demo-src]')], f = sec.querySelector('iframe'), open = sec.querySelector('[data-demo-open]');
    tabs.forEach((t) => t.addEventListener('click', () => {
      if (t.getAttribute('aria-pressed') === 'true') return;
      tabs.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
      const src = new URL(t.dataset.demoSrc, location.href).href;
      try { f.contentWindow.location.replace(src); } catch { f.src = src; }
      if (open) open.href = src;
    }));
  });

  if (reduce) return;
  // gentle reveals
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$('[data-reveal]').forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
    el.style.transitionDelay = (sibs.indexOf(el) % 3) * 0.08 + 's';
    io.observe(el);
  });
  // counters
  const co = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; co.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 1100); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    el.textContent = '0'; requestAnimationFrame(step);
  }), { threshold: 0.6 });
  $$('[data-count]').forEach((el) => co.observe(el));
})();

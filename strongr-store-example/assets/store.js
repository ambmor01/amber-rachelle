/* Strongr concept store: cart drawer, product quick view, bundles, flavor tabs, filters and a demo checkout.
   Data comes from window.STRONGR (written by build.mjs). The cart lives in localStorage, per brand.
   Nothing is ever sent anywhere: the checkout and sign-up forms only show what would happen. */
(() => {
  const D = window.STRONGR; if (!D) return;
  document.documentElement.classList.add('js');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const P = Object.fromEntries(D.products.map((p) => [p.id, p]));
  const B = Object.fromEntries(D.bundles.map((b) => [b.id, b]));
  const KEY = 'strongr-cart-' + D.brand;
  const SHIP = 6.95;
  const fmt = (n) => '$' + (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, '');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  // small product images (cart, upsell, pairings, checkout): the framed product photo (owner, 2026-12-02: "use the
  // original images from gemini for the product photos for now"); the cutout only if a flavor has no photo
  const src = (pid, fid, w = 360) => SHOTS.has(`${pid}-${fid}`) ? `../assets/shots/${pid}-${fid}-600.webp` : `../assets/packs/${pid}-${fid}-${w}.webp`;
  // big product image: the product photo where there is one, else the cutout
  const SHOTS = new Set(D.shots || []);
  const isShot = (pid, fid) => SHOTS.has(`${pid}-${fid}`);
  const ssrc = (pid, fid, w = 360) => isShot(pid, fid) ? `../assets/shots/${pid}-${fid}-${w > 400 ? 960 : 600}.webp` : src(pid, fid, w);
  const sset = (pid, fid) => isShot(pid, fid) ? `${ssrc(pid, fid)} 600w, ${ssrc(pid, fid, 720)} 960w` : `${ssrc(pid, fid)} 360w, ${ssrc(pid, fid, 720)} 720w`;
  const flv = (p, fid) => p.flavors.find((f) => f.id === fid) || p.flavors[0];
  const subPrice = (n) => Math.round(n * (1 - D.subSave) * 100) / 100;
  const ICON = {
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  // ---------- cart state ----------
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { cart = []; }
  cart = cart.filter((l) => (l.kind === 'b' ? B[l.id] : P[l.id]));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* private mode */ } };
  const bName = (b) => (/stack|kit|routine/i.test(b.name) ? b.name : `${b.name} ${D.brand === 'her' ? 'routine' : 'stack'}`);
  const unit = (l) => (l.kind === 'b' ? B[l.id].price : l.plan === 'sub' ? subPrice(P[l.id].price) : P[l.id].price);
  const full = (l) => (l.kind === 'b' ? B[l.id].full : P[l.id].price);
  function totals() {
    const sub = cart.reduce((s, l) => s + unit(l) * l.qty, 0);
    const saved = cart.reduce((s, l) => s + (full(l) - unit(l)) * l.qty, 0);
    const ship = sub === 0 || sub >= D.freeShip ? 0 : SHIP;
    return { sub, saved, ship, total: sub + ship, count: cart.reduce((s, l) => s + l.qty, 0) };
  }
  function add(line, { open = true, msg } = {}) {
    const plan = line.plan || 'once';
    const key = line.kind === 'b' ? `b|${line.id}|${JSON.stringify(line.sel || {})}` : `p|${line.id}|${line.flavor}|${plan}`;
    const ex = cart.find((l) => l.key === key);
    if (ex) ex.qty += line.qty || 1; else cart.push({ ...line, plan, qty: line.qty || 1, key });
    save(); render();
    const c = $('[data-cart-count]'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
    if (open) openCart(); else toast(msg || 'Added to cart', true);
  }

  // ---------- render the drawer ----------
  function lineHTML(l, i) {
    if (l.kind === 'b') {
      const b = B[l.id];
      const items = b.items.map((id) => { const p = P[id]; const f = flv(p, (l.sel || {})[id]); return { p, f }; });
      return `<div class="line">
        <div class="line-img multi">${items.slice(0, 3).map(({ p, f }) => `<img src="${src(p.id, f.id)}" alt="">`).join('')}</div>
        <div><h3>${esc(bName(b))}</h3>
          <p class="line-meta">${items.map(({ p, f }) => `${esc(p.name)}${p.flavors.length > 1 ? ` · ${esc(f.name)}` : ''}${b.free === p.id ? ' (free)' : ''}`).join('<br>')}</p>
          <div class="qty"><button type="button" data-q="${i}" data-d="-1" aria-label="One less">−</button><span>${l.qty}</span><button type="button" data-q="${i}" data-d="1" aria-label="One more">+</button></div><button type="button" class="remove" data-rm="${i}">Remove</button></div>
        <p class="line-price">${fmt(unit(l) * l.qty)}<s>${fmt(full(l) * l.qty)}</s></p></div>`;
    }
    const p = P[l.id]; const f = flv(p, l.flavor);
    return `<div class="line">
      <div class="line-img" style="--tint:${f.tint}"><img src="${src(p.id, f.id)}" alt=""></div>
      <div><h3>${esc(p.name)}</h3>
        <p class="line-meta">${esc(f.name)}<br>${l.plan === 'sub' ? 'Subscribe and save 15% · every 30 days' : 'One-time purchase'}</p>
        <div class="qty"><button type="button" data-q="${i}" data-d="-1" aria-label="One less">−</button><span>${l.qty}</span><button type="button" data-q="${i}" data-d="1" aria-label="One more">+</button></div><button type="button" class="remove" data-rm="${i}">Remove</button></div>
      <p class="line-price">${fmt(unit(l) * l.qty)}${l.plan === 'sub' ? `<s>${fmt(full(l) * l.qty)}</s>` : ''}</p></div>`;
  }
  function render() {
    const t = totals();
    $$('[data-cart-count]').forEach((el) => { el.textContent = t.count; el.hidden = t.count === 0; });
    const lab = $('[data-cart-count-label]'); if (lab) lab.textContent = t.count ? `(${t.count})` : '';
    const left = Math.max(0, D.freeShip - t.sub);
    $('[data-ship-msg]').innerHTML = t.count === 0 ? `Free shipping on orders over ${fmt(D.freeShip)}` : left > 0 ? `You’re <b>${fmt(left)}</b> away from free shipping` : '<b>You’ve got free shipping</b>';
    $('[data-ship-bar]').style.width = Math.min(100, (t.sub / D.freeShip) * 100) + '%';
    const body = $('[data-cart-items]');
    body.innerHTML = cart.length ? cart.map(lineHTML).join('') : `<div class="empty"><h3>Your cart is empty</h3><p>Start with a best seller or a routine.</p><a class="btn btn-sm" href="#shop" data-cart-close>Shop best sellers</a></div>`;
    // upsell: the shaker, if nothing in the cart includes it
    const shaker = D.products.find((p) => p.cat === 'gear');
    const hasShaker = cart.some((l) => (l.kind === 'p' ? l.id === shaker.id : B[l.id].items.includes(shaker.id)));
    $('[data-upsell]').innerHTML = cart.length && !hasShaker ? `<div class="upsell"><img src="${src(shaker.id, shaker.flavors[0].id)}" alt=""><p><b>Add ${esc(shaker.name)}</b>${esc(shaker.line)}</p><button type="button" class="btn btn-sm" data-add="${shaker.id}" data-add-flavor="${shaker.flavors[0].id}" data-stay>${fmt(shaker.price)}</button></div>` : '';
    $('[data-cart-foot]').innerHTML = cart.length ? `
      <p class="sum"><span>Subtotal</span><span>${fmt(t.sub)}</span></p>
      ${t.saved > 0.004 ? `<p class="sum"><span>You save</span><span class="good">−${fmt(t.saved)}</span></p>` : ''}
      <p class="sum"><span>Shipping</span><span>${t.ship ? fmt(t.ship) : 'Free'}</span></p>
      <p class="sum total"><span>Total</span><span>${fmt(t.total)}</span></p>
      <button type="button" class="btn" data-checkout-open>Checkout · ${fmt(t.total)}</button>
      <p class="fine">Concept store: nothing is charged.</p>` : '';
  }

  // ---------- drawer, modals, toast ----------
  const scrim = $('[data-scrim]'); const drawer = $('#cart');
  let lastFocus = null;
  function openCart() {
    lastFocus = document.activeElement;
    scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add('show'));
    drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); drawer.focus();
  }
  function closeCart() {
    scrim.classList.remove('show'); drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
    setTimeout(() => { if (!drawer.classList.contains('open')) scrim.hidden = true; }, 260);
    if (lastFocus) lastFocus.focus();
  }
  function openModal(m) {
    lastFocus = document.activeElement;
    m.hidden = false; document.body.style.overflow = 'hidden';
    const f = m.querySelector('[data-close]'); if (f) f.focus();
  }
  function closeModal(m) { m.hidden = true; document.body.style.overflow = ''; if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }
  let toastT;
  function toast(msg, withLink) {
    const t = $('[data-toast]');
    t.innerHTML = `<span>${msg}</span>${withLink ? '<button type="button" data-cart-open>View cart</button>' : ''}`;
    t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // ---------- product quick view ----------
  function pairsFor(id) {
    const ids = [];
    D.bundles.filter((b) => b.items.includes(id)).forEach((b) => b.items.forEach((x) => { if (x !== id && !ids.includes(x)) ids.push(x); }));
    return ids.slice(0, 2).map((x) => P[x]);
  }
  function openPDP(id, fid) {
    const p = P[id]; let f = flv(p, fid); let qty = 1; let plan = 'once';
    const gear = p.cat === 'gear';
    const el = $('[data-pdp]');
    const facts = Object.entries(p.facts).filter(([k]) => k !== 'serving');
    el.innerHTML = `
      <button type="button" class="icon-btn modal-close" data-close aria-label="Close">${ICON.x}</button>
      <div class="pdp-media${isShot(p.id, f.id) ? ' has-shot' : ''}" style="--tint:${f.tint}"><img data-pdp-img src="${ssrc(p.id, f.id, 720)}" alt="${esc(p.name)}, ${esc(f.name)}"></div>
      <div class="pdp-info">
        <p class="fp-sub">${esc(p.sub)}</p>
        <h2 id="pdp-title">${esc(p.name)}</h2>
        <p class="pdp-line">${esc(p.line)}</p>
        <p class="pdp-line">${esc(p.desc)}</p>
        <p class="pdp-price" data-pdp-price>${fmt(p.price)}</p>
        <p class="opt-label">${gear ? 'Color' : 'Flavor'} <span data-pdp-fname>${esc(f.name)}</span></p>
        <div class="dots" role="radiogroup" aria-label="${gear ? 'Color' : 'Flavor'}">${p.flavors.map((x) => `<button type="button" class="dot${x.id === f.id ? ' on' : ''}" role="radio" aria-checked="${x.id === f.id}" aria-label="${esc(x.name)}" data-pf="${x.id}" style="--dot:${x.dot}"></button>`).join('')}</div>
        ${gear ? '' : `<div class="plans" role="radiogroup" aria-label="Purchase option">
          <label class="plan"><input type="radio" name="plan-${p.id}" value="once" checked><b>One-time purchase</b><span>${fmt(p.price)}</span></label>
          <label class="plan"><input type="radio" name="plan-${p.id}" value="sub"><b>Subscribe and save 15%<small>Every 30 days · skip or cancel anytime</small></b><span>${fmt(subPrice(p.price))}</span></label></div>`}
        <div class="buy"><div class="qty"><button type="button" data-pq="-1" aria-label="One less">−</button><span data-pqv>1</span><button type="button" data-pq="1" aria-label="One more">+</button></div>
          <button type="button" class="btn" data-pdp-add>Add to cart</button></div>
        <div class="acc">
          <details open><summary>${gear ? 'Details' : 'What’s in it'}</summary><dl>${p.facts.serving ? `<dt>Serving</dt><dd>${esc(p.facts.serving)}</dd>` : ''}${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl><p><b>${gear ? 'Made of' : 'Ingredients'}:</b> ${esc(p.ingredients)}</p></details>
          <details><summary>How to use it</summary><ol>${p.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ol></details>
        </div>
        ${pairsFor(p.id).length ? `<div class="pairs"><p class="opt-label">Pairs well with</p><div class="pairs-row">${pairsFor(p.id).map((x) => `<div class="pair"><img src="${src(x.id, x.flavors[0].id)}" alt=""><p><b>${esc(x.name)}</b>${fmt(x.price)}</p><button type="button" data-add="${x.id}" data-add-flavor="${x.flavors[0].id}" data-stay aria-label="Add ${esc(x.name)}">${ICON.plus}</button></div>`).join('')}</div></div>` : ''}
        ${gear ? '' : `<p class="fine">*${'These statements have not been evaluated by the FDA. Not intended to diagnose, treat, cure or prevent any disease.'}</p>`}
      </div>`;
    const price = () => { $('[data-pdp-price]', el).textContent = fmt((plan === 'sub' ? subPrice(p.price) : p.price) * qty); };
    el.onclick = (e) => {
      const d = e.target.closest('[data-pf]');
      if (d) {
        f = flv(p, d.dataset.pf);
        $$('[data-pf]', el).forEach((b) => { b.classList.toggle('on', b === d); b.setAttribute('aria-checked', b === d); });
        $('[data-pdp-img]', el).src = ssrc(p.id, f.id, 720); $('[data-pdp-img]', el).alt = `${p.name}, ${f.name}`;
        $('.pdp-media', el).style.setProperty('--tint', f.tint); $('.pdp-media', el).classList.toggle('has-shot', isShot(p.id, f.id)); $('[data-pdp-fname]', el).textContent = f.name;
      }
      const q = e.target.closest('[data-pq]');
      if (q) { qty = Math.max(1, qty + +q.dataset.pq); $('[data-pqv]', el).textContent = qty; price(); }
      if (e.target.closest('[data-pdp-add]')) { add({ kind: 'p', id: p.id, flavor: f.id, plan, qty }, { open: false, msg: `Added ${p.name} · ${f.name}` }); closeModal($('#pdp')); }
    };
    el.onchange = (e) => { if (e.target.name === `plan-${p.id}`) { plan = e.target.value; price(); } };
    openModal($('#pdp'));
  }

  // ---------- checkout (demo) ----------
  function openCheckout() {
    if (!cart.length) return;
    closeCart();
    const t = totals();
    const el = $('[data-checkout]');
    const lines = cart.map((l) => {
      if (l.kind === 'b') { const b = B[l.id]; return `<div class="co-line"><img src="${src(b.items[1] || b.items[0], P[b.items[1] || b.items[0]].flavors[0].id)}" alt=""><p>${esc(bName(b))}<br><small>${b.items.length} items · qty ${l.qty}</small></p><b>${fmt(unit(l) * l.qty)}</b></div>`; }
      const p = P[l.id]; const f = flv(p, l.flavor);
      return `<div class="co-line"><img src="${src(p.id, f.id)}" alt=""><p>${esc(p.name)} · ${esc(f.name)}<br><small>${l.plan === 'sub' ? 'Every 30 days' : 'One-time'} · qty ${l.qty}</small></p><b>${fmt(unit(l) * l.qty)}</b></div>`;
    }).join('');
    el.innerHTML = `
      <button type="button" class="icon-btn modal-close" data-close aria-label="Close">${ICON.x}</button>
      <div class="co-main">
        <p class="label">Checkout</p><h2 id="co-title">Almost yours.</h2>
        <p class="co-note">Concept store: nothing you type here is sent or saved, and nothing is charged.</p>
        <form class="co-form" data-co-form>
          <label class="full">Email<input type="email" autocomplete="off" placeholder="you@email.com"></label>
          <label>First name<input autocomplete="off"></label><label>Last name<input autocomplete="off"></label>
          <label class="full">Address<input autocomplete="off"></label>
          <label>City<input autocomplete="off"></label><label>ZIP<input autocomplete="off" inputmode="numeric"></label>
          <div class="co-pay">Payment (Shop Pay, Apple Pay or card) would load here in a real store.</div>
        </form>
      </div>
      <div class="co-side"><h3>Your order</h3>${lines}
        <div style="margin-top:14px">
          <p class="sum"><span>Subtotal</span><span>${fmt(t.sub)}</span></p>
          ${t.saved > 0.004 ? `<p class="sum"><span>You save</span><span class="good">−${fmt(t.saved)}</span></p>` : ''}
          <p class="sum"><span>Shipping</span><span>${t.ship ? fmt(t.ship) : 'Free'}</span></p>
          <p class="sum total"><span>Total</span><span>${fmt(t.total)}</span></p>
        </div>
        <button type="button" class="btn" data-place>Place demo order</button>
      </div>`;
    el.onclick = (e) => {
      if (!e.target.closest('[data-place]')) return;
      const n = 'SR-' + (20400 + Math.floor(Math.random() * 500));
      cart = []; save(); render();
      el.innerHTML = `<button type="button" class="icon-btn modal-close" data-close aria-label="Close">${ICON.x}</button>
        <div class="done"><div class="big-check">${ICON.check}</div><h2>Order ${n} is in.</h2>
        <p>This is a demo, so nothing ships. In the real store your confirmation email would arrive in a minute, with how to use each product and what pairs with it.</p>
        <div class="btns"><a class="btn" href="${D.emailOrder}" target="_blank" rel="noopener">See the confirmation email</a><button type="button" class="btn btn-ghost" data-close>Keep shopping</button></div></div>`;
      $('[data-close]', el).focus();
    };
    el.onsubmit = (e) => e.preventDefault();
    openModal($('#checkout'));
  }

  // ---------- page wiring ----------
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-cart-open]')) { e.preventDefault(); $('[data-toast]').classList.remove('show'); openCart(); return; }
    if (t.closest('[data-cart-close]') || t === scrim) { closeCart(); return; }
    if (t.closest('[data-checkout-open]')) { openCheckout(); return; }
    const modal = t.closest('.modal');
    if (modal && (t === modal || t.closest('[data-close]'))) { closeModal(modal); return; }
    const q = t.closest('[data-q]');
    if (q) { const l = cart[+q.dataset.q]; l.qty += +q.dataset.d; if (l.qty < 1) cart.splice(+q.dataset.q, 1); save(); render(); return; }
    const rm = t.closest('[data-rm]');
    if (rm) { cart.splice(+rm.dataset.rm, 1); save(); render(); return; }
    const ad = t.closest('[data-add]');
    if (ad) { const p = P[ad.dataset.add]; const f = flv(p, ad.dataset.addFlavor); add({ kind: 'p', id: p.id, flavor: f.id }, { open: false, msg: `Added ${p.name}${p.flavors.length > 1 ? ' · ' + f.name : ''}` }); if (ad.hasAttribute('data-stay')) render(); return; }
    const card = t.closest('.card');
    if (card) {
      const p = P[card.dataset.id];
      const dot = t.closest('.dot');
      if (dot) {
        const f = flv(p, dot.dataset.flavor);
        card.dataset.flavor = f.id; card.style.setProperty('--tint', f.tint);
        $$('.dot', card).forEach((d) => { d.classList.toggle('on', d === dot); d.setAttribute('aria-checked', d === dot); });
        const im = $('.card-pack', card); im.alt = `${p.name}, ${f.name}`;
        if (im.classList.contains('cut')) { im.src = src(p.id, f.id); im.srcset = `${src(p.id, f.id)} 360w, ${src(p.id, f.id, 720)} 720w`; }
        else { im.src = ssrc(p.id, f.id); im.srcset = sset(p.id, f.id); im.classList.toggle('shot', isShot(p.id, f.id)); }
        $('[data-flavor-name]', card).textContent = f.name; return;
      }
      if (t.closest('[data-quick-add]')) { add({ kind: 'p', id: p.id, flavor: card.dataset.flavor }); return; }
      if (t.closest('[data-open]')) { openPDP(p.id, card.dataset.flavor); return; }
    }
    const op = t.closest('[data-open-id]');
    if (op) { openPDP(op.dataset.openId, op.dataset.openFlavor); return; }
    const bd = t.closest('[data-add-bundle]');
    if (bd) {
      const box = bd.closest('[data-bundle]'); const sel = {};
      $$('select[data-item]', box).forEach((s) => { sel[s.dataset.item] = s.value; });
      add({ kind: 'b', id: box.dataset.bundle, sel }); return;
    }
    const chip = t.closest('[data-filter]');
    if (chip) filter(chip.dataset.filter);
    const fl = t.closest('[data-filter-link]');
    if (fl) filter(fl.dataset.filterLink);
    const ft = t.closest('[data-ftab]');
    if (ft) {
      const sec = ft.closest('.flavors');
      $$('[data-ftab]', sec).forEach((b) => { const on = b === ft; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      $$('.fpanel', sec).forEach((pn) => { pn.hidden = pn.id !== 'fp-' + ft.dataset.ftab; });
      sec.style.setProperty('--ftint', ft.dataset.tint); sec.style.setProperty('--fpack', ft.dataset.pack); sec.style.setProperty('--ftext', ft.dataset.ink);
    }
    // rails: the round arrow buttons scroll the rail in their own section
    const sc = t.closest('[data-scroll]');
    if (sc) { const rail = $('[data-rail]', sc.closest('.section')); if (rail) rail.scrollBy({ left: +sc.dataset.scroll * rail.clientWidth * 0.8, behavior: 'smooth' }); return; }
    // shop by category tabs, and the nav links that open one
    const ct = t.closest('[data-ctab]') || t.closest('[data-ctab-link]');
    if (ct) ctab(ct.dataset.ctab || ct.dataset.ctabLink);
    if (t.closest('[data-claim-x]')) { claimClosed = true; $('[data-claim]').hidden = true; try { sessionStorage.setItem('strongr-claim', 'x'); } catch (_) {} return; }
    const mb = t.closest('[data-menu]');
    if (mb) { const open = mb.getAttribute('aria-expanded') !== 'true'; mb.setAttribute('aria-expanded', open); $('#mnav').hidden = !open; }
    if (t.closest('#mnav a')) { $('[data-menu]').setAttribute('aria-expanded', 'false'); $('#mnav').hidden = true; }
  });
  // routine / stack cards: the photo and its caption follow the flavor picked
  document.addEventListener('change', (e) => {
    const s = e.target.closest('select[data-item]'); if (!s) return;
    const it = $(`[data-bp="${s.dataset.item}"]`, s.closest('[data-bundle]')); if (!it) return;
    const p = P[s.dataset.item]; const f = flv(p, s.value); const im = $('img', it);
    im.src = ssrc(p.id, f.id); im.srcset = sset(p.id, f.id); im.alt = `${p.name}, ${f.name}`;
    $('[data-bp-flavor]', it).textContent = f.name;
  });
  function filter(cat) {
    $$('[data-filter]').forEach((c) => { const on = c.dataset.filter === cat; c.classList.toggle('on', on); c.setAttribute('aria-selected', on); });
    $$('.grid .card').forEach((c) => { c.hidden = !(c.dataset.tags || 'all').split(' ').includes(cat); if (!c.hidden) c.classList.add('in'); });
    const rail = $('.grid'); if (rail) rail.scrollLeft = 0;
  }
  function ctab(k) {
    const sec = $('#categories'); if (!sec || !$('[data-cpanel="' + k + '"]', sec)) return;
    $$('[data-ctab]', sec).forEach((b) => { const on = b.dataset.ctab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    $$('[data-cpanel]', sec).forEach((pn) => { pn.hidden = pn.dataset.cpanel !== k; });
  }
  // the "Claim 10% off" pill: shows after the first screen, hides near the footer sign-up, and stays hidden once closed
  const claim = $('[data-claim]'), foot = $('#signup');
  let claimClosed = false; try { claimClosed = sessionStorage.getItem('strongr-claim') === 'x'; } catch (_) {}
  const onClaim = () => { if (!claim || !foot) return; claim.hidden = claimClosed || window.scrollY < 500 || foot.getBoundingClientRect().top < window.innerHeight; };
  window.addEventListener('scroll', onClaim, { passive: true }); onClaim();
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const m = $$('.modal').find((x) => !x.hidden);
    if (m) closeModal(m); else if (drawer.classList.contains('open')) closeCart();
  });
  $$('[data-signup]').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('input', f).value.trim(); const msg = f.parentElement.querySelector('[data-signup-msg]');
    msg.textContent = /.+@.+\..+/.test(v) ? 'Concept store, so nothing was sent. In the real store, code WELCOME10 would be in your inbox.' : 'Add your email to get the code.';
  }));
  // header state
  const head = $('.site-head');
  const onScroll = () => head.classList.toggle('scrolled', window.scrollY > (D.brand === 'him' ? 60 : 8));
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  // reveal on scroll
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach((el) => io.observe(el));
  } else $$('.reveal').forEach((el) => el.classList.add('in'));
  render();
})();

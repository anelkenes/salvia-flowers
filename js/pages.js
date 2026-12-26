/* Salvia — логика страниц */
(function () {
  const { S, $, $$, fmt, esc, byId, sizePrice, addonById, plural, Cart, I, wa, waText, card, reveal, toast, NB, flyToCart, tick } = window.SL;
  const page = document.body.dataset.page;
  const minPrice = list => Math.min(...list.map(p => p.base));
  const SECTIONS = [{ id: 'all', label: 'Все' }, { id: 'hit', label: 'Хиты продаж' }, { id: 'new', label: 'Новинки недели' }, ...S.types];
  const PRICES = [{ id: 'all', label: 'Любая цена' }, { id: 'p20', label: 'до 20 000 ₸', f: p => p.base <= 20000 }, { id: 'p30', label: 'до 30 000 ₸', f: p => p.base <= 30000 }, { id: 'p40', label: 'до 40 000 ₸', f: p => p.base <= 40000 }, { id: 'p60', label: 'Premium от 60 000 ₸', f: p => p.base >= 60000 }];
  const inSection = (p, id) => id === 'all' || (id === 'hit' ? p.hit : id === 'new' ? p.isNew : p.types.includes(id));

  /* ---------- главная ---------- */
  function home() {
    const P = S.products;
    const tiles = [
      ['t1', 'Хиты продаж', 'hit', 'img/girl-pastel-bouquet.jpg', P.filter(p => p.hit), '50% 12%'],
      ['t2', 'Новинки недели', 'new', 'img/girl-hatbox.jpg', P.filter(p => p.isNew), '50% 8%'],
      ['t3', 'Пионы', 'пионы', 'img/bordo.jpg', P.filter(p => p.types.includes('пионы')), '50% 42%'],
      ['t4', 'Комбо', 'комбо', 'img/combo-balloons.jpg', P.filter(p => p.types.includes('комбо')), '50% 18%'],
      ['t5', 'Клубника в шоколаде', 'клубника', 'img/strawberry-roses.jpg', P.filter(p => p.types.includes('клубника')), '50% 46%']
    ];
    $('#tiles').innerHTML = tiles.map(([c, t, id, img, list, pos], i) => `
      <a class="tile ${c} ${c === 't6' ? 'tile--wide' : ''} rv" style="--d:${(i % 3) * .08}s" href="catalog.html?type=${encodeURIComponent(id)}">
        <img src="${img}" alt="" loading="lazy" style="object-position:${pos}">
        <div class="tile__t"><h3>${t}</h3><span class="pr">от${NB}${fmt(minPrice(list))}</span></div></a>`).join('');
    $('#hits-grid').innerHTML = P.filter(p => p.hit && !p.types.includes('grand')).slice(0, 4).map((p, i) => card(p, i * .04)).join('');
    const holidayIds = ['combo-prazdnik', 'combo-sladkiy', 'grand-rose', 'rubin'];
    $('#holiday-grid').innerHTML = holidayIds.map(id => byId(id)).filter(Boolean).map((p, i) => card(p, i * .04)).join('');
    $('#news').innerHTML = P.filter(p => p.isNew && !p.types.includes('grand')).slice(0, 4).map((p, i) => card(p, i * .04)).join('');
    $('#glist').innerHTML = P.filter(p => p.types.includes('grand')).sort((a, b) => a.base - b.base).map(p =>
      `<a href="product.html?id=${p.id}"><b>${esc(p.name)}</b><span>от${NB}${fmt(p.base)}</span><small>${esc(p.sub)}</small></a>`).join('');
    const revs = $('#revs');
    const dots = $('#revdots');
    const stamp = `<span class="rev__stamp" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="14.2" stroke="currentColor" stroke-width="1.15"/><g fill="currentColor"><ellipse cx="16" cy="10.4" rx="2.35" ry="3.5"/><ellipse cx="21.3" cy="14.2" rx="2.35" ry="3.5" transform="rotate(72 21.3 14.2)"/><ellipse cx="19.3" cy="20.5" rx="2.35" ry="3.5" transform="rotate(144 19.3 20.5)"/><ellipse cx="12.7" cy="20.5" rx="2.35" ry="3.5" transform="rotate(216 12.7 20.5)"/><ellipse cx="10.7" cy="14.2" rx="2.35" ry="3.5" transform="rotate(288 10.7 14.2)"/></g><circle cx="16" cy="16" r="1.7" fill="#f7f5f1"/></svg></span>`;
    revs.innerHTML = S.reviews.map(r => `<article class="rev">${stamp}<q>${esc(r.q)}</q><footer><b>${esc(r.n)}</b><span>${esc(r.c)}</span></footer></article>`).join('');
    const cards = $$('.rev', revs);
    const syncDots = () => {
      if (!dots || !cards.length) return;
      const mobile = window.matchMedia('(max-width:899px)').matches;
      dots.hidden = !mobile;
      if (!mobile) return;
      if (!dots.children.length) {
        dots.innerHTML = cards.map((_, i) => `<button type="button" aria-label="Отзыв ${i + 1}"></button>`).join('');
        [...dots.children].forEach((btn, i) => btn.addEventListener('click', () => {
          const pad = parseFloat(getComputedStyle(revs).paddingLeft) || 24;
          revs.scrollTo({ left: Math.max(0, cards[i].offsetLeft - pad), behavior: 'smooth' });
        }));
      }
      const origin = revs.getBoundingClientRect().left;
      let active = 0, best = Infinity;
      cards.forEach((card, i) => {
        const dist = Math.abs(card.getBoundingClientRect().left - origin - 24);
        if (dist < best) { best = dist; active = i; }
      });
      [...dots.children].forEach((btn, i) => btn.setAttribute('aria-current', i === active ? 'true' : 'false'));
    };
    revs.addEventListener('scroll', syncDots, { passive: true });
    window.addEventListener('resize', syncDots);
    syncDots();
  }

  /* ---------- каталог ---------- */
  function catalog() {
    const q = new URLSearchParams(location.search);
    const st = { type: q.get('type') || 'all', price: q.get('price') || 'all', sort: q.get('sort') || 'pop' };
    if (!SECTIONS.some(s => s.id === st.type)) st.type = 'all';
    if (!PRICES.some(s => s.id === st.price)) st.price = 'all';
    const chips = (id, arr, key) => $(id).innerHTML = arr.map(o => `<button class="chip" data-${key}="${o.id}" aria-pressed="${st[key] === o.id}">${o.label}</button>`).join('');
    const sorters = { pop: (a, b) => 0, asc: (a, b) => a.base - b.base, desc: (a, b) => b.base - a.base, new: (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) };
    let first = true;
    function paint() {
      chips('#f-type', SECTIONS, 'type'); chips('#f-price', PRICES, 'price');
      $('#sort').value = st.sort;
      const pf = PRICES.find(p => p.id === st.price).f || (() => true);
      const list = S.products.filter(p => inSection(p, st.type) && pf(p)).sort(sorters[st.sort]);
      const sec = SECTIONS.find(s => s.id === st.type);
      $('#ph-title').textContent = st.type === 'all' ? 'Каталог' : sec.label;
      $('#count').firstElementChild.textContent = `${plural(list.length, ['букет', 'букета', 'букетов'])} из ${S.products.length}`;
      $('#reset').hidden = st.type === 'all' && st.price === 'all';
      $('#cat-grid').innerHTML = list.map((p, i) => card(p, (i % 4) * .06)).join('');
      $('#empty').hidden = list.length > 0;
      $('#cat-grid').hidden = list.length === 0;
      const nq = new URLSearchParams(); if (st.type !== 'all') nq.set('type', st.type); if (st.price !== 'all') nq.set('price', st.price); if (st.sort !== 'pop') nq.set('sort', st.sort);
      history.replaceState(null, '', location.pathname + (nq.toString() ? '?' + nq : ''));
      reveal();
    }
    function render() {
      if (first || window.SL.reduce) { first = false; paint(); return; }
      const grid = $('#cat-grid');
      grid.classList.add('is-fading');
      setTimeout(() => { paint(); grid.classList.remove('is-fading'); }, 200);
    }
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-type]'), p = e.target.closest('[data-price]');
      if (t) { st.type = t.dataset.type; render(); }
      if (p) { st.price = p.dataset.price; render(); }
      if (e.target.closest('#reset,#reset2')) { st.type = 'all'; st.price = 'all'; render(); }
    });
    $('#sort').addEventListener('change', e => { st.sort = e.target.value; render(); });
    render();
  }

  /* ---------- товар ---------- */
  function product() {
    const id = new URLSearchParams(location.search).get('id');
    const p = byId(id);
    if (!p) { location.replace('catalog.html'); return; }
    document.title = `${p.name} — Salvia, цветочное ателье в Алматы`;
    const state = { size: 'S', addons: new Set(), qty: 1, slide: 0 };
    const slides = [{ pos: '50% 50%', z: 1 }, { pos: p.pos[0], z: 1.9 }, { pos: p.pos[1], z: 1.9 }];
    const typeLabel = S.types.find(t => t.id === p.types[0]).label;
    $('#crumbs').innerHTML = `<a href="index.html">Главная</a> / <a href="catalog.html">Каталог</a> / <a href="catalog.html?type=${encodeURIComponent(p.types[0])}">${typeLabel}</a> / ${esc(p.name)}`;
    const imgStyle = s => `object-position:${s.pos};transform:scale(${s.z});transform-origin:${s.pos}`;
    $('#gal').innerHTML = `<div class="gal__main"><img id="gmain" src="${p.img}" alt="${esc(p.name)}: ${esc(p.sub)}" style="${imgStyle(slides[0])}" width="864" height="1152"></div>
      <div class="gal__th">${slides.map((s, i) => `<button data-slide="${i}" aria-label="Фото ${i + 1}" aria-current="${i === 0}"><img src="${p.img}" alt="" style="${imgStyle(s)}"></button>`).join('')}</div>`;
    $('#gal').addEventListener('click', e => {
      const b = e.target.closest('[data-slide]'); if (!b) return;
      const s = slides[+b.dataset.slide], im = $('#gmain');
      $$('[data-slide]').forEach(x => x.setAttribute('aria-current', x === b));
      im.classList.add('fade');
      setTimeout(() => { im.style.cssText = imgStyle(s); im.classList.remove('fade'); }, 260);
    });
    $('#name').textContent = p.name; $('#sub').textContent = p.sub; $('#desc').textContent = p.desc;
    $('#compo').textContent = p.compo;
    $('#sizes').innerHTML = ['S', 'M', 'L'].map(k => `<button class="size" data-size="${k}" aria-pressed="${k === 'S'}"><b>${k}</b><small>${esc(p.sizes[k])}</small><span class="p">${fmt(sizePrice(p, k))}</span></button>`).join('');
    $('#adds').innerHTML = S.addons.map(a => `<label class="add"><input type="checkbox" data-addon="${a.id}"><span class="add__i">${a.img ? `<img src="${a.img}" alt="">` : (a.id === 'balloons' ? '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="12" cy="9" rx="5.5" ry="6.5"/><path d="M12 15.5l-1 2.5h2l-1-2.5zM12 18c0 2-1.5 2.5-1.5 4"/></svg>' : '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 3h6M10 3v3c-3 1-5 4-5 8 0 4 2 7 7 7s7-3 7-7c0-4-2-7-5-8V3"/></svg>')}</span><span><b>${a.name}</b><small>${a.note}</small></span><span class="rt"><span class="p">+${fmt(a.price)}</span><span class="ck">${I.check}</span></span></label>`).join('');
    const total = () => (sizePrice(p, state.size) + [...state.addons].reduce((s, a) => s + addonById(a).price, 0)) * state.qty;
    const upd = (anim) => {
      $('#price').textContent = fmt(sizePrice(p, state.size));
      $('#sizelabel').textContent = p.sizes[state.size];
      $('#qty').textContent = state.qty;
      $('#addbtn').innerHTML = `В корзину · ${fmt(total())}`;
      if (anim) { tick($('#price')); tick($('#addbtn')); }
    };
    $('#sizes').addEventListener('click', e => { const b = e.target.closest('[data-size]'); if (!b) return; state.size = b.dataset.size; $$('[data-size]').forEach(x => x.setAttribute('aria-pressed', x === b)); upd(true); });
    $('#adds').addEventListener('change', e => { const a = e.target.dataset.addon; e.target.checked ? state.addons.add(a) : state.addons.delete(a); upd(true); });
    $('#minus').onclick = () => { state.qty = Math.max(1, state.qty - 1); upd(); };
    $('#plus').onclick = () => { state.qty = Math.min(20, state.qty + 1); upd(); };
    const cardTxt = $('#cardtxt');
    cardTxt.addEventListener('input', () => { $('#cardn').textContent = cardTxt.value.length; });
    const item = () => ({ id: p.id, size: state.size, addons: [...state.addons], card: cardTxt.value.trim(), qty: state.qty });
    $('#addbtn').onclick = () => { Cart.add(item()); flyToCart($('#addbtn')); toast(`«${p.name}», размер ${state.size}: в корзине`); };
    $('#buynow').onclick = () => { Cart.add(item()); location.href = 'checkout.html'; };
    const waBtn = $('#waorder');
    const syncWa = () => { if (waBtn) waBtn.href = wa(waText(p, state.size)); };
    syncWa();
    $('#sizes').addEventListener('click', syncWa);
    const rel = S.products.filter(x => x.id !== p.id && x.types.some(t => p.types.includes(t))).concat(S.products.filter(x => x.id !== p.id)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 4);
    $('#related').innerHTML = rel.map((r, i) => card(r, i * .07)).join('');
    upd(); reveal();
  }

  /* ---------- корзина ---------- */
  function cart() {
    function render() {
      const items = Cart.get(); const sub = Cart.sub(), ship = Cart.ship(sub);
      $('#cart-empty').hidden = items.length > 0; $('#cart-full').hidden = items.length === 0;
      if (!items.length) return;
      $('#lines').innerHTML = items.map(i => {
        const p = byId(i.id), k = Cart.keyOf(i);
        const ad = i.addons.map(a => `<i>+ ${addonById(a).name}</i>`).join('');
        return `<article class="line"><a class="line__img" href="product.html?id=${p.id}"><img src="${p.img}" alt=""></a>
          <div><h3><a href="product.html?id=${p.id}">${esc(p.name)}</a></h3><p class="line__d">Размер ${i.size}: ${esc(p.sizes[i.size])}${ad}${i.card ? `<i>Открытка: «${esc(i.card)}»</i>` : ''}</p></div>
          <div class="line__r"><div class="qty" role="group" aria-label="Количество"><button data-q="${esc(k)}" data-d="-1" aria-label="Меньше">−</button><output>${i.qty}</output><button data-q="${esc(k)}" data-d="1" aria-label="Больше">+</button></div><span class="sum">${fmt(Cart.line(i))}</span></div>
          <div><button class="rm" data-rm="${esc(k)}">Удалить</button></div></article>`;
      }).join('');
      const left = Math.max(0, S.freeFrom - sub);
      $('#tot').innerHTML = `<div><span>Товары</span><span>${fmt(sub)}</span></div><div><span>Доставка по Алматы</span><span>${ship ? fmt(ship) : 'бесплатно'}</span></div>
        <div class="grand"><span>Итого</span><span>${fmt(sub + ship)}</span></div>`;
      $('#free').innerHTML = left ? `Добавьте ещё на ${fmt(left)}, и доставка будет бесплатной` : 'Доставка бесплатная';
      $('#bar').style.width = Math.min(100, sub / S.freeFrom * 100) + '%';
    }
    document.addEventListener('click', e => {
      const q = e.target.closest('[data-q]'), r = e.target.closest('[data-rm]');
      if (q) { const it = Cart.get().find(i => Cart.keyOf(i) === q.dataset.q); Cart.setQty(q.dataset.q, it.qty + +q.dataset.d); }
      if (r) Cart.setQty(r.dataset.rm, 0);
    });
    document.addEventListener('cart:change', render);
    render();
  }

  /* ---------- оформление ---------- */
  function checkout() {
    const items = Cart.get();
    if (!items.length && !location.hash.includes('done')) { $('#co-empty').hidden = false; $('#co-form-wrap').hidden = true; return; }
    const sub = Cart.sub(), ship = Cart.ship(sub);
    $('#mini').innerHTML = items.map(i => { const p = byId(i.id); return `<div><img src="${p.img}" alt=""><span>${esc(p.name)} × ${i.qty}<small>Размер ${i.size}${i.addons.length ? ' · + ' + i.addons.map(a => addonById(a).name.toLowerCase()).join(', ') : ''}</small></span><span>${fmt(Cart.line(i))}</span></div>`; }).join('');
    $('#tot').innerHTML = `<div><span>Товары</span><span>${fmt(sub)}</span></div><div><span>Доставка</span><span>${ship ? fmt(ship) : 'бесплатно'}</span></div><div class="grand"><span>Итого</span><span>${fmt(sub + ship)}</span></div>`;
    // дата и интервалы
    const date = $('#date'), now = new Date(), iso = d => d.toISOString().slice(0, 10);
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    date.min = iso(local); date.value = iso(local);
    const slots = ['10:00–12:00', '12:00–14:00', '14:00–16:00', '16:00–18:00', '18:00–20:00', '20:00–22:00'];
    function drawSlots() {
      const today = date.value === iso(local), h = now.getHours();
      const html = [`<label class="pill"><input type="radio" name="slot" value="Срочно, за 2 часа" ${today ? '' : 'disabled'}><span>Срочно, за 2 часа</span></label>`].concat(slots.map(s => { const start = +s.slice(0, 2); const dis = today && start < h + 2 ? 'disabled' : ''; return `<label class="pill"><input type="radio" name="slot" value="${s}" ${dis}><span>${s}</span></label>`; })).join('');
      $('#slots').innerHTML = html;
      const first = $('#slots input:not(:disabled)'); if (first) first.checked = true;
    }
    date.addEventListener('change', drawSlots); drawSlots();
    $('#other').addEventListener('change', e => $('#rcv').hidden = !e.target.checked);
    const phone = $('#phone'), rphone = $('#rphone');
    const mask = el => el.addEventListener('input', () => {
      let d = el.value.replace(/\D/g, ''); if (d.startsWith('8')) d = '7' + d.slice(1); if (!d.startsWith('7')) d = '7' + d; d = d.slice(0, 11);
      const m = d.match(/^(\d)(\d{0,3})(\d{0,3})(\d{0,2})(\d{0,2})$/);
      el.value = '+7' + (m[2] ? ' (' + m[2] : '') + (m[2].length === 3 ? ')' : '') + (m[3] ? ' ' + m[3] : '') + (m[4] ? '-' + m[4] : '') + (m[5] ? '-' + m[5] : '');
    });
    mask(phone); mask(rphone);
    $('#name').addEventListener('input', e => e.target.closest('.lab').classList.remove('bad'));
    function fail(el) { el.closest('.lab').classList.add('bad'); return el; }
    $('#co-form').addEventListener('submit', e => {
      e.preventDefault();
      $$('.lab.bad').forEach(l => l.classList.remove('bad'));
      let bad = null;
      if ($('#name').value.trim().length < 2) { const f = fail($('#name')); bad = bad || f; }
      if (phone.value.replace(/\D/g, '').length < 11) { const f = fail(phone); bad = bad || f; }
      if ($('#addr').value.trim().length < 5) { const f = fail($('#addr')); bad = bad || f; }
      if ($('#other').checked && $('#rphone').value.replace(/\D/g, '').length < 11) { const f = fail($('#rphone')); bad = bad || f; }
      if (bad) { bad.focus(); bad.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      const no = 'S-' + String(Math.floor(1000 + Math.random() * 9000));
      const slot = ($('#slots input:checked') || {}).value || '';
      const pay = $('input[name=pay]:checked').value;
      $('#done-no').textContent = no;
      $('#done-sum').innerHTML = `<div><span>Когда</span><span>${new Date(date.value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}, ${slot.toLowerCase()}</span></div><div><span>Куда</span><span>${esc($('#addr').value)}</span></div><div><span>Оплата</span><span>${esc(pay)}</span></div><div class="grand"><span>Итого</span><span>${fmt(sub + ship)}</span></div>`;
      $('#anon-note').hidden = !$('#anon').checked;
      $('#co-form-wrap').hidden = true; $('#co-done').hidden = false;
      Cart.clear(); window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- о нас ---------- */
  function about() {
    $('#zones').innerHTML = [['Центр, Алмалинский, Бостандыкский', 'за 2 часа · 1 500 ₸'], ['Медеуский, Ауэзовский', 'за 2–3 часа · 1 500 ₸'], ['Турксибский, Жетысуский, Алатауский', 'за 3 часа · 2 500 ₸'], ['Пригород (до 20 км)', 'по договорённости · от 4 000 ₸']].map(([a, b]) => `<div><b>${a}</b><span>${b.replace(/ ₸/g, NB + '₸')}</span></div>`).join('');
  }

  const map = { home, catalog, product, cart, checkout, about };
  if (map[page]) map[page]();
  reveal();
})();

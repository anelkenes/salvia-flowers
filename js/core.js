/* Salvia — ядро: корзина (localStorage), шапка/футер, утилиты, reveal */
(function () {
  const S = window.SALVIA;
  const KEY = 'salvia_cart_v1';
  const NB = '\u00a0';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = n => new Intl.NumberFormat('ru-RU').format(Math.round(n)) + NB + '₸';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const byId = id => S.products.find(p => p.id === id);
  const sizePrice = (p, size) => Math.round(p.base * (p.mul || S.sizeMul)[size] / 500) * 500;
  const addonById = id => S.addons.find(a => a.id === id);
  const plural = (n, f) => { const m = n % 10, h = n % 100; return n + NB + (m === 1 && h !== 11 ? f[0] : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? f[1] : f[2]); };

  /* ---------- корзина ---------- */
  const Cart = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } },
    set(items, pop) { localStorage.setItem(KEY, JSON.stringify(items)); Cart.badge(pop); document.dispatchEvent(new CustomEvent('cart:change')); },
    keyOf: i => [i.id, i.size, [...i.addons].sort().join('+'), i.card || ''].join('|'),
    add(item) {
      const items = Cart.get(), k = Cart.keyOf(item), ex = items.find(i => Cart.keyOf(i) === k);
      if (ex) ex.qty = Math.min(20, ex.qty + item.qty); else items.push(item);
      Cart.set(items, true);
    },
    setQty(k, q) {
      let items = Cart.get();
      items = q <= 0 ? items.filter(i => Cart.keyOf(i) !== k) : items.map(i => (Cart.keyOf(i) === k ? { ...i, qty: Math.min(20, q) } : i));
      Cart.set(items);
    },
    clear() { Cart.set([]); },
    unit(i) { const p = byId(i.id); return sizePrice(p, i.size) + i.addons.reduce((s, a) => s + (addonById(a) ? addonById(a).price : 0), 0); },
    line(i) { return Cart.unit(i) * i.qty; },
    count() { return Cart.get().reduce((s, i) => s + i.qty, 0); },
    sub() { return Cart.get().reduce((s, i) => s + Cart.line(i), 0); },
    ship(sub) { return sub === 0 || sub >= S.freeFrom ? 0 : S.deliveryFee; },
    badge(pop) { $$('[data-cart-count]').forEach(b => { const n = Cart.count(); b.textContent = n || ''; b.dataset.n = n; if (pop && n) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); const ic = b.closest('.iconbtn'); if (ic) { ic.classList.remove('bump'); void ic.offsetWidth; ic.classList.add('bump'); } } }); }
  };

  /* ---------- иконки ---------- */
  const I = {
    bag: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6.5a3 3 0 016 0V8"/></svg>',
    arrow: '<svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6h15M11 1l5 5-5 5"/></svg>',
    plus: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9 3v12M3 9h12"/></svg>',
    close: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    burger: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 8h16M4 16h16"/></svg>',
    check: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6.5l2.5 2.5L10 3.5"/></svg>',
    wa: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2a9.9 9.9 0 00-8.45 15.06L2 22l5.07-1.55A9.9 9.9 0 1012.04 2zm0 1.8a8.1 8.1 0 11-4.13 15.07l-.3-.18-3 .92.95-2.92-.2-.31A8.1 8.1 0 0112.04 3.8zM8.6 7.3c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5s1.07 2.9 1.22 3.1c.15.2 2.1 3.2 5.1 4.4 2.5 1 3 .8 3.55.75.55-.05 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35s-1.77-.87-2.04-.97c-.28-.1-.48-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.67-2.08-.18-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.2-.24-.58-.49-.5-.67-.5z"/></svg>'
  };

  /* ---------- шапка / футер ---------- */
  const nav = [
    ['Каталог', 'catalog.html'], ['Доставка', 'about.html#delivery'], ['О нас', 'about.html#about'], ['Контакты', 'about.html#contacts']
  ];
  const page = document.body.dataset.page;
  const quoted = name => /[«»]/.test(name) ? name : `«${name}»`;
  const waText = (p, size) => p
    ? `Здравствуйте! Хочу заказать ${quoted(p.name)}${size ? ', размер ' + size + ', ' + fmt(sizePrice(p, size)) : ', от ' + fmt(p.base)}.`
    : 'Здравствуйте! Хочу заказать букет в Salvia.';
  const wa = (t) => `https://wa.me/${S.wa}?text=${encodeURIComponent(t || waText())}`;

  function chrome() {
    const top = $('#site-top');
    if (top) top.innerHTML = `
      <div class="strip">Доставка <b>за 2 часа</b> · Фото до выезда · Бесплатно от ${fmt(S.freeFrom)}</div>
      <header class="hdr"><div class="wrap hdr__in">
        <a class="logo" href="index.html" aria-label="Salvia, на главную"><b>Salvia</b><span>цветочное ателье</span></a>
        <nav class="nav" aria-label="Основное">${nav.map(([t, h]) => `<a href="${h}" ${(page === 'catalog' && h === 'catalog.html') ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
        <div class="hdr__r">
          <a class="iconbtn" href="cart.html" aria-label="Корзина">${I.bag}<span class="badge" data-cart-count></span></a>
          <button class="iconbtn burger" aria-label="Открыть меню" aria-expanded="false" data-menu>${I.burger}</button>
        </div></div></header>
      <div class="menu" id="menu" aria-hidden="true">
        <div class="menu__top"><a class="logo" href="index.html"><b>Salvia</b></a><button class="iconbtn" aria-label="Закрыть меню" data-menu-close>${I.close}</button></div>
        <nav><a href="catalog.html">Каталог</a><a href="catalog.html?type=пионы">Пионы <em>и розы</em></a><a href="about.html#delivery">Доставка</a><a href="about.html#about">О нас</a><a href="about.html#contacts">Контакты</a><a href="cart.html">Корзина</a></nav>
        <div class="menu__foot"><span>Ежедневно 9:00–22:00</span><a href="${wa()}">Написать в WhatsApp</a></div>
      </div>`;
    const bot = $('#site-bottom');
    if (bot) bot.innerHTML = `
      <footer class="ftr"><div class="wrap">
        <div class="ftr__grid">
          <div><a class="logo" href="index.html"><b>Salvia</b></a><p class="ftr__big">Цветы, собранные руками. Алматы.</p></div>
          <div><h4>Магазин</h4><ul><li><a href="catalog.html">Каталог</a></li><li><a href="catalog.html?type=пионы">Пионы</a></li><li><a href="catalog.html?type=в коробке">В коробке</a></li><li><a href="catalog.html?type=клубника">Клубника в шоколаде</a></li></ul></div>
          <div><h4>Салон</h4><ul><li><a href="about.html#about">О нас</a></li><li><a href="about.html#delivery">Доставка и оплата</a></li><li><a href="about.html#faq">Вопросы</a></li><li><a href="cart.html">Корзина</a></li></ul></div>
          <div><h4>Связь</h4><ul><li><a href="${wa()}">WhatsApp</a></li><li><a href="tel:+77016572256">+7${NB}701${NB}657${NB}22${NB}56</a></li><li>Ежедневно 9:00–22:00</li></ul></div>
        </div>
        <div class="ftr__bot"><span>© 2026 Salvia · Сделано OY</span><span>Изображения созданы нейросетью</span></div>
      </div></footer>
      <a class="wa" href="${wa()}" aria-label="Написать в WhatsApp">${I.wa}<span>Написать в WhatsApp</span></a>
      <a class="orderbar" data-wa-order href="${wa()}">Заказать в WhatsApp</a>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>`;
    $$('[data-wa-order]').forEach(a => { a.href = wa(); });
    Cart.badge();
    const menu = $('#menu');
    const setMenu = o => { menu.classList.toggle('open', o); menu.setAttribute('aria-hidden', !o); $('[data-menu]').setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; };
    document.addEventListener('click', e => {
      if (e.target.closest('[data-menu]')) setMenu(true);
      else if (e.target.closest('[data-menu-close]') || e.target.closest('#menu a')) setMenu(false);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  let tt;
  function toast(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }

  /* ---------- reveal on scroll ---------- */
  let io;
  function reveal(root = document) {
    const els = $$('.rv:not(.in)', root);
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    io = io || new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(e => io.observe(e));
  }

  /* ---------- карточка товара ---------- */
  function card(p, d = 0, compact = false) {
    const tag = p.tag ? `<span class="card__tag ${p.tag === 'Новинка' ? 'card__tag--new' : p.tag === 'Grand' ? 'card__tag--grand' : ''}">${p.tag}</span>` : '';
    const order = `<a class="card__wa" href="${wa(waText(p))}" aria-label="Заказать ${esc(quoted(p.name))} в WhatsApp, от ${fmt(p.base)}">Заказать</a>`;
    if (compact) {
      return `<article class="card card--hit rv" style="--d:${d}s">
      <a class="card__img" href="product.html?id=${p.id}" tabindex="-1" aria-hidden="true"><img src="${p.img}" alt="" loading="lazy" width="864" height="1152"></a>
      <div class="card__hit">
        <a class="card__meta" href="product.html?id=${p.id}"><h3>${esc(p.name)}</h3><p class="price">от${NB}${fmt(p.base)}</p></a>
        ${order}
      </div>
    </article>`;
    }
    return `<article class="card rv" style="--d:${d}s">
      <div class="card__wrap"><a class="card__img" href="product.html?id=${p.id}" tabindex="-1" aria-hidden="true"><img src="${p.img}" alt="" loading="lazy" width="864" height="1152">${tag}</a>
      <button class="card__add" data-quick="${p.id}" aria-label="Добавить «${esc(p.name)}» в корзину">${I.plus}</button></div>
      <a class="card__meta" href="product.html?id=${p.id}"><h3>${esc(p.name)}</h3><p class="card__sub">${esc(p.sub)}</p><p class="price">от${NB}${fmt(p.base)}</p></a>
      ${order}
    </article>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-quick]'); if (!b) return;
    e.preventDefault();
    const p = byId(b.dataset.quick);
    Cart.add({ id: p.id, size: 'S', addons: [], card: '', qty: 1 });
    flyToCart(b);
    toast(`«${p.name}» добавлен в корзину`);
  });

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function flyToCart(from) {
    Cart.badge(true);
    if (reduce || !from) return;
    const cart = document.querySelector('.hdr a.iconbtn[href="cart.html"]');
    if (!cart) return;
    const a = from.getBoundingClientRect(), b = cart.getBoundingClientRect();
    const d = document.createElement('i');
    d.className = 'fly';
    d.style.cssText = `left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px;--dx:${b.left + b.width / 2 - (a.left + a.width / 2)}px;--dy:${b.top + b.height / 2 - (a.top + a.height / 2)}px`;
    document.body.appendChild(d);
    d.addEventListener('animationend', () => d.remove());
  }

  function tick(el) {
    if (!el || reduce) return;
    el.classList.remove('tick');
    void el.offsetWidth;
    el.classList.add('tick');
  }

  window.SL = { S, $, $$, fmt, esc, byId, sizePrice, addonById, plural, Cart, I, wa, waText, card, reveal, toast, NB, flyToCart, tick, reduce };
  chrome();
  window.addEventListener('storage', () => Cart.badge());
})();

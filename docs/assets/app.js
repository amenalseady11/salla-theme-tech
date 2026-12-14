/* Demo store behaviour for the preview pages: home, category, product, cart.
   Everything stays in the browser (localStorage). No real orders are placed. */
(function () {
  'use strict';
  var data = JSON.parse(document.getElementById('store-data').textContent);
  var PAGE = document.body.getAttribute('data-page');
  var KEY = 'salla-theme-demo:' + data.slug;
  var state = load();
  var params = new URLSearchParams(location.search);
  var filter = 'all', query = params.get('q') || '', sort = 'featured', maxPrice = Infinity, onSale = false;

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY)) || {};
      return { cart: s.cart || {}, wish: s.wish || [], opts: s.opts || {} };
    } catch (e) { return { cart: {}, wish: [], opts: {} }; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function money(n) { return n.toLocaleString('en-US') + ' ر.س'; }
  function byId(id) { return data.products.filter(function (p) { return p.id === id; })[0]; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function catName(id) { var c = data.cats.filter(function (x) { return x[0] === id; })[0]; return c ? c[1] : ''; }
  function isSale(p) { return p.old && p.old > p.price; }
  function off(p) { return Math.round((1 - p.price / p.old) * 100); }

  var HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>';

  /* ---------- product card ---------- */
  function card(p) {
    var wished = state.wish.indexOf(p.id) !== -1;
    var sale = isSale(p);
    var url = 'product.html?id=' + p.id;
    return '<article class="card">' +
      (p.badge ? '<span class="badge' + (sale ? ' badge--sale' : '') + '">' + esc(p.badge) + '</span>' : '') +
      '<button class="wish" type="button" data-wish="' + p.id + '" aria-pressed="' + wished + '" aria-label="أضف ' + esc(p.name) + ' إلى المفضلة">' + HEART + '</button>' +
      '<div class="card__mediawrap"><a class="card__media" href="' + url + '" tabindex="-1" aria-hidden="true"><img src="' + p.img + '" alt="" width="400" height="400" loading="lazy"></a>' +
      '<button class="card__quick" type="button" data-view="' + p.id + '" aria-label="عرض سريع: ' + esc(p.name) + '">عرض سريع</button></div>' +
      '<div class="card__body"><span class="card__cat">' + esc(catName(p.cat)) + '</span>' +
      '<h3 class="card__title"><a href="' + url + '">' + esc(p.name) + '</a></h3>' +
      '<p class="card__desc">' + esc(p.desc) + '</p>' +
      '<div class="price"><strong>' + money(p.price) + '</strong>' + (sale ? '<del>' + money(p.old) + '</del>' : '') + '</div></div>' +
      '<button class="btn card__add" type="button" data-add="' + p.id + '">أضف للسلة</button>' +
      '</article>';
  }

  /* ---------- listing (home + category) ---------- */
  function visible() {
    var q = query.trim();
    var list = data.products.filter(function (p) {
      var inCat = filter === 'all' || p.cat === filter;
      var hit = !q || (p.name + ' ' + p.desc + ' ' + catName(p.cat)).indexOf(q) !== -1;
      return inCat && hit && p.price <= maxPrice && (!onSale || isSale(p));
    });
    if (sort === 'low') list.sort(function (a, b) { return a.price - b.price; });
    if (sort === 'high') list.sort(function (a, b) { return b.price - a.price; });
    if (sort === 'sale') list.sort(function (a, b) { return (isSale(b) ? 1 : 0) - (isSale(a) ? 1 : 0); });
    return list;
  }

  function renderGrid() {
    var grid = $('#grid'); if (!grid) return;
    var list = visible();
    grid.innerHTML = list.length ? list.map(card).join('') :
      '<p class="empty">ما فيه منتجات تطابق اختيارك. جرّب كلمة ثانية أو امسح التصفية.</p>';
    var rc = $('#result-count'); if (rc) rc.textContent = list.length + ' منتج';
    if (PAGE === 'category') renderPlpState();
  }

  function setFilter(f) {
    filter = f;
    $all('[data-filter]').forEach(function (b) { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', b.getAttribute('data-filter') === filter); });
    $all('[data-cat-link]').forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('data-cat-link') === filter); });
    renderGrid();
  }

  function renderPlpState() {
    $('#plp-title').textContent = query ? 'نتائج البحث: ' + query : (filter === 'all' ? 'كل المنتجات' : catName(filter));
    var crumb = $('.crumbs [aria-current="page"]'); if (crumb) crumb.textContent = filter === 'all' ? 'المنتجات' : catName(filter);
    var chips = [];
    if (query) chips.push('<button type="button" class="chip" data-clear="q">بحث: ' + esc(query) + ' ✕</button>');
    if (filter !== 'all') chips.push('<button type="button" class="chip" data-clear="cat">' + esc(catName(filter)) + ' ✕</button>');
    if (onSale) chips.push('<button type="button" class="chip" data-clear="sale">العروض ✕</button>');
    if (maxPrice !== Infinity && maxPrice < +$('#price-max').max) chips.push('<button type="button" class="chip" data-clear="price">حتى ' + money(maxPrice) + ' ✕</button>');
    $('#active-filters').innerHTML = chips.join('');
    var url = new URL(location.href);
    url.searchParams.delete('cat'); url.searchParams.delete('q');
    if (filter !== 'all') url.searchParams.set('cat', filter);
    if (query) url.searchParams.set('q', query);
    history.replaceState(null, '', url.pathname + url.search);
    document.title = $('#plp-title').textContent + ' | ' + data.store;
  }

  function initCategory() {
    data.cats.forEach(function (c) {
      var n = data.products.filter(function (p) { return p.cat === c[0]; }).length;
      var el = $('[data-cat-count="' + c[0] + '"]'); if (el) el.textContent = n;
    });
    var cat = params.get('cat');
    if (cat && catName(cat)) filter = cat;
    var range = $('#price-max');
    range.addEventListener('input', function () { maxPrice = +this.value; $('#price-out').textContent = money(maxPrice); renderGrid(); });
    $('#on-sale').addEventListener('change', function () { onSale = this.checked; renderGrid(); });
    $('#reset-filters').addEventListener('click', function () {
      query = ''; onSale = false; $('#on-sale').checked = false; range.value = range.max; maxPrice = Infinity;
      $('#price-out').textContent = money(+range.max); $('#search').value = ''; setFilter('all');
    });
    $('#search').value = query;
    setFilter(filter);
  }

  /* ---------- product page ---------- */
  var current = null, pdpQty = 1, pdpOpt = null;
  function initProduct() {
    current = byId(params.get('id')) || data.products[0];
    var p = current, sale = isSale(p), opt = data.options[p.cat];
    var wished = state.wish.indexOf(p.id) !== -1;
    pdpOpt = opt ? opt[1][0] : null;
    document.title = p.name + ' | ' + data.store;
    $('#pdp-crumbs').innerHTML = '<a href="index.html">الرئيسية</a><span aria-hidden="true">/</span><a href="category.html?cat=' + p.cat + '">' + esc(catName(p.cat)) + '</a><span aria-hidden="true">/</span><span aria-current="page">' + esc(p.name) + '</span>';
    var views = ['center', '30% 30%', '70% 70%'];
    $('#pdp').innerHTML =
      '<div class="pdp__layout"><div class="gallery">' +
        '<div class="gallery__main">' + (p.badge ? '<span class="badge' + (sale ? ' badge--sale' : '') + '">' + esc(p.badge) + '</span>' : '') +
        '<img id="pdp-img" src="' + p.img + '" alt="' + esc(p.name) + '" width="400" height="400"></div>' +
        '<div class="gallery__thumbs" role="group" aria-label="صور المنتج">' + views.map(function (v, i) {
          return '<button type="button" data-zoom="' + v + '" aria-pressed="' + (i === 0) + '" aria-label="الصورة ' + (i + 1) + '"><img src="' + p.img + '" alt="" style="object-position:' + v + ';transform:scale(' + (i ? 1.8 : 1) + ')" width="80" height="80"></button>';
        }).join('') + '</div></div>' +
      '<div class="pdp__info"><a class="card__cat" href="category.html?cat=' + p.cat + '">' + esc(catName(p.cat)) + '</a>' +
        '<h1>' + esc(p.name) + '</h1>' +
        '<div class="rating"><span class="stars" aria-hidden="true">★★★★★</span><span>4.9 من ' + data.reviews.length + ' تقييمات</span></div>' +
        '<div class="price price--lg"><strong>' + money(p.price) + '</strong>' + (sale ? '<del>' + money(p.old) + '</del><span class="save">وفّر ' + off(p) + '٪</span>' : '') + '</div>' +
        '<p class="pdp__desc">' + esc(p.desc) + '</p>' +
        (opt ? '<fieldset class="opts"><legend>' + esc(opt[0]) + ': <strong id="opt-val">' + esc(pdpOpt) + '</strong></legend><div>' + opt[1].map(function (v, i) {
          return '<button type="button" class="opt" data-opt="' + esc(v) + '" aria-pressed="' + (i === 0) + '">' + esc(v) + '</button>';
        }).join('') + '</div></fieldset>' : '') +
        '<div class="buy"><div class="qty"><button type="button" id="pdp-plus" aria-label="زيادة الكمية">+</button><span id="pdp-qty" aria-live="polite">1</span><button type="button" id="pdp-minus" aria-label="إنقاص الكمية">−</button></div>' +
        '<button class="btn" type="button" id="pdp-add">أضف للسلة</button>' +
        '<button class="wish wish--inline" type="button" data-wish="' + p.id + '" aria-pressed="' + wished + '" aria-label="أضف إلى المفضلة">' + HEART + '</button></div>' +
        '<button class="btn btn--ghost btn--block" type="button" id="pdp-buy">اشترِ الآن</button>' +
        '<ul class="perks"><li>شحن خلال 1 إلى 3 أيام عمل</li><li>' + (data.freeShip ? 'شحن مجاني فوق ' + money(data.freeShip) : '') + '</li><li>استرجاع خلال ' + esc(data.returns) + '</li><li>دفع آمن بمدى وApple Pay</li></ul>' +
      '</div></div>';
    $('#panel-desc').innerHTML = '<p>' + esc(p.desc) + '.</p><p>هذا نص وصف تجريبي. في المتجر الحقيقي يظهر هنا وصف المنتج الذي تكتبه من لوحة تحكم سلة، مع الصور والمواصفات.</p>';
    $('#panel-ship').innerHTML = '<ul><li>الشحن لكل مدن المملكة خلال 1 إلى 3 أيام عمل.</li><li>رسوم الشحن ' + money(data.shipFee) + '، ومجاني للطلبات فوق ' + money(data.freeShip) + '.</li><li>الاسترجاع خلال ' + esc(data.returns) + ' من الاستلام.</li></ul>';
    $('#panel-rev').innerHTML = '<div class="reviews">' + data.reviews.map(function (r) {
      return '<figure class="review" style="margin:0"><div class="stars" aria-label="5 من 5">★★★★★</div><blockquote style="margin:0"><p>' + esc(r[1]) + '</p></blockquote><figcaption><cite>' + esc(r[0]) + '</cite></figcaption></figure>';
    }).join('') + '</div>';
    var related = data.products.filter(function (x) { return x.cat === p.cat && x.id !== p.id; })
      .concat(data.products.filter(function (x) { return x.cat !== p.cat; })).slice(0, 4);
    $('#related').innerHTML = related.map(card).join('');
    $('#sb-name').textContent = p.name; $('#sb-price').textContent = money(p.price);
    var bar = $('#sticky-buy'), anchor = $('#pdp-add');
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { bar.hidden = es[0].isIntersecting || es[0].boundingClientRect.top > 0; }).observe(anchor);
    $all('.ptabs [role=tab]').forEach(function (tab, i, tabs) {
      tab.addEventListener('click', function () { selectTab(tab); });
      tab.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; if (!d) return;
        var n = tabs[(i + d + tabs.length) % tabs.length]; selectTab(n); n.focus();
      });
    });
  }
  function selectTab(tab) {
    $all('.ptabs [role=tab]').forEach(function (t) {
      var on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  }

  /* ---------- cart ---------- */
  function lineKey(id, opt) { return opt ? id + '|' + opt : id; }
  function splitKey(k) { var i = k.indexOf('|'); return i === -1 ? [k, null] : [k.slice(0, i), k.slice(i + 1)]; }
  function lines() { return Object.keys(state.cart).filter(function (k) { return byId(splitKey(k)[0]); }); }
  function cartCount() { return lines().reduce(function (n, k) { return n + state.cart[k]; }, 0); }
  function cartTotal() { return lines().reduce(function (n, k) { return n + byId(splitKey(k)[0]).price * state.cart[k]; }, 0); }

  function qtyCtl(k, q) {
    return '<div class="qty"><button type="button" data-inc="' + esc(k) + '" aria-label="زيادة الكمية">+</button><span aria-live="polite">' + q + '</span>' +
      '<button type="button" data-dec="' + esc(k) + '" aria-label="إنقاص الكمية">−</button></div>';
  }
  function optLine(k) { var o = splitKey(k)[1]; return o ? '<div class="muted">' + esc(o) + '</div>' : ''; }

  function renderCart() {
    var ks = lines();
    $('#cart-items').innerHTML = ks.length ? ks.map(function (k) {
      var p = byId(splitKey(k)[0]), q = state.cart[k];
      return '<div class="cart-item"><img src="' + p.img + '" alt="" width="72" height="72">' +
        '<div><h3><a href="product.html?id=' + p.id + '">' + esc(p.name) + '</a></h3>' + optLine(k) + '<div class="muted">' + money(p.price) + '</div>' + qtyCtl(k, q) + '</div>' +
        '<div style="text-align:end"><strong>' + money(p.price * q) + '</strong><br><button class="remove" type="button" data-remove="' + esc(k) + '">حذف</button></div></div>';
    }).join('') : '<p class="cart-empty">سلتك فاضية. أضف منتجًا وارجع هنا.</p>';
    $('#cart-total').textContent = money(cartTotal());
    $all('[data-cart-count]').forEach(function (el) { var n = cartCount(); el.textContent = n; el.setAttribute('data-n', n); });
    if (PAGE === 'cart') renderCartPage();
  }

  function renderCartPage() {
    var ks = lines(), sub = cartTotal();
    var free = sub >= data.freeShip, ship = !ks.length ? 0 : free ? 0 : data.shipFee;
    $('#cart-lines').innerHTML = ks.length ? '<ul class="lines">' + ks.map(function (k) {
      var p = byId(splitKey(k)[0]), q = state.cart[k];
      return '<li class="line"><a href="product.html?id=' + p.id + '" class="line__img"><img src="' + p.img + '" alt="" width="110" height="110"></a>' +
        '<div class="line__info"><span class="card__cat">' + esc(catName(p.cat)) + '</span><h3><a href="product.html?id=' + p.id + '">' + esc(p.name) + '</a></h3>' + optLine(k) +
        '<div class="price"><strong>' + money(p.price) + '</strong>' + (isSale(p) ? '<del>' + money(p.old) + '</del>' : '') + '</div>' + qtyCtl(k, q) + '</div>' +
        '<div class="line__end"><strong>' + money(p.price * q) + '</strong><button class="remove" type="button" data-remove="' + esc(k) + '">حذف</button></div></li>';
    }).join('') + '</ul>' :
      '<div class="cart-empty cart-empty--page"><p>سلتك فاضية حاليًا.</p><a class="btn" href="category.html">تصفح المنتجات</a></div>';
    $('#sum-sub').textContent = money(sub);
    $('#sum-ship').textContent = !ks.length ? '—' : free ? 'مجاني' : money(ship);
    $('#sum-total').textContent = money(sub + ship);
    $('#checkout').disabled = !ks.length;
    var left = data.freeShip - sub;
    $('#ship-text').textContent = !ks.length ? 'الشحن مجاني للطلبات فوق ' + money(data.freeShip) :
      left > 0 ? 'باقي ' + money(left) + ' وتحصل على شحن مجاني' : 'طلبك وصل للشحن المجاني';
    $('#ship-bar').style.width = Math.min(100, sub / data.freeShip * 100) + '%';
    var inCart = ks.map(function (k) { return splitKey(k)[0]; });
    $('#upsell').innerHTML = data.products.filter(function (p) { return inCart.indexOf(p.id) === -1; }).slice(0, 4).map(card).join('');
  }

  function add(id, qty, opt) {
    var p = byId(id); if (!p) return;
    if (opt === undefined) { var o = data.options[p.cat]; opt = o ? o[1][0] : null; }
    var k = lineKey(id, opt);
    state.cart[k] = (state.cart[k] || 0) + (qty || 1);
    save(); renderCart();
    toast('تمت إضافة ' + p.name + ' إلى السلة');
  }

  function renderWishCount() {
    $all('[data-wish-count]').forEach(function (el) { el.textContent = state.wish.length; el.setAttribute('data-n', state.wish.length); });
  }

  /* ---------- panels ---------- */
  var lastFocus = null;
  function open(el) {
    lastFocus = document.activeElement;
    el.classList.add('is-open'); el.removeAttribute('inert');
    $('#overlay').classList.add('is-open');
    document.body.style.overflow = 'hidden';
    var f = el.querySelector('button, a, input'); if (f) f.focus();
  }
  function closeAll() {
    $all('.drawer.is-open, .modal.is-open').forEach(function (el) { el.classList.remove('is-open'); el.setAttribute('inert', ''); });
    $('#overlay').classList.remove('is-open');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  var viewQty = 1, viewId = null;
  function quickView(id) {
    var p = byId(id); if (!p) return;
    viewId = id; viewQty = 1;
    $('#qv-img').src = p.img;
    $('#qv-cat').textContent = catName(p.cat);
    $('#qv-title').textContent = p.name;
    $('#qv-desc').textContent = p.desc;
    $('#qv-price').innerHTML = '<strong>' + money(p.price) + '</strong>' + (isSale(p) ? '<del>' + money(p.old) + '</del>' : '');
    $('#qv-qty').textContent = viewQty;
    $('#qv-more').href = 'product.html?id=' + p.id;
    open($('#quickview'));
  }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-add],[data-view],[data-wish],[data-inc],[data-dec],[data-remove],[data-filter],[data-open],[data-close],[data-clear],[data-zoom],[data-opt],#overlay,#qv-plus,#qv-minus,#qv-add,#checkout,#pdp-plus,#pdp-minus,#pdp-add,#pdp-buy,#sb-add,[data-toast]');
    if (!t) return;
    if (t.hasAttribute('data-add')) add(t.getAttribute('data-add'));
    else if (t.hasAttribute('data-view')) { e.preventDefault(); quickView(t.getAttribute('data-view')); }
    else if (t.hasAttribute('data-wish')) {
      var id = t.getAttribute('data-wish'), i = state.wish.indexOf(id);
      if (i === -1) { state.wish.push(id); toast('أضفنا المنتج إلى المفضلة'); } else { state.wish.splice(i, 1); toast('شلنا المنتج من المفضلة'); }
      $all('[data-wish="' + id + '"]').forEach(function (b) { b.setAttribute('aria-pressed', i === -1); });
      save(); renderWishCount();
    }
    else if (t.hasAttribute('data-inc')) { state.cart[t.getAttribute('data-inc')]++; save(); renderCart(); }
    else if (t.hasAttribute('data-dec')) { var d = t.getAttribute('data-dec'); if (--state.cart[d] <= 0) delete state.cart[d]; save(); renderCart(); }
    else if (t.hasAttribute('data-remove')) { delete state.cart[t.getAttribute('data-remove')]; save(); renderCart(); }
    else if (t.hasAttribute('data-filter')) {
      e.preventDefault(); setFilter(t.getAttribute('data-filter'));
      if (t.closest('.drawer')) closeAll();
      if (PAGE === 'home' && !t.classList.contains('tab')) $('#products').scrollIntoView();
    }
    else if (t.hasAttribute('data-clear')) {
      var c = t.getAttribute('data-clear');
      if (c === 'q') { query = ''; $('#search').value = ''; }
      if (c === 'sale') { onSale = false; $('#on-sale').checked = false; }
      if (c === 'price') { var r = $('#price-max'); r.value = r.max; maxPrice = Infinity; $('#price-out').textContent = money(+r.max); }
      if (c === 'cat') { setFilter('all'); return; }
      renderGrid();
    }
    else if (t.hasAttribute('data-zoom')) {
      var img = $('#pdp-img'), v = t.getAttribute('data-zoom');
      img.style.objectPosition = v; img.style.transform = v === 'center' ? '' : 'scale(1.8)';
      $all('[data-zoom]').forEach(function (b) { b.setAttribute('aria-pressed', b === t); });
    }
    else if (t.hasAttribute('data-opt')) {
      pdpOpt = t.getAttribute('data-opt'); $('#opt-val').textContent = pdpOpt;
      $all('[data-opt]').forEach(function (b) { b.setAttribute('aria-pressed', b === t); });
    }
    else if (t.hasAttribute('data-open')) { var el = document.getElementById(t.getAttribute('data-open')); if (el) open(el); }
    else if (t.hasAttribute('data-close') || t.id === 'overlay') closeAll();
    else if (t.id === 'qv-plus') { viewQty++; $('#qv-qty').textContent = viewQty; }
    else if (t.id === 'qv-minus') { viewQty = Math.max(1, viewQty - 1); $('#qv-qty').textContent = viewQty; }
    else if (t.id === 'qv-add') { add(viewId, viewQty); closeAll(); }
    else if (t.id === 'pdp-plus') { pdpQty++; $('#pdp-qty').textContent = pdpQty; }
    else if (t.id === 'pdp-minus') { pdpQty = Math.max(1, pdpQty - 1); $('#pdp-qty').textContent = pdpQty; }
    else if (t.id === 'pdp-add' || t.id === 'sb-add') add(current.id, pdpQty, pdpOpt);
    else if (t.id === 'pdp-buy') { add(current.id, pdpQty, pdpOpt); location.href = 'cart.html'; }
    else if (t.id === 'checkout') toast('هذا عرض تجريبي للقالب، والدفع يتم من سلة في المتجر الحقيقي');
    else if (t.hasAttribute('data-toast')) { e.preventDefault(); toast(t.getAttribute('data-toast')); }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });

  $('#search-toggle').addEventListener('click', function () {
    var bar = $('#searchbar'); bar.hidden = !bar.hidden;
    this.setAttribute('aria-expanded', !bar.hidden);
    if (!bar.hidden) $('#search').focus();
  });
  if (PAGE === 'home' || PAGE === 'category') {
    $('#search').addEventListener('input', function () { query = this.value; renderGrid(); });
    $('#search').form.addEventListener('submit', function (e) {
      e.preventDefault(); query = $('#search').value;
      renderGrid(); if (PAGE === 'home') $('#products').scrollIntoView();
    });
  }
  var sortEl = $('#sort'); if (sortEl) sortEl.addEventListener('change', function () { sort = this.value; renderGrid(); });
  var coupon = $('#coupon'); if (coupon) coupon.addEventListener('submit', function (e) { e.preventDefault(); toast('أكواد الخصم تنشئها من لوحة سلة، وتشتغل في المتجر الحقيقي'); });

  $all('.drawer, .modal').forEach(function (el) { el.setAttribute('inert', ''); });
  if (PAGE === 'category') initCategory(); else renderGrid();
  if (PAGE === 'product') initProduct();
  renderCart(); renderWishCount();
  $('#year').textContent = new Date().getFullYear();
})();

/* Demo store behaviour: product grid, filters, quick view, wishlist and cart.
   Everything stays in the browser (localStorage). No real orders are placed. */
(function () {
  'use strict';
  var data = JSON.parse(document.getElementById('store-data').textContent);
  var KEY = 'salla-theme-demo:' + data.slug;
  var state = load();
  var filter = 'all';
  var query = '';
  var sort = 'featured';

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { cart: {}, wish: [] }; }
    catch (e) { return { cart: {}, wish: [] }; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function money(n) { return n.toLocaleString('en-US') + ' ر.س'; }
  function byId(id) { return data.products.filter(function (p) { return p.id === id; })[0]; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function catName(id) { var c = data.cats.filter(function (x) { return x[0] === id; })[0]; return c ? c[1] : ''; }

  var HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>';

  /* ---------- grid ---------- */
  function visible() {
    var list = data.products.filter(function (p) {
      var inCat = filter === 'all' || p.cat === filter;
      var q = query.trim();
      var hit = !q || (p.name + ' ' + p.desc + ' ' + catName(p.cat)).indexOf(q) !== -1;
      return inCat && hit;
    });
    if (sort === 'low') list.sort(function (a, b) { return a.price - b.price; });
    if (sort === 'high') list.sort(function (a, b) { return b.price - a.price; });
    return list;
  }

  function card(p) {
    var wished = state.wish.indexOf(p.id) !== -1;
    var sale = p.old && p.old > p.price;
    return '<article class="card">' +
      (p.badge ? '<span class="badge' + (sale ? ' badge--sale' : '') + '">' + esc(p.badge) + '</span>' : '') +
      '<button class="wish" type="button" data-wish="' + p.id + '" aria-pressed="' + wished + '" aria-label="أضف ' + esc(p.name) + ' إلى المفضلة">' + HEART + '</button>' +
      '<button class="card__media" type="button" data-view="' + p.id + '" aria-label="عرض سريع: ' + esc(p.name) + '">' +
      '<img src="' + p.img + '" alt="" width="400" height="400" loading="lazy"></button>' +
      '<div class="card__body"><span class="card__cat">' + esc(catName(p.cat)) + '</span>' +
      '<h3 class="card__title"><a href="#" data-view="' + p.id + '">' + esc(p.name) + '</a></h3>' +
      '<p class="card__desc">' + esc(p.desc) + '</p>' +
      '<div class="price"><strong>' + money(p.price) + '</strong>' + (sale ? '<del>' + money(p.old) + '</del>' : '') + '</div></div>' +
      '<button class="btn card__add" type="button" data-add="' + p.id + '">أضف للسلة</button>' +
      '</article>';
  }

  function renderGrid() {
    var list = visible();
    $('#grid').innerHTML = list.length ? list.map(card).join('') :
      '<p class="empty">ما فيه منتجات تطابق بحثك. جرّب كلمة ثانية أو اختر كل الأقسام.</p>';
    $('#result-count').textContent = list.length + ' منتج';
  }

  /* ---------- cart ---------- */
  function cartCount() { return Object.keys(state.cart).reduce(function (n, id) { return n + state.cart[id]; }, 0); }
  function cartTotal() { return Object.keys(state.cart).reduce(function (n, id) { var p = byId(id); return p ? n + p.price * state.cart[id] : n; }, 0); }

  function renderCart() {
    var ids = Object.keys(state.cart).filter(function (id) { return byId(id); });
    var body = $('#cart-items');
    body.innerHTML = ids.length ? ids.map(function (id) {
      var p = byId(id), q = state.cart[id];
      return '<div class="cart-item"><img src="' + p.img + '" alt="" width="72" height="72">' +
        '<div><h3>' + esc(p.name) + '</h3><div class="muted">' + money(p.price) + '</div>' +
        '<div class="qty"><button type="button" data-inc="' + id + '" aria-label="زيادة الكمية">+</button><span aria-live="polite">' + q + '</span>' +
        '<button type="button" data-dec="' + id + '" aria-label="إنقاص الكمية">−</button></div></div>' +
        '<div style="text-align:end"><strong>' + money(p.price * q) + '</strong><br><button class="remove" type="button" data-remove="' + id + '">حذف</button></div></div>';
    }).join('') : '<p class="cart-empty">سلتك فاضية. أضف منتجًا وارجع هنا.</p>';
    $('#cart-total').textContent = money(cartTotal());
    $all('[data-cart-count]').forEach(function (el) { var n = cartCount(); el.textContent = n; el.setAttribute('data-n', n); });
    $('#checkout').disabled = !ids.length;
  }

  function add(id, qty) {
    state.cart[id] = (state.cart[id] || 0) + (qty || 1);
    save(); renderCart();
    toast('تمت إضافة ' + byId(id).name + ' إلى السلة');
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
    var sale = p.old && p.old > p.price;
    $('#qv-img').src = p.img;
    $('#qv-cat').textContent = catName(p.cat);
    $('#qv-title').textContent = p.name;
    $('#qv-desc').textContent = p.desc;
    $('#qv-price').innerHTML = '<strong>' + money(p.price) + '</strong>' + (sale ? '<del>' + money(p.old) + '</del>' : '');
    $('#qv-qty').textContent = viewQty;
    open($('#quickview'));
  }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-add],[data-view],[data-wish],[data-inc],[data-dec],[data-remove],[data-filter],[data-open],[data-close],#overlay,#qv-plus,#qv-minus,#qv-add,#checkout,[data-toast]');
    if (!t) return;
    if (t.hasAttribute('data-add')) add(t.getAttribute('data-add'));
    else if (t.hasAttribute('data-view')) { e.preventDefault(); quickView(t.getAttribute('data-view')); }
    else if (t.hasAttribute('data-wish')) {
      var id = t.getAttribute('data-wish'), i = state.wish.indexOf(id);
      if (i === -1) { state.wish.push(id); toast('أضفنا المنتج إلى المفضلة'); } else { state.wish.splice(i, 1); toast('شلنا المنتج من المفضلة'); }
      t.setAttribute('aria-pressed', i === -1); save(); renderWishCount();
    }
    else if (t.hasAttribute('data-inc')) { state.cart[t.getAttribute('data-inc')]++; save(); renderCart(); }
    else if (t.hasAttribute('data-dec')) { var d = t.getAttribute('data-dec'); if (--state.cart[d] <= 0) delete state.cart[d]; save(); renderCart(); }
    else if (t.hasAttribute('data-remove')) { delete state.cart[t.getAttribute('data-remove')]; save(); renderCart(); }
    else if (t.hasAttribute('data-filter')) {
      e.preventDefault();
      filter = t.getAttribute('data-filter');
      $all('.tab').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter') === filter); });
      $all('.nav a').forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('data-filter') === filter); });
      renderGrid();
      if (t.closest('.drawer')) closeAll();
      if (!t.classList.contains('tab')) $('#products').scrollIntoView();
    }
    else if (t.hasAttribute('data-open')) { var el = document.getElementById(t.getAttribute('data-open')); if (el) open(el); }
    else if (t.hasAttribute('data-close') || t.id === 'overlay') closeAll();
    else if (t.id === 'qv-plus') { viewQty++; $('#qv-qty').textContent = viewQty; }
    else if (t.id === 'qv-minus') { viewQty = Math.max(1, viewQty - 1); $('#qv-qty').textContent = viewQty; }
    else if (t.id === 'qv-add') { add(viewId, viewQty); closeAll(); }
    else if (t.id === 'checkout') toast('هذا عرض تجريبي للقالب، الدفع يتم من سلة في المتجر الحقيقي');
    else if (t.hasAttribute('data-toast')) { e.preventDefault(); toast(t.getAttribute('data-toast')); }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });

  $('#search-toggle').addEventListener('click', function () {
    var bar = $('#searchbar'); bar.hidden = !bar.hidden;
    this.setAttribute('aria-expanded', !bar.hidden);
    if (!bar.hidden) $('#search').focus();
  });
  $('#search').addEventListener('input', function () { query = this.value; renderGrid(); });
  $('#search').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#products').scrollIntoView(); });
  $('#sort').addEventListener('change', function () { sort = this.value; renderGrid(); });

  $all('.drawer, .modal').forEach(function (el) { el.setAttribute('inert', ''); });
  renderGrid(); renderCart(); renderWishCount();
  $('#year').textContent = new Date().getFullYear();
})();

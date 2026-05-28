/* =========================================
   ARKADE — Frontend App Logic
   ========================================= */

// ── STATE ──
const state = {
  user: null,
  cart: JSON.parse(localStorage.getItem('arkade_cart') || '[]'),
  products: [],
  categories: [],
  currentProduct: null,
  currentPage: 'home',
  filters: { category: 'All', search: '', sort: 'id', order: 'ASC' },
};

// ── API ──
const api = {
  async get(url) {
    const r = await fetch(url); return r.json();
  },
  async post(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.json();
  },
};

// ── UTILS ──
const $ = id => document.getElementById(id);
const fmt = n => `$${parseFloat(n).toFixed(2)}`;

let toastTimer;
function showToast(msg, type = '') {
  const t = $('toast');
  t.textContent = msg; t.className = `toast ${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = 'toast'; }, 3200);
}

function saveCart() {
  localStorage.setItem('arkade_cart', JSON.stringify(state.cart));
}

function cartTotal() {
  return state.cart.reduce((s, i) => s + i.price * i.qty, 0);
}

// ── NAVIGATION ──
function navigate(page, data = null) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const el = $(`page-${page}`);
  if (!el) return;
  el.classList.add('active');
  state.currentPage = page;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (page === 'product' && data) renderProductDetail(data);
  if (page === 'cart') renderCart();
  if (page === 'orders') loadOrders();
}

// Delegated nav click handler
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-page]');
  if (btn) { navigate(btn.dataset.page); closeMobileNav(); }
});

// ── HEADER SCROLL ──
window.addEventListener('scroll', () => {
  $('site-header').classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

// ── MOBILE NAV ──
$('nav-toggle').addEventListener('click', () => {
  $('mobile-nav').classList.toggle('open');
});
function closeMobileNav() { $('mobile-nav').classList.remove('open'); }

// ── AUTH ──
async function checkAuth() {
  const data = await api.get('/api/auth/me');
  state.user = data.user;
  updateAuthUI();
}

function updateAuthUI() {
  const btn = $('auth-btn');
  const mBtn = $('mobile-auth-btn');
  if (state.user) {
    btn.textContent = state.user.name.split(' ')[0];
    btn.onclick = () => { logout(); };
    mBtn.textContent = `Sign Out (${state.user.name.split(' ')[0]})`;
    mBtn.onclick = () => { logout(); closeMobileNav(); };
  } else {
    btn.textContent = 'Sign In';
    btn.onclick = () => openAuthModal('login');
    mBtn.textContent = 'Sign In';
    mBtn.onclick = () => { openAuthModal('login'); closeMobileNav(); };
  }
}

async function logout() {
  await api.post('/api/auth/logout', {});
  state.user = null; updateAuthUI();
  showToast('Signed out successfully');
  navigate('home');
}

// ── AUTH MODAL ──
function openAuthModal(tab = 'login') {
  $('auth-modal').classList.add('open');
  switchTab(tab);
}
function closeAuthModal() { $('auth-modal').classList.remove('open'); }

$('modal-close').addEventListener('click', closeAuthModal);
$('auth-modal').addEventListener('click', e => { if (e.target === $('auth-modal')) closeAuthModal(); });

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.toggle('active', c.id === `tab-${tab}`));
}

$('login-submit').addEventListener('click', async () => {
  $('login-error').textContent = '';
  const email = $('login-email').value.trim();
  const password = $('login-password').value;
  if (!email || !password) { $('login-error').textContent = 'Please fill in all fields.'; return; }
  const data = await api.post('/api/auth/login', { email, password });
  if (data.error) { $('login-error').textContent = data.error; return; }
  state.user = data.user; updateAuthUI(); closeAuthModal();
  showToast(`Welcome back, ${data.user.name.split(' ')[0]}! 👋`, 'success');
});

$('reg-submit').addEventListener('click', async () => {
  $('reg-error').textContent = '';
  const name = $('reg-name').value.trim();
  const email = $('reg-email').value.trim();
  const password = $('reg-password').value;
  if (!name || !email || !password) { $('reg-error').textContent = 'Please fill in all fields.'; return; }
  const data = await api.post('/api/auth/register', { name, email, password });
  if (data.errors) { $('reg-error').textContent = data.errors[0].msg; return; }
  if (data.error) { $('reg-error').textContent = data.error; return; }
  state.user = data.user; updateAuthUI(); closeAuthModal();
  showToast(`Account created! Welcome, ${data.user.name.split(' ')[0]}! 🎉`, 'success');
});

// ── PRODUCTS ──
async function loadProducts() {
  const { category, search, sort, order } = state.filters;
  const params = new URLSearchParams({ sort, order });
  if (category !== 'All') params.set('category', category);
  if (search) params.set('search', search);

  const data = await api.get(`/api/products?${params}`);
  state.products = data.products;
  renderProducts();

  // Populate categories first time
  if (state.categories.length === 0) {
    state.categories = data.categories;
    renderCategories();
  }
}

function renderCategories() {
  const bar = $('category-bar');
  bar.innerHTML = '';
  ['All', ...state.categories].forEach(cat => {
    const btn = document.createElement('button');
    btn.className = `cat-btn${cat === state.filters.category ? ' active' : ''}`;
    btn.dataset.cat = cat;
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      state.filters.category = cat;
      document.querySelectorAll('.cat-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === cat));
      loadProducts();
    });
    bar.appendChild(btn);
  });
}

function renderProducts() {
  const grid = $('product-grid');
  if (!state.products.length) {
    grid.innerHTML = `<p class="loading-spinner">No products found.</p>`;
    return;
  }
  grid.innerHTML = state.products.map((p, i) => `
    <article class="product-card" data-id="${p.id}" style="animation-delay:${i * 0.05}s">
      <div class="product-img-wrap">
        <img class="product-img" src="${p.image}" alt="${p.name}" loading="lazy" />
        ${p.badge ? `<span class="product-badge ${p.badge.toLowerCase()}">${p.badge}</span>` : ''}
      </div>
      <div class="product-info">
        <p class="product-category">${p.category}</p>
        <h3 class="product-name">${p.name}</h3>
        <div class="product-footer">
          <span class="product-price">${fmt(p.price)}</span>
          <button class="add-to-cart-btn" data-id="${p.id}" aria-label="Add to cart">+</button>
        </div>
      </div>
    </article>
  `).join('');

  // Card clicks → product detail
  grid.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', async e => {
      if (e.target.closest('.add-to-cart-btn')) return;
      const product = state.products.find(p => p.id == card.dataset.id);
      navigate('product', product);
    });
  });

  // Quick add to cart
  grid.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const product = state.products.find(p => p.id == btn.dataset.id);
      addToCart(product, 1);
    });
  });
}

// ── PRODUCT DETAIL ──
function renderProductDetail(product) {
  state.currentProduct = product;
  const el = $('product-detail-content');
  el.innerHTML = `
    <div class="product-detail">
      <div class="detail-img-wrap">
        <img class="detail-img" src="${product.image}" alt="${product.name}" />
      </div>
      <div class="detail-info">
        ${product.badge ? `<span class="detail-badge">${product.badge}</span>` : ''}
        <p class="detail-category">${product.category}</p>
        <h1 class="detail-name">${product.name}</h1>
        <p class="detail-price">${fmt(product.price)}</p>
        <p class="detail-desc">${product.description}</p>
        ${product.stock > 0
          ? `<p class="detail-stock">In Stock — ${product.stock} remaining</p>`
          : `<p class="detail-stock" style="color:var(--red)">Out of Stock</p>`}
        <div class="qty-row">
          <div class="qty-control">
            <button class="qty-btn" id="qty-minus">−</button>
            <input class="qty-input" type="number" id="qty-input" value="1" min="1" max="${product.stock}" />
            <button class="qty-btn" id="qty-plus">+</button>
          </div>
        </div>
        <button class="btn-primary" id="detail-add-btn" ${product.stock === 0 ? 'disabled style="opacity:.5"' : ''}>
          Add to Cart — ${fmt(product.price)}
        </button>
      </div>
    </div>
  `;

  const qtyInput = $('qty-input');
  $('qty-minus').addEventListener('click', () => { if (qtyInput.value > 1) qtyInput.value--; updateDetailPrice(); });
  $('qty-plus').addEventListener('click', () => { if (qtyInput.value < product.stock) qtyInput.value++; updateDetailPrice(); });
  qtyInput.addEventListener('input', updateDetailPrice);

  function updateDetailPrice() {
    $('detail-add-btn').textContent = `Add to Cart — ${fmt(product.price * qtyInput.value)}`;
  }

  $('detail-add-btn').addEventListener('click', () => {
    addToCart(product, parseInt(qtyInput.value));
  });

  $('back-btn').addEventListener('click', () => navigate('home'));
}

// ── CART LOGIC ──
function addToCart(product, qty = 1) {
  const existing = state.cart.find(i => i.id === product.id);
  if (existing) {
    existing.qty = Math.min(existing.qty + qty, product.stock);
  } else {
    state.cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, qty, stock: product.stock });
  }
  saveCart(); updateCartCount(); showToast(`${product.name} added to cart ✓`, 'success');
}

function updateCartCount() {
  const count = state.cart.reduce((s, i) => s + i.qty, 0);
  const el = $('cart-count');
  el.textContent = count;
  el.classList.add('bump');
  setTimeout(() => el.classList.remove('bump'), 300);
}

$('cart-btn').addEventListener('click', () => navigate('cart'));
$('hero-shop-btn').addEventListener('click', () => {
  document.querySelector('.products-section').scrollIntoView({ behavior: 'smooth' });
});

function renderCart() {
  const list = $('cart-items-list');
  const summaryRows = $('summary-rows');
  const totalEl = $('summary-total-price');
  $('checkout-section').style.display = 'none';
  $('checkout-btn').style.display = '';

  if (!state.cart.length) {
    list.innerHTML = `
      <div class="empty-cart">
        <p>Your cart is empty.</p>
        <button class="btn-primary" data-page="home">Continue Shopping</button>
      </div>`;
    summaryRows.innerHTML = '';
    totalEl.textContent = '$0.00';
    return;
  }

  list.innerHTML = state.cart.map((item, idx) => `
    <div class="cart-item" data-idx="${idx}">
      <img class="cart-item-img" src="${item.image}" alt="${item.name}" />
      <div>
        <p class="cart-item-name">${item.name}</p>
        <p class="cart-item-price">${fmt(item.price)} each</p>
        <div class="cart-qty-row">
          <button class="cart-qty-btn" data-action="dec" data-idx="${idx}">−</button>
          <span class="cart-qty-num">${item.qty}</span>
          <button class="cart-qty-btn" data-action="inc" data-idx="${idx}">+</button>
        </div>
      </div>
      <div>
        <p style="font-weight:500;font-size:15px;">${fmt(item.price * item.qty)}</p>
        <button class="cart-remove" data-action="remove" data-idx="${idx}" title="Remove">×</button>
      </div>
    </div>
  `).join('');

  summaryRows.innerHTML = state.cart.map(i =>
    `<div class="summary-row"><span>${i.name} ×${i.qty}</span><span>${fmt(i.price * i.qty)}</span></div>`
  ).join('');

  const total = cartTotal();
  totalEl.textContent = fmt(total + (total > 0 ? 9.99 : 0));
  summaryRows.innerHTML += `<div class="summary-row"><span>Shipping</span><span>${total > 0 ? '$9.99' : '—'}</span></div>`;

  // Event delegation for qty changes
  list.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const idx = parseInt(btn.dataset.idx);
    const action = btn.dataset.action;
    if (action === 'inc') { state.cart[idx].qty = Math.min(state.cart[idx].qty + 1, state.cart[idx].stock); }
    if (action === 'dec') { if (state.cart[idx].qty > 1) state.cart[idx].qty--; else state.cart.splice(idx, 1); }
    if (action === 'remove') { state.cart.splice(idx, 1); }
    saveCart(); updateCartCount(); renderCart();
  }, { once: true });
}

// ── CHECKOUT ──
$('checkout-btn').addEventListener('click', () => {
  if (!state.cart.length) return;
  if (!state.user) { openAuthModal('login'); showToast('Please sign in to checkout'); return; }
  $('cart-items-list').style.display = 'none';
  document.querySelector('.cart-right').style.display = 'none';
  $('checkout-section').style.display = 'block';
  $('checkout-btn').style.display = 'none';
});

$('back-to-cart-btn').addEventListener('click', () => {
  $('cart-items-list').style.display = '';
  document.querySelector('.cart-right').style.display = '';
  $('checkout-section').style.display = 'none';
  $('checkout-btn').style.display = '';
});

$('place-order-btn').addEventListener('click', async () => {
  const fname = $('ship-fname').value.trim();
  const lname = $('ship-lname').value.trim();
  const address = $('ship-address').value.trim();
  const city = $('ship-city').value.trim();
  const zip = $('ship-zip').value.trim();
  const country = $('ship-country').value.trim();

  if (!fname || !lname || !address || !city || !zip || !country) {
    showToast('Please fill in all shipping fields', 'error'); return;
  }

  const btn = $('place-order-btn');
  btn.textContent = 'Processing…'; btn.disabled = true;

  const items = state.cart.map(i => ({ id: i.id, quantity: i.qty }));
  const shipping_address = { name: `${fname} ${lname}`, address, city, zip, country };

  const data = await api.post('/api/orders', { items, shipping_address });
  btn.textContent = 'Place Order'; btn.disabled = false;

  if (data.error) { showToast(data.error, 'error'); return; }

  state.cart = []; saveCart(); updateCartCount();
  $('confirm-order-id').textContent = data.orderId;
  navigate('confirmation');
});

// ── ORDERS ──
async function loadOrders() {
  if (!state.user) {
    $('orders-list').innerHTML = `
      <div class="empty-cart">
        <p>Sign in to view your orders.</p>
        <button class="btn-primary" onclick="openAuthModal('login')">Sign In</button>
      </div>`;
    return;
  }

  $('orders-list').innerHTML = `<p class="loading-spinner">Loading orders…</p>`;
  const orders = await api.get('/api/orders');

  if (!orders.length) {
    $('orders-list').innerHTML = `
      <div class="empty-cart">
        <p>No orders yet.</p>
        <button class="btn-primary" data-page="home">Start Shopping</button>
      </div>`;
    return;
  }

  $('orders-list').innerHTML = orders.map(order => `
    <div class="order-card">
      <div class="order-card-header">
        <div>
          <p class="order-id">Order #${order.id}</p>
          <p style="font-size:12px;color:var(--ink-muted);margin-top:4px">${new Date(order.created_at).toLocaleDateString('en-US', { year:'numeric',month:'long',day:'numeric' })}</p>
        </div>
        <span class="order-status status-${order.status}">${order.status}</span>
      </div>
      <div class="order-items-mini">
        ${order.items.map(i => `<img class="order-thumb" src="${i.image}" alt="${i.name}" title="${i.name} ×${i.quantity}" />`).join('')}
      </div>
      <p class="order-meta">
        ${order.items.length} item${order.items.length !== 1 ? 's' : ''} · 
        Ship to <span>${order.shipping_address?.city || 'N/A'}</span> · 
        Total <span>${fmt(order.total)}</span>
      </p>
    </div>
  `).join('');
}

// ── SEARCH & SORT ──
let searchTimer;
$('search-input').addEventListener('input', e => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.filters.search = e.target.value.trim();
    loadProducts();
  }, 350);
});

$('sort-select').addEventListener('change', e => {
  const [sort, order] = e.target.value.split('-');
  state.filters.sort = sort; state.filters.order = order;
  loadProducts();
});

// ── INIT ──
async function init() {
  await checkAuth();
  await loadProducts();
  updateCartCount();
}

init();

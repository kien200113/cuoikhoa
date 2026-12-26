// --- Cấu hình chung & dữ liệu cửa hàng ---
const API_MEN = 'https://dummyjson.com/products/category/mens-shoes';
const API_WOMEN = 'https://dummyjson.com/products/category/womens-shoes';
const USD_TO_VND = 25000;
const ROUND_STEP = 1000; // Làm tròn đến hàng nghìn (đổi 10000 nếu muốn tới chục nghìn)
const CART_KEY = 'kien_store_cart_v1';

let allProducts = [];
let currentCategory = 'all';
let selectedProduct = null;
let selectedSize = 42;
let cart = loadCart();

function roundVND(amount) {
  return Math.round(Number(amount || 0) / ROUND_STEP) * ROUND_STEP;
}

function formatVNDFromUsd(priceUsd) {
  return roundVND(Number(priceUsd || 0) * USD_TO_VND).toLocaleString('vi-VN') + 'đ';
}

function formatVND(amount) {
  return roundVND(amount).toLocaleString('vi-VN') + 'đ';
}

function loadCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const el = document.getElementById('cartCount');
  if (!el) return;
  const totalQty = cart.reduce((sum, item) => sum + Number(item.qty || 1), 0);
  el.textContent = totalQty;
}

function setCategory(cat) {
  currentCategory = cat || 'all';
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cat === currentCategory);
  });
  renderProducts();
}

function renderProducts() {
  const grid = document.getElementById('productGrid');
  if (!grid) return;

  const q = (document.getElementById('searchInput')?.value || '').trim().toLowerCase();
  const sort = document.getElementById('sortSelect')?.value || 'default';

  let list = allProducts.filter(p => {
    const matchCat = currentCategory === 'all' || p.category === currentCategory;
    const text = `${p.title || ''} ${p.brand || ''} ${p.category || ''}`.toLowerCase();
    const matchQuery = !q || text.includes(q);
    return matchCat && matchQuery;
  });

  if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);

  if (!list.length) {
    grid.innerHTML = '<p class="muted">Không tìm thấy sản phẩm phù hợp.</p>';
    return;
  }

  grid.innerHTML = list.map(p => `
    <article class="product-card">
      <div class="card-img-box" onclick="openDetail(${p.id})">
        <img src="${p.thumbnail}" alt="${p.title}" loading="lazy" />
      </div>
      <div class="card-brand">${p.brand || 'Kiên STORE'}</div>
      <div class="card-title" onclick="openDetail(${p.id})">${p.title}</div>
      <div class="card-price">${formatVNDFromUsd(p.price)}</div>
      <div class="card-actions">
        <button type="button" class="btn-sm" onclick="openDetail(${p.id})">Chi tiết</button>
        <button type="button" class="btn-sm dark" onclick="quickAdd(${p.id})">Thêm</button>
      </div>
    </article>
  `).join('');
}

function openDetail(id) {
  const p = allProducts.find(item => item.id === id);
  if (!p) return;

  selectedProduct = p;
  selectedSize = 42;

  document.getElementById('modalTitle').textContent = p.title;
  document.getElementById('modalImg').src = p.thumbnail;
  document.getElementById('modalPrice').textContent = formatVNDFromUsd(p.price);
  document.getElementById('modalDesc').textContent = p.description || '';

  const sizes = [39, 40, 41, 42, 43, 44];
  const sizeList = document.getElementById('sizeList');
  sizeList.innerHTML = sizes.map(s => `
    <button type="button" class="size-pill ${s === selectedSize ? 'active' : ''}" onclick="pickSize(${s}, this)">${s}</button>
  `).join('');

  document.getElementById('backdrop').classList.add('open');
  document.getElementById('detailModal').classList.add('open');
}

function pickSize(size, btn) {
  selectedSize = size;
  document.querySelectorAll('#sizeList .size-pill').forEach(el => el.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function addSelectedFromModal() {
  if (!selectedProduct) return;
  addToCart(selectedProduct, selectedSize);
  closeAllOverlays();
  openCart();
}

function quickAdd(id) {
  const p = allProducts.find(item => item.id === id);
  if (!p) return;
  addToCart(p, 42);
  openCart();
}

function addToCart(product, size = 42) {
  const unitVnd = roundVND(Number(product.price || 0) * USD_TO_VND);
  const existing = cart.find(item => item.id === product.id && item.size === size);
  if (existing) {
    existing.qty += 1;
    existing.unitVnd = unitVnd;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      thumbnail: product.thumbnail,
      size,
      unitVnd,
      qty: 1
    });
  }
  saveCart();
  renderCart();
}

function changeQty(index, delta) {
  const item = cart[index];
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart.splice(index, 1);
  saveCart();
  renderCart();
}

function removeCartItem(index) {
  cart.splice(index, 1);
  saveCart();
  renderCart();
}

function renderCart() {
  const box = document.getElementById('cartItems');
  const totalEl = document.getElementById('cartTotal');
  if (!box || !totalEl) return;

  if (!cart.length) {
    box.innerHTML = '<p class="muted">Giỏ hàng đang trống.</p>';
    totalEl.textContent = '0đ';
    return;
  }

  let total = 0;
  box.innerHTML = cart.map((item, idx) => {
    const unit = roundVND(item.unitVnd);
    const lineTotal = roundVND(unit * item.qty);
    total += lineTotal;
    return `
      <div class="cart-item">
        <img src="${item.thumbnail}" alt="${item.title}" />
        <div class="cart-item-body">
          <div class="cart-item-title">${item.title}</div>
          <div class="cart-item-meta">Size ${item.size} · ${formatVND(unit)}</div>
          <div class="qty-box">
            <button type="button" class="qty-btn" onclick="changeQty(${idx}, -1)">-</button>
            <span class="qty-val">${item.qty}</span>
            <button type="button" class="qty-btn" onclick="changeQty(${idx}, 1)">+</button>
            <button type="button" class="qty-btn remove-btn" onclick="removeCartItem(${idx})">Xóa</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  totalEl.textContent = formatVND(total);
}

function openCart() {
  renderCart();
  document.getElementById('backdrop').classList.add('open');
  document.getElementById('cartDrawer').classList.add('open');
}

function closeAllOverlays() {
  document.getElementById('backdrop')?.classList.remove('open');
  document.getElementById('detailModal')?.classList.remove('open');
  document.getElementById('cartDrawer')?.classList.remove('open');
}

function checkout() {
  if (!cart.length) {
    alert('Giỏ hàng đang trống.');
    return;
  }
  const total = cart.reduce((sum, item) => sum + roundVND(roundVND(item.unitVnd) * item.qty), 0);
  alert(`Đặt hàng thành công! Tổng thanh toán: ${formatVND(total)}`);
  cart = [];
  saveCart();
  renderCart();
  closeAllOverlays();
}

function renderAuthBox() {
  const authBox = document.getElementById('authBox');
  const welcome = document.getElementById('welcomeTitle');
  const user = localStorage.getItem('currentUser') || localStorage.getItem('loggedInUser');
  if (user && authBox) {
    authBox.innerHTML = `<span class="pill">${user}</span><button type="button" class="pill" onclick="logoutUser()">Đăng xuất</button>`;
    if (welcome) welcome.textContent = `Xin chào, ${user} — Kiên STORE`;
  }
}

function logoutUser() {
  localStorage.removeItem('currentUser');
  localStorage.removeItem('loggedInUser');
  location.reload();
}

// --- Banner động (đổi cả ảnh, chữ, màu nền & glow mỗi 10s) ---
const FALLBACK_BANNER_IMG = 'https://cdn.dummyjson.com/product-images/mens-shoes/nike-air-jordan-1-red-and-black/thumbnail.webp';
const BANNERS = [
  {
    tag: 'BỘ SƯU TẬP MỚI 2026',
    title: 'Chạy Bứt Tốc.<br>Phong Cách Tối Giản.',
    desc: 'Thiết kế nhẹ, êm ái và linh hoạt cho mọi chuyển động hằng ngày từ đường chạy đến đường phố.',
    cta: 'Mua ngay',
    cat: 'all',
    img: 'https://cdn.dummyjson.com/product-images/mens-shoes/nike-air-jordan-1-red-and-black/thumbnail.webp',
    bg: 'linear-gradient(120deg, #121212 0%, #2c1111 55%, #4a1212 100%)',
    glow: 'rgba(239, 68, 68, 0.42)',
    accent: '#ff6b6b'
  },
  {
    tag: 'MEN PERFORMANCE',
    title: 'Bám Sân Vững Chắc.<br>Đậm Chất Thể Thao.',
    desc: 'Đế phản hồi lực tốt, form ôm chân chuẩn xác cho tập luyện cường độ cao.',
    cta: 'Xem giày nam',
    cat: 'mens-shoes',
    img: 'https://cdn.dummyjson.com/product-images/mens-shoes/nike-baseball-cleats/thumbnail.webp',
    bg: 'linear-gradient(120deg, #0f172a 0%, #13294b 58%, #1d4ed8 100%)',
    glow: 'rgba(59, 130, 246, 0.42)',
    accent: '#93c5fd'
  },
  {
    tag: 'WOMEN EDITION',
    title: 'Thanh Lịch Từng Bước.<br>Tự Tin Mọi Nơi.',
    desc: 'Đường nét sắc sảo, tôn dáng và êm ái suốt ngày dài làm việc lẫn dạo phố.',
    cta: 'Xem giày nữ',
    cat: 'womens-shoes',
    img: 'https://cdn.dummyjson.com/product-images/womens-shoes/red-high-heels/thumbnail.webp',
    bg: 'linear-gradient(120deg, #1b1218 0%, #3f1d38 58%, #7e22ce 100%)',
    glow: 'rgba(192, 132, 252, 0.38)',
    accent: '#e9d5ff'
  },
  {
    tag: 'LIMITED DROP',
    title: 'Ánh Kim Nổi Bật.<br>Thu Hút Mọi Ánh Nhìn.',
    desc: 'Phiên bản điểm nhấn nổi bật cho tiệc tối, sự kiện và các outfit cá tính.',
    cta: 'Khám phá ngay',
    cat: 'womens-shoes',
    img: 'https://cdn.dummyjson.com/product-images/womens-shoes/slip-on-shoes/thumbnail.webp',
    bg: 'linear-gradient(120deg, #18140c 0%, #3b2b0d 56%, #92400e 100%)',
    glow: 'rgba(251, 191, 36, 0.42)',
    accent: '#fde68a'
  }
];

const heroBanner = document.getElementById('heroBanner');
const bannerTag = document.getElementById('bannerTag');
const bannerTitle = document.getElementById('bannerTitle');
const bannerDesc = document.getElementById('bannerDesc');
const bannerCta = document.getElementById('bannerCta');
const bannerImg = document.getElementById('bannerImg');
const bannerDots = document.getElementById('bannerDots');
let bannerIndex = 0;
let bannerTimer = null;

if (bannerImg) {
  bannerImg.onerror = () => {
    const apiFallback = allProducts.length ? allProducts[bannerIndex % allProducts.length]?.thumbnail : '';
    if (apiFallback && bannerImg.src !== apiFallback) {
      bannerImg.src = apiFallback;
    } else if (bannerImg.src !== FALLBACK_BANNER_IMG) {
      bannerImg.src = FALLBACK_BANNER_IMG;
    }
  };
}

function applyBanner(index, animate = true) {
  if (!heroBanner) return;
  bannerIndex = (index + BANNERS.length) % BANNERS.length;
  const item = BANNERS[bannerIndex];

  const updateContent = () => {
    heroBanner.style.background = item.bg;
    heroBanner.style.setProperty('--banner-glow', item.glow);
    heroBanner.style.setProperty('--banner-accent', item.accent);
    if (bannerTag) bannerTag.textContent = item.tag;
    if (bannerTitle) bannerTitle.innerHTML = item.title;
    if (bannerDesc) bannerDesc.textContent = item.desc;
    if (bannerCta) {
      bannerCta.textContent = item.cta;
      bannerCta.onclick = () => setCategory(item.cat);
    }
    if (bannerImg) {
      bannerImg.src = item.img;
      bannerImg.alt = item.tag;
    }
    document.querySelectorAll('.banner-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === bannerIndex);
    });
  };

  if (!animate) {
    updateContent();
    return;
  }

  heroBanner.classList.add('is-switching');
  setTimeout(() => {
    updateContent();
    heroBanner.classList.remove('is-switching');
  }, 220);
}

function restartBannerTimer() {
  clearInterval(bannerTimer);
  bannerTimer = setInterval(() => applyBanner(bannerIndex + 1, true), 10000);
}

function initBanner() {
  if (!heroBanner || !bannerDots) return;
  bannerDots.innerHTML = BANNERS.map((_, i) =>
    `<button type="button" class="banner-dot" aria-label="Slide ${i + 1}"></button>`
  ).join('');
  document.querySelectorAll('.banner-dot').forEach((dot, i) => {
    dot.onclick = () => {
      applyBanner(i, true);
      restartBannerTimer();
    };
  });
  applyBanner(0, false);
  restartBannerTimer();
}

// --- Chatbot Gemini API ---
const GEMINI_KEY = 'AQ.Ab8RN6LIZSm4aP7RBLPaEwoEV8FlVKbcGEXzcM-cXDumSjNaXw'; // Thay bằng key AIza... nếu lỗi auth
const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_KEY}`;

const toggleBtn = document.getElementById('toggle');
const panel = document.getElementById('panel');
const closeBtn = document.getElementById('close');
const messagesEl = document.getElementById('messages');
const inputEl = document.getElementById('input');
const sendBtn = document.getElementById('send');
const statusEl = document.getElementById('status');
const form = document.getElementById('form');

let chatHistory = [];

if (toggleBtn && panel) toggleBtn.onclick = () => panel.classList.toggle('d-none');
if (closeBtn && panel) closeBtn.onclick = () => panel.classList.add('d-none');

function addMsg(text, type) {
  if (!messagesEl) return null;
  const el = document.createElement('div');
  el.className = 'p-2 rounded-3 ' + (type === 'user'
    ? 'bg-danger text-white align-self-end'
    : 'bg-light align-self-start');
  el.style.maxWidth = '82%';
  el.style.whiteSpace = 'pre-wrap';
  el.textContent = text;
  messagesEl.append(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return el;
}

async function askGemini(text) {
  const list = allProducts
    .map(p => `${p.title || p.name} | ${p.category || p.type} | $${p.price}`)
    .join('\n');

  const res = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{
          text: `Bạn là trợ lý bán hàng thân thiện. Danh sách sản phẩm (bao gồm giày nam và giày nữ):\n${list}\nTrả lời tiếng Việt, ngắn gọn, giá bằng USD.`
        }]
      },
      contents: [...chatHistory, { role: 'user', parts: [{ text }] }]
    })
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Lỗi Gemini API');
  return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Không có phản hồi.';
}

async function chat(text) {
  text = (text || '').trim();
  if (!text || !sendBtn || sendBtn.disabled) return;

  addMsg(text, 'user');
  if (inputEl) inputEl.value = '';
  sendBtn.disabled = true;

  const typing = addMsg('⏳ Đang suy nghĩ...', 'bot');
  try {
    const reply = await askGemini(text);
    chatHistory.push(
      { role: 'user', parts: [{ text }] },
      { role: 'model', parts: [{ text: reply }] }
    );
    if (typing) typing.textContent = reply;
  } catch (e) {
    if (typing) typing.textContent = '❌ Lỗi: ' + e.message;
  }
  sendBtn.disabled = false;
  inputEl?.focus();
}

if (form) {
  form.onsubmit = e => {
    e.preventDefault();
    chat(inputEl?.value || '');
  };
}

document.querySelectorAll('.chip').forEach(b => {
  b.onclick = () => chat(b.textContent);
});

// --- Khởi tạo dữ liệu ---
initBanner();
updateCartCount();
renderAuthBox();

Promise.all([
  fetch(API_MEN).then(r => r.json()),
  fetch(API_WOMEN).then(r => r.json())
])
  .then(([men, women]) => {
    const menList = men.products || [];
    const womenList = women.products || [];
    allProducts = [...menList, ...womenList];

    if (womenList[0]?.thumbnail) BANNERS[2].img = womenList[0].thumbnail;
    if (womenList[1]?.thumbnail) BANNERS[3].img = womenList[1].thumbnail;
    if (bannerImg && (bannerIndex === 2 || bannerIndex === 3)) {
      bannerImg.src = BANNERS[bannerIndex].img;
    }

    renderProducts();
    if (sendBtn) sendBtn.disabled = false;
    if (statusEl) statusEl.textContent = 'Sẵn sàng';
  })
  .catch(() => {
    const grid = document.getElementById('productGrid');
    if (grid) grid.innerHTML = '<p class="muted">Không tải được danh sách sản phẩm.</p>';
    if (statusEl) statusEl.textContent = 'Lỗi tải dữ liệu';
  });
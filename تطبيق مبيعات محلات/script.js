// ===== البيانات والتخزين =====
let products = [];
let cart = [];
let nextId = 1;

try {
  const stored = localStorage.getItem('products');
  products = stored ? JSON.parse(stored) : [];
  nextId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
  
  const cartStored = localStorage.getItem('cart');
  cart = cartStored ? JSON.parse(cartStored) : [];
} catch (e) {
  console.error('خطأ في تحميل البيانات:', e);
  products = [];
  cart = [];
}

let currencySymbol = localStorage.getItem('currencySymbol') || '$';
let isDarkMode = localStorage.getItem('darkMode') === 'true';

// ===== العناصر =====
const grid = document.getElementById('productGrid');
const formSection = document.getElementById('productForm');
const toggleBtn = document.getElementById('toggleForm');
const addForm = document.getElementById('addProductForm');
const currencySelect = document.getElementById('currencySelect');
const customCurrency = document.getElementById('customCurrency');
const applyCurrencyBtn = document.getElementById('applyCurrency');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const sortSelect = document.getElementById('sortSelect');
const clearFiltersBtn = document.getElementById('clearFilters');
const cartToggle = document.getElementById('cartToggle');
const cartSidebar = document.getElementById('cartSidebar');
const closeCart = document.getElementById('closeCart');
const cartItems = document.getElementById('cartItems');
const cartTotalPrice = document.getElementById('cartTotalPrice');
const cartBadge = document.getElementById('cartBadge');
const checkoutBtn = document.getElementById('checkoutBtn');
const checkoutModal = document.getElementById('checkoutModal');
const confirmPayment = document.getElementById('confirmPayment');
const cancelPayment = document.getElementById('cancelPayment');
const toggleDarkMode = document.getElementById('toggleDarkMode');

// ===== الإشعارات =====
function showNotification(message, type = 'info') {
  const existing = document.querySelector('.notification');
  if (existing) existing.remove();
  
  const notif = document.createElement('div');
  notif.className = `notification ${type}`;
  notif.textContent = message;
  document.body.appendChild(notif);
  
  setTimeout(() => {
    notif.classList.add('fade-out');
    setTimeout(() => notif.remove(), 500);
  }, 3000);
}

// ===== إدارة العملة =====
function applyCurrency(symbol) {
  currencySymbol = symbol;
  localStorage.setItem('currencySymbol', symbol);
  renderProducts();
  updateCartUI();
}

applyCurrencyBtn.addEventListener('click', () => {
  const symbol = customCurrency.value.trim();
  if (symbol) applyCurrency(symbol);
  else applyCurrency(currencySelect.value);
});

currencySelect.addEventListener('change', () => {
  customCurrency.value = '';
  applyCurrency(currencySelect.value);
});

customCurrency.addEventListener('keyup', (e) => {
  if (e.key === 'Enter') applyCurrencyBtn.click();
});

// ===== الوضع المظلم =====
function toggleDarkModeFunc() {
  isDarkMode = !isDarkMode;
  document.body.classList.toggle('dark-mode', isDarkMode);
  localStorage.setItem('darkMode', isDarkMode);
  toggleDarkMode.textContent = isDarkMode ? '☀️' : '🌙';
}

toggleDarkMode.addEventListener('click', toggleDarkModeFunc);
if (isDarkMode) {
  document.body.classList.add('dark-mode');
  toggleDarkMode.textContent = '☀️';
}

// ===== الروابط =====
function setupAppLinks() {
  const links = [
    { selector: '.app-link.website', url: 'https://your-website.com' },
    { selector: '.app-link.android', url: 'https://play.google.com/store/apps/details?id=your.app.id' },
    { selector: '.app-link.ios', url: 'https://apps.apple.com/app/your-app-id' },
    { selector: '.app-link.huawei', url: 'https://appgallery.huawei.com/app/your-app-id' }
  ];
  links.forEach(link => {
    const el = document.querySelector(link.selector);
    if (el) el.href = link.url;
  });
}
setupAppLinks();

// ===== عرض المنتجات =====
function renderProducts() {
  const search = searchInput.value.toLowerCase().trim();
  const category = categoryFilter.value;
  const sort = sortSelect.value;
  
  let filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search) || 
                        (p.description && p.description.toLowerCase().includes(search));
    const matchCategory = category === 'all' || p.category === category;
    return matchSearch && matchCategory;
  });
  
  // ترتيب
  switch(sort) {
    case 'newest': filtered.sort((a, b) => b.id - a.id); break;
    case 'price-low': filtered.sort((a, b) => a.price - b.price); break;
    case 'price-high': filtered.sort((a, b) => b.price - a.price); break;
    case 'name': filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
    case 'rating': filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0)); break;
  }
  
  grid.innerHTML = '';
  if (filtered.length === 0) {
    grid.innerHTML = '<p style="text-align:center;color:#888;font-size:1.2rem;grid-column:1/-1;">📭 لا توجد منتجات مطابقة للبحث</p>';
    return;
  }
  
  filtered.forEach(p => {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = '✕';
    deleteBtn.onclick = () => deleteProduct(p.id);
    
    let media = '';
    if (p.image) {
      media = `<img src="${p.image}" alt="${p.name}" loading="lazy">`;
    } else {
      media = `<div class="no-media">🖼️</div>`;
    }
    if (p.video) {
      media = `<video controls><source src="${p.video}" type="video/mp4"></video>`;
    }
    
    const stars = '⭐'.repeat(Math.round(p.rating || 0)) + '☆'.repeat(5 - Math.round(p.rating || 0));
    const stockClass = (p.stock || 0) > 0 ? 'in-stock' : 'out-of-stock';
    const stockText = (p.stock || 0) > 0 ? `📦 متوفر: ${p.stock}` : '❌ غير متوفر';
    
    card.innerHTML = `
      <div class="media-container">${media}</div>
      <div class="info">
        <h3>${p.name}</h3>
        <span class="category-tag">${p.category || 'أخرى'}</span>
        <div class="price">${currencySymbol}${p.price}</div>
        <div class="description">${p.description || 'لا يوجد وصف'}</div>
        <div class="rating">
          <span class="stars">${stars}</span>
          <span class="count">(${p.ratingCount || 0})</span>
        </div>
        <div class="stock ${stockClass}">${stockText}</div>
        <div class="actions">
          <button class="btn-cart" onclick="addToCart(${p.id})">🛒 أضف للسلة</button>
          <button class="btn-share" onclick="shareProduct(${p.id})">📤</button>
        </div>
      </div>
    `;
    card.prepend(deleteBtn);
    grid.appendChild(card);
  });
}

// ===== حذف منتج =====
function deleteProduct(id) {
  if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
    products = products.filter(p => p.id !== id);
    saveAndRender();
    showNotification('✅ تم حذف المنتج', 'success');
  }
}

// ===== حفظ البيانات =====
function saveAndRender() {
  try {
    const data = JSON.stringify(products);
    localStorage.setItem('products', data);
    renderProducts();
    updateCartUI();
  } catch (e) {
    showNotification('❌ فشل حفظ البيانات: ' + e.message, 'error');
  }
}

// ===== ضغط الصورة =====
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width, height = img.height;
        const maxSize = 800;
        if (width > height) {
          if (width > maxSize) { height = Math.round((height * maxSize) / width); width = maxSize; }
        } else {
          if (height > maxSize) { width = Math.round((width * maxSize) / height); height = maxSize; }
        }
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function videoToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ===== إضافة منتج =====
toggleBtn.addEventListener('click', () => {
  formSection.classList.toggle('hidden');
});

addForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const name = document.getElementById('pName').value.trim();
  const category = document.getElementById('pCategory').value;
  const imageFile = document.getElementById('pImage').files[0];
  const videoFile = document.getElementById('pVideo').files[0];
  const description = document.getElementById('pDescription').value.trim();
  const price = parseFloat(document.getElementById('pPrice').value);
  const stock = parseInt(document.getElementById('pStock').value) || 0;
  
  if (!name || !imageFile || isNaN(price)) {
    showNotification('⚠️ يرجى ملء جميع الحقول المطلوبة', 'warning');
    return;
  }
  
  if (imageFile.size > 2 * 1024 * 1024) {
    showNotification('⚠️ حجم الصورة كبير جداً (أكثر من 2 ميجابايت)', 'warning');
    return;
  }
  
  if (videoFile && videoFile.size > 5 * 1024 * 1024) {
    showNotification('⚠️ حجم الفيديو كبير جداً (أكثر من 5 ميجابايت)', 'warning');
    return;
  }
  
  try {
    const imageBase64 = await compressImage(imageFile);
    let videoBase64 = '';
    if (videoFile) videoBase64 = await videoToBase64(videoFile);
    
    const newProduct = {
      id: nextId++,
      name,
      category,
      image: imageBase64,
      video: videoBase64,
      description,
      price,
      stock,
      rating: 0,
      ratingCount: 0
    };
    
    products.push(newProduct);
    saveAndRender();
    addForm.reset();
    formSection.classList.add('hidden');
    showNotification('✅ تم إضافة المنتج بنجاح!', 'success');
  } catch (err) {
    showNotification('❌ حدث خطأ: ' + err.message, 'error');
  }
});

// ===== البحث والتصفية =====
searchInput.addEventListener('input', renderProducts);
categoryFilter.addEventListener('change', renderProducts);
sortSelect.addEventListener('change', renderProducts);
clearFiltersBtn.addEventListener('click', () => {
  searchInput.value = '';
  categoryFilter.value = 'all';
  sortSelect.value = 'newest';
  renderProducts();
});

// ===== سلة المشتريات =====
function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  if ((product.stock || 0) <= 0) {
    showNotification('❌ هذا المنتج غير متوفر حالياً', 'error');
    return;
  }
  
  const existing = cart.find(c => c.id === id);
  if (existing) {
    if (existing.quantity < (product.stock || 0)) {
      existing.quantity++;
    } else {
      showNotification('⚠️ الكمية المتوفرة محدودة', 'warning');
      return;
    }
  } else {
    cart.push({ id: product.id, quantity: 1 });
  }
  
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartUI();
  showNotification(`✅ تم إضافة ${product.name} إلى السلة`, 'success');
}

function removeFromCart(id) {
  cart = cart.filter(c => c.id !== id);
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartUI();
}

function updateQuantity(id, change) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  const product = products.find(p => p.id === id);
  
  item.quantity += change;
  if (item.quantity <= 0) {
    removeFromCart(id);
    return;
  }
  if (product && item.quantity > (product.stock || 0)) {
    item.quantity = product.stock || 0;
    showNotification('⚠️ الكمية المتوفرة محدودة', 'warning');
  }
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartUI();
}

function updateCartUI() {
  // تحديث العدد
  const count = cart.reduce((sum, c) => sum + c.quantity, 0);
  cartBadge.textContent = count;
  cartBadge.style.display = count > 0 ? 'inline' : 'none';
  
  // تحديث المحتوى
  cartItems.innerHTML = '';
  if (cart.length === 0) {
    cartItems.innerHTML = '<div class="empty-cart">🛒 السلة فارغة</div>';
    document.getElementById('cartTotal').style.display = 'none';
    return;
  }
  document.getElementById('cartTotal').style.display = 'block';
  
  let total = 0;
  cart.forEach(c => {
    const product = products.find(p => p.id === c.id);
    if (!product) return;
    total += product.price * c.quantity;
    
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.innerHTML = `
      <img src="${product.image || ''}" alt="${product.name}">
      <div class="item-details">
        <h4>${product.name}</h4>
        <div class="item-price">${currencySymbol}${(product.price * c.quantity).toFixed(2)}</div>
      </div>
      <div class="item-actions">
        <button onclick="updateQuantity(${c.id}, -1)">−</button>
        <span>${c.quantity}</span>
        <button onclick="updateQuantity(${c.id}, 1)">+</button>
        <button onclick="removeFromCart(${c.id})" style="background:#e74c3c;color:white;width:30px;height:30px;border:none;border-radius:50%;cursor:pointer;">✕</button>
      </div>
    `;
    cartItems.appendChild(div);
  });
  
  cartTotalPrice.textContent = `${currencySymbol}${total.toFixed(2)}`;
}

// ===== فتح/إغلاق السلة =====
cartToggle.addEventListener('click', () => {
  cartSidebar.classList.toggle('open');
});

closeCart.addEventListener('click', () => {
  cartSidebar.classList.remove('open');
});

// إغلاق السلة بالنقر خارجها
document.addEventListener('click', (e) => {
  if (cartSidebar.classList.contains('open') && 
      !cartSidebar.contains(e.target) && 
      !cartToggle.contains(e.target)) {
    cartSidebar.classList.remove('open');
  }
});

// ===== الدفع =====
checkoutBtn.addEventListener('click', () => {
  if (cart.length === 0) {
    showNotification('⚠️ السلة فارغة!', 'warning');
    return;
  }
  checkoutModal.classList.add('open');
  cartSidebar.classList.remove('open');
});

cancelPayment.addEventListener('click', () => {
  checkoutModal.classList.remove('open');
});

// إغلاق نافذة الدفع بالنقر خارجها
checkoutModal.addEventListener('click', (e) => {
  if (e.target === checkoutModal) {
    checkoutModal.classList.remove('open');
  }
});

confirmPayment.addEventListener('click', () => {
  const name = document.getElementById('fullName').value.trim();
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const address = document.getElementById('address').value.trim();
  const method = document.getElementById('paymentMethod').value;
  
  if (!name || !email) {
    showNotification('⚠️ يرجى إدخال الاسم والبريد الإلكتروني', 'warning');
    return;
  }
  
  // تقليل المخزون
  cart.forEach(c => {
    const product = products.find(p => p.id === c.id);
    if (product) {
      product.stock = Math.max(0, (product.stock || 0) - c.quantity);
    }
  });
  
  // إضافة تقييم تلقائي (محاكاة)
  cart.forEach(c => {
    const product = products.find(p => p.id === c.id);
    if (product) {
      product.rating = (product.rating || 0) + 0.5;
      product.ratingCount = (product.ratingCount || 0) + 1;
    }
  });
  
  const total = cart.reduce((sum, c) => {
    const p = products.find(prod => prod.id === c.id);
    return sum + (p ? p.price * c.quantity : 0);
  }, 0);
  
  // حفظ التغييرات
  localStorage.setItem('products', JSON.stringify(products));
  
  // إفراغ السلة
  cart = [];
  localStorage.setItem('cart', JSON.stringify(cart));
  
  checkoutModal.classList.remove('open');
  updateCartUI();
  renderProducts();
  
  showNotification(`✅ تم تأكيد الطلب! المجموع: ${currencySymbol}${total.toFixed(2)}\nشكراً لك ${name}!`, 'success');
  
  // تنظيف النموذج
  document.getElementById('fullName').value = '';
  document.getElementById('email').value = '';
  document.getElementById('phone').value = '';
  document.getElementById('address').value = '';
});

// ===== مشاركة المنتج =====
function shareProduct(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  
  const text = `🛒 ${product.name}\n💰 ${currencySymbol}${product.price}\n📝 ${product.description || ''}\n${window.location.href}`;
  
  if (navigator.share) {
    navigator.share({
      title: product.name,
      text: text,
      url: window.location.href
    }).catch(() => {});
  } else {
    // نسخ إلى الحافظة
    navigator.clipboard.writeText(text).then(() => {
      showNotification('✅ تم نسخ معلومات المنتج', 'success');
    }).catch(() => {
      // حل بديل
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      showNotification('✅ تم نسخ معلومات المنتج', 'success');
    });
  }
}

// ===== تصدير البيانات =====
// يمكن إضافتها كزر إضافي

// ===== تهيئة =====
applyCurrency(currencySymbol);
renderProducts();
updateCartUI();

console.log('🚀 جميع الميزات مفعلة!');
console.log('📦 المنتجات:', products.length);
console.log('🛒 السلة:', cart.length);
(() => {
  const WHATSAPP_ORDER_NUMBER = '201158329604';
  const DEPOSIT_RATE = 0.2;
  const STORAGE_KEY = 'mazak_cart_v1';

  const products = Array.from(document.querySelectorAll('.product-card')).map((card) => ({
    id: card.dataset.id,
    name: card.dataset.name,
    unit: card.dataset.unit,
    price: Number(card.dataset.price)
  }));

  const productMap = new Map(products.map((p) => [p.id, p]));

  const cartItemsEl = document.getElementById('cartItems');
  const subtotalEl = document.getElementById('subtotalValue');
  const totalEl = document.getElementById('totalValue');
  const depositEl = document.getElementById('depositValue');
  const remainingEl = document.getElementById('remainingValue');
  const deliveryInput = document.getElementById('deliveryFee');
  const cartCountEl = document.getElementById('cartCount');
  const mobileCartCountEl = document.getElementById('mobileCartCount');
  const form = document.getElementById('checkoutForm');
  const formErrorEl = document.getElementById('formError');
  const addFeedbackEl = document.getElementById('addFeedback');

  let cart = loadCart();

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => item && typeof item.id === 'string' && Number.isFinite(Number(item.qty)))
        .map((item) => ({ id: item.id, qty: Math.max(1, Math.floor(Number(item.qty))) }))
        .filter((item) => productMap.has(item.id));
    } catch {
      return [];
    }
  }

  function saveCart() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }

  function formatEGP(value) {
    const rounded = Math.round((Number(value) + Number.EPSILON) * 100) / 100;
    const pretty = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
    return `${pretty} جنيه`;
  }

  function getDeliveryFee() {
    const value = Number(deliveryInput.value);
    if (!Number.isFinite(value) || value < 0) return 0;
    return Math.round(value * 100) / 100;
  }

  function getSubtotal() {
    return cart.reduce((sum, item) => {
      const product = productMap.get(item.id);
      return sum + (product ? product.price * item.qty : 0);
    }, 0);
  }

  function getCartCount() {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }

  function setFeedback(message) {
    addFeedbackEl.textContent = message;
    if (!message) return;
    window.clearTimeout(setFeedback._t);
    setFeedback._t = window.setTimeout(() => {
      if (addFeedbackEl.textContent === message) addFeedbackEl.textContent = '';
    }, 1800);
  }

  function addToCart(productId, qty) {
    const product = productMap.get(productId);
    if (!product) return;
    const safeQty = Math.max(1, Math.floor(Number(qty) || 1));
    const existing = cart.find((item) => item.id === productId);
    if (existing) existing.qty += safeQty;
    else cart.push({ id: productId, qty: safeQty });
    saveCart();
    render();
    setFeedback(`تمت إضافة ${product.name} إلى السلة.`);
  }

  function updateQty(productId, delta) {
    const item = cart.find((i) => i.id === productId);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter((i) => i.id !== productId);
    saveCart();
    render();
  }

  function removeItem(productId) {
    cart = cart.filter((i) => i.id !== productId);
    saveCart();
    render();
  }

  function render() {
    const count = getCartCount();
    cartCountEl.textContent = String(count);
    mobileCartCountEl.textContent = String(count);

    if (cart.length === 0) {
      cartItemsEl.innerHTML = '<p class="muted" id="emptyCartMsg">السلة فارغة. أضف منتجات من الأعلى.</p>';
    } else {
      cartItemsEl.innerHTML = cart.map((item) => {
        const product = productMap.get(item.id);
        if (!product) return '';
        const lineTotal = product.price * item.qty;
        return `
          <div class="cart-item">
            <div>
              <p class="cart-item-name">${escapeHtml(product.name)}</p>
              <p class="cart-item-meta">${escapeHtml(product.unit)} × ${formatEGP(product.price)}</p>
            </div>
            <div class="cart-item-controls" aria-label="التحكم في كمية ${escapeHtml(product.name)}">
              <button type="button" class="icon-btn" data-action="decrease" data-id="${escapeHtml(product.id)}" aria-label="تقليل">-</button>
              <span class="cart-qty">${item.qty}</span>
              <button type="button" class="icon-btn" data-action="increase" data-id="${escapeHtml(product.id)}" aria-label="زيادة">+</button>
              <button type="button" class="icon-btn remove" data-action="remove" data-id="${escapeHtml(product.id)}" aria-label="حذف">×</button>
            </div>
            <div class="cart-item-total">${formatEGP(lineTotal)}</div>
          </div>
        `;
      }).join('');
    }

    const subtotal = getSubtotal();
    const delivery = getDeliveryFee();
    const total = subtotal + delivery;
    const deposit = Math.round(total * DEPOSIT_RATE * 100) / 100;
    const remaining = Math.max(0, Math.round((total - deposit) * 100) / 100);

    subtotalEl.textContent = formatEGP(subtotal);
    totalEl.textContent = formatEGP(total);
    depositEl.textContent = formatEGP(deposit);
    remainingEl.textContent = formatEGP(remaining);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getQtyInput(productId) {
    return document.getElementById(`qty-${productId}`);
  }

  function readQty(productId) {
    const input = getQtyInput(productId);
    const value = Math.floor(Number(input?.value));
    if (!Number.isFinite(value) || value < 1) return 1;
    return value;
  }

  function setQty(productId, qty) {
    const input = getQtyInput(productId);
    if (input) input.value = String(Math.max(1, Math.floor(Number(qty) || 1)));
  }

  function bindProductControls() {
    document.querySelectorAll('[data-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-add');
        addToCart(id, readQty(id));
        setQty(id, 1);
      });
    });

    document.querySelectorAll('[data-qty-plus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-qty-plus');
        setQty(id, readQty(id) + 1);
      });
    });

    document.querySelectorAll('[data-qty-minus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-qty-minus');
        setQty(id, readQty(id) - 1);
      });
    });

    document.querySelectorAll('.qty-input').forEach((input) => {
      input.addEventListener('input', () => {
        if (input.value === '') return;
        const n = Math.floor(Number(input.value));
        if (Number.isFinite(n) && n < 1) input.value = '1';
      });
      input.addEventListener('blur', () => {
        const id = input.id.replace(/^qty-/, '');
        setQty(id, readQty(id));
      });
    });
  }

  function bindCartControls() {
    cartItemsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      const action = btn.getAttribute('data-action');
      if (action === 'increase') updateQty(id, 1);
      if (action === 'decrease') updateQty(id, -1);
      if (action === 'remove') removeItem(id);
    });
  }

  function buildWhatsAppMessage(formData) {
    const subtotal = getSubtotal();
    const delivery = getDeliveryFee();
    const total = subtotal + delivery;
    const deposit = Math.round(total * DEPOSIT_RATE * 100) / 100;
    const remaining = Math.max(0, Math.round((total - deposit) * 100) / 100);

    const lines = [];
    lines.push('السلام عليكم،');
    lines.push('عايز أعمل طلب من Mazak:');
    lines.push('');
    lines.push('الطلب:');
    cart.forEach((item) => {
      const p = productMap.get(item.id);
      if (!p) return;
      lines.push(`- ${p.name} (${p.unit}) × ${item.qty} = ${formatEGP(p.price * item.qty)}`);
    });
    lines.push('');
    lines.push(`إجمالي المنتجات: ${formatEGP(subtotal)}`);
    lines.push(`التوصيل: ${formatEGP(delivery)}${delivery === 50 ? ' (أساسي، وقد يزيد حسب المنطقة)' : ''}`);
    lines.push(`الإجمالي: ${formatEGP(total)}`);
    lines.push(`المقدم المطلوب (20%): ${formatEGP(deposit)}`);
    lines.push(`المتبقي عند الاستلام: ${formatEGP(remaining)}`);
    lines.push('');
    lines.push('بيانات العميل:');
    if (formData.name) lines.push(`الاسم: ${formData.name}`);
    lines.push(`رقم التليفون: ${formData.phone}`);
    lines.push(`العنوان: ${formData.address}`);
    if (formData.notes) lines.push(`ملاحظات: ${formData.notes}`);
    lines.push('');
    lines.push('ملاحظة الدفع:');
    lines.push('سأحوّل مقدم 20% على اتصالات كاش: 01128966708');
    lines.push('وسأرفق صورة التحويل في الشات للتأكيد.');

    return lines.join('\n');
  }

  function showError(message) {
    formErrorEl.textContent = message;
  }

  function clearError() {
    formErrorEl.textContent = '';
  }

  function validate() {
    const name = document.getElementById('customerName').value.trim();
    const phone = document.getElementById('customerPhone').value.trim();
    const address = document.getElementById('customerAddress').value.trim();
    const notes = document.getElementById('customerNotes').value.trim();

    if (cart.length === 0) {
      showError('السلة فارغة. أضف منتجًا واحدًا على الأقل قبل إرسال الطلب.');
      document.getElementById('products').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return null;
    }
    if (!phone) {
      showError('من فضلك اكتب رقم التليفون.');
      document.getElementById('customerPhone').focus();
      return null;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8) {
      showError('رقم التليفون غير واضح. اكتب رقم صحيح.');
      document.getElementById('customerPhone').focus();
      return null;
    }
    if (!address) {
      showError('من فضلك اكتب العنوان بالتفصيل.');
      document.getElementById('customerAddress').focus();
      return null;
    }
    if (address.length < 8) {
      showError('اكتب العنوان بالتفصيل أكثر (منطقة/شارع/علامة مميزة).');
      document.getElementById('customerAddress').focus();
      return null;
    }

    clearError();
    return { name, phone, address, notes };
  }

  function bindForm() {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = validate();
      if (!data) return;
      const message = buildWhatsAppMessage(data);
      const url = `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank', 'noopener');
    });

    ['customerName', 'customerPhone', 'customerAddress', 'customerNotes'].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener('input', clearError);
    });
  }

  function bindDelivery() {
    deliveryInput.addEventListener('input', () => {
      if (deliveryInput.value !== '' && Number(deliveryInput.value) < 0) deliveryInput.value = '0';
      render();
    });
  }

  bindProductControls();
  bindCartControls();
  bindDelivery();
  bindForm();
  render();
})();

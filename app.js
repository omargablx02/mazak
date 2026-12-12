// app.js
(() => {
  const WHATSAPP_ORDER_NUMBER = "201091533884";
  const CASH_NUMBER = "01091533884";
  const INSTAPAY_IPA = "01091533884";
  const INSTAPAY_LINK = "";
  const DEPOSIT_RATE = 0.2;
  const STORAGE_KEY = "mazak_cart_v1";
  const CUSTOMER_KEY = "mazak_customer_v1";
  const COUPON_KEY = "mazak_coupon_v1";
  const LAST_ORDER_KEY = "mazak_last_order_v1";
  const MIN_ORDER_SUBTOTAL = 0;
  const ORDER_FORM_URL = "";
  const BANNER_KEY = "mazak_promo_banner_closed_v2";
  const ANALYTICS_ID = "G-TVL5GVN3LY";
  const ORDER_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbySS1QD7ekU03g09wTDbQ29MYutpnhqoyquCpBKH8QP5No97B7La8ESJlUxn7Oui41D/exec";
  function initAnalytics() {
    console.info(`[Mazak] تسجيل الطلبات في الشيت: ${ORDER_WEBHOOK_URL ? "مفتوح" : "مقفول (ORDER_WEBHOOK_URL فاضي)"}`);
    if (!ANALYTICS_ID)
      return;
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`;
    document.head.appendChild(tag);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date);
    window.gtag("config", ANALYTICS_ID);
  }
  function trackEvent(name, params) {
    try {
      if (typeof window.gtag === "function")
        window.gtag("event", name, params || {});
    } catch {}
  }
  function sendOrderToSheet(payload) {
    if (!ORDER_WEBHOOK_URL)
      return;
    const body = JSON.stringify(payload);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(ORDER_WEBHOOK_URL, new Blob([body], { type: "text/plain;charset=UTF-8" }))) {
        return;
      }
    } catch {}
    try {
      fetch(ORDER_WEBHOOK_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body, keepalive: true }).catch(() => {});
    } catch {}
  }
  const coupons = {
    MAZAK10: { type: "percent", value: 10, label: "خصم 10%" }
  };
  const bundles = {};
  function readProductFromOption(opt, card) {
    return {
      id: opt.value,
      name: opt.dataset.name || card.dataset.name,
      unit: opt.dataset.unit || card.dataset.unit,
      price: Number(opt.dataset.price || card.dataset.price),
      stock: (card.dataset.stock || "in").toLowerCase()
    };
  }
  const products = [];
  Array.from(document.querySelectorAll(".product-card")).forEach((card) => {
    const options = Array.from(card.querySelectorAll(".variant-select option"));
    if (options.length)
      options.forEach((opt) => products.push(readProductFromOption(opt, card)));
    else
      products.push({ id: card.dataset.id, name: card.dataset.name, unit: card.dataset.unit, price: Number(card.dataset.price), stock: (card.dataset.stock || "in").toLowerCase() });
  });
  const productMap = new Map(products.map((p) => [p.id, p]));
  const cartItemsEl = document.getElementById("cartItems");
  const subtotalEl = document.getElementById("subtotalValue");
  const totalEl = document.getElementById("totalValue");
  const depositEl = document.getElementById("depositValue");
  const remainingEl = document.getElementById("remainingValue");
  const deliveryInput = document.getElementById("deliveryFee");
  const deliveryAreaEl = document.getElementById("deliveryArea");
  const cartCountEl = document.getElementById("cartCount");
  const mobileCartCountEl = document.getElementById("mobileCartCount");
  const mobileCartTotalEl = document.getElementById("mobileCartTotal");
  const form = document.getElementById("checkoutForm");
  const depositConfirmedEl = document.getElementById("depositConfirmed");
  const depositConfirmTextEl = document.getElementById("depositConfirmText");
  const submitWhatsAppBtn = document.getElementById("submitWhatsAppBtn");
  const paymentMethodRadios = () => Array.from(document.querySelectorAll('input[name="paymentMethod"]'));
  const cashPanelEl = document.getElementById("cashPanel");
  const instapayPanelEl = document.getElementById("instapayPanel");
  const cashNumberEl = document.getElementById("cashNumber");
  const instapayValueEl = document.getElementById("instapayValue");
  const copyInstapayBtn = document.getElementById("copyInstapayBtn");
  const copyInstapayFeedbackEl = document.getElementById("copyInstapayFeedback");
  const openInstapayBtn = document.getElementById("openInstapayBtn");
  const paymentReferenceEl = document.getElementById("paymentReference");
  const paymentReferenceWrapEl = document.getElementById("paymentReferenceWrap");
  const formErrorEl = document.getElementById("formError");
  const addFeedbackEl = document.getElementById("addFeedback");
  const couponInput = document.getElementById("couponCode");
  const applyCouponBtn = document.getElementById("applyCouponBtn");
  const couponFeedbackEl = document.getElementById("couponFeedback");
  const discountRowEl = document.getElementById("discountRow");
  const discountValueEl = document.getElementById("discountValue");
  const copyCashBtn = document.getElementById("copyCashBtn");
  const copyCashFeedbackEl = document.getElementById("copyCashFeedback");
  const copyOrderBtn = document.getElementById("copyOrderBtn");
  const copyOrderFeedbackEl = document.getElementById("copyOrderFeedback");
  const crossSellBox = document.getElementById("crossSellBox");
  const savedOrderBar = document.getElementById("savedOrderBar");
  const reorderBtn = document.getElementById("reorderBtn");
  const resendLastOrderBtn = document.getElementById("resendLastOrderBtn");
  const printOrderBtn = document.getElementById("printOrderBtn");
  const followupBtn = document.getElementById("followupBtn");
  const shareCartBtn = document.getElementById("shareCartBtn");
  const shareCartFeedbackEl = document.getElementById("shareCartFeedback");
  const isGiftEl = document.getElementById("isGift");
  const giftNoteWrap = document.getElementById("giftNoteWrap");
  const giftNoteEl = document.getElementById("giftNote");
  const deliveryTimeEl = document.getElementById("deliveryTime");
  const deliveryTimeAltEl = document.getElementById("deliveryTimeAlt");
  let cart = loadCart();
  let appliedCoupon = loadCoupon();
  function cartKey(item) {
    return `${item.kind}:${item.id}`;
  }
  function normalizeCartItem(raw) {
    if (!raw || typeof raw !== "object")
      return null;
    const id = String(raw.id || "");
    const qty = Math.max(1, Math.floor(Number(raw.qty) || 1));
    const kind = raw.kind === "bundle" ? "bundle" : "product";
    if (!id)
      return null;
    if (kind === "bundle")
      return bundles[id] ? { kind: "bundle", id, qty } : null;
    return productMap.has(id) ? { kind: "product", id, qty } : null;
  }
  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw)
        return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed))
        return [];
      return parsed.map(normalizeCartItem).filter(Boolean);
    } catch {
      return [];
    }
  }
  function saveCart() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }
  function loadCustomer() {
    try {
      const raw = localStorage.getItem(CUSTOMER_KEY);
      if (!raw)
        return null;
      const p = JSON.parse(raw);
      if (!p || typeof p !== "object")
        return null;
      return { name: typeof p.name === "string" ? p.name : "", phone: typeof p.phone === "string" ? p.phone : "", address: typeof p.address === "string" ? p.address : "" };
    } catch {
      return null;
    }
  }
  function saveCustomer(data) {
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name: data.name, phone: data.phone, address: data.address }));
  }
  function loadCoupon() {
    try {
      const raw = localStorage.getItem(COUPON_KEY);
      if (!raw)
        return "";
      const code = String(raw).trim().toUpperCase();
      return coupons[code] ? code : "";
    } catch {
      return "";
    }
  }
  function saveCoupon(code) {
    if (code)
      localStorage.setItem(COUPON_KEY, code);
    else
      localStorage.removeItem(COUPON_KEY);
  }
  function loadLastOrder() {
    try {
      const raw = localStorage.getItem(LAST_ORDER_KEY);
      if (!raw)
        return null;
      const o = JSON.parse(raw);
      if (!o || typeof o !== "object")
        return null;
      return o;
    } catch {
      return null;
    }
  }
  function saveLastOrder(order) {
    localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
  }
  function formatEGP(value) {
    const rounded = Math.round((Number(value) + Number.EPSILON) * 100) / 100;
    const pretty = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
    return `${pretty} جنيه`;
  }
  const DELIVERY_GOVERNORATES = [
    { id: "cairo", name: "القاهرة", fee: 50 },
    { id: "giza", name: "الجيزة", fee: 70 },
    { id: "alexandria", name: "الإسكندرية", fee: 100 },
    { id: "dakahlia", name: "الدقهلية", fee: 100 },
    { id: "red_sea", name: "البحر الأحمر", fee: 150 },
    { id: "beheira", name: "البحيرة", fee: 100 },
    { id: "fayoum", name: "الفيوم", fee: 90 },
    { id: "gharbia", name: "الغربية", fee: 100 },
    { id: "ismailia", name: "الإسماعيلية", fee: 100 },
    { id: "monufia", name: "المنوفية", fee: 90 },
    { id: "minya", name: "المنيا", fee: 120 },
    { id: "qaliubiya", name: "القليوبية", fee: 70 },
    { id: "new_valley", name: "الوادي الجديد", fee: 150 },
    { id: "suez", name: "السويس", fee: 100 },
    { id: "aswan", name: "أسوان", fee: 150 },
    { id: "assiut", name: "أسيوط", fee: 130 },
    { id: "beni_suef", name: "بني سويف", fee: 100 },
    { id: "port_said", name: "بورسعيد", fee: 100 },
    { id: "damietta", name: "دمياط", fee: 100 },
    { id: "sharkia", name: "الشرقية", fee: 100 },
    { id: "south_sinai", name: "جنوب سيناء", fee: 150 },
    { id: "kafr_el_sheikh", name: "كفر الشيخ", fee: 100 },
    { id: "matrouh", name: "مطروح", fee: 150 },
    { id: "luxor", name: "الأقصر", fee: 150 },
    { id: "qena", name: "قنا", fee: 140 },
    { id: "north_sinai", name: "شمال سيناء", fee: 150 },
    { id: "sohag", name: "سوهاج", fee: 140 }
  ];
  function normalizeGovText(value) {
    return String(value || "").toLowerCase().trim().replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
  }
  function getDeliveryFee() {
    const gov = getSelectedGovernorate();
    const fee = gov ? Number(gov.fee) : 0;
    if (!Number.isFinite(fee) || fee < 0)
      return 0;
    return Math.round(fee * 100) / 100;
  }
  function syncDeliveryFeeUI() {
    const gov = getSelectedGovernorate();
    const fee = gov ? Number(gov.fee) : 0;
    const safe = !Number.isFinite(fee) || fee < 0 ? 0 : Math.round(fee * 100) / 100;
    if (deliveryInput)
      deliveryInput.value = String(safe);
    return safe;
  }
  function getLineUnitPrice(item) {
    if (item.kind === "bundle")
      return bundles[item.id] ? bundles[item.id].price : 0;
    const p = productMap.get(item.id);
    return p ? p.price : 0;
  }
  function getBundleOriginalTotal(bundleId) {
    const b = bundles[bundleId];
    if (!b)
      return 0;
    return b.items.reduce((sum, it) => {
      const p = productMap.get(it.id);
      return sum + (p ? p.price * (it.qty || 1) : 0);
    }, 0);
  }
  function updateBundleSavings() {
    Object.keys(bundles).forEach((id) => {
      const el = document.getElementById(`bundleSave-${id}`);
      if (!el)
        return;
      const original = getBundleOriginalTotal(id);
      const save = Math.max(0, Math.round((original - bundles[id].price) * 100) / 100);
      el.textContent = save > 0 ? `وفّر ${formatEGP(save)}` : "سعر الباقة مميز";
    });
  }
  function getSubtotal() {
    return cart.reduce((sum, item) => sum + getLineUnitPrice(item) * item.qty, 0);
  }
  function getDiscount(subtotal) {
    const c = coupons[appliedCoupon];
    if (!c || subtotal <= 0)
      return 0;
    if (c.type === "percent")
      return Math.round(subtotal * (c.value / 100) * 100) / 100;
    return 0;
  }
  function getTotals() {
    const subtotal = getSubtotal();
    const discount = getDiscount(subtotal);
    const discountedSubtotal = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
    const delivery = 0;
    const total = Math.round(discountedSubtotal * 100) / 100;
    const deposit = Math.round(total * DEPOSIT_RATE * 100) / 100;
    const remaining = Math.max(0, Math.round((total - deposit) * 100) / 100);
    return { subtotal, discount, discountedSubtotal, delivery, total, deposit, remaining };
  }
  function getSelectedPaymentMethod() {
    const checked = paymentMethodRadios().find((el) => el.checked);
    return checked ? checked.value : "cash";
  }
  function getPaymentMethodLabel(method) {
    return method === "instapay" ? "InstaPay" : "فودافون كاش";
  }
  function getPaymentDestination(method) {
    if (method === "instapay") {
      if (INSTAPAY_LINK)
        return INSTAPAY_LINK;
      if (INSTAPAY_IPA)
        return INSTAPAY_IPA;
      return `${CASH_NUMBER} (InstaPay قيد التفعيل)`;
    }
    return CASH_NUMBER;
  }
  function getFormReadiness() {
    const name = (document.getElementById("customerName")?.value || "").trim();
    const phone = (document.getElementById("customerPhone")?.value || "").trim();
    const address = (document.getElementById("customerAddress")?.value || "").trim();
    const nameOk = name.split(/\s+/).filter(Boolean).length >= 2;
    const phoneOk = phone.replace(/\D/g, "").length === 11;
    const addressOk = address.length >= 8;
    const depositOk = !!(depositConfirmedEl && depositConfirmedEl.checked);
    return { hasCart: cart.length > 0, nameOk, phoneOk, addressOk, depositOk, ready: cart.length > 0 && nameOk && phoneOk && addressOk && depositOk };
  }
  function updateActionButtons() {
    const r = getFormReadiness();
    const reason = r.ready ? "" : "أكمل السلة وبيانات الطلب وفعّل تأكيد تحويل المقدم أولًا.";
    if (submitWhatsAppBtn) {
      submitWhatsAppBtn.disabled = !r.ready;
      submitWhatsAppBtn.title = reason;
    }
    const previewBtn = document.getElementById("previewOrderBtn");
    if (previewBtn) {
      previewBtn.disabled = !cart.length;
      previewBtn.title = cart.length ? "" : "أضف منتجات للسلة أولًا.";
    }
    if (shareCartBtn) {
      shareCartBtn.disabled = !cart.length;
      shareCartBtn.title = cart.length ? "" : "أضف منتجات للسلة أولًا.";
    }
  }
  function updateProgressAndStepper() {
    const r = getFormReadiness();
    updateActionButtons();
    const checks = [r.hasCart, r.nameOk, r.phoneOk, r.addressOk, r.depositOk];
    const done = checks.filter(Boolean).length;
    const pct = Math.round(done / checks.length * 100);
    const bar = document.getElementById("progressBar");
    const value = document.getElementById("progressValue");
    const hint = document.getElementById("progressHint");
    if (bar)
      bar.style.width = `${pct}%`;
    if (value)
      value.textContent = `${pct}%`;
    if (hint) {
      if (!r.hasCart)
        hint.textContent = "أضف منتجًا أو باقة لبدء الطلب.";
      else if (!r.nameOk)
        hint.textContent = "اكتب الاسم (خانتين) للمتابعة.";
      else if (!r.phoneOk)
        hint.textContent = "اكتب رقم تليفون مكون من 11 رقم.";
      else if (!r.addressOk)
        hint.textContent = "اكتب العنوان بالتفصيل لإكمال الطلب.";
      else if (!r.depositOk)
        hint.textContent = "حوّل المقدم ثم فعّل مربع تأكيد التحويل قبل الإرسال.";
      else
        hint.textContent = "الطلب جاهز للمراجعة والإرسال على واتساب.";
    }
    const stepCart = document.getElementById("step-cart");
    const stepData = document.getElementById("step-data");
    const stepDeposit = document.getElementById("step-deposit");
    const stepSend = document.getElementById("step-send");
    [stepCart, stepData, stepDeposit, stepSend].forEach((el) => {
      if (el) {
        el.classList.remove("is-active");
        el.classList.remove("is-done");
      }
    });
    if (stepCart)
      stepCart.classList.add(r.hasCart ? "is-done" : "is-active");
    if (stepData)
      stepData.classList.add(r.nameOk && r.phoneOk && r.addressOk ? "is-done" : r.hasCart ? "is-active" : "");
    if (stepDeposit)
      stepDeposit.classList.add(r.ready ? "is-active" : "");
    if (stepSend)
      stepSend.classList.add(r.ready ? "" : "");
  }
  function openCheckoutDrawer(focusFieldId) {
    const drawer = document.getElementById("checkoutDrawer");
    if (!drawer)
      return;
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
    trackEvent("begin_checkout", { currency: "EGP", value: getTotals().total, items: cart.length });
    if (focusFieldId) {
      setTimeout(() => {
        const el = document.getElementById(focusFieldId);
        if (el)
          el.focus({ preventScroll: false });
      }, 120);
    }
  }
  function closeCheckoutDrawer() {
    const drawer = document.getElementById("checkoutDrawer");
    if (!drawer)
      return;
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
  }
  function bindCheckoutDrawer() {
    const openers = [
      document.getElementById("openCheckoutHeroBtn"),
      document.querySelector(".cart-link"),
      document.getElementById("mobileCart")
    ].filter(Boolean);
    openers.forEach((el) => {
      el.addEventListener("click", (e) => {
        if (el.tagName === "A")
          e.preventDefault();
        const drawer = document.getElementById("checkoutDrawer");
        if (drawer && drawer.classList.contains("open")) {
          closeCheckoutDrawer();
          return;
        }
        openCheckoutDrawer();
      });
    });
    const closeBtn = document.getElementById("checkoutCloseBtn");
    const backdrop = document.getElementById("checkoutDrawerBackdrop");
    if (closeBtn)
      closeBtn.addEventListener("click", closeCheckoutDrawer);
    if (backdrop)
      backdrop.addEventListener("click", closeCheckoutDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape")
        closeCheckoutDrawer();
    });
  }
  function updateShippingProgress() {
    const t = getTotals();
    const textEl = document.getElementById("shippingProgressText");
    const valueEl = document.getElementById("shippingProgressValue");
    const barEl = document.getElementById("shippingProgressBar");
    if (!textEl || !barEl)
      return;
    const target = 800;
    const subtotal = t.subtotal;
    const remaining = Math.max(0, Math.round((target - subtotal) * 100) / 100);
    const pct = target > 0 ? Math.max(0, Math.min(100, subtotal / target * 100)) : 0;
    barEl.style.width = pct + "%";
    if (subtotal <= 0) {
      textEl.textContent = "أضف منتجات للسلة لبدء الطلب.";
      if (valueEl)
        valueEl.textContent = "";
    } else if (remaining > 0) {
      textEl.textContent = `أضف منتجات بـ ${formatEGP(remaining)} ووصل لسلة ${formatEGP(target)}.`;
      if (valueEl)
        valueEl.textContent = `${Math.round(pct)}%`;
    } else {
      textEl.textContent = `ممتاز! سلتك وصلت لـ ${formatEGP(subtotal)} — تقدر تكمل الطلب الآن.`;
      if (valueEl)
        valueEl.textContent = "✓";
    }
  }
  function updateMobileCta() {
    const label = document.getElementById("mobileCartLabel");
    const cta = document.getElementById("mobileCartCta");
    const r = getFormReadiness();
    if (!label || !cta)
      return;
    if (!r.hasCart) {
      label.textContent = "السلة";
      cta.textContent = "تصفح المنتجات";
      cta.dataset.action = "browse";
      return;
    }
    if (!r.ready) {
      label.textContent = "السلة";
      cta.textContent = !r.depositOk && r.nameOk && r.phoneOk && r.addressOk ? "أكّد المقدم" : "راجع الطلب";
      cta.dataset.action = "checkout";
      return;
    }
    label.textContent = "جاهز";
    cta.textContent = "راجع وأرسل";
    cta.dataset.action = "review";
  }
  function getCartCount() {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }
  function setFeedback(message) {
    if (addFeedbackEl)
      addFeedbackEl.textContent = message || "";
    const toast = document.getElementById("toast");
    if (toast) {
      toast.textContent = message || "";
      toast.classList.toggle("show", !!message);
    }
    if (!message)
      return;
    window.clearTimeout(setFeedback._t);
    setFeedback._t = window.setTimeout(() => {
      if (addFeedbackEl && addFeedbackEl.textContent === message)
        addFeedbackEl.textContent = "";
      const t = document.getElementById("toast");
      if (t && t.textContent === message) {
        t.textContent = "";
        t.classList.remove("show");
      }
    }, 2400);
  }
  function setCouponFeedback(message, isError) {
    couponFeedbackEl.textContent = message;
    couponFeedbackEl.style.color = isError ? "#e07a6b" : "";
    couponFeedbackEl.style.display = message ? "block" : "none";
  }
  function setCopyFeedback(el, message) {
    el.textContent = message;
    if (!message)
      return;
    window.clearTimeout(el._t);
    el._t = window.setTimeout(() => {
      if (el.textContent === message)
        el.textContent = "";
    }, 2200);
  }
  function escapeHtml(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function getSelectedProductId(card) {
    const sel = card.querySelector(".variant-select");
    return sel ? sel.value : card.dataset.id;
  }
  function getCardQty(card) {
    const input = card.querySelector(".qty-input");
    const value = Math.floor(Number(input && input.value));
    return !Number.isFinite(value) || value < 1 ? 1 : value;
  }
  function setCardQty(card, qty) {
    const input = card.querySelector(".qty-input");
    if (input)
      input.value = String(Math.max(1, Math.floor(Number(qty) || 1)));
  }
  function addToCart(productId, qty, silent) {
    const product = productMap.get(productId);
    if (!product)
      return false;
    if (product.stock === "out") {
      setFeedback(`عذرًا، ${product.name} غير متاح حاليًا.`);
      return false;
    }
    const safeQty = Math.max(1, Math.floor(Number(qty) || 1));
    const existing = cart.find((item) => item.kind === "product" && item.id === productId);
    if (existing)
      existing.qty += safeQty;
    else
      cart.push({ kind: "product", id: productId, qty: safeQty });
    saveCart();
    render();
    if (!silent)
      setFeedback(`تمت إضافة عدد ${safeQty} ${product.name} إلى السلة.`);
    trackEvent("add_to_cart", { currency: "EGP", value: product.price * safeQty, items: [{ item_id: productId, item_name: product.name, price: product.price, quantity: safeQty }] });
    return true;
  }
  function addBundleToCart(bundleId, qty, silent) {
    const bundle = bundles[bundleId];
    if (!bundle)
      return false;
    const safeQty = Math.max(1, Math.floor(Number(qty) || 1));
    const existing = cart.find((item) => item.kind === "bundle" && item.id === bundleId);
    if (existing)
      existing.qty += safeQty;
    else
      cart.push({ kind: "bundle", id: bundleId, qty: safeQty });
    saveCart();
    render();
    if (!silent)
      setFeedback(`تمت إضافة ${bundle.name} إلى السلة.`);
    trackEvent("add_to_cart", { currency: "EGP", value: bundle.price * safeQty, items: [{ item_id: `bundle-${bundleId}`, item_name: bundle.name, price: bundle.price, quantity: safeQty }] });
    return true;
  }
  function updateQty(key, delta) {
    const item = cart.find((i) => cartKey(i) === key);
    if (!item)
      return;
    item.qty += delta;
    if (item.qty <= 0)
      cart = cart.filter((i) => cartKey(i) !== key);
    saveCart();
    render();
  }
  function removeItem(key) {
    cart = cart.filter((i) => cartKey(i) !== key);
    saveCart();
    render();
  }
  function cartContainsProductPrefix(prefix) {
    return cart.some((item) => {
      if (item.kind === "product")
        return item.id.startsWith(prefix);
      const b = bundles[item.id];
      return !!(b && b.items.some((x) => x.id.startsWith(prefix)));
    });
  }
  function getCrossSellSuggestion() {
    const hasHoney = cartContainsProductPrefix("clover-honey-") || cartContainsProductPrefix("citrus-honey-") || cartContainsProductPrefix("blackseed-honey-") || cartContainsProductPrefix("sidr-honey-") || cartContainsProductPrefix("healing-honey-mix-");
    const hasTahini = cartContainsProductPrefix("tahini-");
    const hasOlive = cartContainsProductPrefix("olive-oil-");
    const hasPeanut = cartContainsProductPrefix("peanut-butter-");
    if (hasHoney && !hasTahini)
      return { id: "tahini-1kg", text: "اقتراح: تضيف طحينة (كيلو) مع العسل؟" };
    if (hasTahini && !hasHoney)
      return { id: "clover-honey-1kg", text: "اقتراح: تضيف عسل برسيم (1 كيلو) مع الطحينة؟" };
    if ((hasHoney || hasTahini) && !hasOlive)
      return { id: "olive-oil-1l", text: "اقتراح: تضيف زيت زيتون (1 لتر) وتكمّل الطلب؟" };
    if ((hasHoney || hasTahini || hasOlive) && !hasPeanut)
      return { id: "peanut-butter-700g", text: "اقتراح: تضيف زبدة فول سوداني (700 جم)؟" };
    return null;
  }
  function render() {
    const count = getCartCount();
    cartCountEl.textContent = String(count);
    mobileCartCountEl.textContent = String(count);
    if (cart.length === 0) {
      cartItemsEl.innerHTML = '<p class="muted" id="emptyCartMsg">السلة فارغة. أضف منتجات من الأعلى.</p>';
    } else {
      cartItemsEl.innerHTML = cart.map((item) => {
        const key = cartKey(item);
        if (item.kind === "bundle") {
          const b = bundles[item.id];
          if (!b)
            return "";
          const lineTotal = b.price * item.qty;
          return `
          <div class="cart-item">
            <div>
              <p class="cart-item-name">${escapeHtml(b.name)}</p>
              <p class="cart-item-meta">${escapeHtml(b.itemsLabel)}</p>
            </div>
            <div class="cart-item-controls" aria-label="التحكم في كمية ${escapeHtml(b.name)}">
              <button type="button" class="icon-btn" data-action="decrease" data-key="${escapeHtml(key)}" aria-label="تقليل">-</button>
              <span class="cart-qty">${item.qty}</span>
              <button type="button" class="icon-btn" data-action="increase" data-key="${escapeHtml(key)}" aria-label="زيادة">+</button>
              <button type="button" class="icon-btn remove" data-action="remove" data-key="${escapeHtml(key)}" aria-label="حذف">×</button>
            </div>
            <div class="cart-item-total">${formatEGP(lineTotal)}</div>
          </div>`;
        }
        const product = productMap.get(item.id);
        if (!product)
          return "";
        const lineTotal = product.price * item.qty;
        return `
          <div class="cart-item">
            <div>
              <p class="cart-item-name">${escapeHtml(product.name)}</p>
              <p class="cart-item-meta">${escapeHtml(product.unit)} × ${formatEGP(product.price)}</p>
            </div>
            <div class="cart-item-controls" aria-label="التحكم في كمية ${escapeHtml(product.name)}">
              <button type="button" class="icon-btn" data-action="decrease" data-key="${escapeHtml(key)}" aria-label="تقليل">-</button>
              <span class="cart-qty">${item.qty}</span>
              <button type="button" class="icon-btn" data-action="increase" data-key="${escapeHtml(key)}" aria-label="زيادة">+</button>
              <button type="button" class="icon-btn remove" data-action="remove" data-key="${escapeHtml(key)}" aria-label="حذف">×</button>
            </div>
            <div class="cart-item-total">${formatEGP(lineTotal)}</div>
          </div>`;
      }).join("");
    }
    const t = getTotals();
    subtotalEl.textContent = formatEGP(t.subtotal);
    if (t.discount > 0) {
      discountRowEl.style.display = "flex";
      discountValueEl.textContent = `- ${formatEGP(t.discount)}`;
    } else {
      discountRowEl.style.display = "none";
      discountValueEl.textContent = "0 جنيه";
    }
    if (deliveryInput)
      deliveryInput.value = String(t.delivery);
    totalEl.textContent = formatEGP(t.total);
    depositEl.textContent = formatEGP(t.deposit);
    remainingEl.textContent = formatEGP(t.remaining);
    mobileCartTotalEl.textContent = formatEGP(t.total);
    if (depositConfirmTextEl)
      depositConfirmTextEl.textContent = `تم تحويل المقدم (${formatEGP(t.deposit)}) وسأقوم بإرفاق صورة التحويل في واتساب.`;
    updateActionButtons();
    if (appliedCoupon && coupons[appliedCoupon]) {
      couponInput.value = appliedCoupon;
      setCouponFeedback(`تم تطبيق الكوبون (${coupons[appliedCoupon].label}).`, false);
    } else if (!couponInput.value.trim()) {
      setCouponFeedback("", false);
    }
    const clearCouponBtn = document.getElementById("clearCouponBtn");
    if (clearCouponBtn)
      clearCouponBtn.style.display = couponInput.value.trim() || appliedCoupon ? "inline-flex" : "none";
    renderCrossSell();
    renderSavedOrderBar();
    updateProgressAndStepper();
    updateShippingProgress();
    updateMobileCta();
  }
  function renderCrossSell() {
    const suggestion = getCrossSellSuggestion();
    if (!suggestion) {
      crossSellBox.style.display = "none";
      crossSellBox.innerHTML = "";
      return;
    }
    const p = productMap.get(suggestion.id);
    if (!p) {
      crossSellBox.style.display = "none";
      crossSellBox.innerHTML = "";
      return;
    }
    crossSellBox.style.display = "flex";
    crossSellBox.innerHTML = `<span>${escapeHtml(suggestion.text)}</span><button type="button" class="btn btn-small btn-outline" id="crossSellAddBtn">أضف ${escapeHtml(p.name)}</button>`;
    const btn = document.getElementById("crossSellAddBtn");
    if (btn)
      btn.addEventListener("click", () => addToCart(suggestion.id, 1));
  }
  function renderSavedOrderBar() {
    const last = loadLastOrder();
    if (last && Array.isArray(last.cart) && last.cart.length) {
      savedOrderBar.style.display = "flex";
      const label = last.orderId ? `آخر طلب محفوظ (${last.orderId})` : "لديك طلب سابق محفوظ.";
      const textEl = document.getElementById("savedOrderText");
      if (textEl)
        textEl.textContent = label;
    } else {
      savedOrderBar.style.display = "none";
    }
  }
  function bindProductControls() {
    document.querySelectorAll(".product-card").forEach((card) => {
      const select = card.querySelector(".variant-select");
      const addBtn = card.querySelector(".add-to-cart");
      const plus = card.querySelector("[data-qty-plus]");
      const minus = card.querySelector("[data-qty-minus]");
      const qtyInput = card.querySelector(".qty-input");
      const priceEl = card.querySelector(".price");
      function syncVariant() {
        const id = getSelectedProductId(card);
        const p = productMap.get(id);
        if (!p)
          return;
        card.dataset.id = p.id;
        card.dataset.name = p.name;
        card.dataset.unit = p.unit;
        card.dataset.price = String(p.price);
        if (priceEl)
          priceEl.textContent = formatEGP(p.price);
        if (addBtn)
          addBtn.dataset.add = p.id;
      }
      if (select) {
        select.addEventListener("change", syncVariant);
        syncVariant();
      }
      if (plus)
        plus.addEventListener("click", () => setCardQty(card, getCardQty(card) + 1));
      if (minus)
        minus.addEventListener("click", () => setCardQty(card, getCardQty(card) - 1));
      if (qtyInput) {
        qtyInput.addEventListener("input", () => {
          if (qtyInput.value === "")
            return;
          const n = Math.floor(Number(qtyInput.value));
          if (Number.isFinite(n) && n < 1)
            qtyInput.value = "1";
        });
        qtyInput.addEventListener("blur", () => setCardQty(card, getCardQty(card)));
      }
      if (addBtn)
        addBtn.addEventListener("click", () => {
          addToCart(getSelectedProductId(card), getCardQty(card));
          setCardQty(card, 1);
        });
      if ((card.dataset.stock || "in").toLowerCase() === "out") {
        card.classList.add("is-out");
        if (addBtn) {
          addBtn.disabled = true;
          addBtn.textContent = "غير متاح";
        }
        card.querySelectorAll("[data-stock-badge]").forEach((b) => {
          b.textContent = "غير متاح";
          b.classList.remove("in");
          b.classList.add("out");
        });
      }
    });
  }
  function bindCartControls() {
    cartItemsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn)
        return;
      const key = btn.getAttribute("data-key");
      const action = btn.getAttribute("data-action");
      if (!key)
        return;
      if (action === "increase")
        updateQty(key, 1);
      if (action === "decrease")
        updateQty(key, -1);
      if (action === "remove")
        removeItem(key);
    });
  }
  function renderDeliveryOptions(filterText, opts) {
    const q = normalizeGovText(filterText || "");
    const resultsEl = document.getElementById("deliveryGovResults");
    const hiddenId = document.getElementById("deliveryAreaValue");
    const searchInput = document.getElementById("deliveryGovernorateSearch");
    if (!resultsEl || !hiddenId)
      return;
    const show = !!(opts && opts.show);
    if (!show) {
      resultsEl.classList.remove("open");
      resultsEl.innerHTML = "";
      return;
    }
    const items = DELIVERY_GOVERNORATES.map((g) => {
      const name = normalizeGovText(g.name);
      const idx = name.indexOf(q);
      const starts = q ? name.startsWith(q) : true;
      return { g, idx, starts, match: !q || idx !== -1 };
    }).filter((x) => x.match).sort((a, b) => {
      if (!q)
        return 0;
      if (a.starts !== b.starts)
        return a.starts ? -1 : 1;
      if (a.idx !== b.idx)
        return a.idx - b.idx;
      return a.g.name.localeCompare(b.g.name, "ar");
    }).map((x) => x.g);
    const selectedId = hiddenId.value;
    resultsEl.classList.add("open");
    if (!items.length) {
      resultsEl.innerHTML = '<div class="gov-empty">لا توجد محافظة بهذا الاسم.</div>';
      return;
    }
    resultsEl.innerHTML = items.map((g) => `
      <button type="button" class="gov-result-btn ${g.id === selectedId ? "is-selected" : ""}" data-gov-id="${escapeHtml(g.id)}" role="option" aria-selected="${g.id === selectedId ? "true" : "false"}">
        ${escapeHtml(g.name)} — ${formatEGP(g.fee)}
      </button>
    `).join("");
  }
  function applyGovernorateToAddress(govName, prevGovName) {
    const addressEl = document.getElementById("customerAddress");
    if (!addressEl)
      return;
    const current = (addressEl.value || "").trim();
    const gov = (govName || "").trim();
    if (!gov)
      return;
    if (!current) {
      addressEl.value = `${gov} - `;
      return;
    }
    const prev = (prevGovName || "").trim();
    if (prev) {
      const prevNorm = normalizeGovText(prev);
      const currentNorm = normalizeGovText(current);
      if (currentNorm === prevNorm || currentNorm === normalizeGovText(`${prev} -`)) {
        addressEl.value = `${gov} - `;
        return;
      }
      const prefixes = [prev + " - ", prev + "-", prev + "،", prev + ", ", prev + " "];
      for (const prefix of prefixes) {
        if (current.startsWith(prefix)) {
          addressEl.value = gov + " - " + current.slice(prefix.length).trimStart();
          return;
        }
      }
    }
  }
  function selectGovernorate(id, opts) {
    const g = DELIVERY_GOVERNORATES.find((x) => x.id === id);
    if (!g)
      return;
    const hiddenId = document.getElementById("deliveryAreaValue");
    const searchInput = document.getElementById("deliveryGovernorateSearch");
    const resultsEl = document.getElementById("deliveryGovResults");
    const prev = getSelectedGovernorate();
    if (hiddenId)
      hiddenId.value = g.id;
    if (searchInput)
      searchInput.value = g.name;
    applyGovernorateToAddress(g.name, prev ? prev.name : "");
    if (resultsEl) {
      resultsEl.classList.remove("open");
      resultsEl.innerHTML = "";
    }
    syncDeliveryFeeUI();
    render();
  }
  function bindDelivery() {
    const searchInput = document.getElementById("deliveryGovernorateSearch");
    const resultsEl = document.getElementById("deliveryGovResults");
    const hiddenId = document.getElementById("deliveryAreaValue");
    if (hiddenId && !hiddenId.value)
      hiddenId.value = "cairo";
    const initial = getSelectedGovernorate();
    if (searchInput && !searchInput.value)
      searchInput.value = initial.name;
    if (hiddenId)
      hiddenId.value = initial.id;
    syncDeliveryFeeUI();
    renderDeliveryOptions("", { show: false });
    if (resultsEl) {
      resultsEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-gov-id]");
        if (!btn)
          return;
        selectGovernorate(btn.getAttribute("data-gov-id"));
      });
    }
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        const q = normalizeGovText(searchInput.value);
        const exact = DELIVERY_GOVERNORATES.find((g) => normalizeGovText(g.name) === q);
        if (exact) {
          if (hiddenId)
            hiddenId.value = exact.id;
          syncDeliveryFeeUI();
          render();
        }
        renderDeliveryOptions(searchInput.value, { show: true });
      });
      searchInput.addEventListener("focus", () => {
        if (searchInput.value.trim())
          renderDeliveryOptions(searchInput.value, { show: true });
      });
      searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          renderDeliveryOptions("", { show: false });
          searchInput.blur();
        }
      });
    }
    document.addEventListener("click", (e) => {
      const wrap = e.target.closest(".delivery-governorate-wrap");
      if (!wrap)
        renderDeliveryOptions("", { show: false });
    });
    deliveryInput.addEventListener("input", () => {
      syncDeliveryFeeUI();
      render();
    });
  }
  function bindCoupon() {
    const clearCouponBtn = document.getElementById("clearCouponBtn");
    function syncCouponClearBtn() {
      if (!clearCouponBtn)
        return;
      const hasValue = !!(couponInput.value.trim() || appliedCoupon);
      clearCouponBtn.style.display = hasValue ? "inline-flex" : "none";
    }
    function apply() {
      const code = couponInput.value.trim().toUpperCase();
      if (!code) {
        appliedCoupon = "";
        saveCoupon("");
        setCouponFeedback("", false);
        syncCouponClearBtn();
        render();
        return;
      }
      if (!coupons[code]) {
        appliedCoupon = "";
        saveCoupon("");
        setCouponFeedback("كود الخصم غير صحيح. مثال: MAZAK10", true);
        syncCouponClearBtn();
        render();
        return;
      }
      appliedCoupon = code;
      saveCoupon(code);
      setCouponFeedback(`تم تطبيق الكوبون (${coupons[code].label}).`, false);
      syncCouponClearBtn();
      render();
    }
    function clearCoupon() {
      couponInput.value = "";
      appliedCoupon = "";
      saveCoupon("");
      setCouponFeedback("", false);
      syncCouponClearBtn();
      render();
    }
    applyCouponBtn.addEventListener("click", apply);
    couponInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        apply();
      }
    });
    couponInput.addEventListener("input", syncCouponClearBtn);
    if (clearCouponBtn)
      clearCouponBtn.addEventListener("click", clearCoupon);
    syncCouponClearBtn();
  }
  let reservedOrderId = "";
  let orderIdRequestInFlight = false;
  function reserveOrderId() {
    if (reservedOrderId || orderIdRequestInFlight || !ORDER_WEBHOOK_URL)
      return;
    orderIdRequestInFlight = true;
    fetch(`${ORDER_WEBHOOK_URL}?action=next`, { method: "GET", cache: "no-store" }).then((res) => res.json()).then((res) => {
      const n = Number(res && res.orderNumber);
      if (res && res.ok && Number.isFinite(n) && n >= 1001)
        reservedOrderId = `Mazak-${n}`;
    }).catch(() => {}).finally(() => {
      orderIdRequestInFlight = false;
    });
  }
  function makeOrderId() {
    if (reservedOrderId) {
      const id = reservedOrderId;
      reservedOrderId = "";
      reserveOrderId();
      return id;
    }
    const d = new Date;
    const pad = (n) => String(n).padStart(2, "0");
    const date = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const time = `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    return `Mazak-${date}-${time}`;
  }
  function getSelectedGovernorate() {
    const id = (document.getElementById("deliveryAreaValue")?.value || "").trim();
    return DELIVERY_GOVERNORATES.find((g) => g.id === id) || DELIVERY_GOVERNORATES.find((g) => g.id === "cairo") || DELIVERY_GOVERNORATES[0];
  }
  function getDeliveryAreaLabel() {
    const g = getSelectedGovernorate();
    return g ? g.name : "";
  }
  function buildOrderMessage(formData, orderId) {
    const t = getTotals();
    const now = new Date;
    const dt = now.toLocaleString("ar-EG", { hour12: true });
    const lines = [];
    lines.push("السلام عليكم،");
    lines.push("عايز أعمل طلب من Mazak:");
    lines.push("");
    lines.push(`رقم الطلب: ${orderId}`);
    lines.push(`وقت الطلب: ${dt}`);
    lines.push("");
    lines.push("الطلب:");
    cart.forEach((item) => {
      if (item.kind === "bundle") {
        const b = bundles[item.id];
        if (!b)
          return;
        lines.push(`- ${b.name} × ${item.qty} = ${formatEGP(b.price * item.qty)}`);
        lines.push(`  (${b.itemsLabel})`);
        return;
      }
      const p = productMap.get(item.id);
      if (!p)
        return;
      lines.push(`- ${p.name} (${p.unit}) × ${item.qty} = ${formatEGP(p.price * item.qty)}`);
    });
    lines.push("");
    lines.push(`إجمالي المنتجات: ${formatEGP(t.subtotal)}`);
    if (t.discount > 0)
      lines.push(`الخصم (${appliedCoupon}): - ${formatEGP(t.discount)}`);
    lines.push(`الإجمالي: ${formatEGP(t.total)}`);
    lines.push(`المقدم المطلوب (20%): ${formatEGP(t.deposit)}`);
    lines.push(`المتبقي عند الاستلام: ${formatEGP(t.remaining)}`);
    lines.push("");
    lines.push("بيانات العميل:");
    lines.push(`الاسم: ${formData.name}`);
    lines.push(`رقم التليفون: ${formData.phone}`);
    lines.push(`العنوان: ${formData.address}`);
    if (formData.deliveryTime)
      lines.push(`وقت التوصيل المفضل: ${formData.deliveryTime}`);
    if (formData.deliveryTimeAlt)
      lines.push(`وقت بديل: ${formData.deliveryTimeAlt}`);
    if (formData.isGift)
      lines.push(`هدية: نعم${formData.giftNote ? ` - رسالة الهدية: ${formData.giftNote}` : ""}`);
    if (formData.notes)
      lines.push(`ملاحظات: ${formData.notes}`);
    lines.push("");
    lines.push("الدفع:");
    const pm = getSelectedPaymentMethod();
    lines.push(`طريقة دفع المقدم: ${getPaymentMethodLabel(pm)}`);
    lines.push(`وجهة التحويل: ${getPaymentDestination(pm)}`);
    if (formData.paymentReference)
      lines.push(`الرقم المرجعي للتحويل: ${formData.paymentReference}`);
    lines.push(`المقدم المطلوب تحويله (20%): ${formatEGP(t.deposit)}`);
    lines.push("سأرفق صورة/إيصال التحويل في واتساب للتأكيد.");
    return lines.join(`
`);
  }
  function showError(message) {
    formErrorEl.textContent = message;
  }
  function clearError() {
    formErrorEl.textContent = "";
  }
  function validate() {
    const name = document.getElementById("customerName").value.trim();
    const phone = document.getElementById("customerPhone").value.trim();
    const address = document.getElementById("customerAddress").value.trim();
    const notes = document.getElementById("customerNotes").value.trim();
    const isGift = !!isGiftEl.checked;
    const giftNote = giftNoteEl.value.trim();
    const deliveryTime = deliveryTimeEl ? deliveryTimeEl.value.trim() : "";
    const deliveryTimeAlt = deliveryTimeAltEl ? deliveryTimeAltEl.value.trim() : "";
    const paymentMethod = getSelectedPaymentMethod();
    const paymentReference = (paymentReferenceEl?.value || "").trim();
    if (cart.length === 0) {
      showError("السلة فارغة. أضف منتجًا واحدًا على الأقل قبل إرسال الطلب.");
      document.getElementById("products").scrollIntoView({ behavior: "smooth", block: "start" });
      return null;
    }
    const t = getTotals();
    if (t.subtotal < MIN_ORDER_SUBTOTAL) {
      showError(`الحد الأدنى للطلب ${formatEGP(MIN_ORDER_SUBTOTAL)}.`);
      return null;
    }
    if (!name) {
      showError("من فضلك اكتب الاسم.");
      document.getElementById("customerName").focus();
      return null;
    }
    const nameParts = name.split(/\s+/).filter(Boolean);
    if (nameParts.length < 2) {
      showError("الاسم لازم يكون من خانتين على الأقل (مثال: علي احمد).");
      document.getElementById("customerName").focus();
      return null;
    }
    if (!phone) {
      showError("من فضلك اكتب رقم التليفون.");
      document.getElementById("customerPhone").focus();
      return null;
    }
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 11) {
      showError("رقم التليفون لازم يكون 11 رقم (مثال: 01091533884).");
      document.getElementById("customerPhone").focus();
      return null;
    }
    if (!address) {
      showError("من فضلك اكتب العنوان بالتفصيل.");
      document.getElementById("customerAddress").focus();
      return null;
    }
    if (address.length < 8) {
      showError("اكتب العنوان بالتفصيل أكثر (منطقة/شارع/علامة مميزة).");
      document.getElementById("customerAddress").focus();
      return null;
    }
    if (!depositConfirmedEl || !depositConfirmedEl.checked) {
      showError("من فضلك فعّل مربع تأكيد تحويل المقدم قبل إرسال الطلب.");
      depositConfirmedEl?.focus();
      return null;
    }
    clearError();
    return { name, phone, address, notes, isGift, giftNote, deliveryTime, deliveryTimeAlt, depositConfirmed: true, paymentMethod, paymentReference };
  }
  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }
  function syncPaymentMethodUI() {
    const instapayAvailable = !!(INSTAPAY_IPA || INSTAPAY_LINK);
    const instapayWrap = document.getElementById("instapayOptionWrap");
    if (instapayWrap)
      instapayWrap.style.display = instapayAvailable ? "" : "none";
    const instapayNote = document.getElementById("instapayNote");
    if (instapayNote)
      instapayNote.style.display = instapayAvailable ? "none" : "block";
    const method = getSelectedPaymentMethod();
    if (cashPanelEl)
      cashPanelEl.style.display = method === "cash" ? "block" : "none";
    if (instapayPanelEl)
      instapayPanelEl.style.display = method === "instapay" ? "block" : "none";
    if (paymentReferenceWrapEl)
      paymentReferenceWrapEl.style.display = method === "instapay" ? "flex" : "none";
    if (cashNumberEl)
      cashNumberEl.textContent = CASH_NUMBER;
    if (instapayValueEl) {
      const value = INSTAPAY_IPA || INSTAPAY_LINK || CASH_NUMBER;
      instapayValueEl.textContent = value;
    }
    if (copyInstapayBtn) {
      copyInstapayBtn.disabled = false;
      copyInstapayBtn.style.display = "inline-flex";
    }
    if (openInstapayBtn) {
      if (INSTAPAY_LINK) {
        openInstapayBtn.href = INSTAPAY_LINK;
        openInstapayBtn.style.display = "inline-flex";
      } else {
        openInstapayBtn.style.display = "none";
      }
    }
    if (method !== "instapay" && paymentReferenceEl)
      paymentReferenceEl.value = "";
  }
  function bindPaymentMethod() {
    syncPaymentMethodUI();
    paymentMethodRadios().forEach((el) => {
      el.addEventListener("change", () => {
        syncPaymentMethodUI();
        render();
      });
    });
  }
  function bindCopy() {
    copyCashBtn.addEventListener("click", async () => {
      try {
        const ok = await copyText(CASH_NUMBER);
        setCopyFeedback(copyCashFeedbackEl, ok ? "تم نسخ رقم فودافون كاش." : "لم يتم النسخ، انسخ الرقم يدويًا.");
      } catch {
        setCopyFeedback(copyCashFeedbackEl, "لم يتم النسخ، انسخ الرقم يدويًا.");
      }
    });
    if (copyInstapayBtn) {
      copyInstapayBtn.addEventListener("click", async () => {
        const value = INSTAPAY_IPA || INSTAPAY_LINK || CASH_NUMBER;
        try {
          const ok = await copyText(value);
          setCopyFeedback(copyInstapayFeedbackEl, ok ? "تم نسخ بيانات InstaPay." : "لم يتم النسخ، انسخ البيانات يدويًا.");
        } catch {
          setCopyFeedback(copyInstapayFeedbackEl, "لم يتم النسخ، انسخ البيانات يدويًا.");
        }
      });
    }
    if (copyOrderBtn) {
      copyOrderBtn.addEventListener("click", async () => {
        const data = validate();
        if (!data)
          return;
        const orderId = makeOrderId();
        const message = buildOrderMessage(data, orderId);
        saveLastOrder({ orderId, createdAt: new Date().toISOString(), cart: cart.slice(), message });
        renderSavedOrderBar();
        try {
          const ok = await copyText(message);
          setCopyFeedback(copyOrderFeedbackEl, ok ? `تم نسخ ملخص الطلب (${orderId}).` : "لم يتم النسخ، حاول مرة أخرى.");
        } catch {
          setCopyFeedback(copyOrderFeedbackEl, "لم يتم النسخ، حاول مرة أخرى.");
        }
      });
    }
  }
  function openWhatsAppForOrder(data, orderId) {
    saveCustomer(data);
    const message = buildOrderMessage(data, orderId);
    saveLastOrder({ orderId, createdAt: new Date().toISOString(), cart: cart.slice(), message });
    renderSavedOrderBar();
    const t = getTotals();
    const items = cart.map((item) => {
      if (item.kind === "bundle") {
        const b = bundles[item.id];
        return b ? { name: b.name, qty: item.qty, price: b.price } : null;
      }
      const p = productMap.get(item.id);
      return p ? { name: `${p.name} (${p.unit})`, qty: item.qty, price: p.price } : null;
    }).filter(Boolean);
    sendOrderToSheet({
      orderId,
      createdAt: new Date().toISOString(),
      name: data.name,
      phone: data.phone,
      address: data.address,
      governorate: getDeliveryAreaLabel(),
      items,
      subtotal: t.subtotal,
      discount: t.discount,
      coupon: appliedCoupon || "",
      delivery: t.delivery,
      total: t.total,
      deposit: t.deposit,
      paymentMethod: getPaymentMethodLabel(getSelectedPaymentMethod()),
      deliveryTime: data.deliveryTime || "",
      gift: data.isGift ? data.giftNote || "نعم" : "",
      notes: data.notes || "",
      orderMessage: message,
      page: window.location.href.split("#")[0]
    });
    trackEvent("submit_order", { currency: "EGP", value: t.total, items: items.length, order_id: orderId });
    const url = `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener");
  }
  function renderPreview(data, orderId) {
    const t = getTotals();
    const previewBody = document.getElementById("previewBody");
    if (!previewBody)
      return;
    const items = cart.map((item) => {
      if (item.kind === "bundle") {
        const b = bundles[item.id];
        if (!b)
          return "";
        return `<li>${escapeHtml(b.name)} × ${item.qty} — ${formatEGP(b.price * item.qty)}</li>`;
      }
      const p = productMap.get(item.id);
      if (!p)
        return "";
      return `<li>${escapeHtml(p.name)} (${escapeHtml(p.unit)}) × ${item.qty} — ${formatEGP(p.price * item.qty)}</li>`;
    }).join("");
    previewBody.innerHTML = `
      <div class="preview-box">
        <h4>الطلب (${escapeHtml(orderId)})</h4>
        <ul class="preview-list">${items}</ul>
      </div>
      <div class="preview-box">
        <h4>الحساب</h4>
        <div class="preview-list" style="padding:0;list-style:none;">
          <div>إجمالي المنتجات: <strong>${formatEGP(t.subtotal)}</strong></div>
          ${t.discount > 0 ? `<div>الخصم: <strong>- ${formatEGP(t.discount)}</strong></div>` : ""}
          <div class="preview-total">الإجمالي: ${formatEGP(t.total)}</div>
          <div>المقدم (20%): <strong>${formatEGP(t.deposit)}</strong></div>
          <div>المتبقي: <strong>${formatEGP(t.remaining)}</strong></div>
        </div>
      </div>
      <div class="preview-box">
        <h4>بيانات العميل</h4>
        <div class="preview-list" style="padding:0;list-style:none;">
          <div>الاسم: ${escapeHtml(data.name)}</div>
          <div>التليفون: ${escapeHtml(data.phone)}</div>
          <div>العنوان: ${escapeHtml(data.address)}</div>
          ${data.deliveryTime ? `<div>وقت التوصيل: ${escapeHtml(data.deliveryTime)}</div>` : ""}
          ${data.deliveryTimeAlt ? `<div>وقت بديل: ${escapeHtml(data.deliveryTimeAlt)}</div>` : ""}
          ${data.isGift ? `<div>هدية: نعم ${data.giftNote ? `- ${escapeHtml(data.giftNote)}` : ""}</div>` : ""}
          ${data.notes ? `<div>ملاحظات: ${escapeHtml(data.notes)}</div>` : ""}
        </div>
      </div>`;
  }
  let reopenDrawerAfterPreview = false;
  function openPreviewModal(opts) {
    const modal = document.getElementById("previewModal");
    if (!modal)
      return;
    const drawer = document.getElementById("checkoutDrawer");
    reopenDrawerAfterPreview = !!(drawer && drawer.classList.contains("open"));
    if (reopenDrawerAfterPreview)
      closeCheckoutDrawer();
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function closePreviewModal(opts) {
    const modal = document.getElementById("previewModal");
    if (!modal)
      return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (opts && opts.reopenDrawer && reopenDrawerAfterPreview) {
      reopenDrawerAfterPreview = false;
      openCheckoutDrawer();
    } else {
      reopenDrawerAfterPreview = false;
    }
  }
  function bindPreview() {
    const previewBtn = document.getElementById("previewOrderBtn");
    const closeBtn = document.getElementById("previewClose");
    const editBtn = document.getElementById("previewEditBtn");
    const confirmBtn = document.getElementById("previewConfirmBtn");
    const modal = document.getElementById("previewModal");
    let pending = null;
    if (previewBtn) {
      previewBtn.addEventListener("click", () => {
        const data = validate();
        if (!data)
          return;
        const orderId = makeOrderId();
        pending = { data, orderId };
        renderPreview(data, orderId);
        openPreviewModal();
      });
    }
    if (closeBtn)
      closeBtn.addEventListener("click", () => closePreviewModal());
    if (editBtn)
      editBtn.addEventListener("click", () => closePreviewModal({ reopenDrawer: true }));
    if (confirmBtn)
      confirmBtn.addEventListener("click", () => {
        if (!pending)
          return;
        openWhatsAppForOrder(pending.data, pending.orderId);
        closePreviewModal();
        pending = null;
      });
    if (modal)
      modal.addEventListener("click", (e) => {
        if (e.target === modal)
          closePreviewModal();
      });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const previewOpen = modal && modal.classList.contains("open");
        if (previewOpen)
          closePreviewModal();
      }
    });
  }
  function bindForm() {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = validate();
      if (!data)
        return;
      openWhatsAppForOrder(data, makeOrderId());
    });
    ["customerName", "customerPhone", "customerAddress", "customerNotes", "giftNote", "deliveryTimeAlt"].forEach((id) => {
      const el = document.getElementById(id);
      if (el)
        el.addEventListener("input", () => {
          clearError();
          updateProgressAndStepper();
          updateMobileCta();
        });
    });
    if (deliveryTimeEl)
      deliveryTimeEl.addEventListener("change", () => {
        clearError();
        updateProgressAndStepper();
        updateMobileCta();
      });
    if (depositConfirmedEl)
      depositConfirmedEl.addEventListener("change", () => {
        clearError();
        render();
        updateProgressAndStepper();
        updateMobileCta();
        if (depositConfirmedEl.checked)
          reserveOrderId();
      });
    function syncGiftNote() {
      giftNoteWrap.style.display = isGiftEl.checked ? "flex" : "none";
    }
    isGiftEl.addEventListener("change", () => {
      syncGiftNote();
      clearError();
    });
    syncGiftNote();
    ["customerName", "customerPhone", "customerAddress"].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener("input", () => {
        saveCustomer({ name: document.getElementById("customerName").value.trim(), phone: document.getElementById("customerPhone").value.trim(), address: document.getElementById("customerAddress").value.trim() });
      });
    });
  }
  function restoreCustomer() {
    const c = loadCustomer();
    if (!c)
      return;
    if (c.name)
      document.getElementById("customerName").value = c.name;
    if (c.phone)
      document.getElementById("customerPhone").value = c.phone;
    if (c.address)
      document.getElementById("customerAddress").value = c.address;
  }
  function bindBundles() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-bundle]");
      if (!btn)
        return;
      e.preventDefault();
      const key = btn.getAttribute("data-bundle");
      const ok = addBundleToCart(key, 1);
      if (!ok) {
        setFeedback("تعذر إضافة الباقة. جرّب تحديث الصفحة.");
        return;
      }
      const original = btn.textContent;
      btn.textContent = "تمت الإضافة ✓";
      btn.disabled = true;
      window.setTimeout(() => {
        btn.textContent = original;
        btn.disabled = false;
      }, 1200);
    });
  }
  function bindBanner() {
    const banner = document.getElementById("promoBanner");
    const closeBtn = document.getElementById("promoBannerClose");
    if (!banner)
      return;
    try {
      if (localStorage.getItem(BANNER_KEY) === "1")
        banner.classList.add("hidden");
    } catch {}
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        const height = banner.offsetHeight;
        banner.style.height = `${height}px`;
        banner.style.overflow = "hidden";
        banner.style.transition = "height .28s ease, opacity .2s ease";
        banner.offsetHeight;
        banner.style.height = "0px";
        banner.style.opacity = "0";
        window.setTimeout(() => {
          banner.classList.add("hidden");
          banner.style.cssText = "";
        }, 300);
        try {
          localStorage.setItem(BANNER_KEY, "1");
        } catch {}
      });
    }
  }
  function bindClearCart() {
    const btn = document.getElementById("clearCartBtn");
    if (!btn)
      return;
    btn.addEventListener("click", () => {
      if (!cart.length)
        return;
      cart = [];
      saveCart();
      render();
      setFeedback("تم تفريغ السلة.");
    });
  }
  function bindClearForm() {
    const btn = document.getElementById("clearFormBtn");
    if (!btn)
      return;
    btn.addEventListener("click", () => {
      const nameEl = document.getElementById("customerName");
      const phoneEl = document.getElementById("customerPhone");
      const addressEl = document.getElementById("customerAddress");
      const notesEl = document.getElementById("customerNotes");
      const giftEl = document.getElementById("isGift");
      const giftNoteEl = document.getElementById("giftNote");
      const giftWrap = document.getElementById("giftNoteWrap");
      const deliveryTimeEl = document.getElementById("deliveryTime");
      const deliveryTimeAltEl = document.getElementById("deliveryTimeAlt");
      const govSearch = document.getElementById("deliveryGovernorateSearch");
      const govId = document.getElementById("deliveryAreaValue");
      const govResults = document.getElementById("deliveryGovResults");
      if (nameEl)
        nameEl.value = "";
      if (phoneEl)
        phoneEl.value = "";
      if (addressEl)
        addressEl.value = "";
      if (notesEl)
        notesEl.value = "";
      if (giftEl)
        giftEl.checked = false;
      if (giftNoteEl)
        giftNoteEl.value = "";
      if (giftWrap)
        giftWrap.style.display = "none";
      if (deliveryTimeEl)
        deliveryTimeEl.value = "";
      if (deliveryTimeAltEl)
        deliveryTimeAltEl.value = "";
      if (govId)
        govId.value = "cairo";
      if (govSearch)
        govSearch.value = "القاهرة";
      if (govResults) {
        govResults.classList.remove("open");
        govResults.innerHTML = "";
      }
      if (deliveryInput)
        deliveryInput.value = "50";
      if (depositConfirmedEl)
        depositConfirmedEl.checked = false;
      try {
        localStorage.removeItem(CUSTOMER_KEY);
      } catch {}
      clearError();
      render();
      setFeedback("تم تفريغ البيانات.");
    });
  }
  function bindMobileCta() {
    const btn = document.getElementById("mobileCartCta");
    if (!btn)
      return;
    btn.addEventListener("click", () => {
      const action = btn.dataset.action;
      if (action === "browse") {
        document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (action === "checkout") {
        openCheckoutDrawer("customerName");
        return;
      }
      if (action === "review") {
        document.getElementById("previewOrderBtn")?.click();
      }
    });
  }
  function bindFormOrderButton() {
    const a = document.getElementById("formOrderBtn");
    if (!a)
      return;
    if (ORDER_FORM_URL) {
      a.href = ORDER_FORM_URL;
      a.style.display = "";
    } else {
      a.style.display = "none";
    }
  }
  function bindReorder() {
    reorderBtn.addEventListener("click", () => {
      const last = loadLastOrder();
      if (!last || !Array.isArray(last.cart) || !last.cart.length) {
        setFeedback("لا يوجد طلب سابق محفوظ.");
        return;
      }
      cart = last.cart.map(normalizeCartItem).filter(Boolean);
      saveCart();
      render();
      setFeedback("تمت استعادة آخر طلب إلى السلة.");
      document.getElementById("checkout").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    if (resendLastOrderBtn) {
      resendLastOrderBtn.addEventListener("click", () => {
        const last = loadLastOrder();
        if (!last || !last.message) {
          setFeedback("لا يوجد طلب سابق محفوظ للإرسال.");
          return;
        }
        const url = `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(last.message)}`;
        window.open(url, "_blank", "noopener");
      });
    }
  }
  function buildPrintableHtml(formData, orderId) {
    const t = getTotals();
    const now = new Date().toLocaleString("ar-EG", { hour12: true });
    const rows = cart.map((item) => {
      if (item.kind === "bundle") {
        const b = bundles[item.id];
        if (!b)
          return "";
        return `<tr><td>${escapeHtml(b.name)}<div style="color:#666;font-size:12px">${escapeHtml(b.itemsLabel)}</div></td><td>${item.qty}</td><td>${formatEGP(b.price)}</td><td>${formatEGP(b.price * item.qty)}</td></tr>`;
      }
      const p = productMap.get(item.id);
      if (!p)
        return "";
      return `<tr><td>${escapeHtml(p.name)} (${escapeHtml(p.unit)})</td><td>${item.qty}</td><td>${formatEGP(p.price)}</td><td>${formatEGP(p.price * item.qty)}</td></tr>`;
    }).join("");
    return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>طلب Mazak ${escapeHtml(orderId)}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;padding:24px;color:#222;line-height:1.7}h1{margin:0 0 8px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #ccc;padding:8px;text-align:right;vertical-align:top}th{background:#f5f5f5}.box{border:1px solid #ddd;padding:12px;border-radius:8px;margin:12px 0}.muted{color:#555}</style>
      </head><body>
      <h1>Mazak - ملخص طلب</h1>
      <div class="box"><div><strong>رقم الطلب:</strong> ${escapeHtml(orderId)}</div><div><strong>وقت الطلب:</strong> ${escapeHtml(now)}</div></div>
      <table><thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="box">
        <div><strong>إجمالي المنتجات:</strong> ${formatEGP(t.subtotal)}</div>
        ${t.discount > 0 ? `<div><strong>الخصم (${escapeHtml(appliedCoupon)}):</strong> - ${formatEGP(t.discount)}</div>` : ""}
        <div><strong>الإجمالي:</strong> ${formatEGP(t.total)}</div>
        <div><strong>المقدم المطلوب (20%):</strong> ${formatEGP(t.deposit)}</div>
        <div><strong>المتبقي عند الاستلام:</strong> ${formatEGP(t.remaining)}</div>
      </div>
      <div class="box">
        <div><strong>الاسم:</strong> ${escapeHtml(formData.name)}</div>
        <div><strong>رقم التليفون:</strong> ${escapeHtml(formData.phone)}</div>
        <div><strong>العنوان:</strong> ${escapeHtml(formData.address)}</div>
        ${formData.deliveryTime ? `<div><strong>وقت التوصيل المفضل:</strong> ${escapeHtml(formData.deliveryTime)}</div>` : ""}
        ${formData.deliveryTimeAlt ? `<div><strong>وقت بديل:</strong> ${escapeHtml(formData.deliveryTimeAlt)}</div>` : ""}
        ${formData.isGift ? `<div><strong>هدية:</strong> نعم ${formData.giftNote ? `- ${escapeHtml(formData.giftNote)}` : ""}</div>` : ""}
        ${formData.notes ? `<div><strong>ملاحظات:</strong> ${escapeHtml(formData.notes)}</div>` : ""}
      </div>
      <div class="box">
        <div><strong>طريقة دفع المقدم:</strong> ${escapeHtml(getPaymentMethodLabel(formData.paymentMethod || getSelectedPaymentMethod()))}</div>
        <div><strong>وجهة التحويل:</strong> <span dir="ltr">${escapeHtml(getPaymentDestination(formData.paymentMethod || getSelectedPaymentMethod()))}</span></div>
        ${formData.paymentReference ? `<div><strong>الرقم المرجعي للتحويل:</strong> ${escapeHtml(formData.paymentReference)}</div>` : ""}
        <div><strong>المقدم المطلوب:</strong> ${formatEGP(t.deposit)}</div>
        <div class="muted">يرجى إرفاق صورة/إيصال التحويل في واتساب للتأكيد.</div>
      </div>
      <p class="muted">Mazak</p>
      <script>window.onload=function(){window.print();}</script>
      </body></html>`;
  }
  function bindPrint() {
    printOrderBtn.addEventListener("click", () => {
      const data = validate();
      if (!data)
        return;
      const orderId = makeOrderId();
      const message = buildOrderMessage(data, orderId);
      saveLastOrder({ orderId, createdAt: new Date().toISOString(), cart: cart.slice(), message });
      renderSavedOrderBar();
      const html = buildPrintableHtml(data, orderId);
      const w = window.open("", "_blank");
      if (!w) {
        setCopyFeedback(copyOrderFeedbackEl, "المتصفح منع نافذة الطباعة. اسمح بالنوافذ المنبثقة ثم حاول مرة أخرى.");
        return;
      }
      w.document.open();
      w.document.write(html);
      w.document.close();
    });
  }
  function bindFollowup() {
    followupBtn.addEventListener("click", () => {
      const last = loadLastOrder();
      const text = last && last.orderId ? `السلام عليكم، أريد الاستفسار عن طلبي من Mazak رقم: ${last.orderId}` : "السلام عليكم، أريد الاستفسار عن طلبي من Mazak";
      const url = `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(text)}`;
      window.open(url, "_blank", "noopener");
    });
  }
  function encodeCartForShare(items) {
    const json = JSON.stringify(items);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }
  function decodeCartFromShare(token) {
    try {
      const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
      const pad = b64.length % 4 ? "=".repeat(4 - b64.length % 4) : "";
      const binary = atob(b64 + pad);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json);
      if (!Array.isArray(parsed))
        return [];
      return parsed.map(normalizeCartItem).filter(Boolean);
    } catch {
      return [];
    }
  }
  function loadCartFromUrl() {
    try {
      const url = new URL(window.location.href);
      const token = url.searchParams.get("cart");
      if (!token)
        return;
      const sharedCart = decodeCartFromShare(token);
      if (!sharedCart.length)
        return;
      cart = sharedCart;
      saveCart();
      url.searchParams.delete("cart");
      window.history.replaceState({}, "", url.toString());
      setFeedback("تم تحميل السلة من الرابط.");
    } catch {}
  }
  function getSiteBaseUrl() {
    const origin = window.location.origin;
    if (origin && origin !== "null")
      return `${origin}${window.location.pathname}`;
    return window.location.href.split("#")[0].split("?")[0];
  }
  function bindShare() {
    document.querySelectorAll("[data-share-product]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const key = btn.getAttribute("data-share-product");
        const card = btn.closest(".product-card");
        const name = card ? card.querySelector("h3")?.textContent || "منتج Mazak" : "منتج Mazak";
        const url = `${getSiteBaseUrl()}#product-${encodeURIComponent(key)}`;
        const title = `Mazak - ${name}`;
        const text = `شوف ${name} من Mazak`;
        try {
          if (navigator.share) {
            await navigator.share({ title, text, url });
            return;
          }
        } catch {}
        try {
          const ok = await copyText(url);
          setFeedback(ok ? `تم نسخ رابط ${name}.` : "لم يتم نسخ الرابط.");
        } catch {
          setFeedback("لم يتم نسخ الرابط.");
        }
      });
    });
    if (shareCartBtn) {
      shareCartBtn.addEventListener("click", async () => {
        if (!cart.length) {
          setCopyFeedback(shareCartFeedbackEl, "السلة فارغة.");
          setFeedback("السلة فارغة. أضف منتجات أولًا ثم شارك الرابط.");
          return;
        }
        const token = encodeCartForShare(cart);
        const url = `${getSiteBaseUrl()}?cart=${token}#checkout`;
        try {
          const ok = await copyText(url);
          const msg = ok ? "تم نسخ رابط السلة." : "لم يتم النسخ، جرّب مرة أخرى.";
          setCopyFeedback(shareCartFeedbackEl, msg);
          setFeedback(msg);
        } catch {
          setCopyFeedback(shareCartFeedbackEl, "لم يتم النسخ، جرّب مرة أخرى.");
          setFeedback("لم يتم نسخ رابط السلة.");
        }
      });
    }
  }
  function bindLightbox() {
    const lb = document.getElementById("lightbox");
    const lbImg = document.getElementById("lightboxImg");
    const closeBtn = document.getElementById("lightboxClose");
    function open(src, alt) {
      lbImg.src = src;
      lbImg.alt = alt || "";
      lb.classList.add("open");
      lb.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }
    function close() {
      lb.classList.remove("open");
      lb.setAttribute("aria-hidden", "true");
      lbImg.src = "";
      document.body.style.overflow = "";
    }
    document.querySelectorAll("[data-lightbox]").forEach((btn) => {
      btn.addEventListener("click", () => open(btn.getAttribute("data-lightbox"), btn.getAttribute("data-lightbox-alt")));
    });
    closeBtn.addEventListener("click", close);
    lb.addEventListener("click", (e) => {
      if (e.target === lb)
        close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lb.classList.contains("open"))
        close();
    });
  }
  function normalizeSearchText(value) {
    return String(value || "").toLowerCase().trim().replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
  }
  function bindSearch() {
    const input = document.getElementById("productSearch");
    const clearBtn = document.getElementById("clearSearchBtn");
    const emptyEl = document.getElementById("searchEmpty");
    if (!input)
      return;
    const cards = Array.from(document.querySelectorAll(".product-card"));
    const bundleCards = Array.from(document.querySelectorAll(".bundle-card"));
    const chips = Array.from(document.querySelectorAll(".filter-chip"));
    let activeCategory = "all";
    chips.forEach((chip) => {
      const key = chip.dataset.filter || "all";
      const count = key === "all" ? cards.length : cards.filter((c) => c.dataset.category === key).length;
      const countEl = chip.querySelector(".filter-count");
      if (countEl)
        countEl.textContent = String(count);
    });
    function apply() {
      const q = normalizeSearchText(input.value);
      let visible = 0;
      cards.forEach((card) => {
        const name = card.querySelector("h3")?.textContent || card.dataset.name || "";
        const desc = card.querySelector(".product-desc")?.textContent || "";
        const hay = normalizeSearchText(`${name} ${desc}`);
        const inCategory = activeCategory === "all" || card.dataset.category === activeCategory;
        const match = inCategory && (!q || hay.includes(q));
        card.classList.toggle("is-hidden", !match);
        card.style.display = "";
        if (match)
          visible += 1;
      });
      bundleCards.forEach((card) => {
        const text = normalizeSearchText(card.textContent || "");
        const match = !q || text.includes(q);
        card.style.display = match ? "" : "none";
      });
      if (emptyEl)
        emptyEl.style.display = (q || activeCategory !== "all") && visible === 0 ? "block" : "none";
      const carouselTrack = document.getElementById("productsCarousel");
      if (carouselTrack)
        carouselTrack.scrollLeft = 0;
      if (typeof window.updateCarouselButtons === "function")
        window.updateCarouselButtons();
    }
    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        activeCategory = chip.dataset.filter || "all";
        chips.forEach((c) => {
          const on = c === chip;
          c.classList.toggle("is-active", on);
          c.setAttribute("aria-pressed", on ? "true" : "false");
        });
        apply();
      });
    });
    input.addEventListener("input", apply);
    if (clearBtn)
      clearBtn.addEventListener("click", () => {
        input.value = "";
        apply();
        input.focus();
      });
    apply();
  }
  function bindProductsCarousel() {
    const track = document.getElementById("productsCarousel");
    const prevBtn = document.getElementById("prodPrevBtn");
    const nextBtn = document.getElementById("prodNextBtn");
    if (!track)
      return;
    const getStep = () => {
      const card = track.querySelector(".product-card:not(.is-hidden)");
      return card ? card.getBoundingClientRect().width + 20 : 340;
    };
    if (prevBtn) {
      prevBtn.addEventListener("click", (e) => {
        e.preventDefault();
        track.classList.remove("is-dragging");
        track.scrollBy({ left: getStep(), behavior: "smooth" });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", (e) => {
        e.preventDefault();
        track.classList.remove("is-dragging");
        track.scrollBy({ left: -getStep(), behavior: "smooth" });
      });
    }
    function updateCarouselButtons() {
      const visible = Array.from(track.querySelectorAll(".product-card")).filter((c) => !c.classList.contains("is-hidden"));
      const perView = window.innerWidth <= 600 ? 1 : window.innerWidth <= 960 ? 2 : 3;
      const show = visible.length > perView;
      if (prevBtn)
        prevBtn.style.display = show ? "flex" : "none";
      if (nextBtn)
        nextBtn.style.display = show ? "flex" : "none";
    }
    updateCarouselButtons();
    window.addEventListener("resize", updateCarouselButtons);
    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let moved = false;
    track.addEventListener("mousedown", (e) => {
      if (e.button !== 0 || e.target.closest("button, select, input"))
        return;
      isDown = true;
      moved = false;
      startX = e.pageX;
      startScroll = track.scrollLeft;
      track.classList.add("is-dragging");
    });
    window.addEventListener("mouseup", () => {
      if (!isDown)
        return;
      isDown = false;
      track.classList.remove("is-dragging");
    });
    track.addEventListener("mousemove", (e) => {
      if (!isDown)
        return;
      const walk = (e.pageX - startX) * 1.3;
      if (Math.abs(walk) > 6)
        moved = true;
      if (moved) {
        e.preventDefault();
        track.scrollLeft = startScroll - walk;
      }
    });
    track.addEventListener("click", (e) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    }, true);
    window.updateCarouselButtons = updateCarouselButtons;
  }
  function safeBind(name, fn) {
    try {
      fn();
    } catch (err) {
      console.error(`[Mazak] ${name} failed`, err);
    }
  }
  safeBind("initAnalytics", initAnalytics);
  safeBind("bindProductControls", bindProductControls);
  safeBind("bindCartControls", bindCartControls);
  safeBind("bindCoupon", bindCoupon);
  safeBind("bindPaymentMethod", bindPaymentMethod);
  safeBind("bindCopy", bindCopy);
  safeBind("bindForm", bindForm);
  safeBind("bindBundles", bindBundles);
  safeBind("bindReorder", bindReorder);
  safeBind("bindPrint", bindPrint);
  safeBind("bindFollowup", bindFollowup);
  safeBind("bindShare", bindShare);
  safeBind("bindLightbox", bindLightbox);
  safeBind("bindProductsCarousel", bindProductsCarousel);
  safeBind("bindSearch", bindSearch);
  safeBind("bindPreview", bindPreview);
  safeBind("bindBanner", bindBanner);
  safeBind("bindClearCart", bindClearCart);
  safeBind("bindClearForm", bindClearForm);
  safeBind("bindCheckoutDrawer", bindCheckoutDrawer);
  safeBind("bindMobileCta", bindMobileCta);
  safeBind("bindFormOrderButton", bindFormOrderButton);
  safeBind("restoreCustomer", restoreCustomer);
  safeBind("updateBundleSavings", updateBundleSavings);
  safeBind("loadCartFromUrl", loadCartFromUrl);
  safeBind("render", render);
  safeBind("updateProgressAndStepper", updateProgressAndStepper);
  safeBind("updateMobileCta", updateMobileCta);
})();

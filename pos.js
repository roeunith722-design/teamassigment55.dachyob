/* ============================================================
   pos.js — shopping cart, checkout, point of sale screen
   ============================================================ */

let posFilter = { cat: "all", q: "" };

function loadCart() {
  const base = { items: {}, customerId: "", discountType: "amount", discountValue: 0, payment: "cash", note: "" };
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY));
    if (raw && raw.items && typeof raw.items === "object") {
      return { ...base, ...raw, items: raw.items };
    }
  } catch (e) { /* ignore */ }
  return base;
}

let cart = loadCart();

function saveCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { /* ignore */ }
}

function cartLines() {
  return Object.entries(cart.items)
    .map(([id, qty]) => {
      const product = getProduct(id);
      const q = Math.max(0, Math.floor(Number(qty) || 0));
      return product && q > 0 ? { product, qty: q } : null;
    })
    .filter(Boolean);
}

function cartTotals() {
  const lines = cartLines();
  const subtotal = round2(lines.reduce((s, l) => s + l.product.price * l.qty, 0));
  const rawDiscount = cart.discountType === "percent"
    ? subtotal * Math.min(100, Math.max(0, Number(cart.discountValue) || 0)) / 100
    : Math.max(0, Number(cart.discountValue) || 0);
  const discount = round2(Math.min(subtotal, rawDiscount));
  const taxRate = Math.max(0, Number(db.settings.taxRate) || 0);
  const tax = round2((subtotal - discount) * taxRate / 100);
  const total = round2(subtotal - discount + tax);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  return { lines, subtotal, discount, tax, taxRate, total, count };
}

function addToCart(productId) {
  const p = getProduct(productId);
  if (!p) return;
  const current = Number(cart.items[productId]) || 0;
  if (p.stock <= 0) { toast("ទំនិញនេះអស់ស្តុកហើយ", "warn"); return; }
  if (current >= p.stock) { toast(`ស្តុកមិនគ្រប់គ្រាន់ — នៅសល់តែ ${p.stock}`, "warn"); return; }
  cart.items[productId] = current + 1;
  saveCart();
  paintPOSCart();
  paintPOSGrid();
  toast("បានបន្ថែមទៅកន្ត្រក ✓");
}

function changeQty(productId, delta) {
  const p = getProduct(productId);
  if (!p) return;
  const next = (Number(cart.items[productId]) || 0) + delta;
  if (next <= 0) { delete cart.items[productId]; }
  else if (next > p.stock) { toast(`ស្តុកនៅសល់តែ ${p.stock}`, "warn"); return; }
  else { cart.items[productId] = next; }
  saveCart();
  paintPOSCart();
  paintPOSGrid();
}

function removeCartLine(productId) {
  delete cart.items[productId];
  saveCart();
  paintPOSCart();
  paintPOSGrid();
}

function clearCart(silent = false) {
  cart.items = {};
  cart.customerId = "";
  cart.discountValue = 0;
  cart.discountType = "amount";
  cart.note = "";
  saveCart();
  if (!silent) {
    paintPOSCart();
    paintPOSGrid();
    toast("បានសម្អាតកន្ត្រក");
  }
}

function createOrder() {
  const t = cartTotals();
  if (!t.lines.length) return null;
  const customer = cart.customerId ? getCustomer(cart.customerId) : null;
  const now = new Date();
  const order = {
    id: uid("ord"),
    code: nextInvoiceNo(now),
    createdAt: now.toISOString(),
    customerId: customer ? customer.id : null,
    customerName: customer ? customer.name : "អតិថិជនទូទៅ",
    customerPhone: customer ? customer.phone || "" : "",
    items: t.lines.map(l => ({
      productId: l.product.id,
      name: l.product.name,
      price: l.product.price,
      cost: Number(l.product.cost) || 0,
      qty: l.qty,
      categoryId: l.product.categoryId,
    })),
    subtotal: t.subtotal,
    discount: t.discount,
    discountType: cart.discountType,
    discountValue: Number(cart.discountValue) || 0,
    taxRate: t.taxRate,
    tax: t.tax,
    total: t.total,
    payment: cart.payment,
    status: "completed",
    note: cart.note || "",
    cashier: db.settings.cashier || "អ្នកគិតលុយ",
  };

  order.items.forEach(it => {
    const p = getProduct(it.productId);
    if (p) p.stock = Math.max(0, (Number(p.stock) || 0) - it.qty);
  });

  db.orders.unshift(order);
  saveDB();
  clearCart(true);
  return order;
}

let cartEscBound = false;
function bindCartSheetKeys() {
  if (cartEscBound) return;
  cartEscBound = true;
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && $("#cartPanel")?.classList.contains("open")) closeCartSheet();
  });
}

/* ---------------- POS screen ---------------- */
function viewPOS() {
  const cats = db.categories;
  $("#view").innerHTML = `
    <div class="pos">
      <section class="catalog">
        <div class="catalog__head">
          <div class="search-box">
            ${icon("search")}
            <input class="input" id="posSearch" placeholder="ស្វែងរកទំនិញ ឬលេខកូដ SKU..." value="${esc(posFilter.q)}" autocomplete="off">
          </div>
          <div class="chips" id="posCats"></div>
        </div>
        <div class="product-grid" id="posGrid"></div>
      </section>

      <aside class="cart-panel" id="cartPanel">
        <div class="cart-panel__head">
          ${icon("pos")}
          <h2>កន្ត្រកទំនិញ</h2>
          <span class="cart-count" id="cartCount">0</span>
          <button class="btn btn--ghost btn--sm cart-clear" id="cartClear" type="button">សម្អាត</button>
          <button class="icon-btn cart-panel__close" id="cartSheetClose" type="button" aria-label="បិទកន្ត្រក">${icon("x")}</button>
        </div>

        <div class="cart-customer">
          <label for="cartCustomer">អតិថិជន</label>
          <div class="cart-customer__row">
            <select class="select" id="cartCustomer"></select>
            <button class="btn btn--ghost btn--icon" id="btnNewCustomer" type="button" title="បន្ថែមអតិថិជនថ្មី">${icon("plus")}</button>
          </div>
        </div>

        <div class="cart-lines" id="cartLines"></div>

        <div class="cart-foot">
          <div class="discount-row">
            <select class="select select--sm" id="discountType" aria-label="ប្រភេទបញ្ចុះតម្លៃ">
              <option value="amount">បញ្ចុះតម្លៃ ($)</option>
              <option value="percent">បញ្ចុះតម្លៃ (%)</option>
            </select>
            <input class="input input--sm" id="discountValue" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0">
          </div>
          <div id="cartTotals"></div>
          <div class="pay-methods" id="payMethods"></div>
          <button class="btn btn--primary btn--block btn--lg" id="btnCheckout" type="button">${icon("receipt")} គិតលុយ និងចេញវិក្កយបត្រ</button>
        </div>
      </aside>

      <button class="cart-fab" id="cartFab" type="button" aria-label="បើកកន្ត្រកទំនិញ">
        ${icon("pos")}
        <span class="cart-fab__count" id="cartFabCount">0</span>
        <span class="cart-fab__label">កន្ត្រក</span>
        <span class="cart-fab__total" id="cartFabTotal">$0.00</span>
      </button>
      <div class="cart-backdrop" id="cartBackdrop" hidden></div>
    </div>`;

  paintPOSCats();
  paintPOSGrid();
  paintPOSCart();

  $("#posSearch").addEventListener("input", e => {
    posFilter.q = e.target.value;
    paintPOSGrid();
  });

  $("#posCats").addEventListener("click", e => {
    const chip = e.target.closest("[data-cat]");
    if (!chip) return;
    posFilter.cat = chip.dataset.cat;
    paintPOSCats();
    paintPOSGrid();
  });

  $("#posGrid").addEventListener("click", e => {
    const card = e.target.closest("[data-add]");
    if (card) addToCart(card.dataset.add);
  });

  $("#cartLines").addEventListener("click", e => {
    const inc = e.target.closest("[data-inc]");
    const dec = e.target.closest("[data-dec]");
    const rm = e.target.closest("[data-rm]");
    if (inc) changeQty(inc.dataset.inc, 1);
    else if (dec) changeQty(dec.dataset.dec, -1);
    else if (rm) removeCartLine(rm.dataset.rm);
  });

  $("#cartCustomer").addEventListener("change", e => {
    cart.customerId = e.target.value;
    saveCart();
  });

  $("#btnNewCustomer").addEventListener("click", () => {
    if (typeof openCustomerModal === "function") {
      openCustomerModal(null, newCustomer => {
        cart.customerId = newCustomer.id;
        saveCart();
        viewPOS();
        toast("បានបន្ថែមអតិថិជនថ្មី ✓");
      });
    }
  });

  $("#discountType").addEventListener("change", e => {
    cart.discountType = e.target.value;
    if (cart.discountType === "percent") cart.discountValue = Math.min(100, Number(cart.discountValue) || 0);
    saveCart();
    paintPOSCart();
  });

  $("#discountValue").addEventListener("input", e => {
    cart.discountValue = Math.max(0, toNum(e.target.value));
    saveCart();
    paintPOSCart();
  });

  $("#payMethods").addEventListener("click", e => {
    const btn = e.target.closest("[data-pay]");
    if (!btn) return;
    cart.payment = btn.dataset.pay;
    saveCart();
    paintPOSCart();
  });

  $("#cartClear").addEventListener("click", () => {
    if (!cartLines().length) return;
    if (modalConfirm("សម្អាតកន្ត្រកទាំងអស់?")) clearCart();
  });

  $("#cartFab").addEventListener("click", openCartSheet);
  $("#cartSheetClose").addEventListener("click", closeCartSheet);
  $("#cartBackdrop").addEventListener("click", closeCartSheet);
  bindCartSheetKeys();

  $("#btnCheckout").addEventListener("click", () => {
    const t = cartTotals();
    if (!t.lines.length) { toast("កន្ត្រកទំនិញនៅទំនេរ", "warn"); return; }

    const invalid = t.lines.find(l => l.qty > l.product.stock);
    if (invalid) {
      t.lines.forEach(l => {
        if (l.qty > l.product.stock) {
          if (l.product.stock > 0) cart.items[l.product.id] = l.product.stock;
          else delete cart.items[l.product.id];
        }
      });
      saveCart();
      paintPOSCart();
      paintPOSGrid();
      toast(`ស្តុក "${invalid.product.name}" មិនគ្រប់គ្រាន់ — សូមពិនិត្យម្តងទៀត`, "warn");
      return;
    }

    const order = createOrder();
    if (!order) return;
    closeCartSheet();
    paintPOSCart();
    paintPOSGrid();
    invoiceModal(order);
    toast(`ការលក់បានជោគជ័យ · ${order.code}`);
  });
}

function openCartSheet() {
  const panel = $("#cartPanel");
  const back = $("#cartBackdrop");
  if (!panel) return;
  panel.classList.add("open");
  if (back) back.hidden = false;
  document.body.classList.add("no-scroll");
}

function closeCartSheet() {
  const panel = $("#cartPanel");
  const back = $("#cartBackdrop");
  if (panel) panel.classList.remove("open");
  if (back) back.hidden = true;
  if (!$("#modal") || $("#modal").hidden) document.body.classList.remove("no-scroll");
}

function paintPOSCats() {
  const all = db.categories.map(c => `
    <button class="chip ${posFilter.cat === c.id ? "active" : ""}" data-cat="${c.id}" type="button">
      ${c.icon} ${esc(c.name)} <span class="n">${productCountByCat(c.id)}</span>
    </button>`).join("");
  const box = $("#posCats");
  if (box) {
    box.innerHTML = `
      <button class="chip ${posFilter.cat === "all" ? "active" : ""}" data-cat="all" type="button">
        🛍️ ទាំងអស់ <span class="n">${db.products.length}</span>
      </button>${all}`;
  }
}

function paintPOSGrid() {
  const grid = $("#posGrid");
  if (!grid) return;
  const q = posFilter.q.trim().toLowerCase();
  const list = db.products
    .filter(p => p.active !== false)
    .filter(p => posFilter.cat === "all" || p.categoryId === posFilter.cat)
    .filter(p => {
      if (!q) return true;
      return [p.name, p.nameEn, p.sku, catName(p.categoryId)]
        .join(" ").toLowerCase().includes(q);
    });

  if (!list.length) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1">
      ${icon("search")}<strong>រកមិនឃើញទំនិញ</strong>សូមព្យាយាមស្វែងរកដោយឈ្មោះ ឬលេខកូដផ្សេងទៀត។
    </div>`;
    return;
  }

  grid.innerHTML = list.map(p => {
    const inCart = Number(cart.items[p.id]) || 0;
    const stock = Number(p.stock) || 0;
    const stockCls = stock <= 0 ? "out" : stock < 10 ? "low" : "";
    const stockText = stock <= 0 ? "អស់" : `សល់ ${stock}`;
    return `
      <button class="pcard ${stock <= 0 ? "out" : ""}" type="button" data-add="${p.id}" ${stock <= 0 ? "disabled" : ""} title="${esc(p.name)}">
        <span class="pcard__thumb">
          ${p.icon || "📦"}
          <span class="pcard__stock ${stockCls}">${stockText}</span>
          ${inCart ? `<span class="pcard__incart">${inCart}</span>` : ""}
        </span>
        <span class="pcard__name">${esc(p.name)}</span>
        <span class="pcard__meta">
          <span class="pcard__price">${money(p.price)}</span>
          <span class="pcard__add">${icon("plus")}</span>
        </span>
      </button>`;
  }).join("");
}

function paintPOSCart() {
  if (!$("#cartLines")) return;
  const t = cartTotals();

  $("#cartCount").textContent = t.count;
  const fabCount = $("#cartFabCount");
  if (fabCount) fabCount.textContent = t.count;
  const fabTotal = $("#cartFabTotal");
  if (fabTotal) fabTotal.textContent = money(t.total);

  const select = $("#cartCustomer");
  if (select) {
    select.innerHTML = `<option value="">អតិថិជនទូទៅ</option>` +
      db.customers.map(c => `<option value="${c.id}" ${cart.customerId === c.id ? "selected" : ""}>${esc(c.name)} · ${esc(c.phone || "")}</option>`).join("");
  }

  $("#cartLines").innerHTML = t.lines.length ? t.lines.map(({ product: p, qty }) => `
    <div class="cart-line">
      <div class="cart-line__thumb">${p.icon || "📦"}</div>
      <div>
        <div class="cart-line__top">
          <span class="cart-line__name">${esc(p.name)}</span>
          <button class="cart-line__x" data-rm="${p.id}" type="button" title="លុប">${icon("x")}</button>
        </div>
        <div class="cart-line__bottom">
          <div class="qty">
            <button data-dec="${p.id}" type="button" aria-label="បន្ថយ">−</button>
            <span>${qty}</span>
            <button data-inc="${p.id}" type="button" aria-label="បន្ថែម">+</button>
          </div>
          <span class="cart-line__price">${money(p.price * qty)}</span>
        </div>
      </div>
    </div>`).join("") : `
    <div class="cart-empty">
      ${icon("pos")}
      <div>កន្ត្រករបស់អ្នកនៅទំនេរ</div>
      <div style="font-size:11px;margin-top:2px">ចុចលើទំនិញ ដើម្បីបន្ថែមទៅកន្ត្រក</div>
    </div>`;

  $("#cartTotals").innerHTML = `
    <div class="totals">
      <div class="totals__row"><span>សរុបរង (${t.count} ទំនិញ)</span><span>${money(t.subtotal)}</span></div>
      ${t.discount > 0 ? `<div class="totals__row totals__row--discount"><span>បញ្ចុះតម្លៃ</span><span>-${money(t.discount)}</span></div>` : ""}
      ${t.tax > 0 ? `<div class="totals__row"><span>ពន្ធ VAT (${t.taxRate}%)</span><span>${money(t.tax)}</span></div>` : ""}
      <div class="totals__row totals__row--total"><span>សរុបរួម</span><span>${money(t.total)}</span></div>
      <div class="totals__khr">≈ ${moneyKHR(t.total)}</div>
    </div>`;

  const dType = $("#discountType");
  if (dType) dType.value = cart.discountType;
  const dVal = $("#discountValue");
  if (dVal && document.activeElement !== dVal) dVal.value = cart.discountValue || "";
  if (dVal) dVal.max = cart.discountType === "percent" ? "100" : "";

  $("#payMethods").innerHTML = [
    ["cash", "សាច់ប្រាក់", "cash"],
    ["aba", "ABA / ធនាគារ", "qr"],
    ["card", "កាត", "card"],
  ].map(([key, label, ic]) => `
    <button class="pay-btn ${cart.payment === key ? "active" : ""}" data-pay="${key}" type="button">
      ${icon(ic)}<span>${label}</span>
    </button>`).join("");

  $("#btnCheckout").disabled = t.lines.length === 0;
}

/* ============================================================
   admin.js — products & categories
   ============================================================ */

let productFilter = { q: "", cat: "all", stock: "all" };

function pageHead(title, sub, actions = "") {
  return `<div class="page-head">
    <div><h2>${title}</h2><p>${sub}</p></div>
    <div class="page-head__actions">${actions}</div>
  </div>`;
}

/* ---------------- Products ---------------- */
function viewProducts() {
  const lowCount = db.products.filter(p => Number(p.stock) > 0 && Number(p.stock) < 10).length;
  const outCount = db.products.filter(p => Number(p.stock) <= 0).length;

  $("#view").innerHTML = `
    ${pageHead("ផលិតផល", "គ្រប់គ្រងទំនិញ តម្លៃ និងស្តុកទាំងអស់", `
      <button class="btn btn--primary" id="btnAddProduct">${icon("plus")} បន្ថែមផលិតផល</button>
    `)}
    <div class="stats">
      <div class="stat">
        <div class="stat__label">${icon("box")} ផលិតផលសរុប</div>
        <div class="stat__value">${db.products.length}</div>
        <div class="stat__sub">ក្នុង ${db.categories.length} ប្រភេទ</div>
      </div>
      <div class="stat">
        <div class="stat__label">${icon("alert")} ស្តុកជិតអស់</div>
        <div class="stat__value">${lowCount}</div>
        <div class="stat__sub">នៅសល់តិចជាង ១០ ដុំ</div>
      </div>
      <div class="stat">
        <div class="stat__label">${icon("x")} អស់ស្តុក</div>
        <div class="stat__value">${outCount}</div>
        <div class="stat__sub">ត្រូវបំពេញបន្ថែម</div>
      </div>
      <div class="stat">
        <div class="stat__label">${icon("cash")} តម្លៃស្តុក</div>
        <div class="stat__value" style="font-size:19px">${money(stockValue())}</div>
        <div class="stat__sub">គិតតាមដើមទុន</div>
      </div>
    </div>

    <div class="panel">
      <div class="toolbar">
        <div class="toolbar__left">
          <div class="search-box">
            ${icon("search")}
            <input class="input" id="productSearch" placeholder="ស្វែងរកឈ្មោះ ឬ SKU..." value="${esc(productFilter.q)}">
          </div>
          <select class="select" id="productCat" style="width:auto">
            <option value="all">ប្រភេទទាំងអស់</option>
            ${db.categories.map(c => `<option value="${c.id}" ${productFilter.cat === c.id ? "selected" : ""}>${c.icon} ${esc(c.name)}</option>`).join("")}
          </select>
          <select class="select" id="productStock" style="width:auto">
            <option value="all">ស្តុកទាំងអស់</option>
            <option value="low" ${productFilter.stock === "low" ? "selected" : ""}>ស្តុកជិតអស់</option>
            <option value="out" ${productFilter.stock === "out" ? "selected" : ""}>អស់ស្តុក</option>
          </select>
        </div>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>ផលិតផល</th>
              <th>ប្រភេទ</th>
              <th class="r">តម្លៃលក់</th>
              <th class="r">ដើមទុន</th>
              <th class="c">ស្តុក</th>
              <th class="c">ស្ថានភាព</th>
              <th class="r">សកម្មភាព</th>
            </tr>
          </thead>
          <tbody id="productsBody"></tbody>
        </table>
      </div>
    </div>`;

  paintProducts();

  $("#btnAddProduct").addEventListener("click", () => openProductModal(null));
  $("#productSearch").addEventListener("input", e => { productFilter.q = e.target.value; paintProducts(); });
  $("#productCat").addEventListener("change", e => { productFilter.cat = e.target.value; paintProducts(); });
  $("#productStock").addEventListener("change", e => { productFilter.stock = e.target.value; paintProducts(); });

  $("#productsBody").addEventListener("click", e => {
    const btn = e.target.closest("[data-edit],[data-del]");
    if (!btn) return;
    if (btn.dataset.edit) openProductModal(btn.dataset.edit);
    if (btn.dataset.del) deleteProduct(btn.dataset.del);
  });
}

function paintProducts() {
  const q = productFilter.q.trim().toLowerCase();
  const list = db.products.filter(p => {
    if (productFilter.cat !== "all" && p.categoryId !== productFilter.cat) return false;
    const stock = Number(p.stock) || 0;
    if (productFilter.stock === "low" && !(stock > 0 && stock < 10)) return false;
    if (productFilter.stock === "out" && stock > 0) return false;
    if (!q) return true;
    return [p.name, p.nameEn, p.sku].join(" ").toLowerCase().includes(q);
  });

  const body = $("#productsBody");
  if (!body) return;
  if (!list.length) {
    body.innerHTML = `<tr><td colspan="7"><div class="empty">${icon("box")}<strong>រកមិនឃើញផលិតផល</strong>សូមកែលក្ខខណ្ឌស្វែងរក ឬបន្ថែមផលិតផលថ្មី។</div></td></tr>`;
    return;
  }

  body.innerHTML = list.map(p => {
    const stock = Number(p.stock) || 0;
    const stockBadge = stock <= 0
      ? `<span class="badge badge--bad">អស់ស្តុក</span>`
      : stock < 10
        ? `<span class="badge badge--warn">${stock} ដុំ</span>`
        : `<span class="badge badge--muted">${stock} ដុំ</span>`;
    return `<tr>
      <td>
        <div class="cell-prod">
          <div class="cell-prod__thumb">${p.icon || "📦"}</div>
          <div>
            <div class="cell-prod__name">${esc(p.name)}</div>
            <div class="cell-prod__sub">${esc(p.sku || "—")}${p.nameEn ? " · " + esc(p.nameEn) : ""}</div>
          </div>
        </div>
      </td>
      <td><span class="badge badge--gold">${catIcon(p.categoryId)} ${esc(catName(p.categoryId))}</span></td>
      <td class="r price">${money(p.price)}</td>
      <td class="r muted">${money(p.cost)}</td>
      <td class="c">${stockBadge}</td>
      <td class="c">${p.active === false ? '<span class="badge badge--muted">ផ្អាកលក់</span>' : '<span class="badge badge--ok">កំពុងលក់</span>'}</td>
      <td>
        <div class="row-actions">
          <button class="icon-btn" data-edit="${p.id}" title="កែប្រែ">${icon("edit")}</button>
          <button class="icon-btn icon-btn--danger" data-del="${p.id}" title="លុប">${icon("trash")}</button>
        </div>
      </td>
    </tr>`;
  }).join("");
}

function openProductModal(productId) {
  if (!db.categories.length) { toast("សូមបង្កើតប្រភេទទំនិញជាមុន", "warn"); return; }
  const p = productId ? getProduct(productId) : null;
  const nextSku = "MKH-" + String(db.products.length + 1).padStart(3, "0");
  const emojis = ["📦","📱","🎧","💻","👕","👟","🏠","💄","⚽","☕","🧴","🎒","🍳","🌾","🔋"];

  openModal({
    title: p ? "កែប្រែផលិតផល" : "បន្ថែមផលិតផលថ្មី",
    sub: p ? esc(p.name) : "បំពេញព័ត៌មានផលិតផលខាងក្រោម",
    size: "lg",
    body: `
      <form id="productForm" class="form-grid" autocomplete="off">
        <label class="field field--full"><span>ឈ្មោះផលិតផល <em>*</em></span>
          <input name="name" required maxlength="120" value="${esc(p?.name || "")}" placeholder="ឧ. Samsung Galaxy A55">
        </label>
        <label class="field"><span>ឈ្មោះជាភាសាអង់គ្លេស</span>
          <input name="nameEn" maxlength="120" value="${esc(p?.nameEn || "")}" placeholder="Optional">
        </label>
        <label class="field"><span>លេខកូដ SKU</span>
          <input name="sku" maxlength="40" value="${esc(p?.sku || nextSku)}">
        </label>
        <label class="field"><span>ប្រភេទ <em>*</em></span>
          <select name="categoryId" required>
            ${db.categories.map(c => `<option value="${c.id}" ${p?.categoryId === c.id ? "selected" : ""}>${c.icon} ${esc(c.name)}</option>`).join("")}
          </select>
        </label>
        <label class="field"><span>រូបតំណាង (Emoji)</span>
          <input name="icon" id="iconInput" maxlength="4" value="${esc(p?.icon || "📦")}">
          <div class="emoji-picker">
            ${emojis.map(e => `<button type="button" class="emoji-opt ${p?.icon === e ? "active" : ""}" data-emoji="${e}">${e}</button>`).join("")}
          </div>
        </label>
        <label class="field"><span>តម្លៃលក់ ($) <em>*</em></span>
          <input name="price" type="number" min="0" step="0.01" required value="${p ? p.price : ""}" placeholder="0.00">
        </label>
        <label class="field"><span>ដើមទុន ($)</span>
          <input name="cost" type="number" min="0" step="0.01" value="${p ? p.cost : ""}" placeholder="0.00">
        </label>
        <label class="field"><span>ចំនួនស្តុក</span>
          <input name="stock" type="number" min="0" step="1" value="${p ? p.stock : 0}">
        </label>
        <label class="field"><span>ស្ថានភាព</span>
          <select name="active">
            <option value="true" ${p?.active !== false ? "selected" : ""}>កំពុងលក់</option>
            <option value="false" ${p?.active === false ? "selected" : ""}>ផ្អាកលក់</option>
          </select>
        </label>
        <label class="field field--full"><span>កំណត់សម្គាល់</span>
          <textarea name="description" maxlength="300" placeholder="ព័ត៌មានបន្ថែមអំពីផលិតផល...">${esc(p?.description || "")}</textarea>
        </label>
      </form>`,
    foot: `
      <button class="btn btn--ghost" data-close>បោះបង់</button>
      <button class="btn btn--primary" type="submit" form="productForm">${icon("check")} រក្សាទុក</button>`,
  });

  $("#modalBody").querySelectorAll("[data-emoji]").forEach(b => {
    b.addEventListener("click", () => {
      $("#iconInput").value = b.dataset.emoji;
      $$(".emoji-opt", $("#modalBody")).forEach(x => x.classList.remove("active"));
      b.classList.add("active");
    });
  });

  $("#productForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    if (!name) { toast("សូមបញ្ចូលឈ្មោះផលិតផល", "warn"); f.name.focus(); return; }
    const price = round2(toNum(f.price.value));
    if (price < 0) { toast("តម្លៃមិនត្រឹមត្រូវ", "warn"); return; }

    const data = {
      name,
      nameEn: f.nameEn.value.trim(),
      sku: f.sku.value.trim() || nextSku,
      categoryId: f.categoryId.value,
      icon: f.icon.value.trim() || "📦",
      price,
      cost: round2(toNum(f.cost.value)),
      stock: Math.max(0, Math.floor(toNum(f.stock.value))),
      active: f.active.value === "true",
      description: f.description.value.trim(),
    };

    if (p) Object.assign(p, data);
    else db.products.push({ id: uid("prd"), createdAt: new Date().toISOString(), ...data });

    saveDB();
    closeModal();
    viewProducts();
    toast(p ? "បានកែប្រែផលិតផល ✓" : "បានបន្ថែមផលិតផលថ្មី ✓");
  });
}

function deleteProduct(id) {
  const p = getProduct(id);
  if (!p) return;
  if (!modalConfirm(`លុបផលិតផល "${p.name}" ចេញពីបញ្ជី?`)) return;
  db.products = db.products.filter(x => x.id !== id);
  delete cart.items[id];
  saveCart();
  saveDB();
  paintProducts();
  toast("បានលុបផលិតផល");
}

/* ---------------- Categories ---------------- */
function viewCategories() {
  $("#view").innerHTML = `
    ${pageHead("ប្រភេទទំនិញ", "រៀបចំក្រុមផលិតផលតាមប្រភេទ", `
      <button class="btn btn--primary" id="btnAddCat">${icon("plus")} បន្ថែមប្រភេទ</button>
    `)}
    <div class="cat-grid" id="catGrid"></div>`;

  paintCategories();

  $("#btnAddCat").addEventListener("click", () => openCategoryModal(null));
  $("#catGrid").addEventListener("click", e => {
    const btn = e.target.closest("[data-edit],[data-del]");
    if (!btn) return;
    if (btn.dataset.edit) openCategoryModal(btn.dataset.edit);
    if (btn.dataset.del) deleteCategory(btn.dataset.del);
  });
}

function paintCategories() {
  const grid = $("#catGrid");
  if (!grid) return;
  grid.innerHTML = db.categories.map(c => {
    const count = productCountByCat(c.id);
    const value = db.products
      .filter(p => p.categoryId === c.id)
      .reduce((s, p) => s + (Number(p.price) || 0) * (Number(p.stock) || 0), 0);
    return `<article class="cat-card">
      <div class="cat-card__icon">${c.icon || "📦"}</div>
      <div class="cat-card__body">
        <h3>${esc(c.name)}</h3>
        <div class="cat-card__en">${esc(c.nameEn || "")}</div>
        <div class="cat-card__meta">
          <span class="badge badge--muted">${count} ផលិតផល</span>
          <span class="cat-card__value">${money(value)}</span>
        </div>
      </div>
      <div class="cat-card__actions">
        <button class="icon-btn" data-edit="${c.id}" title="កែប្រែ">${icon("edit")}</button>
        <button class="icon-btn icon-btn--danger" data-del="${c.id}" title="លុប">${icon("trash")}</button>
      </div>
    </article>`;
  }).join("") + `
    <button class="cat-card" id="catAddCard" style="align-items:center;justify-content:center;border-style:dashed;color:var(--muted);min-height:96px">
      ${icon("plus")} <span style="margin-left:6px;font-size:12.5px">បន្ថែមប្រភេទថ្មី</span>
    </button>`;

  $("#catAddCard")?.addEventListener("click", () => openCategoryModal(null));
}

function openCategoryModal(catId) {
  const c = catId ? getCategory(catId) : null;
  const emojis = ["💻","👕","🏠","💄","⚽","🌾","🧸","📚","🎁","🛒","💍","🎨"];

  openModal({
    title: c ? "កែប្រែប្រភេទ" : "បន្ថែមប្រភេទថ្មី",
    sub: c ? esc(c.name) : "បង្កើតក្រុមទំនិញថ្មី",
    body: `
      <form id="catForm" class="form-grid" autocomplete="off">
        <label class="field field--full"><span>ឈ្មោះប្រភេទ <em>*</em></span>
          <input name="name" required maxlength="60" value="${esc(c?.name || "")}" placeholder="ឧ. គ្រឿងអលង្ការ">
        </label>
        <label class="field"><span>ឈ្មោះអង់គ្លេស</span>
          <input name="nameEn" maxlength="60" value="${esc(c?.nameEn || "")}" placeholder="Optional">
        </label>
        <label class="field"><span>រូបតំណាង (Emoji)</span>
          <input name="icon" id="catIconInput" maxlength="4" value="${esc(c?.icon || "📦")}">
        </label>
        <div class="field field--full">
          <span>ជ្រើសរូបតំណាង</span>
          <div class="emoji-picker">
            ${emojis.map(e => `<button type="button" class="emoji-opt ${c?.icon === e ? "active" : ""}" data-cat-emoji="${e}">${e}</button>`).join("")}
          </div>
        </div>
        <label class="field field--full"><span>ការពិពណ៌នា</span>
          <textarea name="desc" maxlength="200" placeholder="ព័ត៌មានសង្ខេបអំពីប្រភេទនេះ...">${esc(c?.desc || "")}</textarea>
        </label>
      </form>`,
    foot: `
      <button class="btn btn--ghost" data-close>បោះបង់</button>
      <button class="btn btn--primary" type="submit" form="catForm">${icon("check")} រក្សាទុក</button>`,
  });

  $$("[data-cat-emoji]", $("#modalBody")).forEach(b => {
    b.addEventListener("click", () => {
      $("#catIconInput").value = b.dataset.catEmoji;
      $$(".emoji-opt", $("#modalBody")).forEach(x => x.classList.remove("active"));
      b.classList.add("active");
    });
  });

  $("#catForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    if (!name) { toast("សូមបញ្ចូលឈ្មោះប្រភេទ", "warn"); f.name.focus(); return; }

    const data = {
      name,
      nameEn: f.nameEn.value.trim(),
      icon: f.icon.value.trim() || "📦",
      desc: f.desc.value.trim(),
    };

    if (c) Object.assign(c, data);
    else db.categories.push({ id: uid("cat"), createdAt: new Date().toISOString(), ...data });

    saveDB();
    closeModal();
    viewCategories();
    toast(c ? "បានកែប្រែប្រភេទ ✓" : "បានបន្ថែមប្រភេទថ្មី ✓");
  });
}

function deleteCategory(catId) {
  const c = getCategory(catId);
  if (!c) return;
  const count = productCountByCat(catId);
  if (count > 0) {
    toast(`មិនអាចលុបបានទេ — មានផលិតផល ${count} នៅក្នុងប្រភេទនេះ`, "warn");
    return;
  }
  if (!modalConfirm(`លុបប្រភេទ "${c.name}"?`)) return;
  db.categories = db.categories.filter(x => x.id !== catId);
  saveDB();
  paintCategories();
  toast("បានលុបប្រភេទ");
}

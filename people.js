/* ============================================================
   people.js — customers & settings
   ============================================================ */

function customerStats(id) {
  const orders = db.orders.filter(o => o.customerId === id);
  const revenue = orders.reduce((s, o) => s + revenueOf(o), 0);
  const last = orders.length ? orders.reduce((a, b) => (a.createdAt > b.createdAt ? a : b)) : null;
  return { count: orders.length, revenue, last };
}

/* ---------------- Customers ---------------- */
function viewCustomers() {
  const totalSpent = db.orders.reduce((s, o) => s + revenueOf(o), 0);
  const repeat = db.customers.filter(c => customerStats(c.id).count > 1).length;

  $("#view").innerHTML = `
    ${pageHead("អតិថិជន", "គ្រប់គ្រងព័ត៌មាន និងប្រវត្តិទិញទំនិញ", `
      <button class="btn btn--primary" id="btnAddCustomer">${icon("plus")} បន្ថែមអតិថិជន</button>
    `)}
    <div class="stats">
      <div class="stat">
        <div class="stat__label">${icon("users")} អតិថិជនសរុប</div>
        <div class="stat__value">${db.customers.length}</div>
        <div class="stat__sub">បានចុះឈ្មោះក្នុងប្រព័ន្ធ</div>
      </div>
      <div class="stat">
        <div class="stat__label">${icon("refresh")} អតិថិជនទិញម្តងហើយម្តងទៀត</div>
        <div class="stat__value">${repeat}</div>
        <div class="stat__sub">មានការបញ្ជាទិញលើសពី ១</div>
      </div>
      <div class="stat">
        <div class="stat__label">${icon("cash")} ចំណូលពីអតិថិជនសរុប</div>
        <div class="stat__value" style="font-size:19px">${money(totalSpent)}</div>
        <div class="stat__sub">រាប់តែការបញ្ជាទិញដែលបានបង់</div>
      </div>
    </div>

    <div class="panel">
      <div class="toolbar">
        <div class="toolbar__left">
          <div class="search-box">
            ${icon("search")}
            <input class="input" id="customerSearch" placeholder="ស្វែងរកឈ្មោះ ឬលេខទូរស័ព្ទ...">
          </div>
        </div>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>អតិថិជន</th>
              <th>ទំនាក់ទំនង</th>
              <th>អាសយដ្ឋាន</th>
              <th class="c">ការបញ្ជាទិញ</th>
              <th class="r">ចំណូលសរុប</th>
              <th class="r">សកម្មភាព</th>
            </tr>
          </thead>
          <tbody id="customersBody"></tbody>
        </table>
      </div>
    </div>`;

  paintCustomers();

  $("#btnAddCustomer").addEventListener("click", () => openCustomerModal(null));
  $("#customerSearch").addEventListener("input", paintCustomers);
  $("#customersBody").addEventListener("click", e => {
    const btn = e.target.closest("[data-history],[data-edit],[data-del]");
    if (!btn) return;
    if (btn.dataset.history) openCustomerHistory(btn.dataset.history);
    if (btn.dataset.edit) openCustomerModal(btn.dataset.edit);
    if (btn.dataset.del) deleteCustomer(btn.dataset.del);
  });
}

function paintCustomers() {
  const body = $("#customersBody");
  if (!body) return;
  const q = ($("#customerSearch")?.value || "").trim().toLowerCase();
  const list = db.customers.filter(c =>
    !q || [c.name, c.phone, c.email, c.address].join(" ").toLowerCase().includes(q)
  );

  if (!list.length) {
    body.innerHTML = `<tr><td colspan="6"><div class="empty">${icon("users")}<strong>រកមិនឃើញអតិថិជន</strong>សូមព្យាយាមស្វែងរកម្តងទៀត។</div></td></tr>`;
    return;
  }

  body.innerHTML = list.map(c => {
    const st = customerStats(c.id);
    return `<tr>
      <td>
        <div class="cell-prod">
          <span class="avatar">${esc((c.name || "?").trim().charAt(0))}</span>
          <div>
            <div class="cell-prod__name">${esc(c.name)}</div>
            <div class="cell-prod__sub">${esc(c.email || "គ្មានអ៊ីមែល")}</div>
          </div>
        </div>
      </td>
      <td>
        <div class="nowrap">${esc(c.phone || "—")}</div>
        <div class="cell-prod__sub">${st.last ? "ទិញចុងក្រោយ " + fmtShort(st.last.createdAt) : "មិនទាន់មានការទិញ"}</div>
      </td>
      <td class="muted" style="max-width:220px">${esc(c.address || "—")}</td>
      <td class="c"><span class="badge badge--muted">${st.count}</span></td>
      <td class="r price">${money(st.revenue)}</td>
      <td>
        <div class="row-actions">
          <button class="icon-btn" data-history="${c.id}" title="ប្រវត្តិទិញ">${icon("eye")}</button>
          <button class="icon-btn" data-edit="${c.id}" title="កែប្រែ">${icon("edit")}</button>
          <button class="icon-btn icon-btn--danger" data-del="${c.id}" title="លុប">${icon("trash")}</button>
        </div>
      </td>
    </tr>`;
  }).join("");
}

function openCustomerModal(customerId, onSaved) {
  const c = customerId ? getCustomer(customerId) : null;
  openModal({
    title: c ? "កែប្រែអតិថិជន" : "បន្ថែមអតិថិជនថ្មី",
    sub: c ? esc(c.name) : "បំពេញព័ត៌មានទំនាក់ទំនង",
    body: `
      <form id="customerForm" class="form-grid" autocomplete="off">
        <label class="field field--full"><span>ឈ្មោះអតិថិជន <em>*</em></span>
          <input name="name" required maxlength="80" value="${esc(c?.name || "")}" placeholder="ឧ. សុខ ដារា">
        </label>
        <label class="field"><span>លេខទូរស័ព្ទ <em>*</em></span>
          <input name="phone" required maxlength="30" value="${esc(c?.phone || "")}" placeholder="0xx xxx xxx">
        </label>
        <label class="field"><span>អ៊ីមែល</span>
          <input name="email" type="email" maxlength="100" value="${esc(c?.email || "")}" placeholder="name@email.com">
        </label>
        <label class="field field--full"><span>អាសយដ្ឋាន</span>
          <input name="address" maxlength="200" value="${esc(c?.address || "")}" placeholder="ភូមិ/សង្កាត់ ខណ្ឌ ខេត្ត">
        </label>
        <label class="field field--full"><span>កំណត់សម្គាល់</span>
          <textarea name="note" maxlength="300" placeholder="ចំណូលចិត្ត ឬព័ត៌មានបន្ថែម...">${esc(c?.note || "")}</textarea>
        </label>
      </form>`,
    foot: `
      <button class="btn btn--ghost" data-close>បោះបង់</button>
      <button class="btn btn--primary" type="submit" form="customerForm">${icon("check")} រក្សាទុក</button>`,
  });

  $("#customerForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    const phone = f.phone.value.trim();
    if (!name) { toast("សូមបញ្ចូលឈ្មោះ", "warn"); f.name.focus(); return; }
    if (!phone) { toast("សូមបញ្ចូលលេខទូរស័ព្ទ", "warn"); f.phone.focus(); return; }
    if (db.customers.some(x => x.phone.replace(/\s/g, "") === phone.replace(/\s/g, "") && x.id !== c?.id)) {
      toast("លេខទូរស័ព្ទនេះមានអតិថិជនផ្សេងប្រើរួចហើយ", "warn");
      return;
    }

    const data = {
      name, phone,
      email: f.email.value.trim(),
      address: f.address.value.trim(),
      note: f.note.value.trim(),
    };

    let saved;
    if (c) { Object.assign(c, data); saved = c; }
    else { saved = { id: uid("cus"), createdAt: new Date().toISOString(), ...data }; db.customers.push(saved); }

    saveDB();
    closeModal();
    if (typeof onSaved === "function") onSaved(saved);
    else viewCustomers();
    toast(c ? "បានកែប្រែអតិថិជន ✓" : "បានបន្ថែមអតិថិជនថ្មី ✓");
  });
}

function openCustomerHistory(customerId) {
  const c = getCustomer(customerId);
  if (!c) return;
  const orders = db.orders.filter(o => o.customerId === customerId);
  const st = customerStats(customerId);

  openModal({
    title: "ប្រវត្តិទិញទំនិញ",
    sub: `${esc(c.name)} · ${esc(c.phone || "")}`,
    size: "lg",
    body: `
      <div class="stats" style="margin-bottom:14px">
        <div class="stat"><div class="stat__label">ការបញ្ជាទិញ</div><div class="stat__value">${st.count}</div></div>
        <div class="stat"><div class="stat__label">ចំណូលសរុប</div><div class="stat__value" style="font-size:19px">${money(st.revenue)}</div></div>
      </div>
      ${orders.length ? `
      <div class="table-wrap" style="border:1px solid var(--line);border-radius:10px">
        <table class="table">
          <thead><tr><th>វិក្កយបត្រ</th><th>កាលបរិច្ឆេទ</th><th class="c">ទំនិញ</th><th class="r">សរុប</th><th class="c">ស្ថានភាព</th><th class="r"></th></tr></thead>
          <tbody>
            ${orders.map(o => `<tr>
              <td class="nowrap"><strong>${esc(o.code)}</strong></td>
              <td class="muted nowrap">${fmtDate(o.createdAt)}</td>
              <td class="c">${(o.items || []).reduce((s, it) => s + it.qty, 0)}</td>
              <td class="r price">${money(o.total)}</td>
              <td class="c">${statusBadge(o.status)}</td>
              <td class="r"><button class="icon-btn" data-print="${o.id}" title="មើលវិក្កយបត្រ">${icon("receipt")}</button></td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>` : `<div class="empty">${icon("orders")}<strong>មិនទាន់មានការទិញ</strong>អតិថិជននេះមិនទាន់បានបញ្ជាទិញទំនិញនៅឡើយទេ។</div>`}
    `,
    foot: `<button class="btn btn--ghost" data-close>បិទ</button>`,
  });

  $("#modalBody").addEventListener("click", e => {
    const btn = e.target.closest("[data-print]");
    if (!btn) return;
    const order = db.orders.find(o => o.id === btn.dataset.print);
    if (order) invoiceModal(order);
  });
}

function deleteCustomer(customerId) {
  const c = getCustomer(customerId);
  if (!c) return;
  if (!modalConfirm(`លុបអតិថិជន "${c.name}"? ប្រវត្តិវិក្កយបត្រនឹងរក្សាទុកដដែល។`)) return;
  db.customers = db.customers.filter(x => x.id !== customerId);
  db.orders.forEach(o => { if (o.customerId === customerId) o.customerId = null; });
  if (cart.customerId === customerId) { cart.customerId = ""; saveCart(); }
  saveDB();
  paintCustomers();
  toast("បានលុបអតិថិជន");
}

/* ---------------- Settings ---------------- */
function viewSettings() {
  const s = db.settings;
  $("#view").innerHTML = `
    ${pageHead("ការកំណត់", "ព័ត៌មានហាង ពន្ធ អត្រាប្តូរប្រាក់ និងទិន្នន័យប្រព័ន្ធ", "")}
    <div class="settings-grid">
      <div class="stack">
        <section class="panel settings-card">
          <div class="panel__head">${icon("tag")}<h2>ព័ត៌មានហាង</h2></div>
          <div class="panel__body">
            <form id="shopForm" class="form-grid">
              <label class="field"><span>ឈ្មោះហាង (ខ្មែរ) <em>*</em></span>
                <input name="shopName" required maxlength="60" value="${esc(s.shopName)}">
              </label>
              <label class="field"><span>ឈ្មោះហាង (អង់គ្លេស)</span>
                <input name="shopNameEn" maxlength="60" value="${esc(s.shopNameEn)}">
              </label>
              <label class="field"><span>លេខទូរស័ព្ទ</span>
                <input name="phone" maxlength="30" value="${esc(s.phone)}">
              </label>
              <label class="field"><span>អ៊ីមែល</span>
                <input name="email" type="email" maxlength="100" value="${esc(s.email)}">
              </label>
              <label class="field field--full"><span>អាសយដ្ឋាន</span>
                <input name="address" maxlength="200" value="${esc(s.address)}">
              </label>
              <label class="field"><span>ឈ្មោះអ្នកគិតលុយ</span>
                <input name="cashier" maxlength="60" value="${esc(s.cashier)}">
              </label>
              <div class="field field--check">
                <span class="muted small">ព័ត៌មាននេះបង្ហាញលើវិក្កយបត្រ</span>
              </div>
              <div class="field field--full" style="flex-direction:row;justify-content:flex-end">
                <button class="btn btn--primary" type="submit">${icon("check")} រក្សាទុកព័ត៌មានហាង</button>
              </div>
            </form>
          </div>
        </section>

        <section class="panel settings-card">
          <div class="panel__head">${icon("receipt")}<h2>ការលក់ និងវិក្កយបត្រ</h2></div>
          <div class="panel__body">
            <form id="salesForm" class="form-grid">
              <label class="field"><span>អត្រាពន្ធ VAT (%)</span>
                <input name="taxRate" type="number" min="0" max="50" step="0.1" value="${s.taxRate}">
                <small>ដាក់ 0 ប្រសិនបើមិនគិតពន្ធ</small>
              </label>
              <label class="field"><span>អត្រាប្តូរប្រាក់ (៛ ក្នុង $1)</span>
                <input name="khrRate" type="number" min="1" step="10" value="${s.khrRate}">
                <small>បង្ហាញទឹកប្រាក់រៀលលើវិក្កយបត្រ</small>
              </label>
              <label class="field field--full"><span>ចំណាំលើវិក្កយបត្រ</span>
                <textarea name="invoiceNote" maxlength="300">${esc(s.invoiceNote)}</textarea>
              </label>
              <div class="field field--full" style="flex-direction:row;justify-content:flex-end">
                <button class="btn btn--primary" type="submit">${icon("check")} រក្សាទុកការកំណត់លក់</button>
              </div>
            </form>
          </div>
        </section>
      </div>

      <div class="stack">
        <section class="panel settings-card">
          <div class="panel__head">${icon("download")}<h2>ទិន្នន័យប្រព័ន្ធ</h2></div>
          <div class="panel__body">
            <p class="small muted" style="margin-bottom:12px">
              ទិន្នន័យត្រូវបានរក្សាទុកក្នុងកម្មវិធីរុករក (localStorage) នៃឧបករណ៍នេះ។
              សូមបម្រុងទុកជាប្រចាំ ដើម្បីកុំឱ្យបាត់បង់ទិន្នន័យ។
            </p>
            <div class="data-actions">
              <button class="btn btn--ghost" id="btnBackup">${icon("download")} នាំចេញទិន្នន័យ (JSON)</button>
              <button class="btn btn--ghost" id="btnImport">${icon("upload")} នាំចូលទិន្នន័យ (JSON)</button>
              <input type="file" id="importFile" accept="application/json,.json" hidden>
              <button class="btn btn--danger" id="btnReset">${icon("refresh")} កំណត់ទិន្នន័យសាកល្បងឡើងវិញ</button>
            </div>
            <div class="divider"></div>
            <div class="spread small">
              <span class="muted">ផលិតផល</span><strong>${db.products.length}</strong>
            </div>
            <div class="spread small">
              <span class="muted">ការបញ្ជាទិញ</span><strong>${db.orders.length}</strong>
            </div>
            <div class="spread small">
              <span class="muted">អតិថិជន</span><strong>${db.customers.length}</strong>
            </div>
            <div class="spread small">
              <span class="muted">លេខវិក្កយបត្របន្ទាប់</span><strong>INV-${new Date().getFullYear()}-${String((Number(s.invoiceSeq) || 0) + 1).padStart(4, "0")}</strong>
            </div>
          </div>
        </section>

        <section class="panel settings-card">
          <div class="panel__head">${icon("info")}<h2>អំពីប្រព័ន្ធ</h2></div>
          <div class="panel__body small muted">
            <p><strong style="color:var(--maroon)">មេខលា ម៉ាត POS</strong> v1.0</p>
            <p style="margin-top:6px">ប្រព័ន្ធគ្រប់គ្រងការលក់ គិតលុយ ចេញវិក្កយបត្រ និងរបាយការណ៍ រចនាប័ទ្មខ្មែរ។</p>
            <p style="margin-top:6px">ដំណើរការដោយ JavaScript សុទ្ធ — គ្មានអ៊ីនធឺណិតក៏អាចប្រើបាន (លើកលែងពុម្ពអក្សរ)។</p>
          </div>
        </section>
      </div>
    </div>`;

  $("#shopForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target;
    const shopName = f.shopName.value.trim();
    if (!shopName) { toast("សូមបញ្ចូលឈ្មោះហាង", "warn"); return; }
    Object.assign(db.settings, {
      shopName,
      shopNameEn: f.shopNameEn.value.trim(),
      phone: f.phone.value.trim(),
      email: f.email.value.trim(),
      address: f.address.value.trim(),
      cashier: f.cashier.value.trim() || db.settings.cashier,
    });
    saveDB();
    if (typeof updateBrand === "function") updateBrand();
    toast("បានរក្សាទុកព័ត៌មានហាង ✓");
  });

  $("#salesForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target;
    db.settings.taxRate = Math.min(50, Math.max(0, toNum(f.taxRate.value)));
    db.settings.khrRate = Math.max(1, Math.round(toNum(f.khrRate.value)));
    db.settings.invoiceNote = f.invoiceNote.value.trim();
    saveDB();
    toast("បានរក្សាទុកការកំណត់លក់ ✓");
  });

  $("#btnBackup").addEventListener("click", () => {
    downloadFile(`mekhala-backup-${dayKey(new Date())}.json`, JSON.stringify(db, null, 2), "application/json;charset=utf-8");
    toast("បាននាំចេញទិន្នន័យ ✓");
  });

  $("#btnImport").addEventListener("click", () => $("#importFile").click());
  $("#importFile").addEventListener("change", e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.orders)) {
          throw new Error("invalid");
        }
        if (!modalConfirm("នាំចូលទិន្នន័យនេះ? ទិន្នន័យបច្ចុប្បន្ននឹងត្រូវជំនួស។")) return;
        db = normalizeDB(parsed);
        saveDB();
        updateBrand();
        toast("បាននាំចូលទិន្នន័យដោយជោគជ័យ ✓");
        viewSettings();
      } catch (err) {
        toast("ឯកសារមិនត្រឹមត្រូវ — សូមជ្រើសឯកសារ JSON ពីប្រព័ន្ធនេះ", "error");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  $("#btnReset").addEventListener("click", () => {
    if (!modalConfirm("កំណត់ទិន្នន័យសាកល្បងឡើងវិញ? ការបញ្ជាទិញ និងផលិតផលបច្ចុប្បន្ននឹងត្រូវលុប ហើយជំនួសដោយទិន្នន័យគំរូ។")) return;
    db = buildSeed();
    saveDB();
    localStorage.removeItem(CART_KEY);
    cart = loadCart();
    if (typeof resetReportRange === "function") resetReportRange();
    updateBrand();
    toast("បានកំណត់ទិន្នន័យគំរូឡើងវិញ ✓");
    if (location.hash === "#/pos") viewPOS();
    else location.hash = "#/pos";
  });
}

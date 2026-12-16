/* ============================================================
   orders.js — order list, detail, status, CSV export
   ============================================================ */

let orderFilter = { status: "all", q: "" };

function viewOrders() {
  const counts = { all: db.orders.length };
  ["pending", "paid", "completed", "cancelled"].forEach(s => {
    counts[s] = db.orders.filter(o => o.status === s).length;
  });

  $("#view").innerHTML = `
    ${pageHead("ការបញ្ជាទិញ", "តាមដានវិក្កយបត្រ និងស្ថានភាពទូទាត់ទាំងអស់", `
      <button class="btn btn--ghost" id="btnExportOrders">${icon("download")} នាំចេញ CSV</button>
      <a class="btn btn--primary" href="#/pos">${icon("plus")} ការលក់ថ្មី</a>
    `)}
    <div class="panel">
      <div class="tabs" id="orderTabs">
        <button class="tab ${orderFilter.status === "all" ? "active" : ""}" data-status="all">ទាំងអស់ <span class="count">${counts.all}</span></button>
        <button class="tab ${orderFilter.status === "pending" ? "active" : ""}" data-status="pending">រង់ចាំ <span class="count">${counts.pending}</span></button>
        <button class="tab ${orderFilter.status === "paid" ? "active" : ""}" data-status="paid">បានបង់ <span class="count">${counts.paid}</span></button>
        <button class="tab ${orderFilter.status === "completed" ? "active" : ""}" data-status="completed">បានបញ្ចប់ <span class="count">${counts.completed}</span></button>
        <button class="tab ${orderFilter.status === "cancelled" ? "active" : ""}" data-status="cancelled">បានបោះបង់ <span class="count">${counts.cancelled}</span></button>
      </div>
      <div class="toolbar">
        <div class="toolbar__left">
          <div class="search-box">
            ${icon("search")}
            <input class="input" id="orderSearch" placeholder="ស្វែងរកលេខវិក្កយបត្រ ឬអតិថិជន..." value="${esc(orderFilter.q)}">
          </div>
        </div>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>វិក្កយបត្រ</th>
              <th>កាលបរិច្ឆេទ</th>
              <th>អតិថិជន</th>
              <th class="c">ទំនិញ</th>
              <th class="r">សរុប</th>
              <th>ទូទាត់</th>
              <th class="c">ស្ថានភាព</th>
              <th class="r">សកម្មភាព</th>
            </tr>
          </thead>
          <tbody id="ordersBody"></tbody>
        </table>
      </div>
    </div>`;

  paintOrders();

  $("#orderTabs").addEventListener("click", e => {
    const tab = e.target.closest("[data-status]");
    if (!tab) return;
    orderFilter.status = tab.dataset.status;
    $$("#orderTabs .tab").forEach(t => t.classList.toggle("active", t.dataset.status === orderFilter.status));
    paintOrders();
  });

  $("#orderSearch").addEventListener("input", e => {
    orderFilter.q = e.target.value;
    paintOrders();
  });

  $("#ordersBody").addEventListener("click", e => {
    const btn = e.target.closest("[data-view],[data-print]");
    if (!btn) return;
    const order = db.orders.find(o => o.id === (btn.dataset.view || btn.dataset.print));
    if (!order) return;
    if (btn.dataset.print) invoiceModal(order);
    else orderModal(order.id);
  });

  $("#btnExportOrders").addEventListener("click", () => {
    const rows = filteredOrders();
    if (!rows.length) { toast("គ្មានទិន្នន័យសម្រាប់នាំចេញ", "warn"); return; }
    exportOrdersCSV(rows, `orders-${dayKey(new Date())}.csv`);
    toast("បាននាំចេញ " + rows.length + " វិក្កយបត្រ ✓");
  });
}

function filteredOrders() {
  const q = orderFilter.q.trim().toLowerCase();
  return db.orders.filter(o => {
    if (orderFilter.status !== "all" && o.status !== orderFilter.status) return false;
    if (!q) return true;
    return [o.code, o.customerName, o.customerPhone].join(" ").toLowerCase().includes(q);
  });
}

function paintOrders() {
  const body = $("#ordersBody");
  if (!body) return;
  const list = filteredOrders();

  if (!list.length) {
    body.innerHTML = `<tr><td colspan="8"><div class="empty">${icon("orders")}<strong>គ្មានការបញ្ជាទិញ</strong>មិនទាន់មានវិក្កយបត្រដែលត្រូវនឹងលក្ខខណ្ឌនេះទេ។</div></td></tr>`;
    return;
  }

  body.innerHTML = list.map(o => {
    const qty = (o.items || []).reduce((s, it) => s + it.qty, 0);
    return `<tr>
      <td class="nowrap"><strong style="color:var(--maroon)">${esc(o.code)}</strong><div class="cell-prod__sub">${esc(o.cashier || "")}</div></td>
      <td class="nowrap muted">${fmtShort(o.createdAt)}<div class="cell-prod__sub">${pad2(new Date(o.createdAt).getHours())}:${pad2(new Date(o.createdAt).getMinutes())}</div></td>
      <td>
        <div class="cell-prod__name">${esc(o.customerName || "អតិថិជនទូទៅ")}</div>
        <div class="cell-prod__sub">${esc(o.customerPhone || "")}</div>
      </td>
      <td class="c"><span class="badge badge--muted">${qty}</span></td>
      <td class="r price">${money(o.total)}<div class="cell-prod__sub" style="font-weight:400">${moneyKHR(o.total)}</div></td>
      <td class="nowrap">${paymentLabel(o.payment)}</td>
      <td class="c">${statusBadge(o.status)}</td>
      <td>
        <div class="row-actions">
          <button class="icon-btn" data-view="${o.id}" title="មើលលម្អិត">${icon("eye")}</button>
          <button class="icon-btn" data-print="${o.id}" title="វិក្កយបត្រ">${icon("receipt")}</button>
        </div>
      </td>
    </tr>`;
  }).join("");
}

function orderModal(orderId) {
  const order = db.orders.find(o => o.id === orderId);
  if (!order) return;
  const qty = (order.items || []).reduce((s, it) => s + it.qty, 0);

  openModal({
    title: "វិក្កយបត្រ " + order.code,
    sub: `${fmtDate(order.createdAt, true)} · ${order.customerName || "អតិថិជនទូទៅ"}`,
    size: "lg",
    body: `
      <div class="stats" style="margin-bottom:14px">
        <div class="stat"><div class="stat__label">សរុបរួម</div><div class="stat__value" style="font-size:20px">${money(order.total)}</div><div class="stat__sub">≈ ${moneyKHR(order.total)}</div></div>
        <div class="stat"><div class="stat__label">ទំនិញ</div><div class="stat__value">${qty}</div><div class="stat__sub">${(order.items || []).length} មុខ</div></div>
        <div class="stat"><div class="stat__label">ការទូទាត់</div><div class="stat__value" style="font-size:17px;margin-top:8px">${paymentLabel(order.payment)}</div><div class="stat__sub">អ្នកគិតលុយ ${esc(order.cashier || "—")}</div></div>
      </div>

      <div class="table-wrap" style="border:1px solid var(--line);border-radius:10px;margin-bottom:12px">
        <table class="table">
          <thead><tr><th>ទំនិញ</th><th class="c">ចំនួន</th><th class="r">តម្លៃ</th><th class="r">សរុប</th></tr></thead>
          <tbody>
            ${(order.items || []).map(it => `<tr>
              <td><div class="cell-prod__name">${esc(it.name)}</div></td>
              <td class="c">${it.qty}</td>
              <td class="r muted">${money(it.price)}</td>
              <td class="r price">${money(it.price * it.qty)}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>

      <div class="spread" style="align-items:flex-start;gap:16px;flex-wrap:wrap">
        <div class="small muted" style="max-width:360px">
          ${order.note ? `<strong style="color:var(--ink)">ចំណាំ:</strong> ${esc(order.note)}<br>` : ""}
          ស្ថានភាពបច្ចុប្បន្ន: ${statusBadge(order.status)}
        </div>
        <div style="width:250px;margin-left:auto;font-size:12.5px">
          <div class="spread"><span class="muted">សរុបរង</span><span>${money(order.subtotal)}</span></div>
          ${order.discount > 0 ? `<div class="spread"><span class="muted">បញ្ចុះតម្លៃ</span><span style="color:var(--green)">-${money(order.discount)}</span></div>` : ""}
          ${order.tax > 0 ? `<div class="spread"><span class="muted">ពន្ធ VAT (${order.taxRate}%)</span><span>${money(order.tax)}</span></div>` : ""}
          <div class="spread" style="border-top:1px solid var(--line);margin-top:5px;padding-top:5px;font-weight:700;color:var(--maroon);font-size:15px"><span>សរុបរួម</span><span>${money(order.total)}</span></div>
        </div>
      </div>`,
    foot: `
      <div class="invoice-modal-actions">
        <select class="select select--sm" id="orderStatus">
          ${Object.entries(STATUS_META).map(([k, v]) => `<option value="${k}" ${order.status === k ? "selected" : ""}>${v.label}</option>`).join("")}
        </select>
        <button class="btn btn--ghost btn--sm" id="btnUpdateStatus">${icon("refresh")} ធ្វើបច្ចុប្បន្នភាព</button>
        <span class="spacer"></span>
        <button class="btn btn--ghost" data-close>បិទ</button>
        <button class="btn btn--primary" id="btnViewInvoice">${icon("receipt")} មើលវិក្កយបត្រ</button>
      </div>`,
  });

  $("#btnUpdateStatus").addEventListener("click", () => {
    const next = $("#orderStatus").value;
    if (next === order.status) { toast("ស្ថានភាពមិនបានផ្លាស់ប្តូរ"); return; }
    setOrderStatus(order, next);
    viewOrders();
    orderModal(order.id);
    toast("បានធ្វើបច្ចុប្បន្នភាពស្ថានភាព ✓");
  });

  $("#btnViewInvoice").addEventListener("click", () => invoiceModal(order));
}

function setOrderStatus(order, next) {
  const wasCancelled = order.status === "cancelled";
  const willCancel = next === "cancelled";
  if (!wasCancelled && willCancel) {
    (order.items || []).forEach(it => {
      const p = getProduct(it.productId);
      if (p) p.stock = (Number(p.stock) || 0) + it.qty;
    });
  }
  if (wasCancelled && !willCancel) {
    (order.items || []).forEach(it => {
      const p = getProduct(it.productId);
      if (p) p.stock = Math.max(0, (Number(p.stock) || 0) - it.qty);
    });
  }
  order.status = next;
  saveDB();
}

/* ---------------- CSV ---------------- */
const csvCell = v => '"' + String(v ?? "").replace(/"/g, '""') + '"';

function exportOrdersCSV(orders, filename = "orders.csv") {
  const head = ["កាលបរិច្ឆេទ", "លេខវិក្កយបត្រ", "អតិថិជន", "ទូរស័ព្ទ", "ចំនួនទំនិញ", "សរុបរង", "បញ្ចុះតម្លៃ", "ពន្ធ", "សរុបរួម", "ការទូទាត់", "ស្ថានភាព"];
  const lines = orders.map(o => [
    fmtDate(o.createdAt, true),
    o.code,
    o.customerName || "អតិថិជនទូទៅ",
    o.customerPhone || "",
    (o.items || []).reduce((s, it) => s + it.qty, 0),
    round2(o.subtotal).toFixed(2),
    round2(o.discount).toFixed(2),
    round2(o.tax).toFixed(2),
    round2(o.total).toFixed(2),
    paymentLabel(o.payment),
    STATUS_META[o.status]?.label || o.status,
  ].map(csvCell).join(","));

  downloadFile(filename, "\uFEFF" + [head.map(csvCell).join(","), ...lines].join("\r\n"), "text/csv;charset=utf-8");
}

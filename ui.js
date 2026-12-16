/* ============================================================
   ui.js — icons, modal, toast, printing, invoice templates
   ============================================================ */

const ICON_PATHS = {
  pos: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  orders: '<path d="M5 2h14v20l-3.5-2-3.5 2-3.5-2L5 22z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.3 7 12 12l8.7-5M12 22V12"/>',
  tag: '<path d="M20.6 13.4 12 22l-9-9V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="8.5" r="1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13A4 4 0 0 1 16 11"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
  print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
  eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10h.01M18 14h.01"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 20h1M18 20h2"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
  map: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>',
  receipt: '<path d="M5 2h14v20l-3.5-2-3.5 2-3.5-2L5 22z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
};

function icon(name, cls = "") {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ""}</svg>`;
}

const templeSVG = `<svg viewBox="0 0 80 48" aria-hidden="true"><g fill="currentColor">
  <path d="M40 2c2.6 6.5 4.4 8.6 4.4 12.5H35.6C35.6 10.6 37.4 8.5 40 2z"/>
  <path d="M27 12c1.8 4.6 3.1 5.8 3.1 8.6H23.9C23.9 17.8 25.2 16.6 27 12z"/>
  <path d="M53 12c1.8 4.6 3.1 5.8 3.1 8.6h-6.2c0-2.8 1.3-4 3.1-8.6z"/>
  <rect x="24" y="21" width="32" height="4" rx="1"/>
  <rect x="18" y="25" width="44" height="5" rx="1"/>
  <rect x="12" y="30" width="56" height="6" rx="1"/>
  <rect x="7" y="36" width="66" height="10" rx="1"/>
</g></svg>`;

/* ---------------- Toast ---------------- */
let toastTimer;
function toast(message, type = "ok") {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.className = "toast show " + (type === "ok" ? "" : type);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
}

/* ---------------- Modal ---------------- */
function openModal({ title = "", sub = "", body = "", foot = "", size = "" } = {}) {
  const modal = $("#modal");
  $("#modalTitle").textContent = title;
  $("#modalSub").textContent = sub;
  $("#modalBody").innerHTML = body;
  $("#modalFoot").innerHTML = foot;
  modal.className = "modal" + (size ? " modal--" + size : "");
  modal.hidden = false;
  $("#overlay").hidden = false;
  document.body.classList.add("no-scroll");
  setTimeout(() => {
    const first = modal.querySelector("input:not([type=hidden]):not([type=checkbox]), select, textarea, .modal__foot .btn--primary");
    if (first) first.focus();
  }, 40);
}

function closeModal() {
  $("#modal").hidden = true;
  $("#overlay").hidden = true;
  document.body.classList.remove("no-scroll");
}

function modalConfirm(text) {
  return window.confirm(text);
}

document.addEventListener("click", e => {
  if (e.target.closest("[data-close]")) closeModal();
});
$("#modalClose")?.addEventListener("click", closeModal);
$("#overlay")?.addEventListener("click", closeModal);
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !$("#modal").hidden) closeModal();
});

/* ---------------- Labels ---------------- */
const STATUS_META = {
  pending:   { label: "រង់ចាំ",       cls: "warn" },
  paid:      { label: "បានបង់",       cls: "info" },
  completed: { label: "បានបញ្ចប់",    cls: "ok" },
  cancelled: { label: "បានបោះបង់",   cls: "bad" },
};
const PAYMENT_META = {
  cash: { label: "សាច់ប្រាក់", icon: "cash" },
  aba:  { label: "ABA / ធនាគារ", icon: "qr" },
  card: { label: "កាតឥណទាន", icon: "card" },
};

function statusBadge(status) {
  const m = STATUS_META[status] || { label: status, cls: "muted" };
  return `<span class="badge badge--${m.cls}">${m.label}</span>`;
}
const paymentLabel = p => PAYMENT_META[p]?.label || p || "—";

/* ---------------- Files / printing ---------------- */
function downloadFile(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function printHTML(html, { size = "A4", margin = "12mm" } = {}) {
  let style = document.getElementById("printPageStyle");
  if (!style) {
    style = document.createElement("style");
    style.id = "printPageStyle";
    document.head.appendChild(style);
  }
  style.textContent = `@page{size:${size};margin:${margin};}`;
  const area = $("#printArea");
  area.innerHTML = html;
  const cleanup = () => {
    area.innerHTML = "";
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  setTimeout(() => window.print(), 80);
}

/* ---------------- Invoice templates ---------------- */
function invoiceHTML(order) {
  const s = db.settings;
  const items = order.items || [];
  const rows = items.map((it, i) => `
    <tr>
      <td class="c">${i + 1}</td>
      <td>${esc(it.name)}</td>
      <td class="c">${it.qty}</td>
      <td class="r">${money(it.price)}</td>
      <td class="r">${money(it.price * it.qty)}</td>
    </tr>`).join("");

  return `
  <div class="invoice">
    <header class="invoice__head">
      <div class="invoice__brand">
        <div class="invoice__logo">${templeSVG}</div>
        <div>
          <h1>${esc(s.shopName)}</h1>
          <div class="en">${esc(s.shopNameEn || "")}</div>
          <p>${esc(s.address)}</p>
          <p>ទូរស័ព្ទ: ${esc(s.phone)}${s.email ? " · " + esc(s.email) : ""}</p>
        </div>
      </div>
      <div class="invoice__meta">
        <div class="invoice__type">វិក្កយបត្រ</div>
        <div class="invoice__type-en">INVOICE</div>
        <dl>
          <dt>លេខវិក្កយបត្រ</dt><dd>${esc(order.code)}</dd>
          <dt>កាលបរិច្ឆេទ</dt><dd>${fmtDate(order.createdAt, true)}</dd>
          <dt>ស្ថានភាព</dt><dd>${STATUS_META[order.status]?.label || order.status}</dd>
        </dl>
      </div>
    </header>

    <div class="invoice__rule"></div>

    <section class="invoice__parties">
      <div>
        <h4>អតិថិជន / Customer</h4>
        <p><strong>${esc(order.customerName || "អតិថិជនទូទៅ")}</strong></p>
        <p>${order.customerPhone ? "ទូរស័ព្ទ: " + esc(order.customerPhone) : "ការលក់ដល់អតិថិជនទូទៅ"}</p>
      </div>
      <div>
        <h4>ការទូទាត់ / Payment</h4>
        <p>វិធីទូទាត់: ${paymentLabel(order.payment)}</p>
        <p>អ្នកគិតលុយ: ${esc(order.cashier || s.cashier)}</p>
      </div>
    </section>

    <table class="invoice__table">
      <thead>
        <tr>
          <th class="c" style="width:34px">ល.រ</th>
          <th>បរិយាយទំនិញ</th>
          <th class="c" style="width:54px">ចំនួន</th>
          <th class="r" style="width:90px">តម្លៃឯកតា</th>
          <th class="r" style="width:100px">សរុប</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="invoice__bottom">
      <div class="invoice__note">
        <strong>ចំណាំ</strong><br>
        ${esc(s.invoiceNote || "")}
        ${order.note ? `<br><br><strong>ចំណាំបន្ថែម:</strong> ${esc(order.note)}` : ""}
      </div>
      <div class="invoice__totals">
        <div class="row"><span>សរុបរង</span><span>${money(order.subtotal)}</span></div>
        ${order.discount > 0 ? `<div class="row"><span>បញ្ចុះតម្លៃ</span><span>-${money(order.discount)}</span></div>` : ""}
        ${order.tax > 0 ? `<div class="row"><span>ពន្ធ VAT (${order.taxRate}%)</span><span>${money(order.tax)}</span></div>` : ""}
        <div class="row total"><span>សរុបរួម</span><span>${money(order.total)}</span></div>
        <div class="khr">≈ ${moneyKHR(order.total)} · អត្រា $1 = ${number(khrRate())}៛</div>
      </div>
    </div>

    <div class="invoice__foot">
      <div class="invoice__thanks">
        <strong>សូមអរគុណ!</strong><br>
        វិក្កយបត្រនេះចេញដោយប្រព័ន្ធគ្រប់គ្រងការលក់ ${esc(s.shopName)}។
      </div>
      <div class="sign">
        <div>ហត្ថលេខាអ្នកលក់</div>
        <div class="sign__line">${esc(order.cashier || s.cashier)}</div>
      </div>
      <div class="sign">
        <div>ហត្ថលេខាអតិថិជន</div>
        <div class="sign__line">&nbsp;</div>
      </div>
    </div>
  </div>`;
}

function receiptHTML(order) {
  const s = db.settings;
  const d = new Date(order.createdAt);
  const rows = (order.items || []).map(it => `
    <tr><td colspan="2">${esc(it.name)}</td></tr>
    <tr>
      <td class="item-sub">${it.qty} x ${money(it.price)}</td>
      <td class="r item-sub">${money(it.price * it.qty)}</td>
    </tr>`).join("");

  return `
  <div class="receipt">
    <div class="en">${esc(s.shopNameEn || "")}</div>
    <h1>${esc(s.shopName)}</h1>
    <div class="center muted">${esc(s.phone)}</div>
    <div class="center muted">${esc(s.address)}</div>
    <div class="sep"></div>
    <div class="title">បង្កាន់ដៃ / RECEIPT</div>
    <div class="row"><span>លេខ</span><span>${esc(order.code)}</span></div>
    <div class="row"><span>កាលបរិច្ឆេទ</span><span>${fmtShort(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}</span></div>
    <div class="row"><span>អតិថិជន</span><span>${esc(order.customerName || "ទូទៅ")}</span></div>
    <div class="row"><span>អ្នកគិតលុយ</span><span>${esc(order.cashier || s.cashier)}</span></div>
    <div class="sep"></div>
    <table>${rows}</table>
    <div class="sep"></div>
    <div class="row"><span>សរុបរង</span><span>${money(order.subtotal)}</span></div>
    ${order.discount > 0 ? `<div class="row"><span>បញ្ចុះតម្លៃ</span><span>-${money(order.discount)}</span></div>` : ""}
    ${order.tax > 0 ? `<div class="row"><span>ពន្ធ VAT (${order.taxRate}%)</span><span>${money(order.tax)}</span></div>` : ""}
    <div class="row total"><span>សរុប</span><span>${money(order.total)}</span></div>
    <div class="row"><span>ជារៀល</span><span>${moneyKHR(order.total)}</span></div>
    <div class="row"><span>ការទូទាត់</span><span>${paymentLabel(order.payment)}</span></div>
    <div class="row"><span>ស្ថានភាព</span><span>${STATUS_META[order.status]?.label || order.status}</span></div>
    <div class="sep"></div>
    <div class="thanks">សូមអរគុណ! សូមអញ្ជើញមកម្តងទៀត</div>
    <div class="barcode">${esc(order.code)}</div>
  </div>`;
}

function printInvoice(order, format = "a4") {
  if (format === "receipt") printHTML(receiptHTML(order), { size: "80mm auto", margin: "0" });
  else printHTML(invoiceHTML(order), { size: "A4", margin: "12mm" });
}

function invoiceModal(order) {
  openModal({
    title: "វិក្កយបត្រ · " + order.code,
    sub: `${fmtDate(order.createdAt, true)} · ${order.customerName || "អតិថិជនទូទៅ"}`,
    size: "lg",
    body: `<div class="invoice-preview">${invoiceHTML(order)}</div>`,
    foot: `
      <div class="invoice-modal-actions">
        <select class="select select--sm" id="printFormat" aria-label="ទម្រង់បោះពុម្ព">
          <option value="a4">វិក្កយបត្រ A4</option>
          <option value="receipt">បង្កាន់ដៃ 80mm</option>
        </select>
        <span class="spacer"></span>
        <button class="btn btn--ghost" data-close>បិទ</button>
        <button class="btn btn--primary" id="btnPrintInvoice">${icon("print")} បោះពុម្ព</button>
      </div>`,
  });
  $("#btnPrintInvoice").addEventListener("click", () => {
    printInvoice(order, $("#printFormat").value);
  });
}

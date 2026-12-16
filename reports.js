/* ============================================================
   reports.js — sales analytics, chart, CSV, printed report
   ============================================================ */

let reportRange = defaultReportRange();

function defaultReportRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 29);
  return { from: dayKey(from), to: dayKey(to), preset: "30" };
}
function resetReportRange() { reportRange = defaultReportRange(); }

function daySeries(from, to) {
  const out = [];
  const cur = parseDay(from);
  const end = parseDay(to);
  let guard = 0;
  while (cur <= end && guard < 800) {
    out.push(dayKey(cur));
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return out;
}

function collectReport() {
  let { from, to } = reportRange;
  if (!from || !to) { const d = defaultReportRange(); from = d.from; to = d.to; }
  if (from > to) { const t = from; from = to; to = t; }

  const orders = db.orders.filter(o => {
    const k = dayKey(o.createdAt);
    return k && k >= from && k <= to;
  });
  const sold = orders.filter(o => isRevenueStatus(o.status));

  const revenue = round2(sold.reduce((s, o) => s + (Number(o.total) || 0), 0));
  const profit = round2(sold.reduce((s, o) => s + profitOf(o), 0));
  const itemsSold = sold.reduce((s, o) => s + (o.items || []).reduce((a, it) => a + it.qty, 0), 0);
  const avg = sold.length ? round2(revenue / sold.length) : 0;
  const cancelled = orders.filter(o => o.status === "cancelled").length;

  const payments = { cash: 0, aba: 0, card: 0 };
  sold.forEach(o => { payments[o.payment] = (payments[o.payment] || 0) + (Number(o.total) || 0); });

  const productMap = new Map();
  const catMap = new Map();
  sold.forEach(o => (o.items || []).forEach(it => {
    const key = it.productId || it.name;
    const row = productMap.get(key) || { name: it.name, qty: 0, revenue: 0, profit: 0 };
    row.qty += it.qty;
    row.revenue += it.price * it.qty;
    row.profit += (it.price - (it.cost || 0)) * it.qty;
    productMap.set(key, row);

    const ck = it.categoryId || "none";
    const cat = catMap.get(ck) || { name: catName(ck), icon: catIcon(ck), qty: 0, revenue: 0 };
    cat.qty += it.qty;
    cat.revenue += it.price * it.qty;
    catMap.set(ck, cat);
  }));

  const topProducts = [...productMap.values()]
    .map(p => ({ ...p, revenue: round2(p.revenue), profit: round2(p.profit) }))
    .sort((a, b) => b.revenue - a.revenue);
  const categories = [...catMap.values()]
    .map(c => ({ ...c, revenue: round2(c.revenue) }))
    .sort((a, b) => b.revenue - a.revenue);

  /* chart buckets */
  const days = daySeries(from, to);
  let chart = { labels: [], values: [], keys: [], kind: "day" };
  if (days.length <= 92) {
    const map = {};
    sold.forEach(o => {
      const k = dayKey(o.createdAt);
      map[k] = (map[k] || 0) + (Number(o.total) || 0);
    });
    chart.labels = days.map(d => `${d.slice(8, 10)}/${d.slice(5, 7)}`);
    chart.values = days.map(d => round2(map[d] || 0));
    chart.keys = days;
  } else {
    const map = new Map();
    sold.forEach(o => {
      const d = new Date(o.createdAt);
      const k = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
      map.set(k, (map.get(k) || 0) + (Number(o.total) || 0));
    });
    const keys = [...map.keys()].sort();
    chart.kind = "month";
    chart.labels = keys.map(k => `${k.slice(5, 7)}/${k.slice(2, 4)}`);
    chart.values = keys.map(k => round2(map.get(k)));
    chart.keys = keys;
  }

  return {
    from, to, orders, sold, revenue, profit, itemsSold, avg, cancelled,
    orderCount: sold.length,
    payments, topProducts, categories, chart,
  };
}

/* ---------------- Reports screen ---------------- */
function viewReports() {
  const data = collectReport();
  const maxPayment = Math.max(data.payments.cash || 0, data.payments.aba || 0, data.payments.card || 0, 1);
  const maxTop = data.topProducts[0]?.revenue || 1;
  const maxCat = data.categories[0]?.revenue || 1;
  const paidRate = data.orders.length ? Math.round(data.orderCount / data.orders.length * 100) : 0;

  $("#view").innerHTML = `
    ${pageHead("របាយការណ៍លក់", "វិភាគចំណូល ប្រាក់ចំណេញ និងទំនិញលក់ដាច់", `
      <button class="btn btn--ghost" id="btnReportCSV">${icon("download")} នាំចេញ CSV</button>
      <button class="btn btn--primary" id="btnReportPrint">${icon("print")} បោះពុម្ពរបាយការណ៍</button>
    `)}

    <div class="report-bar">
      <div class="chips" id="rangePresets">
        <button class="chip ${reportRange.preset === "7" ? "active" : ""}" data-range="7">៧ ថ្ងៃ</button>
        <button class="chip ${reportRange.preset === "30" ? "active" : ""}" data-range="30">៣០ ថ្ងៃ</button>
        <button class="chip ${reportRange.preset === "90" ? "active" : ""}" data-range="90">៩០ ថ្ងៃ</button>
        <button class="chip ${reportRange.preset === "month" ? "active" : ""}" data-range="month">ខែនេះ</button>
      </div>
      <span class="spacer"></span>
      <div class="range-inputs">
        <input class="input" type="date" id="rangeFrom" value="${reportRange.from}" aria-label="ចាប់ផ្តើម">
        <span class="range-sep">ដល់</span>
        <input class="input" type="date" id="rangeTo" value="${reportRange.to}" aria-label="បញ្ចប់">
        <button class="btn btn--ghost btn--sm" id="btnApplyRange">${icon("check")} អនុវត្ត</button>
      </div>
    </div>

    <div class="stats">
      <div class="stat">
        <div class="stat__label">${icon("cash")} ចំណូលសរុប</div>
        <div class="stat__value">${money(data.revenue)}</div>
        <div class="stat__sub">≈ ${moneyKHR(data.revenue)}</div>
        <div class="stat__icon">${icon("cash")}</div>
      </div>
      <div class="stat">
        <div class="stat__label">${icon("chart")} ប្រាក់ចំណេញដុល</div>
        <div class="stat__value pos">${money(data.profit)}</div>
        <div class="stat__sub">តាមដើមទុនផលិតផល</div>
        <div class="stat__icon">${icon("chart")}</div>
      </div>
      <div class="stat">
        <div class="stat__label">${icon("orders")} ការបញ្ជាទិញ</div>
        <div class="stat__value">${data.orderCount}</div>
        <div class="stat__sub">${paidRate}% នៃវិក្កយបត្រសរុប ${data.orders.length}</div>
        <div class="stat__icon">${icon("orders")}</div>
      </div>
      <div class="stat">
        <div class="stat__label">${icon("box")} ទំនិញលក់ចេញ</div>
        <div class="stat__value">${number(data.itemsSold)}</div>
        <div class="stat__sub">គិតជាចំនួនដុំ</div>
        <div class="stat__icon">${icon("box")}</div>
      </div>
      <div class="stat">
        <div class="stat__label">${icon("tag")} មធ្យមក្នុងមួយវិក្កយបត្រ</div>
        <div class="stat__value" style="font-size:20px">${money(data.avg)}</div>
        <div class="stat__sub">បោះបង់ ${data.cancelled} វិក្កយបត្រ</div>
        <div class="stat__icon">${icon("tag")}</div>
      </div>
    </div>

    <div class="report-grid">
      <section class="panel">
        <div class="panel__head">${icon("chart")}<h2>ចំណូលតាមកាលបរិច្ឆេទ</h2><span class="panel__hint">${fmtShort(parseDay(data.from))} — ${fmtShort(parseDay(data.to))}</span></div>
        <div class="chart-wrap"><canvas id="revenueChart" height="255"></canvas></div>
        <div class="chart-legend"><i></i> ចំណូលពីវិក្កយបត្រដែលបានបង់ (${data.chart.kind === "month" ? "ប្រចាំខែ" : "ប្រចាំថ្ងៃ"})</div>
      </section>

      <section class="panel">
        <div class="panel__head">${icon("card")}<h2>ការទូទាត់តាមវិធី</h2></div>
        <div class="split-list">
          ${["cash", "aba", "card"].map(k => {
            const val = data.payments[k] || 0;
            const pct = maxPayment ? Math.round(val / maxPayment * 100) : 0;
            const share = data.revenue ? Math.round(val / data.revenue * 100) : 0;
            return `<div class="split-item">
              <div class="split-item__top"><strong>${paymentLabel(k)}</strong><span>${money(val)}</span></div>
              <div class="split-bar"><i class="${k}" style="width:${pct}%"></i></div>
              <div class="split-item__sub">${share}% នៃចំណូល</div>
            </div>`;
          }).join("")}
        </div>
      </section>
    </div>

    <div class="report-grid">
      <section class="panel">
        <div class="panel__head">${icon("box")}<h2>ទំនិញលក់ដាច់បំផុត</h2><span class="panel__hint">កំពូល ${Math.min(8, data.topProducts.length)}</span></div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th class="c">#</th><th>ផលិតផល</th><th class="c">ចំនួន</th><th class="r">ចំណូល</th><th class="r">ចំណេញ</th><th>ភាគរយ</th></tr></thead>
            <tbody>
              ${data.topProducts.length ? data.topProducts.slice(0, 8).map((p, i) => `
                <tr>
                  <td class="c"><span class="rank ${i < 3 ? "top" : ""}">${i + 1}</span></td>
                  <td><div class="cell-prod__name">${esc(p.name)}</div></td>
                  <td class="c">${p.qty}</td>
                  <td class="r price">${money(p.revenue)}</td>
                  <td class="r muted">${money(p.profit)}</td>
                  <td>
                    <div class="share-cell">
                      <span class="small muted">${Math.round(p.revenue / maxTop * 100)}%</span>
                      <div class="share-cell__bar"><i style="width:${Math.round(p.revenue / maxTop * 100)}%"></i></div>
                    </div>
                  </td>
                </tr>`).join("") : `<tr><td colspan="6"><div class="empty">${icon("box")}<strong>គ្មានទិន្នន័យលក់</strong>មិនទាន់មានការលក់ក្នុងរយៈពេលនេះទេ។</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel">
        <div class="panel__head">${icon("tag")}<h2>ចំណូលតាមប្រភេទ</h2></div>
        <div class="split-list">
          ${data.categories.length ? data.categories.map(c => `
            <div class="split-item">
              <div class="split-item__top"><strong>${c.icon} ${esc(c.name)}</strong><span>${money(c.revenue)}</span></div>
              <div class="split-bar"><i style="width:${Math.round(c.revenue / maxCat * 100)}%"></i></div>
              <div class="split-item__sub">${c.qty} ដុំ · ${data.revenue ? Math.round(c.revenue / data.revenue * 100) : 0}% នៃចំណូល</div>
            </div>`).join("") : `<div class="empty">${icon("tag")}<strong>គ្មានទិន្នន័យ</strong></div>`}
        </div>
      </section>
    </div>`;

  mountReportChart(data.chart);

  $("#rangePresets").addEventListener("click", e => {
    const btn = e.target.closest("[data-range]");
    if (!btn) return;
    const n = btn.dataset.range;
    const to = new Date();
    const from = new Date();
    if (n === "month") {
      from.setDate(1);
    } else {
      from.setDate(from.getDate() - (Number(n) - 1));
    }
    reportRange = { from: dayKey(from), to: dayKey(to), preset: n };
    viewReports();
  });

  $("#btnApplyRange").addEventListener("click", () => {
    let from = $("#rangeFrom").value;
    let to = $("#rangeTo").value;
    if (!from || !to) { toast("សូមជ្រើសកាលបរិច្ឆេទឱ្យបានត្រឹមត្រូវ", "warn"); return; }
    if (from > to) { const t = from; from = to; to = t; }
    reportRange = { from, to, preset: "custom" };
    viewReports();
  });

  $("#btnReportCSV").addEventListener("click", () => {
    if (!data.orders.length) { toast("គ្មានទិន្នន័យសម្រាប់នាំចេញ", "warn"); return; }
    exportOrdersCSV(data.orders, `sales-report-${data.from}-${data.to}.csv`);
    toast("បាននាំចេញរបាយការណ៍ ✓");
  });

  $("#btnReportPrint").addEventListener("click", () => {
    printHTML(reportPrintHTML(data), { size: "A4", margin: "12mm" });
  });
}

/* ---------------- Chart ---------------- */
function niceCeil(v) {
  if (v <= 0) return 10;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return m * p;
}
const compactMoney = v => v >= 1000 ? "$" + (v / 1000).toFixed(v >= 10000 ? 0 : 1) + "k" : "$" + Math.round(v);

function drawReportChart(canvas, labels, values) {
  if (!canvas || !canvas.isConnected) return;
  const rect = canvas.getBoundingClientRect();
  const W = Math.max(260, Math.floor(rect.width));
  const H = Math.max(180, Math.floor(rect.height || 255));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const pad = { l: 48, r: 10, t: 14, b: 30 };
  const cw = W - pad.l - pad.r;
  const ch = H - pad.t - pad.b;
  const maxVal = Math.max(...values, 0);
  const top = niceCeil(maxVal || 10);

  ctx.font = "10px 'Kantumruy Pro', sans-serif";
  ctx.fillStyle = "#8c7a62";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  for (let i = 0; i <= 4; i++) {
    const y = pad.t + ch - (ch * i / 4);
    ctx.strokeStyle = i === 0 ? "#dbcbaa" : "#f0e7d4";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.l, y + .5);
    ctx.lineTo(W - pad.r, y + .5);
    ctx.stroke();
    ctx.fillText(compactMoney(top * i / 4), pad.l - 8, y);
  }

  const n = values.length || 1;
  const slot = cw / n;
  const bw = Math.max(3, Math.min(30, slot * 0.58));

  values.forEach((v, i) => {
    const h = ch * (v / top);
    const x = pad.l + slot * i + (slot - bw) / 2;
    const y = pad.t + ch - h;
    if (v > 0) {
      const grad = ctx.createLinearGradient(0, y, 0, pad.t + ch);
      grad.addColorStop(0, "#e2bd69");
      grad.addColorStop(1, "#8f2a2a");
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = "#f0e7d4";
    }
    const r = Math.min(4, bw / 2);
    const hh = Math.max(h, 2);
    const yy = pad.t + ch - hh;
    ctx.beginPath();
    ctx.moveTo(x, yy + hh);
    ctx.lineTo(x, yy + r);
    ctx.quadraticCurveTo(x, yy, x + r, yy);
    ctx.lineTo(x + bw - r, yy);
    ctx.quadraticCurveTo(x + bw, yy, x + bw, yy + r);
    ctx.lineTo(x + bw, yy + hh);
    ctx.closePath();
    ctx.fill();
  });

  const every = Math.max(1, Math.ceil(n / 8));
  ctx.fillStyle = "#8c7a62";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  labels.forEach((lab, i) => {
    if (i % every !== 0 && i !== n - 1) return;
    const x = pad.l + slot * i + slot / 2;
    ctx.fillText(lab, x, pad.t + ch + 9);
  });
}

let reportResizeHandler = null;
function mountReportChart(chart) {
  const canvas = $("#revenueChart");
  if (!canvas) return;
  const draw = () => drawReportChart(canvas, chart.labels, chart.values);
  draw();
  if (reportResizeHandler) window.removeEventListener("resize", reportResizeHandler);
  reportResizeHandler = () => { if (canvas.isConnected) draw(); };
  window.addEventListener("resize", reportResizeHandler);
}

/* ---------------- Printed report ---------------- */
function reportPrintHTML(data) {
  const s = db.settings;
  const dayRows = data.chart.kind === "day"
    ? data.chart.keys.map((k, i) => {
        const count = data.sold.filter(o => dayKey(o.createdAt) === k).length;
        return `<tr><td>${fmtShort(parseDay(k))}</td><td class="c">${count}</td><td class="r">${money(data.chart.values[i])}</td></tr>`;
      }).join("")
    : data.chart.keys.map((k, i) => `<tr><td>${k}</td><td class="c">—</td><td class="r">${money(data.chart.values[i])}</td></tr>`).join("");

  return `
  <div class="rep-print">
    <header class="rep-print__head">
      <div>
        <h1>${esc(s.shopName)}</h1>
        <p>${esc(s.shopNameEn || "")}</p>
        <p>${esc(s.address)}</p>
        <p>ទូរស័ព្ទ: ${esc(s.phone)}${s.email ? " · " + esc(s.email) : ""}</p>
      </div>
      <div class="right">
        <strong>របាយការណ៍លក់</strong>
        <div>SALES REPORT</div>
        <p>រយៈពេល: ${fmtShort(parseDay(data.from))} — ${fmtShort(parseDay(data.to))}</p>
        <p>បង្កើតនៅ: ${fmtDate(new Date(), true)}</p>
      </div>
    </header>

    <div class="rep-print__kpis">
      <div class="rep-print__kpi"><span>ចំណូលសរុប</span><strong>${money(data.revenue)}</strong></div>
      <div class="rep-print__kpi"><span>ប្រាក់ចំណេញដុល</span><strong>${money(data.profit)}</strong></div>
      <div class="rep-print__kpi"><span>វិក្កយបត្រ</span><strong>${data.orderCount}</strong></div>
      <div class="rep-print__kpi"><span>ទំនិញលក់ចេញ</span><strong>${number(data.itemsSold)}</strong></div>
    </div>

    <section class="rep-print__section">
      <h2>ចំណូលតាមកាលបរិច្ឆេទ</h2>
      <table>
        <thead><tr><th>កាលបរិច្ឆេទ</th><th class="c">វិក្កយបត្រ</th><th class="r">ចំណូល</th></tr></thead>
        <tbody>${dayRows || `<tr><td colspan="3" class="c">គ្មានទិន្នន័យ</td></tr>`}</tbody>
      </table>
    </section>

    <section class="rep-print__section">
      <h2>ទំនិញលក់ដាច់បំផុត</h2>
      <table>
        <thead><tr><th>ផលិតផល</th><th class="c">ចំនួន</th><th class="r">ចំណូល</th><th class="r">ចំណេញ</th></tr></thead>
        <tbody>
          ${data.topProducts.length ? data.topProducts.slice(0, 10).map(p => `<tr>
            <td>${esc(p.name)}</td><td class="c">${p.qty}</td><td class="r">${money(p.revenue)}</td><td class="r">${money(p.profit)}</td>
          </tr>`).join("") : `<tr><td colspan="4" class="c">គ្មានទិន្នន័យ</td></tr>`}
        </tbody>
      </table>
    </section>

    <section class="rep-print__section">
      <h2>សង្ខេបការទូទាត់ និងប្រភេទទំនិញ</h2>
      <table>
        <thead><tr><th>វិធីទូទាត់</th><th class="r">ចំនួនទឹកប្រាក់</th><th>ប្រភេទទំនិញ</th><th class="r">ចំណូល</th></tr></thead>
        <tbody>
          ${["cash", "aba", "card"].map((k, i) => {
            const cat = data.categories[i];
            return `<tr>
              <td>${paymentLabel(k)}</td><td class="r">${money(data.payments[k] || 0)}</td>
              <td>${cat ? cat.icon + " " + esc(cat.name) : "—"}</td><td class="r">${cat ? money(cat.revenue) : "—"}</td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </section>

    <div class="rep-print__foot">
      <div>មធ្យមក្នុងមួយវិក្កយបត្រ: <strong>${money(data.avg)}</strong> · បោះបង់: ${data.cancelled}</div>
      <div>ហត្ថលេខាអ្នកគ្រប់គ្រង: ______________________</div>
    </div>
  </div>`;
}

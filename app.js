/* ============================================================
   app.js — routes, navigation, bootstrap
   ============================================================ */

const ROUTES = {
  pos: {
    title: "គិតលុយ",
    sub: "ជ្រើសរើសទំនិញ និងចេញវិក្កយបត្រ",
    icon: "pos",
    group: "ប្រតិបត្តិការ",
    render: viewPOS,
  },
  orders: {
    title: "ការបញ្ជាទិញ",
    sub: "តាមដានវិក្កយបត្រ និងស្ថានភាពទូទាត់",
    icon: "orders",
    group: "ប្រតិបត្តិការ",
    render: viewOrders,
  },
  products: {
    title: "ផលិតផល",
    sub: "គ្រប់គ្រងទំនិញ តម្លៃ និងស្តុក",
    icon: "box",
    group: "គ្រប់គ្រង",
    render: viewProducts,
  },
  categories: {
    title: "ប្រភេទទំនិញ",
    sub: "រៀបចំក្រុមផលិតផលតាមប្រភេទ",
    icon: "tag",
    group: "គ្រប់គ្រង",
    render: viewCategories,
  },
  customers: {
    title: "អតិថិជន",
    sub: "ព័ត៌មាន និងប្រវត្តិទិញទំនិញ",
    icon: "users",
    group: "គ្រប់គ្រង",
    render: viewCustomers,
  },
  reports: {
    title: "របាយការណ៍លក់",
    sub: "វិភាគចំណូល ប្រាក់ចំណេញ និងទំនិញលក់ដាច់",
    icon: "chart",
    group: "វិភាគ",
    render: viewReports,
  },
  settings: {
    title: "ការកំណត់",
    sub: "ព័ត៌មានហាង ពន្ធ និងទិន្នន័យប្រព័ន្ធ",
    icon: "settings",
    group: "ប្រព័ន្ធ",
    render: viewSettings,
  },
};

function buildNav() {
  let html = "";
  let lastGroup = "";
  Object.entries(ROUTES).forEach(([key, r]) => {
    if (r.group !== lastGroup) {
      html += `<div class="nav__label">${r.group}</div>`;
      lastGroup = r.group;
    }
    html += `<a class="nav__link" href="#/${key}" data-route="${key}">
      ${icon(r.icon)}<span>${r.title}</span>
    </a>`;
  });
  $("#sideNav").innerHTML = html;
}

function updateBrand() {
  const s = db.settings;
  const brand = $("#brandName");
  if (brand) brand.textContent = s.shopName;
  const cashier = $("#cashierName");
  if (cashier) cashier.textContent = s.cashier || "អ្នកគិតលុយ";
  const avatar = $("#userAvatar");
  if (avatar) avatar.textContent = (s.cashier || "ស").trim().charAt(0) || "ស";
  document.title = `${s.shopName} — ប្រព័ន្ធគ្រប់គ្រងការលក់`;
}

function navigate() {
  const raw = (location.hash || "").replace(/^#\/?/, "");
  const key = ROUTES[raw] ? raw : "pos";
  if (!location.hash || !ROUTES[raw]) {
    try { history.replaceState(null, "", "#/" + key); } catch (e) { location.hash = "#/" + key; }
  }

  const route = ROUTES[key];
  $("#pageTitle").textContent = route.title;
  $("#pageSub").textContent = route.sub;
  $$(".nav__link").forEach(a => a.classList.toggle("active", a.dataset.route === key));
  route.render();
  $("#sidebar").classList.remove("open");
  closeModal();
  window.scrollTo(0, 0);
}

function boot() {
  buildNav();
  updateBrand();
  const chip = $("#todayChip");
  if (chip) chip.innerHTML = `${icon("calendar")} ${todayLabel()}`;

  $("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  document.addEventListener("click", e => {
    if (window.innerWidth > 1100) return;
    if (e.target.closest("#menuBtn")) return;
    const sidebar = $("#sidebar");
    if (!sidebar.classList.contains("open")) return;
    if (e.target.closest("#sidebar")) return;
    sidebar.classList.remove("open");
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") $("#sidebar").classList.remove("open");
  });

  window.addEventListener("hashchange", navigate);
  navigate();

  /* keep the topbar in sync when settings change */
  window.addEventListener("storage", e => {
    if (e.key === DB_KEY && e.newValue) {
      try { db = normalizeDB(JSON.parse(e.newValue)); updateBrand(); } catch (err) { /* ignore */ }
    }
  });
}

boot();

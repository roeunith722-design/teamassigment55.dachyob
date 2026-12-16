/* ============================================================
   db.js — data layer, seed data, formatting helpers
   ============================================================ */

const DB_KEY = "mekhala_pos_db_v1";
const CART_KEY = "mekhala_pos_cart_v1";

const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const uid = (p = "id") => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const esc = (v = "") => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
const toNum = v => {
  const n = parseFloat(String(v ?? "").replace(/[^0-9.\-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const money = n => {
  const v = round2(n);
  const abs = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (v < 0 ? "-$" : "$") + abs;
};
const number = n => (Number(n) || 0).toLocaleString("en-US");
const pad2 = n => String(n).padStart(2, "0");
const khrRate = () => Number(db?.settings?.khrRate) || 4100;
const moneyKHR = usd => "៛" + Math.round((Number(usd) || 0) * khrRate()).toLocaleString("en-US");
const khmerDigits = s => String(s).replace(/[0-9]/g, d => "០១២៣៤៥៦៧៨៩"[d]);

const KH_MONTHS = ["មករា","កុម្ភៈ","មីនា","មេសា","ឧសភា","មិថុនា","កក្កដា","សីហា","កញ្ញា","តុលា","វិច្ឆិកា","ធ្នូ"];
const KH_DAYS = ["អាទិត្យ","ចន្ទ","អង្គារ","ពុធ","ព្រហស្បតិ៍","សុក្រ","សៅរ៍"];

const dayKey = input => {
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const parseDay = key => {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
const fmtDate = (input, withTime = false) => {
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return "";
  const base = `${pad2(d.getDate())} ${KH_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return withTime ? `${base} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}` : base;
};
const fmtShort = input => {
  const d = input instanceof Date ? input : new Date(input);
  return isNaN(d.getTime()) ? "" : `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const todayLabel = () => {
  const d = new Date();
  return `ថ្ងៃ${KH_DAYS[d.getDay()]} ទី${khmerDigits(String(d.getDate()).padStart(2, "0"))} ${KH_MONTHS[d.getMonth()]} ${khmerDigits(d.getFullYear())}`;
};

/* ---------------- Seed data ---------------- */
const SEED_CATEGORIES = [
  { name: "អេឡិចត្រូនិច",        nameEn: "Electronics",    icon: "💻", desc: "ទូរស័ព្ទ កុំព្យូទ័រ និងឧបករណ៍ឆ្លាតវៃ" },
  { name: "សម្លៀកបំពាក់",       nameEn: "Clothing",       icon: "👕", desc: "សម្លៀកបំពាក់ និងម៉ូដបែបខ្មែរ" },
  { name: "ផ្ទះ និងផ្ទះបាយ",    nameEn: "Home & Kitchen", icon: "🏠", desc: "គ្រឿងបរិក្ខារផ្ទះ និងផ្ទះបាយ" },
  { name: "សម្រស់",             nameEn: "Beauty",         icon: "💄", desc: "ថែរក្សាសម្ផស្ស និងសុខភាពស្បែក" },
  { name: "កីឡា",               nameEn: "Sports",         icon: "⚽", desc: "ឧបករណ៍កីឡា និងហាត់ប្រាណ" },
  { name: "គ្រឿងទេស",           nameEn: "Grocery",        icon: "🌾", desc: "អាហារ និងគ្រឿងទេសប្រចាំថ្ងៃ" },
];

const SEED_PRODUCTS = [
  { c: 0, name: "Samsung Galaxy A55 5G",          en: "Samsung Galaxy A55", icon: "📱", price: 429,   cost: 380, stock: 14 },
  { c: 0, name: "កាសស្តាប់ Sony WH-1000XM5",      en: "Sony WH-1000XM5",    icon: "🎧", price: 279,   cost: 238, stock: 9 },
  { c: 0, name: "នាឡិកាឆ្លាតវៃ Smart Watch S9",   en: "Smart Watch S9",     icon: "⌚", price: 89,    cost: 62,  stock: 22 },
  { c: 0, name: "កុំព្យូទ័រ Laptop HP Core i5",   en: "HP Laptop 15",       icon: "💻", price: 649,   cost: 570, stock: 6 },
  { c: 0, name: "Power Bank 20000mAh",            en: "Power Bank",         icon: "🔋", price: 24,    cost: 15,  stock: 45 },
  { c: 0, name: "ឧបករណ៍បំពងសំឡេង JBL",           en: "JBL Speaker",        icon: "🔊", price: 59,    cost: 42,  stock: 18 },
  { c: 1, name: "អាវយឺតបោះពុម្ព Khmer Style",     en: "Khmer Tee",          icon: "👕", price: 15,    cost: 8,   stock: 62 },
  { c: 1, name: "ខោជីន Levi's 501",               en: "Levi's Jeans",       icon: "👖", price: 39,    cost: 26,  stock: 27 },
  { c: 1, name: "ស្បែកជើង Nike Runner",           en: "Nike Runner",        icon: "👟", price: 79,    cost: 55,  stock: 16 },
  { c: 1, name: "កាបូបស្ពាយធន់ទឹក",              en: "Waterproof Backpack",icon: "🎒", price: 32,    cost: 20,  stock: 24 },
  { c: 1, name: "មួកម៉ូដបែបខ្មែរ",               en: "Khmer Cap",          icon: "🧢", price: 9,     cost: 4.5, stock: 33 },
  { c: 2, name: "អំពូល LED បំភ្លឺបន្ទប់",          en: "LED Bulb",           icon: "💡", price: 12,    cost: 7,   stock: 54 },
  { c: 2, name: "ចង្ក្រានអគ្គិសនី ២ ក្បាល",       en: "Electric Stove",     icon: "🍳", price: 45,    cost: 32,  stock: 15 },
  { c: 2, name: "កាហ្វេម៉ាស៊ីន Delonghi",         en: "Delonghi Coffee",    icon: "☕", price: 129,   cost: 98,  stock: 7 },
  { c: 2, name: "ធុងទឹកត្រជាក់ ២០ លីត្រ",        en: "Water Dispenser",    icon: "🧊", price: 35,    cost: 24,  stock: 12 },
  { c: 3, name: "ក្រែមលាបមុខ Vitamin C",          en: "Vitamin C Cream",    icon: "🧴", price: 22,    cost: 13,  stock: 38 },
  { c: 3, name: "ក្រែមការពារកម្តៅ SPF 50+",      en: "Sunscreen SPF 50+",  icon: "🌞", price: 16,    cost: 9,   stock: 44 },
  { c: 3, name: "ទឹកអប់ Jasmine ស្រី",            en: "Jasmine Perfume",    icon: "🌸", price: 26,    cost: 17,  stock: 20 },
  { c: 3, name: "ម៉ាស៊ីនធ្វើមុខ Facial Steamer",  en: "Facial Steamer",     icon: "💆", price: 38,    cost: 27,  stock: 10 },
  { c: 4, name: "ដបទឹកកីឡា ១ លីត្រ",             en: "Sports Bottle",      icon: "🏃", price: 9,     cost: 5,   stock: 50 },
  { c: 4, name: "ខ្សែហាត់ប្រាណ Resistance Band", en: "Resistance Band",    icon: "🏋️", price: 14,    cost: 8,   stock: 36 },
  { c: 4, name: "បាល់បោះ Size 7",                 en: "Basketball",         icon: "🏀", price: 29,    cost: 19,  stock: 17 },
  { c: 5, name: "កាហ្វេម្សៅ មណ្ឌលគិរី 500g",      en: "Mondulkiri Coffee",  icon: "🥤", price: 8.5,   cost: 5.2, stock: 80 },
  { c: 5, name: "អង្ករសំរាំង ១០ គីឡូ",          en: "Fragrant Rice 10kg", icon: "🌾", price: 12,    cost: 9,   stock: 58 },
  { c: 5, name: "ទឹកត្រី ១ លីត្រ",               en: "Fish Sauce 1L",      icon: "🥫", price: 3.5,   cost: 2.2, stock: 90 },
  { c: 5, name: "ស្ករស ១ គីឡូ",                  en: "Sugar 1kg",          icon: "🍬", price: 1.8,   cost: 1.2, stock: 100 },
];

const SEED_CUSTOMERS = [
  { name: "សុខ ដារា",      phone: "012 345 678", email: "dara.sok@gmail.com",     address: "បឹងកេងកង, ភ្នំពេញ" },
  { name: "ចាន់ ស្រីមុំ",   phone: "098 765 432", email: "sreymom.chan@gmail.com", address: "ទួលគោក, ភ្នំពេញ" },
  { name: "លី វិសាល",       phone: "017 222 333", email: "visal.ly@gmail.com",     address: "ចំការមន, ភ្នំពេញ" },
  { name: "ព្រាប សុភា",     phone: "096 888 999", email: "sopha.p@yahoo.com",      address: "សែនសុខ, ភ្នំពេញ" },
  { name: "ហេង ចន្ធី",      phone: "081 456 789", email: "chanty.h@gmail.com",     address: "ដង្កោ, ភ្នំពេញ" },
  { name: "កែវ រតនា",       phone: "070 111 222", email: "rotana.keo@gmail.com",   address: "ស្ទឹងមានជ័យ, ភ្នំពេញ" },
  { name: "ស៊ុន មករា",      phone: "093 555 666", email: "makara.sun@gmail.com",   address: "ព្រែកឯង, ភ្នំពេញ" },
  { name: "ម៉ៅ សុជាតា",     phone: "088 777 888", email: "socheata.m@gmail.com",   address: "ជ្រោយចង្វារ, ភ្នំពេញ" },
  { name: "ទា សុវណ្ណ",      phone: "010 909 090", email: "sovann.tea@gmail.com",   address: "បាក់ខែង, ភ្នំពេញ" },
];

function buildSeed() {
  const now = new Date();
  const mkTime = (y, m, d) => new Date(y, m, d, 9, 0, 0).toISOString();

  const categories = SEED_CATEGORIES.map((c, i) => ({
    id: "cat_" + (i + 1),
    name: c.name, nameEn: c.nameEn, icon: c.icon, desc: c.desc,
    createdAt: mkTime(now.getFullYear(), 0, 1),
  }));

  const products = SEED_PRODUCTS.map((p, i) => ({
    id: "prd_" + (i + 1),
    sku: "MKH-" + String(i + 1).padStart(3, "0"),
    name: p.name, nameEn: p.en, icon: p.icon,
    categoryId: categories[p.c].id,
    price: p.price, cost: p.cost, stock: p.stock,
    active: true,
    createdAt: mkTime(now.getFullYear(), 0, 1),
  }));

  const customers = SEED_CUSTOMERS.map((c, i) => ({
    id: "cus_" + (i + 1),
    name: c.name, phone: c.phone, email: c.email, address: c.address,
    note: "",
    createdAt: mkTime(now.getFullYear(), 0, 1),
  }));

  /* deterministic pseudo-random generator */
  let seed = 20261210;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const pick = arr => arr[Math.floor(rnd() * arr.length)];

  const orders = [];
  for (let i = 0; i < 52; i++) {
    const daysAgo = Math.floor(rnd() * 30);
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(8 + Math.floor(rnd() * 11), Math.floor(rnd() * 60), Math.floor(rnd() * 60), 0);
    if (d > now) d.setTime(now.getTime() - Math.floor(rnd() * 3600 * 1000));

    const itemCount = 1 + Math.floor(rnd() * 3);
    const used = new Set();
    const items = [];
    while (items.length < itemCount) {
      const p = pick(products);
      if (used.has(p.id)) continue;
      used.add(p.id);
      const qty = 1 + Math.floor(rnd() * 3);
      items.push({ productId: p.id, name: p.name, price: p.price, cost: p.cost, qty, categoryId: p.categoryId });
    }
    const subtotal = round2(items.reduce((s, it) => s + it.price * it.qty, 0));
    const discount = rnd() < 0.22 ? round2(subtotal * (1 + Math.floor(rnd() * 4)) / 100) : 0;
    const total = round2(subtotal - discount);
    const r = rnd();
    const status = r < 0.7 ? "completed" : r < 0.85 ? "paid" : r < 0.95 ? "pending" : "cancelled";
    const customer = rnd() < 0.2 ? null : pick(customers);

    orders.push({
      id: "ord_seed_" + (i + 1),
      code: "",
      createdAt: d.toISOString(),
      customerId: customer ? customer.id : null,
      customerName: customer ? customer.name : "អតិថិជនទូទៅ",
      customerPhone: customer ? customer.phone : "",
      items, subtotal, discount,
      discountType: "amount", discountValue: discount,
      taxRate: 0, tax: 0, total,
      payment: pick(["cash", "cash", "cash", "aba", "card"]),
      status, note: "", cashier: "សុខ ដារា",
    });
  }

  orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  orders.forEach((o, i) => {
    const y = new Date(o.createdAt).getFullYear();
    o.code = `INV-${y}-${String(i + 1).padStart(4, "0")}`;
  });
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    categories, products, customers, orders,
    settings: {
      shopName: "មេខលា ម៉ាត",
      shopNameEn: "MEKHALA MART",
      phone: "012 345 678",
      email: "hello@mekhalamart.com",
      address: "ផ្ទះលេខ ១២៣ ផ្លូវសុខហេង, សង្កាត់ទន្លេបាសាក់, ខណ្ឌចំការមន, ភ្នំពេញ",
      cashier: "សុខ ដារា",
      taxRate: 0,
      khrRate: 4100,
      invoiceNote: "សូមអរគុណដែលបានគាំទ្រហាងយើងខ្ញុំ! ទំនិញអាចប្តូរវិញបានក្នុងរយៈពេល ៧ ថ្ងៃ ប្រសិនបើមានបញ្ហា និងមានបង្កាន់ដៃវិក្កយបត្រ។",
      invoiceSeq: orders.length,
    },
  };
}

/* ---------------- Load / save ---------------- */
function normalizeDB(raw) {
  const base = buildSeed();
  if (!raw || typeof raw !== "object") return base;
  const data = {
    categories: Array.isArray(raw.categories) ? raw.categories : base.categories,
    products: Array.isArray(raw.products) ? raw.products : base.products,
    customers: Array.isArray(raw.customers) ? raw.customers : base.customers,
    orders: Array.isArray(raw.orders) ? raw.orders : base.orders,
    settings: { ...base.settings, ...(raw.settings || {}) },
  };
  if (!Number.isFinite(Number(data.settings.invoiceSeq))) data.settings.invoiceSeq = data.orders.length;
  return data;
}

let db;
try {
  const raw = localStorage.getItem(DB_KEY);
  db = raw ? normalizeDB(JSON.parse(raw)) : buildSeed();
} catch (e) {
  db = buildSeed();
}

function saveDB() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (e) {
    if (typeof toast === "function") toast("មិនអាចរក្សាទុកទិន្នន័យបានទេ", "error");
  }
}

/* ---------------- Lookups ---------------- */
const getCategory = id => db.categories.find(c => c.id === id);
const getProduct  = id => db.products.find(p => p.id === id);
const getCustomer = id => db.customers.find(c => c.id === id);
const catName = id => getCategory(id)?.name || "គ្មានប្រភេទ";
const catIcon = id => getCategory(id)?.icon || "📦";
const customerName = id => getCustomer(id)?.name || "អតិថិជនទូទៅ";

const productCountByCat = catId => db.products.filter(p => p.categoryId === catId).length;
const stockValue = () => db.products.reduce((s, p) => s + (Number(p.cost) || 0) * (Number(p.stock) || 0), 0);

const isRevenueStatus = s => s === "paid" || s === "completed";
const revenueOf = order => isRevenueStatus(order.status) ? Number(order.total) || 0 : 0;
const profitOf = order => isRevenueStatus(order.status)
  ? (order.items || []).reduce((s, it) => s + ((it.price - (it.cost || 0)) * it.qty), 0)
  : 0;

function nextInvoiceNo(date = new Date()) {
  const seq = (Number(db.settings.invoiceSeq) || 0) + 1;
  db.settings.invoiceSeq = seq;
  return `INV-${date.getFullYear()}-${String(seq).padStart(4, "0")}`;
}

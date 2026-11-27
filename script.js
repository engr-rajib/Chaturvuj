/* =========================================================
   চতুর্ভূজ (Choturjuj) — Admin Dashboard Logic
   Pure Vanilla JS + Chart.js
   ========================================================= */
'use strict';

/* =========================================================
   1. HELPERS
   ========================================================= */
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const EN_FROM_BN = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };

const toBn = (v) => String(v).replace(/[0-9]/g, (d) => BN_DIGITS[d]);
const toEnDigits = (v) => String(v).replace(/[০-৯]/g, (d) => EN_FROM_BN[d]);
const fmtNum = (n) => toBn(Math.round(n).toLocaleString('en-IN'));
const fmtTk = (n) => (n < 0 ? '-' : '') + '৳' + fmtNum(Math.abs(n));
const fmtPct = (n, digits = 1) => toBn(Number(n).toFixed(digits)) + '%';
const fmtTkShort = (n) => {
  const a = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (a >= 1e7) return sign + '৳' + toBn((a / 1e7).toFixed(2)) + ' কোটি';
  if (a >= 1e5) return sign + '৳' + toBn((a / 1e5).toFixed(2)) + ' লাখ';
  return fmtTk(n);
};

const BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const BN_MONTHS_SHORT = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
const BN_DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const BN_DAYS_SHORT = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

const TODAY = new Date();
TODAY.setHours(0, 0, 0, 0);
const dayOffset = (n) => { const d = new Date(TODAY); d.setDate(d.getDate() + n); return d; };
const fmtDate = (d) => `${toBn(d.getDate())} ${BN_MONTHS[d.getMonth()]} ${toBn(d.getFullYear())}`;
const fmtDateShort = (d) => `${toBn(d.getDate())} ${BN_MONTHS_SHORT[d.getMonth()]}`;
const daysUntil = (d) => Math.round((d - TODAY) / 86400000);
const relDay = (d) => {
  const n = daysUntil(d);
  if (n === 0) return 'আজ';
  if (n === -1) return 'গতকাল';
  if (n === 1) return 'আগামীকাল';
  return n < 0 ? `${toBn(-n)} দিন আগে` : `${toBn(n)} দিন পর`;
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const initials = (name) => name.replace(/^(মোঃ|মো\.)\s*/, '').trim().charAt(0);
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

/* Safe localStorage wrapper */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
};

/* =========================================================
   2. DATA (realistic Bangladeshi dummy data, BDT)
   ========================================================= */
const BRANCHES = [
  { key: 'dhaka', name: 'ঢাকা', full: 'ঢাকা (প্রধান কার্যালয়)', color: '#2563eb' },
  { key: 'ctg', name: 'চট্টগ্রাম', full: 'চট্টগ্রাম শাখা', color: '#10b981' },
  { key: 'raj', name: 'রাজশাহী', full: 'রাজশাহী শাখা', color: '#f59e0b' },
  { key: 'syl', name: 'সিলেট', full: 'সিলেট শাখা', color: '#ef4444' },
];
const branchName = (k) => (BRANCHES.find((b) => b.key === k) || {}).name || k;
const AVATAR_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#7c3aed', '#0891b2', '#db2777', '#475569'];

/* 18 stock items. stock = per-branch units, pending = units booked but not delivered,
   reorder = reorder level, restock = days until next expected restock, sold = units sold this month */
const PRODUCTS = [
  { id: 'P01', en: 'King Size Bed', bn: 'কিং সাইজ বেড', icon: 'fa-bed', origin: 'imported', stock: { dhaka: 6, ctg: 3, raj: 2, syl: 3 }, cost: 58000, price: 78500, pending: 9, reorder: 8, restock: 5, sold: 42 },
  { id: 'P02', en: 'Queen Size Bed', bn: 'কুইন সাইজ বেড', icon: 'fa-bed', origin: 'imported', stock: { dhaka: 12, ctg: 7, raj: 4, syl: 5 }, cost: 46000, price: 62000, pending: 11, reorder: 10, restock: 18, sold: 58 },
  { id: 'P03', en: 'Double Bed', bn: 'ডাবল বেড', icon: 'fa-bed', origin: 'local', stock: { dhaka: 18, ctg: 10, raj: 7, syl: 8 }, cost: 34000, price: 45500, pending: 14, reorder: 12, restock: 24, sold: 96 },
  { id: 'P04', en: 'Semi-Double Bed', bn: 'সেমি-ডাবল বেড', icon: 'fa-bed', origin: 'local', stock: { dhaka: 15, ctg: 9, raj: 6, syl: 6 }, cost: 26000, price: 34800, pending: 8, reorder: 10, restock: 21, sold: 74 },
  { id: 'P05', en: 'Single Bed', bn: 'সিঙ্গেল বেড', icon: 'fa-bed', origin: 'local', stock: { dhaka: 20, ctg: 12, raj: 9, syl: 7 }, cost: 16500, price: 22500, pending: 10, reorder: 12, restock: 30, sold: 81 },
  { id: 'P06', en: 'Almirah', bn: 'আলমারি', icon: 'fa-door-closed', origin: 'local', stock: { dhaka: 14, ctg: 8, raj: 5, syl: 6 }, cost: 28000, price: 38500, pending: 12, reorder: 10, restock: 15, sold: 88 },
  { id: 'P07', en: 'Dressing Table', bn: 'ড্রেসিং টেবিল', icon: 'fa-table-cells-large', origin: 'local', stock: { dhaka: 9, ctg: 5, raj: 4, syl: 3 }, cost: 14500, price: 19800, pending: 7, reorder: 8, restock: 12, sold: 63 },
  { id: 'P08', en: 'Dining Table', bn: 'ডাইনিং টেবিল (৬ সিট)', icon: 'fa-utensils', origin: 'imported', stock: { dhaka: 4, ctg: 2, raj: 1, syl: 1 }, cost: 42000, price: 56000, pending: 10, reorder: 6, restock: 3, sold: 54 },
  { id: 'P09', en: 'Chair', bn: 'চেয়ার', icon: 'fa-chair', origin: 'local', stock: { dhaka: 85, ctg: 48, raj: 30, syl: 34 }, cost: 3200, price: 4500, pending: 64, reorder: 60, restock: 20, sold: 412 },
  { id: 'P10', en: 'TV Trolly', bn: 'টিভি ট্রলি', icon: 'fa-tv', origin: 'local', stock: { dhaka: 16, ctg: 9, raj: 6, syl: 5 }, cost: 7800, price: 10900, pending: 6, reorder: 8, restock: 26, sold: 47 },
  { id: 'P11', en: 'Sofa Set', bn: 'সোফা সেট (৫ সিট)', icon: 'fa-couch', origin: 'imported', stock: { dhaka: 7, ctg: 4, raj: 2, syl: 3 }, cost: 65000, price: 89000, pending: 9, reorder: 8, restock: 7, sold: 71 },
  { id: 'P12', en: 'Devine', bn: 'ডিভান', icon: 'fa-couch', origin: 'local', stock: { dhaka: 10, ctg: 6, raj: 4, syl: 4 }, cost: 18000, price: 24500, pending: 5, reorder: 8, restock: 19, sold: 39 },
  { id: 'P13', en: 'Sofa cum Bed', bn: 'সোফা কাম বেড', icon: 'fa-couch', origin: 'imported', stock: { dhaka: 5, ctg: 3, raj: 2, syl: 1 }, cost: 32000, price: 43500, pending: 6, reorder: 6, restock: 9, sold: 33 },
  { id: 'P14', en: 'Tea Table', bn: 'টি টেবিল', icon: 'fa-mug-hot', origin: 'local', stock: { dhaka: 22, ctg: 13, raj: 8, syl: 9 }, cost: 6500, price: 9200, pending: 11, reorder: 12, restock: 28, sold: 92 },
  { id: 'P15', en: 'Rocking Chair', bn: 'রকিং চেয়ার', icon: 'fa-chair', origin: 'imported', stock: { dhaka: 3, ctg: 1, raj: 1, syl: 0 }, cost: 11000, price: 15500, pending: 4, reorder: 5, restock: 6, sold: 26 },
  { id: 'P16', en: 'Shoe Rack', bn: 'জুতার র‍্যাক', icon: 'fa-shoe-prints', origin: 'local', stock: { dhaka: 28, ctg: 16, raj: 11, syl: 12 }, cost: 4200, price: 5900, pending: 15, reorder: 15, restock: 25, sold: 118 },
  { id: 'P17', en: 'Kitchen Rack', bn: 'কিচেন র‍্যাক', icon: 'fa-kitchen-set', origin: 'local', stock: { dhaka: 19, ctg: 11, raj: 7, syl: 8 }, cost: 5500, price: 7600, pending: 9, reorder: 12, restock: 22, sold: 77 },
  { id: 'P18', en: 'Corner Rack', bn: 'কর্নার র‍্যাক', icon: 'fa-layer-group', origin: 'local', stock: { dhaka: 9, ctg: 6, raj: 3, syl: 4 }, cost: 3800, price: 5300, pending: 13, reorder: 10, restock: 10, sold: 102 },
];
const productById = (id) => PRODUCTS.find((p) => p.id === id);
const totalStock = (p) => Object.values(p.stock).reduce((a, b) => a + b, 0);
const remainingStock = (p) => totalStock(p) - p.pending;
const stockLevel = (p) => { const r = remainingStock(p); return r <= 0 ? 'short' : r <= p.reorder ? 'low' : 'ok'; };

/* Today's product-wise sales */
const TODAY_SALES = [
  { id: 'P09', online: 8, offline: 14, delivery: 10 },
  { id: 'P03', online: 2, offline: 4, delivery: 3 },
  { id: 'P11', online: 0, offline: 2, delivery: 2 },
  { id: 'P06', online: 1, offline: 3, delivery: 2 },
  { id: 'P16', online: 3, offline: 5, delivery: 1 },
  { id: 'P18', online: 2, offline: 4, delivery: 3 },
  { id: 'P14', online: 2, offline: 3, delivery: 2 },
  { id: 'P01', online: 1, offline: 1, delivery: 2 },
  { id: 'P07', online: 1, offline: 2, delivery: 1 },
  { id: 'P05', online: 1, offline: 2, delivery: 1 },
];

/* Orders — d = day offset from today */
const ORDERS = [
  { id: 'ORD-10482', d: 0, cust: 'নাসরিন আক্তার', pid: 'P11', qty: 1, status: 'pending', branch: 'dhaka', channel: 'online' },
  { id: 'ORD-10481', d: 0, cust: 'তানভীর আহমেদ', pid: 'P09', qty: 6, status: 'pending', branch: 'ctg', channel: 'offline' },
  { id: 'ORD-10480', d: 0, cust: 'সৌমিত্র দাশগুপ্ত', pid: 'P01', qty: 1, status: 'pending', branch: 'dhaka', channel: 'online' },
  { id: 'ORD-10479', d: 0, cust: 'ফারহানা রহমান', pid: 'P07', qty: 1, status: 'delivered', branch: 'syl', channel: 'offline' },
  { id: 'ORD-10478', d: -1, cust: 'মোঃ আরিফুল ইসলাম', pid: 'P03', qty: 2, status: 'delivered', branch: 'dhaka', channel: 'offline' },
  { id: 'ORD-10477', d: -1, cust: 'শারমিন সুলতানা', pid: 'P16', qty: 2, status: 'pending', branch: 'raj', channel: 'online' },
  { id: 'ORD-10476', d: -1, cust: 'রফিকুল হাসান', pid: 'P08', qty: 1, status: 'pending', branch: 'ctg', channel: 'offline' },
  { id: 'ORD-10475', d: -2, cust: 'মাহমুদুল হক', pid: 'P06', qty: 1, status: 'cancelled', branch: 'dhaka', channel: 'online' },
  { id: 'ORD-10474', d: -2, cust: 'জান্নাতুল ফেরদৌস', pid: 'P13', qty: 1, status: 'delivered', branch: 'syl', channel: 'online' },
  { id: 'ORD-10473', d: -2, cust: 'অনুপম চক্রবর্তী', pid: 'P14', qty: 2, status: 'delivered', branch: 'raj', channel: 'offline' },
  { id: 'ORD-10472', d: -3, cust: 'কামরুন নাহার', pid: 'P02', qty: 1, status: 'pending', branch: 'dhaka', channel: 'offline' },
  { id: 'ORD-10471', d: -3, cust: 'ইমরান হোসেন', pid: 'P18', qty: 3, status: 'delivered', branch: 'ctg', channel: 'online' },
  { id: 'ORD-10470', d: -3, cust: 'সাবরিনা চৌধুরী', pid: 'P11', qty: 1, status: 'delivered', branch: 'dhaka', channel: 'offline' },
  { id: 'ORD-10469', d: -4, cust: 'আবদুল্লাহ আল মামুন', pid: 'P05', qty: 2, status: 'cancelled', branch: 'raj', channel: 'online' },
  { id: 'ORD-10468', d: -4, cust: 'প্রিয়াঙ্কা সাহা', pid: 'P10', qty: 1, status: 'delivered', branch: 'syl', channel: 'offline' },
  { id: 'ORD-10467', d: -5, cust: 'হাসিবুর রহমান', pid: 'P15', qty: 1, status: 'pending', branch: 'dhaka', channel: 'online' },
  { id: 'ORD-10466', d: -5, cust: 'নাসরিন আক্তার', pid: 'P09', qty: 4, status: 'delivered', branch: 'dhaka', channel: 'online' },
  { id: 'ORD-10465', d: -6, cust: 'তানভীর আহমেদ', pid: 'P12', qty: 1, status: 'delivered', branch: 'ctg', channel: 'offline' },
  { id: 'ORD-10464', d: -6, cust: 'সৌমিত্র দাশগুপ্ত', pid: 'P17', qty: 2, status: 'cancelled', branch: 'dhaka', channel: 'offline' },
  { id: 'ORD-10463', d: -7, cust: 'মোঃ আরিফুল ইসলাম', pid: 'P04', qty: 1, status: 'delivered', branch: 'dhaka', channel: 'online' },
  { id: 'ORD-10462', d: -8, cust: 'ফারহানা রহমান', pid: 'P06', qty: 2, status: 'pending', branch: 'syl', channel: 'offline' },
  { id: 'ORD-10461', d: -9, cust: 'রফিকুল হাসান', pid: 'P01', qty: 1, status: 'delivered', branch: 'ctg', channel: 'offline' },
].map((o) => ({ ...o, date: dayOffset(o.d) }));

const ORDER_STATUS = {
  pending: { label: 'পেন্ডিং', icon: 'fa-clock', cls: 'badge-pending' },
  delivered: { label: 'ডেলিভারড', icon: 'fa-circle-check', cls: 'badge-delivered' },
  cancelled: { label: 'বাতিল', icon: 'fa-ban', cls: 'badge-cancelled' },
};

/* Customers */
const CUSTOMERS = [
  { name: 'মোঃ আরিফুল ইসলাম', addr: 'বাড়ি ১২, রোড ৭, ধানমন্ডি, ঢাকা', phone: '01711-482935', orders: 14, total: 685400, status: 'vip' },
  { name: 'নাসরিন আক্তার', addr: 'সেক্টর ৭, উত্তরা, ঢাকা', phone: '01819-226704', orders: 11, total: 542300, status: 'vip' },
  { name: 'তানভীর আহমেদ', addr: 'আগ্রাবাদ বা/এ, চট্টগ্রাম', phone: '01558-904312', orders: 9, total: 318700, status: 'premium' },
  { name: 'ফারহানা রহমান', addr: 'জিন্দাবাজার, সিলেট', phone: '01915-773081', orders: 7, total: 246500, status: 'premium' },
  { name: 'সৌমিত্র দাশগুপ্ত', addr: 'গুলশান ২, ঢাকা', phone: '01730-551968', orders: 16, total: 912800, status: 'vip' },
  { name: 'রফিকুল হাসান', addr: 'খুলশী, চট্টগ্রাম', phone: '01672-308445', orders: 6, total: 228900, status: 'premium' },
  { name: 'শারমিন সুলতানা', addr: 'উপশহর, রাজশাহী', phone: '01923-640117', orders: 3, total: 46700, status: 'general' },
  { name: 'মাহমুদুল হক', addr: 'মিরপুর ১০, ঢাকা', phone: '01798-115620', orders: 4, total: 112400, status: 'general' },
  { name: 'জান্নাতুল ফেরদৌস', addr: 'শাহজালাল উপশহর, সিলেট', phone: '01611-879203', orders: 5, total: 187300, status: 'general' },
  { name: 'অনুপম চক্রবর্তী', addr: 'নিউমার্কেট, রাজশাহী', phone: '01534-260918', orders: 8, total: 264100, status: 'premium' },
  { name: 'কামরুন নাহার', addr: 'মোহাম্মদপুর, ঢাকা', phone: '01866-417352', orders: 2, total: 74800, status: 'general' },
  { name: 'ইমরান হোসেন', addr: 'পাঁচলাইশ, চট্টগ্রাম', phone: '01712-938504', orders: 5, total: 98600, status: 'general' },
  { name: 'সাবরিনা চৌধুরী', addr: 'বনানী, ঢাকা', phone: '01977-302661', orders: 12, total: 734500, status: 'vip' },
  { name: 'আবদুল্লাহ আল মামুন', addr: 'সাহেব বাজার, রাজশাহী', phone: '01309-552748', orders: 2, total: 45000, status: 'general' },
  { name: 'প্রিয়াঙ্কা সাহা', addr: 'আম্বরখানা, সিলেট', phone: '01821-649037', orders: 6, total: 205600, status: 'premium' },
  { name: 'হাসিবুর রহমান', addr: 'বসুন্ধরা আ/এ, ঢাকা', phone: '01407-883125', orders: 3, total: 61200, status: 'general' },
];
const CUSTOMER_STATUS = {
  general: { label: 'সাধারণ', cls: 'badge-general', icon: 'fa-user' },
  vip: { label: 'ভিআইপি', cls: 'badge-vip', icon: 'fa-crown' },
  premium: { label: 'প্রিমিয়াম', cls: 'badge-premium', icon: 'fa-gem' },
};

/* GRS — customer grievances & feedback */
const GRS = [
  { id: 'GRS-0231', d: 0, cust: 'নাসরিন আক্তার', branch: 'dhaka', type: 'complaint', subject: 'ডেলিভারি বিলম্ব', msg: 'সোফা সেটের ডেলিভারি নির্ধারিত সময়ের দুই দিন পরেও পাইনি। দ্রুত ব্যবস্থা নেওয়ার অনুরোধ করছি।', status: 'progress', reply: '' },
  { id: 'GRS-0230', d: -1, cust: 'রফিকুল হাসান', branch: 'ctg', type: 'complaint', subject: 'পণ্যে ত্রুটি', msg: 'ডাইনিং টেবিলের একটি পায়া সামান্য বাঁকা অবস্থায় পেয়েছি, পরিবর্তন চাই।', status: 'progress', reply: '' },
  { id: 'GRS-0229', d: -1, cust: 'জান্নাতুল ফেরদৌস', branch: 'syl', type: 'feedback', rating: 5, subject: 'চমৎকার সেবা', msg: 'সোফা কাম বেডের মান খুবই ভালো, ডেলিভারি টিমও আন্তরিক ছিল।', status: 'resolved', reply: 'আপনার মূল্যবান মতামতের জন্য আন্তরিক ধন্যবাদ।' },
  { id: 'GRS-0228', d: -2, cust: 'মাহমুদুল হক', branch: 'dhaka', type: 'complaint', subject: 'রিফান্ড সংক্রান্ত', msg: 'বাতিলকৃত আলমারির অগ্রিম ৳১০,০০০ এখনো ফেরত পাইনি।', status: 'progress', reply: '' },
  { id: 'GRS-0227', d: -3, cust: 'অনুপম চক্রবর্তী', branch: 'raj', type: 'suggestion', subject: 'কিস্তিতে পরিশোধ', msg: 'বিকাশ/নগদের মাধ্যমে কিস্তিতে পরিশোধের সুবিধা চালু করলে ভালো হয়।', status: 'resolved', reply: 'পরামর্শটি গৃহীত হয়েছে, শীঘ্রই EMI সুবিধা চালু হবে।' },
  { id: 'GRS-0226', d: -4, cust: 'ইমরান হোসেন', branch: 'ctg', type: 'complaint', subject: 'ভুল রং সরবরাহ', msg: 'কর্নার র‍্যাক ওয়ালনাট রঙে অর্ডার করেছিলাম, পেয়েছি ডার্ক ব্রাউন।', status: 'resolved', reply: 'দুঃখিত! সঠিক রঙের পণ্যটি পুনরায় পাঠানো হয়েছে।' },
  { id: 'GRS-0225', d: -5, cust: 'প্রিয়াঙ্কা সাহা', branch: 'syl', type: 'feedback', rating: 4, subject: 'শোরুম অভিজ্ঞতা', msg: 'সিলেট শোরুমের কর্মীরা খুবই সহযোগিতাপূর্ণ, তবে পার্কিং সুবিধা বাড়ানো দরকার।', status: 'resolved', reply: 'ধন্যবাদ! পার্কিং বিষয়টি বিবেচনায় নেওয়া হয়েছে।' },
  { id: 'GRS-0224', d: -6, cust: 'হাসিবুর রহমান', branch: 'dhaka', type: 'complaint', subject: 'হটলাইনে সাড়া নেই', msg: 'কাস্টমার কেয়ার নম্বরে বারবার কল করেও সংযোগ পাইনি।', status: 'progress', reply: '' },
].map((g) => ({ ...g, date: dayOffset(g.d) }));
const GRS_TYPE = {
  complaint: { label: 'অভিযোগ', cls: 'badge-cancelled', icon: 'fa-triangle-exclamation' },
  feedback: { label: 'মতামত', cls: 'badge-info', icon: 'fa-comment-dots' },
  suggestion: { label: 'পরামর্শ', cls: 'badge-violet', icon: 'fa-lightbulb' },
};

/* Timeframe configs for the dashboard */
const TIMEFRAMES = {
  daily: { label: 'দৈনিক', prefix: 'আজকের', cmp: 'গতকালের তুলনায়', online: 185400, offline: 342750, orders: 46, newCust: 12, pending: 18, income: 124300, delta: { online: 8.4, offline: 5.1, orders: 12.2, newCust: -4.0, pending: -6.5, income: 7.3 }, factor: 1 / 30, share: [44, 24, 17, 15], phase: 0.4 },
  weekly: { label: 'সাপ্তাহিক', prefix: 'এই সপ্তাহের', cmp: 'গত সপ্তাহের তুলনায়', online: 1248000, offline: 2136500, orders: 298, newCust: 74, pending: 41, income: 802000, delta: { online: 6.2, offline: 3.8, orders: 4.9, newCust: 9.1, pending: 3.2, income: 5.4 }, factor: 7 / 30, share: [46, 23, 16, 15], phase: 1.1 },
  fortnightly: { label: 'পাক্ষিক', prefix: 'এই পক্ষের', cmp: 'গত পক্ষের তুলনায়', online: 2510000, offline: 4385000, orders: 612, newCust: 151, pending: 57, income: 1645000, delta: { online: 4.7, offline: 2.6, orders: 3.4, newCust: 6.8, pending: -2.1, income: 3.9 }, factor: 14 / 30, share: [45, 25, 15, 15], phase: 2.3 },
  monthly: { label: 'মাসিক', prefix: 'এই মাসের', cmp: 'গত মাসের তুলনায়', online: 5420000, offline: 9275000, orders: 1284, newCust: 318, pending: 63, income: 3512000, delta: { online: 11.6, offline: 4.2, orders: 7.5, newCust: 12.4, pending: 8.0, income: 6.1 }, factor: 1, share: [47, 24, 15, 14], phase: 0.9 },
  yearly: { label: 'বার্ষিক', prefix: 'এই বছরের', cmp: 'গত বছরের তুলনায়', online: 61240000, offline: 104860000, orders: 14620, newCust: 3540, pending: 63, income: 39680000, delta: { online: 22.8, offline: 9.6, orders: 14.1, newCust: 18.3, pending: -11.2, income: 13.7 }, factor: 11.2, share: [48, 23, 15, 14], phase: 1.7 },
};

/* Finance — Jan..Nov of current fiscal year */
const FIN_MONTHS = {
  sales: [11840000, 10975000, 13860000, 12630000, 14280000, 11520000, 10890000, 11760000, 12450000, 13920000, 14695000],
  purchase: [8420000, 7960000, 9810000, 8740000, 10120000, 8030000, 7650000, 8240000, 8810000, 9680000, 10230000],
  expense: [1480000, 1450000, 1620000, 1530000, 1680000, 1490000, 1470000, 1500000, 1540000, 1610000, 1650000],
};

const LOANS = [
  { bank: 'সোনালী ব্যাংক পিএলসি', branch: 'মতিঝিল কর্পোরেট শাখা', purpose: 'আমদানি এলসি (চীন)', principal: 15000000, outstanding: 9240000, rate: 9.5, emi: 485000, left: 21, due: 8 },
  { bank: 'ইসলামী ব্যাংক বাংলাদেশ পিএলসি', branch: 'দিলকুশা শাখা', purpose: 'আমদানি এলসি (মালয়েশিয়া)', principal: 10000000, outstanding: 6320000, rate: 9.0, emi: 325000, left: 22, due: 12 },
  { bank: 'ডাচ্-বাংলা ব্যাংক পিএলসি', branch: 'আগ্রাবাদ শাখা', purpose: 'গুদাম সম্প্রসারণ', principal: 7500000, outstanding: 2860000, rate: 10.0, emi: 240000, left: 13, due: 5 },
  { bank: 'ব্র্যাক ব্যাংক পিএলসি', branch: 'গুলশান শাখা', purpose: 'চলতি মূলধন', principal: 5000000, outstanding: 4175000, rate: 11.0, emi: 195000, left: 24, due: 18 },
  { bank: 'ইস্টার্ন ব্যাংক পিএলসি', branch: 'প্রিন্সিপাল শাখা', purpose: 'আমদানি এলসি (ইতালি)', principal: 12000000, outstanding: 10800000, rate: 9.75, emi: 410000, left: 30, due: 3 },
].map((l) => ({ ...l, dueDate: dayOffset(l.due) }));

const DUES = [
  { cust: 'হোটেল সী প্যালেস লিমিটেড', loc: 'কক্সবাজার', inv: 'INV-2026-0912', branch: 'ctg', bill: 1845000, amount: 845000, due: -18 },
  { cust: 'গ্রীন ভিউ রিসোর্ট', loc: 'শ্রীমঙ্গল', inv: 'INV-2026-0947', branch: 'syl', bill: 1120000, amount: 520000, due: -6 },
  { cust: 'মোঃ আরিফুল ইসলাম', loc: 'ধানমন্ডি, ঢাকা', inv: 'INV-2026-1033', branch: 'dhaka', bill: 285000, amount: 185000, due: 10 },
  { cust: 'নর্থ সাউথ কর্পোরেট অফিস', loc: 'গুলশান, ঢাকা', inv: 'INV-2026-1041', branch: 'dhaka', bill: 2480000, amount: 1240000, due: 22 },
  { cust: 'সাবরিনা চৌধুরী', loc: 'বনানী, ঢাকা', inv: 'INV-2026-0868', branch: 'dhaka', bill: 196500, amount: 96500, due: -32 },
  { cust: 'রাজশাহী মডেল স্কুল', loc: 'রাজশাহী', inv: 'INV-2026-1012', branch: 'raj', bill: 736000, amount: 368000, due: 5 },
  { cust: 'অনুপম চক্রবর্তী', loc: 'নিউমার্কেট, রাজশাহী', inv: 'INV-2026-0995', branch: 'raj', bill: 124000, amount: 74000, due: -2 },
  { cust: 'ব্লু ওয়াটার অ্যাপার্টমেন্টস', loc: 'খুলশী, চট্টগ্রাম', inv: 'INV-2026-1050', branch: 'ctg', bill: 1310000, amount: 655000, due: 15 },
].map((d) => ({ ...d, dueDate: dayOffset(d.due) }));

/* =========================================================
   3. STATE
   ========================================================= */
const state = {
  section: 'dashboard',
  timeframe: 'daily',
  query: '',
  orderFilter: 'all',
  customerFilter: 'all',
  grsFilter: 'all',
  stockFilter: 'all',
  topSort: 'qty',
  notifTab: 'all',
  readNotifs: new Set(),
  replyTarget: null,
};
const charts = {};

/* =========================================================
   4. SEARCH
   ========================================================= */
const normQuery = () => toEnDigits(state.query.trim().toLowerCase());
const matches = (...parts) => {
  const q = normQuery();
  if (!q) return true;
  const hay = toEnDigits(parts.join(' ').toLowerCase()).replace(/-/g, '');
  return hay.includes(q.replace(/-/g, ''));
};
const emptyRow = (cols, msg = 'কোনো তথ্য পাওয়া যায়নি') =>
  `<tr class="empty-row"><td colspan="${cols}"><i class="fa-regular fa-folder-open"></i>${msg}</td></tr>`;

/* =========================================================
   5. THEME & CHART HELPERS
   ========================================================= */
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function chartColors() {
  return {
    text: cssVar('--muted'),
    grid: cssVar('--border'),
    surface: cssVar('--surface'),
    primary: cssVar('--primary'),
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    textStrong: cssVar('--text'),
  };
}
function applyChartDefaults() {
  if (!window.Chart) return;
  const c = chartColors();
  Chart.defaults.font.family = "'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.color = c.text;
  Chart.defaults.borderColor = c.grid;
  Chart.defaults.plugins.tooltip.backgroundColor = '#0f172a';
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.plugins.tooltip.titleFont = { weight: '600' };
}
const bnTick = (v) => toBn(v);
const shortTk = (v) => {
  const a = Math.abs(v);
  if (a >= 1e7) return toBn(+(v / 1e7).toFixed(1)) + ' কো';
  if (a >= 1e5) return toBn(+(v / 1e5).toFixed(1)) + ' লা';
  if (a >= 1e3) return toBn(+(v / 1e3).toFixed(0)) + ' হা';
  return toBn(v);
};
function destroyChart(key) { if (charts[key]) { charts[key].destroy(); delete charts[key]; } }

/* Deterministic distribution of a total into n slices */
function distribute(total, n, phase) {
  const w = Array.from({ length: n }, (_, i) => 1 + 0.32 * Math.sin(i * 1.7 + phase) + 0.14 * Math.cos(i * 0.9 + phase * 2));
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((x) => Math.round((x / sum) * total));
}
function trendLabels(tf) {
  switch (tf) {
    case 'daily': return ['১০টা', '১১টা', '১২টা', '১টা', '২টা', '৩টা', '৪টা', '৫টা', '৬টা', '৭টা', '৮টা', '৯টা'];
    case 'weekly': return Array.from({ length: 7 }, (_, i) => BN_DAYS_SHORT[dayOffset(i - 6).getDay()]);
    case 'fortnightly': return Array.from({ length: 14 }, (_, i) => fmtDateShort(dayOffset(i - 13)));
    case 'monthly': return ['১ম সপ্তাহ', '২য় সপ্তাহ', '৩য় সপ্তাহ', '৪র্থ সপ্তাহ'];
    case 'yearly': return Array.from({ length: 12 }, (_, i) => { const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - 11 + i, 1); return BN_MONTHS_SHORT[d.getMonth()]; });
    default: return [];
  }
}

/* =========================================================
   6. DASHBOARD
   ========================================================= */
function kpiCard({ tone, icon, label, value, delta, cmp, invert, extra = '' }, i) {
  const good = invert ? delta <= 0 : delta >= 0;
  const arrow = delta >= 0 ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down';
  return `
    <div class="kpi ${tone}" style="animation-delay:${i * 50}ms">
      <div class="kpi-top">
        <span class="kpi-label">${label}</span>
        <span class="kpi-icon"><i class="fa-solid ${icon}"></i></span>
      </div>
      <div class="kpi-value">${value}</div>${sparkSvg(i, good)}
      <div class="kpi-foot">
        <span class="trend ${good ? 'up' : 'down'}"><i class="fa-solid ${arrow}"></i>${fmtPct(Math.abs(delta))}</span>
        <span>${cmp}</span>${extra}
      </div>
    </div>`;
}

function renderKPIs() {
  const tf = TIMEFRAMES[state.timeframe];
  const total = tf.online + tf.offline;
  const cards = [
    { tone: 'tone-blue', icon: 'fa-globe', label: `${tf.prefix} বিক্রি (অনলাইন)`, value: fmtTk(tf.online), delta: tf.delta.online, cmp: tf.cmp },
    { tone: 'tone-green', icon: 'fa-store', label: `${tf.prefix} বিক্রি (অফলাইন)`, value: fmtTk(tf.offline), delta: tf.delta.offline, cmp: tf.cmp },
    { tone: 'tone-violet', icon: 'fa-bag-shopping', label: 'মোট অর্ডার', value: fmtNum(tf.orders) + ' টি', delta: tf.delta.orders, cmp: tf.cmp },
    { tone: 'tone-slate', icon: 'fa-user-plus', label: 'নতুন গ্রাহক', value: fmtNum(tf.newCust) + ' জন', delta: tf.delta.newCust, cmp: tf.cmp },
    { tone: 'tone-amber', icon: 'fa-hourglass-half', label: 'পেন্ডিং অর্ডার', value: fmtNum(tf.pending) + ' টি', delta: tf.delta.pending, cmp: tf.cmp, invert: true },
    { tone: 'tone-red', icon: 'fa-sack-dollar', label: `${tf.label} আয় (মুনাফা)`, value: fmtTk(tf.income), delta: tf.delta.income, cmp: `মোট বিক্রি ${fmtTkShort(total)}` },
  ];
  $('#kpiGrid').innerHTML = cards.map(kpiCard).join('');
  animateKPIs();
}

function renderTrendChart() {
  const tf = TIMEFRAMES[state.timeframe];
  const labels = trendLabels(state.timeframe);
  const online = distribute(tf.online, labels.length, tf.phase);
  const offline = distribute(tf.offline, labels.length, tf.phase + 1.3);
  const c = chartColors();
  $('#trendSub').textContent = `${tf.label} — অনলাইন বনাম অফলাইন বিক্রয় (৳)`;

  if (charts.trend) {
    const ch = charts.trend;
    ch.data.labels = labels;
    ch.data.datasets[0].data = online;
    ch.data.datasets[1].data = offline;
    ch.update();
    return;
  }
  const ctx = $('#trendChart').getContext('2d');
  const grad = (color) => {
    const g = ctx.createLinearGradient(0, 0, 0, 300);
    g.addColorStop(0, color + '40');
    g.addColorStop(1, color + '00');
    return g;
  };
  charts.trend = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'অনলাইন', data: online, borderColor: '#2563eb', backgroundColor: grad('#2563eb'), fill: true, tension: 0.4, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 5, pointBackgroundColor: '#2563eb' },
        { label: 'অফলাইন', data: offline, borderColor: '#10b981', backgroundColor: grad('#10b981'), fill: true, tension: 0.4, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 5, pointBackgroundColor: '#10b981' },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (it) => ` ${it.dataset.label}: ${fmtTk(it.raw)}` } },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: c.text, maxRotation: 0, autoSkip: true, autoSkipPadding: 12 } },
        y: { beginAtZero: true, grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, callback: shortTk } },
      },
    },
  });
}

function renderBranchChart() {
  const tf = TIMEFRAMES[state.timeframe];
  const total = tf.online + tf.offline;
  const c = chartColors();
  $('#branchSub').textContent = `${tf.label} মোট বিক্রয়: ${fmtTkShort(total)}`;
  $('#branchLegend').innerHTML = BRANCHES.map((b, i) => `
    <li><span class="sw" style="--c:${b.color}"></span><span>${b.full}</span>
      <span class="pct">${fmtPct(tf.share[i], 0)}</span>
      <span class="amt">${fmtTkShort((total * tf.share[i]) / 100)}</span></li>`).join('');

  if (charts.branch) {
    charts.branch.data.datasets[0].data = tf.share;
    charts.branch.update();
    return;
  }
  charts.branch = new Chart($('#branchChart'), {
    type: 'doughnut',
    data: {
      labels: BRANCHES.map((b) => b.name),
      datasets: [{ data: tf.share, backgroundColor: BRANCHES.map((b) => b.color), borderColor: c.surface, borderWidth: 3, hoverOffset: 8 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '68%',
      onClick: (e, els) => { if (els.length) branchDrill(els[0].index); },
      onHover: (e, els) => { e.native.target.style.cursor = els.length ? 'pointer' : 'default'; },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (it) => ` ${it.label}: ${fmtPct(it.raw, 0)}` } },
      },
    },
    plugins: [{
      id: 'centerText',
      afterDraw(chart) {
        const { ctx, chartArea: a } = chart;
        if (!a) return;
        const x = (a.left + a.right) / 2;
        const y = (a.top + a.bottom) / 2;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = cssVar('--muted');
        ctx.font = "500 12px 'Hind Siliguri', sans-serif";
        ctx.fillText('মোট বিক্রয়', x, y - 10);
        ctx.fillStyle = cssVar('--text');
        ctx.font = "700 18px 'Hind Siliguri', sans-serif";
        ctx.fillText(fmtTkShort(TIMEFRAMES[state.timeframe].online + TIMEFRAMES[state.timeframe].offline).replace(' ', '\u00a0'), x, y + 14);
        ctx.restore();
      },
    }],
  });
}

function renderDemandChart() {
  const tf = TIMEFRAMES[state.timeframe];
  const top = [...PRODUCTS].sort((a, b) => b.sold - a.sold).slice(0, 10);
  const data = top.map((p, i) => Math.max(1, Math.round(p.sold * tf.factor * (1 + 0.16 * Math.sin(i * 2.1 + tf.phase)))));
  const c = chartColors();
  $('#demandSub').textContent = `${tf.label} — শীর্ষ ১০টি পণ্যের বিক্রিত পরিমাণ (পিস)`;
  const palette = ['#2563eb', '#3b82f6', '#10b981', '#34d399', '#f59e0b', '#fbbf24', '#6366f1', '#818cf8', '#ef4444', '#f87171'];

  if (charts.demand) {
    charts.demand.data.labels = top.map((p) => p.bn);
    charts.demand.data.datasets[0].data = data;
    charts.demand.update();
    return;
  }
  charts.demand = new Chart($('#demandChart'), {
    type: 'bar',
    data: {
      labels: top.map((p) => p.bn),
      datasets: [{ label: 'চাহিদা (পিস)', data, backgroundColor: palette, borderRadius: 8, borderSkipped: false, maxBarThickness: 46 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (it) => ` চাহিদা: ${fmtNum(it.raw)} পিস` } },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: c.text, maxRotation: 40, minRotation: 0, autoSkip: false } },
        y: { beginAtZero: true, grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, callback: bnTick, precision: 0 } },
      },
    },
  });
}

function renderTodayTable() {
  const rows = TODAY_SALES.map((s) => ({ ...s, p: productById(s.id) }))
    .filter((r) => matches(r.p.bn, r.p.en));
  let tOn = 0, tOff = 0, tAmt = 0, tDel = 0;
  $('#todayBody').innerHTML = rows.length ? rows.map((r) => {
    const qty = r.online + r.offline;
    const amt = qty * r.p.price;
    tOn += r.online; tOff += r.offline; tAmt += amt; tDel += r.delivery;
    return `<tr>
      <td>${productCell(r.p)}</td>
      <td class="num">${fmtNum(r.online)}</td>
      <td class="num">${fmtNum(r.offline)}</td>
      <td class="num strong">${fmtNum(qty)}</td>
      <td class="num strong">${fmtTk(amt)}</td>
      <td class="num">${r.delivery ? `<span class="badge badge-pending"><i class="fa-solid fa-truck"></i>${fmtNum(r.delivery)}</span>` : '<span class="badge badge-delivered">০</span>'}</td>
    </tr>`;
  }).join('') : emptyRow(6);
  $('#todayFoot').innerHTML = rows.length ? `<tr><td>সর্বমোট</td><td class="num">${fmtNum(tOn)}</td><td class="num">${fmtNum(tOff)}</td><td class="num">${fmtNum(tOn + tOff)}</td><td class="num">${fmtTk(tAmt)}</td><td class="num">${fmtNum(tDel)}</td></tr>` : '';
  $('#todayCount').textContent = `${toBn(rows.length)}টি পণ্য`;
}

function productCell(p, sub) {
  return `<div class="cell-product"><span class="p-ico"><i class="fa-solid ${p.icon}"></i></span>
    <div><b>${esc(p.bn)}</b><small>${esc(sub || p.en)}</small></div></div>`;
}
function personCell(name, sub, idx) {
  const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
  return `<div class="cell-person"><span class="mini-avatar" style="--c:${color}">${esc(initials(name))}</span>
    <div><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></div>`;
}

function renderDashboard(chartsToo = true) {
  renderKPIs();
  renderTodayTable();
  renderHero();
  renderLeaderboard();
  if (chartsToo && window.Chart) {
    renderTrendChart();
    renderBranchChart();
    renderDemandChart();
  }
}

/* =========================================================
   7. ORDERS
   ========================================================= */
function renderOrders() {
  const counts = { all: ORDERS.length, pending: 0, delivered: 0, cancelled: 0 };
  ORDERS.forEach((o) => counts[o.status]++);
  Object.keys(counts).forEach((k) => { $(`#oc-${k}`).textContent = toBn(counts[k]); });

  const list = ORDERS.filter((o) => state.orderFilter === 'all' || o.status === state.orderFilter)
    .filter((o) => { const p = productById(o.pid); return matches(o.id, o.cust, p.bn, p.en, branchName(o.branch), ORDER_STATUS[o.status].label, fmtDate(o.date), o.channel === 'online' ? 'অনলাইন' : 'অফলাইন'); });

  $('#ordersBody').innerHTML = list.length ? list.map((o) => {
    const p = productById(o.pid);
    const st = ORDER_STATUS[o.status];
    const ci = CUSTOMERS.findIndex((c) => c.name === o.cust);
    const actions = o.status === 'pending'
      ? `<div class="row-actions">
           <button class="act-btn ok" data-order-act="delivered" data-id="${o.id}" title="ডেলিভারড হিসেবে চিহ্নিত করুন"><i class="fa-solid fa-check"></i></button>
           <button class="act-btn no" data-order-act="cancelled" data-id="${o.id}" title="অর্ডার বাতিল করুন"><i class="fa-solid fa-xmark"></i></button>
         </div>`
      : `<span class="act-done">—</span>`;
    return `<tr class="row-${o.status}">
      <td class="strong">${esc(o.id)}</td>
      <td>${fmtDate(o.date)}<span class="sub-line">${relDay(o.date)}</span></td>
      <td>${personCell(o.cust, '', ci < 0 ? 0 : ci)}</td>
      <td class="strike">${productCell(p)}</td>
      <td class="num strong">${fmtNum(o.qty)}</td>
      <td class="num strike">${fmtTk(o.qty * p.price)}</td>
      <td>${branchName(o.branch)}<span class="sub-line"><i class="fa-solid ${o.channel === 'online' ? 'fa-globe' : 'fa-store'}"></i> ${o.channel === 'online' ? 'অনলাইন' : 'অফলাইন'}</span></td>
      <td><span class="badge ${st.cls}"><i class="fa-solid ${st.icon}"></i>${st.label}</span></td>
      <td class="center">${actions}</td>
    </tr>`;
  }).join('') : emptyRow(9);
  $('#orderCount').textContent = `${toBn(list.length)}টি অর্ডার`;
  $('#navPendingBadge').textContent = toBn(counts.pending);
  $('#navPendingBadge').classList.toggle('is-zero', counts.pending === 0);
}

function updateOrderStatus(id, status) {
  const o = ORDERS.find((x) => x.id === id);
  if (!o || o.status !== 'pending') return;
  const p = productById(o.pid);
  o.status = status;
  // Keep stock module in sync: booked units leave "pending"; delivered units also leave branch stock
  p.pending = Math.max(0, p.pending - o.qty);
  pushActivity(status === 'delivered' ? 'fa-truck-fast' : 'fa-ban', status === 'delivered' ? 'success' : 'danger', `<b>${esc(o.id)}</b> — ${esc(o.cust)}-এর অর্ডার ${status === 'delivered' ? 'ডেলিভারি সম্পন্ন' : 'বাতিল'}`);
  if (status === 'delivered') p.stock[o.branch] = Math.max(0, p.stock[o.branch] - o.qty);
  renderOrders();
  renderStock();
  renderNotifications();
  toast(status === 'delivered' ? `${id} — ডেলিভারি সম্পন্ন হিসেবে চিহ্নিত হয়েছে` : `${id} — অর্ডার বাতিল করা হয়েছে`, status === 'delivered' ? 'success' : 'danger');
}

/* =========================================================
   8. TOP PRODUCTS
   ========================================================= */
function renderTopProducts() {
  const ranked = PRODUCTS.map((p) => ({ ...p, revenue: p.sold * p.price }))
    .sort((a, b) => (state.topSort === 'qty' ? b.sold - a.sold : b.revenue - a.revenue));
  const grand = ranked.reduce((a, p) => a + p.revenue, 0);

  $('#podium').innerHTML = ranked.slice(0, 3).map((p, i) => `
    <div class="podium-card r${i + 1}" style="animation-delay:${i * 70}ms">
      <span class="rank">#${toBn(i + 1)}</span>
      <div class="medal"><i class="fa-solid ${i === 0 ? 'fa-trophy' : 'fa-medal'}"></i></div>
      <h4>${esc(p.bn)}</h4>
      <span class="en">${esc(p.en)} · ${p.origin === 'imported' ? 'আমদানিকৃত' : 'দেশীয়'}</span>
      <div class="podium-stats">
        <div><small>বিক্রিত পরিমাণ</small><b>${fmtNum(p.sold)} পিস</b></div>
        <div><small>মোট মূল্য</small><b>${fmtTkShort(p.revenue)}</b></div>
      </div>
    </div>`).join('');

  const list = ranked.map((p, i) => ({ ...p, rank: i + 1 })).filter((p) => matches(p.bn, p.en, p.origin === 'imported' ? 'আমদানিকৃত' : 'দেশীয়'));
  $('#topBody').innerHTML = list.length ? list.map((p) => {
    const share = (p.revenue / grand) * 100;
    return `<tr>
      <td class="center"><span class="rank-num ${p.rank <= 3 ? 'top' : ''}">${toBn(p.rank)}</span></td>
      <td>${productCell(p)}</td>
      <td><span class="badge ${p.origin === 'imported' ? 'badge-info' : 'badge-soft'}"><i class="fa-solid ${p.origin === 'imported' ? 'fa-ship' : 'fa-industry'}"></i>${p.origin === 'imported' ? 'আমদানিকৃত' : 'দেশীয়'}</span></td>
      <td class="num">${fmtTk(p.price)}</td>
      <td class="num strong">${fmtNum(p.sold)} পিস</td>
      <td class="num strong">${fmtTk(p.revenue)}</td>
      <td><div class="progress-cell"><div class="progress"><span style="width:${Math.min(100, share * 5)}%"></span></div><em>${fmtPct(share)}</em></div></td>
    </tr>`;
  }).join('') : emptyRow(7);
  $('#topCount').textContent = `মোট বিক্রয়: ${fmtTkShort(grand)}`;
}

/* =========================================================
   9. CUSTOMERS
   ========================================================= */
function renderCustomers() {
  const count = (s) => CUSTOMERS.filter((c) => c.status === s).length;
  const totalValue = CUSTOMERS.reduce((a, c) => a + c.total, 0);
  $('#customerStats').innerHTML = [
    { tone: 'tone-blue', icon: 'fa-users', v: toBn(CUSTOMERS.length) + ' জন', l: 'মোট নিবন্ধিত গ্রাহক' },
    { tone: 'tone-amber', icon: 'fa-crown', v: toBn(count('vip')) + ' জন', l: 'ভিআইপি গ্রাহক' },
    { tone: 'tone-violet', icon: 'fa-gem', v: toBn(count('premium')) + ' জন', l: 'প্রিমিয়াম গ্রাহক' },
    { tone: 'tone-green', icon: 'fa-coins', v: fmtTkShort(totalValue), l: 'গ্রাহকদের মোট ক্রয়' },
  ].map(miniCard).join('');

  const list = CUSTOMERS.map((c, i) => ({ ...c, idx: i }))
    .filter((c) => state.customerFilter === 'all' || c.status === state.customerFilter)
    .filter((c) => matches(c.name, c.addr, c.phone, CUSTOMER_STATUS[c.status].label));
  $('#customersBody').innerHTML = list.length ? list.map((c) => {
    const st = CUSTOMER_STATUS[c.status];
    return `<tr>
      <td>${personCell(c.name, '', c.idx)}</td>
      <td><i class="fa-solid fa-location-dot" style="color:var(--muted);margin-right:6px"></i>${esc(c.addr)}</td>
      <td><a href="tel:${c.phone.replace('-', '')}"><i class="fa-solid fa-phone" style="color:var(--success);margin-right:6px"></i>${toBn(c.phone)}</a></td>
      <td class="num strong">${fmtNum(c.orders)} টি</td>
      <td class="num strong">${fmtTk(c.total)}</td>
      <td><span class="badge ${st.cls}"><i class="fa-solid ${st.icon}"></i>${st.label}</span></td>
    </tr>`;
  }).join('') : emptyRow(6);
  $('#customerCount').textContent = `${toBn(list.length)} জন গ্রাহক`;
}
function miniCard(m) {
  return `<div class="mini ${m.tone}"><span class="kpi-icon"><i class="fa-solid ${m.icon}"></i></span><div><strong>${m.v}</strong><span>${m.l}</span></div></div>`;
}

/* =========================================================
   10. GRS
   ========================================================= */
function renderGRS() {
  const prog = GRS.filter((g) => g.status === 'progress').length;
  const resolved = GRS.length - prog;
  const complaints = GRS.filter((g) => g.type === 'complaint').length;
  $('#grsStats').innerHTML = [
    { tone: 'tone-blue', icon: 'fa-ticket', v: toBn(GRS.length) + 'টি', l: 'মোট টিকিট' },
    { tone: 'tone-amber', icon: 'fa-spinner', v: toBn(prog) + 'টি', l: 'প্রক্রিয়াধীন' },
    { tone: 'tone-green', icon: 'fa-circle-check', v: toBn(resolved) + 'টি', l: 'নিষ্পন্ন' },
    { tone: 'tone-red', icon: 'fa-triangle-exclamation', v: toBn(complaints) + 'টি', l: 'অভিযোগ' },
  ].map(miniCard).join('');

  const list = GRS.filter((g) => state.grsFilter === 'all' || g.status === state.grsFilter)
    .filter((g) => matches(g.id, g.cust, branchName(g.branch), GRS_TYPE[g.type].label, g.subject, g.msg, g.reply));
  $('#grsBody').innerHTML = list.length ? list.map((g) => {
    const t = GRS_TYPE[g.type];
    const ci = CUSTOMERS.findIndex((c) => c.name === g.cust);
    const resolvedNow = g.status === 'resolved';
    const stars = g.rating ? `<span class="stars">${'★'.repeat(g.rating)}${'☆'.repeat(5 - g.rating)}</span>` : '';
    return `<tr>
      <td class="strong">${esc(g.id)}<span class="sub-line">${fmtDate(g.date)}</span></td>
      <td>${personCell(g.cust, '', ci < 0 ? 0 : ci)}</td>
      <td>${branchName(g.branch)}</td>
      <td><span class="badge ${t.cls}"><i class="fa-solid ${t.icon}"></i>${t.label}</span></td>
      <td class="msg">
        <span class="msg-subject">${esc(g.subject)} ${stars}</span>
        <span class="msg-body">${esc(g.msg)}</span>
        ${g.reply ? `<div class="msg-reply"><b><i class="fa-solid fa-reply"></i> উত্তর:</b> ${esc(g.reply)}</div>` : ''}
      </td>
      <td><span class="badge ${resolvedNow ? 'badge-delivered' : 'badge-pending'}"><i class="fa-solid ${resolvedNow ? 'fa-check' : 'fa-spinner'}"></i>${resolvedNow ? 'নিষ্পন্ন' : 'প্রক্রিয়াধীন'}</span></td>
      <td class="center"><div class="grs-actions">
        <button class="act-btn reply" data-grs-reply="${g.id}" title="উত্তর দিন"><i class="fa-solid fa-reply"></i></button>
        <label class="toggle" title="নিষ্পন্ন/প্রক্রিয়াধীন">
          <input type="checkbox" data-grs-toggle="${g.id}" ${resolvedNow ? 'checked' : ''} />
          <span class="track"></span>
        </label>
      </div></td>
    </tr>`;
  }).join('') : emptyRow(7);
  $('#grsCount').textContent = `${toBn(list.length)}টি টিকিট`;
  $('#navGrsBadge').textContent = toBn(prog);
  $('#navGrsBadge').classList.toggle('is-zero', prog === 0);
}

function openReplyModal(id) {
  const g = GRS.find((x) => x.id === id);
  if (!g) return;
  state.replyTarget = id;
  $('#grsModalTicket').innerHTML = `<b>${esc(g.id)} · ${esc(g.cust)}</b> (${branchName(g.branch)})<br><span class="muted">${esc(g.subject)} — ${esc(g.msg)}</span>`;
  $('#grsReplyText').value = g.reply || '';
  $('#grsResolveCheck').checked = true;
  $('#grsModal').classList.add('open');
  $('#grsModal').setAttribute('aria-hidden', 'false');
  setTimeout(() => $('#grsReplyText').focus(), 120);
}
function closeModal() {
  $('#grsModal').classList.remove('open');
  $('#grsModal').setAttribute('aria-hidden', 'true');
  state.replyTarget = null;
}
function sendReply() {
  const g = GRS.find((x) => x.id === state.replyTarget);
  const text = $('#grsReplyText').value.trim();
  if (!g) return;
  if (!text) { toast('অনুগ্রহ করে উত্তর লিখুন', 'warning'); $('#grsReplyText').focus(); return; }
  g.reply = text;
  if ($('#grsResolveCheck').checked) g.status = 'resolved';
  closeModal();
  renderGRS();
  pushActivity('fa-reply', 'info', `<b>${esc(g.id)}</b> — ${esc(g.cust)}-কে উত্তর পাঠানো হয়েছে`);
  toast(`${g.id} — উত্তর পাঠানো হয়েছে`, 'success');
}

/* =========================================================
   11. STOCK
   ========================================================= */
function renderStock() {
  const lowCount = PRODUCTS.filter((p) => stockLevel(p) !== 'ok').length;
  const units = PRODUCTS.reduce((a, p) => a + totalStock(p), 0);
  const value = PRODUCTS.reduce((a, p) => a + totalStock(p) * p.cost, 0);
  const pending = PRODUCTS.reduce((a, p) => a + p.pending, 0);
  $('#stockStats').innerHTML = [
    { tone: 'tone-blue', icon: 'fa-boxes-stacked', v: toBn(PRODUCTS.length) + ' ধরন', l: `মোট মজুদ ${fmtNum(units)} পিস` },
    { tone: 'tone-green', icon: 'fa-coins', v: fmtTkShort(value), l: 'মজুদের ক্রয়মূল্য' },
    { tone: 'tone-amber', icon: 'fa-truck-ramp-box', v: fmtNum(pending) + ' পিস', l: 'পেন্ডিং ডেলিভারি' },
    { tone: 'tone-red', icon: 'fa-triangle-exclamation', v: toBn(lowCount) + 'টি পণ্য', l: 'কম মজুদ / রিস্টক প্রয়োজন' },
  ].map(miniCard).join('');

  const list = PRODUCTS.filter((p) => {
    if (state.stockFilter === 'low') return stockLevel(p) !== 'ok';
    if (state.stockFilter === 'imported') return p.origin === 'imported';
    if (state.stockFilter === 'local') return p.origin === 'local';
    return true;
  }).filter((p) => matches(p.bn, p.en, p.origin === 'imported' ? 'আমদানিকৃত' : 'দেশীয়', stockLevel(p) !== 'ok' ? 'কম মজুদ' : ''));

  $('#stockBody').innerHTML = list.length ? list.map((p) => {
    const tot = totalStock(p);
    const rem = remainingStock(p);
    const lvl = stockLevel(p);
    const margin = ((p.price - p.cost) / p.price) * 100;
    const rd = dayOffset(p.restock);
    const remIcon = lvl === 'short' ? 'fa-circle-exclamation' : lvl === 'low' ? 'fa-triangle-exclamation' : 'fa-circle-check';
    const remLabel = lvl === 'short' ? `ঘাটতি ${fmtNum(Math.abs(rem))}` : fmtNum(rem);
    const restockBadge = lvl === 'short'
      ? '<span class="badge badge-cancelled"><i class="fa-solid fa-bolt"></i>জরুরি রিস্টক</span>'
      : lvl === 'low' ? '<span class="badge badge-pending"><i class="fa-solid fa-bell"></i>রিঅর্ডার করুন</span>' : '';
    return `<tr class="${lvl === 'short' ? 'row-short' : lvl === 'low' ? 'row-low' : ''}">
      <td>${productCell(p, `${p.en} · ${p.origin === 'imported' ? 'আমদানিকৃত' : 'দেশীয়'}`)}</td>
      ${BRANCHES.map((b) => `<td class="num ${p.stock[b.key] === 0 ? 'stock-zero' : ''}">${fmtNum(p.stock[b.key])}</td>`).join('')}
      <td class="num stock-total">${fmtNum(tot)}</td>
      <td class="num">${fmtTk(p.cost)}</td>
      <td class="num strong">${fmtTk(p.price)}<span class="margin-hint">মার্জিন ${fmtPct(margin)}</span></td>
      <td class="num">${fmtNum(p.pending)}</td>
      <td class="num"><span class="remain ${lvl}"><i class="fa-solid ${remIcon}"></i>${remLabel}</span><span class="sub-line">রিঅর্ডার সীমা: ${fmtNum(p.reorder)}</span></td>
      <td><div class="restock">${fmtDate(rd)}<small>${relDay(rd)}</small>${restockBadge}${restockAction(p, lvl)}</div></td>
    </tr>`;
  }).join('') : emptyRow(11);
  $('#navStockBadge').textContent = toBn(lowCount);
  $('#navStockBadge').classList.toggle('is-zero', lowCount === 0);
}

/* =========================================================
   12. FINANCE
   ========================================================= */
function financeTotals() {
  const sum = (arr) => arr.reduce((a, b) => a + b, 0);
  const sales = sum(FIN_MONTHS.sales);
  const purchase = sum(FIN_MONTHS.purchase);
  const expense = sum(FIN_MONTHS.expense);
  const interest = LOANS.reduce((a, l) => a + (l.outstanding * l.rate) / 100 * (11 / 12), 0);
  return { sales, purchase, expense, interest, gross: sales - purchase, net: sales - purchase - expense - interest };
}

function renderFinance() {
  const t = financeTotals();
  const loanOut = LOANS.reduce((a, l) => a + l.outstanding, 0);
  const dues = DUES.reduce((a, d) => a + d.amount, 0);
  const monthsN = FIN_MONTHS.sales.length;
  $('#financeSub').textContent = `${BN_MONTHS[0]} – ${BN_MONTHS[monthsN - 1]} ${toBn(TODAY.getFullYear())} পর্যন্ত হিসাব`;

  const cards = [
    { tone: 'tone-blue', icon: 'fa-cart-flatbed', label: 'মোট ক্রয় (বছর)', value: fmtTkShort(t.purchase), sub: `দেশীয় ও আমদানিকৃত আসবাবপত্র` },
    { tone: 'tone-green', icon: 'fa-cash-register', label: 'মোট বিক্রয় (বছর)', value: fmtTkShort(t.sales), sub: `ক্রয়ের চেয়ে ${fmtPct(((t.sales - t.purchase) / t.purchase) * 100)} বেশি` },
    { tone: 'tone-violet', icon: 'fa-chart-line', label: 'নিট মুনাফা (বছর)', value: fmtTkShort(t.net), sub: `নিট মার্জিন ${fmtPct((t.net / t.sales) * 100)}` },
    { tone: 'tone-red', icon: 'fa-building-columns', label: 'অপরিশোধিত ব্যাংক লোন', value: fmtTkShort(loanOut), sub: `${toBn(LOANS.length)}টি ব্যাংকে` },
    { tone: 'tone-amber', icon: 'fa-file-invoice-dollar', label: 'গ্রাহকের নিকট বকেয়া', value: fmtTkShort(dues), sub: `${toBn(DUES.filter((d) => d.due < 0).length)}টি মেয়াদোত্তীর্ণ` },
  ];
  $('#financeCards').innerHTML = cards.map((c, i) => `
    <div class="kpi ${c.tone}" style="animation-delay:${i * 50}ms">
      <div class="kpi-top"><span class="kpi-label">${c.label}</span><span class="kpi-icon"><i class="fa-solid ${c.icon}"></i></span></div>
      <div class="kpi-value">${c.value}</div>
      <div class="kpi-foot">${c.sub}</div>
    </div>`).join('');

  // Profit breakdown
  const pct = (v) => ((v / t.sales) * 100).toFixed(1);
  $('#profitBreakdown').innerHTML = `
    <div class="pb-row"><span><i class="fa-solid fa-cash-register" style="color:var(--success)"></i>মোট বিক্রয়</span><b>${fmtTk(t.sales)}</b></div>
    <div class="pb-row minus"><span><i class="fa-solid fa-minus"></i>আসবাবপত্র ক্রয়</span><b>${fmtTk(t.purchase)}</b></div>
    <div class="pb-row"><span><i class="fa-solid fa-equals"></i>মোট মুনাফা</span><b>${fmtTk(t.gross)}</b></div>
    <div class="pb-row minus"><span><i class="fa-solid fa-minus"></i>পরিচালন ব্যয় (ভাড়া, বেতন, পরিবহন)</span><b>${fmtTk(t.expense)}</b></div>
    <div class="pb-row minus"><span><i class="fa-solid fa-minus"></i>ব্যাংক ঋণের সুদ (আনুমানিক)</span><b>${fmtTk(t.interest)}</b></div>
    <div class="pb-row total"><span><i class="fa-solid fa-sack-dollar"></i><b style="color:inherit">নিট মুনাফা</b></span><b>${fmtTk(t.net)}</b></div>
    <div class="pb-meter">
      <div class="bar">
        <span style="width:${pct(t.purchase)}%;background:#2563eb"></span>
        <span style="width:${pct(t.expense)}%;background:#f59e0b"></span>
        <span style="width:${pct(t.interest)}%;background:#ef4444"></span>
        <span style="width:${pct(t.net)}%;background:#10b981"></span>
      </div>
      <div class="keys">
        <span><i style="--c:#2563eb"></i>ক্রয় ${toBn(pct(t.purchase))}%</span>
        <span><i style="--c:#f59e0b"></i>ব্যয় ${toBn(pct(t.expense))}%</span>
        <span><i style="--c:#ef4444"></i>সুদ ${toBn(pct(t.interest))}%</span>
        <span><i style="--c:#10b981"></i>নিট ${toBn(pct(t.net))}%</span>
      </div>
    </div>`;

  // Monthly table
  const months = FIN_MONTHS.sales.map((s, i) => {
    const pu = FIN_MONTHS.purchase[i];
    const ex = FIN_MONTHS.expense[i];
    return { m: BN_MONTHS[i], sales: s, purchase: pu, expense: ex, gross: s - pu, net: s - pu - ex };
  }).filter((r) => matches(r.m));
  $('#monthBody').innerHTML = months.length ? months.map((r) => `
    <tr><td class="strong">${r.m}</td>
      <td class="num">${fmtTk(r.purchase)}</td>
      <td class="num">${fmtTk(r.sales)}</td>
      <td class="num">${fmtTk(r.gross)}</td>
      <td class="num">${fmtTk(r.expense)}</td>
      <td class="num ${r.net >= 0 ? 'pos' : 'neg'}">${fmtTk(r.net)}</td>
      <td class="num">${fmtPct((r.net / r.sales) * 100)}</td></tr>`).join('') : emptyRow(7);
  const opNet = t.sales - t.purchase - t.expense;
  $('#monthFoot').innerHTML = `<tr><td>সর্বমোট</td><td class="num">${fmtTk(t.purchase)}</td><td class="num">${fmtTk(t.sales)}</td><td class="num">${fmtTk(t.gross)}</td><td class="num">${fmtTk(t.expense)}</td><td class="num pos">${fmtTk(opNet)}</td><td class="num">${fmtPct((opNet / t.sales) * 100)}</td></tr>`;
  $('#monthCount').textContent = `${toBn(FIN_MONTHS.sales.length)} মাস`;

  // Loans
  const loans = LOANS.filter((l) => matches(l.bank, l.branch, l.purpose));
  $('#loanBody').innerHTML = loans.length ? loans.map((l) => {
    const paid = ((l.principal - l.outstanding) / l.principal) * 100;
    const soon = l.due <= 5;
    return `<tr>
      <td><div class="cell-product"><span class="p-ico"><i class="fa-solid fa-building-columns"></i></span><div><b>${esc(l.bank)}</b><small>${esc(l.branch)}</small></div></div></td>
      <td>${esc(l.purpose)}</td>
      <td class="num">${fmtTk(l.principal)}</td>
      <td class="num strong neg">${fmtTk(l.outstanding)}</td>
      <td><div class="progress-cell"><div class="progress" style="--c:var(--success)"><span style="width:${paid}%"></span></div><em>${fmtPct(paid, 0)}</em></div></td>
      <td class="num">${fmtPct(l.rate, 2)}</td>
      <td class="num strong">${fmtTk(l.emi)}</td>
      <td class="num">${toBn(l.left)}টি</td>
      <td>${fmtDate(l.dueDate)}<span class="sub-line">${soon ? '<span class="badge badge-cancelled"><i class="fa-solid fa-bell"></i>' + relDay(l.dueDate) + '</span>' : relDay(l.dueDate)}</span>${loanAction(l)}</td>
    </tr>`;
  }).join('') : emptyRow(9);
  $('#loanFoot').innerHTML = `<tr><td colspan="2">সর্বমোট</td><td class="num">${fmtTk(LOANS.reduce((a, l) => a + l.principal, 0))}</td><td class="num neg">${fmtTk(loanOut)}</td><td></td><td></td><td class="num">${fmtTk(LOANS.reduce((a, l) => a + l.emi, 0))}</td><td colspan="2">মাসিক মোট কিস্তি</td></tr>`;
  $('#loanCount').textContent = `${toBn(loans.length)}টি ঋণ`;

  // Dues
  const dueList = DUES.filter((d) => matches(d.cust, d.loc, d.inv, branchName(d.branch)));
  $('#dueBody').innerHTML = dueList.length ? dueList.map((d, i) => {
    let badge;
    if (d.due < 0) badge = `<span class="badge badge-cancelled"><i class="fa-solid fa-circle-exclamation"></i>মেয়াদোত্তীর্ণ (${toBn(-d.due)} দিন)</span>`;
    else if (d.due <= 7) badge = `<span class="badge badge-pending"><i class="fa-solid fa-clock"></i>শীঘ্রই প্রাপ্য</span>`;
    else badge = `<span class="badge badge-delivered"><i class="fa-solid fa-circle-check"></i>চলমান</span>`;
    return `<tr>
      <td>${personCell(d.cust, d.loc, i + 2)}</td>
      <td>${esc(d.inv)}</td>
      <td>${branchName(d.branch)}</td>
      <td class="num">${fmtTk(d.bill)}</td>
      <td class="num strong">${fmtTk(d.amount)}</td>
      <td>${fmtDate(d.dueDate)}<span class="sub-line">${relDay(d.dueDate)}</span></td>
      <td>${badge}${dueActions(d)}</td>
    </tr>`;
  }).join('') : emptyRow(7);
  $('#dueFoot').innerHTML = `<tr><td colspan="3">সর্বমোট বকেয়া</td><td class="num">${fmtTk(DUES.reduce((a, d) => a + d.bill, 0))}</td><td class="num">${fmtTk(dues)}</td><td colspan="2"></td></tr>`;
  $('#dueCount').textContent = `${toBn(dueList.length)}টি ইনভয়েস`;
}

function renderFinanceChart() {
  if (!window.Chart) return;
  const c = chartColors();
  const labels = FIN_MONTHS.sales.map((_, i) => BN_MONTHS_SHORT[i]);
  const net = FIN_MONTHS.sales.map((s, i) => s - FIN_MONTHS.purchase[i] - FIN_MONTHS.expense[i]);
  destroyChart('finance');
  charts.finance = new Chart($('#financeChart'), {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'ক্রয়', data: FIN_MONTHS.purchase, backgroundColor: '#2563eb', borderRadius: 6, maxBarThickness: 22, order: 2 },
        { label: 'বিক্রয়', data: FIN_MONTHS.sales, backgroundColor: '#10b981', borderRadius: 6, maxBarThickness: 22, order: 2 },
        { label: 'নিট মুনাফা', data: net, type: 'line', borderColor: '#f59e0b', backgroundColor: '#f59e0b', tension: 0.35, borderWidth: 2.5, pointRadius: 3, pointHoverRadius: 6, order: 1 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'top', align: 'end', labels: { usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 10, color: c.text } },
        tooltip: { callbacks: { label: (it) => ` ${it.dataset.label}: ${fmtTk(it.raw)}` } },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: c.text } },
        y: { beginAtZero: true, grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, callback: shortTk } },
      },
    },
  });
}

/* =========================================================
   13. NOTIFICATIONS
   ========================================================= */
function buildNotifications() {
  const stock = PRODUCTS.filter((p) => stockLevel(p) !== 'ok').map((p) => {
    const r = remainingStock(p);
    return {
      key: 'stock-' + p.id, cat: 'stock', icon: 'fa-box-open', target: 'stock',
      html: `<b>${esc(p.bn)}</b> — ${r <= 0 ? `মজুদ ঘাটতি ${fmtNum(Math.abs(r))} পিস` : `মাত্র ${fmtNum(r)} পিস অবশিষ্ট`}`,
      sub: `রিস্টক সম্ভাব্য: ${fmtDate(dayOffset(p.restock))}`,
    };
  });
  const fresh = ORDERS.filter((o) => o.status === 'pending' && o.d === 0).map((o) => ({
    key: 'new-' + o.id, cat: 'new', icon: 'fa-cart-plus', target: 'orders',
    html: `<b>${esc(o.cust)}</b> ${esc(productById(o.pid).bn)} ×${toBn(o.qty)} অর্ডার করেছেন`,
    sub: `${o.id} · ${branchName(o.branch)} · ${o.channel === 'online' ? 'অনলাইন' : 'অফলাইন'}`,
  }));
  const pend = ORDERS.filter((o) => o.status === 'pending' && o.d < 0).map((o) => ({
    key: 'pend-' + o.id, cat: 'pending', icon: 'fa-hourglass-half', target: 'orders',
    html: `<b>${esc(o.id)}</b> — ${esc(productById(o.pid).bn)} ডেলিভারির অপেক্ষায়`,
    sub: `${esc(o.cust)} · ${relDay(o.date)} থেকে পেন্ডিং`,
  }));
  return { stock, new: fresh, pending: pend };
}

function renderNotifications() {
  const n = buildNotifications();
  const all = [...n.stock, ...n.new, ...n.pending];
  const unread = all.filter((x) => !state.readNotifs.has(x.key)).length;
  const badge = $('#notifCount');
  const prev = badge.dataset.v;
  badge.textContent = unread > 99 ? '৯৯+' : toBn(unread);
  badge.dataset.v = unread;
  badge.classList.toggle('is-zero', unread === 0);
  if (prev !== undefined && +prev < unread) { $('#notifBtn').classList.remove('ring'); void $('#notifBtn').offsetWidth; $('#notifBtn').classList.add('ring'); }
  $('#notifSummary').textContent = `${toBn(unread)}টি অপঠিত · মোট ${toBn(all.length)}টি`;

  const groups = [
    { k: 'stock', title: 'মজুদ শেষ হওয়ার সতর্কতা', items: n.stock },
    { k: 'new', title: 'নতুন অর্ডার', items: n.new },
    { k: 'pending', title: 'পেন্ডিং অর্ডার', items: n.pending },
  ].filter((g) => state.notifTab === 'all' || state.notifTab === g.k);

  const html = groups.map((g) => g.items.length ? `
    <div class="notif-group-title">${g.title}<span class="cnt">${toBn(g.items.length)}</span></div>
    ${g.items.map((it) => `
      <button class="notif-item ${state.readNotifs.has(it.key) ? '' : 'unread'}" data-nkey="${it.key}" data-ntarget="${it.target}">
        <span class="notif-icon ${it.cat}"><i class="fa-solid ${it.icon}"></i></span>
        <span class="notif-text">${it.html}<small>${it.sub}</small></span>
      </button>`).join('')}` : '').join('');
  $('#notifBody').innerHTML = html || '<div class="notif-empty"><i class="fa-regular fa-bell-slash"></i><br>কোনো নোটিফিকেশন নেই</div>';
}

/* =========================================================
   14. NAVIGATION, THEME, UI
   ========================================================= */
const SECTIONS = ['dashboard', 'orders', 'top-products', 'customers', 'grs', 'stock', 'finance'];

function showSection(id) {
  if (!SECTIONS.includes(id)) id = 'dashboard';
  state.section = id;
  $$('.section').forEach((s) => s.classList.toggle('active', s.id === 'sec-' + id));
  $$('.nav-link').forEach((a) => a.classList.toggle('active', a.dataset.target === id));
  document.body.classList.remove('sidebar-open');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Charts need a visible canvas to size correctly — build/resize on first view
  if (id === 'dashboard' && window.Chart) {
    if (!charts.trend) renderDashboard(true);
    else Object.values(charts).forEach((c) => c.resize());
  }
  if (id === 'finance' && !charts.finance) renderFinanceChart();
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  store.set('choturjuj-theme', theme);
  $('#themeToggle i').className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  $('#themeToggle').setAttribute('aria-label', theme === 'dark' ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন');
  // Rebuild charts with the new palette
  if (window.Chart) {
    applyChartDefaults();
    ['trend', 'branch', 'demand', 'finance'].forEach(destroyChart);
    if (state.section === 'dashboard') renderDashboard(true);
    if (state.section === 'finance') renderFinanceChart();
  }
}

function toast(msg, type = 'info') {
  const tones = { info: ['var(--primary)', 'fa-circle-info'], success: ['var(--success)', 'fa-circle-check'], warning: ['var(--warning)', 'fa-triangle-exclamation'], danger: ['var(--danger)', 'fa-circle-xmark'] };
  const [tone, icon] = tones[type] || tones.info;
  const el = document.createElement('div');
  el.className = 'toast';
  el.style.setProperty('--tone', tone);
  el.innerHTML = `<i class="fa-solid ${icon}"></i><span>${esc(msg)}</span>`;
  $('#toastStack').appendChild(el);
  setTimeout(() => { el.classList.add('hide'); setTimeout(() => el.remove(), 320); }, 2800);
}

function renderAllTables() {
  renderTodayTable();
  renderOrders();
  renderTopProducts();
  renderCustomers();
  renderGRS();
  renderStock();
  renderFinance();
}

function setActive(container, btn) {
  $$('button', container).forEach((b) => b.classList.toggle('active', b === btn));
}

function bindEvents() {
  // Sidebar toggle
  $('#menuToggle').addEventListener('click', () => {
    if (window.innerWidth < 992) document.body.classList.toggle('sidebar-open');
    else {
      document.body.classList.toggle('sidebar-collapsed');
      store.set('choturjuj-collapsed', document.body.classList.contains('sidebar-collapsed') ? '1' : '0');
      setTimeout(() => Object.values(charts).forEach((c) => c.resize()), 320);
    }
  });
  $('#overlay').addEventListener('click', () => document.body.classList.remove('sidebar-open'));

  // Navigation via hash
  window.addEventListener('hashchange', () => showSection(location.hash.slice(1)));

  // Theme
  $('#themeToggle').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    setTheme(next);
    toast(next === 'dark' ? 'ডার্ক মোড চালু হয়েছে' : 'লাইট মোড চালু হয়েছে');
  });

  // Global search
  const onSearch = debounce(() => {
    state.query = $('#globalSearch').value;
    const has = state.query.trim().length > 0;
    $('#searchBanner').hidden = !has;
    $('#searchTerm').textContent = state.query.trim();
    renderAllTables();
  }, 160);
  $('#globalSearch').addEventListener('input', onSearch);
  $('#clearSearch').addEventListener('click', () => { $('#globalSearch').value = ''; onSearch(); $('#globalSearch').focus(); });
  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (e.key === '/' && tag !== 'input' && tag !== 'textarea') { e.preventDefault(); $('#globalSearch').focus(); }
    if (e.key === 'Escape') {
      if ($('#grsModal').classList.contains('open')) closeModal();
      closeNotif();
    }
  });

  // Timeframe
  $('#timeframeTabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tf]');
    if (!b) return;
    setActive($('#timeframeTabs'), b);
    state.timeframe = b.dataset.tf;
    renderDashboard(true);
  });

  // Filters
  const bindChips = (sel, key, render) => {
    $(sel).addEventListener('click', (e) => {
      const b = e.target.closest('button[data-filter]');
      if (!b) return;
      setActive($(sel), b);
      state[key] = b.dataset.filter;
      render();
    });
  };
  bindChips('#orderFilters', 'orderFilter', renderOrders);
  bindChips('#customerFilters', 'customerFilter', renderCustomers);
  bindChips('#grsFilters', 'grsFilter', renderGRS);
  bindChips('#stockFilters', 'stockFilter', renderStock);

  $('#topSort').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-sort]');
    if (!b) return;
    setActive($('#topSort'), b);
    state.topSort = b.dataset.sort;
    renderTopProducts();
  });

  // Order actions
  $('#ordersBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-order-act]');
    if (b) updateOrderStatus(b.dataset.id, b.dataset.orderAct);
  });

  // GRS actions
  $('#grsBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-grs-reply]');
    if (b) openReplyModal(b.dataset.grsReply);
  });
  $('#grsBody').addEventListener('change', (e) => {
    const t = e.target.closest('[data-grs-toggle]');
    if (!t) return;
    const g = GRS.find((x) => x.id === t.dataset.grsToggle);
    g.status = t.checked ? 'resolved' : 'progress';
    renderGRS();
    toast(`${g.id} — ${t.checked ? 'নিষ্পন্ন হিসেবে চিহ্নিত' : 'পুনরায় প্রক্রিয়াধীন'}`, t.checked ? 'success' : 'warning');
  });
  $$('[data-close-modal]').forEach((b) => b.addEventListener('click', closeModal));
  $('#grsModal').addEventListener('click', (e) => { if (e.target.id === 'grsModal') closeModal(); });
  $('#grsSendReply').addEventListener('click', sendReply);

  // Notifications
  $('#notifBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const open = $('#notifDropdown').classList.toggle('open');
    $('#notifBtn').setAttribute('aria-expanded', String(open));
  });
  $('#notifDropdown').addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', closeNotif);
  $('#notifTabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-ntab]');
    if (!b) return;
    setActive($('#notifTabs'), b);
    state.notifTab = b.dataset.ntab;
    renderNotifications();
  });
  $('#notifBody').addEventListener('click', (e) => {
    const it = e.target.closest('.notif-item');
    if (!it) return;
    state.readNotifs.add(it.dataset.nkey);
    renderNotifications();
    closeNotif();
    location.hash = it.dataset.ntarget;
    if (it.dataset.ntarget === 'stock') {
      state.stockFilter = 'low';
      setActive($('#stockFilters'), $('#stockFilters [data-filter="low"]'));
      renderStock();
    }
    if (it.dataset.ntarget === 'orders') {
      state.orderFilter = 'pending';
      setActive($('#orderFilters'), $('#orderFilters [data-filter="pending"]'));
      renderOrders();
    }
  });
  $('#markAllRead').addEventListener('click', () => {
    const n = buildNotifications();
    [...n.stock, ...n.new, ...n.pending].forEach((x) => state.readNotifs.add(x.key));
    renderNotifications();
    toast('সব নোটিফিকেশন পঠিত হিসেবে চিহ্নিত হয়েছে', 'success');
  });

  // Close mobile sidebar when resizing to desktop
  window.addEventListener('resize', debounce(() => {
    if (window.innerWidth >= 992) document.body.classList.remove('sidebar-open');
  }, 150));
}
function closeNotif() {
  $('#notifDropdown').classList.remove('open');
  $('#notifBtn').setAttribute('aria-expanded', 'false');
}

/* =========================================================
   15. INIT
   ========================================================= */
function init() {
  $('#todayLabel').textContent = `আজ ${BN_DAYS[TODAY.getDay()]}, ${fmtDate(TODAY)} · স্বাগতম, রাজীব ভট্টাচার্য`;
  $('#yearNow').textContent = toBn(TODAY.getFullYear());

  const theme = document.documentElement.getAttribute('data-theme') || 'light';
  $('#themeToggle i').className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  if (store.get('choturjuj-collapsed') === '1' && window.innerWidth >= 992) document.body.classList.add('sidebar-collapsed');

  if (window.Chart) applyChartDefaults();
  else console.warn('Chart.js লোড হয়নি — চার্ট দেখানো যাবে না।');

  renderKPIs();
  renderAllTables();
  renderNotifications();
  bindEvents();
  initV2();
  showSection(location.hash.slice(1) || 'dashboard');
}

document.addEventListener('DOMContentLoaded', init);


/* =========================================================
   V2 — আরও ইন্টারঅ্যাকটিভ ফিচার
   হিরো ব্যানার · লাইভ অর্ডার · ড্রয়ার · কমান্ড প্যালেট
   সর্টিং · CSV এক্সপোর্ট · থিম রং · স্পার্কলাইন
   ========================================================= */
const MONTH_TARGET = 18000000;
const ACCENTS = [
  { n: 'নীল', c: '#2563eb', d: '#1d4ed8', dk: '#3b82f6' },
  { n: 'পান্না', c: '#059669', d: '#047857', dk: '#10b981' },
  { n: 'বেগুনি', c: '#7c3aed', d: '#6d28d9', dk: '#8b5cf6' },
  { n: 'গোলাপি', c: '#e11d48', d: '#be123c', dk: '#f43f5e' },
];
const BRANCH_GROWTH = { dhaka: 9.4, ctg: 6.1, raj: -1.8, syl: 4.2 };
const v2 = { live: true, liveTimer: null, accent: 0, orderSeq: 10482, palIdx: 0, palItems: [], activity: [] };

/* ---------- Sparklines & count-up ---------- */
function sparkSvg(i, up) {
  const tf = TIMEFRAMES[state.timeframe];
  const raw = distribute(1000, 12, tf.phase + i * 1.3).map((v, k) => v + (up ? 1 : -1) * k * 7);
  const min = Math.min(...raw), max = Math.max(...raw), W = 84, H = 28;
  const pts = raw.map((v, k) => [(k / 11) * W, H - 3 - ((v - min) / (max - min || 1)) * (H - 6)]);
  const line = pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    <polygon points="0,${H} ${line} ${W},${H}" fill="currentColor" opacity=".12"/>
    <polyline points="${line}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function animateKPIs() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('#kpiGrid .kpi-value').forEach((el) => {
    const m = el.textContent.match(/^(৳)?([০-৯,]+)(.*)$/);
    if (!m) return;
    const target = parseInt(toEnDigits(m[2]).replace(/,/g, ''), 10);
    const pre = m[1] || '', suf = m[3], t0 = performance.now(), dur = 900;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = pre + fmtNum(target * (1 - Math.pow(1 - k, 3))) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/* ---------- Hero ---------- */
function greet() {
  const h = new Date().getHours();
  return h < 5 ? 'শুভ রাত্রি' : h < 12 ? 'শুভ সকাল' : h < 16 ? 'শুভ দুপুর' : h < 18 ? 'শুভ বিকেল' : h < 20 ? 'শুভ সন্ধ্যা' : 'শুভ রাত্রি';
}
function renderHero() {
  const el = $('#hero');
  if (!el) return;
  const m = TIMEFRAMES.monthly, cur = m.online + m.offline;
  const pct = Math.min(100, (cur / MONTH_TARGET) * 100), C = 2 * Math.PI * 46;
  const low = PRODUCTS.filter((p) => stockLevel(p) !== 'ok').length;
  const pend = ORDERS.filter((o) => o.status === 'pending').length;
  const daysLeft = new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 0).getDate() - TODAY.getDate();
  el.innerHTML = `
    <div class="hero-main">
      <span class="hero-kicker"><i class="fa-regular fa-calendar"></i> ${BN_DAYS[TODAY.getDay()]}, ${fmtDate(TODAY)}</span>
      <h2>${greet()}, রাজীব বাবু</h2>
      <p>আজ এ পর্যন্ত <b>${fmtNum(TIMEFRAMES.daily.orders)}টি</b> অর্ডার এসেছে। <b>${toBn(low)}টি</b> পণ্যের মজুদ কম এবং <b>${toBn(pend)}টি</b> অর্ডার ডেলিভারির অপেক্ষায়।</p>
      <div class="hero-actions">
        <button class="hero-btn primary" data-hero="order"><i class="fa-solid fa-plus"></i> নতুন অর্ডার</button>
        <button class="hero-btn" data-hero="stock"><i class="fa-solid fa-triangle-exclamation"></i> মজুদ সতর্কতা</button>
        <button class="hero-btn" data-hero="report"><i class="fa-solid fa-file-arrow-down"></i> রিপোর্ট (CSV)</button>
      </div>
    </div>
    <div class="hero-goal">
      <div class="ring">
        <svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="46" class="ring-bg"/>
          <circle cx="55" cy="55" r="46" class="ring-fg" style="stroke-dasharray:${C};stroke-dashoffset:${C}" transform="rotate(-90 55 55)"/></svg>
        <div class="ring-text"><b>${fmtPct(pct, 0)}</b><small>অর্জিত</small></div>
      </div>
      <div class="goal-text"><small>মাসিক লক্ষ্যমাত্রা</small><b>${fmtTkShort(MONTH_TARGET)}</b>
        <span>বর্তমান ${fmtTkShort(cur)}</span><span>বাকি ${fmtTkShort(Math.max(0, MONTH_TARGET - cur))} · ${toBn(daysLeft)} দিন</span></div>
    </div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const c = el.querySelector('.ring-fg');
    if (c) c.style.strokeDashoffset = C * (1 - pct / 100);
  }));
}

/* ---------- Leaderboard & drill-down ---------- */
function renderLeaderboard() {
  const ul = $('#leaderboard');
  if (!ul) return;
  const tf = TIMEFRAMES[state.timeframe], total = tf.online + tf.offline;
  const rows = BRANCHES.map((b, i) => ({ ...b, i, share: tf.share[i], amt: (total * tf.share[i]) / 100 })).sort((a, b) => b.share - a.share);
  const max = rows[0].share;
  ul.innerHTML = rows.map((r, k) => {
    const g = BRANCH_GROWTH[r.key];
    return `<li class="leader-row" data-branch="${r.i}" tabindex="0">
      <span class="lb-rank r${k + 1}">${toBn(k + 1)}</span>
      <div class="lb-main"><div class="lb-top"><b>${r.full}</b><span>${fmtTkShort(r.amt)}</span></div>
        <div class="lb-bar"><span style="--w:${(r.share / max) * 100}%;--c:${r.color}"></span></div></div>
      <span class="trend ${g >= 0 ? 'up' : 'down'}"><i class="fa-solid ${g >= 0 ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down'}"></i>${fmtPct(Math.abs(g))}</span>
    </li>`;
  }).join('');
}
function setSearch(v) {
  const inp = $('#globalSearch');
  inp.value = v;
  inp.dispatchEvent(new Event('input'));
}
function branchDrill(i) {
  setSearch(BRANCHES[i].name);
  location.hash = 'orders';
  toast(`${BRANCHES[i].full} — অর্ডার ফিল্টার করা হয়েছে`, 'info');
}

/* ---------- Live activity feed ---------- */
function timeAgo(t) {
  const m = Math.floor((Date.now() - t) / 60000);
  return m < 1 ? 'এইমাত্র' : m < 60 ? `${toBn(m)} মিনিট আগে` : `${toBn(Math.floor(m / 60))} ঘণ্টা আগে`;
}
function renderFeed(fresh) {
  const ul = $('#feedList');
  if (!ul) return;
  ul.innerHTML = v2.activity.slice(0, 8).map((a, i) => `
    <li class="${fresh && i === 0 ? 'new' : ''}"><span class="feed-ico ${a.tone}"><i class="fa-solid ${a.icon}"></i></span>
      <div><span>${a.html}</span><small>${timeAgo(a.t)}</small></div></li>`).join('');
}
function pushActivity(icon, tone, html, ago = 0) {
  v2.activity.unshift({ icon, tone, html, t: Date.now() - ago * 60000 });
  if (v2.activity.length > 30) v2.activity.pop();
  renderFeed(ago === 0);
}

/* ---------- New order ---------- */
function addOrder({ cust, pid, qty, branch, channel }) {
  const p = productById(pid), amt = qty * p.price;
  const o = { id: 'ORD-' + toBn(++v2.orderSeq).replace(/[০-৯]/g, (d) => EN_FROM_BN[d]), d: 0, date: new Date(TODAY), cust, pid, qty, status: 'pending', branch, channel };
  ORDERS.unshift(o);
  p.pending += qty;
  Object.values(TIMEFRAMES).forEach((t) => {
    t[channel === 'online' ? 'online' : 'offline'] += amt;
    t.orders += 1; t.pending += 1; t.income += Math.round(amt * 0.26);
  });
  renderOrders(); renderStock(); renderNotifications(); renderKPIs(); renderHero(); renderLeaderboard();
  $('#notifBtn').classList.remove('ring'); void $('#notifBtn').offsetWidth; $('#notifBtn').classList.add('ring');
  pushActivity('fa-cart-plus', 'info', `<b>${esc(cust)}</b> — ${esc(p.bn)} ×${toBn(qty)} অর্ডার (${branchName(branch)}, ${channel === 'online' ? 'অনলাইন' : 'অফলাইন'})`);
  return o;
}
function openOrderModal(pre = {}) {
  $('#ordCust').innerHTML = CUSTOMERS.map((c) => `<option>${esc(c.name)}</option>`).join('');
  $('#ordProd').innerHTML = PRODUCTS.map((p) => `<option value="${p.id}">${esc(p.bn)} — ${fmtTk(p.price)}</option>`).join('');
  $('#ordBranch').innerHTML = BRANCHES.map((b) => `<option value="${b.key}">${b.full}</option>`).join('');
  if (pre.cust) $('#ordCust').value = pre.cust;
  if (pre.pid) $('#ordProd').value = pre.pid;
  $('#ordQty').value = 1;
  updateOrderTotal();
  $('#orderModal').classList.add('open');
  $('#orderModal').setAttribute('aria-hidden', 'false');
}
function closeOrderModal() { $('#orderModal').classList.remove('open'); $('#orderModal').setAttribute('aria-hidden', 'true'); }
function updateOrderTotal() {
  const p = productById($('#ordProd').value), q = Math.max(1, parseInt($('#ordQty').value, 10) || 1);
  if (!p) return;
  $('#ordTotal').textContent = fmtTk(p.price * q);
  const rem = remainingStock(p);
  $('#ordStockHint').textContent = q > rem ? `⚠ ডেলিভারির পর অবশিষ্ট মজুদ ${fmtNum(rem)} পিস — প্রি-অর্ডার হিসেবে গৃহীত হবে` : `মজুদে উপলব্ধ: ${fmtNum(rem)} পিস`;
  $('#ordStockHint').className = q > rem ? 'warn' : '';
}
function submitOrder() {
  const qty = Math.min(99, Math.max(1, parseInt($('#ordQty').value, 10) || 1));
  const channel = ($('input[name="ordChannel"]:checked') || {}).value || 'offline';
  const o = addOrder({ cust: $('#ordCust').value, pid: $('#ordProd').value, qty, branch: $('#ordBranch').value, channel });
  closeOrderModal();
  toast(`${o.id} — নতুন অর্ডার যোগ হয়েছে`, 'success');
}

/* ---------- Live simulation ---------- */
function liveTick() {
  const c = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
  const p = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
  const qty = p.price < 8000 ? 1 + Math.floor(Math.random() * 4) : 1 + (Math.random() > 0.8 ? 1 : 0);
  const o = addOrder({ cust: c.name, pid: p.id, qty, branch: BRANCHES[Math.floor(Math.random() * 4)].key, channel: Math.random() > 0.45 ? 'online' : 'offline' });
  toast(`নতুন অর্ডার: ${c.name} — ${p.bn} ×${toBn(qty)}`, 'info');
}
function setLive(on) {
  v2.live = on;
  clearInterval(v2.liveTimer);
  if (on) v2.liveTimer = setInterval(liveTick, 24000);
  $('#liveToggle').classList.toggle('on', on);
}

/* ---------- Drawer ---------- */
function openDrawer(title, sub, html) {
  $('#drawerTitle').textContent = title;
  $('#drawerSub').textContent = sub || '';
  $('#drawerBody').innerHTML = html;
  $('#drawer').classList.add('open'); $('#drawerBack').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
}
function closeDrawer() {
  $('#drawer').classList.remove('open'); $('#drawerBack').classList.remove('open');
  $('#drawer').setAttribute('aria-hidden', 'true');
}
function openOrderDrawer(id) {
  const o = ORDERS.find((x) => x.id === id);
  if (!o) return;
  const p = productById(o.pid), c = CUSTOMERS.find((x) => x.name === o.cust), st = ORDER_STATUS[o.status];
  let steps = [['fa-file-circle-check', 'অর্ডার গৃহীত', fmtDate(o.date)], ['fa-box-open', 'পণ্য প্রস্তুত', 'গুদাম থেকে প্যাকিং'], ['fa-truck-fast', 'শিপমেন্টে', 'ডেলিভারি টিম রওনা'], ['fa-house-circle-check', 'ডেলিভারড', 'গ্রাহকের ঠিকানায়']];
  let reached = o.status === 'delivered' ? 4 : o.d < 0 ? 3 : 2;
  if (o.status === 'cancelled') { steps = [steps[0], ['fa-ban', 'অর্ডার বাতিল', 'গ্রাহক/অ্যাডমিন কর্তৃক']]; reached = 1; }
  const tl = steps.map((s, i) => `<li class="${o.status === 'cancelled' && i === 1 ? 'cancel' : i < reached ? 'done' : i === reached && o.status === 'pending' ? 'active' : ''}">
    <span><i class="fa-solid ${s[0]}"></i></span><div><b>${s[1]}</b><small>${s[2]}</small></div></li>`).join('');
  openDrawer(o.id, `${fmtDate(o.date)} · ${relDay(o.date)}`, `
    <div class="d-card">${productCell(p)}<div class="d-kv">
      <div><small>সংখ্যা</small><b>${fmtNum(o.qty)} পিস</b></div><div><small>একক মূল্য</small><b>${fmtTk(p.price)}</b></div>
      <div><small>মোট মূল্য</small><b>${fmtTk(p.price * o.qty)}</b></div><div><small>স্ট্যাটাস</small><span class="badge ${st.cls}"><i class="fa-solid ${st.icon}"></i>${st.label}</span></div>
      <div><small>শাখা</small><b>${branchName(o.branch)}</b></div><div><small>মাধ্যম</small><b>${o.channel === 'online' ? 'অনলাইন' : 'অফলাইন'}</b></div></div></div>
    <h4 class="d-h">গ্রাহক</h4>
    <div class="d-card">${personCell(o.cust, c ? c.addr : '', Math.max(0, CUSTOMERS.indexOf(c)))}
      ${c ? `<div class="d-line"><i class="fa-solid fa-phone"></i>${toBn(c.phone)}</div><div class="d-line"><i class="fa-solid fa-location-dot"></i>${esc(c.addr)}</div>` : ''}</div>
    <h4 class="d-h">ডেলিভারি ট্র্যাকিং</h4><ul class="timeline">${tl}</ul>
    ${o.status === 'pending' ? `<div class="d-actions"><button class="btn btn-primary" data-d-act="delivered" data-id="${o.id}"><i class="fa-solid fa-check"></i> ডেলিভারড করুন</button>
      <button class="btn btn-ghost danger" data-d-act="cancelled" data-id="${o.id}"><i class="fa-solid fa-xmark"></i> বাতিল</button></div>` : ''}`);
}
function openCustomerDrawer(name) {
  const c = CUSTOMERS.find((x) => x.name === name);
  if (!c) return;
  const st = CUSTOMER_STATUS[c.status], list = ORDERS.filter((o) => o.cust === name);
  openDrawer(c.name, st.label + ' গ্রাহক', `
    <div class="d-card">${personCell(c.name, c.addr, CUSTOMERS.indexOf(c))}
      <div class="d-line"><i class="fa-solid fa-phone"></i>${toBn(c.phone)}</div>
      <div class="d-kv"><div><small>স্ট্যাটাস</small><span class="badge ${st.cls}"><i class="fa-solid ${st.icon}"></i>${st.label}</span></div>
        <div><small>মোট অর্ডার</small><b>${fmtNum(c.orders)} টি</b></div><div><small>মোট ক্রয়</small><b>${fmtTk(c.total)}</b></div>
        <div><small>গড় অর্ডার মূল্য</small><b>${fmtTk(c.total / c.orders)}</b></div></div></div>
    <h4 class="d-h">সাম্প্রতিক অর্ডার (${toBn(list.length)})</h4>
    ${list.length ? `<ul class="d-orders">${list.map((o) => `<li data-open-order="${o.id}"><b>${o.id}</b><span>${esc(productById(o.pid).bn)} ×${toBn(o.qty)}</span>
      <span class="badge ${ORDER_STATUS[o.status].cls}">${ORDER_STATUS[o.status].label}</span></li>`).join('')}</ul>` : '<p class="muted">সাম্প্রতিক কোনো অর্ডার নেই</p>'}
    <div class="d-actions"><button class="btn btn-primary" data-d-new="${esc(c.name)}"><i class="fa-solid fa-cart-plus"></i> এই গ্রাহকের অর্ডার যোগ করুন</button></div>`);
}

/* ---------- Row action helpers (stock / loans / dues) ---------- */
function restockAction(p, lvl) {
  if (lvl === 'ok') return '';
  return p.requested
    ? '<span class="badge badge-delivered"><i class="fa-solid fa-paper-plane"></i>সরবরাহকারীকে অনুরোধ পাঠানো হয়েছে</span>'
    : `<button class="mini-btn" data-restock="${p.id}"><i class="fa-solid fa-cart-plus"></i> সরবরাহকারীকে অর্ডার</button>`;
}
function loanAction(l) {
  return l.left > 0 ? `<button class="mini-btn" data-loan-pay="${LOANS.indexOf(l)}"><i class="fa-solid fa-money-bill-transfer"></i> কিস্তি পরিশোধ</button>` : '<span class="badge badge-delivered">পরিশোধিত</span>';
}
function dueActions(d) {
  const i = DUES.indexOf(d);
  return `<div class="btn-row"><button class="mini-btn" data-due-remind="${i}"><i class="fa-solid fa-bell"></i> রিমাইন্ডার</button>
    <button class="mini-btn ok" data-due-collect="${i}"><i class="fa-solid fa-check"></i> আদায়</button></div>`;
}

/* ---------- Sorting & CSV export ---------- */
const sortState = new WeakMap();
function cellValue(cell) {
  const t = cell.textContent.trim();
  const mi = BN_MONTHS.findIndex((m) => t.includes(m));
  const nums = toEnDigits(t).replace(/,/g, '').match(/-?\d+(\.\d+)?/g);
  if (mi >= 0 && nums && nums.length >= 2) return new Date(+nums[1], mi, +nums[0]).getTime();
  if (nums && /^[-৳\s]*[০-৯0-9]/.test(t)) return parseFloat(nums[0]) * (t.startsWith('-') ? 1 : 1);
  return t;
}
function applySort(table, s) {
  const tb = table.tBodies[0];
  const rows = Array.from(tb.rows).filter((r) => !r.classList.contains('empty-row'));
  if (rows.length < 2) return;
  rows.sort((a, b) => {
    const x = cellValue(a.cells[s.i]), y = cellValue(b.cells[s.i]);
    const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'bn');
    return s.dir * r;
  });
  table._sorting = true;
  rows.forEach((r) => tb.appendChild(r));
  setTimeout(() => { table._sorting = false; }, 0);
}
function initSorting() {
  $$('.table').forEach((table) => {
    if (table.querySelector('thead [rowspan]')) return;
    $$('thead th', table).forEach((th, i) => {
      if (!th.textContent.trim() || /অ্যাকশন/.test(th.textContent)) return;
      th.classList.add('sortable');
      th.title = 'সাজাতে ক্লিক করুন';
      th.addEventListener('click', () => {
        const prev = sortState.get(table);
        const s = { i, dir: prev && prev.i === i ? -prev.dir : 1 };
        sortState.set(table, s);
        $$('thead th', table).forEach((x) => x.classList.remove('asc', 'desc'));
        th.classList.add(s.dir === 1 ? 'asc' : 'desc');
        applySort(table, s);
      });
    });
    new MutationObserver(() => { const s = sortState.get(table); if (s && !table._sorting) applySort(table, s); })
      .observe(table.tBodies[0], { childList: true });
  });
}
function exportTable(table, name) {
  const clean = (t) => '"' + t.replace(/\s+/g, ' ').trim().replace(/"/g, '""') + '"';
  const heads = [];
  const r1 = table.tHead.rows[0].cells, r2 = table.tHead.rows[1] ? table.tHead.rows[1].cells : [];
  Array.from(r1).forEach((th) => { if (th.colSpan > 1) Array.from(r2).forEach((x) => heads.push(x.textContent)); else heads.push(th.textContent); });
  const rows = Array.from(table.tBodies[0].rows).filter((r) => !r.classList.contains('empty-row'))
    .map((r) => Array.from(r.cells).map((c) => clean(c.textContent)).join(','));
  const csv = '﻿' + [heads.map(clean).join(','), ...rows].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `choturjuj-${name}-${TODAY.toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`${toBn(rows.length)}টি সারি CSV হিসেবে ডাউনলোড হচ্ছে`, 'success');
}
function initExport() {
  $$('.card').forEach((card) => {
    const pill = card.querySelector('.count-pill'), table = card.querySelector('table');
    if (!pill || !table) return;
    const wrap = document.createElement('div');
    wrap.className = 'head-tools';
    const btn = document.createElement('button');
    btn.className = 'mini-btn'; btn.innerHTML = '<i class="fa-solid fa-file-arrow-down"></i> CSV';
    btn.title = 'টেবিলটি CSV হিসেবে ডাউনলোড করুন';
    btn.addEventListener('click', () => exportTable(table, (card.closest('.section') || {}).id.replace('sec-', '') || 'data'));
    pill.replaceWith(wrap); wrap.append(btn, pill);
  });
}
const exportCurrent = () => { const t = $(`#sec-${state.section} .table`); if (t) exportTable(t, state.section); };

/* ---------- Command palette ---------- */
function paletteItems(q) {
  const nav = [['dashboard', 'ড্যাশবোর্ড', 'fa-gauge-high'], ['orders', 'অর্ডারসমূহ', 'fa-cart-shopping'], ['top-products', 'শীর্ষ পণ্যসমূহ', 'fa-ranking-star'], ['customers', 'গ্রাহক তালিকা', 'fa-users'], ['grs', 'অভিযোগ ও মতামত', 'fa-comments'], ['stock', 'মজুদ পরিস্থিতি', 'fa-warehouse'], ['finance', 'আর্থিক হিসাব', 'fa-sack-dollar']]
    .map(([h, l, i]) => ({ g: 'পাতায় যান', l, i, k: h, run: () => { location.hash = h; } }));
  const acts = [
    { g: 'দ্রুত কাজ', l: 'নতুন অর্ডার যোগ করুন', i: 'fa-cart-plus', k: 'new order add', run: () => openOrderModal() },
    { g: 'দ্রুত কাজ', l: 'ডার্ক / লাইট মোড বদলান', i: 'fa-circle-half-stroke', k: 'dark light theme', run: () => $('#themeToggle').click() },
    { g: 'দ্রুত কাজ', l: 'থিমের রং বদলান', i: 'fa-palette', k: 'accent color', run: () => $('#accentBtn').click() },
    { g: 'দ্রুত কাজ', l: 'লাইভ অর্ডার চালু/বন্ধ', i: 'fa-tower-broadcast', k: 'live', run: () => $('#liveToggle').click() },
    { g: 'দ্রুত কাজ', l: 'বর্তমান পাতার টেবিল CSV এক্সপোর্ট', i: 'fa-file-arrow-down', k: 'export csv download', run: exportCurrent },
    { g: 'দ্রুত কাজ', l: 'সব নোটিফিকেশন পঠিত করুন', i: 'fa-check-double', k: 'read notification', run: () => $('#markAllRead').click() },
  ];
  let items = [...nav, ...acts];
  if (q) {
    items = items.concat(
      PRODUCTS.map((p) => ({ g: 'পণ্য', l: p.bn, i: p.icon, k: p.en, run: () => { setSearch(p.bn); location.hash = 'stock'; } })),
      CUSTOMERS.map((c) => ({ g: 'গ্রাহক', l: c.name, i: 'fa-user', k: c.phone + ' ' + c.addr, run: () => openCustomerDrawer(c.name) })));
    items = items.filter((it) => toEnDigits((it.l + ' ' + it.k).toLowerCase()).includes(q));
  }
  return items.slice(0, 14);
}
function renderPalette() {
  const q = toEnDigits($('#paletteInput').value.trim().toLowerCase());
  v2.palItems = paletteItems(q);
  v2.palIdx = Math.min(v2.palIdx, Math.max(0, v2.palItems.length - 1));
  let last = '';
  $('#paletteList').innerHTML = v2.palItems.length ? v2.palItems.map((it, i) => {
    const head = it.g !== last ? `<div class="pal-group">${it.g}</div>` : '';
    last = it.g;
    return `${head}<button class="pal-item ${i === v2.palIdx ? 'active' : ''}" data-pi="${i}"><i class="fa-solid ${it.i}"></i><span>${esc(it.l)}</span><kbd>↵</kbd></button>`;
  }).join('') : '<div class="notif-empty">কিছু পাওয়া যায়নি</div>';
  const a = $('.pal-item.active'); if (a) a.scrollIntoView({ block: 'nearest' });
}
function openPalette() {
  $('#palette').classList.add('open'); $('#palette').setAttribute('aria-hidden', 'false');
  $('#paletteInput').value = ''; v2.palIdx = 0; renderPalette();
  setTimeout(() => $('#paletteInput').focus(), 60);
}
function closePalette() { $('#palette').classList.remove('open'); $('#palette').setAttribute('aria-hidden', 'true'); }
function runPalette(i) { const it = v2.palItems[i]; if (!it) return; closePalette(); it.run(); }

/* ---------- Accent colour ---------- */
function applyAccent(i) {
  const a = ACCENTS[i], dark = document.documentElement.getAttribute('data-theme') === 'dark', c = dark ? a.dk : a.c;
  const n = parseInt(c.slice(1), 16), s = document.documentElement.style;
  s.setProperty('--primary', c); s.setProperty('--primary-600', a.d);
  s.setProperty('--primary-soft', `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${dark ? 0.16 : 0.1})`);
}

/* ---------- Init ---------- */
function initV2() {
  v2.accent = parseInt(store.get('choturjuj-accent') || '0', 10) || 0;
  applyAccent(v2.accent);
  new MutationObserver(() => {
    applyAccent(v2.accent);
    const b = $('#trendType'); if (b) b.innerHTML = '<i class="fa-solid fa-chart-column"></i> বার';
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // seed activity feed
  [[2, 'fa-truck-fast', 'success', '<b>ORD-10479</b> — ফারহানা রহমান-এর অর্ডার ডেলিভারি সম্পন্ন'],
   [9, 'fa-triangle-exclamation', 'danger', '<b>ডাইনিং টেবিল</b> — মজুদ ঘাটতি, জরুরি রিস্টক প্রয়োজন'],
   [18, 'fa-cart-plus', 'info', '<b>নাসরিন আক্তার</b> — সোফা সেট ×১ অর্ডার (ঢাকা, অনলাইন)'],
   [31, 'fa-comment-dots', 'warning', '<b>GRS-0231</b> — ডেলিভারি বিলম্ব নিয়ে নতুন অভিযোগ'],
   [47, 'fa-building-columns', 'info', '<b>ইসলামী ব্যাংক</b> — আগামী কিস্তির রিমাইন্ডার'],
   [66, 'fa-user-plus', 'success', '<b>৩ জন</b> নতুন গ্রাহক নিবন্ধন করেছেন']]
    .reverse().forEach(([m, i, t, h]) => pushActivity(i, t, h, m));
  setInterval(() => renderFeed(false), 30000);

  // hero / leaderboard / feed
  $('#hero').addEventListener('click', (e) => {
    const b = e.target.closest('[data-hero]'); if (!b) return;
    if (b.dataset.hero === 'order') openOrderModal();
    if (b.dataset.hero === 'stock') { location.hash = 'stock'; state.stockFilter = 'low'; setActive($('#stockFilters'), $('#stockFilters [data-filter="low"]')); renderStock(); }
    if (b.dataset.hero === 'report') exportTable($('#todayBody').closest('table'), 'today-sales');
  });
  $('#leaderboard').addEventListener('click', (e) => { const r = e.target.closest('[data-branch]'); if (r) branchDrill(+r.dataset.branch); });
  $('#leaderboard').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const r = e.target.closest('[data-branch]'); if (r) branchDrill(+r.dataset.branch); } });

  // topbar controls
  $('#liveToggle').addEventListener('click', () => { setLive(!v2.live); toast(v2.live ? 'লাইভ অর্ডার চালু — নতুন অর্ডার আসতে থাকবে' : 'লাইভ অর্ডার বন্ধ', v2.live ? 'success' : 'warning'); });
  $('#accentBtn').addEventListener('click', () => {
    v2.accent = (v2.accent + 1) % ACCENTS.length; applyAccent(v2.accent); store.set('choturjuj-accent', v2.accent);
    toast(`থিমের রং: ${ACCENTS[v2.accent].n}`, 'info');
  });
  $('#paletteBtn').addEventListener('click', openPalette);
  $('#fab').addEventListener('click', () => openOrderModal());
  setLive(true);

  // trend chart type toggle
  const lg = $('#trendChart').closest('.card').querySelector('.legend-inline');
  lg.insertAdjacentHTML('beforeend', '<button class="mini-btn" id="trendType"><i class="fa-solid fa-chart-column"></i> বার</button>');
  $('#trendType').addEventListener('click', () => {
    if (!charts.trend) return;
    const toBar = charts.trend.config.type === 'line';
    charts.trend.config.type = toBar ? 'bar' : 'line';
    charts.trend.data.datasets.forEach((d) => { d.borderRadius = toBar ? 6 : 0; d.fill = !toBar; });
    charts.trend.update();
    $('#trendType').innerHTML = toBar ? '<i class="fa-solid fa-chart-line"></i> লাইন' : '<i class="fa-solid fa-chart-column"></i> বার';
  });

  // drawer
  $('#drawerClose').addEventListener('click', closeDrawer);
  $('#drawerBack').addEventListener('click', closeDrawer);
  $('#drawerBody').addEventListener('click', (e) => {
    const a = e.target.closest('[data-d-act]');
    if (a) { updateOrderStatus(a.dataset.id, a.dataset.dAct); closeDrawer(); return; }
    const n = e.target.closest('[data-d-new]');
    if (n) { closeDrawer(); openOrderModal({ cust: n.dataset.dNew }); return; }
    const o = e.target.closest('[data-open-order]');
    if (o) openOrderDrawer(o.dataset.openOrder);
  });
  $('#ordersBody').addEventListener('click', (e) => {
    if (e.target.closest('.act-btn')) return;
    const tr = e.target.closest('tr'); if (tr && !tr.classList.contains('empty-row')) openOrderDrawer(tr.cells[0].textContent.trim());
  });
  $('#customersBody').addEventListener('click', (e) => {
    const tr = e.target.closest('tr'); if (!tr || e.target.closest('a') || tr.classList.contains('empty-row')) return;
    const b = tr.querySelector('.cell-person b'); if (b) openCustomerDrawer(b.textContent);
  });

  // order modal
  $$('[data-close-order]').forEach((b) => b.addEventListener('click', closeOrderModal));
  $('#orderModal').addEventListener('click', (e) => { if (e.target.id === 'orderModal') closeOrderModal(); });
  $('#ordProd').addEventListener('change', updateOrderTotal);
  $('#ordQty').addEventListener('input', updateOrderTotal);
  $('#ordSubmit').addEventListener('click', submitOrder);

  // stock / loans / dues actions
  $('#stockBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-restock]'); if (!b) return;
    const p = productById(b.dataset.restock); p.requested = true; renderStock();
    pushActivity('fa-paper-plane', 'success', `<b>${esc(p.bn)}</b> — সরবরাহকারীকে রিস্টক অনুরোধ পাঠানো হয়েছে`);
    toast(`${p.bn} — রিস্টক অনুরোধ পাঠানো হয়েছে`, 'success');
  });
  $('#loanBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-loan-pay]'); if (!b) return;
    const l = LOANS[+b.dataset.loanPay];
    l.outstanding = Math.max(0, l.outstanding - l.emi); l.left -= 1; l.due += 30; l.dueDate = dayOffset(l.due);
    renderFinance();
    pushActivity('fa-building-columns', 'info', `<b>${esc(l.bank)}</b> — ${fmtTk(l.emi)} কিস্তি পরিশোধ`);
    toast(`${l.bank} — ${fmtTk(l.emi)} কিস্তি পরিশোধ হয়েছে`, 'success');
  });
  $('#dueBody').addEventListener('click', (e) => {
    const r = e.target.closest('[data-due-remind]'), c = e.target.closest('[data-due-collect]');
    if (r) { const d = DUES[+r.dataset.dueRemind]; toast(`${d.cust}-কে এসএমএস রিমাইন্ডার পাঠানো হয়েছে`, 'info'); pushActivity('fa-bell', 'warning', `<b>${esc(d.cust)}</b> — বকেয়া ${fmtTk(d.amount)}-এর রিমাইন্ডার`); }
    if (c) { const d = DUES.splice(+c.dataset.dueCollect, 1)[0]; renderFinance(); pushActivity('fa-hand-holding-dollar', 'success', `<b>${esc(d.cust)}</b> — ${fmtTk(d.amount)} আদায় হয়েছে`); toast(`${d.cust} — ${fmtTk(d.amount)} আদায় হয়েছে`, 'success'); }
  });

  // palette
  $('#paletteInput').addEventListener('input', () => { v2.palIdx = 0; renderPalette(); });
  $('#paletteInput').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); v2.palIdx = (v2.palIdx + 1) % v2.palItems.length; renderPalette(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); v2.palIdx = (v2.palIdx - 1 + v2.palItems.length) % v2.palItems.length; renderPalette(); }
    if (e.key === 'Enter') runPalette(v2.palIdx);
  });
  $('#paletteList').addEventListener('click', (e) => { const b = e.target.closest('[data-pi]'); if (b) runPalette(+b.dataset.pi); });
  $('#palette').addEventListener('click', (e) => { if (e.target.id === 'palette') closePalette(); });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#palette').classList.contains('open') ? closePalette() : openPalette(); }
    if (e.key === 'Escape') { closePalette(); closeDrawer(); closeOrderModal(); }
  });

  // spotlight glow on cards
  document.addEventListener('pointermove', (e) => {
    const k = e.target.closest && e.target.closest('.kpi, .podium-card, .mini');
    if (!k) return;
    const r = k.getBoundingClientRect();
    k.style.setProperty('--mx', e.clientX - r.left + 'px'); k.style.setProperty('--my', e.clientY - r.top + 'px');
  });

  initSorting();
  initExport();
}

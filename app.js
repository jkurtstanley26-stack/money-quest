/* Money Quest: a small, private budget app. Everything is saved on this phone only. */
(function () {
'use strict';

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const peso = (n) => '₱' + (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: (+n % 1) ? 2 : 0, maximumFractionDigits: 2 });
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad2 = (n) => String(n).padStart(2, '0');
const toISO = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const fromISO = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const todayDate = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const daysUntil = (iso) => Math.round((fromISO(iso) - todayDate()) / 86400000);
const fmtDate = (iso) => { const d = fromISO(iso); return MONTHS[d.getMonth()] + ' ' + d.getDate(); };
const fmtDateLong = (iso) => { const d = fromISO(iso); return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); };
const addMonths = (iso, n) => {
  const d = fromISO(iso); const day = d.getDate();
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(day, last)); return toISO(t);
};
const whenText = (days) => days < -1 ? 'Overdue by ' + (-days) + ' days' : days === -1 ? 'Was due yesterday' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : 'In ' + days + ' days';
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
async function sha256(text) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return b64(h); }
const num = (v) => { const n = parseFloat(String(v).replace(/[^0-9.]/g, '')); return isNaN(n) ? null : n; };

/* ---------- presets ---------- */
const BANKS = [
  ['BDO', 'BDO', '#0033A0'], ['BPI', 'BPI', '#A6192E'], ['GCash', 'G', '#007DFE'], ['Maya', 'M', '#0A8F5B'],
  ['Metrobank', 'MB', '#1F3A93'], ['UnionBank', 'UB', '#F26B1D'], ['Landbank', 'LB', '#118A3E'], ['Security Bank', 'SB', '#003B71'],
  ['RCBC', 'RC', '#0057A8'], ['PNB', 'PNB', '#0B3D91'], ['China Bank', 'CB', '#B8202D'], ['GoTyme', 'GT', '#00B2A9'],
  ['SeaBank', 'SEA', '#F15A22'], ['Tonik', 'TK', '#6C2BD9'], ['CIMB', 'CI', '#C8102E'], ['ShopeePay', 'SP', '#EE4D2D'],
  ['Cash on hand', '₱', '#5B6B67']
];
const BILLERS = [
  ['Meralco', 'Electricity', '#F26B1D'], ['Maynilad', 'Water', '#1E6FB8'], ['Manila Water', 'Water', '#0077C8'],
  ['PLDT', 'Internet', '#C8102E'], ['Converge', 'Internet', '#4B2C85'], ['Globe', 'Phone', '#1D4ED8'], ['Smart', 'Phone', '#00A651'],
  ['DITO', 'Phone', '#D8232A'], ['Sky Cable', 'Cable TV', '#0A3D91'], ['Cignal', 'Cable TV', '#E30613'],
  ['Netflix', 'Subscription', '#E50914'], ['Spotify', 'Subscription', '#1DB954'], ['YouTube', 'Subscription', '#FF0000'], ['Disney', 'Subscription', '#113CCF'],
  ['Maxicare', 'Health plan', '#0E7490'], ['Intellicare', 'Health plan', '#0E7490'], ['PhilHealth', 'Government', '#1B7F3B'],
  ['SSS', 'Government', '#0047AB'], ['Pag-IBIG', 'Government', '#C8102E'], ['Home Credit', 'Loan', '#E30613'],
  ['BDO', 'Credit card', '#0033A0'], ['BPI', 'Credit card', '#A6192E'], ['Metrobank', 'Credit card', '#1F3A93'],
  ['Security Bank', 'Credit card', '#003B71'], ['RCBC', 'Credit card', '#0057A8'], ['UnionBank', 'Credit card', '#F26B1D'],
  ['Citi', 'Credit card', '#056DAE'], ['EastWest', 'Credit card', '#5B2C83'], ['Atome', 'Loan', '#F0FF5F'],
  ['GGives', 'Loan', '#007DFE'], ['SLoan', 'Loan', '#EE4D2D'], ['Rent', 'Rent', '#5B6B67']
];
const COLORS = ['#0F5C4D', '#C2410C', '#1D4ED8', '#A6192E', '#6C2BD9', '#0E7490', '#5B6B67', '#B45309'];
const TITLES = ['Bill Rookie', 'Bill Tamer', 'Bill Boss', 'Peso Hero', 'Budget Legend', 'Money Master'];

/* ---------- icons ---------- */
const sv = (d, s = 20, c = 'currentColor') => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" style="color:${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const I = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  bills: 'M13 2 4 14h7l-1 8 9-12h-7z',
  scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10',
  money: 'M3 7h18v12H3zM3 11h18M7 15h3',
  goals: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  lock: 'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM8 10V7a4 4 0 0 1 8 0v3',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  back: 'M15 6l-6 6 6 6',
  next: 'M9 6l6 6-6 6',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  face: 'M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9v1M15 9v1M12 9v4h-1M9 16c1.7 1.3 4.3 1.3 6 0',
  camera: 'M3 8a3 3 0 0 1 3-3h1.5L9 3h6l1.5 2H18a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  cal: 'M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'
};

/* ---------- data ---------- */
const KEY = 'moneyquest.v1';
const blank = () => ({
  v: 1, pinHash: null, pinSalt: null, faceId: null, faceOn: false,
  bills: [], accounts: [], goals: [], history: [],
  xp: 0, streak: 0, later: { date: '', ids: [] }, lastNudge: '',
  notif: { days: [3, 1, 0], time: '08:00', tone: 'friendly' }, autoLock: 1,
  profile: { name: '', photo: '' }, theme: 'auto'
});
let S;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = blank(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save. Your phone storage may be full.'); } };

const ui = {
  locked: true, pin: '', setupFirst: null, lockMsg: '', tab: 'home', page: null,
  flipped: {}, showTotal: false, sheet: null, ask: null, undo: null, scan: null, hiddenAt: 0
};

/* ---------- derived ---------- */
const unpaid = () => S.bills.slice().sort((a, b) => a.due.localeCompare(b.due));
const level = () => 1 + Math.floor(S.xp / 500);
const titleFor = (lv) => TITLES[Math.min(lv - 1, TITLES.length - 1)];
const total = () => S.accounts.reduce((s, a) => s + (+a.balance || 0), 0);
function urgent() {
  const later = S.later.date === toISO(todayDate()) ? S.later.ids : [];
  return unpaid().find((b) => !later.includes(b.id)) || unpaid()[0] || null;
}
function greet() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
function weeklyFor(g) {
  if (!g.by) return null;
  const [y, m] = g.by.split('-').map(Number);
  const end = new Date(y, m, 0);
  const weeks = Math.max(1, Math.ceil((end - todayDate()) / (7 * 86400000)));
  return Math.max(0, (g.target - g.saved) / weeks);
}

/* ---------- toast ---------- */
let toastTimer;
function toast(text, action) {
  const t = $('#toast');
  t.innerHTML = '<span class="grow">' + esc(text) + '</span>' + (action ? '<button class="btn sun small" data-act="toastAction">' + esc(action.label) + '</button>' : '');
  t.hidden = false; ui.toastAction = action ? action.run : null;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; ui.toastAction = null; }, action ? 6000 : 3500);
}

/* ---------- theme ---------- */
const darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const t = S.theme === 'dark' || (S.theme !== 'light' && darkMQ && darkMQ.matches) ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === 'dark' ? '#08130F' : '#0E2A24';
}
applyTheme();
if (darkMQ) (darkMQ.addEventListener ? darkMQ.addEventListener('change', applyTheme) : darkMQ.addListener(applyTheme));

/* ---------- render ---------- */
const app = $('#app');
function render() {
  applyTheme();
  if (ui.locked) { app.innerHTML = lockView(); return; }
  let body;
  if (ui.page === 'settings') body = settingsView();
  else if (ui.page === 'profile') body = profileView();
  else body = { home: homeView, bills: billsView, scan: scanView, money: moneyView, goals: goalsView }[ui.tab]();
  app.innerHTML = '<main class="screen">' + body + '</main>' + navView() + (ui.sheet ? sheetView() : '');
  if (ui.sheet && ui.sheet.focus) { const f = $(ui.sheet.focus); if (f) f.focus(); ui.sheet.focus = null; }
}

function navView() {
  const tabs = [['home', 'Home'], ['bills', 'Bills'], ['scan', 'Scan'], ['money', 'Money'], ['goals', 'Goals']];
  return '<nav class="tabs" aria-label="Main">' + tabs.map(([k, l]) =>
    `<button data-act="tab" data-v="${k}" ${ui.tab === k && !ui.page ? 'aria-current="page"' : ''}><span>${sv(I[k])}</span>${l}</button>`).join('') + '</nav>';
}

/* ----- lock ----- */
function lockView() {
  const setup = !S.pinHash || ui.settingPin;
  const title = setup ? (ui.setupFirst ? 'Enter it again' : 'Create a 4-digit PIN') : 'Welcome back';
  const sub = ui.lockMsg || (setup ? (ui.setupFirst ? 'Just to be sure' : 'You will use this to open the app') : 'Enter your 4-digit PIN');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
  return `<section class="lock" aria-label="Lock screen">
    <div class="mark">${sv(I.lock, 32, '#0E2A24')}</div>
    <h1 style="font-size:26px">${title}</h1>
    <p style="color:var(--pale);margin-top:-8px">${esc(sub)}</p>
    <div class="dots" id="dots">${[0, 1, 2, 3].map((i) => `<i class="${i < ui.pin.length ? 'on' : ''}"></i>`).join('')}</div>
    <div class="pad">${keys.map((k) => k === '' ? '<button class="blank" tabindex="-1" aria-hidden="true"></button>'
      : k === 'del' ? `<button data-act="pinDel" aria-label="Delete digit">⌫</button>`
      : `<button data-act="pinKey" data-v="${k}">${k}</button>`).join('')}</div>
    ${ui.changingPin || ui.settingPin ? '<button class="btn" style="background:var(--green2);color:#fff;margin-top:auto" data-act="cancelPin">Cancel</button>' : ''}
    ${!setup && !ui.changingPin && S.faceOn && S.faceId ? `<button class="btn sun" data-act="faceUnlock" style="margin-top:auto">${sv(I.face, 22, '#0E2A24')}Unlock with Face ID</button>
      <p class="small" style="color:var(--pale)">Uses fingerprint on Android phones</p>` : ''}
  </section>`;
}

/* ----- home ----- */
function homeView() {
  const u = urgent();
  const soon = unpaid().filter((b) => daysUntil(b.due) <= 15 && (!u || b.id !== u.id));
  const g = S.goals[0];
  let hero;
  if (!S.bills.length && !S.accounts.length) {
    hero = `<div class="dark"><span class="chip">Let's get started</span>
      <p style="margin-top:16px;font-size:26px;font-weight:800;line-height:1.2">Add your banks and your first bill.</p>
      <div class="row" style="margin-top:18px;flex-wrap:wrap"><button class="btn sun" data-act="tab" data-v="scan">Screenshot a bill</button><button class="btn dark" style="background:var(--green2)" data-act="tab" data-v="money">Add my banks</button></div></div>`;
  } else if (u) {
    const d = daysUntil(u.due);
    hero = `<div class="dark" style="padding:22px 20px 20px">
      <span class="chip">${d < 0 ? 'Overdue, no stress' : 'Pay this first'}</span>
      <p style="margin-top:18px;font-size:20px;font-weight:700">${esc(u.name)}</p>
      <p class="big">${peso(u.amount)}</p>
      <p class="muted" style="margin-top:10px">Due ${fmtDate(u.due)} · <strong style="color:var(--sun)">${whenText(d).toLowerCase()}</strong></p>
      <div class="row" style="margin-top:20px"><button class="btn sun grow" data-act="pay" data-id="${u.id}">I paid it · +${xpFor(u)} XP</button>
      <button class="btn" style="background:var(--green2);color:#fff" data-act="later" data-id="${u.id}">Later</button></div></div>`;
  } else {
    hero = `<div class="dark" style="background:var(--green)"><span class="chip">All caught up</span>
      <p style="margin-top:16px;font-size:28px;font-weight:800;line-height:1.15">No bills waiting. Nice work.</p></div>`;
  }
  const sub = soon.length ? peso(soon.reduce((s, b) => s + +b.amount, 0)) + ' · next: ' + esc(soon[0].name) + ', ' + fmtDate(soon[0].due) : 'You are clear for two weeks';
  const nm = (S.profile && S.profile.name || '').trim();
  return `<div class="row between"><button class="row" data-act="openProfile" aria-label="My profile" style="border:0;background:none;padding:0;text-align:left;gap:10px">${avatar(44)}<span><span class="muted small" style="display:block">${greet()}${nm ? ',' : ''}</span><span style="display:block;font-size:22px;font-weight:800;line-height:1.15">${nm ? esc(nm) : 'Money Quest'}</span></span></button>
    <div class="row" style="gap:8px"><button class="icon-btn" data-act="openSettings" aria-label="Settings">${sv(I.gear)}</button>
    <button class="icon-btn" data-act="lockNow" aria-label="Lock app">${sv(I.lock)}</button></div></div>
    ${hero}
    <button class="list-btn" data-act="tab" data-v="bills"><span class="badge" style="background:var(--tint-sun);font-size:22px">${soon.length}</span>
      <span class="grow"><span style="display:block;font-weight:700">${soon.length === 1 ? 'More bill' : 'More bills'} in the next 15 days</span><span class="small muted" style="display:block">${sub}</span></span>${sv(I.next, 20, 'var(--muted)')}</button>
    <div class="list-btn" style="cursor:default"><span class="badge" style="background:var(--tint-green)">${sv(I.money, 22, 'var(--green-text)')}</span>
      <button class="grow" data-act="tab" data-v="money" style="border:0;background:none;padding:0;text-align:left"><span style="display:block;font-weight:700">My money</span>
      <span class="small muted" style="display:block">${ui.showTotal ? peso(total()) : '₱ ••••••'} in ${S.accounts.length} ${S.accounts.length === 1 ? 'account' : 'accounts'}</span></button>
      <button class="btn dark small" data-act="toggleTotal">${ui.showTotal ? 'Hide' : 'Show'}</button></div>
    ${g ? goalRow(g) : `<button class="list-btn" data-act="tab" data-v="goals"><span class="badge" style="background:var(--tint-mint)">${sv(I.goals, 22, 'var(--green-text)')}</span><span class="grow"><span style="display:block;font-weight:700">Set a goal</span><span class="small muted">Save for something that matters</span></span>${sv(I.next, 20, 'var(--muted)')}</button>`}`;
}
function goalRow(g) {
  const p = Math.min(100, Math.round(g.saved / g.target * 100)) || 0;
  const w = weeklyFor(g);
  return `<button class="list-btn" data-act="tab" data-v="goals"><span class="ring" style="width:48px;height:48px;background:conic-gradient(var(--green-text) 0 ${p}%,var(--track) ${p}% 100%)"><span style="width:36px;height:36px;font-size:11px">${p}%</span></span>
    <span class="grow"><span style="display:block;font-weight:700">${esc(g.name)}</span><span class="small muted">${w != null ? peso(Math.ceil(w)) + ' this week' : peso(g.saved) + ' of ' + peso(g.target)}</span></span>${sv(I.next, 20, 'var(--muted)')}</button>`;
}

/* ----- bills ----- */
const xpFor = (b) => daysUntil(b.due) >= 3 ? 60 : 50;
function billsView() {
  const lv = level(), inLv = S.xp % 500;
  const list = unpaid();
  return `<div class="row between"><h1>Bill quests</h1><button class="btn coral small" data-act="tab" data-v="scan">+ Screenshot</button></div>
    <div class="dark" style="padding:16px"><div class="row between"><div><p class="small" style="color:var(--sun);font-weight:700">Level ${lv}</p><p style="font-size:20px;font-weight:800">${titleFor(lv)}</p></div>
      <div style="text-align:right"><p style="font-size:22px;font-weight:800">${S.streak}</p><p class="small muted">paid on time in a row</p></div></div>
      <div class="bar" style="margin-top:12px"><i style="width:${inLv / 5}%"></i></div><p class="small muted" style="margin-top:6px">${inLv} / 500 XP to the next level · pay 3+ days early for bonus XP</p></div>
    ${list.length ? billGroups(list).map((g) => `<section class="bgroup" aria-label="${g.title}">
      <div class="row bghead"><span class="chip" style="background:${g.bg};color:${g.fg}">${g.title}</span><span class="small muted" style="font-weight:600">${g.items.length} ${g.items.length === 1 ? 'bill' : 'bills'}</span><span class="grow"></span><strong>${peso(g.items.reduce((t, b) => t + Number(b.amount || 0), 0))}</strong></div>
      ${g.items.map((b) => { const d = daysUntil(b.due); const late = d < 0, soon = d >= 0 && d <= 7; return `<div class="bill ${late ? 'over' : soon ? 'soon' : ''}">
      <button data-act="editBill" data-id="${b.id}" style="flex:1;display:flex;gap:12px;align-items:center;border:0;background:none;padding:0;text-align:left;color:inherit" aria-label="Edit ${esc(b.name)}">
      <span class="logo" style="background:${esc(b.color)}">${esc(b.name.slice(0, 3))}</span>
      <span class="grow"><span style="display:block;font-weight:700">${esc(b.name)} · ${peso(b.amount)}</span><span class="small sub" style="display:block">Due ${fmtDate(b.due)} · ${late ? (-d) + (d === -1 ? ' day' : ' days') + ' late, no stress' : whenText(d).toLowerCase()}${b.repeat ? ' · monthly' : ''}</span></span></button>
      <button class="btn ${soon ? 'sun' : 'coral'} small" data-act="pay" data-id="${b.id}">Mark paid</button></div>`; }).join('')}</section>`).join('')
      : `<div class="empty">No bills yet. Send a screenshot of a bill and I'll fill it in for you.</div>`}
    <button class="btn ghost block" data-act="newBill">+ Add a bill by typing</button>
    ${S.history.length ? `<div class="row bghead" style="margin-top:6px"><span class="chip" style="background:var(--tint-done);color:var(--green-text)">Cleared</span><span class="small muted" style="font-weight:600">recently paid</span></div>` + S.history.slice(0, 5).map((h) => `<div class="row small" style="justify-content:space-between;border-bottom:1px solid #EEF3F1;padding:6px 0"><span><strong>${esc(h.name)}</strong> · ${peso(h.amount)}</span><span class="muted">${fmtDate(h.paidOn)} · +${h.xp} XP</span></div>`).join('') : ''}`;
}

function billGroups(list) {
  const defs = [
    ['Late', (d) => d < 0, 'var(--danger)', '#fff'],
    ['This week', (d) => d >= 0 && d <= 7, 'var(--sun)', 'var(--ink)'],
    ['Next 15 days', (d) => d >= 8 && d <= 15, 'var(--green)', '#fff'],
    ['Later', (d) => d > 15, 'var(--tint-green)', 'var(--text)']
  ];
  const sorted = list.slice().sort((a, b) => String(a.due).localeCompare(String(b.due)));
  return defs.map(([title, test, bg, fg]) => ({ title, bg, fg, items: sorted.filter((b) => test(daysUntil(b.due))) })).filter((g) => g.items.length);
}

/* ----- scan ----- */
function scanView() {
  const sc = ui.scan;
  if (sc && sc.step === 'reading') {
    return `<h1>Add a bill</h1>${sc.url ? `<img class="shot" src="${sc.url}" alt="Your screenshot">` : ''}
      <p style="font-weight:700">Reading your screenshot…</p><div class="progress"><i style="width:${Math.round(sc.progress * 100)}%"></i></div>
      <p class="small muted">${esc(sc.status || 'Getting ready')} · the first time takes a little longer</p>`;
  }
  if (sc && sc.step === 'review') {
    const f = sc.fields;
    const warn = (k) => !f[k] ? '<span style="color:var(--danger)"> · please check</span>' : '';
    return `<h1>Add a bill</h1>
      <div class="row" style="align-items:flex-start">${sc.url ? `<img src="${sc.url}" alt="Your screenshot" style="width:110px;border-radius:12px;border:1px solid var(--line)">` : ''}
      <div class="grow"><p style="font-weight:800;color:var(--green-text)">${f.name && f.amount && f.due ? 'Done! I read it for you.' : 'I got most of it.'}</p><p class="small muted">Give it a quick look and fix anything that's off.</p></div></div>
      <form id="billForm" class="col" style="display:flex;flex-direction:column;gap:12px" data-submit="saveScanned">
      ${billFields(f, warn)}
      <button class="btn green block" type="submit">Looks right, add it</button>
      <button class="btn ghost block" type="button" data-act="resetScan">Scan another</button></form>`;
  }
  return `<h1>Add a bill</h1>
    <p>Just send a screenshot. I'll fill in the biller, amount and due date for you. Nothing to type.</p>
    <label class="drop">${sv(I.camera, 44, 'var(--green-text)')}<span style="display:block;font-weight:800;margin-top:8px">Pick a screenshot</span>
      <span class="small muted" style="display:block">From your photos, or take a photo of a paper bill</span>
      <input type="file" accept="image/*" data-change="scanFile" aria-label="Pick a screenshot"></label>
    <p class="small muted" style="font-weight:700">Works with screenshots from</p>
    <div class="chips">${['Meralco app', 'GCash Bills', 'Maya', 'Bank apps', 'Email bills', 'Text messages', 'PDF bills', 'Paper bill photos'].map((s) => `<span class="chip" style="background:var(--soft);font-weight:600">${s}</span>`).join('')}</div>
    <p class="small muted">Your screenshot is read on this phone and is not saved or sent anywhere.</p>`;
}
function billFields(f, warn) {
  warn = warn || (() => '');
  return `<label class="field">Biller${warn('name')}<input class="input" name="name" value="${esc(f.name || '')}" required autocomplete="off"></label>
    <label class="field">Amount due (₱)${warn('amount')}<input class="input" name="amount" inputmode="decimal" value="${esc(f.amount != null ? f.amount : '')}" required></label>
    <label class="field">Due date${warn('due')}<input class="input" type="date" name="due" value="${esc(f.due || '')}" required></label>
    <label class="field">Account or reference no. (optional)<input class="input" name="account" value="${esc(f.account || '')}" autocomplete="off"></label>
    <label class="field">Category<input class="input" name="category" value="${esc(f.category || '')}" list="cats"><datalist id="cats">${[...new Set(BILLERS.map((b) => b[1]))].map((c) => `<option value="${c}">`).join('')}</datalist></label>
    <div class="row between"><span style="font-weight:700">Repeats every month</span><button type="button" class="switch" role="switch" aria-checked="${f.repeat !== false}" data-act="toggleSwitch" aria-label="Repeats every month"><i></i></button></div>`;
}

/* ----- money ----- */
function moneyView() {
  return `<h1>My money</h1>
    <div class="dark"><div class="row"><span class="chip dim">${S.accounts.length} ${S.accounts.length === 1 ? 'account' : 'accounts'}</span>
      <button class="chip" style="border:0;min-height:36px" data-act="toggleTotal">${ui.showTotal ? 'Hide total' : 'Show total'}</button></div>
      <p style="margin-top:14px;font-size:40px;line-height:1;font-weight:800">${ui.showTotal ? peso(total()) : '₱ ••••••'}</p>
      <p class="muted" style="margin-top:8px">Total across all my banks and wallets</p></div>
    ${S.accounts.length ? `<p class="small muted">Tap a card to see its balance. Tap again to hide it.</p>
    <div class="grid2">${S.accounts.map((a) => `<div class="flip ${ui.flipped[a.id] ? 'on' : ''}"><div class="in">
      <button class="face front" data-act="flip" data-id="${a.id}" aria-label="Show ${esc(a.name)} balance">
        <span class="row between" style="width:100%"><span class="logo" style="width:36px;height:36px;font-size:11px;background:${esc(a.color)}">${esc(a.short)}</span><span class="chip dim" style="font-size:11px;padding:5px 10px">Tap to see</span></span>
        <span><span style="display:block;font-size:17px;font-weight:800;line-height:1.2">${esc(a.name)}</span><span style="display:block;color:var(--pale);letter-spacing:2px">₱ ••••••</span></span></button>
      <div class="face back"><button class="hide" data-act="flip" data-id="${a.id}" aria-label="Hide ${esc(a.name)} balance"></button>
        <span class="small" style="font-weight:700">${esc(a.name)}</span><span style="font-size:24px;font-weight:800;line-height:1">${peso(a.balance)}</span>
        <span class="row between"><span style="font-size:11px;font-weight:600;color:#4A3D10">${updatedText(a.updated)}</span>
        <button class="btn dark small edit" style="min-height:36px" data-act="editAcct" data-id="${a.id}">Edit</button></span></div></div></div>`).join('')}</div>`
    : `<div class="empty">Add the banks and e-wallets where you keep money. You type the balance in yourself.</div>`}
    <button class="btn dashed block" data-act="newAcct">+ Add a bank or wallet</button>`;
}
function updatedText(t) {
  if (!t) return 'Not updated yet';
  const d = Math.round((todayDate() - fromISO(t)) / 86400000);
  return d <= 0 ? 'Updated today' : d === 1 ? 'Updated yesterday' : 'Updated ' + d + ' days ago';
}

/* ----- goals ----- */
function goalsView() {
  const colors = ['var(--green-text)', '#C2410C', '#B45309', '#1D4ED8', '#6C2BD9'];
  return `<h1>My goals</h1><p class="muted small" style="margin-top:-8px">Set a target and a date. I'll tell you how much to set aside each week.</p>
    ${S.goals.length ? S.goals.map((g, i) => { const p = Math.min(100, Math.round(g.saved / g.target * 100)) || 0; const w = weeklyFor(g); const c = colors[i % colors.length];
      return `<button class="list-btn" data-act="openGoal" data-id="${g.id}"><span class="ring" style="width:64px;height:64px;background:conic-gradient(${c} 0 ${p}%,var(--track) ${p}% 100%)"><span style="width:50px;height:50px;font-size:14px">${p}%</span></span>
      <span class="grow"><span style="display:block;font-size:16px;font-weight:700">${esc(g.name)}</span><span class="small muted" style="display:block">${peso(g.saved)} of ${peso(g.target)}</span>
      <span class="small" style="display:block;color:var(--green-text);font-weight:700">${p >= 100 ? 'Reached! Well done.' : w != null ? peso(Math.ceil(w)) + '/week · reach by ' + monthName(g.by) : 'No date set'}</span></span></button>`; }).join('')
    : `<div class="empty">No goals yet. Emergency fund, a trip, a new phone: pick one to start.</div>`}
    <button class="btn dashed block" data-act="newGoal">+ Add a goal</button>`;
}
const monthName = (ym) => { if (!ym) return ''; const [y, m] = ym.split('-').map(Number); return MONTHS[m - 1] + ' ' + y; };

/* ----- settings ----- */
function avatar(size) {
  const ph = S.profile && S.profile.photo;
  const nm = (S.profile && S.profile.name || '').trim();
  const st = `width:${size}px;height:${size}px;border-radius:50%;flex:none;overflow:hidden;display:flex;align-items:center;justify-content:center;background:var(--deep);color:var(--sun);font-weight:800;font-size:${Math.round(size * 0.4)}px`;
  if (ph && /^data:image\//.test(ph)) return `<span style="${st}"><img src="${ph}" alt="" style="width:100%;height:100%;object-fit:cover"></span>`;
  return `<span style="${st}" aria-hidden="true">${nm ? esc(nm[0].toUpperCase()) : sv(I.user, Math.round(size * 0.5), '#FFC845')}</span>`;
}
function profileView() {
  const pr = S.profile || {};
  const lv = level();
  return `<div class="row"><button class="icon-btn" data-act="closeSettings" aria-label="Back">${sv(I.back)}</button><h1>My profile</h1></div>
    <div class="dark" style="display:flex;flex-direction:column;align-items:center;gap:12px;padding:24px 20px;text-align:center">
      ${avatar(104)}
      <div><p style="font-size:22px;font-weight:800">${pr.name ? esc(pr.name) : 'Add your name'}</p><p class="small muted">Level ${lv} · ${titleFor(lv)} · ${S.history.length} ${S.history.length === 1 ? 'bill' : 'bills'} cleared</p></div>
      <div class="row" style="flex-wrap:wrap;justify-content:center">
        <label class="btn sun small" style="position:relative">${pr.photo ? 'Change photo' : 'Add a photo'}<input type="file" accept="image/*" data-change="profilePhoto" aria-label="Choose a profile photo" style="position:absolute;opacity:0;width:1px;height:1px"></label>
        ${pr.photo ? `<button class="btn small" style="background:var(--green2);color:#fff" data-act="removePhoto">Remove photo</button>` : ''}</div></div>
    <form class="card" style="display:flex;flex-direction:column;gap:12px" data-submit="saveProfile">
      <label class="field">My name<input class="input" name="name" value="${esc(pr.name || '')}" maxlength="40" autocomplete="given-name" placeholder="What should I call you?"></label>
      <button class="btn green block" type="submit">Save name</button></form>
    <div><h2 style="margin-bottom:10px">Start over</h2><div class="card" style="display:flex;flex-direction:column;gap:10px">
      <p class="small muted">Reset deletes all your bills, balances, goals, levels, your name and photo, and your PIN from this phone. It can't be undone, so save a backup first if you might want it later.</p>
      <button class="btn ghost block" data-act="backup">Save a backup file first</button>
      <button class="btn danger block" data-act="eraseAll">Reset all my data</button></div></div>`;
}
function settingsView() {
  const n = S.notif;
  const dayOpts = [[7, '7 days before'], [3, '3 days before'], [1, '1 day before'], [0, 'On the due day']];
  const timeOpts = [['07:00', '7:00 AM'], ['08:00', '8:00 AM'], ['12:00', '12:00 PM'], ['18:00', '6:00 PM'], ['21:00', '9:00 PM']];
  const u = urgent();
  const preview = !u ? 'You are all caught up. No bills due.' : n.tone === 'friendly'
    ? 'Quest ready: ' + u.name + ', ' + peso(u.amount) + '. ' + (daysUntil(u.due) > 0 ? 'You have ' + daysUntil(u.due) + ' days, no rush.' : 'Pay when you can, no stress.')
    : 'Reminder: ' + u.name + ' ' + peso(u.amount) + ' is due on ' + fmtDate(u.due) + '.';
  const delList = (kind, items, sub) => items.length ? `<div class="card" style="padding:0 12px">${items.map((it) => {
    const key = kind + ':' + it.id;
    return ui.ask === key ? `<div class="del-row ask"><span class="grow" style="font-weight:700;color:var(--ask-text)">Delete ${esc(it.name)}?</span>
      <button class="btn ghost small" data-act="askCancel">Keep</button><button class="btn danger small" data-act="doDelete" data-v="${key}">Delete</button></div>`
      : `<div class="del-row"><span class="dot" style="background:${esc(it.color || '#5B6B67')}"></span><span class="grow"><span style="display:block;font-weight:700">${esc(it.name)}</span><span class="small muted">${sub(it)}</span></span>
      <button class="trash" data-act="askDelete" data-v="${key}" aria-label="Delete ${esc(it.name)}">${sv(I.trash, 18, 'var(--danger-text)')}</button></div>`;
  }).join('')}</div>` : '<p class="small muted">Nothing here yet.</p>';
  const label = (t) => (timeOpts.find((o) => o[0] === t) || [t, t])[1];
  return `<div class="row"><button class="icon-btn" data-act="closeSettings" aria-label="Back">${sv(I.back)}</button><h1>Settings</h1></div>
    <button class="list-btn" data-act="openProfile">${avatar(44)}<span class="grow"><span style="display:block;font-weight:700">My profile</span><span class="small muted">Name, photo, reset all data</span></span>${sv(I.next, 20, 'var(--muted)')}</button>
    <div><h2 style="margin-bottom:10px">Appearance</h2><div class="card" style="display:flex;flex-direction:column;gap:10px">
      <div class="seg" role="radiogroup" aria-label="Appearance">${[['auto', 'Match my phone'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button role="radio" aria-checked="${(S.theme || 'auto') === k}" data-act="setTheme" data-v="${k}">${l}</button>`).join('')}</div>
      <p class="small muted">${(S.theme || 'auto') === 'auto' ? 'Switches to dark when your phone is in dark mode.' : (S.theme === 'dark' ? 'Dark mode is on.' : 'Light mode is on.')}</p></div></div>
    <div class="dark" style="padding:18px"><p style="font-size:17px;font-weight:800">Bill reminders</p>
      <p class="small muted">${n.days.length ? 'At ' + label(n.time) + ', ' + n.days.slice().sort((a, b) => b - a).map((d) => d === 0 ? 'on the due day' : d + (d === 1 ? ' day' : ' days') + ' before').join(', ') : 'Pick at least one day below'}</p>
      <p class="small" style="margin:16px 0 8px;font-weight:700;color:var(--pale)">Remind me</p>
      <div class="chips">${dayOpts.map(([k, l]) => `<button class="choice" data-act="notifDay" data-v="${k}" aria-pressed="${n.days.includes(k)}">${l}</button>`).join('')}</div>
      <p class="small" style="margin:16px 0 8px;font-weight:700;color:var(--pale)">At this time</p>
      <div class="chips">${timeOpts.map(([k, l]) => `<button class="choice" data-act="notifTime" data-v="${k}" aria-pressed="${n.time === k}">${l}</button>`).join('')}</div>
      <p class="small" style="margin:16px 0 8px;font-weight:700;color:var(--pale)">How it sounds</p>
      <div class="chips"><button class="choice" data-act="notifTone" data-v="friendly" aria-pressed="${n.tone === 'friendly'}">Friendly game style</button><button class="choice" data-act="notifTone" data-v="plain" aria-pressed="${n.tone === 'plain'}">Plain and simple</button></div>
      <div style="margin-top:16px;background:#fff;color:var(--ink);border-radius:16px;padding:12px 14px"><p class="small" style="font-weight:700;color:#55706A">Preview · ${label(n.time)}</p><p style="font-weight:600;margin-top:2px">${esc(preview)}</p></div>
      <button class="btn sun block" style="margin-top:16px" data-act="exportCal">${sv(I.cal, 20, '#0E2A24')}Put reminders on my phone</button>
      <p class="small muted" style="margin-top:8px">Adds your bills to your phone's Calendar with alerts at the times above, so you get notified even when the app is closed. Tap it again after you add or change bills.</p></div>
    <div><h2>Fix a mistake</h2><p class="small muted" style="margin:2px 0 10px">Typed something wrong? Delete it here. You can undo right after.</p>
      <p class="small muted" style="font-weight:700;margin-bottom:6px">Bills</p>${delList('bill', unpaid(), (b) => peso(b.amount) + ' · due ' + fmtDate(b.due))}
      <p class="small muted" style="font-weight:700;margin:14px 0 6px">Banks and wallets</p>${delList('acct', S.accounts, (a) => peso(a.balance))}
      <p class="small muted" style="font-weight:700;margin:14px 0 6px">Goals</p>${delList('goal', S.goals, (g) => peso(g.saved) + ' of ' + peso(g.target))}</div>
    <div><h2 style="margin-bottom:10px">Security</h2><div class="card" style="padding:4px 14px">
      <div class="del-row"><span class="grow" style="font-weight:600">Change my PIN</span><button class="btn ghost small" data-act="changePin">Change</button></div>
      <div class="del-row"><span class="grow"><span style="display:block;font-weight:600">Unlock with Face ID</span><span class="small muted">iPhone Face ID, or fingerprint on Android</span></span>
        <button class="switch" role="switch" aria-checked="${!!(S.faceOn && S.faceId)}" data-act="toggleFace" aria-label="Unlock with Face ID"><i></i></button></div>
      <div class="del-row"><span class="grow" style="font-weight:600">Lock the app</span></div>
      <div class="chips" style="padding-bottom:12px">${[[0, 'Right away'], [1, 'After 1 minute'], [5, 'After 5 minutes']].map(([k, l]) => `<button class="choice" style="background:${S.autoLock === k ? 'var(--green)' : 'var(--track)'};color:${S.autoLock === k ? '#fff' : 'var(--text)'}" data-act="autoLock" data-v="${k}" aria-pressed="${S.autoLock === k}">${l}</button>`).join('')}</div></div></div>
    <div><h2 style="margin-bottom:10px">Backup</h2><div class="card" style="display:flex;flex-direction:column;gap:10px">
      <p class="small muted">Your data lives only on this phone. Save a backup file now and then, especially before changing phones.</p>
      <button class="btn ghost block" data-act="backup">Save a backup file</button>
      <label class="btn ghost block" style="position:relative">Restore from a backup file<input type="file" accept="application/json,.json" data-change="restore" style="position:absolute;opacity:0;width:1px;height:1px"></label>
      <button class="btn ghost block" style="color:var(--danger)" data-act="eraseAll">Erase everything</button></div></div>`;
}

/* ----- sheets ----- */
function sheetView() {
  const s = ui.sheet;
  let inner = '';
  if (s.kind === 'bill') {
    const b = S.bills.find((x) => x.id === s.id) || {};
    inner = `<div class="row between"><h2>${s.id ? 'Edit bill' : 'Add a bill'}</h2><button class="icon-btn" data-act="closeSheet" aria-label="Close">${sv(I.x)}</button></div>
      <form style="display:flex;flex-direction:column;gap:12px" data-submit="saveBill">${billFields(s.id ? b : { repeat: true, due: toISO(todayDate()) })}
      <button class="btn green block" type="submit">Save</button></form>`;
  } else if (s.kind === 'acct') {
    const a = S.accounts.find((x) => x.id === s.id);
    inner = `<div class="row between"><h2>${a ? 'Update ' + esc(a.name) : 'Add a bank or wallet'}</h2><button class="icon-btn" data-act="closeSheet" aria-label="Close">${sv(I.x)}</button></div>
      <form style="display:flex;flex-direction:column;gap:12px" data-submit="saveAcct">
      ${a ? '' : `<label class="field">Bank or wallet<input class="input" name="name" list="banks" required autocomplete="off" placeholder="e.g. BDO, GCash"><datalist id="banks">${BANKS.map((b) => `<option value="${b[0]}">`).join('')}</datalist></label>`}
      <label class="field">Balance right now (₱)<input class="input" id="balInput" name="balance" inputmode="decimal" value="${a ? esc(a.balance) : ''}" required></label>
      <button class="btn green block" type="submit">Save</button></form>`;
    s.focus = s.focus === undefined ? '#balInput' : s.focus;
  } else if (s.kind === 'goal') {
    const g = S.goals.find((x) => x.id === s.id);
    inner = `<div class="row between"><h2>${g ? esc(g.name) : 'Add a goal'}</h2><button class="icon-btn" data-act="closeSheet" aria-label="Close">${sv(I.x)}</button></div>
      ${g ? `<form style="display:flex;flex-direction:column;gap:12px" data-submit="addToGoal"><label class="field">Add money to this goal (₱)<input class="input" name="add" inputmode="decimal" required></label><button class="btn sun block" type="submit">Add it</button></form><hr style="border:0;border-top:1px solid var(--line);width:100%">` : ''}
      <form style="display:flex;flex-direction:column;gap:12px" data-submit="saveGoal">
      <label class="field">Goal name<input class="input" name="name" value="${g ? esc(g.name) : ''}" required placeholder="e.g. Emergency fund"></label>
      <label class="field">Target amount (₱)<input class="input" name="target" inputmode="decimal" value="${g ? esc(g.target) : ''}" required></label>
      <label class="field">Saved so far (₱)<input class="input" name="saved" inputmode="decimal" value="${g ? esc(g.saved) : '0'}"></label>
      <label class="field">Reach it by<input class="input" type="month" name="by" value="${g ? esc(g.by || '') : ''}"></label>
      <button class="btn ${g ? 'ghost' : 'green'} block" type="submit">${g ? 'Save changes' : 'Add goal'}</button></form>`;
  } else if (s.kind === 'face') {
    inner = `<h2>Use Face ID to unlock?</h2><p class="muted">Open Money Quest with Face ID on iPhone, or your fingerprint on Android. Your PIN still works too.</p>
      <button class="btn green block" data-act="faceSetup">${sv(I.face, 22, '#fff')}Turn on Face ID</button><button class="btn ghost block" data-act="closeSheet">Not now</button>`;
  } else if (s.kind === 'erase') {
    inner = `<h2>Erase everything?</h2><p class="muted">This deletes all bills, balances, goals, your name and photo, and your PIN from this phone. It can't be undone. Save a backup first if you might want it later.</p>
      <button class="btn danger block" data-act="eraseConfirm">Yes, erase everything</button><button class="btn ghost block" data-act="closeSheet">Keep my data</button>`;
  }
  return `<div class="sheet-wrap" data-act="sheetBg"><div class="sheet" role="dialog" aria-modal="true">${inner}</div></div>`;
}

/* ---------- actions ---------- */
const A = {};
A.tab = (el) => { ui.tab = el.dataset.v; ui.page = null; ui.ask = null; window.scrollTo(0, 0); render(); };
A.openSettings = () => { ui.page = 'settings'; ui.ask = null; window.scrollTo(0, 0); render(); };
A.closeSettings = () => { ui.page = null; render(); };
A.setTheme = (el) => { S.theme = el.dataset.v; save(); applyTheme(); render(); };
A.openProfile = () => { ui.page = 'profile'; ui.ask = null; window.scrollTo(0, 0); render(); };
A.removePhoto = () => { const old = S.profile.photo; S.profile.photo = ''; save(); render(); toast('Photo removed', { label: 'Undo', run: () => { S.profile.photo = old; save(); render(); } }); };
A.lockNow = () => { lock(); };
A.toggleTotal = () => { ui.showTotal = !ui.showTotal; render(); };
A.flip = (el) => { const id = el.dataset.id; ui.flipped[id] = !ui.flipped[id]; const card = el.closest('.flip'); if (card) card.classList.toggle('on', ui.flipped[id]); };
A.toastAction = () => { const f = ui.toastAction; $('#toast').hidden = true; if (f) f(); };
A.closeSheet = () => { ui.sheet = null; render(); };
A.sheetBg = (el, ev) => { if (ev.target === el) A.closeSheet(); };
A.toggleSwitch = (el) => el.setAttribute('aria-checked', el.getAttribute('aria-checked') !== 'true');

/* pin */
A.pinKey = (el) => { if (ui.pin.length >= 4) return; ui.pin += el.dataset.v; ui.lockMsg = ''; render(); if (ui.pin.length === 4) setTimeout(pinDone, 120); };
A.pinDel = () => { ui.pin = ui.pin.slice(0, -1); render(); };
async function pinDone() {
  const pin = ui.pin; ui.pin = '';
  if (!S.pinHash || ui.settingPin) {
    if (!ui.setupFirst) { ui.setupFirst = pin; render(); return; }
    if (ui.setupFirst !== pin) { ui.setupFirst = null; ui.lockMsg = "Those didn't match. Let's try again."; render(); shake(); return; }
    const changed = ui.settingPin; ui.settingPin = false;
    S.pinSalt = b64(rand(16)); S.pinHash = await sha256(S.pinSalt + pin); ui.setupFirst = null; save();
    unlock();
    if (changed) { toast('Your new PIN is set'); return; }
    if (await faceAvailable()) { ui.sheet = { kind: 'face' }; render(); }
    return;
  }
  if (await sha256(S.pinSalt + pin) === S.pinHash) {
    if (ui.changingPin) { ui.changingPin = false; ui.settingPin = true; ui.lockMsg = 'Now choose your new PIN'; render(); return; }
    unlock();
  } else { ui.lockMsg = 'Wrong PIN. Try again.'; render(); shake(); }
}
function shake() { const d = $('#dots'); if (d) { d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); } if (navigator.vibrate) navigator.vibrate(120); }
A.cancelPin = () => { ui.changingPin = false; ui.settingPin = false; ui.setupFirst = null; ui.pin = ''; unlockQuiet(); };
function unlockQuiet() { ui.locked = false; ui.lockMsg = ''; render(); }
A.changePin = () => { ui.changingPin = true; ui.locked = true; ui.lockMsg = 'Enter your current PIN'; render(); };

/* face id (WebAuthn platform authenticator, kept on this phone) */
async function faceAvailable() {
  try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; }
}
A.faceSetup = async () => {
  try {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: rand(32), rp: { name: 'Money Quest' },
      user: { id: rand(16), name: 'money-quest-user', displayName: 'Money Quest' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000, attestation: 'none' } });
    S.faceId = b64(cred.rawId); S.faceOn = true; save(); ui.sheet = null; render(); toast('Face ID is on');
  } catch (e) { ui.sheet = null; render(); toast("Face ID wasn't turned on. You can try again in Settings."); }
};
A.toggleFace = async () => {
  if (S.faceOn && S.faceId) { S.faceOn = false; save(); render(); toast('Face ID is off. Your PIN still works.'); return; }
  if (!(await faceAvailable())) { toast("This phone or browser can't use Face ID here. Open the app from your home screen and try again."); return; }
  A.faceSetup();
};
A.faceUnlock = async () => {
  try {
    await navigator.credentials.get({ publicKey: { challenge: rand(32), allowCredentials: [{ type: 'public-key', id: unb64(S.faceId) }], userVerification: 'required', timeout: 60000 } });
    unlock();
  } catch (e) { ui.lockMsg = 'Face ID didn\u2019t work. Use your PIN.'; render(); }
};

function unlock() { ui.locked = false; ui.lockMsg = ''; render(); nudge(); }
function lock() { ui.locked = true; ui.pin = ''; ui.sheet = null; ui.flipped = {}; ui.showTotal = false; render(); }

/* bills */
A.pay = (el) => {
  const i = S.bills.findIndex((b) => b.id === el.dataset.id); if (i < 0) return;
  const b = S.bills[i]; const before = JSON.stringify(S);
  const d = daysUntil(b.due); const xp = xpFor(b);
  S.xp += xp; S.streak = d >= 0 ? S.streak + 1 : 0;
  S.history.unshift({ name: b.name, amount: b.amount, paidOn: toISO(todayDate()), xp });
  S.history = S.history.slice(0, 50);
  if (b.repeat) { S.bills[i] = Object.assign({}, b, { due: addMonths(b.due, 1) }); } else S.bills.splice(i, 1);
  const lvBefore = 1 + Math.floor((S.xp - xp) / 500);
  save(); render();
  toast(level() > lvBefore ? 'Level up! You are now a ' + titleFor(level()) + '.' : b.name + ' cleared · +' + xp + ' XP', { label: 'Undo', run: () => { S = JSON.parse(before); save(); render(); } });
};
A.later = (el) => {
  const t = toISO(todayDate()); if (S.later.date !== t) S.later = { date: t, ids: [] };
  S.later.ids.push(el.dataset.id); save(); render(); toast("Okay, I'll show it again tomorrow.");
};
A.editBill = (el) => { ui.sheet = { kind: 'bill', id: el.dataset.id }; render(); };
A.newBill = () => { ui.sheet = { kind: 'bill' }; render(); };
function readBillForm(form) {
  const fd = new FormData(form);
  const name = String(fd.get('name') || '').trim(); const amount = num(fd.get('amount')); const due = String(fd.get('due') || '');
  if (!name || amount == null || !/^\d{4}-\d{2}-\d{2}$/.test(due)) { toast('Please fill in the biller, amount and due date.'); return null; }
  const sw = form.querySelector('.switch');
  const known = BILLERS.find((b) => name.toLowerCase().includes(b[0].toLowerCase()));
  return { name, amount, due, account: String(fd.get('account') || '').trim(), category: String(fd.get('category') || '').trim() || (known ? known[1] : ''),
    repeat: sw ? sw.getAttribute('aria-checked') === 'true' : true, color: known ? known[2] : COLORS[S.bills.length % COLORS.length] };
}
const F = {};
F.saveBill = (form) => {
  const v = readBillForm(form); if (!v) return;
  const s = ui.sheet;
  if (s && s.id) { const i = S.bills.findIndex((b) => b.id === s.id); if (i >= 0) S.bills[i] = Object.assign({}, S.bills[i], v); }
  else S.bills.push(Object.assign({ id: uid() }, v));
  ui.sheet = null; save(); render(); toast('Bill saved');
};
F.saveScanned = (form) => {
  const v = readBillForm(form); if (!v) return;
  S.bills.push(Object.assign({ id: uid() }, v)); save();
  if (ui.scan && ui.scan.url) URL.revokeObjectURL(ui.scan.url);
  ui.scan = null; ui.tab = 'bills'; render(); toast('New quest added: ' + v.name);
};

/* scan */
A.resetScan = () => { if (ui.scan && ui.scan.url) URL.revokeObjectURL(ui.scan.url); ui.scan = null; render(); };
let tessLoad;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve();
  if (!tessLoad) tessLoad = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'reader/tesseract.min.js'; s.onload = res; s.onerror = () => { tessLoad = null; rej(new Error('load')); }; document.head.appendChild(s); });
  return tessLoad;
}
F.saveProfile = (form) => {
  const name = String(new FormData(form).get('name') || '').trim().slice(0, 40);
  S.profile = Object.assign({ name: '', photo: '' }, S.profile, { name }); save(); render(); toast(name ? 'Saved. Hi, ' + name + '!' : 'Name cleared');
};
const C = {};
C.profilePhoto = async (input) => {
  const file = input.files && input.files[0]; if (!file) return;
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, n, n);
    URL.revokeObjectURL(url);
    S.profile = Object.assign({ name: '', photo: '' }, S.profile, { photo: c.toDataURL('image/jpeg', 0.85) });
    save(); render(); toast('Profile photo updated');
  } catch (e) { toast("Couldn't open that picture. Try another one."); }
};
C.scanFile = async (input) => {
  const file = input.files && input.files[0]; if (!file) return;
  const url = URL.createObjectURL(file);
  ui.scan = { step: 'reading', url, progress: 0.02, status: 'Getting ready' }; render();
  try {
    await loadTesseract();
    const img = await prepImage(file);
    const base = new URL('reader/', location.href).href;
    const res = await Tesseract.recognize(img, 'eng', { workerPath: base + 'worker.min.js', corePath: base + 'core', langPath: base + 'lang', gzip: true, logger: (m) => { if (!ui.scan || ui.scan.step !== 'reading') return; ui.scan.progress = m.status === 'recognizing text' ? 0.3 + m.progress * 0.7 : Math.min(0.3, (m.progress || 0) * 0.3); ui.scan.status = m.status === 'recognizing text' ? 'Reading the text' : 'Getting ready'; const bar = $('.progress>i'); if (bar) bar.style.width = Math.round(ui.scan.progress * 100) + '%'; } });
    let text = res.data.text || '';
    if (!BILLERS.some((b) => text.toLowerCase().includes(b[0].toLowerCase()))) {
      /* logos are often light text on a coloured band: read the top part again, inverted */
      if (ui.scan) ui.scan.status = 'Looking for the biller name';
      const top = invertedTop(img);
      const res2 = await Tesseract.recognize(top, 'eng', { workerPath: base + 'worker.min.js', corePath: base + 'core', langPath: base + 'lang', gzip: true });
      text = (res2.data.text || '') + '\n' + text;
    }
    ui.scan = { step: 'review', url, fields: parseBill(text) };
  } catch (e) {
    ui.scan = { step: 'review', url, fields: { repeat: true } };
    toast(navigator.onLine ? "I couldn't read that one. Please fill in the details." : 'The reader needs internet the first time you use it. Please fill in the details.');
  }
  render();
};
function invertedTop(src) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = Math.round(src.height * 0.3);
  const x = c.getContext('2d'); x.drawImage(src, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height); const p = d.data;
  for (let i = 0; i < p.length; i += 4) { const v = p[i] > 200 ? 0 : 255; p[i] = p[i + 1] = p[i + 2] = v; }
  x.putImageData(d, 0, 0); return c;
}
async function prepImage(file) {
  /* upscale small screenshots and convert to grey for sharper reading */
  const bmp = await createImageBitmap(file);
  const scale = Math.min(2.2, Math.max(1, 1800 / Math.max(bmp.width, bmp.height)));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const x = c.getContext('2d'); x.drawImage(bmp, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height); const p = d.data;
  let sum = 0; for (let i = 0; i < p.length; i += 4) { const g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = p[i + 1] = p[i + 2] = g; sum += g; }
  if (sum / (p.length / 4) < 110) for (let i = 0; i < p.length; i += 4) { p[i] = p[i + 1] = p[i + 2] = 255 - p[i]; } /* dark mode screenshots */
  x.putImageData(d, 0, 0); return c;
}

/* ---------- bill reader ---------- */
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
function findDates(line) {
  const out = []; let m;
  const re1 = /\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi;
  while ((m = re1.exec(line))) out.push([+m[3], MON[m[1].toLowerCase()], +m[2], m.index]);
  const re2 = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?,?\s+(\d{4})\b/gi;
  while ((m = re2.exec(line))) out.push([+m[3], MON[m[2].toLowerCase()], +m[1], m.index]);
  const re3 = /\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/g;
  while ((m = re3.exec(line))) out.push([+m[1], +m[2], +m[3], m.index]);
  const re4 = /\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/g;
  while ((m = re4.exec(line))) { let a = +m[1], b = +m[2], y = +m[3]; if (y < 100) y += 2000; if (a > 12 && b <= 12) out.push([y, b, a, m.index]); else out.push([y, a, b, m.index]); }
  return out.filter((d) => d[1] >= 1 && d[1] <= 12 && d[2] >= 1 && d[2] <= 31 && d[0] > 2000 && d[0] < 2100)
    .sort((p, q) => p[3] - q[3]).map((d) => d[0] + '-' + pad2(d[1]) + '-' + pad2(d[2]));
}
const AMT = /(?:php|₱|p)?\s*([0-9]{1,3}(?:[,\s][0-9]{3})+(?:\.[0-9]{2})?|[0-9]+\.[0-9]{2}|[0-9]{2,7})(?![0-9])/i;
function amountIn(line) {
  const m = line.replace(/(\d)[Oo]/g, '$10').replace(/[Oo](\d)/g, '0$1').match(AMT);
  if (!m) return null; const v = parseFloat(m[1].replace(/[,\s]/g, '')); return isNaN(v) || v <= 0 ? null : v;
}
function parseBill(text) {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const low = lines.map((l) => l.toLowerCase());
  const f = { repeat: true };
  /* biller */
  const known = BILLERS.find((b) => low.some((l) => l.includes(b[0].toLowerCase())));
  if (known) { f.name = known[0] + (known[1] === 'Credit card' && /credit|card|statement/.test(low.join(' ')) ? ' credit card' : ''); f.category = known[1]; }
  else { const generic = /bill|summary|statement|payment|account|total|amount|due|php|₱|balance|invoice|receipt|customer|period|pay\b|date|back|details|home/i; const first = lines.find((l) => /[a-z]{3,}/i.test(l) && !/\d{1,2}:\d{2}/.test(l) && !generic.test(l)); if (first) f.name = first.replace(/[^A-Za-z0-9&.' -]/g, '').trim().slice(0, 40); }
  /* amount: strongest label wins */
  const labels = [/total\s+amount\s+due/, /amount\s+due/, /total\s+due/, /amount\s+to\s+pay|amount\s+payable/, /balance\s+due|outstanding\s+balance|statement\s+balance/, /total\s+amount|grand\s+total|^total\b/, /\bdue\b/];
  outer: for (const re of labels) {
    for (let i = 0; i < low.length; i++) {
      if (!re.test(low[i]) || /minimum/.test(low[i])) continue;
      const after = lines[i].slice(lines[i].toLowerCase().search(re));
      const v = amountIn(after.replace(/^[^0-9₱]*?(?=(php|₱|p)?\s*\d)/i, '')) ?? (lines[i + 1] ? amountIn(lines[i + 1]) : null);
      if (v != null && !findDates(after).length) { f.amount = v; break outer; }
      if (v != null) { f.amount = v; break outer; }
    }
  }
  if (f.amount == null) { /* largest peso-marked number */
    let best = null; for (const l of lines) { const m = l.match(/(?:php|₱)\s*([0-9][0-9,]*(?:\.[0-9]{2})?)/i); if (m) { const v = parseFloat(m[1].replace(/,/g, '')); if (!isNaN(v) && (best == null || v > best)) best = v; } }
    if (best != null) f.amount = best;
  }
  /* due date */
  const dueRe = /(due\s*date|payment\s*due|pay\s*(?:on\s*or\s*)?before|due\s*on|due\s*by|due)/;
  for (let i = 0; i < low.length && !f.due; i++) {
    if (!dueRe.test(low[i])) continue;
    const after = lines[i].slice(low[i].search(dueRe));
    const d = findDates(after)[0] || (lines[i + 1] ? findDates(lines[i + 1])[0] : null);
    if (d) f.due = d;
  }
  if (!f.due) { const all = findDates(lines.join(' \n ')); const future = all.filter((d) => daysUntil(d) >= -5).sort(); f.due = future[0] || all[all.length - 1]; }
  /* account / reference */
  for (const l of lines) {
    const m = l.match(/(?:(?:account|acct|customer|member|contract|service|subscriber|reference|ref|card)\s*)+(?:no\.?|number|#|id)?\s*[:#.]?\s*([A-Z0-9][A-Z0-9 -]{3,30}[A-Z0-9])/i);
    if (m && /\d{3,}/.test(m[1])) { const digits = m[1].replace(/[^0-9]/g, ''); if (digits.length >= 4) { f.account = '••••' + digits.slice(-4); break; } }
  }
  return f;
}

/* money */
A.newAcct = () => { ui.sheet = { kind: 'acct', focus: null }; render(); };
A.editAcct = (el) => { ui.sheet = { kind: 'acct', id: el.dataset.id }; render(); };
F.saveAcct = (form) => {
  const fd = new FormData(form); const bal = num(fd.get('balance'));
  if (bal == null) { toast('Please type the balance.'); return; }
  const s = ui.sheet;
  if (s.id) { const a = S.accounts.find((x) => x.id === s.id); a.balance = bal; a.updated = toISO(todayDate()); }
  else {
    const name = String(fd.get('name') || '').trim(); if (!name) { toast('Please type the bank or wallet name.'); return; }
    const p = BANKS.find((b) => b[0].toLowerCase() === name.toLowerCase());
    S.accounts.push({ id: uid(), name: p ? p[0] : name, short: p ? p[1] : name.replace(/[^A-Za-z0-9₱]/g, '').slice(0, 3).toUpperCase(), color: p ? p[2] : COLORS[S.accounts.length % COLORS.length], balance: bal, updated: toISO(todayDate()) });
  }
  ui.sheet = null; save(); render(); toast('Balance saved');
};

/* goals */
A.newGoal = () => { ui.sheet = { kind: 'goal' }; render(); };
A.openGoal = (el) => { ui.sheet = { kind: 'goal', id: el.dataset.id }; render(); };
F.saveGoal = (form) => {
  const fd = new FormData(form); const name = String(fd.get('name') || '').trim(); const target = num(fd.get('target'));
  if (!name || !target) { toast('Please add a name and a target amount.'); return; }
  const v = { name, target, saved: num(fd.get('saved')) || 0, by: String(fd.get('by') || '') };
  const s = ui.sheet;
  if (s.id) Object.assign(S.goals.find((g) => g.id === s.id), v); else S.goals.push(Object.assign({ id: uid() }, v));
  ui.sheet = null; save(); render(); toast('Goal saved');
};
F.addToGoal = (form) => {
  const add = num(new FormData(form).get('add')); if (!add) return;
  const g = S.goals.find((x) => x.id === ui.sheet.id); g.saved = (+g.saved || 0) + add;
  ui.sheet = null; save(); render(); toast(g.saved >= g.target ? 'Goal reached! Well done.' : peso(add) + ' added to ' + g.name);
};

/* settings */
A.notifDay = (el) => { const k = +el.dataset.v; const d = S.notif.days; S.notif.days = d.includes(k) ? d.filter((x) => x !== k) : d.concat(k); save(); render(); };
A.notifTime = (el) => { S.notif.time = el.dataset.v; save(); render(); };
A.notifTone = (el) => { S.notif.tone = el.dataset.v; save(); render(); };
A.autoLock = (el) => { S.autoLock = +el.dataset.v; save(); render(); };
A.askDelete = (el) => { ui.ask = el.dataset.v; render(); };
A.askCancel = () => { ui.ask = null; render(); };
A.doDelete = (el) => {
  const [kind, id] = el.dataset.v.split(':'); const list = { bill: S.bills, acct: S.accounts, goal: S.goals }[kind];
  const i = list.findIndex((x) => x.id === id); if (i < 0) return;
  const [item] = list.splice(i, 1); ui.ask = null; save(); render();
  toast(item.name + ' deleted', { label: 'Undo', run: () => { list.splice(i, 0, item); save(); render(); } });
};
A.eraseAll = () => { ui.sheet = { kind: 'erase' }; render(); };
A.eraseConfirm = () => { localStorage.removeItem(KEY); S = blank(); ui.sheet = null; ui.page = null; ui.tab = 'home'; lock(); };
A.backup = () => {
  const data = JSON.stringify(Object.assign({}, S, { pinHash: undefined, pinSalt: undefined, faceId: undefined, faceOn: false }), null, 1);
  shareFile('money-quest-backup-' + toISO(todayDate()) + '.json', data, 'application/json');
};
C.restore = async (input) => {
  const file = input.files && input.files[0]; if (!file) return;
  try {
    const d = JSON.parse(await file.text());
    if (!Array.isArray(d.bills) || !Array.isArray(d.accounts)) throw new Error('bad');
    const keep = { pinHash: S.pinHash, pinSalt: S.pinSalt, faceId: S.faceId, faceOn: S.faceOn };
    S = Object.assign(blank(), d, keep); save(); render(); toast('Backup restored');
  } catch (e) { toast("That file isn't a Money Quest backup."); }
};
async function shareFile(name, text, type) {
  const file = new File([text], name, { type });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

/* calendar reminders (.ics with alerts) */
A.exportCal = () => {
  const bills = unpaid(); if (!bills.length) { toast('Add a bill first, then put the reminders on your phone.'); return; }
  if (!S.notif.days.length) { toast('Pick at least one reminder day first.'); return; }
  const [hh, mm] = S.notif.time.split(':').map(Number);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const icsEsc = (s) => String(s).replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  const ev = bills.map((b) => {
    const start = b.due.replace(/-/g, ''); const end = toISO(new Date(fromISO(b.due).getTime() + 86400000)).replace(/-/g, '');
    const alarms = S.notif.days.map((d) => {
      const mins = d * 1440 - (hh * 60 + mm);
      const trig = mins > 0 ? '-PT' + mins + 'M' : 'PT' + (-mins) + 'M';
      const msg = S.notif.tone === 'friendly' ? (d === 0 ? 'Quest due today: ' : 'Quest ready: ') + b.name + ', ' + peso(b.amount) + (d ? '. ' + d + (d === 1 ? ' day' : ' days') + ' left, no rush.' : '. You got this.') : b.name + ' ' + peso(b.amount) + ' is due ' + (d === 0 ? 'today' : 'in ' + d + (d === 1 ? ' day' : ' days'));
      return ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(msg), 'TRIGGER:' + trig, 'END:VALARM'].join('\r\n');
    }).join('\r\n');
    return ['BEGIN:VEVENT', 'UID:mq-' + b.id + '@money-quest', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + start, 'DTEND;VALUE=DATE:' + end,
      'SUMMARY:' + icsEsc('Pay ' + b.name + ' · ' + peso(b.amount)), b.repeat ? 'RRULE:FREQ=MONTHLY' : '', 'DESCRIPTION:' + icsEsc('From Money Quest. Mark it paid in the app to earn XP.'), 'TRANSP:TRANSPARENT', alarms, 'END:VEVENT'].filter(Boolean).join('\r\n');
  }).join('\r\n');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Money Quest//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Money Quest bills', ev, 'END:VCALENDAR'].join('\r\n');
  shareFile('money-quest-bills.ics', ics, 'text/calendar');
  toast('Open the file and tap "Add All" to save the reminders to your Calendar.');
};

/* in-app nudge when opening the app */
function nudge() {
  const t = toISO(todayDate()); if (S.lastNudge === t) return;
  const due = unpaid().filter((b) => { const d = daysUntil(b.due); return d < 0 || S.notif.days.includes(d); });
  S.lastNudge = t; save();
  if (!due.length) return;
  const b = due[0]; const d = daysUntil(b.due);
  toast(S.notif.tone === 'friendly' ? (d < 0 ? b.name + ' is waiting. Pay when you can, no stress.' : 'Quest ready: ' + b.name + ', ' + peso(b.amount) + '. ' + whenText(d) + '.') : b.name + ' ' + peso(b.amount) + ': ' + whenText(d).toLowerCase() + '.');
}

/* ---------- events ---------- */
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]'); if (!el) return;
  const f = A[el.dataset.act]; if (!f) return;
  if (el.dataset.act === 'sheetBg' && ev.target !== el) return;
  ev.preventDefault(); f(el, ev);
});
document.addEventListener('submit', (ev) => { const f = F[ev.target.dataset.submit]; if (f) { ev.preventDefault(); f(ev.target); } });
document.addEventListener('change', (ev) => { const f = C[ev.target.dataset.change]; if (f) f(ev.target); });
document.addEventListener('keydown', (ev) => {
  if (ui.locked) { if (/^\d$/.test(ev.key)) A.pinKey({ dataset: { v: ev.key } }); else if (ev.key === 'Backspace') A.pinDel(); return; }
  if (ev.key === 'Escape' && ui.sheet) A.closeSheet();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { ui.hiddenAt = Date.now(); if (S.autoLock === 0 && !ui.locked && !(ui.scan && ui.scan.step === 'reading')) lock(); }
  else if (!ui.locked && ui.hiddenAt && Date.now() - ui.hiddenAt >= S.autoLock * 60000 && !(ui.scan && ui.scan.step === 'reading')) lock();
});

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__mqTest = { parseBill: parseBill, findDates: findDates };
render();
})();

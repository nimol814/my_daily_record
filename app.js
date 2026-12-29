'use strict';
const KEY = 'moneyTracker.v1';
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => crypto.randomUUID ? crypto.randomUUID()
  : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));

/* ---------- storage ---------- */
let db = { records: [], currency: 'USD', goal: 0, owner: null };
try { db = { ...db, ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) {}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { alert('Could not save on this device. Please download a backup now.'); }
}
const live = () => db.records.filter(r => !r.deleted);

/* ---------- maths ---------- */
const money = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: db.currency }).format(n);
function totals(list) {
  const c = { income: 0, expense: 0, save: 0, withdraw: 0 };     // counted in cents
  list.forEach(r => c[r.type] += Math.round(r.amount * 100));
  return {
    income: c.income / 100, expense: c.expense / 100,
    profit: (c.income - c.expense) / 100,
    saved: (c.save - c.withdraw) / 100
  };
}
const size = { day: 10, month: 7, year: 4 };
function groups(list, by) {
  const g = {};
  list.forEach(r => (g[r.date.slice(0, size[by])] ||= []).push(r));
  return Object.keys(g).sort().map(k => ({ key: k, ...totals(g[k]) }));
}
function previousKey(date, period) {
  const [y, m, d] = date.split('-').map(Number);
  if (period === 'year') return String(y - 1);
  if (period === 'month') return m === 1 ? `${y-1}-12` : `${y}-${pad(m-1)}`;
  const p = new Date(y, m - 1, d - 1);
  return `${p.getFullYear()}-${pad(p.getMonth()+1)}-${pad(p.getDate())}`;
}

/* ---------- screens ---------- */
const card = (label, n, cls = '') => `<div class="card"><small>${label}</small><b class="${cls}">${money(n)}</b></div>`;

function dashboard() {
  const period = $('period').value, date = $('refDate').value || today();
  const key = date.slice(0, size[period]);
  const list = live().filter(r => r.date.startsWith(key));
  const t = totals(list), all = totals(live());
  $('cards').innerHTML = card('Income', t.income, 'pos') + card('Payments', t.expense, 'neg') +
    card('Profit', t.profit, t.profit < 0 ? 'neg' : 'pos') +
    card('Total savings', all.saved) + card('Cash not saved', (Math.round(all.profit*100) - Math.round(all.saved*100)) / 100);

  // chart: a month shows its days, a year shows its months, a day shows the last 7 days
  let keys = [];
  if (period === 'month') {
    const [y, m] = key.split('-').map(Number);
    keys = Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => `${key}-${pad(i+1)}`);
  } else if (period === 'year') {
    keys = Array.from({ length: 12 }, (_, i) => `${key}-${pad(i+1)}`);
  } else {
    let k = date;
    for (let i = 0; i < 7; i++) { keys.unshift(k); k = previousKey(k, 'day'); }
  }
  $('chartTitle').textContent = period === 'day' ? 'Last 7 days' : period === 'month' ? `Each day of ${key}` : `Each month of ${key}`;
  const data = keys.map(k => ({ k, ...totals(live().filter(r => r.date.startsWith(k))) }));
  const max = Math.max(1, ...data.flatMap(d => [d.income, d.expense]));
  $('chart').innerHTML = data.map(d => `<div class="col" title="${d.k}: income ${money(d.income)}, payments ${money(d.expense)}">
    <div class="pair"><i class="in" style="height:${d.income/max*100}%"></i><i class="out" style="height:${d.expense/max*100}%"></i></div>
    <span>${Number(d.k.slice(-2))}</span></div>`).join('');

  $('chart').classList.toggle('many', keys.length > 12);

  const tips = [];
  if (!list.length) tips.push('No records for this time yet.');
  else {
    tips.push(t.profit >= 0 ? `You made a profit of ${money(t.profit)}.` : `You paid ${money(-t.profit)} more than you earned.`);
    if (t.income > 0) tips.push(`Profit margin: ${(t.profit / t.income * 100).toFixed(1)}%.`);
    if (t.income > 0) tips.push(`You saved ${(t.saved / t.income * 100).toFixed(1)}% of your income.`);
    const prev = totals(live().filter(r => r.date.startsWith(previousKey(date, period))));
    if (prev.income || prev.expense) {
      const diff = t.profit - prev.profit;
      tips.push(`Profit is ${money(Math.abs(diff))} ${diff >= 0 ? 'higher' : 'lower'} than the ${period} before.`);
    }
    const days = groups(list.filter(r => r.type === 'income' || r.type === 'expense'), 'day');
    if (period !== 'day' && days.length) {
      const best = days.reduce((a, b) => b.profit > a.profit ? b : a);
      tips.push(`Best day: ${best.key} (${money(best.profit)}).`);
      tips.push(`Average profit per recorded day: ${money(t.profit / days.length)}.`);
    }
  }
  $('analysis').innerHTML = tips.map(x => `<li>${esc(x)}</li>`).join('');

  const cats = {};
  list.filter(r => r.type === 'expense').forEach(r => cats[r.category || 'Other'] = (cats[r.category || 'Other'] || 0) + r.amount);
  $('cats').innerHTML = Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([name, v]) =>
    `<p>${esc(name)}: ${money(v)} (${(v / t.expense * 100).toFixed(0)}%)</p><div class="track"><div class="meter" style="width:${v / t.expense * 100}%"></div></div>`
  ).join('') || '<p>No payments yet.</p>';
}

const names = { income: 'Income', expense: 'Payment', save: 'Saved', withdraw: 'Took from savings' };
const rows = list => list.sort((a, b) => b.date.localeCompare(a.date) || b.updated_at.localeCompare(a.updated_at)).map(r => `
  <div class="row"><div class="info">${esc(r.category || names[r.type])}<small>${r.date} · ${names[r.type]}${r.note ? ' · ' + esc(r.note) : ''}</small></div>
  <b class="${r.type === 'income' ? 'pos' : r.type === 'expense' ? 'neg' : ''}">${money(r.amount)}</b>
  <button data-edit="${esc(r.id)}" aria-label="Edit">✎</button><button data-del="${esc(r.id)}" aria-label="Delete">✕</button></div>`).join('') || '<p>No records yet.</p>';

function recordList() {
  const month = $('listMonth').value, q = $('search').value.trim().toLowerCase();
  $('list').innerHTML = rows(live().filter(r => (!month || r.date.startsWith(month)) &&
    (!q || `${r.category} ${r.note}`.toLowerCase().includes(q))));
  $('catList').innerHTML = [...new Set(live().map(r => r.category).filter(Boolean))].map(c => `<option value="${esc(c)}">`).join('');
}

function report() {
  const data = groups(live(), $('group').value).reverse();
  $('report').innerHTML = `<table><tr><th>Date</th><th>Income</th><th>Payments</th><th>Profit</th><th>Saved</th></tr>` +
    data.map(d => `<tr><td>${d.key}</td><td>${money(d.income)}</td><td>${money(d.expense)}</td>
    <td class="${d.profit < 0 ? 'neg' : 'pos'}">${money(d.profit)}</td><td>${money(d.saved)}</td></tr>`).join('') + '</table>';
}

function savings() {
  const all = totals(live());
  const month = totals(live().filter(r => r.date.startsWith(today().slice(0, 7))));
  $('saveCards').innerHTML = card('Total savings', all.saved) + card('Saved this month', month.saved);
  const pct = db.goal > 0 ? Math.max(0, Math.min(100, all.saved / db.goal * 100)) : 0;
  $('goalFill').style.width = pct + '%';
  $('goalText').textContent = db.goal > 0 ? `${pct.toFixed(0)}% of ${money(db.goal)}. ${money(Math.max(0, db.goal - all.saved))} to go.` : 'No goal yet.';
  $('saveList').innerHTML = rows(live().filter(r => r.type === 'save' || r.type === 'withdraw'));
}

function render() { dashboard(); recordList(); report(); savings(); $('currency').value = db.currency; $('goal').value = db.goal || ''; }

/* ---------- add, edit, delete ---------- */
let editing = null;
function resetForm() {
  editing = null;
  $('fAmount').value = $('fCat').value = $('fNote').value = '';
  $('formTitle').textContent = 'Add record';
  $('saveBtn').textContent = 'Save';
  $('cancelBtn').hidden = true;
}
$('form').onsubmit = e => {
  e.preventDefault();
  const amount = Math.round(Number($('fAmount').value) * 100) / 100;
  if (!(amount > 0)) return;
  const rec = { id: editing || uid(), date: $('fDate').value, type: $('fType').value, amount,
    category: $('fCat').value.trim(), note: $('fNote').value.trim(), deleted: false,
    updated_at: new Date().toISOString(), dirty: true };
  const i = db.records.findIndex(r => r.id === rec.id);
  if (i < 0) db.records.push(rec); else db.records[i] = rec;
  $('listMonth').value = rec.date.slice(0, 7);
  persist(); resetForm(); render(); sync();
};
$('cancelBtn').onclick = resetForm;

function show(tab) {
  document.querySelectorAll('section').forEach(s => s.classList.toggle('on', s.id === tab));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
}
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.tab) show(b.dataset.tab);
  if (b.dataset.excel !== undefined) excel();
  const r = db.records.find(x => x.id === (b.dataset.edit || b.dataset.del));
  if (!r) return;
  if (b.dataset.del) {
    if (!confirm(`Delete ${names[r.type]} ${money(r.amount)} on ${r.date}?`)) return;
    Object.assign(r, { deleted: true, dirty: true, updated_at: new Date().toISOString() });
    persist(); render(); sync();
  } else {
    editing = r.id;
    $('fDate').value = r.date; $('fType').value = r.type; $('fAmount').value = r.amount;
    $('fCat').value = r.category; $('fNote').value = r.note;
    $('formTitle').textContent = 'Edit record'; $('saveBtn').textContent = 'Update'; $('cancelBtn').hidden = false;
    show('records'); scrollTo(0, 0);
  }
});
['period', 'refDate'].forEach(id => $(id).onchange = dashboard);
$('listMonth').onchange = $('search').oninput = recordList;
$('group').onchange = report;
function saveSettings() {
  persist(); render();
  if (user) sb.auth.updateUser({ data: { goal: db.goal, currency: db.currency } });
}
$('currency').onchange = () => { db.currency = $('currency').value; saveSettings(); };
$('goalBtn').onclick = () => { db.goal = Math.max(0, Number($('goal').value) || 0); saveSettings(); };

/* ---------- Excel and backup ---------- */
function excel() {
  if (!window.XLSX) return alert('Excel tool not loaded. Connect to the internet and open the app again.');
  const wb = XLSX.utils.book_new();
  const add = (name, head, body) => {
    const ws = XLSX.utils.aoa_to_sheet([head, ...body]);
    ws['!cols'] = head.map(() => ({ wch: 16 }));
    Object.keys(ws).filter(k => k[0] !== '!' && ws[k].t === 'n').forEach(k => ws[k].z = '#,##0.00');
    XLSX.utils.book_append_sheet(wb, ws, name);
  };
  const sorted = live().sort((a, b) => a.date.localeCompare(b.date));
  const head = ['Date', 'Type', 'Category', 'Note', `Amount (${db.currency})`];
  const line = r => [r.date, names[r.type], r.category, r.note, r.amount];
  add('Records', head, sorted.map(line));
  for (const [name, by] of [['Daily', 'day'], ['Monthly', 'month'], ['Yearly', 'year']])
    add(name, ['Date', 'Income', 'Payments', 'Profit', 'Saved'], groups(sorted, by).map(d => [d.key, d.income, d.expense, d.profit, d.saved]));
  add('Savings', head, sorted.filter(r => r.type === 'save' || r.type === 'withdraw').map(line));
  XLSX.writeFile(wb, `money-${today()}.xlsx`);
}
$('backup').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' }));
  a.download = `money-backup-${today()}.json`;
  a.click();
};
$('restore').onchange = async e => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    let n = 0;
    for (const r of data.records) {
      if (!r.id || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || !names[r.type] || !(r.amount > 0)) continue;
      const rec = { id: String(r.id), date: r.date, type: r.type, amount: Number(r.amount), category: String(r.category || ''),
        note: String(r.note || ''), deleted: !!r.deleted, updated_at: new Date().toISOString(), dirty: true };
      const i = db.records.findIndex(x => x.id === rec.id);
      if (i < 0) db.records.push(rec); else db.records[i] = rec;
      n++;
    }
    persist(); render(); sync();
    alert(`Restored ${n} records.`);
  } catch (err) { alert('This is not a valid backup file.'); }
  e.target.value = '';
};

/* ---------- cloud sync (Supabase) ---------- */
const cfg = window.CONFIG || {};
const sb = cfg.url && cfg.key && window.supabase ? window.supabase.createClient(cfg.url, cfg.key) : null;
let user = null, syncing = false, again = false;
const status = t => $('status').textContent = t;

async function sync() {
  if (!sb || !user) return;
  if (syncing) { again = true; return; }
  syncing = true; status('Syncing...');
  try {
    // 1. download everything, newest version of each record wins
    const { data: auth } = await sb.auth.getUser();          // goal and currency from other devices
    const meta = auth?.user?.user_metadata || {};
    if (meta.currency) db.currency = meta.currency;
    if (meta.goal !== undefined) db.goal = meta.goal;
    const remote = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('records').select('id,date,type,amount,category,note,deleted,updated_at')
        .order('id').range(from, from + 999);
      if (error) throw error;
      remote.push(...data);
      if (data.length < 1000) break;
    }
    for (const r of remote) {
      const mine = db.records.find(x => x.id === r.id);
      const theirs = { ...r, amount: Number(r.amount), dirty: false };
      if (!mine) db.records.push(theirs);
      else if (!mine.dirty || Date.parse(r.updated_at) >= Date.parse(mine.updated_at)) Object.assign(mine, theirs);
    }
    // 2. upload what changed on this device
    const send = db.records.filter(r => r.dirty).map(r => ({ ...r }));
    for (let i = 0; i < send.length; i += 500) {
      const part = send.slice(i, i + 500);
      const { error } = await sb.from('records').upsert(part.map(({ dirty, ...r }) => ({ ...r, user_id: user.id })), { onConflict: 'user_id,id' });
      if (error) throw error;
      part.forEach(s => { const r = db.records.find(x => x.id === s.id); if (r && r.updated_at === s.updated_at) r.dirty = false; });
    }
    persist(); render(); status('Synced ' + new Date().toLocaleTimeString());
  } catch (e) {
    status('Saved on this device. Sync will try again.');
    console.error(e);
  }
  syncing = false;
  if (again) { again = false; sync(); }
}

async function onUser(u) {
  if (u && db.owner && db.owner !== u.id) {
    if (!confirm('This device holds records of another account. Replace them with this account?')) return sb.auth.signOut();
    db.records = []; db.goal = 0;
  }
  user = u;
  $('login').hidden = !!u; $('logged').hidden = !u;
  if (!u) return status('Saved on this device');
  db.owner = u.id;
  $('who').textContent = u.email;
  if (u.user_metadata?.currency) db.currency = u.user_metadata.currency;
  if (u.user_metadata?.goal !== undefined) db.goal = u.user_metadata.goal;
  persist(); render(); sync();
}

if (sb) {
  $('noCloud').hidden = true;
  $('login').hidden = false;
  let last;
  sb.auth.onAuthStateChange((_, session) => {
    const u = session?.user || null;
    if ((u?.id || null) === last) return;
    last = u?.id || null;
    setTimeout(() => onUser(u), 0);
  });
  $('login').onsubmit = async e => {
    e.preventDefault();
    const { error } = await sb.auth.signInWithPassword({ email: $('email').value, password: $('password').value });
    if (error) alert(error.message); else $('password').value = '';
  };
  $('signup').onclick = async () => {
    if (!$('login').reportValidity()) return;
    const { data, error } = await sb.auth.signUp({ email: $('email').value, password: $('password').value,
      options: { emailRedirectTo: location.href.split('#')[0] } });
    if (error) alert(error.message); else if (!data.session) alert('Check your email and press the confirm link, then log in.');
  };
  $('syncBtn').onclick = sync;
  $('logout').onclick = async () => {
    await sync();
    if (db.records.some(r => r.dirty) && !confirm('Some records are not synced yet. Log out anyway? They stay on this device.')) return;
    await sb.auth.signOut();
  };
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
}

/* ---------- start ---------- */
$('refDate').value = $('fDate').value = today();
$('listMonth').value = today().slice(0, 7);
render();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');

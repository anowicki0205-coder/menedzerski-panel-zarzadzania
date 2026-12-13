'use strict';
/* Menedżerski Panel Zarządzania — stan aplikacji i zapis (lokalny lub wspólny w bazie artefaktu) */

const COLS = ['boards', 'lists', 'cards', 'meetings', 'risks', 'meta'];
const emptyState = () => ({ boards: {}, lists: {}, cards: {}, meetings: {}, risks: {}, meta: {} });
let S = emptyState();

const LS_DATA = 'mpz:dane:v1';
const LS_BACKUP = 'mpz:dane:backup:v1';
const LS_UI = 'mpz:widok:v1';
const mem = {};
function lsGet(k) { try { const v = localStorage.getItem(k); return v === null ? (mem[k] ?? null) : v; } catch (e) { return mem[k] ?? null; } }
function lsSet(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* tryb prywatny */ } }
function lsDel(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* */ } }

/* ---------- zapis ---------- */
const P = {
  mode: 'local',          // 'local' | 'shared'
  state: 'local',         // 'local' | 'connecting' | 'synced' | 'saving' | 'offline' | 'readonly' | 'error'
  db: null, saved: {}, timer: null, queue: Promise.resolve(), readOnly: false, ready: false, admin: null, // admin: czy osoba może edytować panel (null = nie wiadomo)
  onRemote: () => {}, onStatus: () => {}, onError: () => {},
};

function setPState(s) { if (P.state !== s) { P.state = s; P.onStatus(s); } }

function markSaved() {
  P.saved = {};
  for (const c of COLS) for (const id in S[c]) P.saved[c + '/' + id] = canon(S[c][id]);
}

function schedule() {
  clearTimeout(P.timer);
  P.timer = setTimeout(flush, 280);
}

function flush() {
  clearTimeout(P.timer);
  const ops = [];
  const seen = new Set();
  for (const c of COLS) {
    for (const id in S[c]) {
      const key = c + '/' + id;
      seen.add(key);
      const js = canon(S[c][id]);
      if (P.saved[key] !== js) ops.push({ t: 'set', c, id, key, js });
    }
  }
  for (const key in P.saved) if (!seen.has(key)) { const [c, id] = key.split('/'); ops.push({ t: 'del', c, id, key }); }
  if (!ops.length) return;

  if (P.mode === 'local') {
    lsSet(LS_DATA, JSON.stringify(S));
    for (const o of ops) { if (o.t === 'set') P.saved[o.key] = o.js; else delete P.saved[o.key]; }
    return;
  }
  /* wspólna baza: zapisuj tylko zmienione dokumenty, po jednym naraz.
     P.saved aktualizujemy dopiero po skutecznym zapisie danego dokumentu —
     przy błędzie niezapisane zmiany zostają w P.saved jako różnice i kolejny
     flush() je ponowi, zamiast je gubić. */
  if (P.readOnly) { P.onError({ code: 'readonly' }); return; }
  setPState('saving');
  P.queue = P.queue.then(async () => {
    const run = async (o) => {
      const ref = P.db.doc(o.c + '/' + o.id);
      if (o.t === 'set') await ref.set(JSON.parse(o.js)); else await ref.delete();
      if (o.t === 'set') P.saved[o.key] = o.js; else delete P.saved[o.key];
    };
    for (let i = 0; i < ops.length; i += 8) await Promise.all(ops.slice(i, i + 8).map(run)); // różne dokumenty, po 8 naraz (szybsze pierwsze wczytanie danych)
    setPState('synced');
  }).catch((e) => {
    if (e && e.code === 'invalid_argument') { P.readOnly = true; setPState('readonly'); }
    else setPState('offline');
    P.onError(e || {});
    /* celowo bez resync(): nadpisanie S danymi zdalnymi zgubiłoby lokalne,
       niezapisane zmiany; następny flush() ponowi zapis dzięki P.saved. */
  });
}

/* ponowne wczytanie z bazy po błędzie zapisu */
async function resync() {
  if (!P.db) return;
  try {
    const remote = await readRemote();
    if (remote) { adoptRemote(remote); P.onRemote(); }
  } catch (e) { /* zostaje stan lokalny */ }
}

function withTimeout(p, ms) {
  return new Promise((res, rej) => { const t = setTimeout(() => rej({ code: 'timeout' }), ms); p.then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); }); });
}

async function readRemote() {
  const snaps = await withTimeout(Promise.all(COLS.map((c) => P.db.collection(c).get())), 12000);
  const remote = emptyState();
  snaps.forEach((snap, i) => snap.docs.forEach((d) => { remote[COLS[i]][d.id] = JSON.parse(JSON.stringify(d.data())); }));
  return remote;
}

function adoptRemote(remote) {
  S = remote;
  markSaved();
}

function applySnapshot(col, snap) {
  let changed = false;
  for (const ch of snap.docChanges()) {
    const id = ch.doc.id, key = col + '/' + id;
    if (ch.type === 'removed') {
      if (S[col][id] !== undefined && canon(S[col][id]) === P.saved[key]) { delete S[col][id]; delete P.saved[key]; changed = true; }
      continue;
    }
    const data = JSON.parse(JSON.stringify(ch.doc.data()));
    const rjs = canon(data);
    if (P.saved[key] === rjs) continue;                       // echo własnego zapisu lub brak zmiany
    if (S[col][id] !== undefined && canon(S[col][id]) !== P.saved[key]) continue; // lokalna, niezapisana zmiana wygrywa
    S[col][id] = data; P.saved[key] = rjs; changed = true;
  }
  if (changed) P.onRemote();
}

async function initShared(db, canWrite) {
  P.db = db; P.mode = 'shared'; setPState('connecting');
  try {
    const remote = await readRemote();
    if (remote.meta.seeded && remote.meta.seeded.v === SEED_VERSION) {
      adoptRemote(remote);
    } else {
      /* pierwsze uruchomienie albo starsza wersja danych: wspólna baza dostaje aktualne dane demonstracyjne,
         a dokumenty starej wersji są usuwane */
      if (canWrite === false) { P.mode = 'local'; setPState('readonly'); return false; }
      adoptRemote(remote);
      S = makeSeed();
      flush();
    }
    COLS.forEach((c) => db.collection(c).onSnapshot((snap) => applySnapshot(c, snap), () => setPState('offline')));
    if (canWrite === false) { P.readOnly = true; setPState('readonly'); } else setPState('synced');
    return true;
  } catch (e) {
    P.mode = 'local'; P.db = null; setPState('offline');
    return false;
  }
}

function loadLocal() {
  let ok = false;
  let raw = null;
  try {
    raw = lsGet(LS_DATA);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.boards && d.cards && d.lists && d.meta && d.meta.seeded && d.meta.seeded.v === SEED_VERSION) { S = Object.assign(emptyState(), d); ok = true; }
    }
  } catch (e) { /* uszkodzone dane — zaczynamy od nowa, po zrobieniu backupu niżej */ }
  if (!ok) {
    /* nie kasuj po cichu: zachowaj surowe dane do odzyskania */
    if (raw) { try { lsSet(LS_BACKUP, raw); } catch (e) { /* */ } }
    S = makeSeed();
  }
  markSaved();
  if (!ok) lsSet(LS_DATA, JSON.stringify(S));
}

function resetDemo() {
  try { lsSet(LS_BACKUP, JSON.stringify(S)); } catch (e) { /* */ }
  S = makeSeed();
  flush();
}

/* ---------- zmiany stanu: wszystko przechodzi przez commit() ---------- */
function commit(opts) {
  if (typeof previewGuard === 'function' && previewGuard()) return;
  schedule();
  if (typeof requestRender === 'function') requestRender(opts);
}

/* ---------- selektory ---------- */
const PROJECT_NAME = 'Menedżerski Panel Zarządzania';
const BOSS = { id: 'boss', name: 'Szef', color: '#c42b8a', role: 'Kierownictwo' };
const members = () => (S.meta.members && S.meta.members.list) || [];
const memberById = (id) => members().find((m) => m.id === id) || (id === 'boss' ? BOSS : null);
const project = () => S.meta.project || { name: PROJECT_NAME, scopeIn: [], scopeOut: [] };
const mainBoard = () => S.boards.b1 || Object.values(S.boards)[0] || null;
const statusLists = () => sortBy(Object.values(S.lists).filter((l) => l.kind === 'status' && !l.archived), (l) => l.pos);
const listByTone = (tone) => statusLists().find((l) => l.tone === tone) || null;
const cardsOf = (lid) => sortBy(Object.values(S.cards).filter((c) => c.listId === lid && !c.archived), (c) => c.pos);
const isTask = (c) => !c.archived && !c.stage && !!S.lists[c.listId] && S.lists[c.listId].kind === 'status' && !S.lists[c.listId].archived;
const allTasks = () => Object.values(S.cards).filter(isTask);
/* okres zadania: historia (hist), plan po zakończeniu bieżącego badania (termin późniejszy niż koniec projektu) albo bieżące */
const monthEnd = (s) => { const d = parseYmd(s); return ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const nowLimit = () => { const e = project().end, m = monthEnd(todayStr()); return e && e > m ? e : m; };
const taskPeriod = (c) => { if (c.hist) return 'past'; return c.due && c.due > nowLimit() ? 'future' : 'now'; };
const taskCards = () => allTasks().filter((c) => taskPeriod(c) === 'now');
const tasksOfPeriod = (p) => (p === 'all' ? allTasks() : allTasks().filter((c) => taskPeriod(c) === p));
const stageCards = () => sortBy(Object.values(S.cards).filter((c) => !c.archived && c.stage), (c) => c.stage);
const briefCards = () => sortBy(Object.values(S.cards).filter((c) => !c.archived && S.lists[c.listId] && S.lists[c.listId].kind === 'brief'), (c) => c.pos);
const costCards = () => sortBy(Object.values(S.cards).filter((c) => !c.archived && S.lists[c.listId] && S.lists[c.listId].kind === 'cost'), (c) => c.pos);
const meetingsSorted = () => sortBy(Object.values(S.meetings), (m) => m.date + ' ' + m.start);
const risksSorted = () => sortBy(Object.values(S.risks), (r) => (r.status === 'closed' ? 1000 : 0) - r.p * r.w);
const labelOf = (board, id) => ((board || mainBoard() || {}).labels || []).find((l) => l.id === id);
const cardTone = (c) => (S.lists[c.listId] || {}).tone || null;
const isHoldList = (l) => !!l && l.tone === 'hold';
const isDoneList = (l) => !!l && l.tone === 'done';
const boardCards = () => taskCards();
const allActiveCards = () => allTasks();

/* ---------- widok zależny od osoby: Szef widzi cały projekt, osoba z zespołu tylko swoje sprawy ----------
   Dotyczy tylko tego, co jest pokazywane w interfejsie. Zestawienia całościowe (alerty, raport, scenariusz) liczą się z pełnych danych. */
const isBoss = () => ui.me === 'boss';
const bossAllowed = () => P.admin !== false;
const iAm = (c) => (c.members || []).includes(ui.me);
const scopeCards = (arr) => (isBoss() ? arr : arr.filter(iAm));
const myMeeting = (m) => m.organizer === ui.me || (m.participants || []).includes(ui.me);
const scopeMeetings = (arr) => (isBoss() ? arr : arr.filter(myMeeting));
const canSeeCard = (c) => isBoss() || !isTask(c) || iAm(c) || !!(c.decision && c.decision.by === ui.me);
const nextPos = (arr) => (arr.length ? arr[arr.length - 1].pos + 1024 : 1024);
const decisionsPending = () => sortBy(Object.values(S.cards).filter((c) => !c.archived && c.decision && c.decision.status === 'pending'), (c) => c.decision.asked || '');
const decisionsResolved = () => sortBy(Object.values(S.cards).filter((c) => !c.archived && c.decision && c.decision.status !== 'pending'), (c) => c.decision.at || '').reverse();

function cardProgress(c) {
  let t = 0, d = 0;
  for (const cl of c.checklists || []) for (const it of cl.items) { t++; if (it.done) d++; }
  return { total: t, done: d };
}
function dueState(c) {
  if (!c.due) return null;
  if (c.done) return 'done';
  const d = diffDays(c.due, todayStr());
  if (d < 0) return 'overdue';
  if (d <= 1) return 'soon';
  return 'ok';
}
function isCardClosed(c) {
  return !!c.done || isDoneList(S.lists[c.listId]);
}
function riskScore(r) { return r.p * r.w; }
function riskLevel(score) { return score >= 15 ? 'crit' : score >= 10 ? 'high' : score >= 5 ? 'mod' : 'low'; }
const RISK_LABEL = { crit: 'Krytyczny', high: 'Wysoki', mod: 'Umiarkowany', low: 'Niski' };

function logEvent(card, text, by = ui.me) {
  card.comments = card.comments || [];
  card.comments.push({ id: uid('ev'), by, text, ts: stampIso(), kind: 'event' });
  if (card.comments.length > 80) card.comments = card.comments.slice(-80);
}

/* operacje na kartach i listach */
function addCard(listId, title, extra = {}) {
  const list = S.lists[listId]; if (!list) return null;
  const id = uid('c');
  S.cards[id] = {
    id, boardId: list.boardId, listId, pos: nextPos(cardsOf(listId)), title: title.trim(), desc: '', labels: [], members: [],
    due: null, done: list.tone === 'done', checklists: [], attachments: [], comments: [], pinChecklist: false, archived: false,
    created: stampIso(), updated: stampIso(), ...extra,
  };
  logEvent(S.cards[id], `utworzono zadanie (status: ${list.title})`);
  return S.cards[id];
}
/* zmiana statusu zadania = przeniesienie na listę statusu */
function setStatus(card, listId, by = ui.me) {
  const list = S.lists[listId]; if (!list || card.listId === listId) return;
  const from = (S.lists[card.listId] || {}).title || '—';
  const wasDone = isDoneList(S.lists[card.listId]);
  card.prevListId = card.listId;
  card.listId = listId; card.boardId = list.boardId; card.pos = nextPos(cardsOf(listId).filter((c) => c.id !== card.id));
  card.done = list.tone === 'done';
  if (wasDone && !card.done) card.spawned = false; // cofnięcie ukończenia: zadanie cykliczne może powstać ponownie
  card.closedAt = card.done ? stampIso() : null;
  card.updated = stampIso();
  logEvent(card, `zmieniono status: „${from}” → „${list.title}”`, by);
  if (card.done && card.series && card.series.rolling && !card.spawned) spawnNext(card, by);
}
/* zadania cykliczne */
const RECUR_LABEL = { week: 'co tydzień', fortnight: 'co 2 tygodnie', month: 'co miesiąc', quarter: 'co kwartał' };
function recurNext(d, every) {
  const dt = parseYmd(d);
  if (every === 'week') dt.setDate(dt.getDate() + 7);
  else if (every === 'fortnight') dt.setDate(dt.getDate() + 14);
  else if (every === 'month' || every === 'quarter') {
    const day = dt.getDate();
    dt.setDate(1); // bez tego 31.01 + 1 miesiąc zawija się do 03.03
    dt.setMonth(dt.getMonth() + (every === 'month' ? 1 : 3));
    dt.setDate(Math.min(day, new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate()));
  } else return null; // nieznany interwał: nie zwracaj tej samej daty (grozi nieskończoną pętlą w spawnNext)
  return ymd(dt);
}
function spawnNext(card, by) {
  const todo = listByTone('todo'); if (!todo) return;
  let nd = recurNext(card.due || todayStr(), card.series.every);
  if (!nd) return; // nieznany interwał powtarzania
  let guard = 0;
  while (nd <= todayStr()) {
    if (++guard > 520) return; // strażnik: ~10 lat tygodniowych wystąpień, potem przerwij zamiast zawieszać kartę
    nd = recurNext(nd, card.series.every);
    if (!nd) return;
  }
  const id = uid('c'); const cp = clone(card);
  Object.assign(cp, { id, listId: todo.id, boardId: todo.boardId, pos: nextPos(cardsOf(todo.id)), due: nd, done: false, closedAt: null, spawned: false, hist: false, comments: [], created: stampIso(), updated: stampIso(), title: card.title.replace(/(\d+)\s*$/, (m, n) => String(Number(n) + 1)) });
  delete cp.decision; delete cp.source;
  (cp.checklists || []).forEach((cl) => { cl.id = uid('k'); cl.items.forEach((i) => { i.id = uid('ci'); i.done = false; }); });
  S.cards[id] = cp; card.spawned = true;
  logEvent(card, `utworzono kolejne zadanie cykliczne (termin ${fmtLong(nd)})`, by);
  logEvent(cp, 'zadanie cykliczne: powstało po zakończeniu poprzedniego', by);
  if (!SIM_NOW && typeof toast === 'function') toast(`Powstało kolejne zadanie cykliczne na ${fmtShort(nd)}`); // nie podczas dopisywania dni scenariusza
}
function deleteCard(id) { delete S.cards[id]; for (const m of Object.values(S.meetings)) for (const it of m.items || []) if (it.cardId === id) it.cardId = null; }
/* usuń niebezpieczne klucze (__proto__/constructor/prototype) rekurencyjnie */
function cleanImportData(v) {
  if (Array.isArray(v)) { v.forEach(cleanImportData); return v; }
  if (v && typeof v === 'object') {
    for (const k of Object.keys(v)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') { delete v[k]; continue; }
      cleanImportData(v[k]);
    }
  }
  return v;
}
function stripPasswords(state) {
  if (!state || !state.meta) return;
  delete state.meta.auth;
  const list = state.meta.members && state.meta.members.list;
  if (Array.isArray(list)) list.forEach((m) => { if (m && typeof m === 'object') delete m.pw; });
}
function exportJSON() {
  const out = clone(S);
  stripPasswords(out); // hasła nigdy nie wychodzą w eksporcie
  return JSON.stringify({ app: 'Menedżerski Panel Zarządzania', version: 1, exported: new Date().toISOString(), data: out }, null, 2);
}
function importJSON(text) {
  const j = JSON.parse(text);
  const d = j && j.data ? j.data : j;
  if (!d || typeof d.boards !== 'object' || !d.boards || Array.isArray(d.boards)
    || typeof d.lists !== 'object' || !d.lists || Array.isArray(d.lists)
    || typeof d.cards !== 'object' || !d.cards || Array.isArray(d.cards)) throw new Error('To nie jest plik z danymi Menedżerskiego Panelu Zarządzania.');
  if (!d.meta || !d.meta.seeded || d.meta.seeded.v !== SEED_VERSION) throw new Error('Nieobsługiwana wersja danych');
  cleanImportData(d);
  stripPasswords(d); // hasła nigdy nie przechodzą importem
  S = Object.assign(emptyState(), d);
  S.meta.seeded = { v: SEED_VERSION };
  flush();
}

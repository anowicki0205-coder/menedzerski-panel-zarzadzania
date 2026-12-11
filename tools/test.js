#!/usr/bin/env node
'use strict';
/* Menedżerski Panel Zarządzania — testy jednostkowe (Etap 4), bez frameworka.
   Uruchomienie:  node tools/test.js          (kod 0 = wszystko przeszło)
   Testy są też uruchamiane razem z:  python3 tools/build.py --check

   Jak to działa: pliki panelu (util, data, store, dash-data) są wczytywane
   i wykonywane jako jeden skrypt — tak jak w dist/panel.html, gdzie build.py
   skleja je w jeden <script>. Przeglądarka nie jest potrzebna: localStorage
   i bieżący użytkownik (ui) są podstawione atrapami, a data panelu jest
   zamrożona na 2026-11-16 (S.meta.sim.today). Nie testujemy tu renderowania
   w przeglądarce (focus trap, fonty, modale) — to wymaga sprawdzenia na żywo. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

/* atrapy środowiska przeglądarki (tylko to, czego potrzebują wczytywane pliki:
   localStorage do zapisu, document/window do rejestracji nasłuchów w ui.js) */
global.localStorage = {
  _m: {},
  getItem(k) { return k in this._m ? this._m[k] : null; },
  setItem(k, v) { this._m[k] = String(v); },
  removeItem(k) { delete this._m[k]; },
};
const fakeEl = () => ({
  innerHTML: '', textContent: '', value: '', style: {},
  classList: { add() {}, remove() {}, toggle() {} },
  appendChild() {}, remove() {}, setAttribute() {}, addEventListener() {}, focus() {}, blur() {},
  querySelector: () => fakeEl(), querySelectorAll: () => [], closest: () => null, contains: () => false,
});
global.document = {
  addEventListener() {}, activeElement: null,
  body: { classList: { add() {}, remove() {}, toggle() {} } },
  createElement: fakeEl,
  getElementById: () => fakeEl(), querySelector: () => fakeEl(), querySelectorAll: () => [],
};
global.window = { addEventListener() {}, innerWidth: 1024, innerHeight: 768 };

/* kolejność jak w index.html (ui.js daje m.in. firstName i btn) */
const files = ['js/util.js', 'js/data.js', 'js/store.js', 'js/ui.js', 'js/dash-data.js'];
const bundle = files.map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n');

const tests = `
let __asserts = 0; const __failures = [];
function eq(actual, expected, name) { __asserts++; if (JSON.stringify(actual) !== JSON.stringify(expected)) __failures.push(name + ': oczekiwano ' + JSON.stringify(expected) + ', otrzymano ' + JSON.stringify(actual)); }
function ok(cond, name) { __asserts++; if (!cond) __failures.push(name); }
function throws(fn, name) { __asserts++; try { fn(); __failures.push(name + ': nie rzucono błędu'); } catch (e) { /* oczekiwany błąd */ } }
const freeze = () => { S = makeSeed(); S.meta.sim = { today: '2026-11-16' }; };

/* ---------- 1. recurNext: miesiąc z 31 dni nie zawija się do następnego ---------- */
eq(recurNext('2026-01-31', 'month'), '2026-02-28', 'recurNext: 31.01 + miesiąc = 28.02');
eq(recurNext('2026-01-31', 'quarter'), '2026-04-30', 'recurNext: 31.01 + kwartał = 30.04');
eq(recurNext('2026-03-31', 'month'), '2026-04-30', 'recurNext: 31.03 + miesiąc = 30.04');
eq(recurNext('2026-11-16', 'week'), '2026-11-23', 'recurNext: tydzień');
eq(recurNext('2026-11-16', 'fortnight'), '2026-11-30', 'recurNext: dwa tygodnie');
eq(recurNext('2026-11-16', 'bogus'), null, 'recurNext: nieznany interwał zwraca null');

/* ---------- 2. spawnNext: kolejne wystąpienie zadania cyklicznego ---------- */
freeze();
const cyc = addCard('l_todo', 'Zadanie cykliczne testowe', { due: '2026-10-16', series: { id: 's_test', every: 'month', label: 'co miesiąc', rolling: true } });
const beforeCyc = Object.keys(S.cards).length;
setStatus(cyc, 'l_done');
eq(cyc.spawned, true, 'spawnNext: oryginał oznaczony jako spawned');
eq(Object.keys(S.cards).length, beforeCyc + 1, 'spawnNext: powstało dokładnie jedno kolejne zadanie');
const nextCyc = Object.values(S.cards).find((c) => c.id !== cyc.id && c.title === cyc.title && c.listId === 'l_todo' && c.due === '2026-12-16');
ok(!!nextCyc, 'spawnNext: kolejne wystąpienie ma termin 2026-12-16 (pomija przeterminowany 16.11)');
ok(nextCyc && nextCyc.done === false && nextCyc.closedAt === null, 'spawnNext: kolejne wystąpienie jest otwarte');
const bad = addCard('l_todo', 'Zadanie z nieznanym interwałem', { due: '2026-10-16', series: { id: 's_bad', every: 'bogus', label: '?', rolling: true } });
const beforeBad = Object.keys(S.cards).length;
setStatus(bad, 'l_done');
eq(Object.keys(S.cards).length, beforeBad, 'spawnNext: nieznany interwał nie tworzy zadania i nie zawiesza karty');

/* ---------- 3. dashQuery: zadania bez terminu tylko w zakresie „all” ---------- */
freeze();
ui.dashRange = 'last30';
const q30a = dashQuery({ source: 'tasks', groupBy: 'status', measure: 'count' });
ui.dashRange = 'all';
const qAllA = dashQuery({ source: 'tasks', groupBy: 'status', measure: 'count' });
const noDue = addCard('l_todo', 'Zadanie testowe bez terminu');
ui.dashRange = 'last30';
const q30b = dashQuery({ source: 'tasks', groupBy: 'status', measure: 'count' });
ui.dashRange = 'all';
const qAllB = dashQuery({ source: 'tasks', groupBy: 'status', measure: 'count' });
eq(q30b.total, q30a.total, 'dashQuery: zadanie bez terminu nie wlicza się do zakresu last30');
eq(qAllB.total, qAllA.total + 1, 'dashQuery: zadanie bez terminu wlicza się do zakresu all');
ok(qAllB.cats.some((c) => c.label === 'Do zrobienia'), 'dashQuery: kategoria „Do zrobienia” istnieje');
ok(qAllB.total > 0 && qAllB.n === qAllB.total, 'dashQuery: total zgadza się z liczbą wierszy');

/* ---------- 4. dueState i riskLevel ---------- */
eq(dueState({ due: '2026-11-10', done: false }), 'overdue', 'dueState: termin 10.11 przy dacie panelu 16.11 to po terminie');
eq(dueState({ due: '2026-11-17', done: false }), 'soon', 'dueState: termin jutro to „wkrótce”');
eq(dueState({ due: '2026-11-20', done: false }), 'ok', 'dueState: termin za 4 dni to ok');
eq(dueState({ due: '2026-11-10', done: true }), 'done', 'dueState: zadanie zrobione nie jest po terminie');
eq(dueState({ due: null, done: false }), null, 'dueState: brak terminu to null');
eq(riskLevel(25), 'crit', 'riskLevel: 25 to krytyczny');
eq(riskLevel(15), 'crit', 'riskLevel: 15 to krytyczny');
eq(riskLevel(10), 'high', 'riskLevel: 10 to wysoki');
eq(riskLevel(5), 'mod', 'riskLevel: 5 to umiarkowany');
eq(riskLevel(4), 'low', 'riskLevel: 4 to niski');

/* ---------- 5. importJSON: wersja, hasła, niebezpieczne klucze ---------- */
freeze();
const exported = exportJSON();
const badVer = JSON.parse(exported); badVer.data.meta.seeded.v = 999;
throws(() => importJSON(JSON.stringify(badVer)), 'importJSON: odrzuca nieobsługiwaną wersję danych');
eq(S.meta.seeded.v, SEED_VERSION, 'importJSON: po odrzuconym imporcie dane zostają nienaruszone');
const withPw = JSON.parse(exported); withPw.data.meta.members.list[0].pw = { s: 'x', h: 'y', it: 5000 };
importJSON(JSON.stringify(withPw));
ok(!('pw' in S.meta.members.list[0]), 'importJSON: hasło nie przechodzi importem');
const withProto = JSON.parse(exported); withProto.data.cards.__proto__ = { polluted: true };
importJSON(JSON.stringify(withProto));
ok(!Object.prototype.hasOwnProperty.call(S.cards, '__proto__'), 'importJSON: klucz __proto__ jest usuwany');
ok({}.polluted === undefined, 'importJSON: prototyp nie jest zanieczyszczony');
eq(S.meta.seeded.v, SEED_VERSION, 'importJSON: poprawny import zachowuje wersję danych');

/* ---------- 6. Dane Etapu 4: wymagania MVP, decyzja, statusy etapów ---------- */
freeze();
eq(S.cards.c_e1.listId, 'l_done', 'Etap 4: karta c_e1 leży na liście Zrobione');
eq(S.cards.c_e2.listId, 'l_done', 'Etap 4: karta c_e2 leży na liście Zrobione');
eq(S.cards.c_e1.done, true, 'Etap 4: karta c_e1 jest oznaczona jako zakończona');
ok(Array.isArray((S.meta.requirements || {}).rows), 'Etap 4: meta.requirements istnieje');
eq(S.meta.requirements.rows.length, 8, 'Etap 4: jest 8 wymagań MVP');
eq(S.meta.requirements.rows.filter((r) => r.priority === 'Must').length, 5, 'Etap 4: 5 wymagań Must');
eq(S.meta.requirements.rows.filter((r) => r.priority === 'Should').length, 2, 'Etap 4: 2 wymagania Should');
eq(S.meta.requirements.rows.filter((r) => r.priority === 'Won’t').length, 1, 'Etap 4: 1 wymaganie Won’t');
S.meta.requirements.rows.forEach((r) => {
  ok(['Must', 'Should', 'Could', 'Won’t'].includes(r.priority), 'Etap 4: priorytet ' + r.id + ' to poprawna wartość MoSCoW');
  ok(typeof r.acceptance === 'string' && r.acceptance.length > 10, 'Etap 4: ' + r.id + ' ma kryteria akceptacji');
  ok(r.status === 'todo' || r.status === 'approved', 'Etap 4: ' + r.id + ' ma poprawny status');
});
ok(!!S.cards.c_mvp, 'Etap 4: karta c_mvp istnieje');
eq(S.cards.c_mvp.decision.status, 'pending', 'Etap 4: decyzja o zakresie MVP czeka na Szefa');
ok(/MVP/.test(S.cards.c_mvp.decision.question), 'Etap 4: pytanie decyzji dotyczy zakresu MVP');
ok((S.cards.c_mvp.desc || '').includes('Kryteria odbioru'), 'Etap 4: karta c_mvp zawiera kryteria odbioru');

globalThis.__MPZ_TESTS = { asserts: __asserts, failures: __failures };
if (__failures.length) throw new Error('Nie przeszło: ' + __failures.join(' | '));
`;

try {
  vm.runInThisContext(bundle + '\n;\n' + tests, { filename: 'panel-bundle+test.js' });
} catch (e) {
  const f = (globalThis.__MPZ_TESTS && globalThis.__MPZ_TESTS.failures) || [];
  console.error('FAIL: tools/test.js');
  if (f.length) f.forEach((x) => console.error('  - ' + x));
  else console.error('  ' + (e && e.stack ? e.stack : e));
  process.exit(1);
}
console.log(`OK: tools/test.js — ${globalThis.__MPZ_TESTS.asserts} asercji przeszło`);
process.exit(0);

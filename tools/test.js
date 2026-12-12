#!/usr/bin/env node
'use strict';
/* Menedżerski Panel Zarządzania — testy jednostkowe (Etapy 4–5), bez frameworka.
   Uruchomienie:  node tools/test.js          (kod 0 = wszystko przeszło)
   Testy są też uruchamiane razem z:  python3 tools/build.py --check

   Jak to działa: pliki panelu (util, data, store, ui, dash-data, overview,
   auth, sim, card) są wczytywane i wykonywane jako jeden skrypt — tak jak
   w dist/panel.html, gdzie build.py skleja je w jeden <script>. Przeglądarka
   nie jest potrzebna: localStorage i bieżący użytkownik (ui) są podstawione
   atrapami, a data panelu jest zamrożona na 2026-11-16 (S.meta.sim.today).
   Grupy: funkcjonalne (hasła, zadania cykliczne, decyzja MVP, załączniki),
   integracyjne (import/export, symulacja dni, dashboardy), bezpieczeństwa
   (import, eksport, XSS) oraz logika UI bez przeglądarki (dInRange,
   monthsBetween, dueState, riskLevel). Nie testujemy tu renderowania
   w przeglądarce (focus trap, fonty, modale, klikanie) ani testów
   użyteczności z prawdziwymi użytkownikami — to wymaga sprawdzenia na żywo. */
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
  innerHTML: '', textContent: '', value: '', style: {}, scrollTop: 0,
  classList: { add() {}, remove() {}, toggle() {} },
  appendChild() {}, remove() {}, setAttribute() {}, addEventListener() {}, focus() {}, blur() {},
  querySelector: () => fakeEl(), querySelectorAll: () => [], closest: () => null, contains: () => false,
  getClientRects: () => [], getBoundingClientRect: () => ({ left: 0, right: 0, top: 0, bottom: 0 }),
});
/* querySelector/getElementById zwracają ten sam element dla danego selektora,
   więc test może wpisać wartość w pole (np. #pw-new) i kod ją odczyta */
const elCache = new Map();
const elFor = (key) => { if (!elCache.has(key)) elCache.set(key, fakeEl()); return elCache.get(key); };
global.document = {
  addEventListener() {}, activeElement: null,
  body: { classList: { add() {}, remove() {}, toggle() {} } },
  createElement: fakeEl,
  getElementById: (id) => elFor('#' + id), querySelector: (sel) => elFor(sel), querySelectorAll: () => [],
};
global.window = { addEventListener() {}, innerWidth: 1024, innerHeight: 768 };

/* kolejność jak w index.html (ui.js daje m.in. firstName i btn;
   overview.js — taskStats/budgetInfo potrzebne symulacji, auth.js — hasła,
   sim.js — scenariusz dni, card.js — decyzje i załączniki) */
const files = ['js/util.js', 'js/data.js', 'js/store.js', 'js/ui.js', 'js/dash-data.js', 'js/overview.js', 'js/auth.js', 'js/sim.js', 'js/card.js', 'js/hr-data.js', 'js/rozwoj.js'];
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

/* ---------- 7. Funkcjonalne: hasła — hashowanie, legacy, hasło domyślne, lockout ---------- */
eq(MIN_PW, 8, 'auth: minimalna długość hasła to 8 znaków');
eq(PW_ITERS, 5000, 'auth: hashowanie iterowane 5000 razy');
const rec = makePw('Sekretne123');
eq(rec.it, 5000, 'auth: makePw zapisuje liczbę iteracji');
ok(rec.s && rec.s.length >= 16, 'auth: makePw generuje sól');
eq(rec.h.length, 64, 'auth: skrót SHA-256 ma 64 znaki hex');
eq(hashPw(rec.s, 'Sekretne123', rec.it), rec.h, 'auth: hashPw odtwarza zapisany skrót');
ok(hashPw(rec.s, 'ZleHaslo', rec.it) !== rec.h, 'auth: błędne hasło daje inny skrót');
freeze();
storePw('m_kw', makePw('NoweHaslo123'));
ok(verifyPw('m_kw', 'NoweHaslo123'), 'auth: weryfikacja świeżo ustawionego hasła');
ok(!verifyPw('m_kw', 'nowehaslo123'), 'auth: hasło rozróżnia wielkość liter');
storePw('m_kw', { s: 'sol123', h: sha256('sol123' + 'legacyPw') }); // legacy: jednokrotny SHA-256, bez pola it
ok(verifyPw('m_kw', 'legacyPw'), 'auth: rekord legacy (bez it) nadal weryfikowany jednokrotnym SHA-256');
ok(!verifyPw('m_kw', 'inneHaslo'), 'auth: rekord legacy odrzuca błędne hasło');
storePw('m_kw', null); // brak własnego hasła = hasło domyślne
ok(usesDefaultPw('m_kw'), 'auth: osoba bez własnego hasła używa hasła domyślnego');
ok(verifyPw('m_kw', '1234'), 'auth: hasło domyślne to 1234');
ok(!verifyPw('m_kw', '0000'), 'auth: hasło domyślne odrzuca inne wartości');
clearLoginFail('m_ml');
for (let i = 0; i < 4; i++) recordLoginFail('m_ml');
eq(loginFailState('m_ml').fails, 4, 'auth: po 4 błędach licznik pokazuje 4, blokady jeszcze nie ma');
eq(loginFailState('m_ml').until, 0, 'auth: po 4 błędach nie ma jeszcze blokady');
const locked = recordLoginFail('m_ml');
ok(locked.until > Date.now(), 'auth: 5. błąd blokuje osobę na 30 s');
eq(loginFailState('m_ml').fails, 0, 'auth: po przekroczeniu progu licznik błędów się zeruje');
eq(loginFailState('m_kw').until, 0, 'auth: blokada jednej osoby nie dotyczy innej osoby');
clearLoginFail('m_ml');
eq(loginFailState('m_ml').until, 0, 'auth: clearLoginFail usuwa blokadę');

/* ---------- 8. Funkcjonalne: zmiana hasła (pwSave) ---------- */
freeze();
ui.auth = 'm_kw';
storePw('m_kw', makePw('StareHaslo1'));
document.querySelector('#pw-old').value = 'StareHaslo1';
document.querySelector('#pw-new').value = 'NoweHaslo123';
document.querySelector('#pw-new2').value = 'NoweHaslo123';
pwSave();
ok(verifyPw('m_kw', 'NoweHaslo123'), 'auth: pwSave zmienia hasło na nowe');
ok(!verifyPw('m_kw', 'StareHaslo1'), 'auth: po zmianie stare hasło przestaje działać');
freeze();
ui.auth = 'm_kw';
storePw('m_kw', makePw('StareHaslo1'));
document.querySelector('#pw-old').value = 'ZleStare';
document.querySelector('#pw-new').value = 'NoweHaslo123';
document.querySelector('#pw-new2').value = 'NoweHaslo123';
document.querySelector('#pw-err').textContent = '';
pwSave();
ok(verifyPw('m_kw', 'StareHaslo1'), 'auth: pwSave z błędnym obecnym hasłem nie zmienia hasła');
ok(document.querySelector('#pw-err').textContent.length > 0, 'auth: pwSave z błędnym hasłem pokazuje komunikat');
document.querySelector('#pw-old').value = 'StareHaslo1';
document.querySelector('#pw-new').value = 'krotkie';
document.querySelector('#pw-new2').value = 'krotkie';
pwSave();
ok(verifyPw('m_kw', 'StareHaslo1'), 'auth: pwSave odrzuca nowe hasło krótsze niż 8 znaków');
document.querySelector('#pw-new').value = 'NoweHaslo123';
document.querySelector('#pw-new2').value = 'InneHaslo123';
pwSave();
ok(verifyPw('m_kw', 'StareHaslo1'), 'auth: pwSave odrzuca niezgodne powtórzenie nowego hasła');

/* ---------- 9. Funkcjonalne: recurNext — przypadki brzegowe, rok przestępny ---------- */
eq(recurNext('2024-02-29', 'month'), '2024-03-29', 'recurNext: 29.02.2024 (przestępny) + miesiąc = 29.03');
eq(recurNext('2024-01-31', 'month'), '2024-02-29', 'recurNext: 31.01.2024 + miesiąc = 29.02 (rok przestępny)');
eq(recurNext('2023-01-31', 'month'), '2023-02-28', 'recurNext: 31.01.2023 + miesiąc = 28.02 (rok nieprzestępny)');
eq(recurNext('2024-02-29', 'quarter'), '2024-05-29', 'recurNext: 29.02.2024 + kwartał = 29.05');
eq(recurNext('2026-04-30', 'month'), '2026-05-30', 'recurNext: 30.04 + miesiąc = 30.05');
eq(recurNext('2026-12-31', 'month'), '2027-01-31', 'recurNext: 31.12 + miesiąc przechodzi na nowy rok');
eq(recurNext('2026-12-31', 'quarter'), '2027-03-31', 'recurNext: 31.12 + kwartał = 31.03 następnego roku');
eq(recurNext('2026-02-28', 'month'), '2026-03-28', 'recurNext: 28.02 + miesiąc = 28.03');
/* cofnięcie ukończenia zadania cyklicznego pozwala mu powstać ponownie */
freeze();
const cyc2 = addCard('l_todo', 'Zadanie cykliczne do cofnięcia', { due: '2026-10-16', series: { id: 's_undo', every: 'month', label: 'co miesiąc', rolling: true } });
const baseCount = Object.keys(S.cards).length;
setStatus(cyc2, 'l_done');
eq(Object.keys(S.cards).length, baseCount + 1, 'spawnNext: po ukończeniu powstało kolejne wystąpienie');
eq(cyc2.spawned, true, 'spawnNext: oryginał oznaczony jako spawned');
setStatus(cyc2, 'l_todo');
eq(cyc2.spawned, false, 'spawnNext: cofnięcie ukończenia resetuje spawned');
eq(cyc2.done, false, 'spawnNext: cofnięcie ukończenia otwiera zadanie');
setStatus(cyc2, 'l_done');
eq(Object.keys(S.cards).length, baseCount + 2, 'spawnNext: ponowne ukończenie tworzy kolejne wystąpienie');

/* ---------- 10. Funkcjonalne: decyzja MVP c_mvp (A['dc-resolve']) ---------- */
freeze();
ui.me = 'boss';
const pendBefore = decisionsPending().length;
A['dc-resolve']({ dataset: { id: 'c_mvp', r: 'approved' } });
eq(S.cards.c_mvp.decision.status, 'approved', 'decyzja MVP: zatwierdzenie zmienia status decyzji');
ok(S.meta.requirements.rows.every((r) => r.status === 'approved'), 'decyzja MVP: zatwierdzenie ustawia wszystkie wymagania na approved');
eq(decisionsPending().length, pendBefore - 1, 'decyzja MVP: po zatwierdzeniu jest o jedną oczekującą decyzję mniej');
freeze();
ui.me = 'boss';
document.querySelector('#dc-note-c_mvp').value = '';
A['dc-resolve']({ dataset: { id: 'c_mvp', r: 'changes' } });
eq(S.cards.c_mvp.decision.status, 'pending', 'decyzja MVP: zwrot z uwagami bez uzasadnienia nie rozstrzyga decyzji');
ok(S.meta.requirements.rows.every((r) => r.status === 'todo'), 'decyzja MVP: nierozstrzygnięta decyzja nie zmienia wymagań');
freeze();
ui.me = 'boss';
document.querySelector('#dc-note-c_mvp').value = 'Za wąski zakres';
A['dc-resolve']({ dataset: { id: 'c_mvp', r: 'rejected' } });
eq(S.cards.c_mvp.decision.status, 'rejected', 'decyzja MVP: odrzucenie z uzasadnieniem zmienia status decyzji');
eq(S.cards.c_mvp.decision.note, 'Za wąski zakres', 'decyzja MVP: uzasadnienie odrzucenia jest zapisywane');
ok(S.meta.requirements.rows.every((r) => r.status === 'todo'), 'decyzja MVP: odrzucenie wraca wymagania do „Do zatwierdzenia”');

/* ---------- 11. Funkcjonalne: załączniki — „brak pliku” i XSS w nazwie ---------- */
freeze();
ui.cardId = 'c_koszt';
const kosztHtml = cardModalHTML();
ok(kosztHtml.includes('Kosztorys projektu.xlsx'), 'załącznik: nazwa załącznika bez pliku jest widoczna');
ok(kosztHtml.includes('brak pliku'), 'załącznik: załącznik bez adresu oznaczony „brak pliku”');
ok(!kosztHtml.includes('<a href'), 'załącznik: załącznik bez adresu nie jest martwym linkiem');
const withUrl = addCard('l_todo', 'Karta testowa z załącznikiem', { attachments: [{ id: 'a_t1', name: 'Dokument.pdf', url: 'https://example.com/d.pdf' }] });
ui.cardId = withUrl.id;
const urlHtml = cardModalHTML();
ok(urlHtml.includes('<a href="https://example.com/d.pdf"'), 'załącznik: załącznik z adresem jest linkiem');
ok(!urlHtml.includes('brak pliku'), 'załącznik: załącznik z adresem nie ma oznaczenia „brak pliku”');
const xssCard = addCard('l_todo', 'Karta testowa XSS', { attachments: [{ id: 'a_t2', name: '<img src=x onerror=alert(1)>', url: '' }] });
ui.cardId = xssCard.id;
const xssHtml = cardModalHTML();
ok(xssHtml.includes('&lt;img'), 'załącznik: nazwa załącznika jest escapowana');
ok(!xssHtml.includes('<img src=x'), 'załącznik: nazwa załącznika nie wstrzykuje HTML');

/* ---------- 12. Bezpieczeństwo: XSS — esc, avatar, labelBar, rich ---------- */
eq(esc('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;', 'XSS: esc escapuje < > "');
eq(esc("a'b & c"), 'a&#39;b &amp; c', "XSS: esc escapuje ' oraz &");
eq(esc(null), '', 'XSS: esc(null) to pusty tekst');
freeze();
const m0 = S.meta.members.list[0];
m0.color = 'red" onmouseover="alert(1)';
m0.name = '<script>alert(1)</script>';
const avHtml = avatar(m0.id);
ok(!avHtml.includes('onmouseover="alert'), 'XSS: avatar nie wstrzykuje atrybutu z koloru');
ok(avHtml.includes('&quot;'), 'XSS: cudzysłów w kolorze avatara jest escapowany');
ok(avHtml.includes('&lt;script&gt;'), 'XSS: nazwa osoby w avatarze jest escapowana');
ok(!avHtml.includes('<script>alert'), 'XSS: avatar nie zawiera surowego <script>');
const lbHtml = labelBar({ color: 'red"><svg onload=alert(1)>', name: '<b>X</b>' }, true);
ok(!lbHtml.includes('<svg') && !lbHtml.includes('<b>X</b>'), 'XSS: labelBar nie wstrzykuje HTML z koloru ani nazwy');
ok(lbHtml.includes('&lt;b&gt;X&lt;/b&gt;'), 'XSS: labelBar escapuje nazwę etykiety');
ok(!rich('<script>alert(1)</script>').includes('<script>'), 'XSS: rich() escapuje wstawiony skrypt');
ok(rich('**pogrubienie**').includes('<strong>pogrubienie</strong>'), 'rich: **tekst** staje się <strong>');

/* ---------- 13. Integracyjne: importJSON → exportJSON (round-trip) ---------- */
freeze();
const before = JSON.parse(exportJSON());
ok(!('auth' in before.data.meta), 'eksport: eksport nie zawiera meta.auth');
ok(!before.data.meta.members.list.some((m) => 'pw' in m), 'eksport: eksport nie zawiera haseł członków');
importJSON(exportJSON());
const after = JSON.parse(exportJSON());
eq(after.data, before.data, 'round-trip: eksport po imporcie jest identyczny z eksportem przed importem');
throws(() => importJSON('to nie jest JSON'), 'importJSON: odrzuca tekst, który nie jest JSON-em');
const withAuth = JSON.parse(exportJSON()); withAuth.data.meta.auth = { boss: { s: 'x', h: 'y', it: 5000 } };
importJSON(JSON.stringify(withAuth));
ok(!('auth' in S.meta), 'importJSON: meta.auth z pliku nie przechodzi importem');
const withCtor = JSON.parse(exportJSON()); withCtor.data.cards.constructor = { polluted: true };
importJSON(JSON.stringify(withCtor));
ok(!Object.prototype.hasOwnProperty.call(S.cards, 'constructor'), 'importJSON: klucz constructor jest usuwany');
ok({}.polluted === undefined, 'importJSON: prototyp nie jest zanieczyszczony przez constructor');

/* ---------- 14. Integracyjne: symulacja dni — simGoTo i simRestoreMeetings ---------- */
freeze();
ok(S.meetings.mt_1116.status === 'planned', 'sim: spotkanie 16.11 jest zaplanowane przed scenariuszem');
ok(simSay('c_dino', 'm_tz', 'Komentarz testowy symulacji'), 'sim: simSay dopisuje komentarz po raz pierwszy');
ok(!simSay('c_dino', 'm_tz', 'Komentarz testowy symulacji'), 'sim: simSay nie duplikuje tego samego komentarza');
eq(S.cards.c_dino.comments.filter((x) => x.text === 'Komentarz testowy symulacji').length, 1, 'sim: komentarz scenariusza występuje dokładnie raz');
ok(simExpense('Testowy wydatek', 100), 'sim: simExpense dopisuje wydatek po raz pierwszy');
ok(!simExpense('Testowy wydatek', 100), 'sim: simExpense nie duplikuje tego samego wydatku tego samego dnia');
ok(simExpense('Testowy wydatek', 200), 'sim: wydatek o innej kwocie to inny wydatek');
eq(simMeeting('mt_1117', [{ id: 'it_t1', text: 'Ustalenie testowe', owner: 'm_kw', due: '2026-11-20' }]), 1, 'sim: simMeeting dodaje ustalenie');
eq(simMeeting('mt_1117', [{ id: 'it_t1', text: 'Ustalenie testowe', owner: 'm_kw', due: '2026-11-20' }]), 0, 'sim: simMeeting nie duplikuje ustalenia o tym samym id');
eq(S.meetings.mt_1117.status, 'done', 'sim: spotkanie z ustaleniami jest oznaczone jako odbyte');
eq(S.meetings.mt_1117.autoDone, false, 'sim: spotkanie z ustaleniami nie jest auto-oznaczone');
freeze();
simGoTo('2026-11-19');
eq(S.meetings.mt_1116.status, 'done', 'sim: przejście na 19.11 oznacza spotkanie z 16.11 jako odbyte');
eq(S.meetings.mt_1116.autoDone, true, 'sim: spotkanie bez scenariusza jest auto-oznaczone');
eq(S.meetings.mt_1119b.status, 'done', 'sim: przejście na 19.11 oznacza warsztat z 19.11 jako odbyty');
eq(S.meetings.mt_1119b.autoDone, true, 'sim: warsztat bez scenariusza jest auto-oznaczony');
eq(S.meetings.mt_1119.autoDone, false, 'sim: odprawa ze scenariuszem nie jest auto-oznaczona');
simGoTo('2026-11-17');
eq(S.meetings.mt_1119b.status, 'planned', 'sim: cofnięcie daty do 17.11 przywraca warsztat z 19.11 do „zaplanowane”');
eq(S.meetings.mt_1119b.autoDone, undefined, 'sim: przywrócone spotkanie nie ma już flagi autoDone');
eq(S.meetings.mt_1116.status, 'done', 'sim: cofnięcie daty nie przywraca spotkania z 16.11 (data nie późniejsza niż 17.11)');
eq(S.meetings.mt_1119.status, 'done', 'sim: cofnięcie daty nie przywraca spotkania ze scenariuszem');

/* ---------- 15. Integracyjne: dashboardy na danych demo ---------- */
freeze();
ui.me = 'boss'; ui.dashPerson = ''; ui.dashRange = 'all';
const qTasks = dashQuery({ source: 'tasks', groupBy: 'status', measure: 'count' });
ok(qTasks.total > 0, 'dashQuery: zadania demo mają łączną liczbę większą od zera');
eq(qTasks.total, qTasks.n, 'dashQuery: total zadań zgadza się z liczbą wierszy');
ok(qTasks.cats.length > 0, 'dashQuery: zapytanie o zadania zwraca kategorie statusów');
const qMeet = dashQuery({ source: 'meetings', groupBy: 'type', measure: 'hours' });
ok(qMeet.total > 0, 'dashQuery: spotkania demo mają łączny czas większy od zera');
ok(qMeet.cats.some((c) => c.label), 'dashQuery: zapytanie o spotkania zwraca kategorie rodzajów');
const qRisks = dashQuery({ source: 'risks', groupBy: 'level', measure: 'count' });
eq(qRisks.total, 12, 'dashQuery: w danych demo jest 12 ryzyk (8 otwartych i 4 zamknięte)');
eq(qRisks.n, 12, 'dashQuery: zapytanie o ryzyka zwraca 12 wierszy');
const qRisksSt = dashQuery({ source: 'risks', groupBy: 'status', measure: 'count' });
const iOpen = qRisksSt.cats.findIndex((c) => c.key === 'Otwarte');
const iClosed = qRisksSt.cats.findIndex((c) => c.key === 'Zamknięte');
eq(qRisksSt.series[0].values[iOpen], 8, 'dashQuery: 8 ryzyk jest otwartych');
eq(qRisksSt.series[0].values[iClosed], 4, 'dashQuery: 4 ryzyka są zamknięte');
const qUnknown = dashQuery({ source: 'nieistnieje', groupBy: 'status', measure: 'count' });
ok(qUnknown.empty === true && qUnknown.total === 0, 'dashQuery: nieznane źródło zwraca pusty wynik');
ui.me = 'm_kw';
const qLocked = dashQuery({ source: 'expenses', groupBy: 'category', measure: 'amount' });
ok(qLocked.locked === true, 'dashQuery: wydatki są zablokowane dla osoby z zespołu (tylko Szef)');
ui.me = 'boss';
const qExp = dashQuery({ source: 'expenses', groupBy: 'category', measure: 'amount' });
ok(qExp.total > 0, 'dashQuery: wydatki demo mają łączną kwotę większą od zera');
const dmOverdue = dashMetric('overdue');
ok(typeof dmOverdue.value === 'number' && dmOverdue.value >= 0, 'dashMetric: metryka „po terminie” zwraca liczbę nieujemną');
const dmDone = dashMetric('done_pct');
ok(typeof dmDone.value === 'number' && dmDone.value >= 0 && dmDone.value <= 100, 'dashMetric: metryka „zadania zakończone %” jest w przedziale 0–100');

/* ---------- 16. Logika UI bez przeglądarki: dInRange, monthsBetween, monthBuckets, dueState ---------- */
eq(dInRange(null, ['0000-00-00', '9999-12-31']), true, 'dInRange: wiersz bez daty należy do zakresu „all”');
eq(dInRange(null, ['2026-10-18', '2026-11-16']), false, 'dInRange: wiersz bez daty nie należy do zakresu last30');
eq(dInRange('2026-10-17', ['2026-10-18', '2026-11-16']), false, 'dInRange: data przed zakresem nie należy do zakresu');
eq(dInRange('2026-10-18', ['2026-10-18', '2026-11-16']), true, 'dInRange: początek zakresu należy do zakresu');
eq(dInRange('2026-11-16', ['2026-10-18', '2026-11-16']), true, 'dInRange: koniec zakresu należy do zakresu');
eq(monthsBetween('2026-11', '2027-02'), ['2026-11', '2026-12', '2027-01', '2027-02'], 'monthsBetween: miesiące od listopada do lutego');
eq(monthsBetween('2026-12', '2027-01'), ['2026-12', '2027-01'], 'monthsBetween: przełom roku');
eq(monthsBetween('2026-11', '2026-11'), ['2026-11'], 'monthsBetween: jeden miesiąc');
eq(monthBuckets(3, '2026-11'), ['2026-09', '2026-10', '2026-11'], 'monthBuckets: 3 miesiące do listopada');
eq(monthBuckets(2, '2027-01'), ['2026-12', '2027-01'], 'monthBuckets: 2 miesiące do stycznia przechodzą przez rok');
eq(dueState({ due: '2026-11-16', done: false }), 'soon', 'dueState: termin dziś to „wkrótce”');
eq(dueState({ due: '2026-11-15', done: false }), 'overdue', 'dueState: termin wczoraj to po terminie');

/* ---------- 17. Etap 6: regresja, lejek, ocena 360°, drzewo decyzyjne, CSV ---------- */
const regProsta = rozRegresja([0, 1, 2, 3], [10, 20, 30, 40]);
eq(regProsta.a, 10, 'rozRegresja: nachylenie prostej y=10x+10 to 10');
eq(regProsta.b, 10, 'rozRegresja: wyraz wolny prostej y=10x+10 to 10');
eq(regProsta.r2, 1, 'rozRegresja: idealna prosta ma R2 = 1');
eq(rozPrognoza(regProsta, 4), 50, 'rozPrognoza: prognoza dla x=4 to 50');
const regPlaska = rozRegresja([0, 1, 2], [5, 5, 5]);
eq(regPlaska.a, 0, 'rozRegresja: stałe y daje nachylenie 0');
eq(rozPrognoza(regPlaska, 10), 5, 'rozPrognoza: stały trend prognozuje tę samą wartość');
eq(rozRegresja([], []).n, 0, 'rozRegresja: pusty zbiór nie wybucha');
const regGa = rozRegresja(ROZ_GA.map((_, i) => i), ROZ_GA.map((r) => r.sesje));
ok(regGa.a > 300 && regGa.a < 450, 'rozRegresja: trend sesji demo rośnie o ok. 370/mies.');
ok(regGa.r2 > 0.85, 'rozRegresja: trend sesji demo ma wysokie R2');
ok(rozPrognoza(regGa, 12) > ROZ_GA[11].sesje, 'rozPrognoza: prognoza na 2027-01 jest wyższa niż grudzień 2026');
eq(ROZ_GA.length, 12, 'Etap 6: zbiór GA demo ma 12 miesięcy');
eq(sum(ROZ_KANALY, (k) => k.sesje), sum(ROZ_GA, (r) => r.sesje), 'Etap 6: suma sesji kanałów zgadza się z sumą miesięczną');
eq(sum(ROZ_KANALY, (k) => k.konwersje), sum(ROZ_GA, (r) => r.konwersje), 'Etap 6: suma konwersji kanałów zgadza się z sumą miesięczną');
const lejek = rozKonwersja(ROZ_LEJEK);
eq(lejek[0].zPoprzedniego, 100, 'rozKonwersja: pierwszy etap to 100% z poprzedniego');
eq(Math.round(lejek[1].zPoprzedniego), 53, 'rozKonwersja: selekcja CV przepuszcza ok. 53% aplikacji');
eq(Math.round(lejek[lejek.length - 1].odPoczatku), 4, 'rozKonwersja: zatrudnienie to ok. 4% aplikacji');
ok(lejek.every((e, i) => i === 0 || e.liczba <= lejek[i - 1].liczba), 'rozKonwersja: lejek jest malejący');
eq(rozKonwersja([]).length, 0, 'rozKonwersja: pusty lejek zwraca pustą listę');
const oc360 = rozOcena360([{ nazwa: 'X', samo: 5, przelozony: 3, zespol: 4 }]);
eq(oc360[0].inni, 3.5, 'rozOcena360: średnia innych to (przełożony + zespół) / 2');
eq(oc360[0].luka, 1.5, 'rozOcena360: luka to samoocena minus średnia innych');
const sr360 = rozSrednia360(ROZ_360);
ok(sr360.inni > 3.5 && sr360.inni < 4.5, 'rozSrednia360: średnia innych w demo jest w skali 1–5');
ok(sr360.luka > 0, 'rozSrednia360: samoocena demo jest wyższa niż ocena innych');
eq(rozSrednia360([]).inni, 0, 'rozSrednia360: brak kompetencji zwraca zera');
eq(rozDrzewoKlasyfikuj({ wspKonwersji: 0.067, kosztNaKonwersje: 1.77, sesje: 1125 }).klasa, 'Wysoka jakość — skalować', 'drzewo: polecenia klasyfikowane jako wysoka jakość');
eq(rozDrzewoKlasyfikuj({ wspKonwersji: 0.032, kosztNaKonwersje: 26, sesje: 3290 }).klasa, 'Niska jakość — ograniczyć budżet', 'drzewo: kanał płatny klasyfikowany jako niska jakość');
eq(rozDrzewoKlasyfikuj({ wspKonwersji: 0.043, kosztNaKonwersje: 0, sesje: 5312 }).klasa, 'Stabilny wolumen — optymalizować', 'drzewo: organiczne to stabilny wolumen');
eq(rozDrzewoKlasyfikuj({ wspKonwersji: 0.055, kosztNaKonwersje: 9, sesje: 2240 }).klasa, 'Dobra jakość — pilnować kosztu', 'drzewo: wysoka konwersja przy wyższym koszcie pilnuje kosztu');
eq(rozDrzewoKlasyfikuj({ wspKonwersji: 0.045, kosztNaKonwersje: 0, sesje: 900 }).klasa, 'Mała skala — testować wzrost', 'drzewo: dobra konwersja przy małej skali testuje wzrost');
eq(rozDrzewoKlasyfikuj({ wspKonwersji: 0.02, kosztNaKonwersje: 3, sesje: 5000 }).klasa, 'Słaba konwersja — poprawić ofertę', 'drzewo: słaba konwersja przy niskim koszcie poprawia ofertę');
ok(rozDrzewoKlasyfikuj({ wspKonwersji: 0.067, kosztNaKonwersje: 1.77, sesje: 1125 }).sciezka.length >= 2, 'drzewo: klasyfikacja zwraca ścieżkę reguł');
eq(rozCsv([{ a: 1, b: 'x;y' }], ['a', 'b']), 'a;b\\n1;"x;y"', 'rozCsv: separator średnik i cudzysłów przy średniku w wartości');
eq(ROZ_KOTTER.length, 8, 'Etap 6: model Kottera ma 8 kroków');
ok(ROZ_KOTTER.every((k) => k.postep >= 0 && k.postep <= 100 && k.wlasciciel && k.komunikacja), 'Etap 6: każdy krok Kottera ma postęp, właściciela i komunikację');
eq(ROZ_TALENTY.length, 5, 'Etap 6: macierz talentów obejmuje 5 osób fikcyjnego zespołu');
freeze();
ok(ROZ_TALENTY.every((t) => !!memberById(t.id)), 'Etap 6: talenty odnoszą się do istniejących osób zespołu');
ok(renderRekrutacjaView().includes('Lejek rekrutacyjny'), 'Etap 6: widok rekrutacji renderuje lejek');
ok(renderAnalizaDanychView().includes('Drzewo decyzyjne'), 'Etap 6: widok analizy renderuje drzewo decyzyjne');
ok(renderZmianaView().includes('Model Kottera'), 'Etap 6: widok zmiany renderuje model Kottera');
ok(!renderRekrutacjaView().includes('<script'), 'Etap 6: widok rekrutacji nie wstrzykuje skryptów');


/* ---------- 18. Etap 7: moduł HRM demo (ATS, 360°, e-teczki, szablony) ---------- */
freeze();
const hrm = ensureHrm();
ok(!!hrm && Array.isArray(hrm.kandydaci) && hrm.kandydaci.length >= 8, 'HRM: ensureHrm tworzy bazę kandydatów demo');
eq(ensureHrm(), hrm, 'HRM: ensureHrm jest idempotentne (nie nadpisuje danych)');
const licznikiHrm = hrmLicznikiEtapow(hrm.kandydaci);
eq(sum(Object.values(licznikiHrm)), hrm.kandydaci.length, 'HRM: liczniki etapów sumują się do liczby kandydatów');
ok(HRM_ETAPY.every((e) => licznikiHrm[e] !== undefined), 'HRM: licznik istnieje dla każdego etapu lejka i odrzuconych');
eq(hrmPrzesunEtap({ etap: 'Aplikacje', rodo: true }, 1).etap, 'Selekcja CV', 'HRM: przesunięcie dalej idzie na kolejny etap lejka');
eq(hrmPrzesunEtap({ etap: 'Selekcja CV', rodo: true }, -1).etap, 'Aplikacje', 'HRM: cofnięcie wraca na poprzedni etap');
ok(!hrmPrzesunEtap({ etap: 'Aplikacje', rodo: false }, 1).ok, 'HRM: kandydat bez zgody RODO nie przechodzi dalej');
ok(hrmPrzesunEtap({ etap: 'Aplikacje', rodo: false }, 1).powod.includes('RODO'), 'HRM: blokada bez RODO ma czytelny powód');
ok(!hrmPrzesunEtap({ etap: 'Odrzucony', rodo: true }, 1).ok, 'HRM: odrzucony kandydat nie przechodzi dalej');
const aggKw = hrmAgreguj360(hrm.ankieta360, 'm_kw');
ok(aggKw.liczba >= 3 && aggKw.widoczne, 'HRM 360: osoba demo ma co najmniej 3 odpowiedzi i widoczne wyniki');
ok(aggKw.ogolna >= 1 && aggKw.ogolna <= 5, 'HRM 360: średnia ogólna mieści się w skali 1–5');
const aggTz = hrmAgreguj360(hrm.ankieta360, 'm_tz');
ok(aggTz.liczba < HRM_PROG_360 && !aggTz.widoczne, 'HRM 360: poniżej progu 3 odpowiedzi wyniki są ukryte');
eq(hrmAgreguj360([], 'm_kw').liczba, 0, 'HRM 360: brak odpowiedzi daje zero, bez błędu');
ok(hrm.ankieta360.every((o) => !('autor' in o) && !('by' in o) && !('who' in o)), 'HRM 360: odpowiedzi zapisane bez autora');
const kompKw = hrmKompletnoscEteczki(hrm.eteczki.m_kw);
eq(kompKw.procent, 100, 'HRM e-teczka: kompletna teczka to 100%');
ok(hrmKompletnoscEteczki(hrm.eteczki.m_nd).procent < 100, 'HRM e-teczka: braki obniżają kompletność');
eq(hrmKompletnoscEteczki({}).procent, 0, 'HRM e-teczka: pusta teczka to 0%');
const szablonZap = hrmSzablonWiadomosci('zaproszenie', { imieNazwisko: 'Anna Przykładowa', stanowisko: 'Audytor terenowy', region: 'Śląsk' });
ok(szablonZap.includes('Anna') && szablonZap.includes('Śląsk') && szablonZap.includes('rozmowę'), 'HRM szablon: zaproszenie zawiera imię, region i rozmowę');
ok(hrmSzablonWiadomosci('odmowa', { imieNazwisko: 'Piotr Testowy' }).includes('Piotr'), 'HRM szablon: odmowa personalizuje imię');
ok(hrmSzablonWiadomosci('oferta', null).includes('ofertę'), 'HRM szablon: oferta działa bez kandydata');
const htmlHrm = renderRekrutacjaView();
ok(htmlHrm.includes('Baza kandydatów (ATS demo)'), 'HRM: widok renderuje bazę kandydatów');
ok(htmlHrm.includes('Anonimowa ankieta 360°'), 'HRM: widok renderuje ankietę 360°');
ok(htmlHrm.includes('E-teczki pracowników'), 'HRM: widok renderuje e-teczki');
ok(htmlHrm.includes('Umowy i kadry-płace'), 'HRM: widok renderuje umowy i kadry-płace');
ok(htmlHrm.includes('Komunikacja rekrutacyjna'), 'HRM: widok renderuje komunikację rekrutacyjną');
ok(htmlHrm.includes('brak zgody RODO'), 'HRM: kandydat bez RODO jest oznaczony ostrzegawczo');
hrm.kandydaci.unshift({ id: 'hk_xss', imieNazwisko: '<script>alert(1)</' + 'script>', stanowisko: '<b>X</b>', region: 'Śląsk', etap: 'Aplikacje', ocena: 3, zrodlo: 'Test', rodo: true, data: '2026-12-12' });
const htmlXss = renderRekrutacjaView();
ok(!htmlXss.includes('<script>alert(1)'), 'HRM XSS: nazwisko kandydata z formularza jest escapowane');
ok(htmlXss.includes('&lt;script&gt;alert(1)'), 'HRM XSS: escapowane nazwisko jest widoczne jako tekst');
const eksportHrm = exportJSON();
ok(eksportHrm.includes('Baza kandydatów') === false && eksportHrm.includes('kandydaci'), 'HRM: dane HRM przechodzą eksport JSON');
ok(!eksportHrm.includes('"pw"') && !eksportHrm.includes('"auth"'), 'HRM: eksport nadal nie zawiera haseł ani auth');
importJSON(eksportHrm);
ok(!!S.meta.hrm && Array.isArray(S.meta.hrm.kandydaci), 'HRM: import JSON zachowuje dane HRM');
freeze();
delete S.meta.hrm;
ok(!!ensureHrm() && S.meta.hrm.kandydaci.length >= 8, 'HRM: stare dane bez meta.hrm dostają moduł leniwie, bez zmiany SEED_VERSION');
eq(S.meta.seeded.v, SEED_VERSION, 'HRM: leniwa inicjalizacja nie zmienia wersji danych');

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

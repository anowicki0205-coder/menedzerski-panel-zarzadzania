'use strict';
/* Menedżerski Panel Zarządzania — start aplikacji, menu boczne, nagłówek strony, routing, tryb wspólny */

const NAV_BOSS = [
  { group: 'Zarządzanie', items: ['overview', 'decisions', 'tasks', 'team', 'schedule', 'zmiana'] },
  { group: 'Kontrola', items: ['risks', 'budget', 'scorecard', 'report'] },
  { group: 'Kadry', items: ['hr', 'rekrutacja'] },
  { group: 'Analiza i plan', items: ['dashboards', 'analizaDanych', 'history', 'strategy', 'plan', 'project'] },
];
const NAV_ME = [
  { group: 'Moja praca', items: ['overview', 'tasks', 'schedule', 'dashboards'] },
  { group: 'Kadry', items: ['hr'] },
  { group: 'Projekt', items: ['project'] },
];
const navFor = () => (isBoss() ? NAV_BOSS : NAV_ME);
const allowedViews = () => navFor().flatMap((g) => g.items);
const VIEWS = {
  overview: { hash: 'przeglad', label: 'Przegląd', icon: 'gauge', title: 'Przegląd projektu', sub: () => `Stan na ${fmtLong(todayStr())}`, render: () => renderOverviewView() },
  decisions: { hash: 'decyzje', label: 'Do decyzji', icon: 'gavel', title: 'Do decyzji', sub: () => 'Prośby zespołu o zatwierdzenie i sygnały, które wymagają Twojej uwagi', render: () => renderDecisionsView() },
  tasks: { hash: 'zadania', label: 'Zadania', icon: 'table', title: 'Zadania', sub: () => 'Wszystkie zadania projektu: status, odpowiedzialni, terminy i postęp', render: () => renderTasksView() },
  team: { hash: 'zespol', label: 'Zespół', icon: 'users', title: 'Zespół', sub: () => 'Obciążenie i odpowiedzialność osób w projekcie', render: () => renderTeamView() },
  schedule: { hash: 'harmonogram', label: 'Harmonogram', icon: 'calendar', title: 'Harmonogram i spotkania', sub: () => 'Terminy, spotkania, sale i ustalenia zamieniane w zadania', render: () => renderPlannerView() },
  risks: { hash: 'ryzyka', label: 'Ryzyka', icon: 'shield', title: 'Rejestr ryzyk', sub: () => 'Ocena = prawdopodobieństwo × wpływ, skala 1–5', render: () => renderRisksView() },
  budget: { hash: 'budzet', label: 'Budżet', icon: 'coin', title: 'Budżet', sub: () => 'Szacunek wobec wydatków rzeczywistych', render: () => renderBudgetView() },
  scorecard: { hash: 'wyniki', label: 'Karta wyników', icon: 'target', title: 'Karta wyników', sub: () => 'Wskaźniki projektu: cel, wartość bieżąca i stan', render: () => renderScorecardView() },
  report: { hash: 'raport', label: 'Raport statusowy', icon: 'file', title: 'Raport statusowy', sub: () => `Stan na ${fmtLong(todayStr())}`, render: () => renderReportView() },
  dashboards: { hash: 'dashboardy', label: 'Dashboardy', icon: 'dash', title: 'Dashboardy', sub: () => 'Gotowe szablony i własne widżety, które pokazują dane w ciekawy sposób', render: () => renderDashView() },
  hr: { hash: 'kadry', label: 'Kadry i urlopy', icon: 'badge', title: 'Kadry i urlopy', sub: () => (isBoss() ? 'Zespół, wnioski urlopowe, nieobecności i płace (dane fikcyjne)' : 'Urlopy, tryb pracy, wynagrodzenie i umowa (dane fikcyjne)'), render: () => renderHrView() },
  history: { hash: 'historia', label: 'Historia i plan', icon: 'trend', title: 'Historia i plan', sub: () => { const h = project().horizon || '2027-02-26'; return `Od stycznia 2026 do ${MONTHS_GEN[Number(h.slice(5, 7)) - 1]} ${h.slice(0, 4)}: co się wydarzyło i co zaplanowano`; }, render: () => renderHistoryView() },
  strategy: { hash: 'analiza', label: 'PESTEL i SWOT', icon: 'layers', title: 'PESTEL i SWOT', sub: () => 'Otoczenie projektu i analiza sytuacji', render: () => renderStrategyView() },
  plan: { hash: 'plan', label: 'Plan działań', icon: 'flag', title: 'Plan działań', sub: () => 'Re-baseline 14–28 listopada 2026', render: () => renderPlanView() },
  project: { hash: 'projekt', label: 'Karta projektu', icon: 'briefcase', title: 'Karta projektu', sub: () => 'Cel, zakres MVP, wymagania i założenia', render: () => renderProjectView() },
  rekrutacja: { hash: 'rekrutacja', label: 'Rekrutacja i talenty', icon: 'userplus', title: 'Rekrutacja i talenty', sub: () => 'Lejek rekrutacyjny, macierz talentów, sukcesja i ocena 360° (dane fikcyjne)', render: () => renderRekrutacjaView() },
  analizaDanych: { hash: 'analiza-danych', label: 'Analiza danych', icon: 'chart', title: 'Analiza danych', sub: () => 'Zbiór w stylu Google Analytics, prognoza trendu i drzewo decyzyjne (dane demo)', render: () => renderAnalizaDanychView() },
  zmiana: { hash: 'zmiana', label: 'Zarządzanie zmianą', icon: 'repeat', title: 'Zarządzanie zmianą', sub: () => 'Model Kottera: 8 kroków, komunikacja i implementacja zmiany w zespole', render: () => renderZmianaView() },
};
const VIEW_ME = {
  overview: { label: 'Mój przegląd', title: 'Mój przegląd', sub: () => `${(memberById(ui.me) || BOSS).name} · stan na ${fmtLong(todayStr())}`, render: () => renderMyOverview() },
  tasks: { label: 'Moje zadania', title: 'Moje zadania', sub: () => 'Tylko zadania, za które odpowiadasz: status, terminy i postęp' },
  schedule: { label: 'Mój harmonogram', title: 'Mój harmonogram', sub: () => 'Twoje spotkania i terminy Twoich zadań' },
  hr: { label: 'Kadry i urlopy', title: 'Kadry i urlopy', sub: () => 'Twoje saldo urlopu, tryb pracy, wynagrodzenie i umowa (dane fikcyjne)' },
  dashboards: { label: 'Moje dashboardy', title: 'Moje dashboardy', sub: () => 'Twoje zadania, terminy i spotkania w wykresach' },
};
const vw = (k) => Object.assign({}, VIEWS[k], isBoss() ? {} : (VIEW_ME[k] || {}));
const viewHash = () => VIEWS[ui.view].hash;
const setHash = (h) => { try { if (location.hash !== '#' + h) history.replaceState(null, '', '#' + h); } catch (e) { /* */ } };
function setView(v) {
  if (!VIEWS[v]) return;
  if (!allowedViews().includes(v)) v = 'overview';
  ui.view = v; ui.navOpen = false; saveUi(); closePop(); setHash(VIEWS[v].hash); requestRender();
  const m = $('#main'); if (m && m.firstElementChild) m.firstElementChild.scrollTop = 0;
}
function applyHash() {
  const h = (location.hash || '').replace('#', '');
  const v = Object.keys(VIEWS).find((k) => VIEWS[k].hash === h);
  if (v && allowedViews().includes(v)) ui.view = v;
}
window.addEventListener('hashchange', () => { applyHash(); requestRender(); });
A.nav = (el) => setView(el.dataset.v);
A['nav-toggle'] = () => { ui.navOpen = !ui.navOpen; requestRender({ only: 'chrome' }); };
A['nav-close'] = () => { ui.navOpen = false; requestRender({ only: 'chrome' }); };

/* ---------- renderowanie ---------- */
let pendingR = null, rafR = 0;
function requestRender(opts = {}) {
  const only = (opts && opts.only) || 'all';
  if (only === 'none') return;
  pendingR = pendingR || { all: false, main: false, chrome: false };
  pendingR[only] = true;
  if (rafR) return;
  rafR = requestAnimationFrame(() => { rafR = 0; const r = pendingR; pendingR = null; if (r) doRender(r); });
}
function doRender(r) {
  if (r.all || r.chrome) { try { renderChrome(); } catch (e) { console.error(e); } } // błąd w nagłówku/menu nie może wysypać całego panelu
  if (r.all || r.main) renderMain();
  if (r.all) { renderModal(); refreshPop(); }
}

/* podpisy komórek tabel (na telefonie wiersze stają się kartami z etykietami pól) */
function labelCells(root) {
  $$('table.tbl', root).forEach((t) => {
    const hs = $$('thead th', t).map((th) => th.textContent.trim());
    $$('tbody tr', t).forEach((tr) => {
      Array.from(tr.children).forEach((td, i) => { if (td.tagName === 'TD' && td.colSpan <= 1 && hs[i]) td.setAttribute('data-l', hs[i]); });
    });
  });
}

function renderMain() {
  const root = $('#main');
  const keep = {};
  $$('[data-keep]', root).forEach((el) => { keep[el.dataset.keep] = [el.scrollLeft, el.scrollTop]; });
  /* pełny re-render nie może gubić fokusu ani pozycji kursora w polu, w którym użytkownik właśnie pisze */
  const a = document.activeElement;
  const focusId = a && root.contains(a) && a.id ? a.id : null;
  const focusSel = focusId && typeof a.selectionStart === 'number' ? [a.selectionStart, a.selectionEnd] : null;
  let html = '';
  try { html = vw(ui.view).render(); } catch (e) {
    console.error(e);
    html = `<div class="sheet"><div class="empty-note">Wystąpił błąd podczas rysowania widoku. ${esc(e.message)}</div></div>`;
  }
  root.innerHTML = `<div class="view view-${ui.view}" data-keep="view">${html}</div>`;
  labelCells(root);
  if (typeof afterMain === 'function') afterMain();
  $$('[data-keep]', root).forEach((el) => { const k = keep[el.dataset.keep]; if (k) { el.scrollLeft = k[0]; el.scrollTop = k[1]; } });
  if (focusId && !ui.focus) {
    const f = document.getElementById(focusId);
    if (f && f.focus) { f.focus({ preventScroll: true }); if (focusSel && f.setSelectionRange) { try { f.setSelectionRange(focusSel[0], focusSel[1]); } catch (e) { /* */ } } }
  }
  applyFocus();
}

const SYNC = {
  local: ['lock', 'Zapis lokalny', 'Dane są zapisywane tylko w tej przeglądarce.'],
  connecting: ['cloud', 'Łączenie…', 'Łączenie ze wspólną bazą zespołu.'],
  synced: ['cloud', 'Dane wspólne', 'Zmiany widzą wszyscy użytkownicy tego panelu.'],
  saving: ['cloud', 'Zapisywanie…', 'Zapisywanie zmian we wspólnej bazie.'],
  offline: ['warn', 'Brak połączenia', 'Zmiany mogą się nie zapisać. Odśwież stronę po odzyskaniu połączenia.'],
  readonly: ['eye', 'Tylko odczyt', 'Nie masz uprawnień do edycji. Poproś właściciela o rolę Współautora.'],
  error: ['warn', 'Błąd zapisu', 'Nie udało się zapisać zmian.'],
};

function navBadge(k) {
  if (k === 'decisions' && isBoss()) { const n = decisionsPending().length; return n ? `<i class="nbadge acc" title="Prośby czekające na decyzję">${n}</i>` : ''; }
  if (k === 'hr' && isBoss()) { ensureHr(); const n = hrPendingAll().length; return n ? `<i class="nbadge acc" title="Wnioski urlopowe do zatwierdzenia">${n}</i>` : ''; }
  if (k === 'tasks') { const n = scopeCards(taskCards()).filter((c) => !isCardClosed(c) && dueState(c) === 'overdue').length; return n ? `<i class="nbadge bad" title="Zadania po terminie">${n}</i>` : ''; }
  return '';
}

function renderChrome() {
  const v = vw(ui.view);
  const sy = SYNC[P.state] || SYNC.local;
  const me = memberById(ui.me) || BOSS;
  $('#app').classList.toggle('nav-open', !!ui.navOpen);
  $('#sidebar').innerHTML = `
    <div class="sb-brand"><span class="logo">${LOGO}</span><span class="sb-name">Menedżerski Panel Zarządzania</span></div>
    <div class="demo-tag" title="Osoby, firmy w roli klientów, liczby i zdarzenia w tym panelu są wymyślone, aby pokazać możliwości systemu.">Dane demonstracyjne</div>
    <nav class="sb-nav" aria-label="Nawigacja główna">${navFor().map((g) => `<div class="sb-group"><h2>${g.group}</h2>${g.items.map((k) => `<button class="sb-i ${ui.view === k ? 'on' : ''}" data-act="nav" data-v="${k}" aria-current="${ui.view === k ? 'page' : 'false'}">${ico(VIEWS[k].icon)}<span>${vw(k).label}</span>${navBadge(k)}</button>`).join('')}</div>`).join('')}</nav>
    ${typeof qrCardHTML === 'function' ? qrCardHTML() : ''}
    <div class="sb-foot">
      <button class="sb-sync sync-${P.state}" data-act="share-open" title="${esc(sy[2])}">${ico(sy[0])}<span>${sy[1]}</span></button>
      ${isBoss()
        ? `<button class="sb-demo" data-act="sim-open" aria-label="Symulacja dni pracy">${ico('calendar')}<span><small>Dzień w panelu · ${simManual() ? 'ręcznie' : 'dziś'}</small><b>${esc(fmtDow(todayStr()))} ${esc(fmtShort(todayStr()))}</b></span><i class="sb-go">${ico('arrow')}</i></button>
      <button class="sb-i" data-act="settings-open">${ico('sliders')}<span>Dane i ustawienia</span></button>`
        : `<div class="sb-demo ro" title="Dzień w panelu ustawia Szef">${ico('calendar')}<span><small>Dzień w panelu</small><b>${esc(fmtDow(todayStr()))} ${esc(fmtShort(todayStr()))}</b></span></div>`}
      <button class="sb-me" data-act="me-open" aria-label="Konto: ${esc(me.name)}. Wyloguj lub zmień hasło.">${avatar(me.id, 'sm')}<span><b>${esc(me.name)}</b><small>${ui.me !== ui.auth ? 'podgląd widoku osoby' : me.id === 'boss' ? 'widok kierownika' : 'widok osoby: moje sprawy'}</small></span>${ico('chevd')}</button>
    </div>`;
  const TABS = isBoss() ? ['overview', 'decisions', 'tasks', 'schedule'] : ['overview', 'tasks', 'schedule'];
  const short = { overview: isBoss() ? 'Przegląd' : 'Mój', decisions: 'Decyzje', tasks: 'Zadania', schedule: 'Terminy' };
  $('#tabbar').innerHTML = TABS.map((k) => `<button class="tab ${ui.view === k ? 'on' : ''}" data-act="nav" data-v="${k}" aria-current="${ui.view === k ? 'page' : 'false'}"><span class="tab-ic">${ico(VIEWS[k].icon)}${navBadge(k)}</span><span>${short[k]}</span></button>`).join('')
    + `<button class="tab ${TABS.includes(ui.view) ? '' : 'on'}" data-act="nav-toggle" aria-label="Więcej widoków"><span class="tab-ic">${ico('menu')}</span><span>${TABS.includes(ui.view) ? 'Więcej' : esc(vw(ui.view).label.split(' ')[0])}</span></button>`;
  $('#fab-root').innerHTML = `<button class="fab" data-act="new-task" aria-label="${isBoss() ? 'Zleć zadanie' : 'Dodaj zadanie'}">${ico('plus')}</button>`;
  document.body.classList.toggle('previewing', typeof isPreview === 'function' && isPreview());
  const pb = $('#previewbar'); if (pb) { const pv = typeof isPreview === 'function' && isPreview(); pb.hidden = !pv; pb.innerHTML = pv ? `<span>${ico('eye')}<b>Podgląd widoku: ${esc(me.name)}</b> · tylko do odczytu. To nie jest logowanie na jej konto: widzisz to, co widzi ta osoba, a Twoje działania nie są zapisywane.</span><button class="btn sm" data-act="preview-end">Zakończ podgląd</button>` : ''; }
  $('#pagehead').innerHTML = `
    <button class="icon-btn menu-btn" data-act="nav-toggle" aria-label="Menu">${ico('menu')}</button>
    <div class="ph-t"><h1>${esc(v.title)}</h1><p>${esc(v.sub())}</p></div>
    <span class="grow"></span>
    <button class="btn" data-act="meeting-new">${ico('calendar')}<span>Zaplanuj spotkanie</span></button>
    <button class="btn primary" data-act="new-task">${ico('plus')}<span>${isBoss() ? 'Zleć zadanie' : 'Dodaj zadanie'}</span></button>`;
}

/* tożsamość i udostępnianie */
function setMe(id) {
  if (id === 'boss' && !bossAllowed()) { toast('Widok Szefa jest dostępny tylko dla właściciela i redaktorów panelu.'); return false; }
  ui.me = id;
  Object.assign(ui.tf, { q: '', status: '', member: '', due: '', label: '', phase: '', period: 'now', group: 'status' });
  ui.dashPerson = ''; ui.dashEdit = false; ui.dashId = ''; ui.hrWho = ''; ui.hrTab = 'overview'; ui.hrDay = '';
  if (!allowedViews().includes(ui.view)) ui.view = 'overview';
  ui.cardId = null; ui.navOpen = false; saveUi(); setHash(viewHash()); requestRender();
  return true;
}
A['share-open'] = (el) => {
  if (pop.anchor === el) { closePop(); return; }
  openPop(el, () => {
    const sy = SYNC[P.state] || SYNC.local;
    return `<div class="pop-t">Zapis i udostępnianie</div>
      <div class="share-state sync-${P.state}">${ico(sy[0])}<span><b>${sy[1]}</b><small>${esc(sy[2])}</small></span></div>
      <p class="hint">${P.mode === 'shared' ? 'Wszyscy użytkownicy z dostępem do panelu pracują na tych samych danych. Zmiany pojawiają się na żywo.' : 'Aby zespół pracował na tych samych danych, uruchom panel w trybie wspólnym (opublikowany w Claude) albo wymieniajcie się plikiem danych.'}</p>
      <div class="menu"><button data-act="copy-link">${ico('link')} Kopiuj link do panelu</button>
${isBoss() ? `<button data-act="export-data">${ico('download')} Eksportuj dane (JSON)</button>
      <label class="menu-file">${ico('upload')} Importuj dane (JSON)<input type="file" accept=".json,application/json" data-chg="import-file" hidden></label>` : ''}</div>`;
  }, { w: 340 });
};
A['copy-link'] = async () => { const ok = await copyText(location.href.split('#')[0] + '#' + viewHash()); toast(ok ? 'Skopiowano link' : 'Nie udało się skopiować linku'); closePop(); };
A['member-add-open'] = (el) => {
  if (pop.anchor === el) { closePop(); return; }
  openPop(el, () => `<div class="pop-t">Dodaj osobę do zespołu</div><label class="fld"><span>Imię i nazwisko</span><input id="nm-name" placeholder="np. Jan Kowalski" maxlength="60" data-enter="member-add" data-autofocus></label><label class="fld"><span>Zakres odpowiedzialności</span><input id="nm-role" placeholder="np. Testy i dokumentacja" maxlength="80" data-enter="member-add"></label><div class="pt">${btn('member-add', 'Dodaj', 'primary')}</div>`, { w: 300 });
};
function memberAdd() {
  const i = $('#nm-name'); const v = i ? i.value.trim() : ''; if (!v) { if (i) i.focus(); return; }
  const palette = ['#7c3aed', '#be185d', '#15803d', '#a16207', '#0369a1', '#b91c1c'];
  S.meta.members.list.push({ id: uid('m'), name: v, color: palette[members().length % palette.length], role: ($('#nm-role').value || '').trim() || 'Członek zespołu' });
  closePop(); commit(); toast(`Dodano osobę: ${v}`);
}
A['member-add'] = memberAdd; K['member-add'] = memberAdd;

/* ---------- start ---------- */
P.onStatus = () => { requestRender({ only: 'chrome' }); if (pop.el && pop.anchor && pop.anchor.dataset.act === 'share-open') refreshPop(); };
P.onError = (e) => {
  if (e.code === 'readonly') toast('Nie masz uprawnień do edycji. Poproś właściciela o rolę Współautora.', { ms: 6000 });
  else toast('Nie udało się zapisać zmian we wspólnej bazie. Sprawdź połączenie.', { ms: 6000 });
};
P.onRemote = () => {
  if (ui.previewSnap) ui.previewSnap = JSON.stringify(S); // zmiany innych osób nie mogą zostać cofnięte przez podgląd
  if (isTyping()) { setTimeout(P.onRemote, 1200); return; }
  requestRender();
};

async function connectShared() {
  const cl = window.claude;
  if (!cl || typeof cl.use !== 'function') { P.ready = true; renderLogin(); return; }
  let db = null, user = null, canWrite = null, admin = null;
  try { user = await cl.use('user'); } catch (e) { /* */ }
  try { db = await cl.use('db'); } catch (e) { /* */ }
  if (!db) { P.ready = true; renderLogin(); return; }
  try { if (user) canWrite = await user.can('data.write'); } catch (e) { /* */ }
  try { if (user) admin = await user.canEdit(); } catch (e) { /* */ }
  P.admin = typeof admin === 'boolean' ? admin : null;
  const ok = await initShared(db, canWrite);
  P.ready = true;
  if (ok) { simSync(); ensureDashboards(); ensureHr(); ensurePlanExt(); requestRender(); }
  ensureLogin();
}

function boot() {
  loadLocal(); loadUi();
  if (!VIEWS[ui.view]) ui.view = 'overview';
  if (!memberById(ui.auth)) ui.auth = '';
  if (!memberById(ui.me)) ui.me = 'boss';
  ui.me = ui.auth ? ui.auth : 'boss'; ui.previewSnap = null; // podgląd widoku nie przechodzi przez odświeżenie strony
  if (!allowedViews().includes(ui.view)) ui.view = 'overview';
  applyHash();
  setHash(viewHash());
  doRender({ all: true });
  simSync(); ensureDashboards(); ensureHr(); ensurePlanExt(); if (typeof szReset === 'function') szReset();
  renderLogin();
  connectShared();
  window.addEventListener('beforeunload', () => flush());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

'use strict';
/* Menedżerski Panel Zarządzania — Dashboardy: widok, kreator widżetów, szablony, zapis w danych (meta.dashboards), tryb prezentacji */

Object.assign(DSIZES, { H: 'Połowa szerokości', L: 'Duży (2/3)' });
const DGRID = { S: 3, M: 4, H: 6, L: 8, F: 12 };
const W = (type, title, sub, o = {}) => ({ type, title, sub, source: o.source || 'tasks', groupBy: o.groupBy, split: o.split || '', measure: o.measure, metric: o.metric, limit: o.limit || 0, cum: !!o.cum, size: o.size || DTYPES[type].size, opts: o.opts || {} });

/* ---------- szablony ---------- */
const DASH_TEMPLATES = [
  { id: 'd_przeglad', name: 'Przegląd Szefa', icon: 'gauge', aud: 'boss', theme: 'brand', desc: 'Stan projektu na jednym ekranie: zadania, decyzje, ryzyka i postęp zleceń.', widgets: [
    W('kpi', 'Zadania zakończone', 'od stycznia 2026', { metric: 'done_total', opts: { hero: true } }),
    W('kpi', 'Otwarte zadania', 'bieżące badanie', { metric: 'open' }), W('kpi', 'Po terminie', 'zadania wymagające reakcji', { metric: 'overdue' }), W('kpi', 'Do decyzji', 'prośby zespołu', { metric: 'decisions' }),
    W('column', 'Zadania w czasie', 'wg miesiąca terminu i terminowości', { groupBy: 'month', split: 'late', measure: 'count', size: 'L' }),
    W('donut', 'Zadania wg statusu', 'cały wybrany okres', { groupBy: 'status', measure: 'count' }),
    W('progress', 'Postęp zleceń klientów', '21 sieci handlowych, wg terminu', { source: 'clients', size: 'L' }),
    W('matrix', 'Macierz ryzyk', 'otwarte ryzyka', { size: 'M' }),
  ] },
  { id: 'd_zespol', name: 'Zespół i obciążenie', icon: 'users', aud: 'boss', theme: 'vivid', desc: 'Kto ile ma na głowie: obciążenie, profil pracy i kalendarz spotkań.', widgets: [
    W('kpi', 'Otwarte zadania', 'bieżące badanie', { metric: 'open' }), W('kpi', 'Po terminie', 'zadania wymagające reakcji', { metric: 'overdue' }),
    W('kpi', 'Spotkania w 7 dni', 'cały kalendarz', { metric: 'meet7' }), W('kpi', 'Terminy w 7 dni', 'otwarte zadania', { metric: 'week' }),
    W('people', 'Obciążenie osób', 'zrobione, otwarte, po terminie'), W('radar', 'Profil zespołu', 'każda oś względem najbardziej obciążonej osoby'),
    W('bar', 'Zadania wg osoby', 'z podziałem na terminowość', { groupBy: 'person', split: 'late', measure: 'count', limit: 8, size: 'M' }),
    W('heat', 'Kalendarz spotkań', 'liczba spotkań dzień po dniu', { source: 'meetings', measure: 'count', size: 'F' }),
  ] },
  { id: 'd_finanse', name: 'Finanse projektu', icon: 'coin', aud: 'boss', theme: 'warm', desc: 'Wydatki wobec budżetu: tempo, struktura i narastanie kosztów.', widgets: [
    W('kpi', 'Wydatki projektu', 'badanie jesienne', { metric: 'budget_spent', opts: { hero: true } }), W('gauge', 'Wykorzystanie budżetu', 'wobec upływu czasu', { metric: 'budget_used' }),
    W('kpi', 'Tempo wydatków', 'wyprzedzenie wobec czasu', { metric: 'kpi:k1' }), W('kpi', 'Ryzyka krytyczne', 'rejestr ryzyk', { metric: 'crit_risks' }),
    W('column', 'Wydatki wg miesiąca', 'z podziałem na kategorie', { source: 'expenses', groupBy: 'month', split: 'category', measure: 'amount', size: 'L' }),
    W('donut', 'Struktura wydatków', 'wg kategorii', { source: 'expenses', groupBy: 'category', measure: 'amount', limit: 7 }),
    W('line', 'Wydatki narastająco', 'suma od początku okresu', { source: 'expenses', groupBy: 'month', measure: 'amount', cum: true, size: 'H' }),
    W('treemap', 'Mapa kosztów', 'pole = wartość wydatków', { source: 'expenses', groupBy: 'category', measure: 'amount', size: 'H' }),
  ] },
  { id: 'd_klienci', name: 'Klienci i raporty', icon: 'briefcase', aud: 'boss', theme: 'brand', desc: 'Realizacja badania w 21 sieciach: wizyty, terminowość raportów i ocena klientów.', widgets: [
    W('kpi', 'Ocena klientów', 'średnia z ankiet', { metric: 'kpi:k2', opts: { hero: true } }), W('gauge', 'Raporty w terminie', 'wobec celu 95%', { metric: 'kpi:k3' }),
    W('gauge', 'Placówki zbadane', 'wobec planu 105 wizyt', { metric: 'visits' }), W('gauge', 'Kompletność danych z loggerów', 'wobec celu 98%', { metric: 'kpi:k7' }),
    W('progress', 'Postęp zleceń', 'wg terminu raportu', { source: 'clients', size: 'L' }), W('donut', 'Terminowość zleceń', 'zamknięte, w terminie, po terminie', { source: 'clients', groupBy: 'late', measure: 'count', size: 'M' }),
    W('bar', 'Zlecenia wg opiekuna', 'liczba zleceń', { source: 'clients', groupBy: 'owner', measure: 'count', limit: 8, size: 'M' }), W('column', 'Terminy raportów wg miesiąca', 'liczba zleceń z terminem w miesiącu', { source: 'clients', groupBy: 'month', split: 'late', measure: 'count', size: 'H' }),
  ] },
  { id: 'd_kalendarz', name: 'Kalendarz i spotkania', icon: 'calendar', aud: 'all', theme: 'vivid', desc: 'Jak wygląda kalendarz: intensywność, rodzaje spotkań i rozkład tygodnia.', widgets: [
    W('kpi', 'Spotkania w 7 dni', 'w kalendarzu', { metric: 'meet7', opts: { hero: true } }), W('kpi', 'Terminy w 7 dni', 'otwarte zadania', { metric: 'week' }),
    W('heat', 'Intensywność kalendarza', 'liczba spotkań dzień po dniu', { source: 'meetings', measure: 'count', size: 'F' }),
    W('column', 'Spotkania wg miesiąca', 'z podziałem na rodzaje', { source: 'meetings', groupBy: 'month', split: 'type', measure: 'count', size: 'L' }), W('donut', 'Rodzaje spotkań', 'czas w kalendarzu (godziny)', { source: 'meetings', groupBy: 'type', measure: 'hours', size: 'M' }),
    W('bar', 'Spotkania wg dnia tygodnia', 'liczba spotkań', { source: 'meetings', groupBy: 'weekday', measure: 'count', size: 'M' }), W('bar', 'Miejsce spotkań', 'liczba spotkań', { source: 'meetings', groupBy: 'room', measure: 'count', size: 'M' }),
  ] },
  { id: 'd_moj', name: 'Mój dashboard', icon: 'user', aud: 'member', theme: 'brand', desc: 'Twoje zadania, terminy, spotkania i ryzyka na jednym ekranie.', widgets: [
    W('kpi', 'Otwarte zadania', 'bieżące badanie', { metric: 'open', opts: { hero: true } }), W('kpi', 'Po terminie', 'wymaga reakcji', { metric: 'overdue' }), W('kpi', 'Terminy w 7 dni', 'otwarte zadania', { metric: 'week' }), W('kpi', 'Zakończone w 2026', 'od stycznia', { metric: 'done_total' }),
    W('column', 'Moje zadania w czasie', 'wg miesiąca terminu i terminowości', { groupBy: 'month', split: 'late', measure: 'count', size: 'L' }), W('donut', 'Moje zadania wg statusu', '', { groupBy: 'status', measure: 'count' }),
    W('heat', 'Moje spotkania', 'liczba spotkań dzień po dniu', { source: 'meetings', measure: 'count', size: 'F' }),
    W('bar', 'Zadania wg obszaru', '', { groupBy: 'area', measure: 'count', limit: 6, size: 'M' }), W('matrix', 'Moje ryzyka', 'ryzyka, za które odpowiadam', { size: 'M' }), W('progress', 'Moje zlecenia klientów', 'wg terminu', { source: 'clients', size: 'L' }),
  ] },
];
const instDash = (t) => ({ id: t.id, name: t.name, icon: t.icon, theme: t.theme || 'brand', aud: t.aud || 'all', desc: t.desc || '', widgets: t.widgets.map((w, i) => ({ ...w, id: `${t.id}_w${i + 1}` })) });
function ensureDashboards() {
  if (!S.meta || !S.meta.seeded) return;
  if (S.meta.dashboards && Array.isArray(S.meta.dashboards.list)) return;
  S.meta.dashboards = { v: 1, list: DASH_TEMPLATES.map(instDash) };
  if (!P.readOnly) commit({ only: 'none' });
}
const dashAll = () => ((S.meta.dashboards || {}).list || []);
const dashVisible = () => dashAll().filter((d) => d.aud === 'all' || (isBoss() ? d.aud !== 'member' : d.aud !== 'boss'));
function activeDash() { const v = dashVisible(); return v.find((d) => d.id === ui.dashId) || v[0] || null; }
const dashTheme = () => (activeDash() || {}).theme || 'brand';
const findWidget = (id) => { if (id === '__preview') return wForm && wForm.cfg; const d = activeDash(); return d && d.widgets.find((w) => w.id === id); };
const dashCanEdit = () => isBoss() && !P.readOnly;

/* ---------- rysowanie widżetów ---------- */
const dashTableOn = new Set(); const dashSeen = new Set();
function dashCount(root) {
  $$('[data-count]', root).forEach((el) => {
    const v = Number(el.dataset.count); const fmt = (x) => (el.dataset.money === '1' ? money(x) : `${fmtNum(x)}${el.dataset.unit || ''}`);
    if (!el.closest('.anim') || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !isFinite(v)) { el.textContent = fmt(v); return; }
    const t0 = performance.now(); const dur = 800; const step = (t) => { const k = Math.min(1, (t - t0) / dur); const e = 1 - (1 - k) ** 3; el.textContent = fmt(Math.round(v * e * 10) / 10); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  });
}
function drawWidget(el) {
  const cfg = findWidget(el.dataset.wid); if (!cfg) return; const t = DTYPES[cfg.type]; if (!t) return;
  const first = el.dataset.wid !== '__preview' && !dashSeen.has(cfg.id); el.classList.toggle('anim', first); if (first) dashSeen.add(cfg.id);
  try {
    if (dashTableOn.has(cfg.id)) { el.innerHTML = dcTable(cfg); return; }
    const w = Math.max(140, Math.floor(el.clientWidth)); const c = { w, h: t.h, theme: dashTheme(), uid: cfg.id.replace(/\W/g, ''), q: t.needs === 'query' ? dashQuery(cfg) : null };
    el.innerHTML = DRENDER[cfg.type](cfg, c); el.dataset.w = w; el.dataset.h = t.h; dashCount(el);
  } catch (e) { console.error(e); el.innerHTML = `<div class="dc-empty">${ico('warn')}<span>Nie udało się narysować widżetu.</span></div>`; }
}
/* wykres wypełnia wysokość karty, gdy sąsiad w wierszu jest wyższy (drugi przebieg, gdy wszystkie widżety są już narysowane) */
function dashFit(root) {
  $$('.dw-body[data-wid]', root).forEach((el) => {
    const cfg = findWidget(el.dataset.wid); if (!cfg || !['column', 'line', 'treemap', 'radar', 'matrix'].includes(cfg.type) || dashTableOn.has(cfg.id) || !el.firstElementChild) return;
    const t = DTYPES[cfg.type]; const extra = el.clientHeight - el.firstElementChild.offsetHeight;
    if (extra > 28) { const c = { w: Number(el.dataset.w) || el.clientWidth, h: Math.min(t.h + extra - 2, 520), theme: dashTheme(), uid: cfg.id.replace(/\W/g, ''), q: t.needs === 'query' ? dashQuery(cfg) : null }; try { el.innerHTML = DRENDER[cfg.type](cfg, c); } catch (e) { /* */ } }
  });
}
function drawDash(root = document) { $$('.dw-body[data-wid]', root).forEach(drawWidget); dashFit(root); }
let dashRO = null, dashROt = 0;
function dashObserve() {
  if (typeof ResizeObserver === 'undefined') return; if (dashRO) dashRO.disconnect();
  dashRO = new ResizeObserver(() => { clearTimeout(dashROt); dashROt = setTimeout(() => { $$('.dw-body[data-wid]').forEach((el) => { if (Math.abs(el.clientWidth - Number(el.dataset.w || 0)) > 4) drawWidget(el); }); dashFit(document); }, 120); });
  $$('.dw-body[data-wid]').forEach((el) => dashRO.observe(el));
}
function afterMain() { if (ui.view === 'dashboards') { drawDash($('#main')); dashObserve(); } else if (dashRO) { dashRO.disconnect(); dashRO = null; } }
function afterModal() { if (wForm && modal.render === wModalHTML) drawDash($('#modal-root')); }

/* ---------- podpowiedzi (jedna, wspólna) ---------- */
function tipHide() { const t = $('#tip-root'); if (t) t.hidden = true; }
function tipShow(el, x, y) {
  const t = $('#tip-root'); if (!t) return; let d; try { d = JSON.parse(el.dataset.tip); } catch (e) { return; }
  t.textContent = ''; const h = document.createElement('div'); h.className = 'tip-t'; h.textContent = d.t; t.appendChild(h);
  (d.r || []).forEach(([c, n, v]) => { const r = document.createElement('div'); r.className = 'tip-r'; const k = document.createElement('i'); k.style.background = c; const b = document.createElement('b'); b.textContent = v; const s = document.createElement('span'); s.textContent = n; r.append(k, b, s); t.appendChild(r); });
  t.hidden = false; const w = t.offsetWidth, hh = t.offsetHeight; const nx = x + 14 + w > innerWidth - 8 ? x - w - 14 : x + 14; const ny = y + 14 + hh > innerHeight - 8 ? y - hh - 10 : y + 14; t.style.left = Math.max(8, nx) + 'px'; t.style.top = Math.max(8, ny) + 'px';
}
document.addEventListener('pointermove', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) tipShow(el, e.clientX, e.clientY); else tipHide(); });
document.addEventListener('pointerdown', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el && e.pointerType !== 'mouse') tipShow(el, e.clientX, e.clientY); else if (!el) tipHide(); });
document.addEventListener('scroll', tipHide, true);

/* ---------- widok ---------- */
function widgetHTML(cfg, i, n) {
  const t = DTYPES[cfg.type]; const edit = ui.dashEdit && dashCanEdit(); const tbl = dashTableOn.has(cfg.id);
  const tools = `${(t.needs !== 'team' || isBoss()) && !['metric', 'gauge'].includes(t.needs) ? `<button class="dw-ic" data-act="dw-table" data-id="${cfg.id}" aria-pressed="${tbl}" title="${tbl ? 'Pokaż wykres' : 'Pokaż tabelę z danymi'}" aria-label="${tbl ? 'Pokaż wykres' : 'Pokaż tabelę z danymi'}">${ico(tbl ? 'chart' : 'table')}</button>` : ''}
    ${edit ? `<button class="dw-ic" data-act="dw-move" data-id="${cfg.id}" data-d="-1" ${i === 0 ? 'disabled' : ''} title="Przesuń wcześniej" aria-label="Przesuń wcześniej">${ico('chevl')}</button><button class="dw-ic" data-act="dw-move" data-id="${cfg.id}" data-d="1" ${i === n - 1 ? 'disabled' : ''} title="Przesuń później" aria-label="Przesuń później">${ico('chevr')}</button><button class="dw-ic" data-act="dw-edit" data-id="${cfg.id}" title="Edytuj widżet" aria-label="Edytuj widżet">${ico('edit')}</button><button class="dw-ic" data-act="dw-dup" data-id="${cfg.id}" title="Duplikuj" aria-label="Duplikuj">${ico('copy')}</button><button class="dw-ic danger" data-act="dw-del" data-id="${cfg.id}" title="Usuń" aria-label="Usuń widżet">${ico('trash')}</button>` : ''}`;
  const hero = cfg.type === 'kpi' && cfg.opts && cfg.opts.hero;
  return `<article class="dw sz-${cfg.size || t.size} ty-${cfg.type} ${hero ? 'is-hero' : ''} ${edit ? 'editing' : ''}" data-w="${cfg.id}" ${edit ? 'draggable="true"' : ''}>
    <header class="dw-h"><div class="dw-t"><h3>${esc(cfg.title || t.label)}</h3>${cfg.sub ? `<small>${esc(cfg.sub)}</small>` : ''}</div><div class="dw-tools">${tools}</div></header>
    <div class="dw-body" data-wid="${cfg.id}" style="${t.h ? `min-height:${t.h}px` : ''}"></div></article>`;
}
function renderDashView() {
  ensureDashboards(); const list = dashVisible(); const d = activeDash();
  if (!d) return `<div class="sheet"><div class="empty-note">Brak dashboardów. ${dashCanEdit() ? btn('dash-new', `${ico('plus')} Nowy dashboard`, 'primary sm') : ''}</div></div>`;
  const edit = ui.dashEdit && dashCanEdit(); const boss = isBoss();
  const tabs = list.map((x) => `<button class="dtab ${x.id === d.id ? 'on' : ''}" data-act="dash-tab" data-id="${x.id}">${ico(x.icon || 'dash')}<span>${esc(x.name)}</span></button>`).join('');
  const ranges = DRANGES.map(([v, t]) => `<option value="${v}" ${(ui.dashRange || 'all') === v ? 'selected' : ''}>${t}</option>`).join('');
  const people = boss ? `<label class="dfilt"><span>Osoba</span><select data-chg="dash-person" aria-label="Filtr osoby"><option value="">Cały zespół</option>${members().map((m) => `<option value="${m.id}" ${ui.dashPerson === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>` : '';
  const themeSel = edit ? `<label class="dfilt"><span>Paleta</span><select data-chg="dash-theme" aria-label="Paleta kolorów">${Object.entries(DTHEMES).map(([k, v]) => `<option value="${k}" ${d.theme === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label>` : '';
  const sw = (DTHEMES[d.theme] || DTHEMES.brand).colors.slice(0, 6).map((c) => `<i style="background:${c}"></i>`).join('');
  return `<div class="dash ${edit ? 'is-edit' : ''}">
    <select class="dash-pick" data-chg="dash-pick" aria-label="Wybierz dashboard">${list.map((x) => `<option value="${x.id}" ${x.id === d.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
    <div class="dash-tabs" role="tablist">${tabs}${dashCanEdit() ? `<button class="dtab add" data-act="dash-new" title="Nowy dashboard">${ico('plus')}<span>Nowy</span></button>` : ''}</div>
    <div class="dash-filters"><label class="dfilt"><span>Zakres danych</span><select data-chg="dash-range" aria-label="Zakres danych">${ranges}</select></label>${people}${themeSel}<span class="grow"></span>
      ${dashCanEdit() ? `<button class="btn sm ${edit ? 'primary' : ''}" data-act="dash-edit" aria-pressed="${edit}">${ico('edit')} ${edit ? 'Zakończ edycję' : 'Edytuj układ'}</button>` : ''}${edit ? `<button class="btn sm" data-act="dw-add">${ico('plus')} Dodaj widżet</button><button class="btn sm" data-act="dash-templates">${ico('layers')} Szablony</button>` : ''}
      ${dashCanEdit() ? `<button class="btn sm dash-newbtn" data-act="dash-new">${ico('plus')} Nowy</button>` : ''}<button class="btn sm" data-act="dash-present">${ico('maximize')} Prezentacja</button></div>
    <section class="dash-canvas th-${d.theme}"><div class="dash-orb o1"></div><div class="dash-orb o2"></div>
      <header class="dash-hero"><div class="dh-ic">${ico(d.icon || 'dash')}</div><div class="dh-t">${edit ? `<input class="dh-name" value="${esc(d.name)}" maxlength="60" data-blur="dash-name" data-enter="dash-name" aria-label="Nazwa dashboardu">` : `<h2>${esc(d.name)}</h2>`}<p>${esc(d.desc || '')}</p></div>
        <div class="dh-meta"><span class="dh-sw">${sw}</span><small>Stan na ${esc(fmtLong(todayStr()))} · ${esc((DRANGES.find((r) => r[0] === (ui.dashRange || 'all')) || [])[1] || '')}${!boss ? ' · tylko Twoje dane' : ui.dashPerson ? ` · ${esc(firstName(ui.dashPerson))}` : ''}</small>${edit ? `<button class="btn sm danger" data-act="dash-del">${ico('trash')} Usuń dashboard</button>` : ''}</div></header>
      <div class="dash-grid">${d.widgets.map((w, i) => widgetHTML(w, i, d.widgets.length)).join('') || `<div class="empty-note wide">Ten dashboard jest pusty. ${dashCanEdit() ? btn('dw-add', `${ico('plus')} Dodaj pierwszy widżet`, 'primary sm') : ''}</div>`}</div>
    </section><button class="dash-exit" data-act="dash-present" aria-label="Zakończ prezentację">${ico('x')} Zakończ prezentację</button></div>`;
}

/* ---------- akcje: zakładki, filtry, edycja ---------- */
C['dash-pick'] = (el) => { ui.dashId = el.value; dashSeen.clear(); saveUi(); requestRender({ only: 'main' }); };
A['dash-tab'] = (el) => { ui.dashId = el.dataset.id; dashSeen.clear(); saveUi(); requestRender({ only: 'main' }); };
const dashRefresh = () => { dashSeen.clear(); requestRender({ only: 'main' }); };
C['dash-range'] = (el) => { ui.dashRange = el.value; dashRefresh(); };
C['dash-person'] = (el) => { ui.dashPerson = el.value; dashRefresh(); };
C['dash-theme'] = (el) => { const d = activeDash(); if (!d || !dashCanEdit()) return; d.theme = el.value; commit({ only: 'main' }); };
A['dash-edit'] = () => { ui.dashEdit = !ui.dashEdit; requestRender({ only: 'main' }); };
B['dash-name'] = (el) => { const d = activeDash(); if (d && dashCanEdit() && el.value.trim() && el.value.trim() !== d.name) { d.name = el.value.trim().slice(0, 60); commit({ only: 'main' }); } };
K['dash-name'] = (el) => el.blur();
A['dash-present'] = () => {
  const on = !document.body.classList.contains('present'); document.body.classList.toggle('present', on);
  try { if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* */ }
  setTimeout(() => drawDash(document), 120);
};
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('present')) { document.body.classList.remove('present'); setTimeout(() => drawDash(document), 120); } });
A['dw-table'] = (el) => { const id = el.dataset.id; if (dashTableOn.has(id)) dashTableOn.delete(id); else dashTableOn.add(id); requestRender({ only: 'main' }); };
function mutDash(fn, msg) { const d = activeDash(); if (!d || !dashCanEdit()) return; fn(d); commit({ only: 'main' }); if (msg) toast(msg); }
A['dw-move'] = (el) => mutDash((d) => { const i = d.widgets.findIndex((w) => w.id === el.dataset.id); const j = i + Number(el.dataset.d); if (i < 0 || j < 0 || j >= d.widgets.length) return; [d.widgets[i], d.widgets[j]] = [d.widgets[j], d.widgets[i]]; });
A['dw-dup'] = (el) => mutDash((d) => { const i = d.widgets.findIndex((w) => w.id === el.dataset.id); if (i < 0) return; const c = clone(d.widgets[i]); c.id = uid('w'); c.title = (c.title || '') + ' (kopia)'; d.widgets.splice(i + 1, 0, c); }, 'Zduplikowano widżet');
A['dw-del'] = (el) => confirmPop(el, 'Usunąć ten widżet z dashboardu?', 'Usuń', () => mutDash((d) => { d.widgets = d.widgets.filter((w) => w.id !== el.dataset.id); }, 'Usunięto widżet'));
A['dash-del'] = (el) => confirmPop(el, 'Usunąć cały dashboard wraz z widżetami?', 'Usuń dashboard', () => { const d = activeDash(); if (!d || !dashCanEdit()) return; S.meta.dashboards.list = dashAll().filter((x) => x.id !== d.id); ui.dashId = ''; commit({ only: 'main' }); toast('Usunięto dashboard'); });
/* przeciąganie widżetów (tryb edycji) */
let dragW = null;
document.addEventListener('dragstart', (e) => { const el = e.target.closest && e.target.closest('.dw[data-w]'); if (!el || !ui.dashEdit) return; dragW = el.dataset.w; el.classList.add('dragging'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragW); } catch (x) { /* */ } });
document.addEventListener('dragover', (e) => { const el = e.target.closest && e.target.closest('.dw[data-w]'); if (dragW && el && el.dataset.w !== dragW) { e.preventDefault(); $$('.dw.over').forEach((x) => x.classList.remove('over')); el.classList.add('over'); } });
document.addEventListener('dragend', () => { dragW = null; $$('.dw.dragging, .dw.over').forEach((x) => x.classList.remove('dragging', 'over')); });
document.addEventListener('drop', (e) => {
  const el = e.target.closest && e.target.closest('.dw[data-w]'); if (!dragW || !el) return; e.preventDefault(); const from = dragW, to = el.dataset.w; dragW = null;
  mutDash((d) => { const i = d.widgets.findIndex((w) => w.id === from), j = d.widgets.findIndex((w) => w.id === to); if (i < 0 || j < 0 || i === j) return; const [m] = d.widgets.splice(i, 1); d.widgets.splice(i < j ? j - 1 : j, 0, m); }); // po usunięciu elementu cel przesuwa się o jeden w dół — bez korekty upuszczenie lądowało o jedną pozycję za daleko
});

/* ---------- nowy dashboard i szablony ---------- */
let dForm = null;
function dashNewHTML() {
  const tpls = DASH_TEMPLATES.filter((t) => t.aud !== 'member');
  return `<div class="modal-scroll"><header class="m-head"><h2 class="m-h2">Nowy dashboard</h2><button class="icon-btn" data-act="close-modal" aria-label="Zamknij">${ico('x')}</button></header><div class="m-body">
    <label class="fld"><span>Nazwa</span><input id="dn-name" value="${esc(dForm.name)}" maxlength="60" data-inp="dn-name" data-enter="dn-create" placeholder="np. Raport dla zarządu"></label>
    <div class="fld"><span>Zacznij od</span><div class="tpl-grid"><button class="tpl ${dForm.tpl === '' ? 'on' : ''}" data-act="dn-tpl" data-t="">${ico('plus')}<b>Pusty dashboard</b><small>Dodasz własne widżety</small></button>${tpls.map((t) => `<button class="tpl ${dForm.tpl === t.id ? 'on' : ''}" data-act="dn-tpl" data-t="${t.id}">${ico(t.icon)}<b>${esc(t.name)}</b><small>${esc(t.desc)}</small><em>${t.widgets.length} widżetów</em></button>`).join('')}</div></div>
    <label class="fld"><span>Paleta kolorów</span><select data-chg="dn-theme">${Object.entries(DTHEMES).map(([k, v]) => `<option value="${k}" ${dForm.theme === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label>
    <div class="m-foot">${btn('close-modal', 'Anuluj')}<span class="grow"></span>${btn('dn-create', `${ico('check')} Utwórz dashboard`, 'primary')}</div></div></div>`;
}
A['dash-new'] = () => { dForm = { name: '', tpl: '', theme: 'brand' }; ui.focus = 'dn-name'; openModal(dashNewHTML, 'modal-form'); };
A['dash-templates'] = () => { dForm = { name: '', tpl: 'd_przeglad', theme: 'brand' }; openModal(dashNewHTML, 'modal-form'); };
I['dn-name'] = (el) => { dForm.name = el.value; };
C['dn-theme'] = (el) => { dForm.theme = el.value; renderModal(); };
A['dn-tpl'] = (el) => { const n = ($('#dn-name') || {}).value; if (n !== undefined) dForm.name = n; dForm.tpl = el.dataset.t; if (!dForm.name) dForm.name = ''; const t = DASH_TEMPLATES.find((x) => x.id === dForm.tpl); if (t) dForm.theme = t.theme; renderModal(); };
function dnCreate() {
  if (!dForm || !dashCanEdit()) return; const t = DASH_TEMPLATES.find((x) => x.id === dForm.tpl); const name = (($('#dn-name') || {}).value || dForm.name || (t ? t.name : 'Nowy dashboard')).trim().slice(0, 60);
  const id = uid('d'); const d = t ? { ...instDash(t), id, name, theme: dForm.theme, aud: 'boss', widgets: t.widgets.map((w) => ({ ...clone(w), id: uid('w') })) } : { id, name, icon: 'dash', theme: dForm.theme, aud: 'boss', desc: 'Własny dashboard.', widgets: [] };
  S.meta.dashboards.list.push(d); ui.dashId = id; ui.dashEdit = true; closeModal(); dashSeen.clear(); saveUi(); commit({ only: 'main' }); toast(`Utworzono dashboard „${name}”`);
}
A['dn-create'] = dnCreate; K['dn-create'] = dnCreate;

/* ---------- kreator widżetu ---------- */
let wForm = null;
const wDefault = (type) => {
  const t = DTYPES[type]; const cfg = { id: uid('w'), type, title: '', sub: '', source: 'tasks', groupBy: 'status', split: '', measure: 'count', metric: 'open', limit: 0, cum: false, size: t.size, opts: {} };
  if (type === 'column' || type === 'line') cfg.groupBy = 'month'; if (type === 'gauge') cfg.metric = 'done_pct'; if (type === 'heat') { cfg.source = 'meetings'; cfg.groupBy = 'month'; }
  if (type === 'clients' || type === 'progress') cfg.source = 'clients'; return cfg;
};
function wFix(cfg) {
  const t = DTYPES[cfg.type]; const src = DSRC[cfg.source];
  if (t.needs === 'query' || t.needs === 'heat') {
    if (!src || (src.boss && !isBoss())) { cfg.source = 'tasks'; return wFix(cfg); }
    const dk = Object.keys(src.dims); const timeDims = dk.filter((k) => src.dims[k].kind === 'time');
    if (!src.dims[cfg.groupBy] || ((cfg.type === 'column' || cfg.type === 'line') && src.dims[cfg.groupBy].kind !== 'time' && timeDims.length)) cfg.groupBy = (cfg.type === 'column' || cfg.type === 'line') && timeDims.length ? timeDims[0] : dk[0];
    if (cfg.split && (!src.dims[cfg.split] || cfg.split === cfg.groupBy)) cfg.split = '';
    if (!src.measures[cfg.measure]) cfg.measure = Object.keys(src.measures)[0];
  }
  return cfg;
}
function openWidgetModal(id) {
  const ex = id && activeDash().widgets.find((w) => w.id === id);
  wForm = ex ? { mode: 'edit', cfg: clone(ex) } : { mode: 'add', cfg: wFix(wDefault('column')) }; ui.focus = null; renderWModal(true);
}
function renderWModal(open) { if (open) openModal(wModalHTML, 'modal-form modal-wide'); else renderModal(); }
A['dw-add'] = () => openWidgetModal(null);
A['dw-edit'] = (el) => openWidgetModal(el.dataset.id);
function wModalHTML() {
  const f = wForm.cfg; const t = DTYPES[f.type]; const src = DSRC[f.source]; const sel = (opts, cur, attr) => opts.map(([v, l]) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const fld = (label, inner) => `<label class="fld"><span>${label}</span>${inner}</label>`;
  let data = '';
  if (t.needs === 'query' || t.needs === 'heat') {
    const dims = Object.entries(src.dims); const timeOnly = f.type === 'column' || f.type === 'line';
    data += fld('Źródło danych', `<select data-chg="wm-f" data-f="source">${sel(t.needs === 'heat' ? dashSourceOptions().filter(([k]) => ['meetings', 'tasks', 'expenses'].includes(k)) : dashSourceOptions(), f.source)}</select>`);
    if (t.needs === 'query') {
      data += fld(timeOnly ? 'Oś czasu' : 'Grupuj wg', `<select data-chg="wm-f" data-f="groupBy">${sel(dims.filter(([, d]) => !timeOnly || d.kind === 'time').map(([k, d]) => [k, d.label]), f.groupBy)}</select>`);
      data += fld('Podziel na serie wg', `<select data-chg="wm-f" data-f="split"><option value="">— bez podziału —</option>${sel(dims.filter(([k]) => k !== f.groupBy).map(([k, d]) => [k, d.label]), f.split)}</select>`);
    }
    data += fld('Miara', `<select data-chg="wm-f" data-f="measure">${sel(Object.entries(src.measures).map(([k, m]) => [k, m.label]), f.measure)}</select>`);
    if (['bar', 'donut', 'treemap'].includes(f.type)) data += fld('Ile pozycji', `<select data-chg="wm-f" data-f="limit">${sel([[0, 'Wszystkie'], [5, 'Top 5'], [8, 'Top 8'], [10, 'Top 10'], [15, 'Top 15']], f.limit)}</select>`);
    if (timeOnly) data += `<label class="chk sm"><input type="checkbox" data-chg="wm-f" data-f="cum" ${f.cum ? 'checked' : ''}><span>Narastająco (suma kroczącą)</span></label>`;
  } else if (t.needs === 'metric' || t.needs === 'gauge') {
    data += fld('Metryka', `<select data-chg="wm-f" data-f="metric">${sel(t.needs === 'gauge' ? dashGaugeOptions() : dashMetricOptions(), f.metric)}</select>`);
    if (f.type === 'kpi') data += `<label class="chk sm"><input type="checkbox" data-chg="wm-f" data-f="hero" ${f.opts && f.opts.hero ? 'checked' : ''}><span>Wyróżniony kafelek (kolorowe tło)</span></label>`;
  } else data += `<p class="hint">Ten widżet pokazuje gotowe zestawienie z danych panelu i nie wymaga dodatkowych ustawień. Zakres danych i osobę wybierasz filtrami nad dashboardem.</p>`;
  return `<div class="modal-scroll"><header class="m-head"><h2 class="m-h2">${wForm.mode === 'add' ? 'Dodaj widżet' : 'Edytuj widżet'}</h2><button class="icon-btn" data-act="close-modal" aria-label="Zamknij">${ico('x')}</button></header>
    <div class="m-body wm">
      <div class="wm-types" role="radiogroup" aria-label="Rodzaj widżetu">${Object.entries(DTYPES).map(([k, v]) => `<button class="wm-type ${k === f.type ? 'on' : ''}" data-act="wm-type" data-t="${k}" role="radio" aria-checked="${k === f.type}">${ico(v.icon)}<b>${esc(v.label)}</b><small>${esc(v.desc)}</small></button>`).join('')}</div>
      <div class="wm-cols"><div class="wm-form">
        ${fld('Tytuł', `<input value="${esc(f.title)}" maxlength="80" data-inp="wm-title" placeholder="${esc(t.label)}">`)}${fld('Podtytuł (opcjonalnie)', `<input value="${esc(f.sub)}" maxlength="100" data-inp="wm-sub" placeholder="np. za ostatnie 90 dni">`)}
        ${data}
        ${fld('Szerokość na dashboardzie', `<select data-chg="wm-f" data-f="size">${sel(Object.entries(DSIZES).filter(([k]) => ['S', 'M', 'H', 'L', 'F'].includes(k)), f.size)}</select>`)}
      </div><div class="wm-prev"><span class="wm-pl">Podgląd</span><div class="dw sz-F ty-${f.type} th-${dashTheme()}"><header class="dw-h"><div class="dw-t"><h3>${esc(f.title || t.label)}</h3>${f.sub ? `<small>${esc(f.sub)}</small>` : ''}</div></header><div class="dw-body" data-wid="__preview" style="${t.h ? `min-height:${t.h}px` : ''}"></div></div></div></div>
      <div class="m-foot">${btn('close-modal', 'Anuluj')}<span class="grow"></span>${btn('wm-save', `${ico('check')} ${wForm.mode === 'add' ? 'Dodaj do dashboardu' : 'Zapisz zmiany'}`, 'primary')}</div>
    </div></div>`;
}
A['wm-type'] = (el) => { const f = wForm.cfg; const keep = { title: f.title, sub: f.sub, id: f.id, size: f.size }; const n = wFix({ ...wDefault(el.dataset.t), ...keep, source: DTYPES[el.dataset.t].needs === 'query' || DTYPES[el.dataset.t].needs === 'heat' ? f.source : wDefault(el.dataset.t).source, metric: f.metric }); n.size = DTYPES[el.dataset.t].size; wForm.cfg = wFix(n); renderWModal(); };
C['wm-f'] = (el) => {
  const f = wForm.cfg; const k = el.dataset.f;
  if (k === 'cum') f.cum = el.checked; else if (k === 'hero') f.opts = { ...(f.opts || {}), hero: el.checked }; else if (k === 'limit') f.limit = Number(el.value); else f[k] = el.value;
  if (k === 'source') { f.groupBy = ''; f.split = ''; f.measure = ''; } wFix(f); renderWModal();
};
I['wm-title'] = (el) => { wForm.cfg.title = el.value; const h = $('#modal-root .wm-prev h3'); if (h) h.textContent = el.value || DTYPES[wForm.cfg.type].label; };
I['wm-sub'] = (el) => { wForm.cfg.sub = el.value; };
A['wm-save'] = () => {
  const f = wForm.cfg; const d = activeDash(); if (!d || !dashCanEdit()) return;
  const clean = clone(f); if (!clean.title) clean.title = DTYPES[clean.type].label;
  if (wForm.mode === 'add') d.widgets.push(clean); else { const i = d.widgets.findIndex((w) => w.id === clean.id); if (i >= 0) d.widgets[i] = clean; }
  closeModal(); wForm = null; commit({ only: 'main' }); toast('Zapisano widżet');
};

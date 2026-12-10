'use strict';
/* Menedżerski Panel Zarządzania — dashboardy: źródła danych, zapytania i metryki.
   Szef widzi całość (z filtrem osoby), osoba z zespołu tylko swoje zadania, spotkania i ryzyka. */

const DRANGES = [['all', 'Cały okres'], ['project', 'Badanie jesienne'], ['last90', 'Ostatnie 90 dni'], ['last30', 'Ostatnie 30 dni'], ['next90', 'Najbliższe 90 dni']];
function rangeBounds(r) {
  const t = todayStr(); const pj = project();
  switch (r) {
    case 'project': return [pj.start || '0000-00-00', pj.end || '9999-12-31'];
    case 'last90': return [addDays(t, -89), t];
    case 'last30': return [addDays(t, -29), t];
    case 'next90': return [t, addDays(t, 90)];
    default: return ['0000-00-00', '9999-12-31'];
  }
}
/* Wiersz bez daty należy do zakresu 'all' (b[0] === '0000-00-00', zob. rangeBounds),
   ale do żadnego węższego zakresu — inaczej zadania/wydatki bez terminu
   zawyżałyby każdy zakres czasowy i łamały wykresy miesięczne. */
const dInRange = (d, b) => (!d ? b[0] === '0000-00-00' : (d >= b[0] && d <= b[1]));
const dPerson = () => (isBoss() ? ui.dashPerson || '' : ui.me);
const dHasPerson = (ids) => { const p = dPerson(); return !p || (ids || []).includes(p); };
const monthLbl = (ym) => `${MON_SHORT[Number(ym.slice(5, 7)) - 1]} ${ym.slice(2, 4)}`;
const fmtNum = (n) => new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 }).format(n);
const fmtCompact = (n) => (Math.abs(n) >= 10000 ? `${fmtNum(Math.round(n / 100) / 10)} tys.` : fmtNum(n));

/* ---------- klasyfikacje ---------- */
function meetingType(m) {
  const t = norm(m.title);
  if (/stand-?up/.test(t)) return 'Stand-upy';
  if (/1:1/.test(t)) return 'Rozmowy 1:1';
  if (/przeglad (tygodniowy|miesieczny|wynikow|srodokresowy|polroczny)|ocena okresowa|retrospektyw|podsumowanie/.test(t)) return 'Przeglądy';
  if (/call|klient|prezentacja|przekazanie raportu|uzgodnienie wizyt|eskalacja|zarzad|negocjacje|umow|ofert|zapytanie/.test(t)) return 'Klienci i kierownictwo';
  if (/szkolenie|warsztat|odprawa|kick-off|przygotowanie zespolu/.test(t)) return 'Szkolenia i warsztaty';
  if (/rekrutac/.test(t)) return 'Rekrutacja';
  if (/debriefing|jakosci|logger|kalibrac|wybor dostawcy/.test(t)) return 'Jakość i dane';
  return 'Pozostałe';
}
const MEETING_TYPES = ['Przeglądy', 'Stand-upy', 'Klienci i kierownictwo', 'Rozmowy 1:1', 'Szkolenia i warsztaty', 'Jakość i dane', 'Rekrutacja', 'Pozostałe'];
function expenseCat(e) {
  const n = norm(e.name);
  if (/honorari|podwykonaw|audytor zewn/.test(n)) return 'Honoraria i podwykonawcy';
  if (/dojazd|paliw/.test(n)) return 'Dojazdy i paliwo';
  if (/nocleg/.test(n)) return 'Noclegi';
  if (/logger|sprzet|aplikacj|licencj|narzedzi|oprogramow/.test(n)) return 'Sprzęt i narzędzia';
  if (/szkolen/.test(n)) return 'Szkolenia';
  if (/ubezpiecz/.test(n)) return 'Ubezpieczenia';
  if (/raport|rynk|branz|analiz/.test(n)) return 'Analizy i raporty';
  return 'Pozostałe';
}
const lateLabel = (c) => (isCardClosed(c) ? 'Zamknięte' : dueState(c) === 'overdue' ? 'Po terminie' : 'W terminie');
const taskPeriodLabel = (c) => ({ past: 'Historia', now: 'Bieżące', future: 'Zaplanowane' }[taskPeriod(c)]);
const visitsOf = (c) => { let t = 0, d = 0; (c.checklists || []).forEach((cl) => { if (/wizyty/i.test(cl.title)) { t += cl.items.length; d += cl.items.filter((i) => i.done).length; } }); return { t, d }; };

/* ---------- wiersze źródeł ---------- */
function dashTaskCards() {
  let a = scopeCards(allTasks());
  if (isBoss() && ui.dashPerson) a = a.filter((c) => (c.members || []).includes(ui.dashPerson));
  return a;
}
function tasksRows(b) {
  return dashTaskCards().filter((c) => dInRange(c.due, b)).map((c) => {
    const p = cardProgress(c);
    return {
      id: c.id, title: c.title, status: (S.lists[c.listId] || {}).title || '—', closed: isCardClosed(c), person: (c.members || []).length ? (c.members || []).map(firstName) : ['Bez właściciela'],
      area: (c.labels || []).length ? (c.labels || []).map((id) => (labelOf(null, id) || {}).name).filter(Boolean) : ['Bez obszaru'], phase: ((S.meta.phases || []).find((x) => x.id === c.phase) || {}).name || '—',
      month: (c.due || '').slice(0, 7), day: c.due || '', period: taskPeriodLabel(c), late: lateLabel(c), progress: p.total ? Math.round((p.done / p.total) * 100) : (isCardClosed(c) ? 100 : 0),
    };
  });
}
function meetingsRows(b) {
  return scopeMeetings(Object.values(S.meetings)).filter((m) => dInRange(m.date, b) && dHasPerson([...(m.participants || []), m.organizer])).map((m) => ({
    id: m.id, title: m.title, month: m.date.slice(0, 7), day: m.date, type: meetingType(m), room: m.room || '—', weekday: DOW_LONG[dowIdx(m.date)], wd: dowIdx(m.date),
    status: m.status === 'done' ? 'Odbyte' : 'Zaplanowane', organizer: firstName(m.organizer), hours: Math.round(((timeToMin(m.end) - timeToMin(m.start)) / 60) * 100) / 100, people: (m.participants || []).length,
    person: (m.participants || []).map(firstName),
  }));
}
function expensesRows(b) {
  const pj = project();
  return ((S.meta.budget || {}).expenses || []).filter((e) => dInRange(e.date, b)).map((e) => ({ id: e.id, title: e.name, month: (e.date || '').slice(0, 7), day: e.date, category: expenseCat(e), amount: Number(e.amount) || 0, scope: (e.date || '') >= (pj.start || '') ? 'Badanie jesienne' : 'Przed badaniem jesiennym' }));
}
function risksRows() {
  return risksSorted().filter((r) => isBoss() ? dHasPerson(r.owners) : (r.owners || []).includes(ui.me)).map((r) => ({
    id: r.id, title: `${r.code} ${r.title}`, level: RISK_LABEL[riskLevel(riskScore(r))], score: riskScore(r), owner: (r.owners || []).length ? (r.owners || []).map(firstName) : ['Bez właściciela'], status: r.status === 'closed' ? 'Zamknięte' : 'Otwarte',
  }));
}
function clientsRows(b) {
  return dashTaskCards().filter((c) => /— audyt/i.test(c.title) && !c.stage && !c.hist && dInRange(c.due, b)).map((c) => {
    const v = visitsOf(c); const p = cardProgress(c);
    return { id: c.id, title: c.title.replace(/\s+—.*$/, ''), status: (S.lists[c.listId] || {}).title || '—', owner: (c.members || []).map(firstName), month: (c.due || '').slice(0, 7), due: c.due, late: lateLabel(c), progress: p.total ? Math.round((p.done / p.total) * 100) : 0, visitsDone: v.d, visitsTotal: v.t, closed: isCardClosed(c) };
  });
}

/* ---------- opis źródeł: wymiary i miary ---------- */
const statusOrder = () => statusLists().map((l) => l.title);
const DSRC = {
  tasks: {
    label: 'Zadania', rows: tasksRows,
    dims: {
      status: { label: 'Status', get: (r) => r.status, order: statusOrder }, person: { label: 'Osoba', get: (r) => r.person }, area: { label: 'Obszar', get: (r) => r.area },
      phase: { label: 'Faza projektu', get: (r) => r.phase, order: () => (S.meta.phases || []).map((p) => p.name) }, month: { label: 'Miesiąc terminu', kind: 'time', get: (r) => r.month },
      late: { label: 'Terminowość', get: (r) => r.late, order: () => ['Zamknięte', 'W terminie', 'Po terminie'] }, period: { label: 'Okres', get: (r) => r.period, order: () => ['Historia', 'Bieżące', 'Zaplanowane'] },
    },
    measures: { count: { label: 'Liczba zadań', agg: 'count', fmt: fmtNum }, progress: { label: 'Średni postęp (%)', agg: 'avg', field: 'progress', fmt: (v) => `${fmtNum(v)}%` } },
  },
  meetings: {
    label: 'Spotkania', rows: meetingsRows,
    dims: {
      month: { label: 'Miesiąc', kind: 'time', get: (r) => r.month }, type: { label: 'Rodzaj spotkania', get: (r) => r.type, order: () => MEETING_TYPES }, room: { label: 'Miejsce', get: (r) => r.room },
      weekday: { label: 'Dzień tygodnia', get: (r) => r.weekday, order: () => DOW_LONG.slice(0, 5) }, status: { label: 'Stan', get: (r) => r.status, order: () => ['Odbyte', 'Zaplanowane'] }, organizer: { label: 'Organizator', get: (r) => r.organizer },
      person: { label: 'Uczestnik', get: (r) => r.person },
    },
    measures: { count: { label: 'Liczba spotkań', agg: 'count', fmt: fmtNum }, hours: { label: 'Czas spotkań (godz.)', agg: 'sum', field: 'hours', fmt: (v) => `${fmtNum(v)} godz.` }, people: { label: 'Średnia liczba uczestników', agg: 'avg', field: 'people', fmt: fmtNum } },
  },
  expenses: {
    label: 'Wydatki', boss: true, rows: expensesRows,
    dims: { month: { label: 'Miesiąc', kind: 'time', get: (r) => r.month }, category: { label: 'Kategoria', get: (r) => r.category }, scope: { label: 'Okres', get: (r) => r.scope, order: () => ['Przed badaniem jesiennym', 'Badanie jesienne'] } },
    measures: { amount: { label: 'Kwota wydatków', agg: 'sum', field: 'amount', fmt: (v) => money(v) }, count: { label: 'Liczba pozycji', agg: 'count', fmt: fmtNum } },
  },
  risks: {
    label: 'Ryzyka', rows: risksRows,
    dims: { level: { label: 'Poziom ryzyka', get: (r) => r.level, order: () => ['Krytyczny', 'Wysoki', 'Umiarkowany', 'Niski'] }, owner: { label: 'Właściciel', get: (r) => r.owner }, status: { label: 'Stan', get: (r) => r.status } },
    measures: { count: { label: 'Liczba ryzyk', agg: 'count', fmt: fmtNum }, score: { label: 'Średnia ocena', agg: 'avg', field: 'score', fmt: fmtNum } },
  },
  clients: {
    label: 'Zlecenia klientów (21 sieci)', rows: clientsRows,
    dims: { status: { label: 'Status', get: (r) => r.status, order: statusOrder }, owner: { label: 'Opiekun', get: (r) => r.owner }, month: { label: 'Miesiąc terminu', kind: 'time', get: (r) => r.month }, late: { label: 'Terminowość', get: (r) => r.late, order: () => ['Zamknięte', 'W terminie', 'Po terminie'] } },
    measures: { count: { label: 'Liczba zleceń', agg: 'count', fmt: fmtNum }, progress: { label: 'Średni postęp (%)', agg: 'avg', field: 'progress', fmt: (v) => `${fmtNum(v)}%` }, visits: { label: 'Wykonane wizyty', agg: 'sum', field: 'visitsDone', fmt: fmtNum } },
  },
};
const dashSourceOptions = () => Object.entries(DSRC).filter(([, s]) => !s.boss || isBoss()).map(([k, s]) => [k, s.label]);

/* ---------- zapytanie: kategorie × serie ---------- */
function monthsBetween(a, b) { const out = []; let [y, m] = a.split('-').map(Number); const [y2, m2] = b.split('-').map(Number); while (y < y2 || (y === y2 && m <= m2)) { out.push(`${y}-${String(m).padStart(2, '0')}`); m++; if (m > 12) { m = 1; y++; } } return out; }
function dashQuery(cfg) {
  const src = DSRC[cfg.source]; if (!src) return { empty: true, cats: [], series: [], total: 0 };
  if (src.boss && !isBoss()) return { locked: true, cats: [], series: [], total: 0 };
  const rows = src.rows(rangeBounds(ui.dashRange || 'all'));
  const dim = src.dims[cfg.groupBy] || Object.values(src.dims)[0]; const spl = cfg.split && cfg.split !== cfg.groupBy ? src.dims[cfg.split] : null;
  const ms = src.measures[cfg.measure] || Object.values(src.measures)[0];
  const cell = new Map(); const catTot = new Map(); const serTot = new Map();
  const list = (d, r) => { const v = d.get(r); return (Array.isArray(v) ? v : [v]).filter((x) => x !== undefined && x !== null && x !== ''); };
  rows.forEach((r) => list(dim, r).forEach((c) => (spl ? list(spl, r) : ['_']).forEach((s) => {
    const k = c + '\u0001' + s; const a = cell.get(k) || { sum: 0, n: 0 }; a.n++; a.sum += ms.agg === 'count' ? 1 : Number(r[ms.field]) || 0; cell.set(k, a);
    const w = ms.agg === 'count' ? 1 : Number(r[ms.field]) || 0; catTot.set(c, (catTot.get(c) || 0) + w); serTot.set(s, (serTot.get(s) || 0) + w);
  })));
  const val = (c, s) => { const a = cell.get(c + '\u0001' + s); if (!a) return 0; return ms.agg === 'avg' ? Math.round((a.sum / a.n) * 10) / 10 : Math.round(a.sum * 100) / 100; };
  /* kategorie */
  let cats = [...catTot.keys()].filter(Boolean);
  if (dim.kind === 'time') { cats.sort(); if (cats.length) cats = monthsBetween(cats[0], cats[cats.length - 1]); }
  else if (dim.order) { const ord = dim.order(); cats = ord.filter((x) => catTot.has(x)).concat(cats.filter((x) => !ord.includes(x))); }
  else cats.sort((a, b) => (catTot.get(b) - catTot.get(a)) || a.localeCompare(b, 'pl'));
  /* serie */
  let sers = spl ? [...serTot.keys()] : ['_'];
  if (spl) { if (spl.kind === 'time') sers.sort(); else if (spl.order) { const ord = spl.order(); sers = ord.filter((x) => serTot.has(x)).concat(sers.filter((x) => !ord.includes(x))); } else sers.sort((a, b) => (serTot.get(b) - serTot.get(a)) || a.localeCompare(b, 'pl')); }
  const foldable = ms.agg !== 'avg';
  const lim = Math.max(0, Number(cfg.limit) || 0);
  const catRows = cats.map((c) => ({ key: c, label: dim.kind === 'time' ? monthLbl(c) : c, vals: sers.map((s) => val(c, s)) }));
  let catsOut = catRows;
  if (dim.kind !== 'time' && lim && catRows.length > lim) {
    const keep = catRows.slice(0, lim); const rest = catRows.slice(lim);
    if (foldable) keep.push({ key: '_other', label: 'Inne', vals: sers.map((_, i) => sum(rest, (r) => r.vals[i])) });
    catsOut = keep;
  }
  let serOut = sers.map((s, i) => ({ key: s, label: spl ? (spl.kind === 'time' ? monthLbl(s) : s) : ms.label, values: catsOut.map((c) => c.vals[i]) }));
  if (spl && serOut.length > 7 && foldable) {
    const keep = serOut.slice(0, 6); const rest = serOut.slice(6);
    keep.push({ key: '_other', label: 'Inne', values: catsOut.map((_, i) => sum(rest, (s) => s.values[i])) }); serOut = keep;
  }
  if (cfg.cum && dim.kind === 'time' && ms.agg !== 'avg') serOut.forEach((s) => { let acc = 0; s.values = s.values.map((v) => { acc += v; return Math.round(acc * 100) / 100; }); });
  const total = ms.agg === 'avg' ? (rows.length ? Math.round((sum(rows, (r) => Number(r[ms.field]) || 0) / rows.length) * 10) / 10 : 0) : Math.round(sum(serOut, (s) => sum(s.values)) * 100) / 100;
  return { cats: catsOut.map((c) => ({ key: c.key, label: c.label })), series: serOut, total, ms, dim, spl, n: rows.length, rows };
}

/* ---------- metryki pojedyncze (kafelki, mierniki) ---------- */
function monthBuckets(count, endYm) { const e = endYm || todayStr().slice(0, 7); const start = (() => { let [y, m] = e.split('-').map(Number); m -= count - 1; while (m < 1) { m += 12; y--; } return `${y}-${String(m).padStart(2, '0')}`; })(); return monthsBetween(start, e); }
const closedPerMonth = (tasks, months) => months.map((ym) => tasks.filter((c) => isCardClosed(c) && (c.closedAt || '').slice(0, 7) === ym).length);
function myPendingRequests() { return Object.values(S.cards).filter((c) => !c.archived && c.decision && c.decision.by === ui.me && c.decision.status === 'pending'); }
const DMETRICS = {
  done_pct: () => { const t = dashTaskCards().filter((c) => taskPeriod(c) === 'now'); const d = t.filter(isCardClosed).length; return { label: 'Zadania zakończone', value: t.length ? Math.round((d / t.length) * 100) : 0, unit: '%', sub: `${d} z ${t.length} zadań bieżącego badania`, gauge: { max: 100, target: 100, mode: 'atleast', warn: 40 } }; },
  open: () => { const t = dashTaskCards().filter((c) => taskPeriod(c) === 'now' && !isCardClosed(c)); const o = t.filter((c) => dueState(c) === 'overdue').length; const all = dashTaskCards().filter((c) => taskPeriod(c) === 'now').length; return { label: 'Otwarte zadania', value: t.length, sub: o ? `w tym ${o} po terminie` : 'żadne nie jest po terminie', status: o ? 'warn' : 'ok', meter: { pct: all ? (t.length / all) * 100 : 0, label: `${t.length} z ${all} zadań bieżącego badania` } }; },
  overdue: () => { const o = dashTaskCards().filter((c) => taskPeriod(c) === 'now' && !isCardClosed(c) && dueState(c) === 'overdue').length; const op = dashTaskCards().filter((c) => taskPeriod(c) === 'now' && !isCardClosed(c)).length; return { label: 'Po terminie', value: o, sub: o ? 'wymaga reakcji' : 'brak zaległości', status: o ? 'bad' : 'ok', meter: { pct: op ? (o / op) * 100 : 0, label: `${o} z ${op} otwartych zadań`, bad: true } }; },
  decisions: () => (isBoss() ? { label: 'Czeka na decyzję Szefa', value: decisionsPending().length, sub: 'prośby zespołu', status: decisionsPending().length ? 'warn' : 'ok', meter: (() => { const r = decisionsResolved().length, p = decisionsPending().length; return { pct: r + p ? (r / (r + p)) * 100 : 0, label: `rozpatrzono ${r} z ${r + p} próśb` }; })() } : { label: 'Moje prośby do Szefa', value: myPendingRequests().length, sub: 'czekają na decyzję', status: myPendingRequests().length ? 'warn' : 'ok' }),
  week: () => { const t = todayStr(); const n = dashTaskCards().filter((c) => !isCardClosed(c) && c.due && c.due >= t && c.due <= addDays(t, 7)).length; const op = dashTaskCards().filter((c) => taskPeriod(c) === 'now' && !isCardClosed(c)).length; return { label: 'Terminy w 7 dni', value: n, sub: 'otwarte zadania z terminem w tym tygodniu', meter: { pct: op ? (n / op) * 100 : 0, label: `${n} z ${op} otwartych zadań` } }; },
  meet7: () => { const t = todayStr(); const ms = scopeMeetings(Object.values(S.meetings)).filter((m) => m.date >= t && m.date <= addDays(t, 7) && dHasPerson([...(m.participants || []), m.organizer])); const months = monthBuckets(8); return { label: 'Spotkania w 7 dni', value: ms.length, sub: `${fmtNum(Math.round(sum(ms, (m) => (timeToMin(m.end) - timeToMin(m.start)) / 60) * 10) / 10)} godz. w kalendarzu`, spark: months.map((ym) => scopeMeetings(Object.values(S.meetings)).filter((m) => m.date.slice(0, 7) === ym).length), sparkLabels: months.map(monthLbl) }; },
  done_total: () => { const all = dashTaskCards(); const months = monthBuckets(10); const spark = closedPerMonth(all, months); return { label: 'Zadania zakończone w 2026', value: all.filter(isCardClosed).length, sub: `${spark[spark.length - 1]} w tym miesiącu`, spark, sparkLabels: months.map(monthLbl), delta: spark.length > 1 ? spark[spark.length - 1] - spark[spark.length - 2] : null, deltaGood: 'up' }; },
  budget_used: () => { if (!isBoss()) return { locked: true, label: 'Wykorzystanie budżetu' }; const b = budgetInfo(); return { label: 'Wykorzystanie budżetu', value: b.usedPct, unit: '%', sub: `przy ${b.timePct}% upływu czasu`, status: b.pace > b.tolerance ? 'bad' : b.pace > 0 ? 'warn' : 'ok', gauge: { max: 100, target: b.timePct, mode: 'atmost', targetLabel: `upływ czasu ${b.timePct}%`, warn: Math.max(0, b.timePct - 0) } }; },
  budget_spent: () => { if (!isBoss()) return { locked: true, label: 'Wydatki projektu' }; const b = budgetInfo(); const months = monthBuckets(8); const pj = project(); const ex = ((S.meta.budget || {}).expenses || []).filter((e) => (e.date || '') >= (pj.start || '')); return { label: 'Wydatki projektu', value: b.actual, money: true, sub: `z budżetu ${money(b.estimate)}`, spark: months.map((ym) => sum(ex.filter((e) => (e.date || '').slice(0, 7) === ym), (e) => Number(e.amount) || 0)), sparkLabels: months.map(monthLbl) }; },
  visits: () => { const t = dashTaskCards().filter((c) => taskPeriod(c) === 'now'); let d = 0, tot = 0; t.forEach((c) => { const v = visitsOf(c); d += v.d; tot += v.t; }); const planned = isBoss() && !ui.dashPerson ? 105 : tot; return { label: 'Placówki zbadane', value: d, sub: `z ${planned} zaplanowanych`, gauge: { max: planned || 1, target: planned || 1, mode: 'atleast', warn: Math.round((planned || 1) * 0.4) } }; },
  crit_risks: () => { const r = risksRows().filter((x) => x.status === 'Otwarte' && x.score >= 15).length; const op = risksRows().filter((x) => x.status === 'Otwarte').length; return { label: isBoss() ? 'Ryzyka krytyczne' : 'Moje ryzyka krytyczne', value: r, sub: `${op} otwartych w rejestrze`, status: r ? 'warn' : 'ok', meter: { pct: op ? (r / op) * 100 : 0, label: `${r} z ${op} ryzyk to ryzyka krytyczne`, bad: true } }; },
};
function dashKpiList() { return isBoss() ? ((S.meta.scorecard || {}).rows || []) : []; }
function dashMetric(key) {
  if (key && key.startsWith('kpi:')) {
    const row = dashKpiList().find((r) => r.id === key.slice(4)); if (!row) return { label: 'Wskaźnik', locked: !isBoss(), value: 0 };
    const e = kpiEval(row); const hist = ((S.meta.kpiHistory || {})[row.id] || []).map((p) => p[1]); const spark = e.cur !== null && hist.length ? hist.concat([e.cur]) : null;
    const max = row.unit === '%' ? 100 : row.unit === '/5' ? 5 : row.target * 1.2;
    return { label: row.name.replace(/\s*\(.*\)$/, ''), value: e.cur === null ? 0 : e.cur, unit: row.unit === 'pp' ? ' pp' : row.unit, sub: `cel ${row.mode === 'atmost' ? '≤' : '≥'} ${row.target}${row.unit && row.unit !== '/5' ? ' ' + row.unit : row.unit === '/5' ? '/5' : ''}`, spark, sparkLabels: spark ? spark.map((_, i) => (i === spark.length - 1 ? 'teraz' : monthLbl(((S.meta.kpiHistory || {})[row.id][i] || ['2026-01'])[0]))) : null, status: e.st === 'ok' ? 'ok' : e.st === 'off' ? 'bad' : null, gauge: { max, target: row.target, mode: row.mode, warn: row.mode === 'atleast' ? row.target * 0.85 : row.target * 1.3 }, delta: spark && spark.length > 1 ? Math.round((spark[spark.length - 1] - spark[spark.length - 2]) * 10) / 10 : null, deltaGood: row.mode === 'atmost' ? 'down' : 'up' };
  }
  const f = DMETRICS[key]; return f ? f() : { label: 'Metryka', value: 0 };
}
const dashMetricOptions = () => [['done_pct', 'Zadania zakończone (%)'], ['done_total', 'Zadania zakończone w 2026'], ['open', 'Otwarte zadania'], ['overdue', 'Po terminie'], ['week', 'Terminy w 7 dni'], ['meet7', 'Spotkania w 7 dni'], ['visits', 'Placówki zbadane'], ['decisions', isBoss() ? 'Czeka na decyzję Szefa' : 'Moje prośby do Szefa'], ['crit_risks', 'Ryzyka krytyczne'], ...(isBoss() ? [['budget_used', 'Wykorzystanie budżetu'], ['budget_spent', 'Wydatki projektu'], ...dashKpiList().map((r) => ['kpi:' + r.id, 'Wskaźnik: ' + r.name.replace(/\s*\(.*\)$/, '')])] : [])];
const dashGaugeOptions = () => dashMetricOptions().filter(([k]) => dashMetric(k).gauge);

/* ---------- zespół: obciążenie osób (radar, ranking) ---------- */
function teamRows() {
  if (!isBoss()) return [];
  const t = todayStr(); const tasks = taskCards(); const meets = Object.values(S.meetings);
  return members().map((m) => {
    const mine = tasks.filter((c) => (c.members || []).includes(m.id)); const open = mine.filter((c) => !isCardClosed(c));
    const hist = allTasks().filter((c) => c.hist && (c.members || []).includes(m.id)).length;
    return { id: m.id, name: m.name, first: m.name.split(' ')[0], role: m.role || '', open: open.length, overdue: open.filter((c) => dueState(c) === 'overdue').length, done: mine.filter(isCardClosed).length, hist,
      meetings: meets.filter((x) => x.date >= t && x.date <= addDays(t, 30) && (x.participants || []).includes(m.id)).length, risks: risksSorted().filter((r) => r.status !== 'closed' && (r.owners || []).includes(m.id)).length, decisions: tasks.filter((c) => c.decision && c.decision.by === m.id && c.decision.status === 'pending').length };
  });
}

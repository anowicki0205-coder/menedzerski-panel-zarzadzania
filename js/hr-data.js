'use strict';
/* Menedżerski Panel Zarządzania — Kadry i urlopy: dane fikcyjne (profile, urlopy, tryb pracy, wynagrodzenia) i obliczenia.
   Wszystkie dane są wymyślone. Zapisują się w danych panelu (meta.hr) i tworzą się przy pierwszym wejściu w widok. */

const HR_HOLIDAYS = new Set(['2026-01-01', '2026-01-06', '2026-04-05', '2026-04-06', '2026-05-01', '2026-05-03', '2026-05-24', '2026-06-04', '2026-08-15', '2026-11-01', '2026-11-11', '2026-12-24', '2026-12-25', '2026-12-26', '2027-01-01', '2027-01-06']);
const isWorkday = (d) => dowIdx(d) < 5 && !HR_HOLIDAYS.has(d);
function workdaysBetween(a, b) { let n = 0; if (!a || !b || a > b) return 0; for (let d = a; d <= b; d = addDays(d, 1)) if (isWorkday(d)) n++; return n; }
const LEAVE_TYPES = {
  vac: { label: 'Urlop wypoczynkowy', balance: true, color: '#6a4ce2', icon: 'sun' },
  demand: { label: 'Urlop na żądanie', balance: true, limit: 4, color: '#9a7bf0', icon: 'zap' },
  occ: { label: 'Urlop okolicznościowy', balance: false, color: '#ee7fac', icon: 'star' },
  sick: { label: 'Zwolnienie lekarskie (L4)', balance: false, color: '#dc3c3d', icon: 'warn' },
  care: { label: 'Opieka nad dzieckiem (art. 188 KP)', balance: false, limit: 2, color: '#f2a600', icon: 'user' },
  train: { label: 'Szkolenie / delegacja', balance: false, color: '#00b894', icon: 'briefcase' },
};
const LEAVE_STATUS = { pending: ['Czeka na decyzję', 'acc'], approved: ['Zatwierdzony', 'ok'], rejected: ['Odrzucony', 'bad'], cancelled: ['Anulowany', ''] };
const WORK_MODES = { office: ['Biuro', '#6a4ce2', 'door'], remote: ['Zdalnie', '#00b894', 'cloud'], field: ['Teren', '#f2a600', 'pin'], off: ['Urlop', '#ee7fac', 'sun'], sick: ['L4', '#dc3c3d', 'warn'], hol: ['Święto', '#b9afd6', 'flag'] };
const HR_MIN_OFFICE = 2; // polityka: minimum dni w biurze w tygodniu

/* profile osób (fikcyjne) */
const HR_PEOPLE = {
  boss: { pos: 'Dyrektor ds. badań', dept: 'Zarząd', hired: '2019-02-01', contract: 'Umowa o pracę na czas nieokreślony', loc: 'Warszawa, biuro główne', manager: 'Zarząd', ent: 26, carried: 2, base: 18500, allow: [['Dodatek funkcyjny', 1500]], bonusPct: 16, grade: 'M3', band: [15000, 24000], benefits: ['Pakiet medyczny premium', 'Multisport', 'Samochód służbowy', 'PPK 2% + 1,5%', 'Ubezpieczenie grupowe'], train: 6000, trainUsed: 2400, rating: 4.5, pattern: ['office', 'office', 'remote', 'office', 'remote'] },
  m_kw: { pos: 'Koordynator projektu', dept: 'Badania i operacje', hired: '2021-09-01', contract: 'Umowa o pracę na czas nieokreślony', loc: 'Warszawa, biuro główne', manager: 'Szef', ent: 26, carried: 3, base: 11200, allow: [['Dodatek koordynacyjny', 600]], bonusPct: 10, grade: 'S2', band: [9000, 14000], benefits: ['Pakiet medyczny', 'Multisport (50%)', 'PPK 2% + 1,5%'], train: 3000, trainUsed: 1200, rating: 4.4, pattern: ['office', 'office', 'remote', 'office', 'remote'] },
  m_tz: { pos: 'Kierownik badań terenowych', dept: 'Badania i operacje', hired: '2022-03-14', contract: 'Umowa o pracę na czas nieokreślony', loc: 'Warszawa i teren', manager: 'Szef', ent: 26, carried: 1, base: 9800, allow: [['Ryczałt za dojazdy', 700], ['Dodatek terenowy', 400]], bonusPct: 12, grade: 'S2', band: [8500, 13000], benefits: ['Pakiet medyczny', 'Multisport (50%)', 'PPK 2% + 1,5%', 'Telefon służbowy'], train: 3000, trainUsed: 800, rating: 4.2, pattern: ['field', 'field', 'office', 'field', 'remote'] },
  m_ml: { pos: 'Analityk danych', dept: 'Dane i analizy', hired: '2023-01-09', contract: 'Umowa o pracę na czas nieokreślony', loc: 'Warszawa, biuro główne', manager: 'Szef', ent: 20, carried: 0, base: 10400, allow: [], bonusPct: 10, grade: 'S1', band: [8000, 12500], benefits: ['Pakiet medyczny', 'Multisport (50%)', 'PPK 2% + 1,5%', 'Budżet na sprzęt'], train: 3000, trainUsed: 2100, rating: 4.6, pattern: ['remote', 'office', 'remote', 'remote', 'office'] },
  m_ek: { pos: 'Metodolog', dept: 'Badania i operacje', hired: '2020-06-01', contract: 'Umowa o pracę na czas nieokreślony', loc: 'Warszawa, biuro główne', manager: 'Szef', ent: 26, carried: 2, base: 11300, allow: [], bonusPct: 10, grade: 'S2', band: [9000, 14000], benefits: ['Pakiet medyczny', 'Multisport (50%)', 'PPK 2% + 1,5%'], train: 3000, trainUsed: 1500, rating: 4.7, pattern: ['office', 'remote', 'office', 'remote', 'remote'] },
  m_nd: { pos: 'Opiekun klienta', dept: 'Relacje z klientami', hired: '2024-02-05', contract: 'Umowa o pracę na czas określony do 2027-02-04', loc: 'Warszawa, biuro główne', manager: 'Szef', ent: 20, carried: 0, base: 8600, allow: [['Premia za utrzymanie klientów', 500]], bonusPct: 14, grade: 'S1', band: [7000, 11000], benefits: ['Pakiet medyczny', 'Multisport (50%)', 'PPK 2% + 1,5%'], train: 2500, trainUsed: 600, rating: 4.1, pattern: ['office', 'office', 'office', 'remote', 'remote'] },
};
/* wnioski: [id, osoba, rodzaj, od, do, status, notatka, złożono, rozpatrzono, uwagi szefa, zastępca] */
const HR_REQS = [
  ['r01', 'm_kw', 'vac', '2026-01-02', '2026-01-02', 'approved', 'Długi weekend noworoczny', '2025-12-10', '2025-12-11', '', 'm_ek'], ['r02', 'm_kw', 'sick', '2026-03-02', '2026-03-04', 'approved', 'Grypa', '2026-03-02', '2026-03-02', 'Zdrowia!', ''], ['r03', 'm_kw', 'vac', '2026-04-07', '2026-04-10', 'approved', 'Święta wielkanocne', '2026-03-10', '2026-03-11', '', 'm_nd'],
  ['r04', 'm_kw', 'vac', '2026-07-13', '2026-07-24', 'approved', 'Urlop letni', '2026-05-18', '2026-05-19', 'Miłego wypoczynku', 'm_ek'], ['r05', 'm_kw', 'demand', '2026-09-14', '2026-09-14', 'approved', 'Sprawy rodzinne', '2026-09-14', '2026-09-14', '', ''], ['r06', 'm_kw', 'vac', '2026-12-28', '2026-12-31', 'approved', 'Przerwa świąteczna', '2026-10-05', '2026-10-06', '', 'm_nd'], ['r07', 'm_kw', 'vac', '2027-02-01', '2027-02-05', 'pending', 'Ferie zimowe z dziećmi', '2026-11-16', '', '', 'm_nd'],
  ['r08', 'm_tz', 'vac', '2026-02-16', '2026-02-20', 'approved', 'Ferie zimowe', '2026-01-12', '2026-01-13', '', 'm_ek'], ['r09', 'm_tz', 'occ', '2026-06-12', '2026-06-12', 'approved', 'Ślub brata (2 dni urlopu okolicznościowego)', '2026-05-28', '2026-05-29', '', ''], ['r10', 'm_tz', 'vac', '2026-08-03', '2026-08-14', 'approved', 'Wakacje', '2026-06-01', '2026-06-02', '', 'm_kw'], ['r11', 'm_tz', 'demand', '2026-10-21', '2026-10-21', 'approved', 'Awaria w domu', '2026-10-21', '2026-10-21', '', ''], ['r12', 'm_tz', 'vac', '2026-12-28', '2026-12-30', 'approved', 'Przerwa świąteczna', '2026-10-20', '2026-10-21', '', 'm_kw'],
  ['r13', 'm_ml', 'vac', '2026-03-23', '2026-03-27', 'approved', 'Wyjazd w góry', '2026-02-09', '2026-02-10', '', 'm_ek'], ['r14', 'm_ml', 'vac', '2026-07-27', '2026-08-07', 'approved', 'Urlop letni', '2026-05-25', '2026-05-26', '', 'm_ek'], ['r15', 'm_ml', 'sick', '2026-11-04', '2026-11-06', 'approved', 'Zapalenie zatok', '2026-11-04', '2026-11-04', '', ''], ['r16', 'm_ml', 'vac', '2026-12-21', '2026-12-23', 'pending', 'Przedłużenie przerwy świątecznej', '2026-11-18', '', '', 'm_ek'],
  ['r17', 'm_ek', 'vac', '2026-05-04', '2026-05-08', 'approved', 'Majówka', '2026-03-23', '2026-03-24', '', 'm_ml'], ['r18', 'm_ek', 'vac', '2026-08-17', '2026-08-28', 'approved', 'Urlop letni', '2026-06-08', '2026-06-09', '', 'm_ml'], ['r19', 'm_ek', 'care', '2026-10-12', '2026-10-12', 'approved', 'Opieka nad chorym dzieckiem', '2026-10-12', '2026-10-12', '', ''], ['r20', 'm_ek', 'vac', '2026-12-14', '2026-12-18', 'pending', 'Wyjazd rodzinny przed świętami', '2026-11-12', '', '', 'm_ml'],
  ['r21', 'm_nd', 'vac', '2026-02-02', '2026-02-03', 'approved', 'Dwa dni wolne', '2026-01-19', '2026-01-20', '', 'm_kw'], ['r22', 'm_nd', 'vac', '2026-06-22', '2026-06-26', 'approved', 'Wesele przyjaciół', '2026-04-27', '2026-04-28', '', 'm_kw'], ['r23', 'm_nd', 'vac', '2026-09-28', '2026-10-02', 'approved', 'Wyjazd', '2026-08-03', '2026-08-04', '', 'm_kw'], ['r24', 'm_nd', 'demand', '2026-11-20', '2026-11-20', 'approved', 'Sprawy urzędowe', '2026-11-20', '2026-11-20', '', ''], ['r25', 'm_nd', 'vac', '2026-12-29', '2026-12-31', 'approved', 'Przerwa świąteczna', '2026-10-26', '2026-10-27', '', 'm_kw'], ['r26', 'm_nd', 'vac', '2027-01-18', '2027-01-22', 'pending', 'Tydzień wolnego po sezonie', '2026-11-23', '', '', 'm_kw'],
  ['r27', 'boss', 'vac', '2026-03-30', '2026-04-03', 'approved', 'Wiosenny wyjazd', '2026-02-02', '2026-02-02', 'Zatwierdza zarząd', ''], ['r28', 'boss', 'vac', '2026-08-10', '2026-08-21', 'approved', 'Urlop letni', '2026-05-04', '2026-05-04', 'Zatwierdza zarząd', ''], ['r29', 'boss', 'train', '2026-10-27', '2026-10-28', 'approved', 'Konferencja branżowa (delegacja)', '2026-09-15', '2026-09-15', 'Zatwierdza zarząd', ''], ['r30', 'boss', 'vac', '2026-12-28', '2026-12-31', 'approved', 'Przerwa świąteczna', '2026-10-05', '2026-10-05', 'Zatwierdza zarząd', ''],
];
const HR_OVERRIDES = [ // dni, w których cały zespół jest w biurze, oraz pojedyncze wyjątki
  ['2026-12-03', 'office', ['boss', 'm_kw', 'm_tz', 'm_ml', 'm_ek', 'm_nd']], ['2026-12-17', 'office', ['boss', 'm_kw', 'm_tz', 'm_ml', 'm_ek', 'm_nd']], ['2026-12-22', 'office', ['boss', 'm_kw', 'm_tz', 'm_ml', 'm_ek', 'm_nd']],
  ['2026-11-30', 'office', ['m_ml']], ['2026-12-01', 'remote', ['m_kw']], ['2026-12-02', 'office', ['m_ek']], ['2026-12-07', 'field', ['m_tz', 'm_nd']], ['2026-12-08', 'remote', ['m_tz']],
];

function hrBuild() {
  const reqs = HR_REQS.map(([id, who, type, from, to, status, note, created, decided, dnote, deputy]) => ({ id, who, type, from, to, days: workdaysBetween(from, to), status, note, created, decidedAt: decided, decisionNote: dnote, deputy: deputy || '' }));
  const over = {}; HR_OVERRIDES.forEach(([d, mode, ids]) => { over[d] = over[d] || {}; ids.forEach((id) => { over[d][id] = mode; }); });
  return { v: 1, reqs, over, pattern: Object.fromEntries(Object.entries(HR_PEOPLE).map(([k, p]) => [k, p.pattern.slice()])) };
}
function ensureHr() {
  if (!S.meta || !S.meta.seeded) return;
  if (S.meta.hr && Array.isArray(S.meta.hr.reqs)) return;
  S.meta.hr = hrBuild(); if (!P.readOnly) commit({ only: 'none' });
}
const hrIds = () => ['boss', ...members().map((m) => m.id)];
const hrDefault = (id) => ({ pos: (memberById(id) || {}).role || 'Członek zespołu', dept: 'Badania i operacje', hired: '2025-01-02', contract: 'Umowa o pracę na czas określony', loc: 'Warszawa, biuro główne', manager: 'Szef', ent: 20, carried: 0, base: 8000, allow: [], bonusPct: 8, grade: 'S1', band: [6500, 10000], benefits: ['Pakiet medyczny', 'PPK 2% + 1,5%'], train: 2500, trainUsed: 0, rating: 4.0, pattern: ['office', 'office', 'remote', 'remote', 'remote'] });
const hrP = (id) => HR_PEOPLE[id] || hrDefault(id);
const hrReqs = () => ((S.meta.hr || {}).reqs || []);
const hrReqsOf = (id) => hrReqs().filter((r) => r.who === id).sort((a, b) => b.from.localeCompare(a.from));
const hrName = (id) => (id === 'boss' ? 'Szef' : (memberById(id) || {}).name || '—');
const hrFirst = (id) => (id === 'boss' ? 'Szef' : firstName(id));
const hrActive = (r) => r.status === 'approved' || r.status === 'pending';

/* saldo urlopu w roku (zatwierdzone: wykorzystane do dziś i zaplanowane; osobno wnioski oczekujące) */
/* zaległy urlop: w 2026 z danych kadrowych, w kolejnych latach to, co zostało z poprzedniego roku (zatwierdzone dni liczą się jako wykorzystane) */
function hrCarried(id, year) {
  const p = hrP(id); if (year <= 2026) return year === 2026 ? p.carried : 0;
  const y0 = `${year - 1}-01-01`, y1 = `${year - 1}-12-31`; let taken = 0;
  hrReqsOf(id).forEach((r) => { if (r.status !== 'approved' || !(LEAVE_TYPES[r.type] || {}).balance) return; const a = r.from < y0 ? y0 : r.from, b = r.to > y1 ? y1 : r.to; if (a <= b) taken += workdaysBetween(a, b); });
  return Math.max(0, p.ent + hrCarried(id, year - 1) - taken);
}
function hrBalance(id, year = Number(todayStr().slice(0, 4))) {
  const p = hrP(id); const t = todayStr(); const y0 = `${year}-01-01`, y1 = `${year}-12-31`; let used = 0, planned = 0, pending = 0, demand = 0, sick = 0, other = 0;
  hrReqsOf(id).forEach((r) => {
    if (r.status === 'cancelled' || r.status === 'rejected') return; const a = r.from < y0 ? y0 : r.from, b = r.to > y1 ? y1 : r.to; if (a > b) return;
    const meta = LEAVE_TYPES[r.type] || {}; const days = workdaysBetween(a, b);
    if (meta.balance) {
      if (r.status === 'pending') pending += days;
      else { if (a <= t) used += workdaysBetween(a, b < t ? b : t); if (b > t) planned += workdaysBetween(a > t ? a : addDays(t, 1), b); if (r.type === 'demand') demand += days; }
    }
    else if (r.status === 'approved') { if (r.type === 'sick') sick += days; else other += days; }
  });
  const carried = hrCarried(id, year); const total = p.ent + carried;
  return { total, entitlement: p.ent, carried, used, planned, pending, left: total - used - planned, leftAfterPending: total - used - planned - pending, demand, demandLimit: 4, sick, other };
}
function hrStatusOn(id, date) { // tryb pracy lub nieobecność w danym dniu
  if (HR_HOLIDAYS.has(date)) return 'hol'; if (dowIdx(date) >= 5) return 'weekend';
  const r = hrReqsOf(id).find((x) => x.status === 'approved' && x.from <= date && x.to >= date); if (r) return r.type === 'sick' ? 'sick' : (r.type === 'train' ? 'field' : 'off');
  const o = ((S.meta.hr.over || {})[date] || {})[id]; if (o) return o;
  return ((S.meta.hr.pattern || {})[id] || hrP(id).pattern)[dowIdx(date)] || 'office';
}

/* wynagrodzenie: wartości orientacyjne (uproszczone liczenie składek i podatku) */
function hrCalc(gross) {
  const zus = Math.round(gross * 0.1371 * 100) / 100; const hb = gross - zus; const health = Math.round(hb * 0.09 * 100) / 100; const pit = Math.max(0, Math.round((hb - 250) * 0.12 - 300)); const ppk = Math.round(gross * 0.02 * 100) / 100;
  return { gross, zus, health, pit, ppk, net: Math.round((gross - zus - health - pit - ppk) * 100) / 100 };
}
function hrPayslips(id) {
  const p = hrP(id); const t = todayStr(); const out = []; const allow = sum(p.allow, (a) => a[1]);
  for (let m = 1; m <= 14; m++) {
    const y = 2026 + Math.floor((m - 1) / 12), mo = ((m - 1) % 12) + 1; const ym = `${y}-${String(mo).padStart(2, '0')}`; let paid = `${ym}-28`; const last = new Date(y, mo, 0); paid = ymd(last); while (!isWorkday(paid)) paid = addDays(paid, -1);
    if (paid > t) continue;
    const bonus = mo % 3 === 0 ? Math.round((p.base * p.bonusPct) / 100 / 4 * (0.9 + (p.rating - 3) * 0.1)) : 0;
    const sickDays = hrReqsOf(id).filter((r) => r.type === 'sick' && r.status === 'approved' && r.from.slice(0, 7) === ym).reduce((a, r) => a + r.days, 0); const sickCut = Math.round((p.base / 30) * sickDays * 0.2);
    const gross = p.base + allow + bonus - sickCut; out.push({ ym, paid, base: p.base, allow, bonus, sickCut, ...hrCalc(gross) });
  }
  return out.reverse();
}
const hrNextPay = () => { const t = todayStr(); let d = ymd(new Date(Number(t.slice(0, 4)), Number(t.slice(5, 7)), 0)); while (!isWorkday(d)) d = addDays(d, -1); if (d < t) { const n = new Date(Number(t.slice(0, 4)), Number(t.slice(5, 7)) + 1, 0); d = ymd(n); while (!isWorkday(d)) d = addDays(d, -1); } return d; };
const hrSeniority = (id) => { const h = hrP(id).hired; const t = todayStr(); let y = Number(t.slice(0, 4)) - Number(h.slice(0, 4)); let m = Number(t.slice(5, 7)) - Number(h.slice(5, 7)); if (m < 0) { y--; m += 12; } return `${y} ${plural(y, 'rok', 'lata', 'lat')} ${m} ${plural(m, 'miesiąc', 'miesiące', 'miesięcy')}`; };
const zl = (n) => `${new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} zł`;

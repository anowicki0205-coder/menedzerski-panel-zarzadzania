'use strict';
/* Menedżerski Panel Zarządzania — symulacja dni pracy (dane demonstracyjne) i aktywność w projekcie.
   Przejście na kolejny dzień (albo dowolną datę) dopisuje zdarzenia scenariusza: zespół odhacza wizyty, zamyka raporty, zgłasza prośby o decyzję,
   rosną wydatki i ryzyka. Wszystko trafia do tych samych danych, które widać na każdym ekranie. */

const fmtDayLong = (s) => `${fmtDow(s)}, ${fmtLong(s)}`;

/* ---------- pomocnicze operacje scenariusza ---------- */
function simSay(id, by, text) {
  const c = S.cards[id]; if (!c) return false;
  if ((c.comments || []).some((x) => x.kind === 'comment' && x.by === by && x.text === text)) return false; // ten komentarz scenariusza już jest — ponowne odpalenie dnia go nie duplikuje
  c.comments.push({ id: uid('cm'), by, text, ts: stampIso(), kind: 'comment' }); c.updated = stampIso(); return true;
}
function simTick(id, re, n) {
  const c = S.cards[id]; if (!c) return 0;
  const cl = (c.checklists || []).find((x) => re.test(x.title)); if (!cl) return 0;
  let k = 0; for (const it of cl.items) { if (k >= n) break; if (!it.done) { it.done = true; k++; } }
  if (k) c.updated = stampIso();
  return k;
}
function simMove(id, tone, by) {
  const c = S.cards[id]; const l = listByTone(tone); if (!c || !l || c.listId === l.id) return false;
  setStatus(c, l.id, by); return true;
}
function simExpense(name, amount) {
  const d = todayStr();
  const ex = (S.meta.budget || {}).expenses || [];
  if (ex.some((e) => e.name === name && Number(e.amount) === Number(amount) && e.date === d)) return false; // ten sam wydatek już dopisany tego dnia — nie duplikuj
  S.meta.budget.expenses.push({ id: uid('e'), date: d, name, amount }); return true;
}
function simAsk(id, by, question) {
  const c = S.cards[id]; if (!c || (c.decision && c.decision.status === 'pending')) return false;
  c.decision = { status: 'pending', question, asked: stampIso(), by, note: '' }; logEvent(c, 'poproszono szefa o decyzję', by); return true;
}
function simRisk(rid, p, w) { const r = S.risks[rid]; if (!r) return null; r.p = p; r.w = w; return `${r.code} ${riskLevelName(r)}`; }
const riskLevelName = (r) => `ocena ${riskScore(r)} (${RISK_LABEL[riskLevel(riskScore(r))].toLowerCase()})`;
function simKpi(id, v) { const r = (S.meta.scorecard.rows || []).find((x) => x.id === id); if (r) r.current = v; }
function simMeeting(mid, items) {
  const m = S.meetings[mid]; if (!m) return 0;
  m.status = 'done'; m.autoDone = false; // to spotkanie odbyło się naprawdę w scenariuszu (ma ustalenia), więc cofnięcie daty go nie przywraca
  m.items = m.items || [];
  let added = 0;
  items.forEach((it) => {
    if (it && it.id && m.items.some((x) => x.id === it.id)) return; // ustalenie o tym id już istnieje — nie duplikuj
    m.items.push({ cardId: null, ...it }); added++;
  });
  return added;
}
const nm = (id) => (memberById(id) || {}).name || '';
/* zamyka najbliższe otwarte zadanie z serii (np. cotygodniowy nadzór Szefa); kolejne wystąpienie powstaje samo */
function simSeriesDone(sid, by, text) {
  const c = sortBy(Object.values(S.cards).filter((x) => x.series && x.series.id === sid && !x.hist && isTask(x) && !isCardClosed(x)), (x) => x.due || '')[0];
  if (!c) return null;
  simMove(c.id, 'done', by); if (text) simSay(c.id, by, text); return c;
}

/* ---------- scenariusz: kolejne dni robocze ---------- */
const SIM_SCRIPT = {
  '2026-11-17': [
    () => { if (!S.cards.c_dino) return null; simTick('c_dino', /wizyty/i, 1); simTick('c_dino', /raport/i, 3); simMove('c_dino', 'done', 'm_tz'); simSay('c_dino', 'm_tz', 'Ostatnia placówka (Szczecin) zbadana. Raport wysłany z 5-dniowym opóźnieniem.'); simKpi('k3', 67); return 'Dino: raport dostarczony z opóźnieniem. Terminowość raportów spadła do 67%.'; },
    () => simSay('c_kaufland', 'm_nd', 'Dział prawny klienta odpisał: potrzebny aneks do NDA, odpowiedź do 25.11.') && 'Kaufland: dział prawny wymaga aneksu do NDA (odpowiedź do 25.11).',
    () => simExpense('Dojazdy i paliwo: tydzień 3 (część 1)', 3280) && 'Wydatek: Dojazdy i paliwo, 3 280 zł.',
    () => simAsk('c_carrefour', 'm_tz', 'Klient zawęził godziny dostępu do zaplecza do 5:00–7:00. Czy zatwierdzasz audyty poranne z dopłatą za nadgodziny audytorów (ok. 1 800 zł)?') && 'Nowa prośba o decyzję: Carrefour, audyty poranne z dopłatą.',
    () => { const n = simMeeting('mt_1117', [{ id: 'it_c1', text: 'Przygotować aneks do NDA dla Kauflanda', owner: 'm_nd', due: '2026-11-20' }, { id: 'it_c2', text: 'Zaproponować klientowi wizyty w fali 2', owner: 'm_kw', due: '2026-11-23' }]); return n ? `Spotkanie „Call z klientem: zgody prawne (Kaufland)” odbyło się. Dodano ${n} ustalenia, które nie mają jeszcze zadań.` : null; },
  ],
  '2026-11-18': [
    () => { if (!S.cards.t_jakosc) return null; simMove('t_jakosc', 'progress', 'm_ml'); simSay('t_jakosc', 'm_ml', 'Luki w danych z trzech loggerów (ok. 6% odczytów). Zgłaszam do ponownej kalibracji.'); const r = simRisk('r3', 4, 4); simKpi('k7', 92); return `Kontrola jakości: luki w danych z 3 loggerów. Ryzyko ${r}.`; },
    () => { const a = simTick('c_stokrotka', /wizyty/i, 1); const b = simTick('c_stokrotka', /raport/i, 2); if (a || b) simSay('c_stokrotka', 'm_tz', 'Wizyty zakończone, analiza danych i raport w przygotowaniu.'); return a || b ? 'Stokrotka: wszystkie wizyty wykonane, raport w przygotowaniu.' : null; },
    () => { simTick('t_logger', /kalibr/i, 2); if (simMove('t_logger', 'done', 'm_ml')) { simSay('t_logger', 'm_ml', 'Partia 2 skalibrowana i przekazana audytorom.'); return 'Loggery: partia 2 skalibrowana i wydana audytorom.'; } return null; },
    () => { const k = simTick('c_maxizoo', /wizyty/i, 2); if (k) simSay('c_maxizoo', 'm_tz', 'Dwie kolejne placówki zbadane, komplet danych z loggerów.'); return k ? 'Maxi Zoo: wizyty zakończone (5 z 5).' : null; },
  ],
  '2026-11-19': [
    () => { const n = simMeeting('mt_1119', [{ id: 'it_f1', text: 'Rozdzielić trasy fali 2 między audytorów', owner: 'm_tz', due: '2026-11-20' }, { id: 'it_f2', text: 'Uzgodnić z placówkami okna wizyt w dniu Black Friday', owner: 'm_kw', due: '2026-11-24' }]); return n ? `Odprawa audytorów — fala 2 odbyła się. Dodano ${n} ustalenia.` : null; },
    () => { const k = simTick('c_mediaexpert', /przygot/i, 3); if (k) { simMove('c_mediaexpert', 'progress', 'm_nd'); simSay('c_mediaexpert', 'm_nd', 'Brief i NDA gotowe, dobieram placówki do próby.'); } return k ? 'Media Expert: zlecenie ruszyło (przygotowanie 3 z 4).' : null; },
    () => simExpense('Honoraria audytorów: fala 1 (rozliczenie)', 14500) && 'Wydatek: honoraria audytorów, 14 500 zł. Wydatki wyprzedzają harmonogram.',
    () => simSay('c_shell', 'm_tz', 'Zarządca stacji zgodził się na wizyty po godz. 20:00. Czekam na pisemne potwierdzenie.') && 'Stacja Shell: zarządca zgodził się na wizyty wieczorne.',
  ],
  '2026-11-20': [
    () => simSeriesDone('nadzor-tyg', 'boss', 'Obciążenie zespołu przejrzane. Tomasz ma najwięcej zadań: omówić na rozmowie 1:1.') && 'Szef: tygodniowy przegląd obciążenia zespołu zakończony.',
    () => simSeriesDone('kontrola-rap', 'boss', 'Próbka 3 raportów sprawdzona. Do poprawy strona z rekomendacjami w raporcie Dino.') && 'Szef: kontrola jakości raportów zakończona, jedna uwaga do autora.',
    () => { const k = simTick('c_costa', /raport/i, 2); if (k) { simMove('c_costa', 'done', 'm_ek'); simSay('c_costa', 'm_ek', 'Raport przekazany. Klient potwierdził odbiór.'); simKpi('k2', 4.7); simKpi('k3', 71); } return k ? 'Costa Coffee: raport dostarczony w terminie. Ocena klientów wzrosła do 4,7.' : null; },
    () => { const k = simTick('c_maxizoo', /raport/i, 3); if (k) { simMove('c_maxizoo', 'done', 'm_ml'); simSay('c_maxizoo', 'm_ml', 'Raport przekazany klientowi.'); simKpi('k3', 75); } return k ? 'Maxi Zoo: raport dostarczony w terminie.' : null; },
    () => { const a = simTick('c_hebe', /wizyty/i, 3); const b = simTick('c_hebe', /raport/i, 1); if (a) simSay('c_hebe', 'm_tz', 'Wszystkie wizyty wykonane. Raport w przygotowaniu, nadal po terminie.'); return a ? 'Hebe: wizyty zakończone, raport nadal po terminie.' : null; },
    () => { const r = simRisk('r8', 3, 3); return r ? `Prośby klientów o zmiany zakresu: ryzyko ${r}.` : null; },
  ],
  '2026-11-23': [
    () => { const a = simTick('c_spolem', /wizyty/i, 3); return a ? 'Społem: wizyty zakończone (5 z 5).' : null; },
    () => { const k = simTick('c_stokrotka', /raport/i, 3); if (k) { simMove('c_stokrotka', 'done', 'm_kw'); simSay('c_stokrotka', 'm_kw', 'Raport dostarczony (z opóźnieniem względem planu).'); simKpi('k3', 78); } return k ? 'Stokrotka: raport dostarczony z opóźnieniem.' : null; },
    () => { simTick('c_auchansm', /przygot/i, 1); const k = simTick('c_auchansm', /wizyty/i, 2); return k ? 'Auchan Supermarket: wykonano 2 pierwsze wizyty.' : null; },
    () => { if (simMove('t_plan2', 'done', 'm_kw')) { simSay('t_plan2', 'm_kw', 'Plan fali 2 gotowy: 36 wizyt w 9 dniach roboczych.'); return 'Plan wizyt fali 2 zatwierdzony przez koordynatorkę.'; } return null; },
    () => simExpense('Dojazdy i paliwo: tydzień 4', 4940) && 'Wydatek: Dojazdy i paliwo, 4 940 zł.',
  ],
  '2026-11-24': [
    () => { const k = simTick('bn03', /rozmowy/i, 3); if (k) { simMove('bn03', 'done', 'boss'); simSay('bn03', 'boss', 'Rozmowy 1:1 zakończone. Tomasz i Ewa potrzebują wsparcia przy fali 2, stąd decyzja o rekrutacji.'); } return k ? 'Szef: rozmowy 1:1 z zespołem zakończone, obciążenie Tomasza i Ewy wymaga wsparcia.' : null; },
    () => { const k = simTick('c_carrefour', /wizyty/i, 3); return k ? 'Carrefour: wykonano kolejne 3 wizyty (4 z 5).' : null; },
    () => simAsk('c_kakadu', 'm_ek', 'Kakadu Zoo prosi o raport również w wersji angielskiej. Czy zatwierdzasz tłumaczenie (ok. 2 400 zł)?') && 'Nowa prośba o decyzję: Kakadu Zoo, tłumaczenie raportu na EN.',
    () => { const r = simRisk('r2', 5, 4); return r ? `Black Friday za 3 dni: ryzyko ${r}.` : null; },
    () => { const n = simMeeting('mt_1124', [{ id: 'it_q1', text: 'Ponownie skalibrować 3 loggery i powtórzyć pomiary', owner: 'm_ml', due: '2026-11-26' }]); return n ? 'Przegląd jakości danych odbył się. Dodano ustalenie o powtórce pomiarów.' : null; },
  ],
  '2026-11-25': [
    () => { const k = simTick('c_hebe', /raport/i, 3); if (k) { simMove('c_hebe', 'done', 'm_tz'); simSay('c_hebe', 'm_tz', 'Raport przekazany z 12-dniowym opóźnieniem. Klient przyjął go z uwagami do zestawienia okien dostaw.'); simKpi('k3', 74); } return k ? 'Hebe: raport dostarczony z dużym opóźnieniem. Terminowość raportów spadła do 74%.' : null; },
    () => { const k = simTick('c_spolem', /raport/i, 3); if (k) { simMove('c_spolem', 'done', 'm_kw'); simSay('c_spolem', 'm_kw', 'Raport dostarczony w terminie, klient potwierdził odbiór.'); simKpi('k3', 75); } return k ? 'Społem: raport dostarczony w terminie.' : null; },
    () => { if (simMove('t_szablon', 'done', 'm_nd')) { simSay('t_szablon', 'm_nd', 'Szablon raportu PL/EN gotowy. Klienci dostają teraz ujednolicony format.'); return 'Szablon raportu dla klienta (PL/EN) gotowy.'; } return null; },
    () => simExpense('Honoraria audytorów: fala 2 (zaliczka)', 9800) && 'Wydatek: honoraria audytorów, fala 2, 9 800 zł.',
  ],
  '2026-11-26': [
    () => { const a = simTick('c_carrefour', /wizyty/i, 1); const b = simTick('c_carrefour', /raport/i, 2); if (a || b) simSay('c_carrefour', 'm_tz', 'Wszystkie wizyty wykonane mimo ograniczonych godzin zaplecza. Analiza zakończona, raport w redakcji.'); return a || b ? 'Carrefour: wizyty zakończone (5 z 5), raport w redakcji.' : null; },
    () => { simTick('c_auchansm', /przygot/i, 1); const k = simTick('c_auchansm', /wizyty/i, 3); if (k) simSay('c_auchansm', 'm_kw', 'Komplet wizyt wykonany, dane z loggerów kompletne.'); return k ? 'Auchan Supermarket: wizyty zakończone (5 z 5).' : null; },
    () => simSay('t_nda', 'm_nd', 'Czwarta partia umów czeka na aneks (Kaufland). Reszta podpisana.') && 'Umowy NDA: jedna partia wciąż czeka na aneks Kauflanda.',
    () => simSay('t_rekrut', 'm_kw', 'Wpłynęło 14 zgłoszeń. Czekam na decyzję o stawce, żeby zamknąć nabór.') && 'Rekrutacja audytorów: 14 zgłoszeń, nabór czeka na decyzję szefa.',
  ],
  '2026-11-27': [
    () => simSeriesDone('nadzor-tyg', 'boss', 'Zadania po terminie: aplikacja terenowa, NDA i kontrola jakości. Zespół ma plan nadrobienia.') && 'Szef: przegląd obciążenia zespołu zakończony, cztery zadania po terminie.',
    () => simSeriesDone('kontrola-rap', 'boss', 'Raporty Carrefour i Auchan Supermarket bez uwag.') && 'Szef: kontrola jakości raportów zakończona bez uwag.',
    () => { const k = simTick('c_carrefour', /raport/i, 1); if (k) { simMove('c_carrefour', 'done', 'm_ek'); simSay('c_carrefour', 'm_ek', 'Raport przekazany klientowi z dniem opóźnienia.'); simKpi('k3', 74); } return k ? 'Carrefour: raport dostarczony z jednodniowym opóźnieniem.' : null; },
    () => { const k = simTick('c_auchansm', /raport/i, 3); if (k) { simMove('c_auchansm', 'done', 'm_tz'); simSay('c_auchansm', 'm_tz', 'Raport dostarczony w terminie.'); simKpi('k3', 75); } return k ? 'Auchan Supermarket: raport dostarczony w terminie.' : null; },
    () => { const r = simRisk('r2', 3, 4); return r ? `Black Friday minął bez większych zakłóceń: ryzyko ${r}.` : null; },
  ],
  '2026-11-30': [
    () => { simTick('t_app', /popraw/i, 2); if (simMove('t_app', 'done', 'm_ml')) { simSay('t_app', 'm_ml', 'Poprawki wdrożone. Aplikacja działa offline i synchronizuje dane po powrocie do zasięgu.'); return 'Aplikacja terenowa: poprawki wdrożone, test zakończony.'; } return null; },
    () => { if (simMove('t_jakosc', 'done', 'm_ek')) { simSay('t_jakosc', 'm_ek', 'Partia 1 zamknięta po ponownej kalibracji loggerów.'); simKpi('k7', 96); return 'Kontrola jakości danych: partia 1 zamknięta, kompletność odczytów 96%. Zaplanowano partię 2.'; } return null; },
    () => simAsk('c_aquael', 'm_ek', 'Aquael oferuje 5 dodatkowych placówek za dopłatą (ok. 6 500 zł). Czy rozszerzamy zakres zlecenia?') && 'Nowa prośba o decyzję: Aquael, rozszerzenie zakresu o 5 placówek.',
  ],
  '2026-12-01': [
    () => { const k = simTick('bn04', /wydatki/i, 1); if (k) { simMove('bn04', 'progress', 'boss'); simSay('bn04', 'boss', 'Wydatki wyprzedzają harmonogram o ok. 10 pp. Sprawdzam prognozę do końca badania.'); } return k ? 'Szef: przegląd budżetu rozpoczęty, wydatki wyprzedzają harmonogram.' : null; },
    () => { const k = simTick('c_auchan', /przygot/i, 2); if (k) simSay('c_auchan', 'm_tz', 'Przygotowanie zamknięte. Wizyty ruszają po decyzji o formacie zlecenia.'); return k ? 'Auchan: przygotowanie zakończone, czeka na decyzję szefa.' : null; },
    () => simExpense('Dojazdy i paliwo: tydzień 5', 5100) && 'Wydatek: Dojazdy i paliwo, 5 100 zł.',
  ],
  '2026-12-02': [
    () => { simTick('bn04', /prognoza|decyzje/i, 2); const c = simMove('bn04', 'done', 'boss'); if (c) simSay('bn04', 'boss', 'Prognoza mieści się w budżecie 148 000 zł przy wstrzymaniu dopłat poza zakresem.'); return c ? 'Szef: przegląd budżetu zakończony, prognoza mieści się w budżecie.' : null; },
    () => { simTick('bn07', /./, 3); if (simMove('bn07', 'done', 'boss')) { simSay('bn07', 'boss', 'Rozszerzenia opłacalne tylko przy dopłacie klienta. Odpowiedź przygotowana.'); return 'Szef: analiza opłacalności rozszerzeń zakresu zakończona.'; } return null; },
    () => { const k = simTick('c_kakadu', /przygot/i, 3); if (k) { simMove('c_kakadu', 'progress', 'm_ek'); simSay('c_kakadu', 'm_ek', 'Przygotowanie gotowe. Zaczynamy wizyty w pierwszych placówkach.'); } return k ? 'Kakadu Zoo: zlecenie ruszyło (przygotowanie 4 z 4).' : null; },
    () => { const r = simRisk('r5', 4, 4); return r ? `Rekrutacja audytorów stoi: ryzyko ${r}.` : null; },
  ],
  '2026-12-03': [
    () => { const n = simMeeting('mt_1203', [{ id: 'it_s1', text: 'Zdecydować o stawce dla dodatkowych audytorów', owner: 'm_kw', due: '2026-12-07' }, { id: 'it_s2', text: 'Zaktualizować harmonogram fali 2 po przeglądzie', owner: 'm_ml', due: '2026-12-08' }]); return n ? `Przegląd śródokresowy z kierownictwem odbył się. Dodano ${n} ustalenia.` : null; },
    () => { simTick('c_mediaexpert', /przygot/i, 1); const k = simTick('c_mediaexpert', /wizyty/i, 2); return k ? 'Media Expert: wykonano pierwsze 2 wizyty.' : null; },
  ],
  '2026-12-04': [
    () => simSeriesDone('nadzor-tyg', 'boss', 'Obciążenie wyrównane po rekrutacji. Brak zadań bez właściciela.') && 'Szef: przegląd obciążenia zespołu zakończony.',
    () => simSeriesDone('kontrola-rap', 'boss', 'Próbka raportów bez uwag.') && 'Szef: kontrola jakości raportów zakończona bez uwag.',
    () => { const k = simTick('c_kakadu', /wizyty/i, 2); return k ? 'Kakadu Zoo: wykonano 2 pierwsze wizyty.' : null; },
    () => { const k = simTick('c_moya', /przygot/i, 2); if (k) simMove('c_moya', 'progress', 'm_ml'); return k ? 'Stacja Moya: przygotowanie zakończone, zlecenie ruszyło.' : null; },
  ],
};
const SIM_DAYS = Object.keys(SIM_SCRIPT).sort();
const SIM_LAST = SIM_DAYS[SIM_DAYS.length - 1];
const realToday = () => ymd(new Date());
const simManual = () => !!(S.meta.sim && S.meta.sim.today);
const simState = () => { if (!S.meta.sim) S.meta.sim = { today: null, done: DEMO_START, step: 0, log: [] }; return S.meta.sim; };

/* Raport statusowy i podsumowanie na stronie Przegląd odświeżają się razem z dniem scenariusza, dopóki nikt ich nie zmienił ręcznie */
function simStatusRefresh() {
  const st = S.meta.status; if (!st) return;
  const sig = (x) => canon({ overall: x.overall, summary: x.summary, rows: x.rows, decisions: x.decisions });
  if (st.autoSig && st.autoSig !== sig(st)) return; // raport był edytowany ręcznie: nie nadpisujemy
  const audits = Object.values(S.cards).filter((c) => /^c_/.test(c.id) && isTask(c) && !c.hist);
  const done = audits.filter((c) => isCardClosed(c));
  const late = done.filter((c) => c.closedAt && c.due && c.closedAt.slice(0, 10) > c.due);
  const tasks = taskStats(); const bi = budgetInfo(); const pend = decisionsPending();
  const overdue = tasks.open.filter((c) => dueState(c) === 'overdue');
  const holds = taskCards().filter((c) => cardTone(c) === 'hold');
  const over = bi.pace > bi.tolerance;
  const overall = overdue.length >= 8 ? 'late' : overdue.length >= 3 || over ? 'risk' : 'ok';
  const short = (c) => c.title.replace(/\s+—.*$/, '');
  const top = sortBy(tasks.byMember, (x) => -x.open)[0];
  const k7 = ((S.meta.scorecard || {}).rows || []).find((r) => r.id === 'k7');
  const qa = S.cards.t_jakosc;
  const next = {
    overall,
    summary: `Projekt jest ${{ ok: 'na torze', risk: 'zagrożony terminowo', late: 'opóźniony' }[overall]}. Dostarczono ${done.length} z ${audits.length} raportów${late.length ? `, z czego ${late.length} po terminie` : ''}. ${overdue.length ? `${overdue.length} ${plural(overdue.length, 'zadanie jest', 'zadania są', 'zadań jest')} po terminie` : 'Żadne zadanie nie jest po terminie'}, ${pend.length} ${plural(pend.length, 'prośba czeka', 'prośby czekają', 'próśb czeka')} na decyzję szefa, a wydatki ${over ? 'wyprzedzają harmonogram' : 'mieszczą się w planie'}.`,
    rows: [
      { id: 's1', area: 'Zgody klientów', state: holds.length ? 'risk' : 'ok', text: holds.length ? `Wstrzymane zlecenia: ${holds.map(short).join(', ')}. Czekają na zgodę klienta albo decyzję szefa.` : 'Brak wstrzymanych zleceń, zgody klientów są kompletne.', next: pend.length ? `${pend.length} ${plural(pend.length, 'decyzja', 'decyzje', 'decyzji')} do podjęcia na ekranie „Do decyzji”.` : 'Nic nie czeka na decyzję szefa.' },
      { id: 's2', area: 'Obsada terenowa', state: top && top.open > 6 ? 'risk' : 'ok', text: top ? `${top.m.name.split(' ')[0]} ma najwięcej otwartych zadań (${top.open}). Do końca badania zostało ${audits.length - done.length} ${plural(audits.length - done.length, 'zlecenie', 'zlecenia', 'zleceń')} z listy klientów.` : '', next: 'Rekrutacja dodatkowych audytorów i plan wizyt fali 2.' },
      { id: 's3', area: 'Dane z loggerów', state: k7 && k7.current >= k7.target ? 'ok' : 'risk', text: k7 ? `Kompletność odczytów ${k7.current}% przy celu ${k7.target}%.${qa && isCardClosed(qa) ? ' Kontrola jakości partii 1 zamknięta.' : ' Kontrola jakości partii 1 jeszcze trwa.'}` : '', next: 'Kolejna kontrola jakości danych zgodnie z planem cyklicznym.' },
    ],
    decisions: pend.slice(0, 4).map((c) => `${short(c)}: ${c.decision.question.length > 110 ? c.decision.question.slice(0, 107) + '…' : c.decision.question}`),
  };
  Object.assign(st, next); st.autoSig = sig(st);
}

/* zdarzenia jednego dnia scenariusza; w tym czasie „dziś” to ten dzień, więc daty wydatków i komentarzy są prawdziwe */
function simRun(d) {
  const sim = simState();
  SIM_NOW = d;
  let out = [];
  try {
    out = (SIM_SCRIPT[d] || []).map((f) => { try { return f(); } catch (e) { console.error(e); return null; } }).filter(Boolean);
    /* spotkania, które miały się odbyć do tego dnia, a nie mają własnego scenariusza, uznajemy za odbyte —
       ale tylko jako automatyczne (autoDone), żeby cofnięcie daty panelu mogło je przywrócić do „zaplanowane” */
    Object.values(S.meetings).forEach((m) => { if (m.date <= d && m.status === 'planned') { m.status = 'done'; m.autoDone = true; } });
  } finally { SIM_NOW = null; }
  sim.log = (sim.log || []).concat(out.map((text) => ({ ts: `${d}T${new Date().toTimeString().slice(0, 8)}`, date: d, text }))).slice(-80);
  return out.length;
}
/* dopisuje zdarzenia scenariusza ze wszystkich dni do wybranej daty włącznie (każdy dzień tylko raz) */
function simCatchUp(target) {
  const sim = simState();
  let events = 0, days = 0, d = sim.done || DEMO_START;
  while (d < target) {
    d = addDays(d, 1);
    events += simRun(d); days++; sim.done = d;
  }
  if (days) { sim.step = (sim.step || 0) + days; SIM_NOW = target; try { simStatusRefresh(); } finally { SIM_NOW = null; } }
  return { events, days };
}
/* po wczytaniu danych: dane mają odpowiadać dniowi pokazywanemu w panelu */
function simSync() {
  if (!S.meta || !S.meta.seeded) return;
  const before = simState().done;
  simCatchUp(todayStr());
  if (S.meta.sim.done !== before) { if (P.readOnly) requestRender(); else commit(); }
}
/* cofnięcie daty panelu: spotkania oznaczone automatycznie jako odbyte
   (autoDone, bez ustaleń scenariusza) wracają do „zaplanowane”, gdy ich data
   jest późniejsza niż nowa data panelu. Zdarzenia scenariusza się nie cofają. */
function simRestoreMeetings(d) {
  let n = 0;
  Object.values(S.meetings).forEach((m) => { if (m.autoDone && m.date > d) { m.status = 'planned'; delete m.autoDone; n++; } });
  return n;
}
/* przeniesienie panelu na wybrany dzień (dowolny: wcześniejszy lub późniejszy) */
function simGoTo(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '') || isNaN(parseYmd(d)) || ymd(parseYmd(d)) !== d || d < '2020-01-01' || d > '2030-12-31') { toast('Podaj poprawną datę.'); return; }
  const sim = simState(); const was = todayStr();
  sim.today = d === realToday() ? null : d;
  const restored = d < was ? simRestoreMeetings(d) : 0;
  const r = simCatchUp(d);
  commit();
  if (pop.el) refreshPop();
  const live = !sim.today;
  toast(r.events
    ? `${fmtDayLong(d)}: ${r.events} ${plural(r.events, 'zdarzenie scenariusza', 'zdarzenia scenariusza', 'zdarzeń scenariusza')}`
    : `${fmtDayLong(d)}${live ? ' (dziś)' : ''}${d < was ? `. Dane zostają, zmienia się tylko data.${restored ? ` Przywrócono ${restored} ${plural(restored, 'spotkanie', 'spotkania', 'spotkań')} do „zaplanowane”.` : ''}` : '. Brak zdarzeń scenariusza w tym dniu, dane możesz zmieniać ręcznie.'}`, { ms: 4500 });
}
const simStepDay = (dir) => { let d = addDays(todayStr(), dir); while (dowIdx(d) >= 5) d = addDays(d, dir); return d; };

/* ---------- sterowanie w menu bocznym ---------- */
A['sim-open'] = (el) => {
  if (!isBoss()) return; // zegar panelu jest wspólny dla wszystkich, zmienia go tylko Szef
  if (pop.anchor === el) { closePop(); return; }
  openPop(el, () => {
    const sim = simState(); const t = todayStr(); const manual = simManual();
    const log = sortBy(sim.log || [], (x) => x.ts).reverse().slice(0, 12);
    return `<div class="pop-t">Dzień w panelu</div>
      <div class="sim-day">${ico('calendar')}<div><small>${manual ? 'Dzień ustawiony ręcznie' : 'Dziś (na żywo)'}</small><b>${esc(fmtDayLong(t))}</b></div></div>
      <p class="hint">Domyślnie panel pokazuje dzisiejszą datę. Możesz przenieść go na dowolny inny dzień: terminy, alerty, harmonogram i wskaźniki przeliczą się dla tej daty, a zdarzenia scenariusza (wizyty, raporty, prośby o decyzję) dopiszą się do wybranego dnia.</p>
      <div class="sim-nav">${btn('sim-prev', `${ico('chevl')} Poprzedni dzień roboczy`, 'sm')}${btn('sim-next', `Następny dzień roboczy ${ico('arrow')}`, 'primary sm')}</div>
      <div class="sim-pick"><label class="fld"><span>Przejdź do daty</span><input type="date" id="sim-date" value="${t}" min="2026-01-01" max="2027-12-31" data-enter="sim-go"></label>${btn('sim-go', 'Przejdź', '')}</div>
      <div class="row gap wrap pt">${btn('sim-live', `${ico('reset')} Wróć do dzisiejszej daty`, 'sm', manual ? '' : 'disabled')}</div>
      ${sim.done && sim.done > t ? `<p class="hint">Dane są już uzupełnione do dnia ${esc(fmtShort(sim.done))}. Przesunięcie wstecz zmienia tylko datę; aby odtworzyć scenariusz dzień po dniu, użyj przycisku poniżej.</p>` : ''}
      <div class="row gap wrap pt">${btn('sim-restart', 'Odtwórz scenariusz od 16.11', 'sm')}${btn('sim-reset', 'Przywróć dane demonstracyjne', 'sm')}</div>
      ${log.length ? `<h4 class="sim-h">Dziennik zdarzeń</h4><ul class="sim-log">${log.map((x) => `<li><small>${fmtShort(x.date)}</small><span>${esc(x.text)}</span></li>`).join('')}</ul>` : ''}`;
  }, { w: 360 });
};
A['sim-next'] = () => simGoTo(simStepDay(1));
A['sim-prev'] = () => simGoTo(simStepDay(-1));
A['sim-go'] = () => { const i = $('#sim-date'); simGoTo(i ? i.value : ''); };
K['sim-go'] = A['sim-go'];
A['sim-live'] = () => simGoTo(realToday());
A['sim-reset'] = (el) => {
  confirmPop(el, P.mode === 'shared' ? 'Przywrócić dane demonstracyjne? Zmiany WSZYSTKICH użytkowników zostaną zastąpione, a panel wróci do dzisiejszej daty.' : 'Przywrócić dane demonstracyjne? Twoje zmiany zostaną utracone, a panel wróci do dzisiejszej daty.', 'Przywróć', () => {
    resetDemo(); const r = simCatchUp(todayStr()); closeModal(); commit(); toast(`Przywrócono dane demonstracyjne (${r.events} zdarzeń scenariusza do dziś)`);
  });
};
A['sim-restart'] = (el) => {
  confirmPop(el, P.mode === 'shared' ? 'Zacząć scenariusz od poniedziałku 16.11? Zmiany WSZYSTKICH użytkowników zostaną zastąpione. Kolejne dni dopisujesz przyciskiem „Następny dzień roboczy”.' : 'Zacząć scenariusz od poniedziałku 16.11? Twoje zmiany zostaną utracone. Kolejne dni dopisujesz przyciskiem „Następny dzień roboczy”.', 'Zacznij od 16.11', () => {
    resetDemo(); S.meta.sim.today = DEMO_START; closeModal(); commit(); toast('Scenariusz od poniedziałku 16.11');
  });
};

/* ---------- aktywność w projekcie ---------- */
function recentActivity(n) {
  const items = [];
  for (const c of Object.values(S.cards)) {
    if (c.archived) continue;
    for (const x of c.comments || []) items.push({ ts: x.ts, by: x.by, cardId: c.id, title: c.title, text: x.text, kind: x.kind });
  }
  for (const l of (S.meta.sim && S.meta.sim.log) || []) items.push({ ts: l.ts, by: null, text: l.text, kind: 'sim' });
  return sortBy(items, (i) => i.ts).reverse().slice(0, n);
}
function activityHTML(n = 8, rows = recentActivity(n)) {
  if (!rows.length) return '<div class="empty-note">Brak aktywności.</div>';
  return `<ul class="feed">${rows.map((x) => `<li>${x.by ? avatar(x.by, 'sm') : `<span class="feed-ic">${ico('zap')}</span>`}<div class="feed-b">${x.kind === 'sim' ? `<span>${esc(x.text)}</span>` : `<span><b>${esc(firstName(x.by))}</b> ${x.kind === 'event' ? esc(x.text) : `skomentował(a): ${esc(x.text.length > 120 ? x.text.slice(0, 117) + '…' : x.text)}`}</span>${x.title ? `<button class="lnk" data-act="open-card" data-card="${x.cardId}">${esc(x.title)}</button>` : ''}`}<small>${relTime(x.ts)}</small></div></li>`).join('')}</ul>`;
}

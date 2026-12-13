'use strict';
/* Menedżerski Panel Zarządzania — dane demonstracyjne (fikcyjne).
   Scenariusz: agencja badawcza realizuje „Badanie logistyki w sieciach handlowych” dla 21 zleceń z listy klientów
   (plik Excel „zlecenia_badania_logistyka”: 22 wiersze, po oczyszczeniu 21 unikalnych sieci). Osoby i wyniki są zmyślone. */

const SEED_VERSION = 6;
const DEMO_START = '2026-11-16'; // poniedziałek rano: początek dnia demonstracyjnego

const LABEL_COLORS = {
  green: 'Zielony', lime: 'Limonkowy', yellow: 'Żółty', orange: 'Pomarańczowy', red: 'Czerwony',
  purple: 'Fioletowy', blue: 'Niebieski', teal: 'Morski', pink: 'Różowy', gray: 'Szary',
};

function makeSeed() {
  const D = { boards: {}, lists: {}, cards: {}, meetings: {}, risks: {}, meta: {} };
  const M = { kw: 'm_kw', tz: 'm_tz', ml: 'm_ml', ek: 'm_ek', nd: 'm_nd' };
  const ALL = Object.values(M);
  const at = (d, h = '10:00') => `2026-11-${d}T${h}:00`;

  D.meta.members = { list: [
    { id: M.kw, name: 'Karolina Wiśniewska', color: '#1e3a6d', role: 'Koordynacja projektu i harmonogram' },
    { id: M.tz, name: 'Tomasz Zieliński', color: '#c2410c', role: 'Wizyty terenowe i audytorzy' },
    { id: M.ml, name: 'Marek Lewandowski', color: '#0b7285', role: 'Dane, loggery i analizy' },
    { id: M.ek, name: 'Ewa Kamińska', color: '#7c3aed', role: 'Metodologia i ekspertyza logistyczna' },
    { id: M.nd, name: 'Natalia Dąbrowska', color: '#9a6700', role: 'Raporty i kontakt z klientami' },
  ] };

  D.boards.b1 = {
    id: 'b1', name: 'Badanie logistyki w sieciach handlowych', pos: 1,
    desc: 'Audyty logistyki dostaw w 21 sieciach handlowych: okna dostaw, rozładunek, czas od dostawy do półki, zaplecze i łańcuch chłodniczy.',
    labels: [
      { id: 'l_dys', color: 'orange', name: 'Dyskonty' },
      { id: 'l_sup', color: 'blue', name: 'Super- i hipermarkety' },
      { id: 'l_conv', color: 'green', name: 'Convenience i kawiarnie' },
      { id: 'l_drog', color: 'pink', name: 'Drogerie' },
      { id: 'l_zoo', color: 'teal', name: 'Zoologiczne i akwarystyka' },
      { id: 'l_fuel', color: 'red', name: 'Stacje paliw' },
      { id: 'l_elek', color: 'purple', name: 'Elektronika' },
      { id: 'l_met', color: 'lime', name: 'Metodologia' },
      { id: 'l_data', color: 'gray', name: 'Dane i narzędzia' },
      { id: 'l_klient', color: 'yellow', name: 'Klienci i formalności' },
    ],
  };

  /* statusy (kolumna „Status” w tabeli) i dwie listy informacyjne */
  const listBoard = {};
  const mkList = (id, title, pos, kind, tone) => { D.lists[id] = { id, boardId: 'b1', title, pos: pos * 1024, archived: false, kind, tone: tone || null }; listBoard[id] = 'b1'; };
  mkList('l_zal', 'Założenia projektu', 1, 'brief');
  mkList('l_todo', 'Do zrobienia', 2, 'status', 'todo');
  mkList('l_prog', 'W trakcie', 3, 'status', 'progress');
  mkList('l_done', 'Zrobione', 4, 'status', 'done');
  mkList('l_hold', 'Wstrzymane', 5, 'status', 'hold');
  mkList('l_cost', 'Kosztorys', 6, 'cost');
  const LIST_OF = { todo: 'l_todo', progress: 'l_prog', done: 'l_done', hold: 'l_hold' };

  const cnt = {};
  const card = (id, list, title, o = {}) => {
    D.cards[id] = {
      id, boardId: 'b1', listId: list, pos: (cnt[list] = (cnt[list] || 0) + 1024), title, desc: '', labels: [], members: [],
      due: null, done: D.lists[list].tone === 'done', checklists: [], attachments: [], comments: [], pinChecklist: false, archived: false,
      created: '2026-11-02T09:00:00', updated: '2026-11-13T15:00:00', ...o,
    };
    return D.cards[id];
  };
  const chk = (id, title, items) => ({ id, title, items: items.map(([text, done], i) => ({ id: id + '_' + i, text, done: !!done })) });
  const say = (id, by, text, ts) => ({ id, by, text, ts, kind: 'comment' });
  const ev = (id, by, text, ts) => ({ id, by, text, ts, kind: 'event' });

  /* ---------- założenia projektu (informacyjne) ---------- */
  card('c_cel', 'l_zal', 'Cel badania', {
    desc: 'Zbadać przebieg dostaw i zasilania półek w 21 sieciach handlowych z listy zleceń oraz wskazać wąskie gardła logistyczne w placówkach.\nWynik dla każdego klienta: raport z rekomendacjami operacyjnymi i prezentacja wyników.',
  });
  card('c_zesp', 'l_zal', 'Zespół projektu', {
    members: ALL,
    desc: '- Karolina Wiśniewska: koordynacja i harmonogram\n- Tomasz Zieliński: wizyty terenowe i audytorzy\n- Marek Lewandowski: dane, loggery i analizy\n- Ewa Kamińska: metodologia i ekspertyza logistyczna\n- Natalia Dąbrowska: raporty i kontakt z klientami',
  });
  card('c_zakres', 'l_zal', 'Zakres i metoda audytu', {
    desc: '- Okna dostaw i czas rozładunku\n- Czas od dostawy do wystawienia towaru na półce\n- Zaplecze magazynowe i organizacja pracy\n- Łańcuch chłodniczy (loggery temperatury) tam, gdzie dotyczy\n- Próba: 5 placówek na sieć, łącznie 105 wizyt',
  });
  card('c_zrodlo', 'l_zal', 'Źródło zleceń: lista klientów', {
    desc: 'Plik „zlecenia_badania_logistyka” zawierał 22 wiersze. Po oczyszczeniu (duplikat „Stokrotka”, niewidoczne spacje, np. w „Stacja Shell”) zostało 21 unikalnych zleceń.\nDo wyjaśnienia: wiersz „Stacja Paliw” nie wskazuje sieci, a „Auchan” i „Auchan Supermarket” to dwa formaty tej samej sieci.',
    attachments: [{ id: 'a1', name: 'zlecenia_badania_logistyka.xlsx', url: '' }],
  });

  /* ---------- etapy (kamienie milowe) ---------- */
  /* Etap 4: karty zakończone leżą na liście „Zrobione”, nie „Do zrobienia”
     (wcześniej done: true na l_todo — ta sama sprzeczność, co w Trello). */
  card('c_e1', 'l_done', 'ETAP 1 — Brief i dobór próby: 21 sieci, 5 placówek na sieć', { done: true, stage: 1, labels: ['l_met'], due: '2026-11-06' });
  card('c_e2', 'l_done', 'ETAP 2 — Zgody, protokół audytu i szkolenie audytorów', { done: true, stage: 2, labels: ['l_klient'], due: '2026-11-13' });
  card('c_e3', 'l_todo', 'ETAP 3 — Wizyty terenowe i pomiary (fala 1 i 2)', { stage: 3, labels: ['l_data'], due: '2026-12-11' });
  card('c_e4', 'l_todo', 'ETAP 4 — Analiza, raporty i prezentacje wyników', { stage: 4, labels: ['l_klient'], due: '2026-12-18' });

  /* ---------- zlecenia klientów (21) ---------- */
  const CITY = ['Warszawa', 'Kraków', 'Wrocław', 'Gdańsk', 'Poznań', 'Łódź', 'Katowice', 'Lublin', 'Szczecin', 'Bydgoszcz', 'Białystok', 'Rzeszów', 'Toruń', 'Olsztyn', 'Kielce', 'Opole'];
  const PREP = ['Brief z klientem', 'Podpisane NDA i zgoda na wizyty', 'Dobór 5 placówek do próby', 'Harmonogram wizyt i trasy'];
  const REP = ['Analiza danych z wizyt', 'Raport dla klienta', 'Prezentacja wyników'];
  const CL = [
    // [klucz, nazwa, segment, osoby, status, przygotowanie 0–4, wizyty 0–5, raport 0–3, termin raportu]
    ['zabka', 'Żabka', 'l_conv', ['tz', 'nd'], 'done', 4, 5, 3, '2026-11-06'],
    ['biedronka', 'Biedronka', 'l_dys', ['tz', 'kw'], 'done', 4, 5, 3, '2026-11-09'],
    ['netto', 'Netto', 'l_dys', ['tz', 'ml'], 'done', 4, 5, 3, '2026-11-11'],
    ['rossmann', 'Rossmann', 'l_drog', ['tz', 'nd'], 'done', 4, 5, 3, '2026-11-12'],
    ['socoffee', 'SO!COFFEE', 'l_conv', ['ek', 'nd'], 'done', 4, 5, 3, '2026-11-13'],
    ['dino', 'Dino', 'l_dys', ['tz', 'ml'], 'progress', 4, 4, 0, '2026-11-12'],
    ['stokrotka', 'Stokrotka', 'l_sup', ['tz', 'kw'], 'progress', 4, 4, 0, '2026-11-18'],
    ['hebe', 'Hebe', 'l_drog', ['tz', 'nd'], 'progress', 4, 2, 0, '2026-11-13'],
    ['costa', 'Costa Coffee', 'l_conv', ['ek', 'nd'], 'progress', 4, 5, 1, '2026-11-20'],
    ['carrefour', 'Carrefour', 'l_sup', ['tz', 'ek'], 'progress', 4, 1, 0, '2026-11-26'],
    ['maxizoo', 'Maxi Zoo', 'l_zoo', ['tz', 'ml'], 'progress', 4, 3, 0, '2026-11-20'],
    ['auchansm', 'Auchan Supermarket', 'l_sup', ['tz', 'kw'], 'progress', 3, 0, 0, '2026-11-27'],
    ['spolem', 'Społem', 'l_sup', ['kw', 'nd'], 'progress', 4, 2, 0, '2026-11-25'],
    ['auchan', 'Auchan', 'l_sup', ['tz', 'kw'], 'todo', 2, 0, 0, '2026-12-02'],
    ['kakadu', 'Kakadu Zoo', 'l_zoo', ['ek', 'tz'], 'todo', 1, 0, 0, '2026-12-04'],
    ['mediaexpert', 'Media Expert', 'l_elek', ['tz', 'nd'], 'todo', 0, 0, 0, '2026-12-07'],
    ['moya', 'Stacja Moya', 'l_fuel', ['tz', 'ml'], 'todo', 1, 0, 0, '2026-12-08'],
    ['aquael', 'Aquael', 'l_zoo', ['ek', 'nd'], 'todo', 2, 0, 0, '2026-12-09'],
    ['kaufland', 'Kaufland', 'l_sup', ['nd', 'kw'], 'hold', 2, 0, 0, '2026-12-01'],
    ['shell', 'Stacja Shell', 'l_fuel', ['tz', 'nd'], 'hold', 3, 0, 0, '2026-12-03'],
    ['stacja', 'Stacja Paliw', 'l_fuel', ['nd'], 'hold', 1, 0, 0, '2026-12-03'],
  ];
  CL.forEach(([key, name, seg, own, tone, prep, visits, rep, due], i) => {
    const cities = [0, 1, 2, 3, 4].map((k) => CITY[(i * 3 + k * 5) % CITY.length]);
    card('c_' + key, LIST_OF[tone], `${name} — audyt logistyki dostaw`, {
      labels: [seg], members: own.map((x) => M[x]), due,
      desc: 'Zlecenie z listy klientów. Zakres: okna dostaw, rozładunek, czas od dostawy do półki, zaplecze magazynowe i, jeśli dotyczy, łańcuch chłodniczy.\nKryterium ukończenia: 5 wizyt, komplet danych z loggerów i raport przekazany klientowi.',
      checklists: [
        chk(`k_${key}_p`, 'Przygotowanie', PREP.map((t, j) => [t, j < prep])),
        chk(`k_${key}_w`, 'Wizyty w placówkach', cities.map((c, j) => [`${c} — wizyta i pomiary`, j < visits])),
        chk(`k_${key}_r`, 'Raport', REP.map((t, j) => [t, j < rep])),
      ],
    });
  });

  /* komentarze, decyzje i szczegóły wybranych zleceń */
  const C = D.cards;
  C.c_dino.comments = [say('n1', M.tz, 'Została jedna placówka (Szczecin): zaplecze było zamknięte w sobotę. Dokończę we wtorek i od razu zamykam raport.', at('13', '16:40'))];
  C.c_hebe.comments = [
    say('n2', M.nd, 'Klient prosi o dodatkową placówkę w Gdańsku (zmiana zakresu).', at('12', '11:20')),
    ev('n3', M.kw, 'poproszono szefa o decyzję', at('12', '11:40')),
    ev('n4', 'boss', 'odrzucono decyzję: Poza zakresem umowy. Zaproponować klientowi osobne zlecenie.', at('13', '09:15')),
  ];
  C.c_hebe.decision = { status: 'rejected', question: 'Czy zatwierdzamy rozszerzenie próby Hebe o 3 placówki (ok. 5 400 zł)?', asked: at('12', '11:40'), by: M.kw, note: 'Poza zakresem umowy. Zaproponować klientowi osobne zlecenie.', at: at('13', '09:15'), resolvedBy: 'boss' };
  C.c_kaufland.comments = [say('n5', M.nd, 'Dział prawny klienta nie wydał jeszcze zgody na wizyty w placówkach. Ostatni kontakt: piątek.', at('13', '14:05'))];
  C.c_kaufland.decision = { status: 'pending', question: 'Zgoda działu prawnego klienta nadal nie wpłynęła. Czy zatwierdzasz przesunięcie wizyt do fali 2 (od 30.11) i prośbę do opiekuna klienta o przyspieszenie?', asked: at('13', '14:30'), by: M.nd, note: '' };
  C.c_stacja.comments = [say('n6', M.nd, 'W pliku zleceń wiersz „Stacja Paliw” nie wskazuje sieci. Bez tego nie wycenimy wizyt.', at('05', '10:10'))];
  C.c_stacja.decision = { status: 'pending', question: 'Zlecenie „Stacja Paliw” nie wskazuje sieci. Czy zatwierdzasz wystąpienie do klienta o doprecyzowanie przed wyceną wizyt?', asked: at('13', '14:35'), by: M.nd, note: '' };
  C.c_shell.comments = [say('n7', M.tz, 'Dostęp do zaplecza wymaga zgody zarządcy stacji. Czekam na odpowiedź.', at('12', '15:30'))];
  C.c_auchan.decision = { status: 'pending', question: 'Czy traktujemy „Auchan” i „Auchan Supermarket” jako jedno zlecenie z dwoma formatami (wspólna metodologia, jeden raport zbiorczy)?', asked: at('13', '12:10'), by: M.kw, note: '' };
  C.c_carrefour.comments = [say('n8', M.ek, 'Pierwsza wizyta wykonana. Okno dostaw rano jest krótsze, niż zakładał protokół.', at('11', '17:00'))];
  C.c_zabka.comments = [say('n9', M.nd, 'Raport przekazany. Klient potwierdził odbiór i ocenił współpracę na 5/5.', at('06', '15:20'))];
  C.c_biedronka.comments = [say('n10', M.kw, 'Prezentacja wyników odbyła się online. Klient prosi o zestawienie okien dostaw w formie arkusza.', at('09', '16:10'))];

  /* ---------- zadania projektowe ---------- */
  card('t_xls', 'l_done', 'Weryfikacja listy zleceń (Excel): duplikaty i nazwy', {
    labels: ['l_klient'], members: [M.nd], due: '2026-11-03', source: { meetingId: 'mt_1103', itemId: 'it_k1' },
    desc: 'Oczyszczenie listy zleceń przed wyceną: usunięcie duplikatów i niewidocznych spacji.',
    attachments: [{ id: 'a2', name: 'zlecenia_badania_logistyka.xlsx', url: '' }],
    checklists: [chk('k_xls', 'Kroki', [['Usunąć duplikat „Stokrotka”', 1], ['Usunąć niewidoczne spacje (np. „Stacja Shell”)', 1], ['Zestawić 21 unikalnych zleceń', 1]])],
    comments: [say('n11', M.nd, '22 wiersze → 21 unikalnych sieci. Do wyjaśnienia zostały „Stacja Paliw” i dwa formaty Auchan.', at('03', '13:00'))],
  });
  card('t_proto', 'l_done', 'Protokół audytu logistycznego (wersja 2)', {
    labels: ['l_met'], members: [M.ek], due: '2026-11-05', source: { meetingId: 'mt_1103', itemId: 'it_k2' },
    desc: 'Jednolity protokół dla wszystkich audytorów: okna dostaw, rozładunek, czas do półki, zaplecze, temperatury.',
    decision: { status: 'approved', question: 'Czy zatwierdzasz protokół audytu w wersji 2 do użycia w terenie?', asked: at('04', '09:30'), by: M.ek, note: 'Zatwierdzam. W wersji 3 dodać pole „czas od rozładunku do wystawienia na półkę”.', at: at('05', '08:40'), resolvedBy: 'boss' },
    comments: [ev('n12', M.ek, 'poproszono szefa o decyzję', at('04', '09:30')), ev('n13', 'boss', 'zatwierdzono decyzję: Zatwierdzam. W wersji 3 dodać pole „czas od rozładunku do wystawienia na półkę”.', at('05', '08:40'))],
  });
  card('t_szkol', 'l_done', 'Szkolenie audytorów terenowych (3 sesje)', {
    labels: ['l_met'], members: [M.tz, M.ek], due: '2026-11-09', source: { meetingId: 'mt_1103', itemId: 'it_k3' },
    checklists: [chk('k_szkol', 'Sesje', [['Sesja 1: protokół audytu', 1], ['Sesja 2: loggery i aplikacja terenowa', 1], ['Sesja 3: zasady w placówce i RODO', 1]])],
  });
  card('t_logger', 'l_prog', 'Kalibracja loggerów temperatury — partia 2 (12 szt.)', {
    labels: ['l_data'], members: [M.ml], due: '2026-11-18',
    checklists: [chk('k_logger', 'Kalibracja', [['Odbiór partii od dostawcy', 1], ['Test w komorze (0 °C i 8 °C)', 1], ['Parowanie z aplikacją', 1], ['Kalibracja referencyjna', 0], ['Wydanie audytorom', 0]])],
  });
  card('t_app', 'l_prog', 'Aplikacja terenowa: test i poprawki formularza', {
    labels: ['l_data'], members: [M.ml, M.tz], due: '2026-11-19', source: { meetingId: 'mt_1110', itemId: 'it_o1' },
    checklists: [chk('k_app', 'Poprawki', [['Pole „czas do półki”', 1], ['Praca bez zasięgu (zapis offline)', 1], ['Zdjęcia zaplecza z kompresją', 0], ['Eksport do arkusza', 0]])],
  });
  card('t_szablon', 'l_prog', 'Szablon raportu dla klienta (PL/EN)', {
    labels: ['l_klient'], members: [M.nd, M.ek], due: '2026-11-20',
    desc: 'Wspólny szablon raportu: streszczenie, wyniki, rekomendacje operacyjne, załączniki z danymi.',
    decision: { status: 'changes', question: 'Czy zatwierdzasz układ szablonu raportu?', asked: at('11', '13:20'), by: M.nd, note: 'Dodać stronę z rekomendacjami operacyjnymi i skrócić streszczenie do jednej strony.', at: at('12', '10:05'), resolvedBy: 'boss' },
    comments: [ev('n14', M.nd, 'poproszono szefa o decyzję', at('11', '13:20')), ev('n15', 'boss', 'zwrócono z uwagami decyzję: Dodać stronę z rekomendacjami operacyjnymi i skrócić streszczenie do jednej strony.', at('12', '10:05'))],
  });
  card('t_nda', 'l_prog', 'Umowy NDA: komplet podpisanych', {
    labels: ['l_klient'], members: [M.nd], due: '2026-11-18',
    checklists: [chk('k_nda', 'Partie umów', [['Partia 1 (6 sieci)', 1], ['Partia 2 (6 sieci)', 1], ['Partia 3 (5 sieci)', 1], ['Partia 4 (4 sieci, uwagi prawne)', 0]])],
  });
  card('t_plan2', 'l_todo', 'Plan wizyt — fala 2 (optymalizacja tras)', {
    labels: ['l_data'], members: [M.kw, M.ml], due: '2026-11-17',
    desc: 'Kryterium ukończenia: harmonogram 36 wizyt w 9 dniach roboczych z trasami i oknami dostaw.',
  });
  card('t_jakosc', 'l_todo', 'Kontrola jakości danych — partia 1', {
    labels: ['l_data', 'l_met'], members: [M.ml, M.ek], due: '2026-11-14',
    desc: 'Przegląd kompletności odczytów z loggerów i zgodności protokołów z wizyt fali 1.',
  });
  card('t_rekrut', 'l_todo', 'Rekrutacja 2 dodatkowych audytorów (Śląsk, Małopolska)', {
    labels: ['l_klient'], members: [M.tz, M.kw], due: '2026-11-27', source: { meetingId: 'mt_1113', itemId: 'it_p3' },
    desc: 'Obsada terenowa jest na granicy możliwości przy 105 wizytach w siedem tygodni.',
    decision: { status: 'pending', question: 'Czy zatwierdzasz rekrutację 2 dodatkowych audytorów (koszt ok. 18 000 zł do końca projektu)? Tomasz ma najwięcej otwartych zadań w zespole.', asked: at('13', '15:10'), by: M.tz, note: '' },
  });
  card('t_zarzad', 'l_todo', 'Prezentacja wyników dla kierownictwa', {
    labels: ['l_klient'], members: [M.kw], due: '2026-12-16',
    desc: 'Zbiorcze podsumowanie 21 zleceń: wnioski wspólne dla sieci, najczęstsze wąskie gardła, rekomendacje.',
  });
  /* Etap 4: zatwierdzenie zakresu MVP jako decyzja Szefa (mechanizm decyzji
     z js/card.js / js/decisions.js). Kryteria odbioru to wymagania MVP
     z D.meta.requirements; zatwierdzenie zmienia ich statusy na „approved”. */
  card('c_mvp', 'l_todo', 'Zakres MVP i kryteria odbioru — zatwierdzenie', {
    labels: ['l_klient'], members: [M.kw],
    desc: 'Kryteria odbioru (wymagania MVP, Karta projektu):\n- Kalendarz i spotkania z celem, datą i uczestnikami\n- Ustalenia ze spotkań zamieniane w zadania\n- Dobór uczestników z rekomendacją\n- Zadania ze statusami, terminami i właścicielami oraz monitoring po terminie\n- Dashboard i statystyki zespołu\n- PESTEL, SWOT, ryzyka, raport statusowy i KPI\n- Budżet i kosztorys\nPoza zakresem: wdrożenie rekomendacji w sieciach.',
    decision: { status: 'pending', question: 'Czy zatwierdzasz zakres MVP i kryteria odbioru (wymagania r1–r7, poza zakresem r8)?', asked: at('13', '15:30'), by: M.kw, note: '' },
  });
  D.cards.c_kaufland.source = { meetingId: 'mt_1113', itemId: 'it_p1' };
  D.cards.c_stacja.source = { meetingId: 'mt_1113', itemId: 'it_p2' };

  /* ---------- kosztorys ---------- */
  card('c_koszt', 'l_cost', 'Kosztorys projektu', {
    desc: 'Budżet: 148 000 zł. Honoraria audytorów, dojazdy i noclegi, loggery temperatury, narzędzia analityczne, szkolenia, ubezpieczenie OC i podwykonawcy.',
    attachments: [{ id: 'a3', name: 'Kosztorys projektu.xlsx', url: '' }],
  });

  /* ---------- spotkania ---------- */
  const mt = (id, title, date, start, end, room, topic, org, parts, status, agenda, notes, items) => { D.meetings[id] = { id, title, date, start, end, room, boardId: 'b1', topicLabels: topic, organizer: M[org], participants: parts.map((x) => M[x]), status, agenda, notes, items: items || [] }; };
  mt('mt_1103', 'Kick-off projektu', '2026-11-03', '10:00', '11:30', 'Sala A', ['l_klient', 'l_met'], 'kw', ['kw', 'tz', 'ml', 'ek', 'nd'], 'done',
    'Zakres 21 zleceń, podział ról, harmonogram, budżet.', 'Ustalono 5 placówek na sieć i dwie fale wizyt.',
    [{ id: 'it_k1', text: 'Oczyścić listę zleceń z Excela i ustalić liczbę unikalnych sieci', owner: M.nd, due: '2026-11-03', cardId: 't_xls' },
      { id: 'it_k2', text: 'Przygotować protokół audytu logistycznego (wersja 2)', owner: M.ek, due: '2026-11-05', cardId: 't_proto' },
      { id: 'it_k3', text: 'Zaplanować trzy sesje szkoleniowe dla audytorów', owner: M.tz, due: '2026-11-09', cardId: 't_szkol' }]);
  mt('mt_1110', 'Odprawa audytorów — fala 1', '2026-11-10', '09:00', '10:00', 'Online', ['l_data'], 'tz', ['tz', 'ml', 'ek'], 'done',
    'Trasy fali 1, test aplikacji terenowej, zasady pracy z loggerami.', '',
    [{ id: 'it_o1', text: 'Przetestować formularz w aplikacji na dwóch placówkach', owner: M.ml, due: '2026-11-12', cardId: 't_app' },
      { id: 'it_o2', text: 'Uzupełnić trasy o godziny okien dostaw', owner: M.tz, due: '2026-11-13', cardId: null }]);
  mt('mt_1113', 'Przegląd tygodniowy', '2026-11-13', '10:00', '11:00', 'Sala A', ['l_klient'], 'kw', ['kw', 'tz', 'ml', 'ek', 'nd'], 'done',
    'Stan zleceń, blokery, obsada, budżet.', 'Trzy zlecenia czekają na zgody lub doprecyzowanie.',
    [{ id: 'it_p1', text: 'Wystąpić do klienta o zgodę prawną na wizyty (Kaufland)', owner: M.nd, due: '2026-11-13', cardId: 'c_kaufland' },
      { id: 'it_p2', text: 'Zapytać klienta, której sieci dotyczy zlecenie „Stacja Paliw”', owner: M.nd, due: '2026-11-13', cardId: 'c_stacja' },
      { id: 'it_p3', text: 'Zaplanować rekrutację dodatkowych audytorów', owner: M.kw, due: '2026-11-16', cardId: 't_rekrut' },
      { id: 'it_p4', text: 'Przygotować prognozę kosztów fali 2', owner: M.kw, due: '2026-11-18', cardId: null }]);
  mt('mt_1116', 'Przegląd tygodniowy zespołu', '2026-11-16', '10:00', '11:00', 'Sala A', ['l_klient', 'l_data'], 'kw', ['kw', 'tz', 'ml', 'ek', 'nd'], 'planned',
    '1. Decyzje szefa (Kaufland, Stacja Paliw, Auchan)\n2. Zaległe raporty (Dino, Hebe)\n3. Obsada terenowa i budżet', '');
  mt('mt_1117', 'Call z klientem: zgody prawne (Kaufland)', '2026-11-17', '14:00', '14:45', 'Online', ['l_sup', 'l_klient'], 'nd', ['nd', 'kw', 'ek'], 'planned',
    'Zakres zgody, aneks do NDA, termin odpowiedzi działu prawnego.', '');
  mt('mt_1119', 'Odprawa audytorów — fala 2', '2026-11-19', '09:00', '10:00', 'Sala B', ['l_data', 'l_sup'], 'tz', ['tz', 'ek', 'ml'], 'planned',
    'Trasy fali 2, okna dostaw w okresie przedświątecznym, loggery.', '');
  mt('mt_1119b', 'Warsztat: aplikacja terenowa', '2026-11-19', '09:30', '10:30', 'Sala B', ['l_data'], 'ml', ['ml', 'tz'], 'planned',
    'Poprawki formularza i eksport danych (spotkanie nakłada się z odprawą audytorów).', '');
  mt('mt_1124', 'Przegląd jakości danych — partia 1', '2026-11-24', '11:00', '12:00', 'Online', ['l_data', 'l_met'], 'ml', ['ml', 'ek', 'kw'], 'planned',
    'Kompletność odczytów z loggerów, zgodność protokołów, plan powtórek.', '');
  mt('mt_1203', 'Przegląd śródokresowy z kierownictwem', '2026-12-03', '10:00', '11:30', 'Sala A', ['l_klient'], 'kw', ['kw', 'tz', 'ml', 'ek', 'nd'], 'planned',
    'Postęp, budżet, ryzyka, decyzje dotyczące fali 2.', '');
  mt('mt_1216', 'Prezentacja wyników dla klientów', '2026-12-16', '13:00', '15:00', 'Sala A', ['l_klient'], 'kw', ['kw', 'ek', 'nd'], 'planned',
    'Zbiorcze podsumowanie i rekomendacje dla sieci.', '');

  /* ---------- rejestr ryzyk (skala 1–5, wynik = P × W) ---------- */
  const risk = (n, title, p, w, signal, action, owners) => { D.risks['r' + n] = { id: 'r' + n, code: 'R' + n, title, p, w, signal, action, owners: owners.map((x) => M[x]), status: 'open' }; };
  risk(1, 'Brak zgody sieci na wizyty w placówkach', 4, 5, 'Zgoda działu prawnego klienta nie wpływa mimo przypomnień (obecnie: Kaufland).', 'Eskalacja do opiekuna klienta, aneks do NDA, przesunięcie wizyt do fali 2.', ['nd', 'kw']);
  risk(2, 'Szczyt sezonu (Black Friday, święta) utrudnia dostęp do zaplecza', 4, 4, 'Placówki odmawiają wizyt w godzinach dostaw lub skracają okna.', 'Wizyty poza godzinami szczytu, plan B z dodatkowymi terminami, wcześniejsze potwierdzenia.', ['tz']);
  risk(3, 'Niska jakość danych z loggerów temperatury', 3, 4, 'Luki w odczytach lub rozjazd kalibracji w partii pomiarów.', 'Kalibracja referencyjna, kontrola partii, powtórzenie pomiarów.', ['ml']);
  risk(4, 'Ujawnienie poufnych danych klientów', 2, 5, 'Zdjęcia zaplecza lub dokumenty dostaw poza bezpiecznym repozytorium.', 'Szyfrowane repozytorium, zasady zdjęć w placówce, szkolenie z RODO i NDA.', ['ml', 'ek']);
  risk(5, 'Zbyt mała obsada terenowa', 3, 4, 'Więcej niż 10 otwartych zadań na jednego audytora, opóźnienia raportów.', 'Rekrutacja dwóch audytorów, redystrybucja zleceń, podwykonawca.', ['tz', 'kw']);
  risk(6, 'Przekroczenie budżetu (dojazdy, paliwo, noclegi)', 3, 3, 'Tempo wydatków wyprzedza upływ czasu o więcej niż 10 punktów procentowych.', 'Optymalizacja tras, łączenie wizyt, cotygodniowy przegląd wydatków.', ['kw']);
  risk(7, 'Niespójna metodologia między audytorami', 3, 3, 'Różne interpretacje pól protokołu, rozbieżności w danych.', 'Wersja 3 protokołu, kalibracja audytorów, kontrola próbki.', ['ek']);
  risk(8, 'Zmiany zakresu zlecenia przez klienta', 2, 3, 'Prośby o dodatkowe placówki lub formaty raportu (np. Hebe, Kakadu Zoo).', 'Procedura zmian, wycena dodatków jako osobne zlecenia.', ['nd']);

  /* ---------- PESTEL ---------- */
  D.meta.pestel = { rows: [
    { id: 'p1', area: 'Polityczne', impact: 2, factor: 'Rosnące wymagania dotyczące przejrzystości łańcuchów dostaw sprawiają, że sieci handlowe chętniej zamawiają niezależne audyty.', conclusion: 'Pokazywać w raportach zgodność z oczekiwaniami regulatorów, ale nie opierać oferty na przepisach, które jeszcze się zmieniają.' },
    { id: 'p2', area: 'Ekonomiczne', impact: 3, factor: 'Koszty paliwa i transportu rosną, a sieci walczą o marże. Klienci oczekują krótkich, konkretnych rekomendacji z policzonym efektem.', conclusion: 'Łączyć wizyty w trasy, rozliczać koszty co tydzień i wyceniać zmiany zakresu jako osobne zlecenia.' },
    { id: 'p3', area: 'Społeczne', impact: 2, factor: 'Niedobór pracowników w magazynach i sklepach oraz rotacja załóg wpływają na rozładunek i wystawianie towaru.', conclusion: 'W protokole uwzględniać obsadę zmiany i stopień wdrożenia pracowników.' },
    { id: 'p4', area: 'Technologiczne', impact: 3, factor: 'Loggery temperatury, aplikacje terenowe i systemy magazynowe pozwalają mierzyć czas i warunki dostaw bez ręcznego opisu.', conclusion: 'Standaryzować dane (jeden format eksportu), kalibrować loggery i kontrolować kompletność odczytów.' },
    { id: 'p5', area: 'Środowiskowe', impact: 2, factor: 'Straty żywności i emisje transportu są coraz częściej mierzone w sieciach, zwłaszcza w łańcuchu chłodniczym.', conclusion: 'Dodać do raportów sekcję o stratach i skuteczności łańcucha chłodniczego tam, gdzie dotyczy.' },
    { id: 'p6', area: 'Prawne', impact: 3, factor: 'Wizyty w placówkach wymagają zgód i umów NDA. Zdjęcia i dane o dostawach muszą być chronione, a pracownicy nie mogą być identyfikowani (RODO).', conclusion: 'Podpisane NDA przed pierwszą wizytą, zasady zdjęć w placówce, szyfrowane repozytorium i ograniczony dostęp do surowych danych.' },
  ], priority: 'Najważniejsze są zgody i poufność. Bez podpisanych NDA i zgód nie ruszamy z wizytami, a dane z placówek trafiają wyłącznie do szyfrowanego repozytorium.' };

  /* ---------- SWOT ---------- */
  D.meta.swot = {
    s: ['Jednolity protokół audytu i szkolone zespoły terenowe.', 'Loggery temperatury dają twarde dane zamiast opisów.', 'Doświadczenie w pracy z wieloma formatami sklepów jednocześnie.', 'Jedno miejsce z zadaniami, terminami, decyzjami i ryzykami.'],
    w: ['Mała obsada terenowa wobec 105 wizyt.', 'Zależność od zgód i terminów po stronie klientów.', 'Dane z loggerów wymagają kosztownej kontroli jakości.', 'Raporty powstają ręcznie, na wspólnym szablonie.'],
    o: ['Dodatkowe audyty fali 2 i kontrakty cykliczne.', 'Raport zbiorczy dla kilku sieci jako nowy produkt.', 'Rekomendacje operacyjne mogą otworzyć zlecenia wdrożeniowe.', 'Polecenia między sieciami należącymi do tych samych grup.'],
    t: ['Szczyt sezonu i ograniczony dostęp do zaplecza.', 'Wyciek poufnych danych klienta lub zdjęć z placówek.', 'Rozrost zakresu bez wyceny (prośby o dodatkowe placówki).', 'Konkurencja z tańszymi audytami bez pomiarów.'],
    strategy: [
      { k: 'SO', txt: 'Wykorzystać dane z loggerów, aby wyróżnić raporty konkretnymi pomiarami i zaproponować kontrakty cykliczne.' },
      { k: 'WO', txt: 'Zrekrutować dwóch audytorów i łączyć trasy, aby zrealizować falę 2 bez utraty jakości.' },
      { k: 'ST', txt: 'Chronić dane (NDA, szyfrowanie) i wyceniać zmiany zakresu jako osobne zlecenia.' },
      { k: 'WT', txt: 'Planować wizyty poza godzinami szczytu i mieć zapasowe terminy na okres przedświąteczny.' },
    ],
  };

  /* ---------- karta wyników ---------- */
  D.meta.scorecard = { note: 'Część wskaźników liczy się automatycznie z zadań, spotkań i budżetu. Pozostałe wpisuje się ręcznie po każdym cyklu pomiaru.', rows: [
    { id: 'k1', persp: 'Finanse', goal: 'Utrzymać koszty w budżecie', name: 'Tempo wydatków wobec upływu czasu (wyprzedzenie)', unit: 'pp', target: 10, mode: 'atmost', auto: 'budget', current: null, source: 'Zestawienie wydatków · co tydzień', owner: 'Karolina' },
    { id: 'k2', persp: 'Klient', goal: 'Dostarczać raporty, które klienci cenią', name: 'Średnia ocena zadowolenia klientów (1–5)', unit: '/5', target: 4.5, mode: 'atleast', auto: null, current: 4.6, source: 'Ankieta po prezentacji wyników', owner: 'Natalia' },
    { id: 'k3', persp: 'Klient', goal: 'Dostarczać raporty, które klienci cenią', name: 'Raporty dostarczone w terminie', unit: '%', target: 95, mode: 'atleast', auto: null, current: 80, source: 'Rejestr raportów · co tydzień', owner: 'Natalia' },
    { id: 'k4', persp: 'Procesy', goal: 'Zrealizować badanie terenowe zgodnie z planem', name: 'Placówki zbadane (z 105 zaplanowanych)', unit: '', target: 105, mode: 'atleast', auto: 'visits', current: null, source: 'Listy wizyt w zadaniach · na bieżąco', owner: 'Tomasz' },
    { id: 'k5', persp: 'Procesy', goal: 'Zapewnić wiarygodny status i odpowiedzialność', name: 'Aktywne zadania z właścicielem, terminem i kryterium ukończenia', unit: '%', target: 100, mode: 'atleast', auto: 'quality', current: null, source: 'Zadania · co tydzień', owner: 'Karolina' },
    { id: 'k6', persp: 'Procesy', goal: 'Zapewnić wiarygodny status i odpowiedzialność', name: 'Ustalenia ze spotkań zamienione na zadania', unit: '%', target: 90, mode: 'atleast', auto: 'agreements', current: null, source: 'Spotkania i zadania · co tydzień', owner: 'Cały zespół' },
    { id: 'k7', persp: 'Jakość danych', goal: 'Mieć dane, którym można zaufać', name: 'Kompletność odczytów z loggerów', unit: '%', target: 98, mode: 'atleast', auto: null, current: 94, source: 'Kontrola jakości danych · każda partia', owner: 'Marek' },
    { id: 'k8', persp: 'Jakość danych', goal: 'Mieć dane, którym można zaufać', name: 'Niezgodności protokołu na 100 wizyt', unit: '', target: 3, mode: 'atmost', auto: null, current: 5, source: 'Kontrola próbki protokołów', owner: 'Ewa' },
  ] };

  /* ---------- plan działań ---------- */
  D.meta.plan = { note: 'Plan projektu 2 listopada – 18 grudnia 2026. Kroki wykonane odhaczamy, a kolejne można zamienić w zadania jednym kliknięciem.', rows: [
    { id: 'pl1', start: '2026-11-02', when: '2–6.11', due: '2026-11-06', action: 'Brief z klientami, oczyszczenie listy zleceń i dobór próby (21 sieci, 5 placówek).', owner: 'Karolina + Natalia', criterion: '21 unikalnych zleceń i lista 105 placówek zatwierdzona.', done: true },
    { id: 'pl2', start: '2026-11-09', when: '9–13.11', due: '2026-11-13', action: 'Zgody klientów, protokół audytu i szkolenie audytorów.', owner: 'Natalia + Ewa + Tomasz', criterion: 'Podpisane NDA, protokół v2 zatwierdzony, 3 sesje szkoleniowe.', done: true },
    { id: 'pl3', start: '2026-11-09', when: '9–27.11', due: '2026-11-27', action: 'Wizyty terenowe — fala 1 (dyskonty, convenience, drogerie, część supermarketów).', owner: 'Tomasz + audytorzy', criterion: '63 wizyty wykonane, komplet danych z loggerów.', done: false },
    { id: 'pl4', start: '2026-11-23', when: '23.11–11.12', due: '2026-12-11', action: 'Wizyty terenowe — fala 2 (hipermarkety, zoologiczne, stacje paliw, elektronika).', owner: 'Tomasz + dodatkowi audytorzy', criterion: '42 wizyty wykonane, powtórki pomiarów zakończone.', done: false },
    { id: 'pl5', start: '2026-11-24', when: '24.11–11.12', due: '2026-12-11', action: 'Kontrola jakości danych i analiza wyników.', owner: 'Marek + Ewa', criterion: 'Kompletność odczytów ≥ 98%, wyniki policzone dla 21 zleceń.', done: false },
    { id: 'pl6', start: '2026-12-07', when: '7–16.12', due: '2026-12-16', action: 'Raporty dla klientów (21) na wspólnym szablonie.', owner: 'Natalia + Ewa', criterion: 'Raporty przekazane w terminie, potwierdzony odbiór.', done: false },
    { id: 'pl7', start: '2026-12-14', when: '14–18.12', due: '2026-12-18', action: 'Prezentacje wyników, ankieta klientów i zamknięcie projektu.', owner: 'Karolina + Natalia', criterion: 'Średnia ocena ≥ 4,5, rozliczenie budżetu, lista wniosków.', done: false },
  ] };

  /* ---------- budżet ---------- */
  const ex = (id, date, name, amount) => ({ id, date, name, amount });
  D.meta.budget = { estimate: 148000, yearly: 9600, tolerance: 10, note: 'Budżet obejmuje honoraria audytorów, dojazdy i noclegi, loggery, narzędzia analityczne, szkolenia, ubezpieczenie i podwykonawców.', expenses: [
    ex('e1', '2026-11-03', 'Honoraria audytorów: fala 1 (zaliczka)', 24000),
    ex('e2', '2026-11-04', 'Loggery temperatury (24 szt.)', 9840),
    ex('e3', '2026-11-05', 'Licencja narzędzia do analiz (12 mies.)', 4200),
    ex('e4', '2026-11-06', 'Szkolenie audytorów (3 sesje)', 3600),
    ex('e5', '2026-11-09', 'Dojazdy i paliwo: tydzień 1', 5120),
    ex('e6', '2026-11-10', 'Noclegi: wizyty wyjazdowe', 3980),
    ex('e7', '2026-11-12', 'Podwykonawca: audytor zewnętrzny (Śląsk)', 12000),
    ex('e8', '2026-11-13', 'Dojazdy i paliwo: tydzień 2', 4860),
    ex('e9', '2026-11-13', 'Aplikacja terenowa: licencja i SMS', 1890),
    ex('e10', '2026-11-13', 'Ubezpieczenie OC audytorów', 2300),
  ] };

  /* ---------- raport statusowy ---------- */
  D.meta.status = {
    overall: 'risk',
    summary: 'Projekt jest zagrożony terminowo. Pięć raportów dostarczono, ale Dino i Hebe są po terminie, trzy zlecenia czekają na zgodę lub doprecyzowanie, a wydatki wyprzedzają harmonogram. Decyzje szefa odblokują Kaufland i Stację Paliw.',
    rows: [
      { id: 's1', area: 'Zgody klientów', state: 'risk', text: 'NDA podpisane dla 17 z 21 sieci. Kaufland czeka na zgodę działu prawnego, „Stacja Paliw” na doprecyzowanie zlecenia.', next: 'Eskalacja do opiekunów klientów i call 17.11. Decyzje szefa na przeglądzie 16.11.' },
      { id: 's2', area: 'Obsada terenowa', state: 'risk', text: 'Tomasz ma najwięcej otwartych zadań. Fala 2 obejmuje 42 wizyty w okresie przedświątecznym.', next: 'Decyzja o rekrutacji dwóch audytorów i plan wizyt fali 2.' },
      { id: 's3', area: 'Dane z loggerów', state: 'ok', text: 'Partia 2 loggerów w kalibracji. Kontrola jakości partii 1 jeszcze nie ruszyła.', next: 'Kontrola jakości danych i przegląd 24.11.' },
    ],
    decisions: ['Kaufland: przesunąć wizyty do fali 2 i poprosić opiekuna klienta o przyspieszenie zgody.', 'Stacja Paliw: wystąpić do klienta o doprecyzowanie przed wyceną.', 'Rekrutacja dwóch audytorów: akceptacja budżetu ok. 18 000 zł.'],
  };

  /* ---------- karta projektu ---------- */
  D.meta.project = {
    name: 'Menedżerski Panel Zarządzania',
    title: 'Badanie logistyki w sieciach handlowych',
    goal: 'Zbadać przebieg dostaw i zasilania półek w 21 sieciach handlowych z listy zleceń, wskazać wąskie gardła logistyczne i dostarczyć każdemu klientowi raport z rekomendacjami operacyjnymi.',
    start: '2026-11-02', end: '2026-12-18',
    facts: [
      { k: 'Plan', v: '2 listopada – 18 grudnia 2026' },
      { k: 'Zakres', v: '21 sieci handlowych, 5 placówek na sieć (105 wizyt)' },
      { k: 'Zespół', v: '5 osób' },
      { k: 'Źródło zleceń', v: 'plik „zlecenia_badania_logistyka” (22 wiersze, 21 unikalnych zleceń)' },
    ],
    scopeIn: ['Audyty logistyki dostaw w 21 sieciach', 'Pomiary temperatury w łańcuchu chłodniczym (loggery)', 'Raport z rekomendacjami dla każdego klienta', 'Prezentacja wyników i ankieta klienta', 'Zbiorcze podsumowanie dla kierownictwa'],
    scopeOut: ['Wdrożenie rekomendacji w sieciach', 'Audyty magazynów centralnych', 'Badania poza Polską', 'Dodatkowe placówki ponad próbę (wycena osobno)'],
  };

  /* ---------- wymagania MVP (Etap 4) ----------
     Lista wynika z kart Trello (kalendarz, spotkania, zadania z ustaleń,
     dobór uczestników, dashboard/KPI, analizy, budżet) i z tego, co panel
     faktycznie robi — nie dopisano tu nowych funkcji produktu.
     Status „todo” = do zatwierdzenia; zatwierdza je Szef decyzją na karcie
     „Zakres MVP i kryteria odbioru” (widok Do decyzji). Po zatwierdzeniu
     wszystkie statusy zmieniają się na „approved” (zob. dc-resolve). */
  D.meta.requirements = {
    note: 'Wymagania MVP z priorytetem MoSCoW (Must / Should / Could / Won’t). Zatwierdzenie zakresu to decyzja Szefa — do tego czasu wszystkie statusy to „Do zatwierdzenia”.',
    rows: [
      { id: 'r1', priority: 'Must', title: 'Kalendarz i spotkania', acceptance: 'Spotkanie ma datę, godzinę, cel i uczestników; lista spotkań jest widoczna w harmonogramie wraz z agendą i notatkami.', status: 'todo' },
      { id: 'r2', priority: 'Must', title: 'Ustalenia ze spotkań zamieniane w zadania', acceptance: 'Ustalenie można zamienić w zadanie jednym kliknięciem; zadanie zachowuje powiązanie ze spotkaniem i jego punktem.', status: 'todo' },
      { id: 'r3', priority: 'Must', title: 'Dobór uczestników spotkań', acceptance: 'Panel rekomenduje uczestników z uzasadnieniem (reguły punktowe); skład zawsze zatwierdza organizator.', status: 'todo' },
      { id: 'r4', priority: 'Must', title: 'Zadania: statusy, terminy, właściciele, monitoring po terminie', acceptance: 'Każde aktywne zadanie ma właściciela i termin; zadania po terminie są widoczne na Przeglądzie i w widoku Do decyzji.', status: 'todo' },
      { id: 'r5', priority: 'Must', title: 'Dashboard i statystyki zespołu', acceptance: 'Dashboard pokazuje liczbę spotkań, czas spotkań, realizację i terminowość zadań oraz zadania według statusów.', status: 'todo' },
      { id: 'r6', priority: 'Should', title: 'PESTEL, SWOT, rejestr ryzyk, raport statusowy i KPI', acceptance: 'Analizy, macierz ryzyk 5×5, raport statusowy i karta wyników są dostępne w panelu i przeliczają się z danych.', status: 'todo' },
      { id: 'r7', priority: 'Should', title: 'Budżet i kosztorys', acceptance: 'Wydatki są zestawione wobec budżetu wraz z tempem wydatków wobec upływu czasu.', status: 'todo' },
      { id: 'r8', priority: 'Won’t', title: 'Wdrożenie rekomendacji w sieciach', acceptance: 'Poza zakresem MVP: panel nie wdraża rekomendacji w placówkach i nie prowadzi audytów magazynów centralnych.', status: 'todo' },
    ],
  };

  /* ================= HISTORIA 2026 (styczeń – październik) ================= */
  const ts = (md, h = '10:00') => `2026-${md}T${h}:00`;
  const minusDays = (md, n) => { const d = new Date(`2026-${md}T12:00:00`); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T09:00:00`; };
  const HIST = [
    // [id, faza, tytuł, osoby, MM-DD, etykiety, opcje]
    ['h01', 'f1', 'Analiza rynku badań logistycznych w handlu', ['ek'], '01-23', ['l_met'], { desc: 'Przegląd konkurencji, metod pomiaru i cen usług audytowych w handlu detalicznym.' }],
    ['h02', 'f1', 'Budżet roczny 2026 i plan zatrudnienia', ['kw'], '01-16', ['l_klient']],
    ['h03', 'f1', 'Zebranie wymagań od potencjalnych klientów (8 rozmów)', ['nd', 'kw'], '02-06', ['l_klient'], { cl: ['Rozmowy', ['Sieć convenience', 'Sieć dyskontowa', 'Drogeria', 'Sieć zoologiczna', 'Stacje paliw', 'Elektronika', 'Supermarkety', 'Hipermarkety']] }],
    ['h04', 'f1', 'Szablon oferty badania (zakres, cennik, harmonogram)', ['kw', 'nd'], '02-13', ['l_klient'], { decision: { status: 'changes', q: 'Czy zatwierdzasz układ oferty badania?', by: 'nd', asked: '02-11', at: '02-12', note: 'Dodać wariant cenowy z dodatkowymi placówkami i skrócić opis metody.' } }],
    ['h05', 'f1', 'Rekrutacja 3 audytorów terenowych', ['tz'], '02-20', ['l_klient'], { cl: ['Stanowiska', ['Audytor: region centralny', 'Audytor: region południowy', 'Audytor: region północny']] }],
    ['h06', 'f1', 'Wybór dostawcy loggerów temperatury (3 oferty)', ['ml'], '02-26', ['l_data'], { decision: { status: 'approved', q: 'Czy zatwierdzasz dostawcę B (najlepszy stosunek ceny do dokładności)?', by: 'ml', asked: '02-24', at: '02-25', note: 'Zatwierdzam. Zamówić 6 sztuk do pilotażu.' } }],
    ['h07', 'f1', 'Wzór umowy o poufności (NDA) z doradcą prawnym', ['nd'], '02-27', ['l_klient']],
    ['h08', 'f1', 'Szkolenie BHP i RODO dla audytorów', ['tz', 'ek'], '02-27', ['l_met']],
    ['h09', 'f2', 'Protokół audytu logistycznego (wersja 1)', ['ek'], '03-06', ['l_met']],
    ['h10', 'f2', 'Zakup loggerów do pilotażu (6 szt.)', ['ml'], '03-10', ['l_data']],
    ['h11', 'f2', 'Test aplikacji terenowej: wersja 0.9', ['ml', 'tz'], '03-13', ['l_data'], { cl: ['Scenariusze testu', ['Formularz wizyty', 'Zdjęcia zaplecza', 'Zapis offline', 'Eksport danych']] }],
    ['h12', 'f2', 'Pilotaż: wizyty w 3 placówkach (Warszawa, Łódź, Poznań)', ['tz', 'ek'], '03-27', ['l_data', 'l_met'], { cl: ['Wizyty w placówkach', ['Warszawa: wizyta i pomiary', 'Łódź: wizyta i pomiary', 'Poznań: wizyta i pomiary']] }],
    ['h13', 'f2', 'Zamknięcie I kwartału: podsumowanie wyników', ['kw'], '03-31', ['l_klient']],
    ['h14', 'f2', 'Analiza danych z pilotażu', ['ml'], '04-08', ['l_data']],
    ['h15', 'f2', 'Raport z pilotażu i wnioski do protokołu', ['ek', 'kw'], '04-15', ['l_met']],
    ['h16', 'f2', 'Ankieta zadowolenia placówek po pilotażu', ['nd'], '04-17', ['l_klient']],
    ['h17', 'f2', 'Protokół audytu logistycznego (wersja 1.1)', ['ek'], '04-23', ['l_met'], { decision: { status: 'approved', q: 'Czy zatwierdzasz protokół audytu w wersji 1.1 do użycia w badaniach?', by: 'ek', asked: '04-21', at: '04-22', note: 'Zatwierdzam. Zakres bez zmian, dodać pole o godzinie rozładunku.' } }],
    ['h18', 'f2', 'Rozliczenie pilotażu i przegląd ryzyk', ['kw'], '04-24', ['l_klient']],
    ['h19', 'f3', 'Lista 40 potencjalnych klientów (sieci handlowe)', ['nd'], '05-08', ['l_klient']],
    ['h20', 'f3', 'Udział w targach logistycznych (stoisko informacyjne)', ['kw', 'nd'], '05-13', ['l_klient']],
    ['h21', 'f3', 'Prezentacje oferty dla 9 sieci', ['nd', 'kw'], '06-12', ['l_klient'], { cl: ['Prezentacje', ['Sieć 1', 'Sieć 2', 'Sieć 3', 'Sieć 4', 'Sieć 5', 'Sieć 6', 'Sieć 7', 'Sieć 8', 'Sieć 9']] }],
    ['h22', 'f3', 'Wyceny dla zainteresowanych sieci', ['kw'], '06-26', ['l_klient']],
    ['h23', 'f3', 'Zamknięcie I półrocza: wyniki finansowe i plan II półrocza', ['kw'], '07-10', ['l_klient']],
    ['h24', 'f3', 'Plan zastępstw urlopowych (lipiec–sierpień)', ['kw', 'tz'], '07-17', ['l_klient']],
    ['h25', 'f3', 'Negocjacje warunków (zakres, termin, poufność)', ['kw', 'nd'], '07-31', ['l_klient']],
    ['h26', 'f3', 'Odpowiedź na zapytanie ofertowe (22 zlecenia)', ['kw', 'nd'], '09-04', ['l_klient'], { cl: ['Dokumenty oferty', ['Opis metody', 'Harmonogram', 'Wycena', 'Załączniki prawne']] }],
    ['h27', 'f3', 'Prezentacja końcowa oferty dla komisji', ['kw'], '09-18', ['l_klient']],
    ['h28', 'f3', 'Doprecyzowanie zakresu po pytaniach komisji', ['nd', 'ek'], '09-25', ['l_klient']],
    ['h29', 'f3', 'Aktualizacja budżetu na 21 zleceń (148 tys. zł)', ['kw'], '09-30', ['l_klient'], { decision: { status: 'approved', q: 'Czy zatwierdzasz budżet projektu 148 000 zł na 21 zleceń (5 placówek na sieć)?', by: 'kw', asked: '09-28', at: '09-29', note: 'Zatwierdzam. Rezerwa 10% zostaje w budżecie.' } }],
    ['h30', 'f4', 'Podpisanie umowy ramowej z klientami', ['kw', 'nd'], '10-08', ['l_klient']],
    ['h31', 'f4', 'Zamówienie loggerów temperatury (partia 1: 24 szt.)', ['ml'], '10-14', ['l_data']],
    ['h32', 'f4', 'Powołanie zespołu projektu i podział ról', ['kw'], '10-16', ['l_klient']],
    ['h33', 'f4', 'Harmonogram ramowy: fala 1 i fala 2', ['kw', 'tz'], '10-21', ['l_klient']],
    ['h34', 'f4', 'Rekrutacja audytora zewnętrznego (Śląsk)', ['tz'], '10-23', ['l_klient']],
    ['h35', 'f4', 'Wstępna analiza lokalizacji placówek do próby', ['ek', 'ml'], '10-30', ['l_data']],
  ];
  HIST.forEach(([id, phase, title, own, md, labels, o = {}]) => {
    const c = card(id, 'l_done', title, {
      phase, hist: true, labels, members: own.map((x) => M[x]), due: `2026-${md}`, desc: o.desc || '',
      created: minusDays(md, 12), updated: ts(md, '16:00'), closedAt: ts(md, '16:00'),
      checklists: o.cl ? [chk('k_' + id, o.cl[0], o.cl[1].map((t) => [t, 1]))] : [],
    });
    if (o.decision) {
      const d = o.decision;
      c.decision = { status: d.status, question: d.q, asked: ts(d.asked, '09:30'), by: M[d.by], note: d.note, at: ts(d.at, '08:45'), resolvedBy: 'boss' };
      c.comments = [ev('e_' + id + 'a', M[d.by], 'poproszono szefa o decyzję', ts(d.asked, '09:30')), ev('e_' + id + 'b', 'boss', `${{ approved: 'zatwierdzono', changes: 'zwrócono z uwagami', rejected: 'odrzucono' }[d.status]} decyzję: ${d.note}`, ts(d.at, '08:45'))];
    }
  });

  /* spotkania z historii (styczeń – październik) */
  const ALLK = ['kw', 'tz', 'ml', 'ek', 'nd'];
  const hm = (id, title, md, st, en, room, topic, org, parts, agenda, notes, items) => mt(id, title, `2026-${md}`, st, en, room, topic, org, parts, 'done', agenda, notes, items);
  hm('mh0108', 'Kick-off roku 2026: cele i budżet', '01-08', '10:00', '11:30', 'Sala A', ['l_klient'], 'kw', ALLK, 'Cele roku, budżet, plan zatrudnienia.', 'Cel roku: pierwszy kontrakt ramowy z siecią handlową.', [{ id: 'ih1', text: 'Przygotować budżet roczny i plan zatrudnienia', owner: M.kw, due: '2026-01-16', cardId: 'h02' }]);
  hm('mh0122', 'Warsztat: rynek badań logistycznych', '01-22', '13:00', '15:00', 'Sala B', ['l_met'], 'ek', ['ek', 'kw', 'nd'], 'Konkurencja, metody pomiaru, ceny usług.', '', [{ id: 'ih2', text: 'Zebrać wymagania od 8 potencjalnych klientów', owner: M.nd, due: '2026-02-06', cardId: 'h03' }]);
  hm('mh0226', 'Wybór dostawcy loggerów', '02-26', '11:00', '12:00', 'Online', ['l_data'], 'ml', ['ml', 'tz', 'kw'], 'Porównanie trzech ofert: cena, dokładność, serwis.', 'Wybrano dostawcę B.', [{ id: 'ih3', text: 'Złożyć zamówienie na 6 loggerów do pilotażu', owner: M.ml, due: '2026-03-10', cardId: 'h10' }]);
  hm('mh0312', 'Odprawa audytorów: pilotaż', '03-12', '09:00', '10:30', 'Sala A', ['l_met', 'l_data'], 'tz', ['tz', 'ek', 'ml'], 'Trasy pilotażu, protokół, praca z loggerami.', '', [{ id: 'ih4', text: 'Wykonać wizyty pilotażowe w 3 placówkach', owner: M.tz, due: '2026-03-27', cardId: 'h12' }]);
  hm('mh0409', 'Podsumowanie pilotażu: wnioski', '04-09', '10:00', '11:30', 'Sala A', ['l_met'], 'ek', ['ek', 'ml', 'tz', 'kw'], 'Wyniki pilotażu, braki w protokole, jakość danych.', 'Protokół wymaga pola o godzinie rozładunku.', [{ id: 'ih5', text: 'Poprawić protokół i przygotować wersję 1.1', owner: M.ek, due: '2026-04-23', cardId: 'h17' }]);
  hm('mh0514', 'Spotkanie z pierwszymi sieciami', '05-14', '14:00', '15:00', 'Online', ['l_klient'], 'nd', ['nd', 'kw'], 'Prezentacja oferty, pytania o dostęp do placówek.', 'Zainteresowanie zgłosiło 9 sieci.', []);
  hm('mh0618', 'Negocjacje warunków z klientami', '06-18', '11:00', '12:30', 'Online', ['l_klient'], 'kw', ['kw', 'nd'], 'Zakres, terminy, poufność, cena.', '', [{ id: 'ih6', text: 'Przygotować wyceny dla zainteresowanych sieci', owner: M.kw, due: '2026-06-26', cardId: 'h22' }]);
  hm('mh0709', 'Przegląd półroczny 2026', '07-09', '10:00', '12:00', 'Sala A', ['l_klient'], 'kw', ALLK, 'Wyniki I półrocza, plan II półrocza, urlopy.', '', [{ id: 'ih7', text: 'Zaplanować zastępstwa na okres urlopowy', owner: M.kw, due: '2026-07-17', cardId: 'h24' }]);
  hm('mh0827', 'Planowanie sezonu jesiennego', '08-27', '10:00', '11:30', 'Sala A', ['l_klient'], 'kw', ALLK, 'Po wakacjach: kalendarz zapytań ofertowych i obsada.', '', []);
  hm('mh0924', 'Zapytanie ofertowe: omówienie 22 zleceń', '09-24', '10:00', '12:00', 'Sala A', ['l_klient'], 'kw', ['kw', 'nd', 'ek'], 'Lista 22 zleceń, pytania komisji, zakres.', 'Do doprecyzowania zostały dwa wiersze listy.', [{ id: 'ih8', text: 'Doprecyzować zakres po pytaniach komisji', owner: M.nd, due: '2026-09-25', cardId: 'h28' }]);
  hm('mh1008', 'Podpisanie umowy ramowej', '10-08', '12:00', '13:00', 'Online', ['l_klient'], 'kw', ['kw', 'nd'], 'Podpisanie umowy ramowej z klientami.', 'Umowa podpisana.', []);
  hm('mh1022', 'Przygotowanie zespołu do badania jesiennego', '10-22', '10:00', '11:30', 'Sala A', ['l_met', 'l_data'], 'kw', ALLK, 'Role, harmonogram fal, narzędzia, budżet.', '', [{ id: 'ih9', text: 'Zrekrutować audytora zewnętrznego (Śląsk)', owner: M.tz, due: '2026-10-23', cardId: 'h34' }]);
  Object.values(D.meetings).forEach((m) => (m.items || []).forEach((it) => { const c = it.cardId && D.cards[it.cardId]; if (c && !c.source) c.source = { meetingId: m.id, itemId: it.id }; }));

  /* spotkania cykliczne: przeglądy tygodniowe i miesięczne (bieżące i przyszłe) */
  ['2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'].forEach((d) => {
    const id = 'mw' + d.replace(/-/g, '');
    mt(id, 'Przegląd tygodniowy zespołu', d, '10:00', '11:00', 'Sala A', ['l_klient'], 'kw', ALLK, 'planned', 'Stan zadań, decyzje szefa, ryzyka i budżet.', '', []);
    D.meetings[id].series = { id: 'przeglad-tyg', label: 'co tydzień' };
  });
  [['mm20270105', '2027-01-05'], ['mm20270202', '2027-02-02']].forEach(([id, d]) => {
    mt(id, 'Przegląd miesięczny: wskaźniki i budżet', d, '10:00', '11:00', 'Online', ['l_klient'], 'kw', ['kw', 'ml', 'nd'], 'planned', 'Karta wyników, wydatki, ryzyka, wnioski na kolejny miesiąc.', '', []);
    D.meetings[id].series = { id: 'przeglad-mies', label: 'co miesiąc' };
  });
  mt('mf1222', 'Podsumowanie badania jesiennego z zespołem', '2026-12-22', '10:00', '12:00', 'Sala A', ['l_klient', 'l_met'], 'kw', ALLK, 'planned', 'Co zadziałało, co poprawić w protokole, wnioski do edycji wiosennej.', '', []);
  mt('mf0119', 'Kwartalny przegląd z klientami cyklicznymi', '2027-01-19', '13:00', '14:30', 'Online', ['l_klient'], 'nd', ['nd', 'kw', 'ek'], 'planned', 'Wyniki badania, oczekiwania wobec kolejnej edycji.', '', []);
  mt('mf0127', 'Warsztat: planowanie edycji wiosennej 2027', '2027-01-27', '10:00', '12:00', 'Sala A', ['l_klient', 'l_met'], 'kw', ALLK, 'planned', 'Zakres, liczba sieci, obsada, budżet, kalendarz.', '', []);
  mt('mf0210', 'Szkolenie odświeżające audytorów (sesja 1)', '2027-02-10', '09:00', '12:00', 'Sala B', ['l_met'], 'tz', ['tz', 'ek', 'ml'], 'planned', 'Protokół w wersji 3, aplikacja terenowa, zasady w placówce.', '', []);
  D.meetings.mf0210.series = { id: 'szkolenie-kw', label: 'co kwartał' };

  /* ================= PLAN NA 3 MIESIĄCE (po zakończeniu badania jesiennego, do 26.02.2027) ================= */
  const FUT = [
    ['f01', 'Rozliczenie projektu jesiennego: faktury końcowe', ['nd', 'kw'], '2026-12-22', ['l_klient'], { cl: ['Rozliczenie', ['Zestawienie wizyt i kosztów', 'Faktury dla klientów', 'Potwierdzenie płatności']] }],
    ['f02', 'Podsumowanie roku 2026: wnioski i cele na 2027', ['kw'], '2026-12-23', ['l_klient']],
    ['f03', 'Raport miesięczny dla kierownictwa: grudzień', ['kw'], '2026-12-30', ['l_klient'], { series: { id: 'raport-mies', every: 'month', label: 'co miesiąc' } }],
    ['f04', 'Przegląd rejestru ryzyk', ['kw', 'ek'], '2026-12-21', ['l_klient'], { series: { id: 'ryzyka', every: 'fortnight', label: 'co 2 tygodnie' } }],
    ['f05', 'Przegląd rejestru ryzyk', ['kw', 'ek'], '2027-01-04', ['l_klient'], { series: { id: 'ryzyka', every: 'fortnight', label: 'co 2 tygodnie' } }],
    ['f06', 'Przegląd budżetu i prognoza kosztów na I kwartał 2027', ['kw'], '2027-01-08', ['l_klient'], { series: { id: 'budzet-kw', every: 'quarter', label: 'co kwartał', rolling: true } }],
    ['f07', 'Odnowienie umów NDA z klientami cyklicznymi', ['nd'], '2027-01-11', ['l_klient']],
    ['f08', 'Aktualizacja protokołu audytu do wersji 3 (wnioski z badania)', ['ek'], '2027-01-12', ['l_met']],
    ['f09', 'Kalibracja loggerów: przegląd kwartalny', ['ml'], '2027-01-15', ['l_data'], { series: { id: 'kalibracja', every: 'quarter', label: 'co kwartał', rolling: true }, cl: ['Kalibracja', ['Pomiar w komorze (0 °C i 8 °C)', 'Wymiana baterii', 'Aktualizacja oprogramowania', 'Protokół kalibracji']] }],
    ['f10', 'Przegląd rejestru ryzyk', ['kw', 'ek'], '2027-01-18', ['l_klient'], { series: { id: 'ryzyka', every: 'fortnight', label: 'co 2 tygodnie' } }],
    ['f11', 'Ankieta satysfakcji klientów (4 tygodnie po raportach)', ['nd'], '2027-01-20', ['l_klient']],
    ['f12', 'Zarchiwizować surowe dane i usunąć zdjęcia zaplecza (zgodnie z NDA)', ['ml', 'ek'], '2027-01-22', ['l_data'], { cl: ['Retencja danych', ['Zebrać pliki surowe z loggerów', 'Zarchiwizować dane w szyfrowanym repozytorium', 'Usunąć zdjęcia zaplecza', 'Potwierdzić usunięcie klientom']] }],
    ['f13', 'Planowanie edycji wiosennej 2027: oferta dla klientów', ['kw', 'nd'], '2027-01-26', ['l_klient']],
    ['f14', 'Raport miesięczny dla kierownictwa: styczeń', ['kw'], '2027-01-29', ['l_klient'], { series: { id: 'raport-mies', every: 'month', label: 'co miesiąc' } }],
    ['f15', 'Przegląd rejestru ryzyk', ['kw', 'ek'], '2027-02-01', ['l_klient'], { series: { id: 'ryzyka', every: 'fortnight', label: 'co 2 tygodnie' } }],
    ['f16', 'Szkolenie odświeżające dla audytorów (kwartalne)', ['tz', 'ek'], '2027-02-09', ['l_met'], { series: { id: 'szkolenie-kw', every: 'quarter', label: 'co kwartał', rolling: true } }],
    ['f17', 'Rekrutacja audytorów na sezon wiosenny', ['tz'], '2027-02-12', ['l_klient']],
    ['f18', 'Przegląd rejestru ryzyk', ['kw', 'ek'], '2027-02-15', ['l_klient'], { series: { id: 'ryzyka', every: 'fortnight', label: 'co 2 tygodnie' } }],
    ['f19', 'Przegląd roczny umowy ramowej z klientami', ['kw'], '2027-02-19', ['l_klient']],
    ['f20', 'Raport miesięczny dla kierownictwa: luty', ['kw'], '2027-02-26', ['l_klient'], { series: { id: 'raport-mies', every: 'month', label: 'co miesiąc' } }],
  ];
  FUT.forEach(([id, title, own, due, labels, o = {}]) => {
    card('t_' + id, 'l_todo', title, {
      phase: 'f6', labels, members: own.map((x) => M[x]), due, series: o.series ? { rolling: false, ...o.series } : undefined,
      checklists: o.cl ? [chk('k_' + id, o.cl[0], o.cl[1].map((t) => [t, 0]))] : [],
      created: '2026-11-10T09:00:00',
    });
    if (!D.cards['t_' + id].series) delete D.cards['t_' + id].series;
  });
  /* zadanie cykliczne w trakcie badania: po zakończeniu powstaje kolejne (partia 2, 3, ...) */
  D.cards.t_jakosc.series = { id: 'jakosc-partie', every: 'fortnight', label: 'co 2 tygodnie', rolling: true };

  /* zamknięte ryzyka z wcześniejszych faz */
  risk(9, 'Brak placówek chętnych do pilotażu', 3, 4, 'Placówki odmawiały wizyt pilotażowych.', 'Zamknięte: pilotaż odbył się w 3 placówkach (marzec).', ['tz']); D.risks.r9.status = 'closed';
  risk(10, 'Opóźnienie dostawy loggerów do pilotażu', 3, 3, 'Dostawca przesunął termin o 2 tygodnie.', 'Zamknięte: loggery dostarczono, pilotaż bez opóźnień.', ['ml']); D.risks.r10.status = 'closed';
  risk(11, 'Odejście audytora w trakcie pilotażu', 2, 4, 'Zgłoszenie rezygnacji w kwietniu.', 'Zamknięte: zastępstwo z rekrutacji lutowej.', ['tz', 'kw']); D.risks.r11.status = 'closed';
  risk(12, 'Niejasny zakres zapytania ofertowego', 3, 4, 'Pytania komisji o dwa wiersze listy zleceń.', 'Zamknięte: zakres doprecyzowany przed złożeniem oferty.', ['nd']); D.risks.r12.status = 'closed';

  /* wydatki 2026 sprzed projektu jesiennego (poza budżetem 148 tys. zł) */
  D.meta.budget.expenses.unshift(
    ex('x01', '2026-01-12', 'Raport branżowy o rynku usług logistycznych', 2900),
    ex('x02', '2026-01-30', 'Konsultacje prawne: NDA i RODO', 3800),
    ex('x03', '2026-02-18', 'Ogłoszenia rekrutacyjne (audytorzy)', 1450),
    ex('x04', '2026-02-27', 'Szkolenie BHP i RODO dla audytorów', 2600),
    ex('x05', '2026-03-10', 'Loggery do pilotażu (6 szt.)', 2460),
    ex('x06', '2026-03-24', 'Dojazdy i noclegi: pilotaż', 2180),
    ex('x07', '2026-04-02', 'Licencja aplikacji terenowej (pilotaż)', 1200),
    ex('x08', '2026-04-15', 'Druk materiałów oferty', 780),
    ex('x09', '2026-05-12', 'Targi logistyczne: stoisko i dojazd', 8900),
    ex('x10', '2026-05-28', 'Hosting i domena strony oferty', 640),
    ex('x11', '2026-06-10', 'Dojazdy: prezentacje oferty dla sieci', 3150),
    ex('x12', '2026-06-30', 'Ubezpieczenie OC (roczne)', 4100),
    ex('x13', '2026-07-15', 'Wsparcie prawne: umowa ramowa', 3300),
    ex('x14', '2026-08-20', 'Narzędzie do wycen (licencja)', 1900),
    ex('x15', '2026-09-08', 'Dojazdy: prezentacja przed komisją', 1240),
    ex('x16', '2026-09-30', 'Wynajem sali na prezentację ofertową', 1600),
    ex('x17', '2026-10-20', 'Materiały szkoleniowe dla audytorów', 900),
  );

  /* fazy roku, kamienie milowe, trend wskaźników */
  D.meta.phases = [
    { id: 'f1', name: 'Przygotowanie oferty i zespołu', start: '2026-01-05', end: '2026-02-27', note: 'Zespół audytorów, wzór NDA, wybór dostawcy loggerów i szablon oferty.' },
    { id: 'f2', name: 'Pilotaż metodologii', start: '2026-03-02', end: '2026-04-24', note: 'Protokół audytu w wersji 1.1 po wizytach w 3 placówkach pilotażowych.' },
    { id: 'f3', name: 'Pozyskanie klientów i umowy', start: '2026-05-04', end: '2026-09-30', note: 'Prezentacje oferty dla 9 sieci, zapytanie ofertowe na 22 zlecenia i budżet 148 tys. zł.' },
    { id: 'f4', name: 'Przygotowanie badania jesiennego', start: '2026-10-01', end: '2026-11-01', note: 'Umowa ramowa, zespół projektu, harmonogram fal i zamówienie loggerów.' },
    { id: 'f5', name: 'Badanie jesienne: 21 sieci', start: '2026-11-02', end: '2026-12-18', note: 'Bieżące badanie terenowe, analiza danych i raporty dla klientów.' },
    { id: 'f6', name: 'Cykl raportowy i edycja wiosenna 2027', start: '2026-12-21', end: '2027-02-26', note: 'Rozliczenie, raporty miesięczne, kalibracje i planowanie kolejnej edycji.' },
  ];
  D.meta.milestones = [
    { id: 'ms1', date: '2026-02-27', title: 'Oferta i zespół gotowe' },
    { id: 'ms2', date: '2026-04-23', title: 'Protokół v1.1 zatwierdzony' },
    { id: 'ms3', date: '2026-07-10', title: 'Przegląd półroczny' },
    { id: 'ms4', date: '2026-09-30', title: 'Budżet 148 tys. zł zatwierdzony' },
    { id: 'ms5', date: '2026-10-08', title: 'Umowa ramowa podpisana' },
    { id: 'ms6', date: '2026-11-02', title: 'Start badania jesiennego' },
    { id: 'ms7', date: '2026-12-18', title: 'Prezentacje wyników' },
    { id: 'ms8', date: '2027-02-26', title: 'Koniec cyklu raportowego' },
  ];
  D.meta.kpiHistory = {
    k2: [['2026-03', 4.1], ['2026-04', 4.2], ['2026-05', 4.2], ['2026-06', 4.3], ['2026-07', 4.4], ['2026-08', 4.4], ['2026-09', 4.5], ['2026-10', 4.5]],
    k3: [['2026-03', 100], ['2026-04', 100], ['2026-05', 92], ['2026-06', 100], ['2026-07', 100], ['2026-08', 95], ['2026-09', 100], ['2026-10', 100]],
    k7: [['2026-03', 88], ['2026-04', 90], ['2026-05', 93], ['2026-06', 94], ['2026-07', 95], ['2026-08', 96], ['2026-09', 96], ['2026-10', 95]],
  };
  D.meta.project.horizon = '2027-02-26';

  /* ================= KALENDARZ: więcej spotkań oraz zadania nadzorcze Szefa ================= */
  M.boss = 'boss';
  const iso = (s, n = 0) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dowOf = (s) => (new Date(s + 'T12:00:00').getDay() + 6) % 7;
  const HOLI = new Set(['2026-01-01', '2026-01-06', '2026-04-06', '2026-05-01', '2026-06-04', '2026-11-11', '2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01', '2027-01-06']);
  const wd = (s) => { let d = s; while (dowOf(d) >= 5 || HOLI.has(d)) d = iso(d, 1); return d; };
  const endOf = (t, mins) => { const [h, m] = t.split(':').map(Number); const x = h * 60 + m + mins; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const CAL_END = '2027-02-26';
  const FN = { tz: 'Tomasz', ek: 'Ewa', ml: 'Marek', nd: 'Natalia', kw: 'Karolina' };
  const keyOf = (id) => Object.keys(M).find((k) => M[k] === id);
  const BOOK = ['Sala A', 'Sala B'];
  const roomBusy = (date, room, st, en) => BOOK.includes(room) && Object.values(D.meetings).some((m) => m.date === date && m.room === room && m.start < en && st < m.end);
  let mxN = 0;
  const addMx = (title, date, st, en, rooms, topic, org, parts, agenda, series, idOverride) => {
    const d = wd(date); if (d > CAL_END) return null;
    const id = idOverride || 'mx' + String(++mxN).padStart(3, '0'); if (D.meetings[id]) return null;
    const room = rooms.find((r) => !roomBusy(d, r, st, en)) || 'Online';
    mt(id, title, d, st, en, room, topic, org, parts, d < DEMO_START ? 'done' : 'planned', agenda, '', []);
    if (series) D.meetings[id].series = series;
    return id;
  };
  const ALLB = [...ALLK, 'boss'];

  /* 1. przegląd tygodniowy zespołu w każdy poniedziałek (od stycznia) */
  for (let d = '2026-01-12'; d <= '2026-11-09'; d = iso(d, 7)) {
    const dd = wd(d);
    addMx('Przegląd tygodniowy zespołu', dd, '10:00', '11:00', ['Sala A', 'Sala B'], ['l_klient'], 'kw', ALLB, 'Stan zadań, decyzje szefa, ryzyka i budżet.', { id: 'przeglad-tyg', label: 'co tydzień' }, 'mw' + dd.replace(/-/g, ''));
  }
  /* 2. rozmowy 1:1 Szefa z każdą osobą (nadzór nad zespołem): co miesiąc do września, potem co 2 tygodnie */
  ['tz', 'ek', 'ml', 'nd', 'kw'].forEach((p, i) => {
    const slot = ['14:00', '14:30', '15:00', '15:30', '16:00'][i]; const ttl = `Rozmowa 1:1 z Szefem: ${FN[p]}`; const ag = 'Obciążenie, blokery, rozwój i nastroje w zespole.';
    for (let m = 0; m < 9; m++) {
      const first = `2026-${String(m + 1).padStart(2, '0')}-01`; const mon = iso(first, (7 - dowOf(first)) % 7);
      addMx(ttl, iso(mon, 7 * (i % 4) + 1 + (i % 3)), slot, endOf(slot, 30), ['Gabinet szefa'], ['l_klient'], 'boss', ['boss', p], ag, { id: '1na1-' + p, label: 'co miesiąc' });
    }
    for (let d = iso('2026-10-06', [0, 1, 2, 8, 9][i]); d <= CAL_END; d = iso(d, 14)) addMx(ttl, d, slot, endOf(slot, 30), ['Gabinet szefa'], ['l_klient'], 'boss', ['boss', p], ag, { id: '1na1-' + p, label: 'co 2 tygodnie' });
  });
  /* 3. poranny stand-up w trakcie badania jesiennego */
  for (let d = '2026-11-02'; d <= '2026-12-18'; d = iso(d, 1)) { if (dowOf(d) >= 5 || HOLI.has(d)) continue; addMx('Poranny stand-up zespołu', d, '08:45', '09:00', ['Online'], ['l_klient'], 'kw', ['kw', 'tz', 'ml', 'ek', 'nd'], 'Co zrobione, co dziś, co blokuje.', { id: 'standup', label: 'codziennie' }); }
  /* 4. rozmowy z klientami: otwarcie, uzgodnienie wizyt i przekazanie raportu dla każdej z 21 sieci */
  Object.values(D.cards).filter((c) => /^c_/.test(c.id) && !c.stage && D.lists[c.listId].kind === 'status' && c.due && !c.hist).forEach((c, i) => {
    const client = c.title.replace(/\s+—.*$/, ''); const own = (c.members || []).map(keyOf).filter(Boolean); const slot = ['09:30', '11:00', '13:00', '14:00', '15:30'][i % 5];
    addMx(`Call otwarcia: ${client}`, iso(c.due, -24), slot, endOf(slot, 30), ['Online'], ['l_klient'], own[0], own, `Zakres audytu, kontakt w placówkach, terminy wizyt (${client}).`);
    addMx(`Uzgodnienie wizyt i okien dostaw: ${client}`, iso(c.due, -9), slot, endOf(slot, 30), ['Online'], ['l_klient'], own[0], own, 'Harmonogram wizyt, dostęp do zaplecza, osoby do kontaktu.');
    addMx(`Przekazanie raportu: ${client}`, iso(c.due, 2), slot, endOf(slot, 45), ['Online'], ['l_klient'], own[0], own, 'Omówienie wyników i rekomendacji operacyjnych.');
  });
  /* 5. debriefing wizyt w piątki, przegląd jakości danych co 2 tygodnie */
  let wk = 0;
  for (let d = '2026-11-06'; d <= '2026-12-11'; d = iso(d, 7)) addMx(`Debriefing wizyt: tydzień ${++wk}`, d, '14:00', '15:00', ['Sala B', 'Sala A'], ['l_met', 'l_data'], 'tz', ['tz', 'ek', 'ml', 'nd'], 'Wnioski z wizyt, niezgodności protokołu, plan na kolejny tydzień.', { id: 'debrief', label: 'co tydzień' });
  for (let d = '2026-10-08'; d <= '2026-12-17'; d = iso(d, 14)) addMx('Przegląd jakości danych z loggerów', d, '13:00', '14:00', ['Online'], ['l_data'], 'ml', ['ml', 'ek', 'tz'], 'Kompletność odczytów, luki w danych, kalibracje.', { id: 'jakosc-dane', label: 'co 2 tygodnie' });
  /* 6. nadzór Szefa: przegląd wyników miesiąca (ostatni piątek) i ocena okresowa zespołu (kwartał) */
  for (let k = 0; k < 14; k++) {
    const y = 2026 + Math.floor(k / 12); const mo = k % 12; let d = iso(`${y}-${String(mo + 1).padStart(2, '0')}-01`, 0); const last = new Date(y, mo + 1, 0); d = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`;
    while (dowOf(d) !== 4) d = iso(d, -1);
    addMx('Przegląd wyników miesiąca z zespołem (Szef)', d, '15:00', '16:00', ['Sala A', 'Sala B'], ['l_klient'], 'boss', ALLB, 'Wskaźniki, wydatki, ryzyka, obciążenie osób i wnioski na kolejny miesiąc.', { id: 'szef-mies', label: 'co miesiąc' });
  }
  ['2026-03-31', '2026-06-30', '2026-09-29', '2026-12-15'].forEach((d) => addMx('Ocena okresowa zespołu (Szef)', d, '13:00', '15:00', ['Sala A', 'Sala B'], ['l_klient'], 'boss', ALLB, 'Realizacja celów kwartału, rozmowy o rozwoju i obsadzie.', { id: 'ocena-kw', label: 'co kwartał' }));
  /* 7. szkolenia, warsztaty, rekrutacja i spotkania kierownictwa */
  [
    ['2026-01-15', 'Szkolenie: Excel i analiza danych logistycznych', '10:00', '13:00', ['Sala B'], ['l_data'], 'ek', ['ek', 'ml', 'nd'], 'Tabele przestawne, czyszczenie danych, wykresy.'],
    ['2026-02-18', 'Warsztat: projektowanie protokołu audytu', '10:00', '12:30', ['Sala B'], ['l_met'], 'ek', ['ek', 'tz', 'ml'], 'Pola protokołu, skale ocen, zdjęcia.'],
    ['2026-03-19', 'Szkolenie: obsługa loggerów temperatury', '09:00', '11:00', ['Sala B'], ['l_data'], 'ml', ['ml', 'tz', 'ek'], 'Konfiguracja, kalibracja, odczyt i archiwizacja.'],
    ['2026-04-22', 'Warsztat: raportowanie dla klienta', '13:00', '15:00', ['Sala B'], ['l_klient'], 'nd', ['nd', 'kw', 'ek'], 'Układ raportu, rekomendacje operacyjne.'],
    ['2026-05-20', 'Szkolenie: RODO i poufność danych klientów', '10:00', '12:00', ['Sala A'], ['l_klient'], 'nd', ALLB, 'Zasady pracy z danymi, NDA, zdjęcia w placówkach.'],
    ['2026-06-10', 'Warsztat: bezpieczeństwo pracy w placówkach', '10:00', '12:00', ['Sala B'], ['l_met'], 'tz', ['tz', 'ek', 'ml'], 'BHP, zachowanie w zapleczu, łańcuch chłodniczy.'],
    ['2026-07-15', 'Szkolenie: rozmowy z klientem i negocjacje', '10:00', '13:00', ['Sala A'], ['l_klient'], 'kw', ['kw', 'nd', 'ek'], 'Przygotowanie oferty, obiekcje, zmiany zakresu.'],
    ['2026-08-19', 'Warsztat: retrospektywa półrocza', '10:00', '12:00', ['Sala A'], ['l_klient'], 'kw', ALLB, 'Co działało, co poprawić, plan II półrocza.'],
    ['2026-09-16', 'Szkolenie: aplikacja terenowa (wersja pilotażowa)', '10:00', '12:00', ['Sala B'], ['l_met', 'l_data'], 'ml', ['ml', 'tz', 'ek'], 'Formularz wizyty, tryb offline, synchronizacja.'],
    ['2026-10-14', 'Szkolenie audytorów: sesja 1', '09:00', '12:00', ['Sala B'], ['l_met'], 'tz', ['tz', 'ek', 'ml'], 'Protokół, loggery, zasady w placówce.'],
    ['2026-10-15', 'Szkolenie audytorów: sesja 2', '09:00', '12:00', ['Sala B'], ['l_met'], 'tz', ['tz', 'ek', 'ml'], 'Aplikacja terenowa, trasy, zdjęcia.'],
    ['2026-10-16', 'Szkolenie audytorów: sesja 3', '09:00', '12:00', ['Sala B'], ['l_met'], 'tz', ['tz', 'ek', 'ml'], 'Symulacja wizyty i ocena protokołu.'],
    ['2026-11-18', 'Spotkanie z klientem strategicznym: Biedronka (Szef)', '15:00', '16:00', ['Online'], ['l_klient'], 'boss', ['boss', 'kw', 'nd'], 'Wyniki audytu, oczekiwania wobec kolejnej edycji.'],
    ['2026-11-30', 'Eskalacja z klientem: Carrefour (godziny dostępu)', '11:30', '12:15', ['Online'], ['l_klient'], 'boss', ['boss', 'kw', 'tz'], 'Ograniczenie godzin zaplecza i dopłata za nadgodziny.'],
    ['2026-12-02', 'Spotkanie z zarządem: stan projektu i budżet', '15:00', '16:00', ['Sala A'], ['l_klient'], 'boss', ['boss', 'kw'], 'Budżet, ryzyka, decyzje do podjęcia.'],
    ['2026-12-07', 'Rozmowa rekrutacyjna: audytor (Śląsk) 1', '11:00', '12:00', ['Sala B'], ['l_klient'], 'tz', ['tz', 'kw', 'boss'], 'Doświadczenie terenowe, dostępność, stawka.'],
    ['2026-12-08', 'Rozmowa rekrutacyjna: audytor (Śląsk) 2', '11:00', '12:00', ['Sala B'], ['l_klient'], 'tz', ['tz', 'kw', 'boss'], 'Doświadczenie terenowe, dostępność, stawka.'],
    ['2026-12-09', 'Warsztat: wnioski z fali 1 badania', '13:00', '15:00', ['Sala B', 'Sala A'], ['l_met', 'l_data'], 'ek', ['ek', 'tz', 'ml', 'nd'], 'Najczęstsze niezgodności, poprawki protokołu v3.'],
    ['2026-12-10', 'Spotkanie z klientem strategicznym: Dino (Szef)', '14:00', '15:00', ['Online'], ['l_klient'], 'boss', ['boss', 'kw', 'tz'], 'Opóźniony raport, plan naprawczy.'],
    ['2026-12-17', 'Prezentacja wyników badania dla zarządu', '11:00', '12:00', ['Sala A'], ['l_klient'], 'boss', ['boss', 'kw', 'ek'], 'Wyniki 21 sieci i rekomendacje.'],
    ['2026-12-18', 'Podsumowanie badania i kolacja zespołu', '16:00', '18:00', ['Sala A'], ['l_klient'], 'kw', ALLB, 'Podziękowania, wnioski, plan na styczeń.'],
    ['2026-12-23', 'Spotkanie świąteczne zespołu', '13:00', '14:30', ['Sala A'], ['l_klient'], 'kw', ALLB, 'Podsumowanie roku i życzenia.'],
    ['2027-01-13', 'Warsztat: ewaluacja protokołu w wersji 3', '10:00', '12:00', ['Sala B'], ['l_met'], 'ek', ['ek', 'tz', 'ml'], 'Wnioski z badania jesiennego do edycji wiosennej.'],
    ['2027-01-21', 'Rozmowy rekrutacyjne: audytorzy (dzień 1)', '10:00', '15:00', ['Sala B'], ['l_klient'], 'tz', ['tz', 'kw', 'boss'], 'Sześć rozmów po 45 minut.'],
    ['2027-01-22', 'Rozmowy rekrutacyjne: audytorzy (dzień 2)', '10:00', '14:00', ['Sala B'], ['l_klient'], 'tz', ['tz', 'kw', 'boss'], 'Cztery rozmowy i decyzja o ofertach.'],
    ['2027-02-17', 'Szkolenie odświeżające audytorów (sesja 2)', '09:00', '12:00', ['Sala B'], ['l_met'], 'tz', ['tz', 'ek', 'ml'], 'Nowe pola protokołu i zmiany w aplikacji.'],
    ['2027-02-24', 'Warsztat: kalendarz edycji wiosennej', '10:00', '12:00', ['Sala A'], ['l_klient', 'l_met'], 'kw', ALLB, 'Terminy fal, obsada i budżet kolejnej edycji.'],
  ].forEach(([d, title, st, en, rooms, topic, org, parts, agenda]) => addMx(title, d, st, en, rooms, topic, org, parts, agenda));
  /* Szef uczestniczy w spotkaniach całego zespołu */
  Object.values(D.meetings).forEach((m) => { if (m.participants.length >= 4 && !m.participants.includes('boss')) m.participants.push('boss'); });

  /* zadania nadzorcze Szefa: historia, bieżące i planowane (widoczne też w kalendarzu jako terminy) */
  const SRV = (id, every, label) => ({ id, every, label, rolling: false });
  const SRVR = (id, every, label) => ({ id, every, label, rolling: true }); // po zamknięciu powstaje kolejne wystąpienie
  const BOSSH = [
    ['bh01', 'f1', 'Akceptacja budżetu rocznego 2026 i planu zatrudnienia', '01-20'],
    ['bh02', 'f1', 'Przegląd oferty badania przed wysyłką do sieci', '02-16'],
    ['bh03', 'f1', 'Zatwierdzenie dostawcy loggerów i zamówienia', '02-27'],
    ['bh04', 'f2', 'Nadzór pilotażu: wizyta kontrolna w placówce', '03-24'],
    ['bh05', 'f2', 'Rozmowy okresowe z zespołem: I kwartał', '03-31', SRV('rozmowy-kw', 'quarter', 'co kwartał')],
    ['bh06', 'f2', 'Ocena wyników pilotażu i decyzja o skalowaniu', '04-14'],
    ['bh07', 'f2', 'Zatwierdzenie protokołu audytu w wersji 1.1', '04-24'],
    ['bh08', 'f3', 'Negocjacje umowy ramowej: stanowisko zarządu', '06-22'],
    ['bh09', 'f3', 'Rozmowy okresowe z zespołem: II kwartał', '06-30', SRV('rozmowy-kw', 'quarter', 'co kwartał')],
    ['bh10', 'f3', 'Przegląd półroczny: budżet i obsada', '07-10'],
    ['bh11', 'f3', 'Zatwierdzenie planu sezonu jesiennego i obsady', '08-31'],
    ['bh12', 'f3', 'Rozmowy okresowe z zespołem: III kwartał', '09-29', SRV('rozmowy-kw', 'quarter', 'co kwartał')],
    ['bh13', 'f3', 'Zatwierdzenie budżetu 148 000 zł na badanie jesienne', '09-30'],
    ['bh14', 'f4', 'Podpisanie umowy ramowej z sieciami', '10-08'],
    ['bh15', 'f4', 'Nadzór: przegląd obciążenia zespołu', '10-09', SRV('nadzor-tyg', 'week', 'co tydzień')],
    ['bh16', 'f4', 'Nadzór: przegląd obciążenia zespołu', '10-16', SRV('nadzor-tyg', 'week', 'co tydzień')],
    ['bh17', 'f4', 'Nadzór: przegląd obciążenia zespołu', '10-23', SRV('nadzor-tyg', 'week', 'co tydzień')],
    ['bh18', 'f4', 'Nadzór: przegląd obciążenia zespołu', '10-30', SRV('nadzor-tyg', 'week', 'co tydzień')],
    ['bh19', 'f5', 'Nadzór: przegląd obciążenia zespołu', '11-06', SRV('nadzor-tyg', 'week', 'co tydzień')],
    ['bh20', 'f5', 'Nadzór: przegląd obciążenia zespołu', '11-13', SRV('nadzor-tyg', 'week', 'co tydzień')],
    ['bh21', 'f5', 'Kontrola jakości raportów przed wysyłką (próbka 3 raportów)', '11-06', SRV('kontrola-rap', 'week', 'co tydzień')],
    ['bh22', 'f5', 'Kontrola jakości raportów przed wysyłką (próbka 3 raportów)', '11-13', SRV('kontrola-rap', 'week', 'co tydzień')],
  ];
  BOSSH.forEach(([id, phase, title, md, series]) => {
    const c = card(id, 'l_done', title, { phase, hist: true, labels: ['l_klient'], members: ['boss'], due: `2026-${md}`, desc: 'Zadanie nadzorcze Szefa: kontrola pracy zespołu i decyzje kierownicze.', created: minusDays(md, 10), updated: ts(md, '16:00'), closedAt: ts(md, '16:00'), series });
    if (!series) delete c.series;
  });
  const bossNow = (id, list, title, due, o = {}) => card(id, list, title, { phase: 'f5', labels: ['l_klient'], members: ['boss'], due, created: '2026-11-09T09:00:00', desc: o.desc || 'Zadanie nadzorcze Szefa. Kryterium ukończenia: wszystkie punkty checklisty odhaczone.', series: o.series, checklists: [chk('k_' + id, o.cl[0], o.cl[1])] });
  bossNow('bn01', 'l_todo', 'Nadzór: przegląd obciążenia zespołu i zadań po terminie', '2026-11-20', { series: SRVR('nadzor-tyg', 'week', 'co tydzień'), cl: ['Przegląd', [['Obciążenie osób', 0], ['Zadania po terminie', 0], ['Zadania bez właściciela', 0], ['Prośby czekające na Szefa', 0]]] });
  bossNow('bn02', 'l_todo', 'Kontrola jakości raportów przed wysyłką (próbka 3 raportów)', '2026-11-20', { series: SRVR('kontrola-rap', 'week', 'co tydzień'), cl: ['Kontrola', [['Wybór próbki 3 raportów', 0], ['Zgodność z szablonem', 0], ['Poprawność wniosków', 0], ['Uwagi do autorów', 0]]] });
  bossNow('bn03', 'l_prog', 'Rozmowy 1:1 z zespołem: ocena obciążenia przed falą 2', '2026-11-24', { cl: ['Rozmowy', [['Tomasz', 1], ['Ewa', 1], ['Marek', 0], ['Natalia', 0], ['Karolina', 0]]] });
  bossNow('bn04', 'l_todo', 'Przegląd budżetu: wydatki wobec harmonogramu', '2026-12-01', { series: SRVR('budzet-szef', 'fortnight', 'co 2 tygodnie'), cl: ['Przegląd', [['Wydatki wobec planu', 0], ['Prognoza do końca badania', 0], ['Decyzje o dopłatach', 0]]] });
  bossNow('bn07', 'l_todo', 'Analiza opłacalności rozszerzeń zakresu (Aquael, Kakadu Zoo)', '2026-12-02', { cl: ['Analiza', [['Koszt dodatkowych placówek', 0], ['Marża i ryzyko', 0], ['Odpowiedź dla klientów', 0]]] });
  bossNow('bn05', 'l_todo', 'Ocena kandydatów na audytorów (Śląsk)', '2026-12-04', { cl: ['Rekrutacja', [['Przegląd zgłoszeń', 0], ['Rozmowy rekrutacyjne', 0], ['Decyzja o zatrudnieniu', 0]]] });
  bossNow('bn06', 'l_todo', 'Przygotowanie prezentacji wyników dla zarządu', '2026-12-15', { cl: ['Prezentacja', [['Kluczowe liczby i wnioski', 0], ['Rekomendacje dla klientów', 0], ['Próba z zespołem', 0]]] });
  [
    ['bf01', 'Rozmowy okresowe z zespołem: IV kwartał i cele na 2027', '2026-12-21', SRV('rozmowy-kw', 'quarter', 'co kwartał')],
    ['bf02', 'Nadzór: przegląd obciążenia zespołu', '2027-01-08', SRV('nadzor-tyg', 'week', 'co tydzień')],
    ['bf04', 'Ocena roczna zespołu i premie za 2026', '2027-01-15'],
    ['bf03', 'Kontrola jakości raportów miesięcznych', '2027-01-22', SRV('kontrola-mies', 'month', 'co miesiąc')],
    ['bf05', 'Zatwierdzenie planu edycji wiosennej 2027 (zakres, budżet, obsada)', '2027-02-05'],
    ['bf06', 'Przegląd umowy ramowej z klientami cyklicznymi', '2027-02-12'],
  ].forEach(([id, title, due, series]) => { const c = card(id, 'l_todo', title, { phase: 'f6', labels: ['l_klient'], members: ['boss'], due, created: '2026-11-10T09:00:00', desc: 'Zadanie nadzorcze Szefa. Kryterium ukończenia: decyzja zapisana w panelu.', series }); if (!series) delete c.series; });

  /* fazy i data zakończenia dla pozostałych zadań, znaczniki ukończenia */
  Object.values(D.cards).forEach((c) => {
    const l = D.lists[c.listId];
    if (!l || l.kind !== 'status' || c.stage) return;
    if (!c.phase) c.phase = c.due && c.due > '2026-12-18' ? 'f6' : 'f5';
    if (l.tone === 'done' && !c.closedAt) c.closedAt = (c.due || '2026-11-10') + 'T16:00:00';
  });

  addPlanExt(D);
  D.meta.sim = { today: null, done: DEMO_START, step: 0, log: [] }; // today: null = dzień rzeczywisty; done = ostatni dzień scenariusza, który już się wydarzył
  D.meta.seeded = { v: SEED_VERSION };
  return D;
}

/* ================= UZUPEŁNIENIE PLANU: zadania do końca 2026 r. i na I kwartał 2027 r. =================
   Trafia do nowych danych (makeSeed) i jednorazowo do danych już zapisanych (ensurePlanExt), bez kasowania zmian użytkowników. */
const PLAN_EXT_V = 1;
const PLAN_EXT_END = '2027-03-31';
function addPlanExt(D) {
  const lst = (tone) => (Object.values(D.lists).find((l) => l.kind === 'status' && l.tone === tone && !l.archived) || {}).id;
  const known = new Set([...(((D.meta.members || {}).list) || []).map((m) => m.id), 'boss']);
  const pos = (list) => Math.max(0, ...Object.values(D.cards).filter((c) => c.listId === list).map((c) => c.pos || 0)) + 1024;
  const phaseOf = (due) => (due > '2027-02-26' ? 'f7' : due > '2026-12-18' ? 'f6' : 'f5');
  const mk = (id, tone, title, who, due, o = {}) => {
    const list = lst(tone); if (D.cards[id] || !list) return;
    const ts = o.created || '2026-12-01T09:00:00';
    D.cards[id] = {
      id, boardId: 'b1', listId: list, pos: pos(list), title, desc: o.desc || '', labels: o.labels || ['l_klient'], members: who.filter((x) => known.has(x)), due,
      done: false, checklists: o.cl ? [{ id: 'k_' + id, title: o.cl[0], items: o.cl[1].map((t, i) => ({ id: `k_${id}_${i}`, text: Array.isArray(t) ? t[0] : t, done: Array.isArray(t) && !!t[1] })) }] : [],
      attachments: [], comments: [], pinChecklist: false, archived: false, created: ts, updated: ts, phase: phaseOf(due),
    };
    if (o.series) D.cards[id].series = { rolling: false, ...o.series };
  };
  const SZEF = 'Zadanie nadzorcze Szefa. Kryterium ukończenia: decyzja zapisana w panelu.';

  /* grudzień 2026: domknięcie badania jesiennego */
  mk('p7_01', 'progress', 'Recenzja merytoryczna raportów przed wysyłką', ['m_ek'], '2026-12-15', { labels: ['l_met'], desc: 'Każdy raport przechodzi recenzję metodologiczną przed wysyłką do klienta: spójność wyników z protokołem, rekomendacje operacyjne, poprawność wykresów.', cl: ['Recenzja', [['Raporty dyskontów', 1], ['Raporty convenience i drogerii', 1], 'Raporty super- i hipermarketów', 'Raporty: zoologiczne, stacje paliw, elektronika'] ] });
  mk('p7_02', 'progress', 'Zestawienie końcowe danych z loggerów (21 sieci)', ['m_ml'], '2026-12-15', { labels: ['l_data'], desc: 'Jeden arkusz zbiorczy z odczytami temperatur i czasami dostaw dla wszystkich zleceń. Kryterium ukończenia: komplet danych i opis luk.', cl: ['Zestawienie', [['Import odczytów fali 1', 1], 'Import odczytów fali 2', 'Uzupełnienie luk po powtórkach', 'Eksport do arkusza zbiorczego']] });
  mk('p7_03', 'todo', 'Plan dyżurów i zastępstw na okres świąteczny (21.12–8.01)', ['m_kw'], '2026-12-16', { desc: 'Kto odbiera telefony od klientów i odpowiada na pytania do raportów w czasie urlopów. Uwzględnić wnioski z zakładki „Kadry i urlopy”.' });
  mk('p7_04', 'todo', 'Arkusz okien dostaw dla klientów (prośba Biedronki)', ['m_ml', 'm_nd'], '2026-12-17', { labels: ['l_data'], desc: 'Klient poprosił po prezentacji o zestawienie okien dostaw w formie arkusza. Przygotować wzór dla wszystkich sieci.' });
  mk('p7_05', 'todo', 'Wysyłka raportów końcowych i protokoły odbioru', ['m_nd'], '2026-12-18', { desc: 'Raporty wysyłamy partiami po recenzji. Kryterium ukończenia: 21 protokołów odbioru.', cl: ['Wysyłka', ['Partia 1: 8 sieci', 'Partia 2: 8 sieci', 'Partia 3: 5 sieci', 'Protokoły odbioru od klientów']] });
  mk('p7_06', 'todo', 'Zwrot loggerów i sprzętu od audytorów', ['m_tz'], '2026-12-18', { labels: ['l_data'], cl: ['Zwrot sprzętu', ['Lista wydanego sprzętu', 'Odbiór od audytorów', 'Przekazanie loggerów do przeglądu']] });
  mk('p7_b1', 'todo', 'Decyzje w sprawie wniosków urlopowych na okres świąteczny', ['boss'], '2026-12-15', { desc: 'W zakładce „Kadry i urlopy” czekają wnioski na grudzień i styczeń. Sprawdzić obsadę w czasie prezentacji wyników i dyżurów.' });
  mk('p7_b2', 'todo', 'Akceptacja raportów dla klientów strategicznych (Biedronka, Dino, Carrefour)', ['boss'], '2026-12-17', { desc: SZEF });
  mk('p7_07', 'todo', 'Rozliczenie delegacji i kilometrówek audytorów', ['m_tz'], '2026-12-21');
  mk('p7_08', 'todo', 'Ocena współpracy z audytorami zewnętrznymi', ['m_tz', 'm_kw'], '2026-12-22', { desc: 'Krótka ocena każdego audytora: jakość protokołów, terminowość, gotowość do edycji wiosennej.' });
  mk('p7_09', 'todo', 'Wnioski z badania jesiennego: zebrać uwagi zespołu', ['m_ek'], '2026-12-22', { labels: ['l_met'], desc: 'Materiał na spotkanie podsumowujące 22 grudnia: co zadziałało, co poprawić w protokole i aplikacji.' });
  mk('p7_10', 'todo', 'Kopia zapasowa danych badania przed przerwą świąteczną', ['m_ml'], '2026-12-23', { labels: ['l_data'] });
  mk('p7_b3', 'todo', 'Podsumowanie roku dla zespołu i podziękowania', ['boss'], '2026-12-23', { desc: SZEF });
  mk('p7_11', 'todo', 'Rozliczenie budżetu projektu: koszty rzeczywiste wobec 148 tys. zł', ['m_kw'], '2026-12-29', { cl: ['Rozliczenie', ['Zestawienie wydatków', 'Porównanie z kosztorysem', 'Wnioski do budżetu edycji wiosennej']] });
  mk('p7_12', 'todo', 'Podziękowania dla klientów i zapowiedź edycji wiosennej', ['m_nd'], '2026-12-30');
  mk('p7_b4', 'todo', 'Zatwierdzenie budżetu zespołu na 2027 (szkolenia, sprzęt, rekrutacje)', ['boss'], '2026-12-30', { desc: SZEF });

  /* I kwartał 2027 */
  mk('p7_13', 'todo', 'Inwentaryzacja sprzętu i loggerów po sezonie', ['m_ml'], '2027-01-08', { labels: ['l_data'] });
  mk('p7_b5', 'todo', 'Decyzja o przedłużeniu umowy Natalii (umowa do 4.02.2027)', ['boss'], '2027-01-22', { desc: 'Umowa na czas określony kończy się 4 lutego 2027. Szczegóły w zakładce „Kadry i urlopy”. ' + SZEF });
  mk('p7_14', 'todo', 'Plan szkoleń zespołu na 2027', ['m_kw'], '2027-01-29', { desc: 'Na podstawie celów rozwojowych i budżetu szkoleniowego z zakładki „Kadry i urlopy”.' });
  mk('p7_15', 'todo', 'Oferty dla nowych sieci na edycję wiosenną', ['m_nd', 'm_kw'], '2027-02-18');
  mk('p7_16', 'todo', 'Aktualizacja zasad RODO i fotografowania w placówkach', ['m_ek'], '2027-02-24', { labels: ['l_met'] });
  mk('p7_17', 'todo', 'Umowy na edycję wiosenną: podpisanie z klientami', ['m_kw', 'm_nd'], '2027-03-05');
  mk('p7_18', 'todo', 'Dobór próby placówek: edycja wiosenna', ['m_ek', 'm_ml'], '2027-03-10', { labels: ['l_met'] });
  mk('p7_19', 'todo', 'Aplikacja terenowa w wersji 2: test przed sezonem', ['m_ml', 'm_tz'], '2027-03-17', { labels: ['l_data'] });
  mk('p7_20', 'todo', 'Odprawa i harmonogram wizyt: fala 1 edycji wiosennej', ['m_tz'], '2027-03-24');
  mk('p7_21', 'todo', 'Raport miesięczny dla kierownictwa: marzec', ['m_kw'], '2027-03-31', { series: { id: 'raport-mies', every: 'month', label: 'co miesiąc' } });
  mk('p7_b6', 'todo', 'Przegląd kwartalny celów zespołu (I kwartał 2027)', ['boss'], '2027-03-31', { desc: SZEF });

  /* marzec 2027 w kalendarzu: przeglądy i start edycji wiosennej */
  const ALL = ['m_kw', 'm_tz', 'm_ml', 'm_ek', 'm_nd'].filter((x) => known.has(x));
  const meet = (id, title, date, start, end, room, topic, org, parts, agenda, series) => {
    if (D.meetings[id]) return;
    D.meetings[id] = { id, title, date, start, end, room, boardId: 'b1', topicLabels: topic, organizer: org, participants: parts, status: 'planned', agenda, notes: '', items: [] };
    if (series) D.meetings[id].series = series;
  };
  ['2027-03-01', '2027-03-08', '2027-03-15', '2027-03-22', '2027-03-29'].forEach((d) => meet('mw' + d.replace(/-/g, ''), 'Przegląd tygodniowy zespołu', d, '10:00', '11:00', 'Sala A', ['l_klient'], 'm_kw', [...ALL, 'boss'], 'Stan zadań, decyzje szefa, ryzyka i budżet.', { id: 'przeglad-tyg', label: 'co tydzień' }));
  meet('mm20270302', 'Przegląd miesięczny: wskaźniki i budżet', '2027-03-02', '10:00', '11:00', 'Online', ['l_klient'], 'm_kw', ['m_kw', 'm_ml', 'm_nd'], 'Karta wyników, wydatki, ryzyka, wnioski na kolejny miesiąc.', { id: 'przeglad-mies', label: 'co miesiąc' });
  meet('mf0303', 'Kick-off edycji wiosennej 2027', '2027-03-03', '10:00', '11:30', 'Sala A', ['l_klient', 'l_met'], 'm_kw', [...ALL, 'boss'], 'Zakres, klienci, harmonogram fal, role w zespole.');
  meet('mf0318', 'Szkolenie audytorów: edycja wiosenna', '2027-03-18', '09:00', '12:00', 'Sala B', ['l_met'], 'm_tz', ['m_tz', 'm_ek', 'm_ml'], 'Protokół w wersji 3, aplikacja w wersji 2, zasady RODO.');
  meet('mf0330', 'Przegląd kwartalny celów zespołu (Szef)', '2027-03-30', '15:00', '16:00', 'Sala A', ['l_klient'], 'boss', [...ALL, 'boss'], 'Cele I kwartału, obciążenie, plan na II kwartał.');

  /* faza, kamień milowy i horyzont planu */
  if (Array.isArray(D.meta.phases) && !D.meta.phases.some((p) => p.id === 'f7')) D.meta.phases = D.meta.phases.concat([{ id: 'f7', name: 'Start edycji wiosennej 2027', start: '2027-03-01', end: PLAN_EXT_END, note: 'Umowy z klientami, dobór próby, test aplikacji i odprawa audytorów przed pierwszą falą wizyt.' }]);
  if (Array.isArray(D.meta.milestones) && !D.meta.milestones.some((m) => m.id === 'ms9')) D.meta.milestones = D.meta.milestones.concat([{ id: 'ms9', date: '2027-03-24', title: 'Odprawa fali 1 edycji wiosennej' }]);
  if (D.meta.project && (!D.meta.project.horizon || D.meta.project.horizon < PLAN_EXT_END)) D.meta.project = { ...D.meta.project, horizon: PLAN_EXT_END };
  D.meta.planExt = { v: PLAN_EXT_V };
}
function ensurePlanExt() {
  if (!S.meta || !S.meta.seeded || ((S.meta.planExt || {}).v || 0) >= PLAN_EXT_V) return;
  addPlanExt(S); if (!P.readOnly) commit({ only: 'none' });
}

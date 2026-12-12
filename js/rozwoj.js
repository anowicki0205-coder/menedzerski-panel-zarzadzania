'use strict';
/* Menedżerski Panel Zarządzania — Etapy 6–7: rekrutacja i talenty (HRM, ocena 360°),
   analiza danych (zbiór w stylu Google Analytics, regresja, drzewo decyzyjne)
   oraz zarządzanie zmianą (model Kottera). Widoki tylko dla Szefa, dane demo.
   Funkcje obliczeniowe są czyste i globalne, żeby testował je tools/test.js. */

/* ---------- czyste funkcje obliczeniowe ---------- */

/* regresja liniowa metodą najmniejszych kwadratów: y = a·x + b, plus R² */
function rozRegresja(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return { a: 0, b: n ? ys[0] : 0, r2: 0, n };
  const mx = sum(xs.slice(0, n)) / n, my = sum(ys.slice(0, n)) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
  const a = sxx === 0 ? 0 : sxy / sxx;
  const b = my - a * mx;
  const r2 = sxx === 0 || syy === 0 ? 0 : (sxy * sxy) / (sxx * syy);
  return { a, b, r2, n };
}
const rozPrognoza = (model, x) => model.a * x + model.b;

/* lejek: dla każdego etapu konwersja z poprzedniego etapu i od początku lejka */
function rozKonwersja(etapy) {
  const start = etapy.length ? etapy[0].liczba : 0;
  return etapy.map((e, i) => ({
    nazwa: e.nazwa, liczba: e.liczba,
    zPoprzedniego: i === 0 ? 100 : (etapy[i - 1].liczba ? (e.liczba / etapy[i - 1].liczba) * 100 : 0),
    odPoczatku: start ? (e.liczba / start) * 100 : 0,
  }));
}

/* ocena 360°: średnia ocen innych (przełożony + zespół) i luka wobec samooceny */
function rozOcena360(kompetencje) {
  return kompetencje.map((k) => {
    const inni = (k.przelozony + k.zespol) / 2;
    return { nazwa: k.nazwa, samo: k.samo, przelozony: k.przelozony, zespol: k.zespol, inni, luka: k.samo - inni };
  });
}
const rozSrednia360 = (kompetencje) => {
  const rows = rozOcena360(kompetencje);
  if (!rows.length) return { samo: 0, inni: 0, luka: 0 };
  return {
    samo: sum(rows, (r) => r.samo) / rows.length,
    inni: sum(rows, (r) => r.inni) / rows.length,
    luka: sum(rows, (r) => r.luka) / rows.length,
  };
};

/* drzewo decyzyjne (reguły): klasyfikacja kanału/miesiąca pod kątem jakości ruchu.
   Kryteria: współczynnik konwersji, koszt pozyskania konwersji, skala sesji. */
function rozDrzewoKlasyfikuj(d) {
  const sciezka = [];
  if (d.wspKonwersji >= 0.05) {
    sciezka.push('wsp. konwersji ≥ 5,0%');
    if (d.kosztNaKonwersje <= 5) { sciezka.push('koszt konwersji ≤ 5 zł'); return { klasa: 'Wysoka jakość — skalować', sciezka }; }
    sciezka.push('koszt konwersji > 5 zł');
    return { klasa: 'Dobra jakość — pilnować kosztu', sciezka };
  }
  sciezka.push('wsp. konwersji < 5,0%');
  if (d.wspKonwersji >= 0.04) {
    sciezka.push('wsp. konwersji ≥ 4,0%');
    if (d.sesje >= 4000) { sciezka.push('sesje ≥ 4 000'); return { klasa: 'Stabilny wolumen — optymalizować', sciezka }; }
    sciezka.push('sesje < 4 000');
    return { klasa: 'Mała skala — testować wzrost', sciezka };
  }
  sciezka.push('wsp. konwersji < 4,0%');
  if (d.kosztNaKonwersje > 15) { sciezka.push('koszt konwersji > 15 zł'); return { klasa: 'Niska jakość — ograniczyć budżet', sciezka }; }
  sciezka.push('koszt konwersji ≤ 15 zł');
  return { klasa: 'Słaba konwersja — poprawić ofertę', sciezka };
}

/* CSV z wierszy obiektów (separator ; pod Excela PL, cudzysłowy przy potrzebie) */
function rozCsv(rows, kolumny) {
  const cell = (v) => { const s = String(v ?? ''); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return [kolumny.join(';')].concat(rows.map((r) => kolumny.map((k) => cell(r[k])).join(';'))).join('\n');
}

const rozFmt = (n) => new Intl.NumberFormat('pl-PL').format(Math.round(n));
const rozPct = (n, d = 1) => n.toFixed(d).replace('.', ',') + '%';

/* ---------- dane demo ---------- */

/* lejek rekrutacyjny: rekrutacja na audytorów terenowych (dane fikcyjne) */
const ROZ_LEJEK = [
  { nazwa: 'Aplikacje', liczba: 248 },
  { nazwa: 'Selekcja CV', liczba: 132 },
  { nazwa: 'Rozmowa telefoniczna', liczba: 74 },
  { nazwa: 'Rozmowa z kierownikiem', liczba: 38 },
  { nazwa: 'Zadanie próbne w terenie', liczba: 21 },
  { nazwa: 'Oferta', liczba: 12 },
  { nazwa: 'Zatrudnienie', liczba: 9 },
];

/* macierz talentów fikcyjnego zespołu: wyniki × potencjał (skala 1–5) */
const ROZ_TALENTY = [
  { id: 'm_kw', wyniki: 4.6, potencjal: 4.4, ryzyko: 'niskie', sukcesja: 'Zastępca koordynatora regionu', plan: 'Program liderski, prowadzenie przeglądów tygodniowych' },
  { id: 'm_tz', wyniki: 4.2, potencjal: 3.6, ryzyko: 'średnie', sukcesja: 'Koordynator wizyt terenowych', plan: 'Mentoring audytorów, certyfikacja jakości' },
  { id: 'm_ml', wyniki: 4.8, potencjal: 4.7, ryzyko: 'wysokie', sukcesja: 'Brak gotowego zastępcy — luka krytyczna', plan: 'Retencja: ścieżka ekspercka, dokumentacja loggerów, para analityczna' },
  { id: 'm_ek', wyniki: 4.4, potencjal: 3.9, ryzyko: 'niskie', sukcesja: 'Ekspert metodologii', plan: 'Publikacje wewnętrzne, szkolenia z metodologii' },
  { id: 'm_nd', wyniki: 3.9, potencjal: 4.2, ryzyko: 'średnie', sukcesja: 'Opiekun kluczowych klientów', plan: 'Rozwój prezentacji wyników, rotacja raportów' },
];
const rozKategoriaTalentu = (t) => (t.wyniki >= 4.3 && t.potencjal >= 4.2 ? 'Gwiazda' : t.potencjal >= 4.0 ? 'Wysoki potencjał' : t.wyniki >= 4.2 ? 'Solidny ekspert' : 'Rozwój w roli');

/* ocena 360°: przykładowa osoba z zespołu, skala 1–5 */
const ROZ_360 = [
  { nazwa: 'Komunikacja', samo: 4.4, przelozony: 4.1, zespol: 4.3 },
  { nazwa: 'Współpraca', samo: 4.6, przelozony: 4.5, zespol: 4.7 },
  { nazwa: 'Decyzyjność', samo: 4.2, przelozony: 3.6, zespol: 3.8 },
  { nazwa: 'Organizacja pracy', samo: 4.0, przelozony: 4.2, zespol: 4.1 },
  { nazwa: 'Rozwój innych', samo: 3.8, przelozony: 3.5, zespol: 3.9 },
  { nazwa: 'Orientacja na wynik', samo: 4.5, przelozony: 4.4, zespol: 4.2 },
];

/* określony zbiór danych w stylu Google Analytics: miesięczne sesje i konwersje
   2026 (demo, spójne z streamlit/dane.csv: 12 miesięcy × 4 kanały) */
const ROZ_GA = [
  { miesiac: '2026-01', sesje: 9707, uzytkownicy: 7205, konwersje: 420, koszt: 2233 },
  { miesiac: '2026-02', sesje: 10167, uzytkownicy: 7898, konwersje: 458, koszt: 2415 },
  { miesiac: '2026-03', sesje: 10652, uzytkownicy: 8338, konwersje: 457, koszt: 2720 },
  { miesiac: '2026-04', sesje: 10850, uzytkownicy: 8470, konwersje: 471, koszt: 2619 },
  { miesiac: '2026-05', sesje: 11747, uzytkownicy: 9074, konwersje: 504, koszt: 2903 },
  { miesiac: '2026-06', sesje: 11647, uzytkownicy: 8650, konwersje: 514, koszt: 2827 },
  { miesiac: '2026-07', sesje: 12263, uzytkownicy: 9608, konwersje: 577, koszt: 2736 },
  { miesiac: '2026-08', sesje: 12497, uzytkownicy: 9478, konwersje: 585, koszt: 2774 },
  { miesiac: '2026-09', sesje: 13481, uzytkownicy: 10818, konwersje: 570, koszt: 3388 },
  { miesiac: '2026-10', sesje: 13137, uzytkownicy: 9893, konwersje: 582, koszt: 3198 },
  { miesiac: '2026-11', sesje: 13543, uzytkownicy: 10272, konwersje: 594, koszt: 3706 },
  { miesiac: '2026-12', sesje: 13925, uzytkownicy: 10701, konwersje: 639, koszt: 3341 },
];
const ROZ_KANALY = [
  { kanal: 'Organiczne', sesje: 63750, uzytkownicy: 48994, konwersje: 2714, koszt: 0 },
  { kanal: 'Płatne', sesje: 39484, uzytkownicy: 30620, konwersje: 1278, koszt: 33259 },
  { kanal: 'Bezpośrednie', sesje: 26887, uzytkownicy: 20364, konwersje: 1474, koszt: 0 },
  { kanal: 'Polecenia', sesje: 13495, uzytkownicy: 10427, konwersje: 905, koszt: 1601 },
];

/* model Kottera: 8 kroków zmiany (przykład: wdrożenie panelu w zespole) */
const ROZ_KOTTER = [
  { krok: '1. Pilna potrzeba', opis: 'Pokazać, dlaczego zmiana jest konieczna teraz: rozproszone zadania i brak jednego źródła prawdy.', postep: 100, wlasciciel: 'Szef', komunikacja: 'Spotkanie zespołu, dane o opóźnieniach', ryzyko: '„Przecież działa” — opór bierny', nastepny: 'Zamknięty' },
  { krok: '2. Koalicja przewodząca', opis: 'Zespół sponsorów zmiany z różnych obszarów, z mandatem do decyzji.', postep: 90, wlasciciel: 'Karolina Wiśniewska', komunikacja: 'Cotygodniowy przegląd koalicji', ryzyko: 'Koalicja bez realnego wpływu', nastepny: 'Dopisać przedstawiciela terenu' },
  { krok: '3. Wizja i strategia', opis: 'Jedno zdanie wizji i strategia dojścia: jeden panel, decyzje w 24 h, dane zamiast przeczuć.', postep: 85, wlasciciel: 'Szef', komunikacja: 'Karta projektu, plakat wizji', ryzyko: 'Wizja zbyt ogólna', nastepny: 'Zatwierdzić zakres MVP (decyzja w panelu)' },
  { krok: '4. Komunikacja wizji', opis: 'Powtarzalna komunikacja różnymi kanałami, dwustronna: pytania i obawy zespołu.', postep: 65, wlasciciel: 'Natalia Dąbrowska', komunikacja: 'Newsletter, Q&A, dyżury pytań', ryzyko: 'Komunikacja jednostronna, plotki', nastepny: 'Sesja Q&A po pilotażu' },
  { krok: '5. Usuwanie barier', opis: 'Dostęp, szkolenia, czas na naukę, usuwanie sprzecznych procedur.', postep: 55, wlasciciel: 'Tomasz Zieliński', komunikacja: 'Lista barier z właścicielami', ryzyko: 'Brak czasu w terenie', nastepny: 'Szkolenie 2 h + materiały wideo' },
  { krok: '6. Szybkie zwycięstwa', opis: 'Widoczne, krótkoterminowe sukcesy budujące wiarygodność zmiany.', postep: 45, wlasciciel: 'Marek Lewandowski', komunikacja: 'Tablica wyników, podziękowania', ryzyko: 'Zwycięstwa pozorne', nastepny: 'Raport z pierwszego miesiąca w panelu' },
  { krok: '7. Utrwalanie i dalsze zmiany', opis: 'Nie ogłaszać zwycięstwa za wcześnie: kolejne usprawnienia na fali pierwszych sukcesów.', postep: 25, wlasciciel: 'Ewa Kamińska', komunikacja: 'Przegląd kwartalny zmiany', ryzyko: 'Powrót do starych nawyków', nastepny: 'Plan fali 2: automatyzacje i raporty' },
  { krok: '8. Zakotwiczenie w kulturze', opis: 'Nowe zachowania stają się normą: onboarding, oceny, awanse powiązane ze zmianą.', postep: 15, wlasciciel: 'Szef', komunikacja: 'Historie sukcesu, onboarding', ryzyko: 'Zmiana „projektem”, nie normą', nastepny: 'Wpisać panel do onboardingu' },
];

/* ---------- Etap 7: moduł HRM demo (ATS, ankieta 360°, e-teczki, szablony) ----------
   Dane zapisują się w stanie panelu (S.meta.hrm) i tworzą leniwie przy pierwszym
   wejściu, więc istniejące zapisane dane działają bez podnoszenia SEED_VERSION.
   Wszystkie osoby i kandydaci są fikcyjni. Ankieta 360° zapisuje odpowiedzi
   bez autora; prawdziwa anonimowość wymagałaby serwera (patrz notatka w widoku). */

const HRM_ETAPY = [...ROZ_LEJEK.map((e) => e.nazwa), 'Odrzucony'];
const HRM_KOMPETENCJE = ROZ_360.map((k) => k.nazwa);
const HRM_DOKUMENTY = [
  { id: 'umowa', nazwa: 'Umowa o pracę' },
  { id: 'rodo', nazwa: 'Zgoda RODO' },
  { id: 'bhp', nazwa: 'Szkolenie BHP' },
  { id: 'badania', nazwa: 'Badania lekarskie' },
  { id: 'stanowiskowe', nazwa: 'Szkolenie stanowiskowe' },
];
const HRM_PROG_360 = 3; // minimalna liczba odpowiedzi, od której pokazujemy wyniki ankiety

/* czyste funkcje HRM (testowane w tools/test.js) */
function hrmLicznikiEtapow(kandydaci, etapy = HRM_ETAPY) {
  const out = {}; etapy.forEach((e) => { out[e] = 0; });
  (kandydaci || []).forEach((k) => { if (out[k.etap] !== undefined) out[k.etap]++; });
  return out;
}
function hrmPrzesunEtap(kandydat, kierunek, etapy = HRM_ETAPY) {
  if (!kandydat) return { ok: false, powod: 'Brak kandydata' };
  const i = etapy.indexOf(kandydat.etap);
  if (i < 0) return { ok: false, powod: 'Nieznany etap kandydata' };
  if (kierunek > 0 && !kandydat.rodo) return { ok: false, powod: 'Brak zgody RODO — nie można przesunąć kandydata dalej' };
  const j = i + (kierunek > 0 ? 1 : -1);
  if (j < 0 || j >= etapy.length) return { ok: false, powod: kierunek > 0 ? 'Kandydat jest już na ostatnim etapie' : 'Kandydat jest już na pierwszym etapie' };
  return { ok: true, etap: etapy[j] };
}
function hrmAgreguj360(odpowiedzi, osoba, kompetencje = HRM_KOMPETENCJE, prog = HRM_PROG_360) {
  const moje = (odpowiedzi || []).filter((o) => o && o.osoba === osoba);
  const srednie = {};
  kompetencje.forEach((k) => {
    const wartosci = moje.map((o) => Number((o.oceny || {})[k])).filter((v) => v >= 1 && v <= 5);
    srednie[k] = wartosci.length ? sum(wartosci) / wartosci.length : 0;
  });
  const ogolna = kompetencje.length ? sum(kompetencje, (k) => srednie[k]) / kompetencje.length : 0;
  return { osoba, liczba: moje.length, prog, widoczne: moje.length >= prog, srednie, ogolna };
}
function hrmKompletnoscEteczki(dokumenty, wymagane = HRM_DOKUMENTY) {
  const docs = dokumenty || {};
  const kompletne = wymagane.filter((d) => (docs[d.id] || {}).status === 'kompletny').length;
  return { kompletne, razem: wymagane.length, procent: wymagane.length ? Math.round((kompletne / wymagane.length) * 100) : 0 };
}
function hrmSzablonWiadomosci(typ, kandydat) {
  const k = kandydat || {};
  const imie = String(k.imieNazwisko || '').trim().split(/\s+/)[0] || 'Kandydacie';
  const stanowisko = k.stanowisko || 'audytor terenowy';
  const region = k.region ? ` (${k.region})` : '';
  if (typ === 'odmowa') return `Dzień dobry ${imie},\n\ndziękujemy za udział w rekrutacji na stanowisko ${stanowisko}${region} i za poświęcony czas. Po analizie zgłoszeń zdecydowaliśmy się kontynuować proces z innymi kandydatami. Życzymy powodzenia w dalszych rekrutacjach.\n\nZespół rekrutacji (wiadomość demo — panel niczego sam nie wysyła)`;
  if (typ === 'oferta') return `Dzień dobry ${imie},\n\nmamy przyjemność złożyć Ci ofertę pracy na stanowisku ${stanowisko}${region}. Szczegóły warunków prześlemy w osobnym dokumencie do akceptacji. Prosimy o odpowiedź w ciągu 5 dni roboczych.\n\nZespół rekrutacji (wiadomość demo — panel niczego sam nie wysyła)`;
  return `Dzień dobry ${imie},\n\nzapraszamy na rozmowę rekrutacyjną na stanowisko ${stanowisko}${region}. Proponujemy termin do ustalenia w odpowiedzi na tę wiadomość. Rozmowa potrwa ok. 45 minut.\n\nZespół rekrutacji (wiadomość demo — panel niczego sam nie wysyła)`;
}

/* dane startowe demo (fikcyjne) */
function hrmBuild() {
  const kandydaci = [
    ['Anna Przykładowa', 'Audytor terenowy', 'Śląsk', 'Rozmowa z kierownikiem', 4, 'Portal pracy', true, '2026-11-20'],
    ['Piotr Testowy', 'Audytor terenowy', 'Małopolska', 'Selekcja CV', 3, 'Polecenie', true, '2026-11-24'],
    ['Maria Wzorcowa', 'Audytor terenowy', 'Śląsk', 'Zadanie próbne w terenie', 5, 'Portal pracy', true, '2026-11-10'],
    ['Jan Demonstracyjny', 'Koordynator wizyt', 'Mazowsze', 'Aplikacje', 3, 'Strona kariery', false, '2026-12-01'],
    ['Ewa Modelowa', 'Audytor terenowy', 'Wielkopolska', 'Oferta', 5, 'Polecenie', true, '2026-10-28'],
    ['Tomasz Próbny', 'Audytor terenowy', 'Pomorskie', 'Rozmowa telefoniczna', 4, 'Portal pracy', true, '2026-11-27'],
    ['Katarzyna Fikcyjna', 'Analityk danych', 'Mazowsze', 'Rozmowa z kierownikiem', 4, 'LinkedIn', true, '2026-11-18'],
    ['Michał Symulowany', 'Audytor terenowy', 'Śląsk', 'Odrzucony', 2, 'Portal pracy', true, '2026-10-15'],
    ['Agnieszka Poglądowa', 'Audytor terenowy', 'Małopolska', 'Aplikacje', 3, 'Strona kariery', true, '2026-12-03'],
    ['Paweł Ilustracyjny', 'Koordynator wizyt', 'Dolny Śląsk', 'Selekcja CV', 4, 'Polecenie', false, '2026-11-29'],
  ].map(([imieNazwisko, stanowisko, region, etap, ocena, zrodlo, rodo, data], i) => ({ id: 'hk' + (i + 1), imieNazwisko, stanowisko, region, etap, ocena, zrodlo, rodo, data }));
  const oceny360 = (a) => Object.fromEntries(HRM_KOMPETENCJE.map((k, i) => [k, a[i]]));
  const ankieta360 = [
    { osoba: 'm_kw', oceny: oceny360([5, 5, 4, 4, 4, 5]) },
    { osoba: 'm_kw', oceny: oceny360([4, 5, 4, 5, 3, 4]) },
    { osoba: 'm_kw', oceny: oceny360([4, 4, 3, 4, 4, 4]) },
    { osoba: 'm_kw', oceny: oceny360([5, 4, 4, 4, 4, 5]) },
    { osoba: 'm_tz', oceny: oceny360([4, 4, 4, 3, 3, 4]) },
    { osoba: 'm_tz', oceny: oceny360([3, 4, 5, 4, 3, 4]) },
  ];
  const doc = (status, termin = '') => ({ status, termin });
  const eteczki = {
    m_kw: { umowa: doc('kompletny'), rodo: doc('kompletny'), bhp: doc('kompletny', '2027-09-01'), badania: doc('kompletny', '2027-03-15'), stanowiskowe: doc('kompletny') },
    m_tz: { umowa: doc('kompletny'), rodo: doc('kompletny'), bhp: doc('termin', '2026-12-20'), badania: doc('kompletny', '2027-06-30'), stanowiskowe: doc('kompletny') },
    m_ml: { umowa: doc('kompletny'), rodo: doc('kompletny'), bhp: doc('kompletny', '2028-01-10'), badania: doc('brak'), stanowiskowe: doc('kompletny') },
    m_ek: { umowa: doc('kompletny'), rodo: doc('kompletny'), bhp: doc('kompletny', '2027-06-01'), badania: doc('kompletny', '2027-11-20'), stanowiskowe: doc('kompletny') },
    m_nd: { umowa: doc('kompletny'), rodo: doc('brak'), bhp: doc('termin', '2027-02-05'), badania: doc('kompletny', '2027-02-04'), stanowiskowe: doc('termin', '2026-12-18') },
  };
  return { v: 1, kandydaci, ankieta360, eteczki };
}
function ensureHrm() {
  if (!S.meta || !S.meta.seeded) return null;
  if (!S.meta.hrm || !Array.isArray(S.meta.hrm.kandydaci)) {
    S.meta.hrm = hrmBuild();
    if (typeof P === 'undefined' || !P.readOnly) commit({ only: 'none' });
  }
  if (!Array.isArray(S.meta.hrm.ankieta360)) S.meta.hrm.ankieta360 = [];
  if (!S.meta.hrm.eteczki || typeof S.meta.hrm.eteczki !== 'object') S.meta.hrm.eteczki = {};
  return S.meta.hrm;
}
const hrmTeamIds = () => members().map((m) => m.id);

function renderHrmModule() {
  const hrm = ensureHrm();
  if (!hrm) return '<section class="panel"><p class="muted">Moduł HRM niedostępny.</p></section>';
  const filtr = ui.hrmEtap || '';
  const szukaj = (ui.hrmSzukaj || '').toLowerCase();
  const liczniki = hrmLicznikiEtapow(hrm.kandydaci);
  const widoczni = hrm.kandydaci.filter((k) => (!filtr || k.etap === filtr)
    && (!szukaj || `${k.imieNazwisko} ${k.stanowisko} ${k.region}`.toLowerCase().includes(szukaj)));
  const etapTag = (k) => `<span class="tag ${k.etap === 'Odrzucony' ? 'tag-bad' : k.etap === 'Zatrudnienie' ? 'tag-ok' : 'tag-acc'}">${esc(k.etap)}</span>`;
  const kandRows = widoczni.map((k) => `<tr>
    <td data-l="Kandydat"><b>${esc(k.imieNazwisko)}</b>${k.rodo ? '' : ' <span class="tag tag-bad">brak zgody RODO</span>'}</td>
    <td data-l="Stanowisko">${esc(k.stanowisko)}</td><td data-l="Region">${esc(k.region)}</td>
    <td data-l="Etap">${etapTag(k)}</td><td class="nw" data-l="Ocena">${k.ocena} / 5</td>
    <td data-l="Źródło">${esc(k.zrodlo)}</td><td class="nw" data-l="Zgłoszenie">${esc(k.data)}</td>
    <td data-l="Akcje"><span class="hrm-actions">
      ${btn('hrm-kand-cofnij', '← Cofnij', 'sm', `data-id="${esc(k.id)}"`)}
      ${btn('hrm-kand-dalej', 'Dalej →', 'sm primary', `data-id="${esc(k.id)}"`)}
      ${k.etap === 'Odrzucony' ? '' : btn('hrm-kand-odrzuc', 'Odrzuć', 'sm', `data-id="${esc(k.id)}"`)}
    </span></td></tr>`).join('');
  const osoba360 = ui.hrm360Osoba || 'm_kw';
  const agg360 = hrmAgreguj360(hrm.ankieta360, osoba360);
  const wyniki360 = agg360.widoczne
    ? `<ul class="roz-360">${HRM_KOMPETENCJE.map((k) => `<li><span class="roz-fl">${esc(k)}</span><span class="roz-360bars"><span class="roz-bar zespol"><i style="width:${(agg360.srednie[k] / 5) * 100}%"></i></span></span><small>średnia ${agg360.srednie[k].toFixed(2).replace('.', ',')} / 5</small></li>`).join('')}</ul>
       <p class="hint">Średnia ogólna: <b>${agg360.ogolna.toFixed(2).replace('.', ',')} / 5</b> z ${agg360.liczba} anonimowych odpowiedzi.</p>`
    : `<p class="hint">Wyniki ukryte do progu anonimowości: osoba ma ${agg360.liczba} z wymaganych ${agg360.prog} odpowiedzi. Poniżej progu nie pokazujemy średnich, żeby nie dało się zidentyfikować respondentów.</p>`;
  const eteczkiRows = hrmTeamIds().map((id) => {
    const docs = hrm.eteczki[id] || {};
    const komp = hrmKompletnoscEteczki(docs);
    const komorki = HRM_DOKUMENTY.map((d) => {
      const st = (docs[d.id] || {}).status || 'brak';
      const termin = (docs[d.id] || {}).termin;
      const tag = st === 'kompletny' ? '<span class="tag tag-ok">kompletny</span>' : st === 'termin' ? '<span class="tag tag-warn">termin</span>' : '<span class="tag tag-bad">brak</span>';
      return `<td data-l="${esc(d.nazwa)}">${tag}${termin ? `<br><small>${esc(termin)}</small>` : ''}${st === 'kompletny' ? '' : `<br>${btn('hrm-doc-kompletny', 'Oznacz kompletny', 'sm', `data-id="${esc(id)}" data-doc="${esc(d.id)}"`)}`}</td>`;
    }).join('');
    return `<tr><td class="nw" data-l="Osoba">${avatar(id, 'xs')} <b>${esc(hrName(id))}</b></td>${komorki}<td class="nw" data-l="Kompletność"><b>${komp.procent}%</b> (${komp.kompletne}/${komp.razem})</td></tr>`;
  }).join('');
  const umowyRows = hrmTeamIds().map((id) => {
    const p = hrP(id); const docs = hrm.eteczki[id] || {};
    const wynagrodzenie = p.base + sum(p.allow, (a) => a[1]);
    const wymiar = id === 'm_nd' ? 'pełny etat (czas określony)' : 'pełny etat';
    return `<tr><td class="nw" data-l="Osoba">${avatar(id, 'xs')} <b>${esc(hrName(id))}</b><br><small>${esc(p.pos)}</small></td>
      <td data-l="Umowa">${esc(p.contract)}</td><td data-l="Wymiar">${esc(wymiar)}</td>
      <td class="nw" data-l="Wynagrodzenie brutto">${esc(zl(wynagrodzenie))}</td>
      <td class="nw" data-l="Badania do">${esc((docs.badania || {}).termin || '—')}</td>
      <td class="nw" data-l="Szkolenie BHP do">${esc((docs.bhp || {}).termin || '—')}</td></tr>`;
  }).join('');
  const szablonTyp = ui.hrmSzablon || 'zaproszenie';
  const szablonKand = hrm.kandydaci.find((k) => k.id === ui.hrmKandydat) || hrm.kandydaci[0] || null;
  return `<section class="panel"><h2 class="ph">${ico('badge')}Narzędzia HRM <small>moduł demo: ATS, ankieta 360°, e-teczki, umowy i komunikacja</small></h2>
    <p class="hint">Dane fikcyjne zapisane w stanie panelu. To działające demo metody, nie system HRM: prawdziwy ATS/RODO, anonimowość serwerowa, e-podpisy i wysyłka poczty wymagają integracji zewnętrznej.</p>

    <h3 class="roz-h">Baza kandydatów (ATS demo)</h3>
    <div class="hrm-chips">${HRM_ETAPY.map((e) => `<span class="tag ${e === 'Odrzucony' ? 'tag-bad' : 'tag-acc'}">${esc(e)}: ${liczniki[e]}</span>`).join('')}</div>
    <div class="hrm-tools">
      <label class="fld"><span>Filtr etapu</span><select data-chg="hrm-etap-filtr"><option value="">Wszystkie etapy</option>${HRM_ETAPY.map((e) => `<option value="${esc(e)}" ${filtr === e ? 'selected' : ''}>${esc(e)} (${liczniki[e]})</option>`).join('')}</select></label>
      <label class="fld"><span>Szukaj kandydata</span><input type="search" id="hrm-szukaj" data-inp="hrm-szukaj" value="${esc(ui.hrmSzukaj || '')}" placeholder="imię, stanowisko, region"></label>
    </div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kandydat</th><th>Stanowisko</th><th>Region</th><th>Etap</th><th>Ocena</th><th>Źródło</th><th>Zgłoszenie</th><th>Akcje</th></tr></thead>
    <tbody>${kandRows || '<tr><td data-l="Kandydat">Brak kandydatów dla tego filtra.</td></tr>'}</tbody></table></div>
    <div class="hrm-form">
      <label class="fld"><span>Imię i nazwisko</span><input type="text" id="hrm-k-imie" maxlength="80" placeholder="np. Anna Przykładowa"></label>
      <label class="fld"><span>Stanowisko</span><input type="text" id="hrm-k-stanowisko" maxlength="60" value="Audytor terenowy"></label>
      <label class="fld"><span>Region</span><input type="text" id="hrm-k-region" maxlength="40" placeholder="np. Śląsk"></label>
      <label class="fld"><span>Ocena 1–5</span><input type="number" id="hrm-k-ocena" min="1" max="5" value="3"></label>
      <label class="fld"><span>Źródło</span><select id="hrm-k-zrodlo"><option>Portal pracy</option><option>Polecenie</option><option>Strona kariery</option><option>LinkedIn</option></select></label>
      <label class="chk"><input type="checkbox" id="hrm-k-rodo" checked> Zgoda RODO</label>
      ${btn('hrm-kand-dodaj', `${ico('plus')} Dodaj kandydata`, 'primary sm')}
    </div>

    <h3 class="roz-h">Anonimowa ankieta 360°</h3>
    <p class="hint">Odpowiedź zapisuje się bez autora. Wyniki pokazujemy dopiero od ${HRM_PROG_360} odpowiedzi dla osoby (próg anonimowości).</p>
    <div class="hrm-form">
      <label class="fld"><span>Oceniana osoba</span><select id="hrm-360-osoba" data-chg="hrm-360-osoba">${hrmTeamIds().map((id) => `<option value="${esc(id)}" ${osoba360 === id ? 'selected' : ''}>${esc(hrName(id))} (${hrmAgreguj360(hrm.ankieta360, id).liczba} odp.)</option>`).join('')}</select></label>
      ${HRM_KOMPETENCJE.map((k, i) => `<label class="fld"><span>${esc(k)}</span><select id="hrm-360-${i}">${[1, 2, 3, 4, 5].map((v) => `<option value="${v}" ${v === 4 ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`).join('')}
      ${btn('hrm-360-wyslij', `${ico('send')} Wyślij anonimową ocenę`, 'primary sm')}
    </div>
    ${wyniki360}

    <h3 class="roz-h">E-teczki pracowników</h3>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Osoba</th>${HRM_DOKUMENTY.map((d) => `<th>${esc(d.nazwa)}</th>`).join('')}<th>Kompletność</th></tr></thead>
    <tbody>${eteczkiRows}</tbody></table></div>

    <h3 class="roz-h">Umowy i kadry-płace (pogląd)</h3>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Osoba</th><th>Umowa</th><th>Wymiar</th><th>Wynagrodzenie brutto</th><th>Badania do</th><th>Szkolenie BHP do</th></tr></thead>
    <tbody>${umowyRows}</tbody></table></div>
    <p class="hint">Wynagrodzenia i umowy odczytane z istniejących danych Kadr (hr-data.js), bez duplikowania płac. Paski płac i wnioski urlopowe są w widoku „Kadry i urlopy”.</p>

    <h3 class="roz-h">Komunikacja rekrutacyjna</h3>
    <div class="hrm-tools">
      <label class="fld"><span>Kandydat</span><select data-chg="hrm-szablon-kandydat">${hrm.kandydaci.map((k) => `<option value="${esc(k.id)}" ${szablonKand && k.id === szablonKand.id ? 'selected' : ''}>${esc(k.imieNazwisko)} — ${esc(k.etap)}</option>`).join('')}</select></label>
      <label class="fld"><span>Szablon</span><select data-chg="hrm-szablon-typ">
        <option value="zaproszenie" ${szablonTyp === 'zaproszenie' ? 'selected' : ''}>Zaproszenie na rozmowę</option>
        <option value="odmowa" ${szablonTyp === 'odmowa' ? 'selected' : ''}>Odmowa</option>
        <option value="oferta" ${szablonTyp === 'oferta' ? 'selected' : ''}>Oferta</option></select></label>
      ${btn('hrm-szablon-kopiuj', `${ico('copy')} Kopiuj wiadomość`, 'primary sm')}
    </div>
    <textarea class="hrm-msg" id="hrm-msg" rows="7" readonly>${esc(hrmSzablonWiadomosci(szablonTyp, szablonKand))}</textarea>
    <p class="hint">Panel generuje treść do skopiowania i niczego sam nie wysyła. Wysyłka poczty, zaproszenia kalendarzowe i podpisy elektroniczne wymagają integracji zewnętrznej.</p>
  </section>`;
}

const hrmKandydat = (id) => (ensureHrm() || { kandydaci: [] }).kandydaci.find((k) => k.id === id);
function hrmPrzesun(id, kierunek) {
  const k = hrmKandydat(id); if (!k) return;
  const wynik = hrmPrzesunEtap(k, kierunek);
  if (!wynik.ok) { toast(wynik.powod, { ms: 6000 }); return; }
  k.etap = wynik.etap; commit(); toast(`Kandydat przesunięty: ${wynik.etap}`);
}
A['hrm-kand-dalej'] = (el) => hrmPrzesun(el.dataset.id, 1);
A['hrm-kand-cofnij'] = (el) => hrmPrzesun(el.dataset.id, -1);
A['hrm-kand-odrzuc'] = (el) => { const k = hrmKandydat(el.dataset.id); if (!k) return; k.etap = 'Odrzucony'; commit(); toast('Kandydat oznaczony jako odrzucony'); };
A['hrm-kand-dodaj'] = () => {
  const hrm = ensureHrm(); if (!hrm) return;
  const imieNazwisko = ($('#hrm-k-imie').value || '').trim().slice(0, 80);
  if (!imieNazwisko) { toast('Wpisz imię i nazwisko kandydata', { ms: 5000 }); return; }
  const ocena = Math.max(1, Math.min(5, Number($('#hrm-k-ocena').value) || 3));
  hrm.kandydaci.unshift({
    id: uid('hk'), imieNazwisko,
    stanowisko: ($('#hrm-k-stanowisko').value || 'Audytor terenowy').trim().slice(0, 60),
    region: ($('#hrm-k-region').value || '').trim().slice(0, 40),
    etap: 'Aplikacje', ocena, zrodlo: $('#hrm-k-zrodlo').value,
    rodo: !!$('#hrm-k-rodo').checked, data: todayStr(),
  });
  ui.hrmEtap = ''; ui.hrmSzukaj = ''; commit(); toast('Dodano kandydata do bazy ATS demo');
};
A['hrm-doc-kompletny'] = (el) => {
  const hrm = ensureHrm(); if (!hrm) return;
  hrm.eteczki[el.dataset.id] = hrm.eteczki[el.dataset.id] || {};
  const doc = hrm.eteczki[el.dataset.id][el.dataset.doc] || {};
  hrm.eteczki[el.dataset.id][el.dataset.doc] = { ...doc, status: 'kompletny' };
  commit(); toast('Dokument oznaczony jako kompletny');
};
A['hrm-360-wyslij'] = () => {
  const hrm = ensureHrm(); if (!hrm) return;
  const osoba = $('#hrm-360-osoba').value;
  const oceny = {};
  HRM_KOMPETENCJE.forEach((k, i) => { oceny[k] = Math.max(1, Math.min(5, Number($('#hrm-360-' + i).value) || 4)); });
  hrm.ankieta360.push({ osoba, oceny }); // celowo bez autora — anonimowo
  ui.hrm360Osoba = osoba; commit(); toast('Zapisano anonimową ocenę 360°');
};
A['hrm-szablon-kopiuj'] = async () => {
  const ok = await copyText($('#hrm-msg').value);
  toast(ok ? 'Skopiowano wiadomość do schowka' : 'Nie udało się skopiować — zaznacz treść ręcznie', { ms: 5000 });
};
C['hrm-etap-filtr'] = (el) => { ui.hrmEtap = el.value; requestRender({ only: 'main' }); };
C['hrm-360-osoba'] = (el) => { ui.hrm360Osoba = el.value; requestRender({ only: 'main' }); };
C['hrm-szablon-typ'] = (el) => { ui.hrmSzablon = el.value; requestRender({ only: 'main' }); };
C['hrm-szablon-kandydat'] = (el) => { ui.hrmKandydat = el.value; requestRender({ only: 'main' }); };
I['hrm-szukaj'] = (el) => { ui.hrmSzukaj = el.value; requestRender({ only: 'main' }); };


/* ---------- widok: Rekrutacja i talenty ---------- */
function renderRekrutacjaView() {
  const lejek = rozKonwersja(ROZ_LEJEK);
  const maxL = Math.max(...lejek.map((e) => e.liczba));
  const najslabszy = lejek.slice(1).reduce((a, e) => (e.zPoprzedniego < a.zPoprzedniego ? e : a), lejek[1]);
  const ocena = rozOcena360(ROZ_360);
  const sr = rozSrednia360(ROZ_360);
  const lukaMax = ocena.reduce((a, r) => (Math.abs(r.luka) > Math.abs(a.luka) ? r : a), ocena[0]);
  const bar360 = (v, cls) => `<span class="roz-bar ${cls}"><i style="width:${(v / 5) * 100}%"></i></span>`;
  return `<div class="roz">
    <div class="tiles">
      <div class="tile acc"><span class="tile-t">Aplikacje w lejku</span><b class="tile-v">${ROZ_LEJEK[0].liczba}</b><small>rekrutacja audytorów (demo)</small></div>
      <div class="tile ok"><span class="tile-t">Zatrudnienia</span><b class="tile-v">${ROZ_LEJEK[ROZ_LEJEK.length - 1].liczba}</b><small>konwersja całkowita ${rozPct(lejek[lejek.length - 1].odPoczatku)}</small></div>
      <div class="tile warn"><span class="tile-t">Najsłabszy etap lejka</span><b class="tile-v sm">${esc(najslabszy.nazwa)}</b><small>przechodzi ${rozPct(najslabszy.zPoprzedniego, 0)} kandydatów</small></div>
      <div class="tile"><span class="tile-t">Średnia ocena 360°</span><b class="tile-v">${sr.inni.toFixed(2).replace('.', ',')}</b><small>oceny innych, skala 1–5</small></div>
    </div>
    <section class="panel"><h2 class="ph">${ico('filter')}Lejek rekrutacyjny <small>etapy, liczby i konwersja</small></h2>
      <ul class="roz-funnel">${lejek.map((e) => `<li><span class="roz-fl">${esc(e.nazwa)}</span><span class="roz-bar"><i style="width:${(e.liczba / maxL) * 100}%"></i></span><b>${e.liczba}</b><small>${rozPct(e.zPoprzedniego, 0)} z poprzedniego · ${rozPct(e.odPoczatku)} od początku</small></li>`).join('')}</ul>
      <p class="hint">Interpretacja: najwięcej kandydatów odpada na etapie „${esc(najslabszy.nazwa)}” (${rozPct(najslabszy.zPoprzedniego, 0)} przechodzi dalej). Tam warto sprawdzić kryteria i czas reakcji, zanim zwiększy się budżet na ogłoszenia.</p>
    </section>
    <section class="panel"><h2 class="ph">${ico('star')}Zarządzanie talentami <small>macierz wyniki × potencjał, sukcesja i ryzyko odejścia</small></h2>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Osoba</th><th>Kategoria</th><th>Wyniki</th><th>Potencjał</th><th>Ryzyko odejścia</th><th>Sukcesja</th><th>Plan rozwoju</th></tr></thead>
      <tbody>${ROZ_TALENTY.map((t) => { const m = memberById(t.id); return `<tr><td class="nw" data-l="Osoba">${avatar(t.id, 'xs')} <b>${esc(m ? m.name : t.id)}</b></td><td data-l="Kategoria"><span class="tag tag-acc">${esc(rozKategoriaTalentu(t))}</span></td><td class="nw" data-l="Wyniki">${t.wyniki.toFixed(1).replace('.', ',')} / 5</td><td class="nw" data-l="Potencjał">${t.potencjal.toFixed(1).replace('.', ',')} / 5</td><td data-l="Ryzyko odejścia"><span class="tag ${t.ryzyko === 'wysokie' ? 'tag-bad' : t.ryzyko === 'średnie' ? 'tag-warn' : 'tag-ok'}">${esc(t.ryzyko)}</span></td><td data-l="Sukcesja">${esc(t.sukcesja)}</td><td data-l="Plan rozwoju">${esc(t.plan)}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="hint">Najpilniejsze: wysokie ryzyko odejścia przy braku gotowego zastępcy oznacza lukę krytyczną — najpierw plan retencji i dokumentacja wiedzy, potem rekrutacja zapasowa. Oceny są fikcyjne i służą pokazaniu metody, nie ocenie prawdziwych osób.</p>
    </section>
    <section class="panel"><h2 class="ph">${ico('users')}Ocena 360° <small>samoocena, przełożony i zespół (skala 1–5)</small></h2>
      <div class="roz-legend"><span><i class="roz-dot samo"></i>Samoocena</span><span><i class="roz-dot przel"></i>Przełożony</span><span><i class="roz-dot zespol"></i>Zespół</span></div>
      <ul class="roz-360">${ocena.map((r) => `<li><span class="roz-fl">${esc(r.nazwa)}</span><span class="roz-360bars">${bar360(r.samo, 'samo')}${bar360(r.przelozony, 'przel')}${bar360(r.zespol, 'zespol')}</span><small>inni ${r.inni.toFixed(2).replace('.', ',')} · luka ${r.luka >= 0 ? '+' : ''}${r.luka.toFixed(2).replace('.', ',')}</small></li>`).join('')}</ul>
      <p class="hint">Interpretacja: samoocena (${sr.samo.toFixed(2).replace('.', ',')}) jest o ${Math.abs(sr.luka).toFixed(2).replace('.', ',')} ${sr.luka >= 0 ? 'wyższa' : 'niższa'} niż ocena innych (${sr.inni.toFixed(2).replace('.', ',')}). Największa luka dotyczy kompetencji „${esc(lukaMax.nazwa)}” — to temat rozmowy rozwojowej, a nie powód do kary: ocena 360° działa tylko przy anonimowości respondentów i bezpieczeństwie psychologicznym.</p>
    </section>
    ${renderHrmModule()}
  </div>`;
}

/* ---------- widok: Analiza danych ---------- */
function rozWykresTrend(model, prognoza) {
  const W = 720, H = 260, P = 34;
  const xs = ROZ_GA.map((_, i) => i).concat(prognoza.map((_, i) => ROZ_GA.length + i));
  const ys = ROZ_GA.map((r) => r.sesje).concat(prognoza.map((r) => r.sesje));
  const minY = Math.min(...ys) * 0.92, maxY = Math.max(...ys) * 1.04;
  const X = (x) => P + (x / (xs.length - 1)) * (W - P * 2);
  const Y = (y) => H - P - ((y - minY) / (maxY - minY)) * (H - P * 2);
  const linia = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  const dane = ROZ_GA.map((r, i) => [i, r.sesje]);
  const trend = xs.map((x) => [x, rozPrognoza(model, x)]);
  const prog = [[ROZ_GA.length - 1, ROZ_GA[ROZ_GA.length - 1].sesje]].concat(prognoza.map((r, i) => [ROZ_GA.length + i, r.sesje]));
  const etykiety = ROZ_GA.map((r, i) => i % 2 ? '' : `<text x="${X(i)}" y="${H - 10}" class="roz-ax">${MON_SHORT[Number(r.miesiac.slice(5, 7)) - 1]}</text>`).join('')
    + prognoza.map((r, i) => `<text x="${X(ROZ_GA.length + i)}" y="${H - 10}" class="roz-ax prog">${MON_SHORT[Number(r.miesiac.slice(5, 7)) - 1]}*</text>`).join('');
  return `<svg class="roz-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Wykres sesji miesięcznych z linią trendu i prognozą">
    <path d="${linia(trend)}" class="roz-trend"/><path d="${linia(dane)}" class="roz-line"/><path d="${linia(prog)}" class="roz-prog"/>
    ${dane.map((p) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.5" class="roz-pt"/>`).join('')}
    ${prog.slice(1).map((p) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.5" class="roz-pt prog"/>`).join('')}
    ${etykiety}</svg>`;
}

function renderAnalizaDanychView() {
  const xs = ROZ_GA.map((_, i) => i);
  const model = rozRegresja(xs, ROZ_GA.map((r) => r.sesje));
  const modelKonw = rozRegresja(xs, ROZ_GA.map((r) => r.konwersje));
  const prognoza = ['2027-01', '2027-02', '2027-03'].map((m, i) => ({
    miesiac: m, sesje: Math.round(rozPrognoza(model, ROZ_GA.length + i)), konwersje: Math.round(rozPrognoza(modelKonw, ROZ_GA.length + i)),
  }));
  const sumaSesji = sum(ROZ_GA, (r) => r.sesje), sumaKonw = sum(ROZ_GA, (r) => r.konwersje), sumaKoszt = sum(ROZ_GA, (r) => r.koszt);
  const kanaly = ROZ_KANALY.map((k) => {
    const wsp = k.konwersje / k.sesje, kosztKonw = k.konwersje ? k.koszt / k.konwersje : 0;
    return { ...k, wsp, kosztKonw, drzewo: rozDrzewoKlasyfikuj({ wspKonwersji: wsp, kosztNaKonwersje: kosztKonw, sesje: k.sesje / 12 }) };
  });
  const najlepszy = kanaly.reduce((a, k) => (k.wsp > a.wsp ? k : a), kanaly[0]);
  const platne = kanaly.find((k) => k.kanal === 'Płatne');
  return `<div class="roz">
    <div class="tiles">
      <div class="tile acc"><span class="tile-t">Sesje 2026 (demo)</span><b class="tile-v">${rozFmt(sumaSesji)}</b><small>zbiór w stylu Google Analytics</small></div>
      <div class="tile ok"><span class="tile-t">Konwersje</span><b class="tile-v">${rozFmt(sumaKonw)}</b><small>wsp. konwersji ${rozPct((sumaKonw / sumaSesji) * 100, 2)}</small></div>
      <div class="tile"><span class="tile-t">Trend sesji</span><b class="tile-v">+${rozFmt(model.a)}<small class="of">/mies.</small></b><small>regresja liniowa, R² = ${model.r2.toFixed(2).replace('.', ',')}</small></div>
      <div class="tile warn"><span class="tile-t">Koszt konwersji płatnej</span><b class="tile-v">${platne.kosztKonw.toFixed(0)} zł</b><small>przy wsp. ${rozPct(platne.wsp * 100, 2)} — najsłabszy kanał</small></div>
    </div>
    <section class="panel"><h2 class="ph">${ico('trend')}Prognoza trendu <small>regresja liniowa liczona na żywo w przeglądarce</small></h2>
      ${rozWykresTrend(model, prognoza)}
      <div class="roz-legend"><span><i class="roz-dot samo"></i>Sesje (dane)</span><span><i class="roz-dot przel"></i>Linia trendu</span><span><i class="roz-dot zespol"></i>Prognoza*</span></div>
      <p class="hint">Model: sesje = ${model.a.toFixed(0)} × miesiąc + ${rozFmt(model.b)}; R² = ${model.r2.toFixed(2).replace('.', ',')} oznacza, że trend wyjaśnia ok. ${rozPct(model.r2 * 100, 0)} zmienności. Prognoza: ${prognoza.map((p) => `${MON_SHORT[Number(p.miesiac.slice(5, 7)) - 1]} ${p.miesiac.slice(0, 4)}: ${rozFmt(p.sesje)} sesji i ok. ${rozFmt(p.konwersje)} konwersji`).join(' · ')}. Regresja zakłada kontynuację trendu — nie widzi sezonowości, kampanii ani zmian oferty, więc traktuj ją jako punkt odniesienia, nie obietnicę.</p>
    </section>
    <section class="panel"><h2 class="ph">${ico('table')}Określony zbiór danych <small>miesięczne sesje, użytkownicy, konwersje i koszt (demo)</small>
      <span class="grow"></span>${btn('roz-csv', `${ico('download')} Pobierz CSV`, 'sm')}</h2>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Miesiąc</th><th>Sesje</th><th>Użytkownicy</th><th>Konwersje</th><th>Wsp. konwersji</th><th>Koszt</th><th>Koszt / konwersja</th></tr></thead>
      <tbody>${ROZ_GA.map((r) => `<tr><td class="nw" data-l="Miesiąc">${esc(r.miesiac)}</td><td class="nw" data-l="Sesje">${rozFmt(r.sesje)}</td><td class="nw" data-l="Użytkownicy">${rozFmt(r.uzytkownicy)}</td><td class="nw" data-l="Konwersje">${rozFmt(r.konwersje)}</td><td class="nw" data-l="Wsp. konwersji">${rozPct((r.konwersje / r.sesje) * 100, 2)}</td><td class="nw" data-l="Koszt">${rozFmt(r.koszt)} zł</td><td class="nw" data-l="Koszt / konwersja">${(r.koszt / r.konwersje).toFixed(2).replace('.', ',')} zł</td></tr>`).join('')}
      <tr class="closed"><td class="nw" data-l="Miesiąc"><b>Razem 2026</b></td><td class="nw" data-l="Sesje"><b>${rozFmt(sumaSesji)}</b></td><td class="nw" data-l="Użytkownicy"><b>${rozFmt(sum(ROZ_GA, (r) => r.uzytkownicy))}</b></td><td class="nw" data-l="Konwersje"><b>${rozFmt(sumaKonw)}</b></td><td class="nw" data-l="Wsp. konwersji"><b>${rozPct((sumaKonw / sumaSesji) * 100, 2)}</b></td><td class="nw" data-l="Koszt"><b>${rozFmt(sumaKoszt)} zł</b></td><td class="nw" data-l="Koszt / konwersja"><b>${(sumaKoszt / sumaKonw).toFixed(2).replace('.', ',')} zł</b></td></tr></tbody></table></div>
      <p class="hint">Źródło: dane demonstracyjne wygenerowane na potrzeby panelu (nie prawdziwe Google Analytics). Ten sam zbiór w rozbiciu na kanały leży w repo jako <b>streamlit/dane.csv</b> i zasila prototyp Streamlit z drzewem decyzyjnym scikit-learn.</p>
    </section>
    <section class="panel"><h2 class="ph">${ico('layers')}Drzewo decyzyjne <small>klasyfikacja kanałów regułami: konwersja, koszt, skala</small></h2>
      <div class="roz-tree">
        <div class="roz-node root">Wsp. konwersji ≥ 5,0%?</div>
        <div class="roz-branches">
          <div class="roz-branch"><span class="tag tag-ok">TAK</span><div class="roz-node">Koszt konwersji ≤ 5 zł?</div>
            <ul class="ticks"><li><b>Tak →</b> Wysoka jakość — skalować</li><li><b>Nie →</b> Dobra jakość — pilnować kosztu</li></ul></div>
          <div class="roz-branch"><span class="tag tag-warn">NIE</span><div class="roz-node">Wsp. konwersji ≥ 4,0%?</div>
            <ul class="ticks"><li><b>Tak, sesje ≥ 4 000/mies. →</b> Stabilny wolumen — optymalizować</li><li><b>Tak, sesje &lt; 4 000/mies. →</b> Mała skala — testować wzrost</li><li><b>Nie, koszt &gt; 15 zł →</b> Niska jakość — ograniczyć budżet</li><li><b>Nie, koszt ≤ 15 zł →</b> Słaba konwersja — poprawić ofertę</li></ul></div>
        </div>
      </div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kanał</th><th>Sesje</th><th>Wsp. konwersji</th><th>Koszt / konwersja</th><th>Klasyfikacja drzewa</th><th>Ścieżka reguł</th></tr></thead>
      <tbody>${kanaly.map((k) => `<tr><td class="nw" data-l="Kanał"><b>${esc(k.kanal)}</b></td><td class="nw" data-l="Sesje">${rozFmt(k.sesje)}</td><td class="nw" data-l="Wsp. konwersji">${rozPct(k.wsp * 100, 2)}</td><td class="nw" data-l="Koszt / konwersja">${k.kosztKonw ? k.kosztKonw.toFixed(2).replace('.', ',') + ' zł' : '0 zł'}</td><td data-l="Klasyfikacja drzewa"><span class="tag ${k.drzewo.klasa.startsWith('Wysoka') ? 'tag-ok' : k.drzewo.klasa.startsWith('Niska') ? 'tag-bad' : 'tag-acc'}">${esc(k.drzewo.klasa)}</span></td><td data-l="Ścieżka reguł"><small>${esc(k.drzewo.sciezka.join(' → '))}</small></td></tr>`).join('')}</tbody></table></div>
    </section>
    <section class="panel"><h2 class="ph">${ico('target')}Rekomendacja decyzji oparta na danych</h2>
      <p>Najlepszą jakość ruchu dają <b>${esc(najlepszy.kanal.toLowerCase())}</b> (wsp. konwersji ${rozPct(najlepszy.wsp * 100, 2)}), a najsłabszą kanał płatny (${rozPct(platne.wsp * 100, 2)} przy koszcie ${platne.kosztKonw.toFixed(0)} zł za konwersję). Rekomendacja: przenieść część budżetu płatnego na program poleceń i treści organiczne, a kampanie płatne zostawić tylko tam, gdzie koszt konwersji spadnie poniżej 15 zł. Decyzję warto zapisać w widoku „Do decyzji” i zweryfikować po miesiącu na tych samych wskaźnikach.</p>
      <h3 class="roz-h">Narzędzia: Excel i Looker Studio</h3>
      <ul class="ticks">
        <li><b>Excel / CSV:</b> przycisk „Pobierz CSV” eksportuje ten zbiór (separator średnik, pod polski Excel); import zleceń z Excela/CSV działa już w panelu.</li>
        <li><b>Google Data Studio (dziś Looker Studio):</b> prawdziwy dashboard wymaga połączenia z kontem Google Analytics i uprawnień — panel tego nie robi; pokazuje natomiast, jak taki zbiór wygląda i jak się go interpretuje.</li>
        <li><b>Streamlit + scikit-learn:</b> w repo leży prototyp <b>streamlit/app.py</b> z tym samym zbiorem, regresją i drzewem decyzyjnym uczonym na danych.</li>
      </ul>
    </section>
  </div>`;
}
A['roz-csv'] = () => {
  const rows = ROZ_GA.map((r) => ({ miesiac: r.miesiac, sesje: r.sesje, uzytkownicy: r.uzytkownicy, konwersje: r.konwersje, wsp_konwersji: (r.konwersje / r.sesje).toFixed(4), koszt_pln: r.koszt }));
  const csv = rozCsv(rows, ['miesiac', 'sesje', 'uzytkownicy', 'konwersje', 'wsp_konwersji', 'koszt_pln']);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'zbior-demo-ga.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Pobrano zbiór demo jako CSV');
};

/* ---------- widok: Zarządzanie zmianą (Kotter) ---------- */
function renderZmianaView() {
  const sredni = Math.round(sum(ROZ_KOTTER, (k) => k.postep) / ROZ_KOTTER.length);
  const biezacy = ROZ_KOTTER.find((k) => k.postep < 100) || ROZ_KOTTER[ROZ_KOTTER.length - 1];
  const pend = typeof decisionsPending === 'function' ? decisionsPending() : [];
  const ryzyka = typeof risksSorted === 'function' ? risksSorted().filter((r) => r.status !== 'closed').slice(0, 3) : [];
  return `<div class="roz">
    <div class="tiles">
      <div class="tile acc"><span class="tile-t">Postęp zmiany (Kotter)</span><b class="tile-v">${sredni}%</b><small>średnia z 8 kroków</small></div>
      <div class="tile"><span class="tile-t">Bieżący krok</span><b class="tile-v sm">${esc(biezacy.krok)}</b><small>postęp ${biezacy.postep}% · właściciel: ${esc(biezacy.wlasciciel)}</small></div>
      <div class="tile warn"><span class="tile-t">Decyzje oczekujące</span><b class="tile-v">${pend.length}</b><small>powiązane z wdrożeniem zmiany</small></div>
      <div class="tile"><span class="tile-t">Otwarte ryzyka (top)</span><b class="tile-v">${ryzyka.length}</b><small>z rejestru ryzyk panelu</small></div>
    </div>
    <section class="panel"><h2 class="ph">${ico('flag')}Model Kottera — 8 kroków <small>tracker zmiany: postęp, właściciel, komunikacja, opór</small></h2>
      <ol class="roz-kotter">${ROZ_KOTTER.map((k) => `<li class="${k.postep >= 100 ? 'done' : k === biezacy ? 'act' : ''}">
        <div class="roz-kh"><b>${esc(k.krok)}</b><span class="tag ${k.postep >= 100 ? 'tag-ok' : k.postep >= 50 ? 'tag-acc' : 'tag-warn'}">${k.postep}%</span></div>
        <p>${esc(k.opis)}</p>
        <span class="meter ${k.postep >= 100 ? 'ok' : ''}"><i style="width:${k.postep}%"></i></span>
        <dl class="roz-kf">
          <div><dt>Właściciel</dt><dd>${esc(k.wlasciciel)}</dd></div>
          <div><dt>Komunikacja</dt><dd>${esc(k.komunikacja)}</dd></div>
          <div><dt>Ryzyko / opór</dt><dd>${esc(k.ryzyko)}</dd></div>
          <div><dt>Następny krok</dt><dd>${esc(k.nastepny)}</dd></div>
        </dl></li>`).join('')}</ol>
    </section>
    <div class="cols-2">
      <section class="panel"><h2 class="ph">${ico('chat')}Plan komunikacji zmiany</h2>
        <ul class="ticks">
          <li><b>Start:</b> spotkanie zespołu — dlaczego zmiana, co się nie zmienia, pytania bez tabu.</li>
          <li><b>Co tydzień:</b> krótki status koalicji: postęp kroków Kottera, bariery, szybkie zwycięstwa.</li>
          <li><b>Co miesiąc:</b> dane zamiast deklaracji: wskaźniki z Karty wyników i analizy danych.</li>
          <li><b>Na żądanie:</b> dyżury pytań i anonimowa skrzynka obaw; odpowiedzi publikowane wszystkim.</li>
          <li><b>Zasada:</b> komunikuj 7 razy więcej, niż wydaje się potrzebne — i zawsze dwustronnie.</li>
        </ul>
      </section>
      <section class="panel"><h2 class="ph">${ico('users')}Implementacja w zespole</h2>
        <ul class="ticks">
          <li>Pilotaż na jednej grupie, potem fale wdrożenia — nie „big bang”.</li>
          <li>Szkolenia krótkie i praktyczne, materiały wideo, wsparcie w terenie.</li>
          <li>Ambasadorzy zmiany w każdym obszarze; opór traktowany jako informacja, nie sabotaż.</li>
          <li>Szybkie zwycięstwa nagradzane publicznie; błędy pilotażu bez kar.</li>
          <li>Po wdrożeniu: onboarding i oceny powiązane z nowymi zachowaniami (krok 8).</li>
        </ul>
      </section>
    </div>
    <section class="panel"><h2 class="ph">${ico('link')}Powiązania z panelem <small>bez duplikowania danych</small></h2>
      <p class="hint">Decyzje, zadania i ryzyka żyją w swoich widokach — tutaj tylko podgląd tego, co dotyczy zmiany:</p>
      <div class="cols-2">
        <div><h3 class="roz-h">Decyzje oczekujące (${pend.length})</h3>
          ${pend.length ? `<ul class="ticks">${pend.slice(0, 5).map((c) => `<li>${esc(c.decision.question || c.title)}</li>`).join('')}</ul>` : '<p class="muted">Brak oczekujących decyzji.</p>'}
          <div class="pt">${btn('goto-view', 'Otwórz widok Do decyzji', 'sm', 'data-v="decisions"')}</div></div>
        <div><h3 class="roz-h">Najwyższe otwarte ryzyka</h3>
          ${ryzyka.length ? `<ul class="ticks">${ryzyka.map((r) => `<li><b>${esc(r.code)}</b> ${esc(r.title)} <span class="tag tag-warn">ocena ${r.p * r.w}</span></li>`).join('')}</ul>` : '<p class="muted">Brak otwartych ryzyk.</p>'}
          <div class="pt">${btn('goto-view', 'Otwórz rejestr ryzyk', 'sm', 'data-v="risks"')}</div></div>
      </div>
    </section>
  </div>`;
}

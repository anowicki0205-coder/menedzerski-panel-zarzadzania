# Architektura — Menedżerski Panel Zarządzania

Rejestr decyzji architektonicznych (Etap 4). Stan na grudzień 2026, po Etapach 1–4.
Panel to prototyp: decyzje poniżej opisują to, co jest, a nie to, co powinno być
w systemie produkcyjnym.

## 1. Statyczna strona bez serwera

- Jeden samodzielny plik `dist/panel.html` budowany z `index.html`, `css/` i `js/`
  przez `python3 tools/build.py` (drugi plik, `dist/artifact.html`, to ten sam kod
  jako fragment strony do publikacji jako artefakt).
- Brak serwera, brak endpointów, brak API — przeglądarka nie wykonuje żadnego
  zapytania sieciowego do własnego backendu (brak `fetch` do backendu).
- Konsekwencja: wszystko, co panel robi, musi działać w jednej przeglądarce,
  na danych wczytanych przy starcie.

## 2. Model danych

- Stan to jeden obiekt `S` (`js/store.js`): kolekcje `boards`, `lists`, `cards`,
  `meetings`, `risks` i `meta` (członkowie, PESTEL, SWOT, karta wyników, plan,
  budżet, raport, karta projektu, wymagania MVP).
- Dane startowe to `makeSeed()` w `js/data.js` (`SEED_VERSION = 6`): fikcyjny
  projekt agencji badawczej, 21 zleceń, 5 fikcyjnych osób zespołu.
- Relacje są realizowane przez identyfikatory (`listId`, `members`,
  `source: { meetingId, itemId }`, `owners` ryzyk). Nie ma kluczy obcych
  ani integralności referencyjnej — usunięcie zadania nie usuwa powiązań
  (poza odpięciem `cardId` w ustaleniach spotkań, `deleteCard()`).
- Wersjonowanie: import odrzuca dane, których `meta.seeded.v` różni się od
  `SEED_VERSION` (Etap 1). Stare eksporty z `seeded.v = 1` nie zaimportują się.
- Wymagania MVP żyją w `S.meta.requirements` (lista z priorytetem MoSCoW,
  kryteriami akceptacji i statusem). Zatwierdza je decyzja Szefa na karcie
  `c_mvp` „Zakres MVP i kryteria odbioru” (widok Do decyzji).

## 3. Zapis danych

- Tryb lokalny (domyślny): cały stan w `localStorage`, klucz `mpz:dane:v1`.
  Każdy odwiedzający pracuje na własnej kopii danych demonstracyjnych.
- Przed cichym resetem do danych demo panel zapisuje kopię zapasową
  w `mpz:dane:backup:v1` (Etap 1).
- Tryb wspólny (opcjonalny, tylko jako artefakt z włączoną bazą): każda
  encja to osobny dokument, zapis po jednym dokumencie naraz; przy błędzie
  zapisu niezapisane zmiany nie są nadpisywane danymi zdalnymi (Etap 1).
- Nie ma kopii zapasowych po stronie serwera ani synchronizacji między
  przeglądarkami poza trybem wspólnym.

## 4. Prawdziwa baza danych — brak (znana luka)

- Nie ma serwera, SQL, tabel ani API. Odpowiednikiem tabel są kolekcje
  obiektów JS w pamięci i w `localStorage`.
- Poprawność danych jest zapewniona tylko częściowo: walidacja importu JSON
  (`importJSON`: kształt kolekcji, wersja danych, usuwanie kluczy
  `__proto__`/`constructor`/`prototype` i haseł) oraz wersja danych.
- Dla prototypu to wystarcza. Dla produkcji potrzebne są: serwer, baza
  z integralnością referencyjną, kopie zapasowe i uprawnienia na poziomie
  danych (zob. punkt 6).

## 5. Hasła, role i logowanie

- Logowanie hasłem (ekran startowy): Szef albo jedna z osób zespołu.
  Hasła to iterowany skrót SHA-256 (5000 iteracji) z solą (Etap 1),
  minimum 8 znaków, blokada po 5 błędnych próbach na 30 s (trwała,
  liczona osobno dla każdej osoby).
- Hasło startowe jest słabe i znane tylko administratorowi panelu; po
  pierwszym logowaniu panel sam otwiera okno zmiany hasła.
- Role są **tylko po stronie klienta**: przeglądarka każdego użytkownika
  wczytuje całość danych, w tym skróty haseł. To bramka dostępu dla
  prototypu, a nie pełne zabezpieczenie. Prawdziwej poufności bez
  logowania po stronie serwera i osobnych danych dla każdej osoby nie ma.
- Eksport i import JSON nigdy nie zawierają haseł (`stripPasswords`, Etap 1).

## 6. Fonty i zasoby zewnętrzne

- Fonty Inter i Space Grotesk są zbundlowane lokalnie w `css/fonts.css`
  jako data-URI (woff2, podzbiory latin i latin-ext). Panel nie odwołuje
  się do Google Fonts i działa offline (Etap 3).
- Jedyny zewnętrzny skrypt to biblioteka XLSX z CDN (import z Excela),
  ładowana z SRI (`sha384-…`, Etap 3). Bez niej import Excela nie działa,
  ale panel pokazuje komunikat i proponuje CSV.

## 7. Symulacja „Dzień w panelu”

- Panel ma własną datę (`S.meta.sim.today`): terminy, alerty, harmonogram,
  budżet i wskaźniki przeliczają się dla wybranego dnia.
- Znaczniki czasu działań użytkownika biorą datę rzeczywistą
  (`stampIso()`), a nie datę panelu — edycja przy cofniętej dacie nie jest
  backdatowana (Etap 2). Wyjątek: zdarzenia dopisywane przez scenariusz
  mają datę dnia scenariusza (`SIM_NOW`).
- Cofnięcie daty przywraca spotkania, które symulacja sama oznaczyła jako
  odbyte (`simRestoreMeetings`, Etap 2). Zdarzenia scenariusza (komentarze,
  ruchy kart, wydatki) cofnięciu nie podlegają — pomaga tylko reset do
  danych demonstracyjnych.

## 8. Testy (Etap 4)

- `tools/test.js`: testy jednostkowe w czystym Node, bez frameworka.
  Obejmują daty zadań cyklicznych (`recurNext`, `spawnNext`), zapytania
  dashboardów (`dashQuery`, w tym zadania bez terminu), `dueState`,
  `riskLevel`, walidację importu (`importJSON`) oraz dane Etapu 4
  (wymagania MVP, karta `c_mvp`, karty `c_e1`/`c_e2` na liście „Zrobione”).
- Testy uruchamiane są razem z `python3 tools/build.py --check`
  (po sprawdzeniu świeżości `dist/panel.html`).
- Nie ma testów w przeglądarce (focus trap, renderowanie fontów,
  interakcje w modalach wymagają sprawdzenia na żywo).

## 9. Co celowo nie istnieje

- Prawdziwa baza danych, serwer, API, monitoring/telemetria.
- Powiadomienia i integracje z kalendarzami zewnętrznymi.
- Prawdziwe pliki załączników: załączniki w danych demo to tylko nazwy
  z pustym adresem; panel pokazuje je jako „brak pliku” (Etap 4),
  zamiast martwego linku.
- Prawdziwy zespół: dane demo to fikcyjne osoby (Karolina, Tomasz, Marek,
  Ewa, Natalia). Podmiana na prawdziwy zespół wymaga decyzji i przebudowy
  danych demo, historii i spotkań — nie została zrobiona w Etapie 4.
- Prawdziwa integracja HRM/ATS, Google Analytics i Looker Studio oraz
  wdrożenie prototypu Streamlit: Etap 6 pokazuje te tematy na danych
  demo w panelu i jako lokalny prototyp w Pythonie (sekcja 10).

## 10. Etap 6: rekrutacja/talenty, analiza danych, zarządzanie zmianą

- Nowy moduł `js/rozwoj.js` (ładowany przed `js/app.js`): trzy widoki
  tylko dla Szefa — „Rekrutacja i talenty” (`#rekrutacja`, grupa Kadry),
  „Analiza danych” (`#analiza-danych`, grupa Analiza i plan) oraz
  „Zarządzanie zmianą” (`#zmiana`, grupa Zarządzanie). Osoba z zespołu
  nie ma ich w menu, a routing odrzuca te hashe poza widokiem Szefa.
- Rekrutacja i talenty: lejek rekrutacyjny z konwersjami, macierz
  talentów fikcyjnego zespołu (wyniki × potencjał, sukcesja, ryzyko
  odejścia), ocena 360° (samoocena / przełożony / zespół, luki).
  To pokaz metody na danych fikcyjnych; interaktywny moduł HRM
  demo opisuje sekcja 11.
- Analiza danych: określony zbiór w stylu Google Analytics
  (miesięczne sesje/użytkownicy/konwersje/koszt 2026, dane demo
  wygenerowane w repo), prognoza trendu regresją liniową liczoną
  w przeglądarce (czysta funkcja `rozRegresja`, wykres SVG, R²),
  drzewo decyzyjne jako jawne reguły klasyfikacji kanałów
  (`rozDrzewoKlasyfikuj`), rekomendacja decyzji oraz eksport CSV
  pod Excela. Brak połączenia z prawdziwym Google Analytics ani
  Looker Studio (dawne Google Data Studio) — wymaga konta i kluczy.
- Zarządzanie zmianą: model Kottera (8 kroków) jako tracker
  (postęp, właściciel, komunikacja, ryzyko/opór, następny krok),
  plan komunikacji i implementacji; decyzje i ryzyka są czytane
  z istniejących danych panelu, bez duplikowania.
- Funkcje obliczeniowe (`rozRegresja`, `rozPrognoza`, `rozKonwersja`,
  `rozOcena360`/`rozSrednia360`, `rozDrzewoKlasyfikuj`, `rozCsv`)
  są czyste i globalne; `tools/test.js` wczytuje `js/rozwoj.js`
  i testuje je oraz renderowanie widoków bez przeglądarki.
- Prototyp Streamlit (`streamlit/`): osobna aplikacja Python
  (Streamlit + pandas + scikit-learn) na tym samym zbiorze demo
  (`streamlit/dane.csv`, 48 wierszy: 12 miesięcy × 4 kanały;
  sumy miesięczne zgodne z panelem). KPI z filtrami, regresja
  liniowa z prognozą, `DecisionTreeClassifier` z dokładnością
  i regułami. Prototyp lokalny, niewdrożony: bez serwera, bazy
  danych, logowania i integracji GA. Uruchomienie:
  `pip install -r requirements.txt && streamlit run app.py`.

## 11. Etap 7: moduł HRM demo w widoku Rekrutacja i talenty

- Sekcja „Narzędzia HRM” w `js/rozwoj.js` jest interaktywnym modułem
  zapisywanym w stanie panelu jako `S.meta.hrm` (`kandydaci`,
  `ankieta360`, `eteczki`). `ensureHrm()` tworzy dane demo leniwie przy
  pierwszym wejściu, więc istniejące zapisane dane działają bez
  podnoszenia `SEED_VERSION`; eksport/import JSON przenosi dane HRM,
  a hasła nadal są usuwane przez `stripPasswords`.
- Baza kandydatów (ATS demo): fikcyjni kandydaci ze stanowiskiem,
  regionem, etapem lejka, oceną, źródłem, zgodą RODO i datą; filtr
  etapu, wyszukiwarka, dodawanie kandydata oraz przesuwanie
  dalej/cofanie/odrzucanie przez `commit()`. Kandydat bez zgody RODO
  jest oznaczony i nie przechodzi dalej (`hrmPrzesunEtap`).
- Anonimowa ankieta 360°: formularz ocen kompetencji 1–5 dla osoby
  z fikcyjnego zespołu; odpowiedź zapisuje się bez autora.
  `hrmAgreguj360` liczy odpowiedzi i średnie, a wyniki pokazuje
  dopiero od progu 3 odpowiedzi. Prawdziwa anonimowość wymagałaby
  serwera — w panelu to demonstracja metody na danych fikcyjnych.
- E-teczki: dokumenty (umowa, zgoda RODO, BHP, badania lekarskie,
  szkolenie stanowiskowe) ze statusem kompletny/brak/termin,
  kompletnością procentową i oznaczaniem dokumentu jako kompletny.
  Umowy i wynagrodzenia są odczytywane z `js/hr-data.js`
  (`hrP`), bez duplikowania płac.
- Komunikacja rekrutacyjna: szablony zaproszenia, odmowy i oferty
  generowane z danych kandydata (`hrmSzablonWiadomosci`) z kopiowaniem
  do schowka. Panel niczego sam nie wysyła; poczta, kalendarz
  i e-podpisy wymagają integracji zewnętrznej.
- Czyste funkcje (`hrmLicznikiEtapow`, `hrmPrzesunEtap`,
  `hrmAgreguj360`, `hrmKompletnoscEteczki`, `hrmSzablonWiadomosci`)
  testuje `tools/test.js`, w tym escapowanie XSS nazwiska kandydata
  z formularza i leniwą inicjalizację dla starych danych.

# Menedżerski Panel Zarządzania

**Podgląd online:** https://anowicki0205-coder.github.io/menedzerski-panel-zarzadzania/

Klikalny panel zarządzania projektem dla kierownika (HTML, CSS, JavaScript, bez zależności i bez serwera). Jasny motyw różowo-fioletowy. Na telefonie panel ma dolną nawigację, przycisk „+” do zlecania zadań, okna w formie arkuszy od dołu, a tabele zamieniają się w karty, więc nie trzeba przewijać ekranu w bok.

## Dane demonstracyjne

Wszystkie dane są **wymyślone**: pięć fikcyjnych osób, fikcyjne wyniki i zdarzenia. Scenariusz: agencja badawcza realizuje „Badanie logistyki w sieciach handlowych” dla 21 zleceń z listy klientów (plik Excel „zlecenia_badania_logistyka”: 22 wiersze, po oczyszczeniu 21 unikalnych sieci). Nazwy sieci pochodzą z tego pliku i służą wyłącznie jako przykład; opisane wyniki i problemy nie dotyczą rzeczywistych firm.

Projekt ma też **historię od stycznia 2026** (35 zakończonych zadań z wcześniejszych etapów, spotkania, wydatki, zamknięte ryzyka, pomiary wskaźników), **bogaty kalendarz** (ponad 340 spotkań od stycznia 2026 do marca 2027: przeglądy tygodniowe, codzienne stand-upy w trakcie badania, rozmowy z klientami dla każdej z 21 sieci, debriefingi, szkolenia, rekrutacja, rozmowy 1:1 Szefa z zespołem) oraz **plan do końca I kwartału 2027** (zadania na domknięcie badania i koniec 2026 roku: recenzja i wysyłka raportów, zwrot sprzętu, rozliczenia, dyżury świąteczne, podsumowanie roku; zadania na styczeń – marzec 2027: protokół v3, oferty i umowy na edycję wiosenną, dobór próby, test aplikacji, odprawa fali 1; część cykliczna: przegląd tygodniowy, przegląd rejestru ryzyk co 2 tygodnie, raport miesięczny, przegląd kwartalny). Lista „Bieżące” obejmuje zadania do końca projektu albo do końca bieżącego miesiąca, dalsze są w „Zaplanowane”.

**Dzień w panelu.** Domyślnie panel pokazuje **dzisiejszą datę**. Przycisk „Dzień w panelu” w menu bocznym pozwala przenieść się na dowolny inny dzień (poprzedni/następny dzień roboczy albo wybrana data, także wcześniejsza), a stamtąd wrócić do dzisiaj. Terminy, alerty, harmonogram, budżet i wskaźniki przeliczają się dla wybranego dnia. Scenariusz zdarzeń (16.11–4.12: zespół i Szef odhaczają zadania, wizyty i zamyka raporty, pojawiają się prośby o decyzję, rosną wydatki i ryzyka, spotkania się odbywają) dopisuje się do danych do wybranego dnia, każdy dzień tylko raz. Przesunięcie wstecz zmienia tylko datę; „Odtwórz scenariusz od 16.11” zaczyna od początku, a „Przywróć dane demonstracyjne” wraca do dzisiejszej daty. Podsumowanie na stronie Przegląd i Raport statusowy odświeżają się razem ze scenariuszem, dopóki nie zmienisz ich ręcznie.

Panel nie jest tablicą Kanban. Statusy zadań (Do zrobienia, W trakcie, Zrobione, Wstrzymane) są kolumną w tabeli, a ekran startowy odpowiada na pytania kierownika: czy projekt jest na torze, co czeka na moją decyzję, co jest zablokowane, kto jest przeciążony, ile wydaliśmy.

## Uruchomienie

Strona (GitHub Pages) serwuje `index.html` razem z katalogami `css/` i `js/`, bez budowania. Lokalnie otwórz `dist/panel.html` w przeglądarce (dwuklik) albo `index.html` przez dowolny serwer statyczny. Dane zapisują się w przeglądarce (localStorage), więc każdy odwiedzający pracuje na własnej kopii danych przykładowych. Fonty (Inter i Space Grotesk) są zbundlowane lokalnie w `css/fonts.css`, więc `dist/panel.html` działa też offline, bez połączenia z Google Fonts.

## Kod QR do wejścia z telefonu

W menu bocznym (na komputerze) jest karta **„Otwórz na telefonie”** z kodem QR. Kliknięcie otwiera duży kod, pole z adresem i przycisk „Kopiuj adres”. Adres wybiera się automatycznie: własny adres strony (np. GitHub Pages), a gdy panel działa w ramce Claude albo z pliku, adres artefaktu lub strony publicznej. Szef może wpisać inny adres (np. link do panelu w Claude), a kod zmieni się u wszystkich osób. Kod jest tworzony w przeglądarce (bez zewnętrznych usług), a na telefonie karta jest ukryta, bo tam niepotrzebna.

## Widoki

| Widok | Co robi |
|---|---|
| **Przegląd** | Status projektu (na torze, zagrożony, opóźniony), etapy, wskaźniki, decyzje do podjęcia, sygnały ostrzegawcze, oś czasu planu 14–28.11, zadania wg statusu, obciążenie zespołu, terminy, ryzyka, budżet, spotkania |
| **Do decyzji** | Prośby zespołu o zatwierdzenie (zatwierdzam, wróć z uwagami, odrzucam) z historią oraz sygnały liczone automatycznie: zadania po terminie i wstrzymane, zagrożone terminy, brak właściciela lub terminu, ryzyka krytyczne, wskaźniki poniżej celu, ustalenia bez zadania |
| **Zadania** | Tabela z wyszukiwaniem i filtrami (okres: bieżące / zaplanowane / historia / wszystkie, faza projektu), grupowaniem (status, osoba, termin, miesiąc), zmianą statusu w wierszu, panelem szczegółów (opis, checklisty, komentarze, historia, powtarzanie) i przyciskiem „Zleć zadanie”. Zadanie cykliczne po zamknięciu samo tworzy kolejne wystąpienie |
| **Zespół** | Obciążenie każdej osoby, zadania po terminie, powiązane ryzyka, zlecanie zadań |
| **Harmonogram** | Kalendarz i agenda, spotkania z salą, kolizje sal i osób, rekomendacja uczestników z uzasadnieniem, ustalenia zamieniane w zadania |
| **Kadry i urlopy** | Fikcyjne dane kadrowe: saldo urlopu (przysługuje, wykorzystano, zaplanowano, oczekuje), wniosek urlopowy z wyliczaniem dni roboczych i kontrolą salda, tryb pracy (biuro, zdalnie, teren) ze schematem tygodnia, wyjątkami dla dni i polityką minimum 2 dni w biurze, wynagrodzenie (skład, netto orientacyjnie, widełki, benefity, paski wypłat do pobrania), umowa, dokumenty, cele i budżet szkoleniowy. Szef dodatkowo: wnioski do zatwierdzenia (z konfliktami terminów), kalendarz nieobecności zespołu, tabela kadrowa i koszty płac |
| **Dashboardy** | Kreator dashboardów: sześć gotowych szablonów (Przegląd Szefa, Zespół i obciążenie, Finanse projektu, Klienci i raporty, Kalendarz i spotkania, Mój dashboard) i własne zestawienia z 12 rodzajów widżetów (kafelki KPI, mierniki, słupki w czasie i w stosie, linie i obszary, rankingi, pierścienie, mapa proporcji, kalendarz cieplny, radar zespołu, obciążenie osób, macierz ryzyk, postęp zleceń). Filtry zakresu i osoby, 3 walidowane palety kolorów, edycja układu (przeciąganie i strzałki), podgląd na żywo w kreatorze, widok tabelaryczny każdego widżetu, tryb prezentacji. Osoba z zespołu widzi te same dashboardy z własnymi danymi |
| **Historia i plan** | Oś od stycznia 2026 do marca 2027 z fazami i kamieniami milowymi, aktywność miesiąc po miesiącu (zadania, spotkania, wydatki, część zaplanowana kreskowana), trend wskaźników i lista zaplanowanych zadań z oznaczeniem cykliczności; klik w fazę pokazuje jej zadania |
| **Ryzyka, Budżet, Karta wyników, Raport statusowy, PESTEL i SWOT, Plan działań, Karta projektu** | Moduły z dokumentu zespołu; wskaźniki, ocena ryzyka i macierz 5×5 przeliczają się na żywo. Karta projektu zawiera też **wymagania MVP** z priorytetem MoSCoW, kryteriami akceptacji i statusem zatwierdzenia (zatwierdza je Szef decyzją „Zakres MVP i kryteria odbioru” w widoku Do decyzji) |
| **Rekrutacja i talenty** (tylko Szef) | Lejek rekrutacyjny z konwersjami etapów, macierz talentów fikcyjnego zespołu (wyniki × potencjał, sukcesja, ryzyko odejścia), ocena 360° (samoocena / przełożony / zespół, luki i interpretacja) oraz interaktywny moduł HRM demo (Etap 7): baza kandydatów ATS z etapami, filtrem, wyszukiwaniem i blokadą bez zgody RODO, anonimowa ankieta 360° z progiem 3 odpowiedzi, e-teczki z kompletnością dokumentów, umowy i kadry-płace z danych Kadr oraz szablony wiadomości rekrutacyjnych do kopiowania; dane zapisują się w stanie panelu |
| **Analiza danych** (tylko Szef) | Określony zbiór w stylu Google Analytics (miesięczne sesje, użytkownicy, konwersje, koszt, 2026, dane demo), prognoza trendu regresją liniową liczoną na żywo (wykres SVG, R²), drzewo decyzyjne klasyfikujące kanały regułami, rekomendacja decyzji oparta na danych, eksport CSV pod Excela i notatka o Looker Studio (dawne Google Data Studio) |
| **Zarządzanie zmianą** (tylko Szef) | Model Kottera (8 kroków) jako tracker: opis, postęp, właściciel, komunikacja, ryzyko/opór i następny krok; plan komunikacji zmiany i implementacji w zespole; podgląd powiązanych decyzji i ryzyk z panelu bez duplikowania danych |

## Szefunio (czat)

Przycisk z buźką w prawym dolnym rogu (na telefonie po lewej) otwiera czat z asystentem **Szefuniem**. Rozumie polecenia po polsku i odpowiada wyłącznie na podstawie danych dostępnych danej osobie (Szef: całość, osoba z zespołu: swoje sprawy):

- **Pytania o dane:** „co jest po terminie?”, „zadania Tomasza”, „co mam jutro?”, „kiedy następny przegląd tygodniowy?”, „jak idzie projekt?”, „ile wydaliśmy?”, „kto jest najbardziej obciążony?”, „co czeka na moją decyzję?”, „wskaźniki”, „moje ryzyka”, nazwa klienta lub zadania.
- **Działania:** „dodaj zadanie: przygotować raport do piątku dla Ewy”, „zaplanuj spotkanie: przegląd ryzyk jutro o 14:30 z Natalią”, „zatwierdź Auchan” (z potwierdzeniem; odrzucenie wymaga uzasadnienia), „zbuduj dashboard finansowy”, „otwórz budżet”. Osoba z zespołu dodaje zadania tylko sobie, a decyzje, budżet i obciążenie zespołu zostają po stronie Szefa.
- **Pytania spoza poleceń** trafiają do Claude, gdy panel działa jako artefakt z włączoną funkcją „sample” (przy pierwszym pytaniu pojawia się prośba o zgodę). Odpowiedź opiera się na danych dostępnych rozmówcy; bez tej funkcji Szefunio podpowiada, o co można zapytać.

## Kadry i urlopy (dane fikcyjne)

Zakładka **Kadry i urlopy** w menu bocznym (grupa „Kadry”) zawiera wymyślone dane kadrowe sześciu osób (Szef i pięć osób zespołu): staż, umowa, saldo urlopu, historia wniosków, tryb pracy, wynagrodzenie i paski wypłat. Dane tworzą się przy pierwszym wejściu i zapisują razem z resztą panelu.

- **Osoba z zespołu** widzi tylko swoje dane: przegląd (saldo urlopu w pierścieniu, najbliższe nieobecności, mój tydzień, kto gdzie pracuje bez rodzaju nieobecności), urlopy (nowy wniosek z podglądem liczby dni i salda, anulowanie), tryb pracy (schemat tygodnia i zmiana pojedynczych dni), wynagrodzenie (skład, widełki, benefity, pobranie paska), umowę i rozwój.
- **Szef** dostaje ekran zespołu: wnioski do zatwierdzenia (z informacją o saldzie, nieobecnościach innych osób, spotkaniach i terminach zadań w tym czasie; odrzucenie wymaga uzasadnienia), oś nieobecności na 6 tygodni, tabelę kadrową z kartami osób (dane poufne) i koszty płac. Własne wnioski Szefa zatwierdzają się od razu. Liczba wniosków czekających pojawia się na menu, w „Do decyzji” i w kalendarzu (nieobecności zespołu, a u osoby z zespołu tylko jej własne).
- **Szefunio** zna kadry: „ile mam urlopu?”, „chcę urlop od 21 do 22 grudnia”, „kto dziś w biurze?”, „kiedy mam wypłatę?”, „jakie wnioski urlopowe czekają?”. Wynagrodzenia i salda innych osób zna tylko dla Szefa.
- Wyliczenia składek i podatku są uproszczone i tylko poglądowe. Wszystkie dane są wymyślone.

## Rekomendacja uczestników spotkania

Organizator (+5), zadania z obszarów wybranych jako temat (+2 za zadanie, maks. +4), zadania pasujące do słów z tytułu i agendy (maks. +2), zadania po terminie (+2), zadanie wstrzymane (+2), otwarte ustalenia z wcześniejszych spotkań (+2), kolizja z innym spotkaniem (−3). Rekomendowani: wynik ≥ 2 i brak kolizji. Skład zawsze zatwierdza organizator.

## Zapis danych

- **Lokalnie**: localStorage przeglądarki (tryb domyślny, klucze `mpz:*`).
- **Import z Excela**: Zadania → „Importuj z Excela” czyści nazwy z pliku (spacje, duplikaty), wykrywa zlecenia już obecne w panelu i tworzy zadania z checklistami.
- **Wspólnie**: po opublikowaniu jako artefakt Claude z włączoną bazą dane trafiają do wspólnej bazy, a zmiany widać na żywo u wszystkich osób z uprawnieniem edycji. Każda encja to osobny dokument, więc równoległe edycje różnych zadań nie nadpisują się.
- Eksport i import: „Dane i ustawienia” w lewym dolnym rogu.

## Logowanie, role i widok osoby

Panel zaczyna od ekranu logowania: wybierasz osobę („Szef” albo jedną z pięciu osób zespołu) i wpisujesz jej hasło. Hasło startowe jest słabe, znane tylko administratorowi panelu, po pierwszym logowaniu trzeba je zmienić w menu konta — przy logowaniu hasłem startowym panel sam otworzy okno zmiany hasła. Zalogowanie jest zapamiętywane w przeglądarce do momentu wylogowania (menu konta w lewym dolnym rogu).

Panel to prototyp — nie wolno wkładać do niego prawdziwych danych osobowych ani płac.

- **Konto:** zmiana własnego hasła (min. 8 znaków, wymaga starego), wylogowanie, a dla Szefa dodatkowo **podgląd widoku osoby**. Znajdziesz go na ekranie Zespół (przycisk „Zobacz widok osoby” na karcie każdej osoby), a nie w menu konta. To nie jest logowanie na konto pracownika: pokazuje panel tak, jak widzi go ta osoba, jest **tylko do odczytu** (zmiany są cofane, nic się nie zapisuje), nie przechodzi przez odświeżenie strony i jest oznaczony żółtym paskiem z przyciskiem „Zakończ podgląd”. Szef może też zresetować hasło osoby do hasła startowego na ekranie Zespół. Po 5 błędnych próbach logowanie dla tej osoby blokuje się na 30 s (licznik jest trwały i liczony osobno dla każdej osoby).
- **Szef** widzi cały projekt: przegląd, decyzje, wszystkie zadania, zespół, ryzyka, budżet, karty wyników i raporty. Tylko Szef zmienia „Dzień w panelu”, importuje i eksportuje dane i zatwierdza decyzje. Szef ma własne **zadania nadzorcze** (cotygodniowy przegląd obciążenia zespołu, kontrola jakości raportów, przegląd budżetu, oceny okresowe) i **rozmowy 1:1 z każdą osobą**, widoczne w kalendarzu i na ekranie Zespół.
- **Osoba z zespołu** widzi tylko swoje sprawy: „Mój przegląd” (zadania wg pilności, terminy, spotkania, prośby o decyzję, ryzyka), „Moje zadania” (bez zadań innych osób), „Mój harmonogram” (spotkania z jej udziałem, w tym rozmowy 1:1 z Szefem, i terminy jej zadań) i Kartę projektu. Cudze zadania się nie otwierają, a widoki Szefa przekierowują do przeglądu.
- W trybie wspólnym (artefakt Claude) konto Szefa jest dostępne tylko dla właściciela i redaktorów panelu.

Hasła są zapisywane w danych jako iterowany skrót SHA-256 (5000 iteracji) z solą, nigdy jawnie. To jednak **bramka dostępu dla prototypu, a nie pełne zabezpieczenie**: wszystkie dane są wspólne, wczytuje je przeglądarka każdego, kto ma dostęp do panelu (także skróty haseł), a słabe hasło startowe da się złamać metodą prób. Do prawdziwej ochrony potrzebne są logowanie po stronie serwera i osobne dane dla każdej osoby.

## Struktura

```
index.html        szkielet i kolejność skryptów
css/app.css       style (jasny motyw różowo-fioletowy)
js/util.js        narzędzia, daty, ikony
js/data.js        dane startowe z dokumentu i tablicy
js/store.js       stan, zapis lokalny i wspólny, selektory
js/ui.js          dymki, okna, powiadomienia, zdarzenia
js/tasks.js       tabela zadań, filtry, zlecanie zadania
js/settings.js    obszary (etykiety), archiwum, eksport, import
js/card.js        panel szczegółów zadania, decyzje szefa
js/planner.js     harmonogram, spotkania, rekomendacje
js/sim.js         symulacja dni pracy i aktywność
js/import.js      import zleceń z Excela / CSV
js/overview.js    ekran Przegląd
js/decisions.js   Do decyzji i sygnały ostrzegawcze
js/team.js        Zespół i Karta projektu
js/history.js     Historia i plan: oś roku, wykresy miesięczne, trend wskaźników
js/mine.js        Mój przegląd: widok osoby z zespołu (tylko własne sprawy)
js/auth.js        logowanie hasłem, konto, zmiana i reset hasła
js/dash-data.js   Dashboardy: źródła danych, zapytania, metryki
js/dash-charts.js Dashboardy: wykresy SVG/HTML i widok tabelaryczny
js/dash.js        Dashboardy: widok, kreator widżetów, szablony, prezentacja
js/szefunio.js    Szefunio: czat z asystentem
js/qr.js          generator kodu QR i karta „Otwórz na telefonie”
js/hr-data.js     Kadry: dane fikcyjne, saldo urlopu, wynagrodzenie
js/hr.js          Kadry i urlopy: widok osoby i zespołu
js/analysis.js    ryzyka, PESTEL, SWOT, karta wyników, raport, plan, budżet
js/rozwoj.js      Etapy 6–7: rekrutacja i talenty, moduł HRM demo (ATS, ankieta 360°, e-teczki), analiza danych, zmiana (Kotter)
js/app.js         start, menu boczne, nawigacja
streamlit/        prototyp dashboardu Streamlit (Python, pandas, scikit-learn) na tym samym zbiorze demo
tools/build.py    buduje dist/panel.html i dist/artifact.html
tools/test.js     testy jednostkowe w czystym Node (bez frameworka)
docs/ARCHITEKTURA.md  rejestr decyzji architektonicznych
```

Po zmianach w `css/` lub `js/` uruchom `python3 tools/build.py`.

## Testy

Testy jednostkowe są w `tools/test.js` (czysty Node, bez frameworka) i obejmują: daty zadań cyklicznych (`recurNext`, `spawnNext`, w tym rok przestępny i cofnięcie ukończenia), zapytania dashboardów (`dashQuery`, w tym zadania bez terminu, metryki i blokada wydatków dla osoby z zespołu), `dueState`, `riskLevel`, `dInRange`, `monthsBetween` i `monthBuckets`, walidację importu (`importJSON`) i round-trip import → eksport, hasła (iterowane hashowanie 5000x, rekordy legacy, hasło domyślne, lockout po 5 błędach, zmiana hasła `pwSave`), decyzję MVP `c_mvp` (zatwierdzenie / odrzucenie / zwrot z uwagami), załączniki (oznaczenie „brak pliku”, link z adresem), symulację dni (`simGoTo`, `simRestoreMeetings`, idempotencja `simSay` / `simExpense` / `simMeeting`) oraz bezpieczeństwo (eksport bez haseł, odrzucanie złej wersji i nie-JSON, usuwanie `__proto__`/`constructor`, escapowanie XSS w `esc`, `avatar`, `labelBar` i `rich`), a także dane Etapu 4 (wymagania MVP, karta decyzji `c_mvp`, karty `c_e1`/`c_e2` na liście „Zrobione”) Etap 6 (`rozRegresja`/`rozPrognoza`, konwersja lejka, średnie oceny 360°, reguły drzewa decyzyjnego, eksport CSV, dane Kottera i talentów, renderowanie trzech nowych widoków bez przeglądarki) oraz Etap 7 HRM (liczniki etapów ATS, przesuwanie kandydatów i blokada RODO, agregacja anonimowej ankiety 360° z progiem, kompletność e-teczki, szablony wiadomości, escapowanie XSS nazwiska kandydata, eksport/import danych HRM bez haseł, leniwa inicjalizacja `S.meta.hrm`).

```sh
node tools/test.js              # same testy, kod 0 = wszystko przeszło
python3 tools/build.py --check  # sprawdza świeżość dist i uruchamia testy
```

Testy nie obejmują renderowania w przeglądarce (focus trap, fonty, modale) — to wymaga sprawdzenia na żywo.

## Prototyp Streamlit (dashboard w Pythonie)

W folderze `streamlit/` leży osobna aplikacja web: **Streamlit + pandas + scikit-learn** na tym samym zbiorze demo co widok Analiza danych (`streamlit/dane.csv`, 48 wierszy: 12 miesięcy × 4 kanały). Pokazuje KPI z filtrami, trend sesji z prognozą regresją liniową oraz drzewo decyzyjne `DecisionTreeClassifier` (dokładność, reguły, ważność cech).

```sh
cd streamlit
pip install -r requirements.txt
streamlit run app.py
```

Prototyp jest lokalny i niewdrożony: bez publicznego adresu, logowania i bazy danych; dane czyta z CSV. Szczegóły: `streamlit/README.md`.

## Ograniczenia prototypu

Brak logowania i uprawnień na poziomie danych, załączniki bez dołączonego pliku są oznaczone jako „brak pliku” (prawdziwych plików `.docx`/`.xlsx`/`.svg` nie ma w repo), brak integracji z kalendarzami i powiadomień. Dane są fikcyjne i służą pokazaniu możliwości systemu. Widoki Etapów 6–7 działają na danych demo: moduł HRM zapisuje kandydatów, anonimowe odpowiedzi 360° i e-teczki w stanie panelu, ale nie ma prawdziwej integracji z systemem HRM/ATS, serwerowej anonimowości, e-podpisów ani wysyłki poczty; tak samo nie ma połączenia z Google Analytics ani Looker Studio, a prototyp Streamlit nie jest wdrożony.

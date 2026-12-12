# Dashboard menadżerski — prototyp Streamlit (Etap 6)

Aplikacja web w Pythonie wizualizująca określony zbiór danych w stylu
Google Analytics: miesięczne sesje, użytkownicy, konwersje i koszt
wg kanałów (2026). Ten sam zbiór pokazuje panel w widoku
**Analiza danych**; tutaj dodatkowo działa uczenie maszynowe.

## Co robi

- **KPI i filtry** — kanały i zakres miesięcy (pasek boczny).
- **Trend i prognoza** — regresja liniowa (`LinearRegression`)
  na miesięcznych sesjach, prognoza na kolejne 3 miesiące, R².
- **Kanały** — tabela jakości ruchu i wykres współczynnika konwersji.
- **Drzewo decyzyjne** — `DecisionTreeClassifier` (scikit-learn,
  głębokość 3) klasyfikujący wysoką konwersję (≥ 4,5%), z dokładnością
  na zbiorze testowym, regułami drzewa (`export_text`) i ważnością cech.

## Dane

`dane.csv` — własna struktura danych prototypu: 48 wierszy
(12 miesięcy 2026 × 4 kanały: Organiczne, Płatne, Bezpośrednie,
Polecenia), kolumny `miesiac, kanal, sesje, uzytkownicy, konwersje,
wsp_konwersji, koszt_pln, wysoka_konwersja`.

**Dane są fikcyjne (demo)** — wygenerowane na potrzeby projektu,
nie pochodzą z prawdziwego Google Analytics.

## Uruchomienie

```sh
cd streamlit
pip install -r requirements.txt
streamlit run app.py
```

Wymagania: Python 3.10+, pakiety z `requirements.txt`
(streamlit, pandas, scikit-learn).

## Uczciwe granice

- Prototyp **lokalny, niewdrożony** — nie ma publicznego adresu,
  logowania ani bazy danych; dane czyta z pliku CSV.
- Brak integracji z prawdziwym Google Analytics / Looker Studio —
  wymaga konta, uprawnień i kluczy API.
- Zbiór demo ma 48 wierszy, więc dokładność drzewa jest poglądowa.

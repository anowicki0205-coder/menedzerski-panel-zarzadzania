"""Dashboard menadżerski (prototyp Streamlit) — Etap 6.

Wizualizuje określony zbiór danych w stylu Google Analytics
(streamlit/dane.csv: 12 miesięcy 2026 × 4 kanały, dane demo):
KPI, trend sesji z prognozą regresją liniową oraz drzewo decyzyjne
scikit-learn (DecisionTreeClassifier) klasyfikujące wysoką konwersję.

Uruchomienie lokalne:
    pip install -r requirements.txt
    streamlit run app.py

Prototyp lokalny, niewdrożony. Dane są fikcyjne (demo), spójne ze
zbiorem pokazywanym w panelu w widoku „Analiza danych”.
"""
from pathlib import Path

import pandas as pd
import streamlit as st
from sklearn.linear_model import LinearRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier, export_text

DANE = Path(__file__).with_name("dane.csv")


@st.cache_data
def wczytaj_dane() -> pd.DataFrame:
    df = pd.read_csv(DANE, parse_dates=["miesiac"])
    df["koszt_na_konwersje"] = df["koszt_pln"] / df["konwersje"].replace(0, pd.NA)
    df["koszt_na_konwersje"] = df["koszt_na_konwersje"].fillna(0)
    return df


def main() -> None:
    st.set_page_config(page_title="Dashboard menadżerski (demo)", layout="wide")
    st.title("Dashboard menadżerski — analiza danych (demo)")
    st.caption(
        "Zbiór w stylu Google Analytics: miesięczne sesje i konwersje wg kanałów, "
        "2026. Dane fikcyjne, prototyp lokalny (Streamlit + pandas + scikit-learn)."
    )

    df = wczytaj_dane()

    # ---------- filtry ----------
    kanaly = sorted(df["kanal"].unique())
    wybrane = st.sidebar.multiselect("Kanały", kanaly, default=kanaly)
    miesiace = st.sidebar.slider(
        "Zakres miesięcy (numer miesiąca 2026)", 1, 12, (1, 12)
    )
    widok = df[
        df["kanal"].isin(wybrane)
        & (df["miesiac"].dt.month >= miesiace[0])
        & (df["miesiac"].dt.month <= miesiace[1])
    ]
    if widok.empty:
        st.warning("Brak danych dla wybranych filtrów.")
        return

    # ---------- KPI ----------
    sesje = int(widok["sesje"].sum())
    konwersje = int(widok["konwersje"].sum())
    koszt = int(widok["koszt_pln"].sum())
    wsp = konwersje / sesje if sesje else 0
    k1, k2, k3, k4 = st.columns(4)
    k1.metric("Sesje", f"{sesje:,}".replace(",", " "))
    k2.metric("Konwersje", f"{konwersje:,}".replace(",", " "))
    k3.metric("Wsp. konwersji", f"{wsp:.2%}".replace(".", ","))
    k4.metric("Koszt / konwersja", f"{(koszt / konwersje if konwersje else 0):.2f} zł")

    # ---------- trend i prognoza (regresja liniowa) ----------
    st.subheader("Trend sesji i prognoza (regresja liniowa)")
    mies = (
        widok.groupby("miesiac", as_index=False)[["sesje", "konwersje"]]
        .sum()
        .sort_values("miesiac")
    )
    mies["t"] = range(len(mies))
    model = LinearRegression().fit(mies[["t"]], mies["sesje"])
    r2 = model.score(mies[["t"]], mies["sesje"])
    przyszle = pd.DataFrame(
        {
            "miesiac": pd.date_range(
                mies["miesiac"].max() + pd.offsets.MonthBegin(1), periods=3, freq="MS"
            ),
            "t": range(len(mies), len(mies) + 3),
        }
    )
    przyszle["sesje_prognoza"] = model.predict(przyszle[["t"]]).round().astype(int)
    wykres = mies.set_index("miesiac")[["sesje"]].join(
        przyszle.set_index("miesiac")[["sesje_prognoza"]], how="outer"
    )
    st.line_chart(wykres)
    st.write(
        f"Trend: **+{model.coef_[0]:.0f} sesji/miesiąc**, R² = {r2:.2f}. "
        "Prognoza na kolejne 3 miesiące: "
        + ", ".join(
            f"{d:%Y-%m}: {v:,}".replace(",", " ")
            for d, v in zip(przyszle["miesiac"], przyszle["sesje_prognoza"])
        )
        + ". Regresja zakłada kontynuację trendu — nie widzi sezonowości ani kampanii."
    )

    # ---------- kanały ----------
    st.subheader("Kanały: jakość ruchu")
    kan = (
        widok.groupby("kanal", as_index=False)[
            ["sesje", "uzytkownicy", "konwersje", "koszt_pln"]
        ]
        .sum()
        .sort_values("sesje", ascending=False)
    )
    kan["wsp_konwersji"] = kan["konwersje"] / kan["sesje"]
    kan["koszt_na_konwersje"] = kan["koszt_pln"] / kan["konwersje"]
    st.dataframe(kan, use_container_width=True)
    st.bar_chart(kan.set_index("kanal")["wsp_konwersji"])

    # ---------- drzewo decyzyjne ----------
    st.subheader("Drzewo decyzyjne: kiedy konwersja jest wysoka?")
    st.write(
        "Cel: `wysoka_konwersja` (wsp. konwersji ≥ 4,5%). "
        "Cechy: sesje, użytkownicy, koszt i koszt na konwersję. "
        "Model: DecisionTreeClassifier (scikit-learn), podział 75/25."
    )
    cechy = ["sesje", "uzytkownicy", "koszt_pln", "koszt_na_konwersje"]
    x = df[cechy]
    y = df["wysoka_konwersja"]
    x_tr, x_te, y_tr, y_te = train_test_split(
        x, y, test_size=0.25, random_state=42, stratify=y
    )
    drzewo = DecisionTreeClassifier(max_depth=3, random_state=42)
    drzewo.fit(x_tr, y_tr)
    dokladnosc = accuracy_score(y_te, drzewo.predict(x_te))
    st.metric("Dokładność na zbiorze testowym", f"{dokladnosc:.0%}")
    st.code(export_text(drzewo, feature_names=cechy), language="text")
    waznosc = pd.DataFrame(
        {"cecha": cechy, "waznosc": drzewo.feature_importances_}
    ).sort_values("waznosc", ascending=False)
    st.bar_chart(waznosc.set_index("cecha"))
    st.caption(
        "Uwaga: zbiór demo ma tylko 48 wierszy, więc dokładność jest poglądowa. "
        "Na prawdziwych danych GA drzewo trzeba walidować na kolejnych miesiącach."
    )

    with st.expander("Surowe dane (dane.csv)"):
        st.dataframe(widok, use_container_width=True)


if __name__ == "__main__":
    main()

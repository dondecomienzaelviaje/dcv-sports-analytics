import io
from pathlib import Path

import pandas as pd
import requests

BASE = "https://www.football-data.co.uk/mmz4281"
LEAGUES = {
    "E0": "Premier League",
    "SP1": "La Liga",
    "I1": "Serie A",
    "D1": "Bundesliga",
    "F1": "Ligue 1",
}
SEASONS = ["2223", "2324", "2425", "2526", "2627"]
OUT = Path(__file__).parent / "footballdata"
OUT.mkdir(exist_ok=True)

rows = []
for code, name in LEAGUES.items():
    for s in SEASONS:
        url = f"{BASE}/{s}/{code}.csv"
        try:
            r = requests.get(url, timeout=60)
        except requests.RequestException as e:
            rows.append({"liga": name, "temporada": s, "estado": f"error de red: {e.__class__.__name__}"})
            continue
        if r.status_code != 200:
            rows.append({"liga": name, "temporada": s, "estado": f"HTTP {r.status_code}"})
            continue

        df = pd.read_csv(io.BytesIO(r.content), encoding="latin-1", on_bad_lines="skip")
        df = df.dropna(subset=["HomeTeam", "AwayTeam"])
        dates = pd.to_datetime(df["Date"], dayfirst=True, errors="coerce")
        played = df["FTHG"].notna() if "FTHG" in df.columns else pd.Series(False, index=df.index)
        df.to_csv(OUT / f"{code}_{s}.csv", index=False)

        rows.append(
            {
                "liga": name,
                "temporada": s,
                "estado": "OK",
                "partidos": int(played.sum()),
                "ultima_fecha": dates.max().date().isoformat() if dates.notna().any() else "-",
                "cuotas_bet365": all(c in df.columns for c in ["B365H", "B365D", "B365A"]),
                "cuotas_cierre": all(c in df.columns for c in ["B365CH", "B365CD", "B365CA"]),
            }
        )

pd.set_option("display.width", 200)
print(pd.DataFrame(rows).to_string(index=False))
print(f"\nArchivos guardados en: {OUT}")
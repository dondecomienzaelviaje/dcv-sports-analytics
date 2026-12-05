from pathlib import Path

import numpy as np
import pandas as pd

D = Path(__file__).parent / "hfdata"
OURS = {
    39: "Premier League",
    140: "La Liga",
    135: "Serie A",
    78: "Bundesliga",
    61: "Ligue 1",
    2: "Champions League",
    239: "Primera A (Colombia)",
}

fx = pd.read_parquet(D / "fixtures.parquet")
lg = pd.read_parquet(D / "leagues.parquet")
od = pd.read_parquet(D / "odds.parquet")

lg = lg[lg["api_football_id"].isin(OURS.keys())][["id", "api_football_id"]]
lg = lg.rename(columns={"id": "league_internal", "api_football_id": "league_api_id"})
fx = fx.merge(lg, left_on="league_id", right_on="league_internal", how="inner")
fx["liga"] = fx["league_api_id"].map(OURS)
fx["date_utc"] = pd.to_datetime(fx["date_utc"])
fx["played"] = fx["is_played"] & (fx["status_norm"] == "FT")

# Temporada: Colombia usa el año calendario; las demás van de julio a junio.
is_col = fx["league_api_id"] == 239
fx["temporada"] = np.where(
    is_col,
    fx["date_utc"].dt.year,
    np.where(fx["date_utc"].dt.month >= 7, fx["date_utc"].dt.year, fx["date_utc"].dt.year - 1),
)

book = od["bookmaker"].astype(str).str.lower()
od["pinnacle"] = book.eq("pinnacle")
od["bet365"] = book.eq("bet365")
flags = od.groupby("fixture_id").agg(pinnacle=("pinnacle", "max"), bet365=("bet365", "max"))
flags["con_cuotas"] = True
fx = fx.merge(flags, left_on="id", right_index=True, how="left")
for c in ["con_cuotas", "pinnacle", "bet365"]:
    fx[c] = fx[c].fillna(False).astype(bool)

p = fx[fx["played"] & (fx["temporada"] >= 2022)]
tab = p.groupby(["liga", "temporada"]).agg(
    partidos=("id", "count"),
    ultima_fecha=("date_utc", "max"),
    con_cuotas=("con_cuotas", "sum"),
    con_pinnacle=("pinnacle", "sum"),
    con_bet365=("bet365", "sum"),
)
tab["ultima_fecha"] = tab["ultima_fecha"].dt.date
pd.set_option("display.width", 200)
print("Partidos terminados por liga y temporada:\n")
print(tab.to_string())

print("\nCasas y fuentes de cuotas (todo el dataset):")
print(od.groupby(["bookmaker", "source"]).size().sort_values(ascending=False).head(12).to_string())

pin = od[od["pinnacle"]].merge(fx[["id", "date_utc"]], left_on="fixture_id", right_on="id")
if len(pin):
    hrs = (pin["date_utc"] - pd.to_datetime(pin["known_at"])).dt.total_seconds() / 3600
    q = hrs.quantile([0.1, 0.5, 0.9]).round(1).tolist()
    print(f"\nPinnacle (nuestras ligas): horas entre la cuota y el inicio del partido")
    print(f"  p10={q[0]}  mediana={q[1]}  p90={q[2]}   (valores negativos = cuota posterior al inicio)")
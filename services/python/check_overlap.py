from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).parent
D = HERE / "hfdata"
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
fx["tiene_api_id"] = fx["api_football_id"].notna()
is_col = fx["league_api_id"] == 239
fx["temporada"] = np.where(
    is_col,
    fx["date_utc"].dt.year,
    np.where(fx["date_utc"].dt.month >= 7, fx["date_utc"].dt.year, fx["date_utc"].dt.year - 1),
)

pin_ids = set(od.loc[od["bookmaker"].astype(str).str.lower().eq("pinnacle"), "fixture_id"])
fx["pinnacle"] = fx["id"].isin(pin_ids)

pd.set_option("display.width", 200)

# Tabla 1: dentro del dataset, ¿las cuotas están en partidos con id de API-Football?
p = fx[fx["played"] & (fx["temporada"] >= 2024)]
t1 = p.groupby(["liga", "temporada", "tiene_api_id"]).agg(
    partidos=("id", "count"), con_pinnacle=("pinnacle", "sum")
)
print("1) Dataset: partidos terminados con y sin id de API-Football\n")
print(t1.to_string())

# Tabla 2: nuestros partidos (los de Supabase) cruzados con el dataset por id.
ours = pd.read_csv(HERE / "matches.csv")
dfx = fx[fx["tiene_api_id"]].copy()
dfx["api_id"] = dfx["api_football_id"].astype("int64")
dfx = dfx.drop_duplicates("api_id")
m = ours.merge(dfx[["api_id", "pinnacle"]], left_on="id", right_on="api_id", how="left")
m["en_dataset"] = m["api_id"].notna()
m["pinnacle"] = m["pinnacle"].fillna(False).astype(bool)
t2 = m.groupby(["league_id", "season"]).agg(
    nuestros=("id", "count"), en_dataset=("en_dataset", "sum"), con_pinnacle=("pinnacle", "sum")
)
t2.index = pd.MultiIndex.from_tuples(
    [(OURS.get(a, a), b) for a, b in t2.index], names=["liga", "temporada"]
)
print("\n2) Nuestros partidos (los 7.344 de Supabase) y cuántos tienen cuota de Pinnacle\n")
print(t2.to_string())
from pathlib import Path

import numpy as np
import pandas as pd

from model import PoissonModel

D = Path(__file__).parent / "hfdata"
LEAGUES = {39: "Premier League", 140: "La Liga", 135: "Serie A", 78: "Bundesliga", 61: "Ligue 1"}
TEST_SEASONS = [2024, 2025]
MIN_TRAIN = 200

fx = pd.read_parquet(D / "fixtures.parquet")
lg = pd.read_parquet(D / "leagues.parquet")
od = pd.read_parquet(D / "odds.parquet")

lg = lg[lg["api_football_id"].isin(LEAGUES.keys())][["id", "api_football_id"]]
lg = lg.rename(columns={"id": "league_internal", "api_football_id": "league_api_id"})
fx = fx.merge(lg, left_on="league_id", right_on="league_internal", how="inner")
fx = fx[fx["is_played"] & (fx["status_norm"] == "FT") & fx["api_football_id"].notna()].copy()
fx["kickoff"] = pd.to_datetime(fx["date_utc"])
fx["season"] = np.where(fx["kickoff"].dt.month >= 7, fx["kickoff"].dt.year, fx["kickoff"].dt.year - 1)
fx = fx.rename(columns={"goals_home": "home_goals", "goals_away": "away_goals"})
fx["home_goals"] = fx["home_goals"].astype(int)
fx["away_goals"] = fx["away_goals"].astype(int)
fx = fx[fx["season"] >= 2022].drop_duplicates("api_football_id")
fx["y"] = np.where(
    fx["home_goals"] > fx["away_goals"], 0, np.where(fx["home_goals"] == fx["away_goals"], 1, 2)
)

# Cuota de cierre de Pinnacle (la última registrada por partido).
pin = od[od["bookmaker"].astype(str).str.lower().eq("pinnacle")].copy()
pin["known_at"] = pd.to_datetime(pin["known_at"])
pin = pin.sort_values("known_at").drop_duplicates("fixture_id", keep="last")
pin = pin.dropna(subset=["home_win", "draw", "away_win"])
pin = pin[(pin[["home_win", "draw", "away_win"]] > 1).all(axis=1)]
fx = fx.merge(
    pin[["fixture_id", "home_win", "draw", "away_win"]],
    left_on="id", right_on="fixture_id", how="left",
)
inv = 1.0 / fx[["home_win", "draw", "away_win"]].to_numpy(dtype=float)
mk = inv / inv.sum(axis=1, keepdims=True)  # probabilidades sin el margen de la casa
fx[["m_h", "m_d", "m_a"]] = mk
fx = fx.sort_values("kickoff").reset_index(drop=True)

rows, skipped = [], 0
for lid, name in LEAGUES.items():
    league = fx[fx["league_api_id"] == lid]
    test = league[league["season"].isin(TEST_SEASONS)].copy()
    test["block"] = test["kickoff"].dt.strftime("%Y-%m")
    for _, block in test.groupby("block"):
        start = block["kickoff"].min().normalize()
        train = league[league["kickoff"] < start]
        if len(train) < MIN_TRAIN:
            continue
        model = PoissonModel().fit(train, ref_date=start)
        base = np.bincount(train["y"], minlength=3) / len(train)
        for r in block.itertuples():
            p = model.predict_proba(r.home_team_id, r.away_team_id)
            if p is None:
                skipped += 1
                continue
            rows.append(
                {
                    "liga": name,
                    "temporada": int(r.season),
                    "y": int(r.y),
                    "p": p,
                    "base": base,
                    "m": np.array([r.m_h, r.m_d, r.m_a]),
                }
            )

res = pd.DataFrame(rows)
total = len(res)
res = res[res["m"].apply(lambda v: not np.isnan(v).any())].reset_index(drop=True)
print(f"Predicciones del modelo: {total}. Con cuota de Pinnacle: {len(res)}.")
print(f"Partidos saltados por equipos que el modelo no conocía: {skipped}\n")


def brier(P, y):
    return ((P - np.eye(3)[y]) ** 2).sum(axis=1)


def logloss(P, y):
    return -np.log(np.clip(P[np.arange(len(y)), y], 1e-12, None))


def summarize(sub):
    y = sub["y"].to_numpy()
    Pm = np.vstack(sub["p"].to_numpy())
    Pk = np.vstack(sub["m"].to_numpy())
    Pb = np.vstack(sub["base"].to_numpy())
    d = logloss(Pm, y) - logloss(Pk, y)
    se = d.std(ddof=1) / np.sqrt(len(d))
    return {
        "partidos": len(sub),
        "brier_modelo": round(brier(Pm, y).mean(), 4),
        "brier_mercado": round(brier(Pk, y).mean(), 4),
        "brier_base": round(brier(Pb, y).mean(), 4),
        "ll_modelo": round(logloss(Pm, y).mean(), 4),
        "ll_mercado": round(logloss(Pk, y).mean(), 4),
        "ll_base": round(logloss(Pb, y).mean(), 4),
        "dif_ll(modelo-mercado)": round(d.mean(), 4),
        "+-95%": round(1.96 * se, 4),
    }


pd.set_option("display.width", 220)
by_league = {k: summarize(g) for k, g in res.groupby("liga")}
by_league["TODAS"] = summarize(res)
print("Por liga (2024 y 2025 juntas):\n")
print(pd.DataFrame(by_league).T.to_string())

by_season = {str(k): summarize(g) for k, g in res.groupby("temporada")}
print("\nPor temporada (todas las ligas):\n")
print(pd.DataFrame(by_season).T.to_string())
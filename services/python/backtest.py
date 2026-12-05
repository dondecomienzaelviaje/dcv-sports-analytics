from pathlib import Path

import numpy as np
import pandas as pd

from model import PoissonModel

# Se excluye la Champions League por ahora: mezcla equipos de muchas ligas
# y tiene pocos partidos por equipo, así que necesita otro tratamiento.
LEAGUES = {
    39: "Premier League",
    140: "La Liga",
    135: "Serie A",
    78: "Bundesliga",
    61: "Ligue 1",
    239: "Primera A (Colombia)",
}
TEST_SEASONS = [2025, 2026]
MIN_TRAIN = 200

df = pd.read_csv(Path(__file__).parent / "matches.csv")
df["kickoff"] = pd.to_datetime(df["kickoff"], utc=True)
df = df.sort_values("kickoff").reset_index(drop=True)
df["y"] = np.where(
    df["home_goals"] > df["away_goals"], 0, np.where(df["home_goals"] == df["away_goals"], 1, 2)
)

rows = []
skipped = 0
for lid, name in LEAGUES.items():
    league = df[df["league_id"] == lid]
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
                {"liga": name, "y": r.y, "p": p, "base": base}
            )

res = pd.DataFrame(rows)
if res.empty:
    raise SystemExit("No se generaron predicciones. Revisa matches.csv.")


def metrics(P, y):
    onehot = np.eye(3)[y]
    brier = ((P - onehot) ** 2).sum(axis=1).mean()
    logloss = -np.log(np.clip(P[np.arange(len(y)), y], 1e-12, None)).mean()
    acc = (P.argmax(axis=1) == y).mean()
    return brier, logloss, acc


def summarize(sub):
    y = sub["y"].to_numpy()
    P = np.vstack(sub["p"].to_numpy())
    B = np.vstack(sub["base"].to_numpy())
    mb, ml, ma = metrics(P, y)
    bb, bl, ba = metrics(B, y)
    return {
        "partidos": len(sub),
        "brier_modelo": round(mb, 4),
        "brier_base": round(bb, 4),
        "mejora_brier_%": round((1 - mb / bb) * 100, 2),
        "logloss_modelo": round(ml, 4),
        "logloss_base": round(bl, 4),
        "acierto_modelo_%": round(ma * 100, 1),
        "acierto_base_%": round(ba * 100, 1),
    }


table = pd.DataFrame(
    {liga: summarize(g) for liga, g in res.groupby("liga")} | {"TODAS": summarize(res)}
).T
pd.set_option("display.width", 200)
print(f"Predicciones: {len(res)} (equipos que el modelo no conocía y se saltaron: {skipped})\n")
print(table.to_string())

# Calibración: cuando el modelo dice X%, ¿cuántas veces ocurre de verdad?
P = np.vstack(res["p"].to_numpy()).ravel()
O = np.eye(3)[res["y"].to_numpy()].ravel()
bins = pd.cut(P, bins=np.linspace(0, 1, 11), include_lowest=True)
cal = (
    pd.DataFrame({"bin": bins, "pred": P, "real": O})
    .groupby("bin", observed=True)
    .agg(n=("pred", "size"), prob_media=("pred", "mean"), frecuencia_real=("real", "mean"))
    .round(3)
)
print("\nCalibración (todas las ligas y los tres resultados juntos):")
print(cal.to_string())
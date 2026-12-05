from pathlib import Path

import pandas as pd

HERE = Path(__file__).parent
D = HERE / "hfdata"

fx = pd.read_parquet(D / "fixtures.parquet")
lg = pd.read_parquet(D / "leagues.parquet")
tm = pd.read_parquet(D / "teams.parquet")
od = pd.read_parquet(D / "odds.parquet")

col_ids = lg.loc[lg["api_football_id"] == 239, "id"].tolist()
print("Ligas internas con api_football_id = 239:", col_ids)

fx = fx[fx["league_id"].isin(col_ids)].copy()
fx["date_utc"] = pd.to_datetime(fx["date_utc"])
fx = fx[fx["is_played"] & (fx["status_norm"] == "FT")]
pin_ids = set(od.loc[od["bookmaker"].astype(str).str.lower().eq("pinnacle"), "fixture_id"])
fx["pinnacle"] = fx["id"].isin(pin_ids)

names = tm.set_index("id")["name"]
api_of = tm.set_index("id")["api_football_id"]
fx["home"] = fx["home_team_id"].map(names)
fx["away"] = fx["away_team_id"].map(names)
fx["home_api_id"] = fx["home_team_id"].map(api_of)

sin_api = fx[fx["api_football_id"].isna()]
con_api = fx[fx["api_football_id"].notna()]

pd.set_option("display.width", 220)
cols = ["date_utc", "home", "away", "goals_home", "goals_away", "home_api_id", "pinnacle"]

print(f"\nPartidos colombianos terminados en el dataset: {len(fx)}")
print(f"  con id de API-Football: {len(con_api)} (con Pinnacle: {int(con_api['pinnacle'].sum())})")
print(f"  sin id de API-Football: {len(sin_api)} (con Pinnacle: {int(sin_api['pinnacle'].sum())})")

y24 = lambda d: d[d["date_utc"].dt.year == 2024].sort_values("date_utc")
print("\nEjemplos SIN id de API-Football y con Pinnacle (2024):")
print(y24(sin_api[sin_api["pinnacle"]])[cols].head(8).to_string(index=False))
print("\nEjemplos CON id de API-Football (2024):")
print(y24(con_api)[cols].head(8).to_string(index=False))

n_sin = sorted(set(sin_api["home"].dropna()) | set(sin_api["away"].dropna()))
n_con = sorted(set(con_api["home"].dropna()) | set(con_api["away"].dropna()))
print(f"\nEquipos en el grupo SIN id ({len(n_sin)}):", n_sin)
print(f"\nEquipos en el grupo CON id ({len(n_con)}):", n_con)
print("\nEquipos que están solo en SIN id:", sorted(set(n_sin) - set(n_con)))

ours = pd.read_csv(HERE / "matches.csv")
ours = ours[ours["league_id"] == 239]
n_ours = sorted(set(ours["home"].dropna()) | set(ours["away"].dropna()))
print(f"\nEquipos en tus partidos de Supabase ({len(n_ours)}):", n_ours)
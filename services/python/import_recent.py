import json
import os
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env.local")
D = Path(__file__).parent / "hfdata"

URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
KEY = (os.getenv("SUPABASE_SERVICE_ROLE_KEY") or "").strip().strip('"')
APPLY = "--apply" in sys.argv
if not URL or not KEY:
    sys.exit("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local")

H = {"apikey": KEY, "Content-Type": "application/json"}
if KEY.startswith("eyJ"):
    H["Authorization"] = f"Bearer {KEY}"

OURS = {
    39: "Premier League",
    140: "La Liga",
    135: "Serie A",
    78: "Bundesliga",
    61: "Ligue 1",
    2: "Champions League",
    239: "Primera A (Colombia)",
}
FROM_SEASON = 2025

fx = pd.read_parquet(D / "fixtures.parquet")
lg = pd.read_parquet(D / "leagues.parquet")
tm = pd.read_parquet(D / "teams.parquet")

lg = lg[lg["api_football_id"].isin(OURS.keys())][["id", "api_football_id"]]
lg = lg.rename(columns={"id": "league_internal", "api_football_id": "league_api_id"})
fx = fx.merge(lg, left_on="league_id", right_on="league_internal", how="inner")
fx = fx[
    fx["is_played"]
    & fx["goals_home"].notna()
    & fx["goals_away"].notna()
    & fx["api_football_id"].notna()
].copy()
fx["kickoff"] = pd.to_datetime(fx["date_utc"])
is_col = fx["league_api_id"] == 239
fx["season"] = np.where(
    is_col,
    fx["kickoff"].dt.year,
    np.where(fx["kickoff"].dt.month >= 7, fx["kickoff"].dt.year, fx["kickoff"].dt.year - 1),
)
fx = fx[fx["season"] >= FROM_SEASON].drop_duplicates("api_football_id")

t = tm[["id", "name", "api_football_id"]]
home = t.rename(columns={"id": "home_team_id", "name": "home_name", "api_football_id": "home_api"})
away = t.rename(columns={"id": "away_team_id", "name": "away_name", "api_football_id": "away_api"})
fx = fx.merge(home, on="home_team_id", how="left").merge(away, on="away_team_id", how="left")
sin_equipo = fx["home_api"].isna() | fx["away_api"].isna()
print(f"Partidos descartados por equipos sin id de API-Football: {int(sin_equipo.sum())}")
fx = fx[~sin_equipo].copy()


def existing_ids(table):
    ids = []
    start = 0
    while True:
        r = requests.get(
            f"{URL}/rest/v1/{table}",
            headers={**H, "Range": f"{start}-{start + 999}"},
            params={"select": "id"},
            timeout=60,
        )
        if r.status_code not in (200, 206):
            sys.exit(f"Error {r.status_code} leyendo {table}: {r.text[:300]}")
        batch = r.json()
        ids += [b["id"] for b in batch]
        if len(batch) < 1000:
            return set(ids)
        start += 1000


have_matches = existing_ids("matches")
have_teams = existing_ids("teams")

fx["fid"] = fx["api_football_id"].astype("int64")
fx = fx[~fx["fid"].isin(have_matches)].copy()

team_rows = {}
for r in fx.itertuples():
    for tid, name in ((int(r.home_api), r.home_name), (int(r.away_api), r.away_name)):
        if tid not in have_teams:
            team_rows[tid] = {"id": tid, "name": str(name), "logo": None}

match_rows = [
    {
        "id": int(r.fid),
        "league_id": int(r.league_api_id),
        "season": int(r.season),
        "round": None,
        "kickoff": r.kickoff.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "status": str(r.status_norm),
        "home_team_id": int(r.home_api),
        "away_team_id": int(r.away_api),
        "home_goals": int(r.goals_home),
        "away_goals": int(r.goals_away),
    }
    for r in fx.itertuples()
]

pd.set_option("display.width", 200)
fx["liga"] = fx["league_api_id"].map(OURS)
print("\nPartidos NUEVOS por liga y temporada:\n")
print(fx.groupby(["liga", "season"]).agg(partidos=("fid", "count"), ultima=("kickoff", "max")).to_string())
print(f"\nEquipos nuevos: {len(team_rows)}")
print("Ejemplos de equipos nuevos:", [v["name"] for v in list(team_rows.values())[:10]])
print(f"Total de partidos nuevos: {len(match_rows)}")


def insert(table, rows):
    hdr = {**H, "Prefer": "resolution=ignore-duplicates,return=minimal"}
    for i in range(0, len(rows), 500):
        r = requests.post(
            f"{URL}/rest/v1/{table}?on_conflict=id",
            headers=hdr,
            data=json.dumps(rows[i : i + 500]),
            timeout=120,
        )
        if r.status_code not in (200, 201, 204):
            sys.exit(f"Error {r.status_code} escribiendo {table}: {r.text[:400]}")


if not APPLY:
    print("\nSIMULACIÓN: no se escribió nada. Para guardar, ejecuta el script con --apply")
else:
    insert("teams", list(team_rows.values()))
    insert("matches", match_rows)
    print("\nListo: datos guardados en Supabase.")
import os
import sys
from pathlib import Path

import pandas as pd
import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env.local")

URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
KEY = (os.getenv("SUPABASE_SERVICE_ROLE_KEY") or "").strip().strip('"')

if not URL or not KEY:
    sys.exit("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local")

headers = {"apikey": KEY}
if KEY.startswith("eyJ"):  # clave antigua (JWT)
    headers["Authorization"] = f"Bearer {KEY}"

LEAGUES = {
    39: "Premier League",
    140: "La Liga",
    135: "Serie A",
    78: "Bundesliga",
    61: "Ligue 1",
    2: "Champions League",
    239: "Primera A (Colombia)",
}

SELECT = (
    "id,league_id,season,round,kickoff,status,home_goals,away_goals,"
    "home_team_id,away_team_id,"
    "home:teams!matches_home_team_id_fkey(name),"
    "away:teams!matches_away_team_id_fkey(name)"
)
PAGE = 1000

rows = []
start = 0
while True:
    r = requests.get(
        f"{URL}/rest/v1/matches",
        headers={**headers, "Range": f"{start}-{start + PAGE - 1}"},
        params={"select": SELECT, "status": "eq.FT", "order": "kickoff.asc,id.asc"},
        timeout=60,
    )
    if r.status_code not in (200, 206):
        sys.exit(f"Error {r.status_code}: {r.text[:300]}")
    batch = r.json()
    rows.extend(batch)
    if len(batch) < PAGE:
        break
    start += PAGE

df = pd.DataFrame(
    [
        {
            "id": m["id"],
            "league_id": m["league_id"],
            "season": m["season"],
            "round": m["round"],
            "kickoff": m["kickoff"],
            "home_team_id": m["home_team_id"],
            "away_team_id": m["away_team_id"],
            "home": (m["home"] or {}).get("name"),
            "away": (m["away"] or {}).get("name"),
            "home_goals": m["home_goals"],
            "away_goals": m["away_goals"],
        }
        for m in rows
    ]
)

before = len(df)
df = df.dropna(subset=["home_goals", "away_goals"]).copy()
df["home_goals"] = df["home_goals"].astype(int)
df["away_goals"] = df["away_goals"].astype(int)

out = Path(__file__).parent / "matches.csv"
df.to_csv(out, index=False)

print(f"Partidos terminados (FT) descargados: {len(df)} (descartados sin marcador: {before - len(df)})")
print(f"Archivo: {out}\n")

summary = (
    df.groupby(["league_id", "season"])
    .agg(partidos=("id", "count"), goles_local=("home_goals", "mean"), goles_visita=("away_goals", "mean"))
    .round(2)
    .reset_index()
)
summary.insert(0, "liga", summary["league_id"].map(LEAGUES))
print(summary.drop(columns="league_id").to_string(index=False))
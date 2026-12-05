import json
import os
import sys
from pathlib import Path

import pandas as pd
import requests
from dotenv import load_dotenv

from model import PoissonModel

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env.local")

URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
KEY = (os.getenv("SUPABASE_SERVICE_ROLE_KEY") or "").strip().strip('"')
DRY = "--dry" in sys.argv
if not URL or not KEY:
    sys.exit("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local")

H = {"apikey": KEY, "Content-Type": "application/json"}
if KEY.startswith("eyJ"):
    H["Authorization"] = f"Bearer {KEY}"

VERSION = "poisson-v1"
# Ligas donde el modelo se probó contra el pasado. La Champions League queda fuera.
VALID = {39, 140, 135, 78, 61, 239}


def get_all(table, params):
    rows, start = [], 0
    while True:
        r = requests.get(
            f"{URL}/rest/v1/{table}",
            headers={**H, "Range": f"{start}-{start + 999}"},
            params=params,
            timeout=60,
        )
        if r.status_code not in (200, 206):
            sys.exit(f"Error {r.status_code} leyendo {table}: {r.text[:300]}")
        batch = r.json()
        rows += batch
        if len(batch) < 1000:
            return rows
        start += 1000


def count_games(team_id, frame):
    return int(((frame["home_team_id"] == team_id) | (frame["away_team_id"] == team_id)).sum())


pending = get_all(
    "user_matches",
    {
        "select": "id,user_id,league_id,home_team_id,away_team_id,kickoff,"
        "home:teams!user_matches_home_team_id_fkey(name),"
        "away:teams!user_matches_away_team_id_fkey(name)",
        "status": "eq.programado",
        "order": "kickoff.asc,id.asc",
    },
)
print(f"Partidos programados encontrados: {len(pending)}")
if not pending:
    sys.exit("No hay partidos programados. Registra alguno en la app (Partidos > Mis partidos).")

hist = get_all(
    "matches",
    {
        "select": "league_id,kickoff,home_team_id,away_team_id,home_goals,away_goals",
        "status": "eq.FT",
        "order": "kickoff.asc,id.asc",
    },
)
df = pd.DataFrame(hist)
df["kickoff"] = pd.to_datetime(df["kickoff"], utc=True)
df = df.dropna(subset=["home_goals", "away_goals"])
df["home_goals"] = df["home_goals"].astype(int)
df["away_goals"] = df["away_goals"].astype(int)
print(f"Partidos terminados para entrenar: {len(df)}\n")

models, out = {}, []
for m in pending:
    home_name = (m["home"] or {}).get("name")
    away_name = (m["away"] or {}).get("name")
    name = f"{home_name} vs {away_name}"
    lid = m["league_id"]
    ko = pd.to_datetime(m["kickoff"], utc=True)

    if lid not in VALID:
        print(f"SALTADO  {name}: el modelo no se probó en esa competición.")
        continue

    if lid not in models:
        train = df[df["league_id"] == lid]
        if len(train) < 200:
            models[lid] = None
        else:
            ref = train["kickoff"].max() + pd.Timedelta(days=1)
            models[lid] = (PoissonModel().fit(train, ref_date=ref), train["kickoff"].max())
    if models[lid] is None:
        print(f"SALTADO  {name}: pocos datos de esa liga.")
        continue
    model, trained_until = models[lid]

    if ko <= trained_until:
        print(
            f"SALTADO  {name}: su fecha ({ko.date()}) es anterior al final de los datos "
            f"({trained_until.date()}); ya tiene resultado real en la base."
        )
        continue

    p = model.predict_proba(m["home_team_id"], m["away_team_id"])
    eg = model.expected_goals(m["home_team_id"], m["away_team_id"])
    if p is None or eg is None:
        in_league = df[df["league_id"] == lid]
        print(f"SALTADO  {name}: el modelo no conoce a uno de los equipos.")
        print(f"   liga del partido (id {lid}): partidos de entrenamiento = {len(in_league)}")
        for label, tid, nm in (
            ("local", m["home_team_id"], home_name),
            ("visitante", m["away_team_id"], away_name),
        ):
            print(
                f"   {label}: {nm} (id {tid}): partidos en esta liga = "
                f"{count_games(tid, in_league)}, en todas las ligas = {count_games(tid, df)}"
            )
        continue

    print(
        f"OK       {name} ({ko.date()}): local {p[0]:.1%} | empate {p[1]:.1%} | "
        f"visitante {p[2]:.1%} | goles esperados {eg[0]:.2f}-{eg[1]:.2f}"
    )
    out.append(
        {
            "user_id": m["user_id"],
            "user_match_id": m["id"],
            "model_version": VERSION,
            "p_home": round(float(p[0]), 5),
            "p_draw": round(float(p[1]), 5),
            "p_away": round(float(p[2]), 5),
            "exp_home_goals": round(float(eg[0]), 3),
            "exp_away_goals": round(float(eg[1]), 3),
            "trained_until": trained_until.isoformat(),
        }
    )

print(f"\nPredicciones calculadas: {len(out)}")
if DRY:
    print("MODO --dry: no se escribió nada.")
elif out:
    hdr = {**H, "Prefer": "resolution=merge-duplicates,return=minimal"}
    r = requests.post(
        f"{URL}/rest/v1/match_predictions?on_conflict=user_match_id",
        headers=hdr,
        data=json.dumps(out),
        timeout=60,
    )
    if r.status_code not in (200, 201, 204):
        sys.exit(f"Error {r.status_code} escribiendo: {r.text[:400]}")
    print("Guardadas en Supabase (si ya existían, se reemplazaron).")
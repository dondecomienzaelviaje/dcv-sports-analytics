import { createClient } from "@supabase/supabase-js";

const API = "https://v3.football.api-sports.io";
const SEASONS = [2022, 2023, 2024];
const LEAGUES = [
  { id: 39, expect: "Premier League" },
  { id: 140, expect: "La Liga" },
  { id: 135, expect: "Serie A" },
  { id: 78, expect: "Bundesliga" },
  { id: 61, expect: "Ligue 1" },
  { id: 2, expect: "Champions League" },
  { id: 239, expect: "Primera A" },
];
// El plan gratis permite 10 solicitudes por minuto: esperamos 7 s entre llamadas.
const DELAY_MS = 7000;

const apiKey = process.env.API_FOOTBALL_KEY?.trim().replace(/^"|"$/g, "");
const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim().replace(/^"|"$/g, "");

const missing = [
  ["API_FOOTBALL_KEY", apiKey],
  ["NEXT_PUBLIC_SUPABASE_URL", supaUrl],
  ["SUPABASE_SERVICE_ROLE_KEY", serviceKey],
]
  .filter(([, v]) => !v)
  .map(([k]) => k);
if (missing.length) {
  console.error("Faltan variables en .env.local:", missing.join(", "));
  process.exit(1);
}

const supabase = createClient(supaUrl, serviceKey, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let requests = 0;

async function api(path) {
  if (requests > 0) await sleep(DELAY_MS);
  requests += 1;
  const res = await fetch(`${API}${path}`, { headers: { "x-apisports-key": apiKey } });
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${path}`);
  const json = await res.json();
  const errs = json.errors && Object.keys(json.errors).length ? json.errors : null;
  if (errs) throw new Error(`Error de la API en ${path}: ${JSON.stringify(errs)}`);
  return json.response;
}

async function upsertChunks(table, rows) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase
      .from(table)
      .upsert(rows.slice(i, i + 500), { onConflict: "id" });
    if (error) throw new Error(`Supabase (${table}): ${error.message}`);
  }
}

async function main() {
  console.log("1) Verificando ligas...");
  const valid = [];
  for (const l of LEAGUES) {
    const r = await api(`/leagues?id=${l.id}`);
    const name = r[0]?.league?.name ?? "(no encontrada)";
    const ok = name.toLowerCase().includes(l.expect.toLowerCase());
    console.log(`   ${ok ? "OK " : "NO "} id ${l.id}: API dice "${name}", esperaba "${l.expect}"`);
    if (ok) valid.push(l);
  }
  if (valid.length < LEAGUES.length) {
    console.log("\nHay ligas que no coinciden. Se importan solo las que están OK.");
  }

  console.log("\n2) Importando partidos...");
  let total = 0;
  for (const l of valid) {
    for (const season of SEASONS) {
      const fixtures = await api(`/fixtures?league=${l.id}&season=${season}`);

      const teams = new Map();
      for (const f of fixtures) {
        for (const side of [f.teams.home, f.teams.away]) {
          teams.set(side.id, { id: side.id, name: side.name, logo: side.logo ?? null });
        }
      }
      const matches = fixtures.map((f) => ({
        id: f.fixture.id,
        league_id: f.league.id,
        season: f.league.season,
        round: f.league.round ?? null,
        kickoff: f.fixture.date,
        status: f.fixture.status.short,
        home_team_id: f.teams.home.id,
        away_team_id: f.teams.away.id,
        home_goals: f.goals.home,
        away_goals: f.goals.away,
        updated_at: new Date().toISOString(),
      }));

      await upsertChunks("teams", [...teams.values()]);
      await upsertChunks("matches", matches);
      total += matches.length;
      console.log(`   ${l.expect} ${season}: ${matches.length} partidos, ${teams.size} equipos`);
    }
  }

  console.log(`\nListo. ${total} partidos guardados. Solicitudes usadas hoy: ${requests}.`);
}

main().catch((e) => {
  console.error("\nSe detuvo por un error:", e.message);
  process.exit(1);
});
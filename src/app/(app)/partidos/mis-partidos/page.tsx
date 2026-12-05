import { Suspense } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardTitle } from "@/components/ui/Card";
import { PartidosTabs } from "@/components/matches/PartidosTabs";
import {
  CreateMatchForm,
  type LeagueOption,
  type TeamOption,
} from "@/components/matches/CreateMatchForm";
import { UserMatchCard, type UserMatch } from "@/components/matches/UserMatchCard";
import { createClient } from "@/lib/supabase/server";


// Los equipos de cada liga se toman de la última temporada importada.
const TEAMS_SEASONS = [2025, 2026];

type TeamPair = { home: TeamOption | null; away: TeamOption | null };

async function MyMatchesContent() {
  const supabase = createClient();

  const { data: leagueData, error: leagueError } = await supabase
    .from("leagues")
    .select("id, name")
    .order("name");
  const leagues = (leagueData ?? []) as LeagueOption[];

  const teamResults = await Promise.all(
    leagues.map((l) =>
      supabase
        .from("matches")
        .select(
          "home:teams!matches_home_team_id_fkey(id, name), away:teams!matches_away_team_id_fkey(id, name)"
        )
        .eq("league_id", l.id)
        .in("season", TEAMS_SEASONS)
    )
  );

  const teamsByLeague: Record<number, TeamOption[]> = {};
  leagues.forEach((l, i) => {
    const unique = new Map<number, TeamOption>();
    for (const row of (teamResults[i].data ?? []) as unknown as TeamPair[]) {
      if (row.home) unique.set(row.home.id, row.home);
      if (row.away) unique.set(row.away.id, row.away);
    }
    teamsByLeague[l.id] = [...unique.values()].sort((a, b) => a.name.localeCompare(b.name));
  });

  const { data, error } = await supabase
    .from("user_matches")
    .select(
      "id, kickoff, status, home_goals, away_goals, league:leagues(name), home:teams!user_matches_home_team_id_fkey(name), away:teams!user_matches_away_team_id_fkey(name), user_odds(id, bookmaker, home_odds, draw_odds, away_odds, captured_at, note)"
    )
    .order("kickoff", { ascending: false });

  const all = (data ?? []) as unknown as UserMatch[];
  const upcoming = all
    .filter((m) => m.status === "programado")
    .sort((a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime());
  const rest = all.filter((m) => m.status !== "programado");

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {error && <p className="text-sm text-red-400">No se pudieron cargar tus partidos.</p>}
        {!error && all.length === 0 && (
          <Card>
            <p className="text-sm text-muted">
              Aún no has registrado partidos. Crea el primero con el formulario.
            </p>
          </Card>
        )}
        {upcoming.length > 0 && (
          <>
            <h2 className="text-sm font-medium">Próximos</h2>
            {upcoming.map((m) => (
              <UserMatchCard key={m.id} match={m} />
            ))}
          </>
        )}
        {rest.length > 0 && (
          <>
            <h2 className="pt-2 text-sm font-medium">Finalizados y cancelados</h2>
            {rest.map((m) => (
              <UserMatchCard key={m.id} match={m} />
            ))}
          </>
        )}
      </div>

      <Card className="h-fit">
        <CardTitle>Nuevo partido</CardTitle>
        {leagueError || leagues.length === 0 ? (
          <p className="text-sm text-red-400">No se pudieron cargar las ligas.</p>
        ) : (
          <CreateMatchForm leagues={leagues} teamsByLeague={teamsByLeague} />
        )}
      </Card>
    </div>
  );
}

export default function MisPartidosPage() {
  return (
    <>
      <PageHeader
        title="Partidos"
        description="Historial real importado de API-Football (temporadas 2022 a 2024)."
        />
      <PartidosTabs active="historial" />
      <PartidosTabs active="mis-partidos" />
      <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
        <MyMatchesContent />
      </Suspense>
    </>
  );
}
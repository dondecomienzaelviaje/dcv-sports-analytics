import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { createClient } from "@/lib/supabase/server";
import { PartidosTabs } from "@/components/matches/PartidosTabs";

const SEASONS = [2026, 2025, 2024, 2023, 2022];
const PAGE_SIZE = 50;

type League = { id: number; name: string; country: string };
type MatchRow = {
  id: number;
  season: number;
  round: string | null;
  kickoff: string;
  status: string;
  home_goals: number | null;
  away_goals: number | null;
  home: { name: string } | null;
  away: { name: string } | null;
};
type SearchParams = Promise<{ liga?: string; temporada?: string; pagina?: string }>;

const STATUS_LABEL: Record<string, string> = {
  FT: "Final",
  AET: "Final (prórroga)",
  PEN: "Final (penales)",
  NS: "Programado",
  PST: "Aplazado",
  CANC: "Cancelado",
  SUSP: "Suspendido",
  ABD: "Abandonado",
  AWD: "Resultado técnico",
  WO: "W.O.",
};

const selectClass =
  "rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm outline-none transition-colors focus:border-gold/60";

async function MatchesContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const supabase = createClient();

  const { data: leagueData, error: leagueError } = await supabase
    .from("leagues")
    .select("id, name, country")
    .order("name");
  const leagues = (leagueData ?? []) as League[];

  if (leagueError || leagues.length === 0) {
    return (
      <Card>
        <p className="text-sm text-red-400">No se pudieron cargar las ligas.</p>
      </Card>
    );
  }

  const league =
    leagues.find((l) => l.id === Number(params.liga)) ??
    leagues.find((l) => l.id === 39) ??
    leagues[0];
  const requestedSeason = Number(params.temporada);
  const season = SEASONS.includes(requestedSeason) ? requestedSeason : 2025;
  const page = Math.max(1, Math.floor(Number(params.pagina)) || 1);
  const from = (page - 1) * PAGE_SIZE;

  const { data, count, error } = await supabase
    .from("matches")
    .select(
      "id, season, round, kickoff, status, home_goals, away_goals, home:teams!matches_home_team_id_fkey(name), away:teams!matches_away_team_id_fkey(name)",
      { count: "exact" }
    )
    .eq("league_id", league.id)
    .eq("season", season)
    .order("kickoff", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  const matches = (data ?? []) as unknown as MatchRow[];
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number) => `/partidos?liga=${league.id}&temporada=${season}&pagina=${p}`;

  return (
    <div className="space-y-4">
      <form method="get" action="/partidos" className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="liga" className="mb-1 block text-xs text-muted">
            Liga
          </label>
          <select id="liga" name="liga" defaultValue={league.id} className={selectClass}>
            {leagues.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} ({l.country})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="temporada" className="mb-1 block text-xs text-muted">
            Temporada
          </label>
          <select id="temporada" name="temporada" defaultValue={season} className={selectClass}>
            {SEASONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded-lg border border-gold/50 px-4 py-2 text-sm text-gold transition-colors hover:bg-gold-soft"
        >
          Filtrar
        </button>
      </form>

      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium">
            {league.name} {season}
          </h2>
          <p className="text-xs text-muted">
            {total} {total === 1 ? "partido" : "partidos"}
          </p>
        </div>

        {error && <p className="text-sm text-red-400">No se pudieron cargar los partidos.</p>}
        {!error && matches.length === 0 && (
          <p className="text-sm text-muted">No hay partidos para esta selección.</p>
        )}

        <ul className="divide-y divide-border">
          {matches.map((m) => {
            const played = m.home_goals !== null && m.away_goals !== null;
            return (
              <li
                key={m.id}
                className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="text-xs text-muted sm:w-32 sm:shrink-0">
                  {new Date(m.kickoff).toLocaleDateString("es-CO", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    timeZone: "America/Bogota",
                  })}
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="min-w-0 flex-1 truncate text-right">{m.home?.name}</span>
                  <span className="shrink-0 rounded-md bg-surface-2 px-2 py-0.5 font-medium tabular-nums">
                    {played ? `${m.home_goals} - ${m.away_goals}` : "—"}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{m.away?.name}</span>
                </div>
                <div className="text-xs text-muted sm:w-40 sm:shrink-0 sm:text-right">
                  {STATUS_LABEL[m.status] ?? m.status}
                  {m.round ? ` · ${m.round}` : ""}
                </div>
              </li>
            );
          })}
        </ul>

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-sm">
            {page > 1 ? (
              <Link href={href(page - 1)} className="text-gold hover:underline">
                ← Anterior
              </Link>
            ) : (
              <span />
            )}
            <span className="text-xs text-muted">
              Página {page} de {totalPages}
            </span>
            {page < totalPages ? (
              <Link href={href(page + 1)} className="text-gold hover:underline">
                Siguiente →
              </Link>
            ) : (
              <span />
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function PartidosPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Partidos"
        description="Historial de resultados (temporadas 2022 a 2026)."
        />
        <PartidosTabs active="historial" />
      <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
        <MatchesContent searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-xs text-muted">
        Datos: API-Football y football-data.co.uk, a través del conjunto
        eatpizzanot/soccer-dataset (licencia CC-BY-4.0).
      </p>
     </>
  );
}
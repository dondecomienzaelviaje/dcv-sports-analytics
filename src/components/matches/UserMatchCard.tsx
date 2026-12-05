import { Card } from "@/components/ui/Card";
import { OddsForm } from "./OddsForm";
import { ResultForm } from "./ResultForm";
import {
  cancelUserMatch,
  deleteOdds,
  deleteUserMatch,
} from "@/app/(app)/partidos/mis-partidos/actions";
import { fairProbabilities, formatPct, marginPercent } from "@/lib/odds";

export type UserOdds = {
  id: string;
  bookmaker: string;
  home_odds: number | string;
  draw_odds: number | string;
  away_odds: number | string;
  captured_at: string;
  note: string | null;
};

export type UserMatch = {
  id: string;
  kickoff: string;
  status: "programado" | "finalizado" | "cancelado";
  home_goals: number | null;
  away_goals: number | null;
  league: { name: string } | null;
  home: { name: string } | null;
  away: { name: string } | null;
  user_odds: UserOdds[];
};

const STATUS = {
  programado: { label: "Programado", className: "border-gold/40 bg-gold-soft text-gold" },
  finalizado: { label: "Finalizado", className: "border-fg/30 text-fg" },
  cancelado: { label: "Cancelado", className: "border-border text-muted" },
} as const;

const dateFmt = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

function OddsBlock({ o }: { o: UserOdds }) {
  const h = Number(o.home_odds);
  const d = Number(o.draw_odds);
  const a = Number(o.away_odds);
  const fair = fairProbabilities(h, d, a);
  const cells = [
    { label: "Local", odds: h, p: fair.home },
    { label: "Empate", odds: d, p: fair.draw },
    { label: "Visitante", odds: a, p: fair.away },
  ];

  return (
    <div className="rounded-lg border border-border p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="text-xs text-muted">
          {o.bookmaker} · {dateFmt.format(new Date(o.captured_at))}
          {o.note ? ` · ${o.note}` : ""}
        </p>
        <form action={deleteOdds}>
          <input type="hidden" name="id" value={o.id} />
          <button type="submit" className="text-xs text-muted underline hover:text-fg">
            Quitar
          </button>
        </form>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {cells.map((c) => (
          <div key={c.label} className="rounded-md bg-surface-2 py-2">
            <p className="text-[11px] text-muted">{c.label}</p>
            <p className="text-base font-semibold tabular-nums">{c.odds.toFixed(2)}</p>
            <p className="text-[11px] text-muted">justa {formatPct(c.p)}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Margen de la casa: {marginPercent(h, d, a).toFixed(1)}%</p>
    </div>
  );
}

export function UserMatchCard({ match }: { match: UserMatch }) {
  const status = STATUS[match.status];
  const homeName = match.home?.name ?? "Local";
  const awayName = match.away?.name ?? "Visitante";
  const ordered = [...match.user_odds].sort(
    (x, y) => new Date(y.captured_at).getTime() - new Date(x.captured_at).getTime()
  );
  const [latest, ...older] = ordered;
  const scheduled = match.status === "programado";

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-xs text-muted">
          {match.league?.name} · {dateFmt.format(new Date(match.kickoff))}
        </p>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${status.className}`}
        >
          {status.label}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3 text-sm">
        <span className="min-w-0 flex-1 truncate text-right font-medium">{homeName}</span>
        <span className="shrink-0 rounded-md bg-surface-2 px-2 py-0.5 font-medium tabular-nums">
          {match.home_goals !== null && match.away_goals !== null
            ? `${match.home_goals} - ${match.away_goals}`
            : "vs"}
        </span>
        <span className="min-w-0 flex-1 truncate font-medium">{awayName}</span>
      </div>

      <div className="mt-4 space-y-3">
        {latest ? (
          <OddsBlock o={latest} />
        ) : (
          <p className="text-xs text-muted">Aún no hay cuotas registradas para este partido.</p>
        )}

        {older.length > 0 && (
          <details className="text-xs">
            <summary className="cursor-pointer text-muted hover:text-fg">
              Ver {older.length} {older.length === 1 ? "toma anterior" : "tomas anteriores"}
            </summary>
            <div className="mt-3 space-y-3">
              {older.map((o) => (
                <OddsBlock key={o.id} o={o} />
              ))}
            </div>
          </details>
        )}
      </div>

      {scheduled && (
        <div className="mt-4 space-y-2 border-t border-border pt-3 text-sm">
          <details>
            <summary className="cursor-pointer text-gold hover:underline">Agregar cuotas</summary>
            <OddsForm matchId={match.id} />
          </details>
          <details>
            <summary className="cursor-pointer text-gold hover:underline">
              Registrar resultado
            </summary>
            <ResultForm matchId={match.id} homeName={homeName} awayName={awayName} />
          </details>
        </div>
      )}

      <details className="mt-4 text-xs">
        <summary className="cursor-pointer text-muted hover:text-fg">Más opciones</summary>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          {scheduled && (
            <form action={cancelUserMatch}>
              <input type="hidden" name="id" value={match.id} />
              <button type="submit" className="text-muted underline hover:text-fg">
                Cancelar partido
              </button>
            </form>
          )}
          <form action={deleteUserMatch}>
            <input type="hidden" name="id" value={match.id} />
            <button type="submit" className="text-red-400 underline hover:opacity-80">
              Eliminar partido y sus cuotas
            </button>
          </form>
        </div>
      </details>
    </Card>
  );
}
import { Card } from "@/components/ui/Card";
import { formatPct } from "@/lib/odds";
import {
  EV_THRESHOLD,
  evaluate,
  latestPerBookmaker,
  type RawOdds,
} from "@/lib/value";

export type ValueMatch = {
  id: string;
  kickoff: string;
  league: { name: string } | null;
  home: { name: string } | null;
  away: { name: string } | null;
  user_odds: RawOdds[];
};

const dateTime = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});
const timeOnly = new Intl.DateTimeFormat("es-CO", {
  timeStyle: "short",
  timeZone: "America/Bogota",
});

export function ValueCard({ match }: { match: ValueMatch }) {
  const books = latestPerBookmaker(match.user_odds);
  const result = evaluate(books);

  return (
    <Card>
      <p className="text-xs text-muted">
        {match.league?.name} · {dateTime.format(new Date(match.kickoff))}
      </p>
      <div className="mt-2 flex items-center gap-3 text-sm">
        <span className="min-w-0 flex-1 truncate text-right font-medium">
          {match.home?.name ?? "Local"}
        </span>
        <span className="text-muted">vs</span>
        <span className="min-w-0 flex-1 truncate font-medium">{match.away?.name ?? "Visitante"}</span>
      </div>

      {!result && (
        <p className="mt-4 text-sm text-muted">
          {books.length === 0
            ? "Este partido no tiene cuotas registradas."
            : "Solo hay cuotas de una casa."}{" "}
          Registra cuotas de al menos dos casas para compararlas.
        </p>
      )}

      {result && (
        <>
          <p className="mt-4 text-xs text-muted">Referencia: {result.referenceLabel}</p>
          {!result.referenceLabel.startsWith("Pinnacle") && (
            <p className="mt-1 text-xs text-muted">
              Sin una casa de referencia como Pinnacle, esto solo muestra dónde las casas
              discrepan entre sí; no indica que alguna esté equivocada.
            </p>
          )}
          <div className="mt-2 grid grid-cols-4 gap-2 text-center text-xs">
            <div />
            <div className="text-muted">Referencia</div>
            <div className="text-muted">Mejor cuota</div>
            <div className="text-muted">Frente a la referencia</div>
            {result.outcomes.map((o) => {
              const high = o.ev >= EV_THRESHOLD;
              return (
                <div key={o.label} className="contents">
                  <div className="self-center text-left text-muted">{o.label}</div>
                  <div className="rounded-md bg-surface-2 py-2 text-sm tabular-nums">
                    {formatPct(o.refProb)}
                  </div>
                  <div className="rounded-md bg-surface-2 py-2 text-sm tabular-nums">
                    {o.bestOdds.toFixed(2)}
                    <span className="block text-[11px] text-muted">{o.bestBookmaker}</span>
                  </div>
                  <div
                    className={`self-center tabular-nums ${high ? "font-semibold text-gold" : "text-muted"}`}
                  >
                    {o.ev > 0 ? "+" : ""}
                    {(o.ev * 100).toFixed(1)}%
                    {high && (
                      <span className="block text-[11px] font-normal">por encima de la referencia</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 space-y-1 text-xs text-muted">
            <p>
              Cuotas usadas:{" "}
              {result.books
                .map((b) => `${b.bookmaker} (${timeOnly.format(new Date(b.capturedAt))})`)
                .join(" · ")}
            </p>
            {result.spreadHours > 3 && (
              <p className="text-gold">
                Las cuotas se tomaron con más de {Math.floor(result.spreadHours)} horas de
                diferencia: pueden haber cambiado y la comparación pierde fiabilidad.
              </p>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
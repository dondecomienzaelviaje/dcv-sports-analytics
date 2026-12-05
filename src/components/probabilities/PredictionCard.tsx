import { Card } from "@/components/ui/Card";
import { fairProbabilities, formatPct, marginPercent } from "@/lib/odds";

type Num = number | string;

export type Prediction = {
  p_home: Num;
  p_draw: Num;
  p_away: Num;
  exp_home_goals: Num;
  exp_away_goals: Num;
  trained_until: string;
  model_version: string;
};

export type OddsRow = {
  id: string;
  bookmaker: string;
  home_odds: Num;
  draw_odds: Num;
  away_odds: Num;
  captured_at: string;
};

export type PredMatch = {
  id: string;
  league_id: number;
  kickoff: string;
  league: { name: string } | null;
  home: { name: string } | null;
  away: { name: string } | null;
  user_odds: OddsRow[];
  match_predictions: Prediction | Prediction[] | null;
};

const COLOMBIA = 239;
const LABELS = ["Local", "Empate", "Visitante"] as const;
const dateTime = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});
const dateOnly = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeZone: "America/Bogota",
});

export function PredictionCard({ match }: { match: PredMatch }) {
  const pred = Array.isArray(match.match_predictions)
    ? (match.match_predictions[0] ?? null)
    : match.match_predictions;
  const odds =
    [...match.user_odds].sort(
      (a, b) => new Date(b.captured_at).getTime() - new Date(a.captured_at).getTime()
    )[0] ?? null;

  const homeName = match.home?.name ?? "Local";
  const awayName = match.away?.name ?? "Visitante";

  const model = pred ? [Number(pred.p_home), Number(pred.p_draw), Number(pred.p_away)] : null;
  const oddsList = odds
    ? [Number(odds.home_odds), Number(odds.draw_odds), Number(odds.away_odds)]
    : null;
  const fair = oddsList
    ? (() => {
        const f = fairProbabilities(oddsList[0], oddsList[1], oddsList[2]);
        return [f.home, f.draw, f.away];
      })()
    : null;
  const diffs = model && fair ? model.map((p, i) => (p - fair[i]) * 100) : null;
  const bigGap = diffs ? Math.max(...diffs.map((d) => Math.abs(d))) >= 8 : false;
  const months = pred
    ? Math.round(
        (new Date(match.kickoff).getTime() - new Date(pred.trained_until).getTime()) /
          (86_400_000 * 30)
      )
    : 0;

  return (
    <Card>
      <p className="text-xs text-muted">
        {match.league?.name} · {dateTime.format(new Date(match.kickoff))}
      </p>
      <div className="mt-2 flex items-center gap-3 text-sm">
        <span className="min-w-0 flex-1 truncate text-right font-medium">{homeName}</span>
        <span className="text-muted">vs</span>
        <span className="min-w-0 flex-1 truncate font-medium">{awayName}</span>
      </div>

      {!pred && (
        <p className="mt-4 text-sm text-muted">
          Este partido aún no tiene estimación del modelo. Se calcula ejecutando el script de
          predicciones, y no está disponible para la Champions League.
        </p>
      )}

      {pred && model && (
        <>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
            <div />
            <div className="text-muted">Modelo</div>
            <div className="text-muted">Mercado (justa)</div>
            <div className="text-muted">Diferencia</div>
            {LABELS.map((label, i) => (
              <div key={label} className="contents">
                <div className="self-center text-left text-muted">{label}</div>
                <div className="rounded-md bg-surface-2 py-2 text-sm font-semibold tabular-nums">
                  {formatPct(model[i])}
                </div>
                <div className="rounded-md bg-surface-2 py-2 text-sm tabular-nums">
                  {fair && oddsList ? (
                    <>
                      {formatPct(fair[i])}
                      <span className="block text-[11px] text-muted">cuota {oddsList[i].toFixed(2)}</span>
                    </>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </div>
                <div className="self-center tabular-nums text-muted">
                  {diffs ? `${diffs[i] > 0 ? "+" : ""}${diffs[i].toFixed(1)} pts` : "—"}
                </div>
              </div>
            ))}
          </div>

          <p className="mt-3 text-xs text-muted">
            Goles esperados: {Number(pred.exp_home_goals).toFixed(2)} -{" "}
            {Number(pred.exp_away_goals).toFixed(2)}
            {odds && oddsList
              ? ` · Cuotas de ${odds.bookmaker} (margen ${marginPercent(oddsList[0], oddsList[1], oddsList[2]).toFixed(1)}%)`
              : " · Sin cuotas registradas para comparar"}
          </p>

          <div className="mt-3 space-y-1 text-xs text-muted">
            <p>
              Datos del modelo hasta el {dateOnly.format(new Date(pred.trained_until))}.
              {months >= 2
                ? ` Han pasado unos ${months} meses hasta este partido: no refleja fichajes, lesiones ni la forma reciente de los equipos.`
                : ""}
            </p>
            {bigGap && (
              <p className="text-gold">
                Diferencia grande con el mercado. En las pruebas, el mercado fue en promedio más
                preciso que el modelo, así que es más probable que la diferencia sea error del
                modelo que una oportunidad.
              </p>
            )}
            {match.league_id === COLOMBIA && (
              <p>
                No hay datos de cuotas de Colombia para medir qué tan preciso es el modelo frente
                al mercado en esta liga.
              </p>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
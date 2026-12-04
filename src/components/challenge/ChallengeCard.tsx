import { Card } from "@/components/ui/Card";
import { StepForm } from "./StepForm";
import { abandonChallenge, deleteChallenge } from "@/app/(app)/compound-challenge/actions";
import {
  type Challenge,
  type ChallengeStep,
  formatPercent,
  impliedCompletionProbability,
  plannedBank,
  round2,
} from "@/lib/challenge";
import { formatMoney } from "@/lib/format";

const STATUS: Record<Challenge["status"], { label: string; className: string }> = {
  activo: { label: "Activo", className: "border-gold/40 bg-gold-soft text-gold" },
  completado: { label: "Completado", className: "border-fg/30 text-fg" },
  fallido: { label: "Fallido", className: "border-red-400/40 text-red-400" },
  abandonado: { label: "Abandonado", className: "border-border text-muted" },
};

export function ChallengeCard({
  challenge,
  steps,
}: {
  challenge: Challenge;
  steps: ChallengeStep[];
}) {
  const fmt = (v: number) => formatMoney(v, challenge.currency);
  const start = Number(challenge.start_amount);
  const odds = Number(challenge.odds);
  const target = Number(challenge.target_amount);
  const ordered = [...steps].sort((a, b) => a.step_number - b.step_number);
  const done = ordered.length;
  const currentBank = done ? Number(ordered[done - 1].bank_after) : start;
  const progress = Math.round((done / challenge.total_steps) * 100);
  const prob = impliedCompletionProbability(odds, challenge.total_steps);
  const status = STATUS[challenge.status];
  const active = challenge.status === "activo";

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-medium">{challenge.name}</h3>
          <p className="mt-0.5 text-xs text-muted">
            {challenge.currency} · Cuota {odds.toFixed(2)} · {challenge.total_steps} pasos
          </p>
        </div>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${status.className}`}
        >
          {status.label}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
        <div>
          <p className="text-xs text-muted">Capital inicial</p>
          <p className="mt-1 font-medium">{fmt(start)}</p>
        </div>
        <div>
          <p className="text-xs text-muted">Saldo actual</p>
          <p className="mt-1 font-medium">{fmt(currentBank)}</p>
        </div>
        <div>
          <p className="text-xs text-muted">Meta</p>
          <p className="mt-1 font-medium">{fmt(target)}</p>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs text-muted">
          <span>
            Paso {done} de {challenge.total_steps}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-gold/80" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <p className="mt-3 text-xs text-muted">
        Probabilidad implícita de completarlo: {formatPercent(prob)}. Con cuotas justas; con el
        margen de la casa, es menor.
      </p>

      {ordered.length > 0 && (
        <ul className="mt-4 divide-y divide-border border-t border-border">
          {ordered.map((s) => {
            const real = Number(s.bank_after);
            const plan = plannedBank(start, odds, s.step_number);
            const diff = round2(real - plan);
            return (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate">
                    Paso {s.step_number} ·{" "}
                    <span className={s.result === "perdido" ? "text-red-400" : ""}>
                      {s.result === "ganado" ? "Ganado" : "Perdido"}
                    </span>
                    {s.note ? <span className="text-muted"> · {s.note}</span> : null}
                  </p>
                  <p className="text-xs text-muted">Plan {fmt(plan)}</p>
                </div>
                <div className="text-right">
                  <p>{fmt(real)}</p>
                  {diff !== 0 && (
                    <p className={`text-xs ${diff < 0 ? "text-red-400" : "text-muted"}`}>
                      {diff > 0 ? "+" : ""}
                      {fmt(diff)} vs plan
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {active && (
        <StepForm
          challengeId={challenge.id}
          stepNumber={done + 1}
          expectedBank={round2(currentBank * odds)}
        />
      )}

      <details className="mt-4 text-xs">
        <summary className="cursor-pointer text-muted hover:text-fg">Más opciones</summary>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          {active && (
            <form action={abandonChallenge}>
              <input type="hidden" name="id" value={challenge.id} />
              <button type="submit" className="text-muted underline hover:text-fg">
                Abandonar reto
              </button>
            </form>
          )}
          <form action={deleteChallenge}>
            <input type="hidden" name="id" value={challenge.id} />
            <button type="submit" className="text-red-400 underline hover:opacity-80">
              Eliminar reto y sus pasos
            </button>
          </form>
        </div>
      </details>
    </Card>
  );
}
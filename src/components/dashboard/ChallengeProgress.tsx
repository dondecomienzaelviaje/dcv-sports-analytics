import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import type { Challenge, ChallengeStep } from "@/lib/challenge";
import { formatMoney } from "@/lib/format";

export function ChallengeProgress({
  challenge,
  steps,
}: {
  challenge: Challenge | null;
  steps: ChallengeStep[];
}) {
  if (!challenge) {
    return (
      <Card>
        <CardTitle>Compound Challenge</CardTitle>
        <p className="text-sm text-muted">No tienes un reto activo.</p>
        <Link
          href="/compound-challenge"
          className="mt-3 inline-block text-sm text-gold hover:underline"
        >
          Crear un reto
        </Link>
      </Card>
    );
  }

  const fmt = (v: number) => formatMoney(v, challenge.currency);
  const ordered = [...steps].sort((a, b) => a.step_number - b.step_number);
  const done = ordered.length;
  const start = Number(challenge.start_amount);
  const currentBank = done ? Number(ordered[done - 1].bank_after) : start;
  const pct = Math.round((done / challenge.total_steps) * 100);

  return (
    <Card>
      <CardTitle
        action={
          <Link href="/compound-challenge" className="text-xs text-gold hover:underline">
            Ver reto
          </Link>
        }
      >
        {challenge.name}
      </CardTitle>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-muted">Saldo actual</p>
          <p className="text-2xl font-semibold">{fmt(currentBank)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted">Meta</p>
          <p className="text-sm">{fmt(Number(challenge.target_amount))}</p>
        </div>
      </div>
      <div className="mt-4 h-1.5 rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-gold/80" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">
        Paso {done} de {challenge.total_steps} · Cuota {Number(challenge.odds).toFixed(2)}
      </p>
    </Card>
  );
}
import { Card, CardTitle } from "@/components/ui/Card";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { DEMO_CHALLENGE as c } from "@/lib/demo-data";

export function ChallengeProgress() {
  const pct = Math.round((c.step / c.totalSteps) * 100);
  return (
    <Card>
      <CardTitle action={<DemoBadge />}>Compound Challenge</CardTitle>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-muted">Banca actual</p>
          <p className="text-2xl font-semibold">${c.currentBank}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted">Meta</p>
          <p className="text-sm">${c.targetBank}</p>
        </div>
      </div>
      <div className="mt-4 h-1.5 rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-gold/80" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">
        Paso {c.step} de {c.totalSteps}
      </p>
    </Card>
  );
}

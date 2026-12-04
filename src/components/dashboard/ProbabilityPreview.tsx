import { Card, CardTitle } from "@/components/ui/Card";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { DEMO_PROBABILITY } from "@/lib/demo-data";

const ROWS = [
  { key: "home", label: "Local" },
  { key: "draw", label: "Empate" },
  { key: "away", label: "Visitante" },
] as const;

export function ProbabilityPreview() {
  return (
    <Card>
      <CardTitle action={<DemoBadge />}>Distribución de probabilidades</CardTitle>
      <div className="space-y-4">
        {ROWS.map(({ key, label }) => (
          <div key={key}>
            <div className="mb-1 flex justify-between text-xs text-muted">
              <span>{label}</span>
              <span>{DEMO_PROBABILITY[key]}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-gold/80"
                style={{ width: `${DEMO_PROBABILITY[key]}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

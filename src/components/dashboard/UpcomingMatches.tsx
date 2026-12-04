import { Card, CardTitle } from "@/components/ui/Card";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { DEMO_MATCHES } from "@/lib/demo-data";

export function UpcomingMatches() {
  return (
    <Card>
      <CardTitle action={<DemoBadge />}>Próximos partidos</CardTitle>
      <ul className="divide-y divide-border">
        {DEMO_MATCHES.map((m) => (
          <li key={m.id} className="flex items-center justify-between py-3 text-sm">
            <div>
              <p>
                {m.home} <span className="text-muted">vs</span> {m.away}
              </p>
              <p className="text-xs text-muted">{m.league}</p>
            </div>
            <span className="text-xs text-muted">{m.time}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

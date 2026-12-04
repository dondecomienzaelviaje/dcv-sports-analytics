import { PageHeader } from "@/components/ui/PageHeader";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { StatCard } from "@/components/ui/StatCard";
import { UpcomingMatches } from "@/components/dashboard/UpcomingMatches";
import { ProbabilityPreview } from "@/components/dashboard/ProbabilityPreview";
import { ChallengeProgress } from "@/components/dashboard/ChallengeProgress";
import { DEMO_STATS } from "@/lib/demo-data";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Resumen general de tu actividad analítica."
        badge={<DemoBadge />}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {DEMO_STATS.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <UpcomingMatches />
        </div>
        <ProbabilityPreview />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChallengeProgress />
      </div>
    </>
  );
}

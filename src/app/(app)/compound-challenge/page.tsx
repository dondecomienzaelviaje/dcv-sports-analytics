import { Suspense } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardTitle } from "@/components/ui/Card";
import { CreateChallengeForm } from "@/components/challenge/CreateChallengeForm";
import { ChallengeCard } from "@/components/challenge/ChallengeCard";
import { createClient } from "@/lib/supabase/server";
import type { Challenge, ChallengeStep } from "@/lib/challenge";

type Row = Challenge & { challenge_steps: ChallengeStep[] };

async function ChallengeContent() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("challenges")
    .select("*, challenge_steps(*)")
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as Row[];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {error && <p className="text-sm text-red-400">No se pudieron cargar los retos.</p>}
        {!error && rows.length === 0 && (
          <Card>
            <p className="text-sm text-muted">
              Aún no tienes retos. Crea el primero con el formulario.
            </p>
          </Card>
        )}
        {rows.map(({ challenge_steps, ...challenge }) => (
          <ChallengeCard key={challenge.id} challenge={challenge} steps={challenge_steps ?? []} />
        ))}
      </div>

      <Card className="h-fit">
        <CardTitle>Nuevo reto</CardTitle>
        <CreateChallengeForm />
      </Card>
    </div>
  );
}

export default function CompoundChallengePage() {
  return (
    <>
      <PageHeader
        title="Compound Challenge"
        description="Define capital, cuota y pasos, y sigue tu progreso contra el plan."
      />
      <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
        <ChallengeContent />
      </Suspense>
    </>
  );
}
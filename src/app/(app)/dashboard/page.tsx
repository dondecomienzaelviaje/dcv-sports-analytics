import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { UpcomingMatches } from "@/components/dashboard/UpcomingMatches";
import { ProbabilityPreview } from "@/components/dashboard/ProbabilityPreview";
import { ChallengeProgress } from "@/components/dashboard/ChallengeProgress";
import { createClient } from "@/lib/supabase/server";
import { CURRENCIES, DEFAULT_CURRENCY, formatMoney } from "@/lib/format";
import type { Challenge, ChallengeStep } from "@/lib/challenge";

type EntryRow = {
  kind: "deposito" | "retiro" | "ajuste";
  amount: number | string;
  currency: string;
};
type ChallengeRow = Challenge & { challenge_steps: ChallengeStep[] };

async function DashboardData() {
  const supabase = createClient();
  const [entriesRes, challengesRes] = await Promise.all([
    supabase.from("bankroll_entries").select("kind, amount, currency"),
    supabase
      .from("challenges")
      .select("*, challenge_steps(*)")
      .eq("status", "activo")
      .order("created_at", { ascending: false }),
  ]);

  const failed = Boolean(entriesRes.error || challengesRes.error);
  const entries = (entriesRes.data ?? []) as EntryRow[];
  const challenges = (challengesRes.data ?? []) as ChallengeRow[];

  // Un saldo por moneda: nunca se mezclan ni se convierten.
  const balances = new Map<string, number>();
  for (const e of entries) {
    const a = Number(e.amount);
    balances.set(e.currency, (balances.get(e.currency) ?? 0) + (e.kind === "retiro" ? -a : a));
  }
  const balanceList = CURRENCIES.filter((c) => balances.has(c.code)).map((c) => ({
    code: c.code,
    value: balances.get(c.code) ?? 0,
  }));

  const latest = challenges[0];
  const { challenge_steps, ...latestChallenge } = latest ?? ({} as ChallengeRow);

  return (
    <>
      {failed && (
        <p className="mb-4 text-sm text-red-400">
          No se pudieron cargar algunos de tus datos. Recarga la página.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="text-xs text-muted">Mi banca</p>
          {balanceList.length === 0 ? (
            <>
              <p className="mt-2 text-2xl font-semibold">
                {formatMoney(0, DEFAULT_CURRENCY)}
              </p>
              <p className="mt-1 text-xs text-muted">Sin movimientos todavía</p>
            </>
          ) : (
            <ul className="mt-2 space-y-1">
              {balanceList.map((b) => (
                <li key={b.code} className="text-xl font-semibold">
                  {formatMoney(b.value, b.code)}
                </li>
              ))}
            </ul>
          )}
          <Link href="/mi-banca" className="mt-2 inline-block text-xs text-gold hover:underline">
            Ver Mi banca
          </Link>
        </Card>

        <StatCard
          label="Retos activos"
          value={String(challenges.length)}
          hint="Compound Challenge"
        />
        <StatCard
          label="Movimientos registrados"
          value={String(entries.length)}
          hint="En todas tus monedas"
        />
        <StatCard label="Partidos analizados" value="—" hint="Sin integración de datos" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <UpcomingMatches />
        </div>
        <ProbabilityPreview />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChallengeProgress
          challenge={latest ? (latestChallenge as Challenge) : null}
          steps={challenge_steps ?? []}
        />
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Resumen general de tu actividad analítica."
      />
      <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
        <DashboardData />
      </Suspense>
    </>
  );
}
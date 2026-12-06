import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardTitle } from "@/components/ui/Card";
import { ValueCard, type ValueMatch } from "@/components/value/ValueCard";
import { createClient } from "@/lib/supabase/server";

async function ValueContent() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("user_matches")
    .select(
      "id, kickoff, league:leagues(name), home:teams!user_matches_home_team_id_fkey(name), away:teams!user_matches_away_team_id_fkey(name), user_odds(bookmaker, home_odds, draw_odds, away_odds, captured_at)"
    )
    .eq("status", "programado")
    .order("kickoff", { ascending: true });

  const matches = (data ?? []) as unknown as ValueMatch[];

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle>Cómo leer esta pantalla</CardTitle>
        <div className="space-y-2 text-sm text-muted">
          <p>
            Compara las cuotas de las casas que registraste. La{" "}
            <span className="text-fg">referencia</span> es la probabilidad justa (sin el margen de
            la casa) de Pinnacle, si la registraste, o el promedio de todas las casas. Si una casa
            paga más de lo que indica la referencia, se resalta en dorado.
          </p>
          <p>
            Esta pantalla <span className="text-fg">no usa el modelo</span>: en las pruebas, el
            mercado fue más preciso que él. Una diferencia positiva no es una recomendación ni
            predice el resultado de un partido. La referencia es una estimación, las cuotas cambian
            y cada resultado puede salir distinto. Ningún resultado está garantizado.
          </p>
        </div>
      </Card>

      {error && <p className="text-sm text-red-400">No se pudieron cargar tus partidos.</p>}
      {!error && matches.length === 0 && (
        <Card>
          <p className="text-sm text-muted">
            No tienes partidos programados.{" "}
            <Link href="/partidos/mis-partidos" className="text-gold hover:underline">
              Registra uno
            </Link>{" "}
            con cuotas de varias casas.
          </p>
        </Card>
      )}
      {matches.map((m) => (
        <ValueCard key={m.id} match={m} />
      ))}
    </div>
  );
}

export default function ValueBetsPage() {
  return (
    <>
      <PageHeader
        title="Value Bets"
        description="Cuotas que pagan más que la referencia del mercado."
      />
      <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
        <ValueContent />
      </Suspense>
    </>
  );
}
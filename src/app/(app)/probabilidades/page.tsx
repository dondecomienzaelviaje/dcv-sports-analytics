import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardTitle } from "@/components/ui/Card";
import { PredictionCard, type PredMatch } from "@/components/probabilities/PredictionCard";
import { createClient } from "@/lib/supabase/server";

async function ProbabilitiesContent() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("user_matches")
    .select(
      "id, league_id, kickoff, league:leagues(name), home:teams!user_matches_home_team_id_fkey(name), away:teams!user_matches_away_team_id_fkey(name), user_odds(id, bookmaker, home_odds, draw_odds, away_odds, captured_at), match_predictions(p_home, p_draw, p_away, exp_home_goals, exp_away_goals, trained_until, model_version)"
    )
    .eq("status", "programado")
    .order("kickoff", { ascending: true });

  const matches = (data ?? []) as unknown as PredMatch[];

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle>Cómo leer esta pantalla</CardTitle>
        <div className="space-y-2 text-sm text-muted">
          <p>
            El <span className="text-fg">modelo</span> estima las probabilidades a partir de los
            goles de cada equipo en partidos pasados. El{" "}
            <span className="text-fg">mercado (justa)</span> es la probabilidad que implica tu
            última cuota registrada, sin el margen de la casa.
          </p>
          <p>
            En las pruebas con partidos que el modelo no había visto, mejoró un 7,5 % a una
            referencia sencilla. Pero en las cinco ligas europeas quedó por debajo de las cuotas de
            cierre de Pinnacle, así que una diferencia con la casa no es, por sí sola, una señal de
            apuesta. Ningún resultado está garantizado.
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
            para ver su estimación.
          </p>
        </Card>
      )}
      {matches.map((m) => (
        <PredictionCard key={m.id} match={m} />
      ))}
    </div>
  );
}

export default function ProbabilidadesPage() {
  return (
    <>
      <PageHeader
        title="Probabilidades"
        description="Estimación del modelo frente a las cuotas que registras."
      />
      <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
        <ProbabilitiesContent />
      </Suspense>
    </>
  );
}
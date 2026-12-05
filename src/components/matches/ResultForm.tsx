"use client";
import { useActionState } from "react";
import { setResult, type MatchState } from "@/app/(app)/partidos/mis-partidos/actions";

const goalClass =
  "w-16 rounded-lg border border-border bg-surface-2 px-3 py-2 text-center text-sm outline-none transition-colors focus:border-gold/60";

export function ResultForm({
  matchId,
  homeName,
  awayName,
}: {
  matchId: string;
  homeName: string;
  awayName: string;
}) {
  const [state, formAction, pending] = useActionState(setResult, {} as MatchState);

  return (
    <form action={formAction} className="mt-3 space-y-3">
      <input type="hidden" name="user_match_id" value={matchId} />

      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1 truncate text-right text-sm">{homeName}</span>
        <input
          name="home_goals"
          type="number"
          min="0"
          max="30"
          step="1"
          required
          className={goalClass}
          aria-label={`Goles de ${homeName}`}
        />
        <span className="text-muted">-</span>
        <input
          name="away_goals"
          type="number"
          min="0"
          max="30"
          step="1"
          required
          className={goalClass}
          aria-label={`Goles de ${awayName}`}
        />
        <span className="min-w-0 flex-1 truncate text-sm">{awayName}</span>
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-gold/50 px-4 py-2 text-sm text-gold transition-colors hover:bg-gold-soft disabled:opacity-60"
      >
        {pending ? "Guardando…" : "Guardar resultado"}
      </button>
    </form>
  );
}
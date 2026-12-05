"use client";
import { useActionState, useId } from "react";
import { addOdds, type MatchState } from "@/app/(app)/partidos/mis-partidos/actions";
import { BOOKMAKER_SUGGESTIONS } from "@/lib/odds";

const inputClass =
  "w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-gold/60";

export function OddsForm({ matchId }: { matchId: string }) {
  const [state, formAction, pending] = useActionState(addOdds, {} as MatchState);
  const listId = useId();

  return (
    <form action={formAction} className="mt-3 space-y-3">
      <input type="hidden" name="user_match_id" value={matchId} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <input
            name="bookmaker"
            type="text"
            list={listId}
            maxLength={40}
            required
            placeholder="Casa de apuestas"
            className={inputClass}
            aria-label="Casa de apuestas"
          />
          <datalist id={listId}>
            {BOOKMAKER_SUGGESTIONS.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
        </div>
        <input
          name="note"
          type="text"
          maxLength={120}
          placeholder="Nota (opcional)"
          className={inputClass}
          aria-label="Nota"
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <input
          name="home_odds"
          type="text"
          inputMode="decimal"
          required
          placeholder="Local"
          className={inputClass}
          aria-label="Cuota local"
        />
        <input
          name="draw_odds"
          type="text"
          inputMode="decimal"
          required
          placeholder="Empate"
          className={inputClass}
          aria-label="Cuota empate"
        />
        <input
          name="away_odds"
          type="text"
          inputMode="decimal"
          required
          placeholder="Visitante"
          className={inputClass}
          aria-label="Cuota visitante"
        />
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      {state.ok && <p className="text-sm text-muted">Cuotas guardadas.</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-gold/50 px-4 py-2 text-sm text-gold transition-colors hover:bg-gold-soft disabled:opacity-60"
      >
        {pending ? "Guardando…" : "Guardar cuotas"}
      </button>
    </form>
  );
}
"use client";
import { useActionState } from "react";
import { addStep, type ChallengeState } from "@/app/(app)/compound-challenge/actions";

const inputClass =
  "w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-gold/60";

type Props = { challengeId: string; stepNumber: number; expectedBank: number };

export function StepForm({ challengeId, stepNumber, expectedBank }: Props) {
  const [state, formAction, pending] = useActionState(addStep, {} as ChallengeState);

  return (
    <form action={formAction} className="mt-4 space-y-3 border-t border-border pt-4">
      <p className="text-xs text-muted">Registrar paso {stepNumber}</p>
      <input type="hidden" name="challenge_id" value={challengeId} />

      <div className="grid gap-3 sm:grid-cols-3">
        <select name="result" defaultValue="ganado" className={inputClass} aria-label="Resultado">
          <option value="ganado">Ganado</option>
          <option value="perdido">Perdido</option>
        </select>
        <input
          name="bank_after"
          type="number"
          step="0.01"
          min="0"
          placeholder={`Saldo (auto: ${expectedBank.toFixed(2)})`}
          className={inputClass}
          aria-label="Saldo después del paso"
        />
        <input
          name="note"
          type="text"
          maxLength={120}
          placeholder="Nota (opcional)"
          className={inputClass}
          aria-label="Nota"
        />
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-gold/50 px-4 py-2 text-sm text-gold transition-colors hover:bg-gold-soft disabled:opacity-60"
      >
        {pending ? "Guardando…" : "Registrar paso"}
      </button>
    </form>
  );
}
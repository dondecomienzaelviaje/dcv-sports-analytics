"use client";
import { useActionState, useState } from "react";
import {
  createChallenge,
  type ChallengeState,
} from "@/app/(app)/compound-challenge/actions";
import {
  formatPercent,
  impliedCompletionProbability,
  plannedBank,
} from "@/lib/challenge";
import { CURRENCIES, DEFAULT_CURRENCY, formatMoney } from "@/lib/format";

const inputClass =
  "w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-gold/60";

export function CreateChallengeForm() {
  const [state, formAction, pending] = useActionState(createChallenge, {} as ChallengeState);
  const [currency, setCurrency] = useState<string>(DEFAULT_CURRENCY);
  const [start, setStart] = useState("100000");
  const [odds, setOdds] = useState("1.50");
  const [steps, setSteps] = useState("10");

  const s = Number(start);
  const o = Number(odds);
  const n = Number(steps);
  const valid = s > 0 && o > 1 && Number.isInteger(n) && n >= 1 && n <= 50;
  const target = valid ? plannedBank(s, o, n) : null;
  const prob = valid ? impliedCompletionProbability(o, n) : null;
  const tooBig = target !== null && target > 1_000_000_000_000;

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="name" className="mb-1 block text-xs text-muted">
          Nombre del reto
        </label>
        <input id="name" name="name" type="text" required maxLength={60} className={inputClass} />
      </div>

      <div>
        <label htmlFor="currency" className="mb-1 block text-xs text-muted">
          Moneda
        </label>
        <select
          id="currency"
          name="currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className={inputClass}
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="start_amount" className="mb-1 block text-xs text-muted">
            Capital inicial
          </label>
          <input
            id="start_amount"
            name="start_amount"
            type="number"
            step="0.01"
            min="0.01"
            required
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="odds" className="mb-1 block text-xs text-muted">
            Cuota por paso
          </label>
          <input
            id="odds"
            name="odds"
            type="number"
            step="0.01"
            min="1.01"
            max="20"
            required
            value={odds}
            onChange={(e) => setOdds(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="total_steps" className="mb-1 block text-xs text-muted">
          Número de pasos
        </label>
        <input
          id="total_steps"
          name="total_steps"
          type="number"
          step="1"
          min="1"
          max="50"
          required
          value={steps}
          onChange={(e) => setSteps(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="rounded-lg border border-border bg-surface-2 p-3 text-xs">
        <p className="text-muted">Meta calculada</p>
        <p className="mt-1 text-lg font-semibold">
          {target === null ? "—" : tooBig ? "Demasiado grande" : formatMoney(target, currency)}
        </p>
        {prob !== null && !tooBig && (
          <p className="mt-2 text-muted">
            Probabilidad implícita de completarlo: {formatPercent(prob)}
          </p>
        )}
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-gold px-3 py-2 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Creando…" : "Crear reto"}
      </button>
    </form>
  );
}
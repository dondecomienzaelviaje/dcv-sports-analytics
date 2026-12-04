"use client";
import { useActionState } from "react";
import { addEntry, type BankrollState } from "@/app/(app)/mi-banca/actions";
import { CURRENCIES, DEFAULT_CURRENCY } from "@/lib/format";

const inputClass =
  "w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-gold/60";

export function EntryForm() {
  const [state, formAction, pending] = useActionState(addEntry, {} as BankrollState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="kind" className="mb-1 block text-xs text-muted">
            Tipo
          </label>
          <select id="kind" name="kind" defaultValue="deposito" className={inputClass}>
            <option value="deposito">Depósito</option>
            <option value="retiro">Retiro</option>
            <option value="ajuste">Ajuste</option>
          </select>
        </div>
        <div>
          <label htmlFor="currency" className="mb-1 block text-xs text-muted">
            Moneda
          </label>
          <select id="currency" name="currency" defaultValue={DEFAULT_CURRENCY} className={inputClass}>
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="amount" className="mb-1 block text-xs text-muted">
          Monto
        </label>
        <input
          id="amount"
          name="amount"
          type="number"
          step="0.01"
          inputMode="decimal"
          required
          placeholder="0.00"
          className={inputClass}
        />
        <p className="mt-1 text-[11px] text-muted">
          En un ajuste puedes usar un monto negativo para restar.
        </p>
      </div>

      <div>
        <label htmlFor="note" className="mb-1 block text-xs text-muted">
          Nota (opcional)
        </label>
        <input id="note" name="note" type="text" maxLength={120} className={inputClass} />
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-gold px-3 py-2 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Guardando…" : "Registrar movimiento"}
      </button>
    </form>
  );
}
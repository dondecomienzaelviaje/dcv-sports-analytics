import { Suspense } from "react";
import { Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardTitle } from "@/components/ui/Card";
import { EntryForm } from "@/components/bankroll/EntryForm";
import { createClient } from "@/lib/supabase/server";
import { CURRENCIES, DEFAULT_CURRENCY, formatMoney } from "@/lib/format";
import { deleteEntry } from "./actions";

type Entry = {
  id: string;
  kind: "deposito" | "retiro" | "ajuste";
  amount: number | string;
  currency: string;
  note: string | null;
  created_at: string;
};

const KIND_LABEL = { deposito: "Depósito", retiro: "Retiro", ajuste: "Ajuste" } as const;

function signed(e: Entry) {
  const a = Number(e.amount);
  return e.kind === "retiro" ? -a : a;
}

async function BankrollContent() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("bankroll_entries")
    .select("id, kind, amount, currency, note, created_at")
    .order("created_at", { ascending: false });

  const entries = (data ?? []) as Entry[];

  // Un saldo por moneda: nunca se mezclan ni se convierten.
  const balances = new Map<string, number>();
  for (const e of entries) {
    balances.set(e.currency, (balances.get(e.currency) ?? 0) + signed(e));
  }
  const balanceList = CURRENCIES.filter((c) => balances.has(c.code)).map((c) => ({
    code: c.code,
    value: balances.get(c.code) ?? 0,
  }));
  if (balanceList.length === 0) balanceList.push({ code: DEFAULT_CURRENCY, value: 0 });

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="grid gap-4 sm:grid-cols-2">
          {balanceList.map((b) => (
            <Card key={b.code}>
              <p className="text-xs text-muted">Saldo en {b.code}</p>
              <p className="mt-2 text-3xl font-semibold">{formatMoney(b.value, b.code)}</p>
            </Card>
          ))}
        </div>
        <p className="text-xs text-muted">
          {entries.length} {entries.length === 1 ? "movimiento" : "movimientos"} registrados. Cada
          moneda lleva su propio saldo, sin conversión.
        </p>

        <Card>
          <CardTitle>Movimientos</CardTitle>
          {error && (
            <p className="text-sm text-red-400">No se pudieron cargar los movimientos.</p>
          )}
          {!error && entries.length === 0 && (
            <p className="text-sm text-muted">Aún no hay movimientos. Registra el primero.</p>
          )}
          <ul className="divide-y divide-border">
            {entries.map((e) => {
              const value = signed(e);
              return (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate">
                      {KIND_LABEL[e.kind]}
                      {e.note ? <span className="text-muted"> · {e.note}</span> : null}
                    </p>
                    <p className="text-xs text-muted">
                      {new Date(e.created_at).toLocaleDateString("es-CO", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={value < 0 ? "text-red-400" : "text-fg"}>
                      {formatMoney(value, e.currency)}
                    </span>
                    <form action={deleteEntry}>
                      <input type="hidden" name="id" value={e.id} />
                      <button
                        type="submit"
                        aria-label="Eliminar movimiento"
                        className="text-muted transition-colors hover:text-fg"
                      >
                        <Trash2 size={16} strokeWidth={1.75} />
                      </button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Card className="h-fit">
        <CardTitle>Nuevo movimiento</CardTitle>
        <EntryForm />
      </Card>
    </div>
  );
}

export default function MiBancaPage() {
  return (
    <>
      <PageHeader title="Mi banca" description="Control de capital y movimientos." />
      <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
        <BankrollContent />
      </Suspense>
    </>
  );
}
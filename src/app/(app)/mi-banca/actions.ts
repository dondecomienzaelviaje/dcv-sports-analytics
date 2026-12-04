"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isCurrency } from "@/lib/format";

export type BankrollState = { error?: string; ok?: boolean };

export async function addEntry(
  _prev: BankrollState,
  formData: FormData
): Promise<BankrollState> {
  const kind = String(formData.get("kind") ?? "");
  const currency = String(formData.get("currency") ?? "");
  const amount = Number(formData.get("amount"));
  const note = String(formData.get("note") ?? "").trim() || null;

  if (!["deposito", "retiro", "ajuste"].includes(kind)) {
    return { error: "Tipo de movimiento no válido." };
  }
  if (!isCurrency(currency)) {
    return { error: "Moneda no válida." };
  }
  if (!Number.isFinite(amount) || amount === 0) {
    return { error: "Ingresa un monto válido." };
  }
  if (kind !== "ajuste" && amount < 0) {
    return { error: "El monto debe ser positivo." };
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("bankroll_entries")
    .insert({ kind, amount, note, currency });

  if (error) {
    console.error("addEntry:", error);
    return { error: "No se pudo guardar el movimiento." };
  }

  revalidatePath("/mi-banca");
  return { ok: true };
}

export async function deleteEntry(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = createClient();
  const { error } = await supabase.from("bankroll_entries").delete().eq("id", id);
  if (error) console.error("deleteEntry:", error);
  revalidatePath("/mi-banca");
}
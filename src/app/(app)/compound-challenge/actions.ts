"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { round2 } from "@/lib/challenge";
import { isCurrency } from "@/lib/format";

export type ChallengeState = { error?: string; ok?: boolean };

const PATH = "/compound-challenge";

export async function createChallenge(
  _prev: ChallengeState,
  formData: FormData
): Promise<ChallengeState> {
  const name = String(formData.get("name") ?? "").trim();
  const currency = String(formData.get("currency") ?? "");
  const start = Number(formData.get("start_amount"));
  const odds = Number(formData.get("odds"));
  const steps = Number(formData.get("total_steps"));

  if (!name || name.length > 60) return { error: "Escribe un nombre (máximo 60 caracteres)." };
  if (!isCurrency(currency)) return { error: "Moneda no válida." };
  if (!Number.isFinite(start) || start <= 0) return { error: "El capital inicial debe ser mayor que 0." };
  if (!Number.isFinite(odds) || odds <= 1 || odds > 20) {
    return { error: "La cuota debe estar entre 1.01 y 20." };
  }
  if (!Number.isInteger(steps) || steps < 1 || steps > 50) {
    return { error: "Los pasos deben ser un número entero entre 1 y 50." };
  }
  if (start * odds ** steps > 1_000_000_000_000) {
    return { error: "La meta resultante es demasiado grande. Reduce la cuota o los pasos." };
  }

  const supabase = createClient();
  const { error } = await supabase.from("challenges").insert({
    name,
    currency,
    start_amount: start,
    odds: round2(odds),
    total_steps: steps,
  });

  if (error) {
    console.error("createChallenge:", error);
    return { error: "No se pudo crear el reto." };
  }

  revalidatePath(PATH);
  return { ok: true };
}

export async function addStep(
  _prev: ChallengeState,
  formData: FormData
): Promise<ChallengeState> {
  const challengeId = String(formData.get("challenge_id") ?? "");
  const result = String(formData.get("result") ?? "");
  const note = String(formData.get("note") ?? "").trim() || null;
  const rawBank = String(formData.get("bank_after") ?? "").trim();

  if (!["ganado", "perdido"].includes(result)) return { error: "Resultado no válido." };

  const supabase = createClient();

  const { data: challenge, error: cErr } = await supabase
    .from("challenges")
    .select("id, start_amount, odds, total_steps, status")
    .eq("id", challengeId)
    .single();
  if (cErr || !challenge) return { error: "No se encontró el reto." };
  if (challenge.status !== "activo") return { error: "Este reto ya no está activo." };

  const { data: last } = await supabase
    .from("challenge_steps")
    .select("step_number, bank_after")
    .eq("challenge_id", challengeId)
    .order("step_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  const stepNumber = (last?.step_number ?? 0) + 1;
  if (stepNumber > challenge.total_steps) return { error: "El reto ya tiene todos sus pasos." };

  const previousBank = Number(last?.bank_after ?? challenge.start_amount);
  let bankAfter: number;
  if (rawBank === "") {
    bankAfter = result === "ganado" ? round2(previousBank * Number(challenge.odds)) : 0;
  } else {
    bankAfter = Number(rawBank);
    if (!Number.isFinite(bankAfter) || bankAfter < 0) return { error: "El saldo no es válido." };
  }

  const { error } = await supabase.from("challenge_steps").insert({
    challenge_id: challengeId,
    step_number: stepNumber,
    result,
    bank_after: bankAfter,
    note,
  });
  if (error) {
    console.error("addStep:", error);
    return { error: "No se pudo registrar el paso." };
  }

  const newStatus =
    result === "perdido" ? "fallido" : stepNumber === challenge.total_steps ? "completado" : null;
  if (newStatus) {
    await supabase.from("challenges").update({ status: newStatus }).eq("id", challengeId);
  }

  revalidatePath(PATH);
  return { ok: true };
}

export async function abandonChallenge(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = createClient();
  const { error } = await supabase
    .from("challenges")
    .update({ status: "abandonado" })
    .eq("id", id)
    .eq("status", "activo");
  if (error) console.error("abandonChallenge:", error);
  revalidatePath(PATH);
}

export async function deleteChallenge(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = createClient();
  const { error } = await supabase.from("challenges").delete().eq("id", id);
  if (error) console.error("deleteChallenge:", error);
  revalidatePath(PATH);
}
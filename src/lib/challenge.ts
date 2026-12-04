export type ChallengeStatus = "activo" | "completado" | "fallido" | "abandonado";

export type Challenge = {
  id: string;
  name: string;
  start_amount: number | string;
  odds: number | string;
  total_steps: number;
  target_amount: number | string;
  status: ChallengeStatus;
  currency: string;
  created_at: string;
};

export type ChallengeStep = {
  id: string;
  challenge_id: string;
  step_number: number;
  result: "ganado" | "perdido";
  bank_after: number | string;
  note: string | null;
  created_at: string;
};

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

// Saldo que el plan prevé después de `step` pasos ganados.
export function plannedBank(start: number, odds: number, step: number) {
  return round2(start * odds ** step);
}

// Probabilidad de ganar todos los pasos si la cuota fuera "justa"
// (sin margen de la casa): cada paso tendría probabilidad 1/cuota.
// En la práctica es menor, porque las cuotas reales incluyen margen.
export function impliedCompletionProbability(odds: number, steps: number) {
  return 1 / odds ** steps;
}

export function formatPercent(p: number) {
  const pct = p * 100;
  if (pct < 0.01) return "<0.01%";
  return `${pct.toFixed(pct >= 10 ? 1 : 2)}%`;
}
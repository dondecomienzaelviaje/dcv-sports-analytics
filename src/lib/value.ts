import { fairProbabilities } from "@/lib/odds";

export type RawOdds = {
  bookmaker: string;
  home_odds: number | string;
  draw_odds: number | string;
  away_odds: number | string;
  captured_at: string;
};

export type Book = {
  bookmaker: string;
  odds: [number, number, number];
  capturedAt: string;
};

export type Outcome = {
  label: "Local" | "Empate" | "Visitante";
  refProb: number;
  bestOdds: number;
  bestBookmaker: string;
  ev: number;
};

export type Evaluation = {
  referenceLabel: string;
  outcomes: Outcome[];
  books: Book[];
  spreadHours: number;
};

// A partir de esta diferencia se resalta la cuota.
export const EV_THRESHOLD = 0.02;
const LABELS = ["Local", "Empate", "Visitante"] as const;

// Para cada casa se usa solo la toma más reciente.
export function latestPerBookmaker(rows: RawOdds[]): Book[] {
  const byName = new Map<string, Book>();
  for (const r of rows) {
    const key = r.bookmaker.trim().toLowerCase();
    const book: Book = {
      bookmaker: r.bookmaker.trim(),
      odds: [Number(r.home_odds), Number(r.draw_odds), Number(r.away_odds)],
      capturedAt: r.captured_at,
    };
    const prev = byName.get(key);
    if (!prev || new Date(book.capturedAt) > new Date(prev.capturedAt)) byName.set(key, book);
  }
  return [...byName.values()];
}

function fair(b: Book): [number, number, number] {
  const f = fairProbabilities(b.odds[0], b.odds[1], b.odds[2]);
  return [f.home, f.draw, f.away];
}

export function evaluate(books: Book[]): Evaluation | null {
  if (books.length < 2) return null;

  const pinnacle = books.find((b) => b.bookmaker.toLowerCase() === "pinnacle");
  let reference: [number, number, number];
  let referenceLabel: string;
  let candidates: Book[];

  if (pinnacle) {
    reference = fair(pinnacle);
    referenceLabel = "Pinnacle, sin margen";
    candidates = books.filter((b) => b !== pinnacle);
  } else {
    const all = books.map(fair);
    reference = [0, 1, 2].map(
      (i) => all.reduce((sum, f) => sum + f[i], 0) / all.length
    ) as [number, number, number];
    referenceLabel = `Promedio de ${books.length} casas, sin margen`;
    candidates = books;
  }

  const outcomes: Outcome[] = LABELS.map((label, i) => {
    const best = candidates.reduce((a, b) => (b.odds[i] > a.odds[i] ? b : a));
    return {
      label,
      refProb: reference[i],
      bestOdds: best.odds[i],
      bestBookmaker: best.bookmaker,
      ev: reference[i] * best.odds[i] - 1,
    };
  });

  const times = books.map((b) => new Date(b.capturedAt).getTime());
  const spreadHours = (Math.max(...times) - Math.min(...times)) / 3_600_000;
  return { referenceLabel, outcomes, books, spreadHours };
}
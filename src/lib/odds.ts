// Probabilidad implícita de una cuota (incluye el margen de la casa).
export function impliedProbability(odds: number) {
    return 1 / odds;
  }
  
  // Suma de las tres probabilidades implícitas. Siempre es mayor que 1:
  // el exceso es el margen de la casa.
  export function overround(home: number, draw: number, away: number) {
    return 1 / home + 1 / draw + 1 / away;
  }
  
  export function marginPercent(home: number, draw: number, away: number) {
    return (overround(home, draw, away) - 1) * 100;
  }
  
  // Probabilidades "justas": las implícitas sin el margen de la casa.
  export function fairProbabilities(home: number, draw: number, away: number) {
    const total = overround(home, draw, away);
    return {
      home: 1 / home / total,
      draw: 1 / draw / total,
      away: 1 / away / total,
    };
  }
  
  export function formatPct(p: number, digits = 1) {
    return `${(p * 100).toFixed(digits)}%`;
  }
  
  export const BOOKMAKER_SUGGESTIONS = [
    "BetPlay",
    "Wplay",
    "Codere",
    "Rushbet",
    "Betano",
    "Bet365",
    "Pinnacle",
  ];
// TODOS LOS DATOS DE ESTE ARCHIVO SON DE DEMOSTRACIÓN (ficticios).
export const DEMO_STATS = [
  { label: "Partidos analizados", value: "—", hint: "Sin integración de datos" },
  { label: "Probabilidad media", value: "—", hint: "Pendiente de modelo" },
  { label: "Oportunidades detectadas", value: "—", hint: "Pendiente de modelo" },
  { label: "Banca (demo)", value: "$1,000", hint: "Valor ilustrativo" },
];

export const DEMO_MATCHES = [
  { id: 1, home: "Equipo Demo A", away: "Equipo Demo B", league: "Liga Demo", time: "--:--" },
  { id: 2, home: "Equipo Demo C", away: "Equipo Demo D", league: "Liga Demo", time: "--:--" },
  { id: 3, home: "Equipo Demo E", away: "Equipo Demo F", league: "Liga Demo", time: "--:--" },
];

export const DEMO_PROBABILITY = { home: 40, draw: 30, away: 30 };

export const DEMO_CHALLENGE = {
  startBank: 100,
  currentBank: 100,
  targetBank: 1000,
  step: 0,
  totalSteps: 10,
};

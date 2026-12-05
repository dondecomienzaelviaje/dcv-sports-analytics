"use client";
import { useActionState, useId, useState } from "react";
import { createUserMatch, type MatchState } from "@/app/(app)/partidos/mis-partidos/actions";
import {
  BOOKMAKER_SUGGESTIONS,
  fairProbabilities,
  formatPct,
  marginPercent,
} from "@/lib/odds";

export type LeagueOption = { id: number; name: string };
export type TeamOption = { id: number; name: string };

const inputClass =
  "w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-gold/60";

function num(raw: string) {
  return Number(raw.trim().replace(",", "."));
}

export function CreateMatchForm({
  leagues,
  teamsByLeague,
}: {
  leagues: LeagueOption[];
  teamsByLeague: Record<number, TeamOption[]>;
}) {
  const [state, formAction, pending] = useActionState(createUserMatch, {} as MatchState);
  const [leagueId, setLeagueId] = useState<number>(leagues[0]?.id ?? 0);
  const [odds, setOdds] = useState({ home: "", draw: "", away: "" });
  const listId = useId();
    // Tras guardar, React vacía el formulario. Se reinicia también el estado
  // para que la liga mostrada y la lista de equipos no queden desfasadas.
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    if (state.ok) {
      setLeagueId(leagues[0]?.id ?? 0);
      setOdds({ home: "", draw: "", away: "" });
    }
  }

  const teams = teamsByLeague[leagueId] ?? [];
  const h = num(odds.home);
  const d = num(odds.draw);
  const a = num(odds.away);
  const ready = h > 1 && d > 1 && a > 1;
  const fair = ready ? fairProbabilities(h, d, a) : null;

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="league_id" className="mb-1 block text-xs text-muted">
          Liga
        </label>
        <select
          id="league_id"
          name="league_id"
          value={leagueId}
          onChange={(e) => setLeagueId(Number(e.target.value))}
          className={inputClass}
        >
          {leagues.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="home_team_id" className="mb-1 block text-xs text-muted">
          Local
        </label>
        <select
          key={`home-${leagueId}`}
          id="home_team_id"
          name="home_team_id"
          defaultValue=""
          required
          className={inputClass}
        >
          <option value="" disabled>
            Elige el equipo local
          </option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="away_team_id" className="mb-1 block text-xs text-muted">
          Visitante
        </label>
        <select
          key={`away-${leagueId}`}
          id="away_team_id"
          name="away_team_id"
          defaultValue=""
          required
          className={inputClass}
        >
          <option value="" disabled>
            Elige el equipo visitante
          </option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="kickoff" className="mb-1 block text-xs text-muted">
          Fecha y hora (hora de Colombia)
        </label>
        <input id="kickoff" name="kickoff" type="datetime-local" required className={inputClass} />
      </div>

      <div className="rounded-lg border border-border p-3">
        <p className="mb-3 text-xs text-muted">Cuotas (opcional, puedes agregarlas después)</p>
        <div className="space-y-3">
          <div>
            <label htmlFor="bookmaker" className="mb-1 block text-xs text-muted">
              Casa de apuestas
            </label>
            <input
              id="bookmaker"
              name="bookmaker"
              type="text"
              list={listId}
              maxLength={40}
              className={inputClass}
            />
            <datalist id={listId}>
              {BOOKMAKER_SUGGESTIONS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="home_odds" className="mb-1 block text-xs text-muted">
                Local
              </label>
              <input
                id="home_odds"
                name="home_odds"
                type="text"
                inputMode="decimal"
                value={odds.home}
                onChange={(e) => setOdds({ ...odds, home: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="draw_odds" className="mb-1 block text-xs text-muted">
                Empate
              </label>
              <input
                id="draw_odds"
                name="draw_odds"
                type="text"
                inputMode="decimal"
                value={odds.draw}
                onChange={(e) => setOdds({ ...odds, draw: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="away_odds" className="mb-1 block text-xs text-muted">
                Visitante
              </label>
              <input
                id="away_odds"
                name="away_odds"
                type="text"
                inputMode="decimal"
                value={odds.away}
                onChange={(e) => setOdds({ ...odds, away: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          {fair && (
            <p className="text-xs text-muted">
              Margen de la casa: {marginPercent(h, d, a).toFixed(1)}% · Probabilidades justas:
              local {formatPct(fair.home)}, empate {formatPct(fair.draw)}, visitante{" "}
              {formatPct(fair.away)}
            </p>
          )}
        </div>
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      {state.ok && <p className="text-sm text-muted">Partido guardado.</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-gold px-3 py-2 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Guardando…" : "Guardar partido"}
      </button>
    </form>
  );
}
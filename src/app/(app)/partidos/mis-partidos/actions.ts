"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type MatchState = { error?: string; ok?: boolean };

const PATH = "/partidos/mis-partidos";

function posInt(raw: FormDataEntryValue | null) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parseOdds(raw: FormDataEntryValue | null) {
  const n = Number(String(raw ?? "").trim().replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

function validOdds(n: number) {
  return n > 1 && n <= 1000;
}

// El formulario envía "AAAA-MM-DDTHH:mm" sin zona horaria.
// Se interpreta como hora de Colombia (UTC-5, que no cambia en el año).
function parseKickoff(raw: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)) return null;
  const d = new Date(`${raw}:00-05:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const ODDS_ERROR = "Para guardar cuotas completa la casa y las tres cuotas (entre 1.01 y 1000).";
// Un equipo "juega" en una liga si aparece en al menos un partido de esa liga.
async function teamPlaysInLeague(leagueId: number, teamId: number) {
  const supabase = createClient();
  const { count, error } = await supabase
    .from("matches")
    .select("id", { count: "exact", head: true })
    .eq("league_id", leagueId)
    .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`);
  if (error) return null;
  return (count ?? 0) > 0;
}
export async function createUserMatch(
  _prev: MatchState,
  formData: FormData
): Promise<MatchState> {
  const leagueId = posInt(formData.get("league_id"));
  const homeId = posInt(formData.get("home_team_id"));
  const awayId = posInt(formData.get("away_team_id"));
  const kickoff = parseKickoff(String(formData.get("kickoff") ?? ""));

  if (!leagueId || !homeId || !awayId) return { error: "Elige la liga y los dos equipos." };
  if (homeId === awayId) return { error: "El local y el visitante deben ser equipos distintos." };
  if (!kickoff) return { error: "Escribe una fecha y hora válidas." };
  const [homeOk, awayOk] = await Promise.all([
    teamPlaysInLeague(leagueId, homeId),
    teamPlaysInLeague(leagueId, awayId),
  ]);
  if (homeOk === null || awayOk === null) {
    return { error: "No se pudieron validar los equipos. Intenta de nuevo." };
  }
  if (!homeOk || !awayOk) {
    return { error: "Uno de los equipos no juega en la liga elegida. Revisa la liga y los equipos." };
  }
  // Las cuotas iniciales son opcionales, pero si se llena una parte, deben ir completas.
  const bookmaker = String(formData.get("bookmaker") ?? "").trim();
  const rawOdds = ["home_odds", "draw_odds", "away_odds"].map((k) =>
    String(formData.get(k) ?? "").trim()
  );
  const wantsOdds = bookmaker !== "" || rawOdds.some((v) => v !== "");

  let odds: { bookmaker: string; home_odds: number; draw_odds: number; away_odds: number } | null =
    null;
  if (wantsOdds) {
    const [h, d, a] = [
      parseOdds(formData.get("home_odds")),
      parseOdds(formData.get("draw_odds")),
      parseOdds(formData.get("away_odds")),
    ];
    if (!bookmaker || bookmaker.length > 40 || !validOdds(h) || !validOdds(d) || !validOdds(a)) {
      return { error: ODDS_ERROR };
    }
    odds = { bookmaker, home_odds: h, draw_odds: d, away_odds: a };
  }

  const supabase = createClient();
  const { data: match, error } = await supabase
    .from("user_matches")
    .insert({ league_id: leagueId, home_team_id: homeId, away_team_id: awayId, kickoff })
    .select("id")
    .single();

  if (error || !match) {
    console.error("createUserMatch:", error);
    return { error: "No se pudo guardar el partido." };
  }

  if (odds) {
    const { error: oddsError } = await supabase
      .from("user_odds")
      .insert({ user_match_id: match.id, ...odds });
    if (oddsError) {
      console.error("createUserMatch (cuotas):", oddsError);
      revalidatePath(PATH);
      return {
        error: "El partido se guardó, pero no se pudieron guardar las cuotas. Agrégalas desde el partido.",
      };
    }
  }

  revalidatePath(PATH);
  return { ok: true };
}

export async function addOdds(_prev: MatchState, formData: FormData): Promise<MatchState> {
  const matchId = String(formData.get("user_match_id") ?? "");
  const bookmaker = String(formData.get("bookmaker") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim() || null;
  const [h, d, a] = [
    parseOdds(formData.get("home_odds")),
    parseOdds(formData.get("draw_odds")),
    parseOdds(formData.get("away_odds")),
  ];

  if (!matchId) return { error: "No se encontró el partido." };
  if (!bookmaker || bookmaker.length > 40 || !validOdds(h) || !validOdds(d) || !validOdds(a)) {
    return { error: ODDS_ERROR };
  }

  const supabase = createClient();
  const { error } = await supabase.from("user_odds").insert({
    user_match_id: matchId,
    bookmaker,
    home_odds: h,
    draw_odds: d,
    away_odds: a,
    note,
  });
  if (error) {
    console.error("addOdds:", error);
    return { error: "No se pudieron guardar las cuotas." };
  }

  revalidatePath(PATH);
  return { ok: true };
}

export async function setResult(_prev: MatchState, formData: FormData): Promise<MatchState> {
  const matchId = String(formData.get("user_match_id") ?? "");
  const home = Number(formData.get("home_goals"));
  const away = Number(formData.get("away_goals"));

  if (!matchId) return { error: "No se encontró el partido." };
  if (![home, away].every((g) => Number.isInteger(g) && g >= 0 && g <= 30)) {
    return { error: "Los goles deben ser números enteros entre 0 y 30." };
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("user_matches")
    .update({ status: "finalizado", home_goals: home, away_goals: away })
    .eq("id", matchId);
  if (error) {
    console.error("setResult:", error);
    return { error: "No se pudo guardar el resultado." };
  }

  revalidatePath(PATH);
  return { ok: true };
}

export async function cancelUserMatch(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = createClient();
  const { error } = await supabase
    .from("user_matches")
    .update({ status: "cancelado" })
    .eq("id", id)
    .eq("status", "programado");
  if (error) console.error("cancelUserMatch:", error);
  revalidatePath(PATH);
}

export async function deleteUserMatch(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = createClient();
  const { error } = await supabase.from("user_matches").delete().eq("id", id);
  if (error) console.error("deleteUserMatch:", error);
  revalidatePath(PATH);
}

export async function deleteOdds(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = createClient();
  const { error } = await supabase.from("user_odds").delete().eq("id", id);
  if (error) console.error("deleteOdds:", error);
  revalidatePath(PATH);
}
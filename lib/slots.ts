import { supabase } from "./supabase";

export const TZ = "America/Argentina/Buenos_Aires";
const OFFSET = "-03:00"; // Argentina no usa horario de verano

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const pad = (n: number) => String(n).padStart(2, "0");

export async function freeSlots(professionalId: string, day: string, durationMin: number) {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  const [hours, holiday, busy] = await Promise.all([
    supabase.from("business_hours").select("opens, closes").eq("weekday", weekday).order("opens"),
    supabase.from("holidays").select("day").eq("day", day),
    supabase.rpc("busy_slots", { p_professional: professionalId, p_day: day }),
  ]);
  const error = hours.error ?? holiday.error ?? busy.error;
  if (error) throw error;
  if (holiday.data!.length) return [];

  const taken = (busy.data as { starts_at: string; ends_at: string }[]).map((b) => [
    Date.parse(b.starts_at),
    Date.parse(b.ends_at),
  ]);
  const slots: { label: string; iso: string }[] = [];
  for (const h of hours.data!) {
    for (let m = toMin(h.opens); m + durationMin <= toMin(h.closes); m += 30) {
      const label = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
      const iso = `${day}T${label}:00${OFFSET}`;
      const start = Date.parse(iso);
      const end = start + durationMin * 60_000;
      if (start > Date.now() && !taken.some(([s, e]) => start < e && end > s)) {
        slots.push({ label, iso });
      }
    }
  }
  return slots;
}

export function errorMessage(message: string) {
  if (message.includes("AREA_DISTINTA")) return "Ese profesional no ofrece ese servicio.";
  if (message.includes("sin_superposicion")) return "Ese horario ya fue reservado. Elige otro.";
  if (message.includes("TURNO_EN_EL_PASADO")) return "Ese horario ya pasó.";
  if (message.includes("DIA_FERIADO")) return "Ese día es feriado.";
  if (message.includes("FUERA_DE_HORARIO")) return "Está fuera del horario de atención.";
  if (message.includes("client_phone")) return "El teléfono no es válido.";
  if (message.includes("client_name")) return "El nombre no es válido.";
  return "No se pudo guardar el turno.";
}

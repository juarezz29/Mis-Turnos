"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { errorMessage, freeSlots } from "@/lib/slots";

type Professional = { id: string; name: string };
type Service = { id: string; name: string; duration_min: number; price: number };
type Slot = { label: string; iso: string };

export default function BookingForm({ area, title, staff }: {
  area: "peluqueria" | "barberia";
  title: string;
  staff: string;
}) {
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [professionalId, setProfessionalId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [day, setDay] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);
  const service = services.find((s) => s.id === serviceId);

  useEffect(() => {
    supabase.from("professionals").select().eq("area", area).order("name").then(({ data }) => setProfessionals(data ?? []));
    supabase.from("services").select().eq("area", area).order("name").then(({ data }) => setServices(data ?? []));
  }, [area]);

  useEffect(() => {
    setSlot("");
    setSlots([]);
    if (!professionalId || !service || !day) return;
    let active = true;
    freeSlots(professionalId, day, service.duration_min)
      .then((s) => active && setSlots(s))
      .catch(() => active && setMessage("No se pudieron cargar los horarios."));
    return () => { active = false; };
  }, [professionalId, service, day, version]);

  async function book(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("appointments").insert({
      professional_id: professionalId,
      service_id: serviceId,
      client_name: name,
      client_phone: phone,
      starts_at: slot,
    });
    setMessage(error ? errorMessage(error.message) : "¡Turno confirmado!");
    setVersion((v) => v + 1);
  }

  return (
    <div className="space-y-5 pb-6">
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <a href="/" className="flex min-w-0 flex-1 items-center gap-3" aria-label="Mis Turnos, inicio">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-950 text-amber-100 shadow-lg shadow-emerald-950/15">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
              <path d="M7 7h10M7 12h10M7 17h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M5 3.75h14A1.25 1.25 0 0 1 20.25 5v14A1.25 1.25 0 0 1 19 20.25H5A1.25 1.25 0 0 1 3.75 19V5A1.25 1.25 0 0 1 5 3.75Z" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </span>
          <span>
            <span className="block text-sm font-bold tracking-[0.16em] text-stone-900">MIS TURNOS</span>
            <span className="mt-0.5 block text-[9px] font-medium leading-tight tracking-[0.14em] text-stone-500 sm:text-[10px] sm:tracking-[0.18em]">
              {area === "peluqueria" ? "PELUQUERÍA" : "BARBERÍA"} · RESERVAS
            </span>
          </span>
        </a>
        <nav className="grid w-full grid-cols-2 gap-2 sm:w-auto">
          <a href={area === "peluqueria" ? "/barberia" : "/"} className="inline-flex min-h-11 items-center justify-center rounded-full border border-stone-200 bg-white/70 px-3 py-2 text-xs font-semibold text-stone-600 transition hover:border-stone-300 hover:text-stone-950 active:scale-[0.98]">
            {area === "peluqueria" ? "Barbería" : "Peluquería"}
          </a>
          <a href="/admin" className="inline-flex min-h-11 items-center justify-center rounded-full border border-stone-200 bg-white/70 px-3 py-2 text-xs font-semibold text-stone-600 transition hover:border-stone-300 hover:text-stone-950 active:scale-[0.98]">
            Soy el negocio
          </a>
        </nav>
      </header>

      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-950 via-emerald-950 to-[#164638] px-6 py-7 text-white shadow-xl shadow-emerald-950/15 sm:px-8">
        <div className="pointer-events-none absolute -right-8 top-10 -z-10 h-36 w-36 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 -top-28 -z-10 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-8 -top-16 -z-10 h-48 w-48 rounded-full border border-amber-200/15" />
        <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-amber-100">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
          TU PRÓXIMO MOMENTO
        </p>
        <h1 className="mt-5 max-w-sm text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          Un momento para vos.
          <span className="mt-1 block font-medium text-amber-200">Reservá en simples pasos.</span>
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-6 text-emerald-50/75">
          Elegí tu servicio, encontrá un horario y dejá el resto en nuestras manos.
        </p>
        <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4 text-xs text-emerald-50/80">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-amber-200">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.5" />
              <path d="M12 7.5v4.75l3 1.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span>Tu tiempo, a tu manera</span>
        </div>
      </section>

      <section className="rounded-[2rem] border border-amber-100/80 bg-[#fffdf8] p-5 shadow-xl shadow-stone-900/5 sm:p-7">
        <div className="mb-5 flex items-start gap-3">
          <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-100/70 text-amber-800">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <rect x="4" y="5.5" width="16" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 3.75v3.5M16 3.75v3.5M4 9.5h16M8 13h2M14 13h2M8 16.5h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-amber-800">AGENDA ONLINE</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-stone-900">{title}</h2>
            <p className="mt-1 text-sm leading-5 text-stone-600">Completá tus datos para encontrar tu horario ideal.</p>
          </div>
        </div>

        <form onSubmit={book} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold text-stone-700">
              Servicio
              <select data-testid="service" required value={serviceId} onChange={(e) => setServiceId(e.target.value)}
                className="h-12 rounded-xl border-stone-200 bg-white px-3 text-sm font-normal text-stone-800 outline-none transition hover:border-stone-300 focus:border-amber-600 focus:ring-4 focus:ring-amber-600/10">
                <option value="">Elegí un servicio</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} · ${Number(s.price).toLocaleString("es-AR")}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-stone-700">
              Profesional
              <select data-testid="professional" required value={professionalId} onChange={(e) => setProfessionalId(e.target.value)}
                className="h-12 rounded-xl border-stone-200 bg-white px-3 text-sm font-normal text-stone-800 outline-none transition hover:border-stone-300 focus:border-amber-600 focus:ring-4 focus:ring-amber-600/10">
                <option value="">Elegí un {staff.toLowerCase()}</option>
                {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-semibold text-stone-700">
            Fecha
            <input data-testid="day" type="date" required value={day} onChange={(e) => setDay(e.target.value)}
              className="h-12 rounded-xl border-stone-200 bg-white px-3 text-sm font-normal text-stone-800 outline-none transition hover:border-stone-300 focus:border-amber-600 focus:ring-4 focus:ring-amber-600/10" />
          </label>

          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-stone-700">Horario disponible</legend>
            {slots.length ? (
              <div className="grid grid-cols-4 gap-2">
                {slots.map((s) => (
                  <button type="button" key={s.iso} data-testid="slot" aria-pressed={slot === s.iso} onClick={() => setSlot(s.iso)}
                    className={`min-h-11 rounded-xl border px-2 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-600/20 ${
                      slot === s.iso
                        ? "border-emerald-950 bg-emerald-950 text-white shadow-md shadow-emerald-950/15"
                        : "border-stone-200 bg-white text-stone-700 hover:border-amber-500 hover:bg-amber-50"
                    }`}>
                    {s.label}
                  </button>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-stone-200 bg-stone-50/70 px-3 py-3 text-xs leading-5 text-stone-500">
                {day && service && professionalId
                  ? "No hay horarios disponibles para esta selección."
                  : "Elegí servicio, profesional y fecha para ver los horarios."}
              </p>
            )}
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold text-stone-700">
              Tu nombre
              <input data-testid="name" placeholder="Como te llamás" required value={name} onChange={(e) => setName(e.target.value)}
                className="h-12 rounded-xl border-stone-200 bg-white px-3 text-sm font-normal text-stone-800 outline-none transition placeholder:text-stone-400 hover:border-stone-300 focus:border-amber-600 focus:ring-4 focus:ring-amber-600/10" />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-stone-700">
              Teléfono
              <input data-testid="phone" type="tel" placeholder="Tu número de contacto" required value={phone} onChange={(e) => setPhone(e.target.value)}
                className="h-12 rounded-xl border-stone-200 bg-white px-3 text-sm font-normal text-stone-800 outline-none transition placeholder:text-stone-400 hover:border-stone-300 focus:border-amber-600 focus:ring-4 focus:ring-amber-600/10" />
            </label>
          </div>

          <button disabled={!slot} className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-950 p-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/15 transition hover:bg-emerald-900 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-900/20 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100">
            Confirmar reserva
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
          </button>
          <p data-testid="message" role="status" className={`min-h-5 text-center text-sm ${message.includes("confirmado") ? "text-emerald-800" : "text-rose-700"}`}>
            {message}
          </p>
        </form>
      </section>

      <p className="text-center text-[10px] tracking-[0.16em] text-stone-400">CUIDAMOS CADA DETALLE DE TU VISITA</p>
    </div>
  );
}

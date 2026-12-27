"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { errorMessage, freeSlots } from "@/lib/slots";

type Professional = { id: string; name: string };
type Service = { id: string; name: string; duration_min: number; price: number };
type Slot = { label: string; iso: string };

const demoData: Record<"peluqueria" | "barberia", { professionals: Professional[]; services: Service[] }> = {
  peluqueria: {
    professionals: [{ id: "demo-sofia", name: "Sofía" }, { id: "demo-martin", name: "Martín" }],
    services: [
      { id: "demo-corte", name: "Corte", duration_min: 30, price: 12000 },
      { id: "demo-color", name: "Color", duration_min: 90, price: 35000 },
      { id: "demo-peinado", name: "Peinado", duration_min: 45, price: 15000 },
    ],
  },
  barberia: {
    professionals: [{ id: "demo-diego", name: "Diego" }, { id: "demo-lucas", name: "Lucas" }],
    services: [
      { id: "demo-corte-clasico", name: "Corte clásico", duration_min: 30, price: 11000 },
      { id: "demo-barba", name: "Barba", duration_min: 30, price: 8000 },
      { id: "demo-corte-barba", name: "Corte y barba", duration_min: 60, price: 17000 },
    ],
  },
};

const dateKey = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
};

export default function BookingForm({ area, title, staff }: {
  area: "peluqueria" | "barberia";
  title: string;
  staff: string;
}) {
  const [professionals, setProfessionals] = useState<Professional[]>(() => demoData[area].professionals);
  const [services, setServices] = useState<Service[]>(() => demoData[area].services);
  const [demoMode, setDemoMode] = useState(true);
  const [professionalId, setProfessionalId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [day, setDay] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);
  const service = services.find((s) => s.id === serviceId);
  const isBarberia = area === "barberia";

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      try {
        const [pros, availableServices] = await Promise.all([
          supabase.from("professionals").select().eq("area", area).order("name"),
          supabase.from("services").select().eq("area", area).order("name"),
        ]);
        if (!active) return;
        if (pros.data?.length && availableServices.data?.length && !pros.error && !availableServices.error) {
          setProfessionals(pros.data as Professional[]);
          setServices(availableServices.data as Service[]);
          setDemoMode(false);
        } else {
          setProfessionals(demoData[area].professionals);
          setServices(demoData[area].services);
          setDemoMode(true);
        }
      } catch {
        if (!active) return;
        setProfessionals(demoData[area].professionals);
        setServices(demoData[area].services);
        setDemoMode(true);
      }
    }
    loadCatalog();
    return () => { active = false; };
  }, [area]);

  useEffect(() => {
    setSlot("");
    setSlots([]);
    if (!professionalId || !service || !day) return;
    if (demoMode) {
      const weekday = new Date(`${day}T12:00:00-03:00`).getDay();
      if (weekday === 0 || weekday === 1) return;
      const ranges = [[9 * 60, 13 * 60], [14 * 60, 19 * 60]];
      const nextSlots: Slot[] = [];
      for (const [opens, closes] of ranges) {
        for (let minute = opens; minute + service.duration_min <= closes; minute += 30) {
          const label = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
          const iso = `${day}T${label}:00-03:00`;
          if (Date.parse(iso) > Date.now()) nextSlots.push({ label, iso });
        }
      }
      setSlots(nextSlots);
      return;
    }
    let active = true;
    freeSlots(professionalId, day, service.duration_min)
      .then((s) => active && setSlots(s))
      .catch(() => active && setMessage("No se pudieron cargar los horarios."));
    return () => { active = false; };
  }, [professionalId, service, day, version]);

  async function book(e: React.FormEvent) {
    e.preventDefault();
    if (demoMode || serviceId.startsWith("demo-") || professionalId.startsWith("demo-")) {
      setMessage("Vista de muestra: el turno no se guarda. Conectá Supabase para reservar.");
      return;
    }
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

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = new Date(year, month, 1).getDay();
  const todayKey = dateKey(new Date());
  const monthTitle = calendarMonth.toLocaleDateString("es-AR", { month: "long", year: "numeric" });

  return (
    <div className="space-y-5 pb-6" data-area={area}>
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <a href="/" className="flex min-w-0 flex-1 items-center gap-3" aria-label="Mis Turnos, inicio">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-amber-100 shadow-lg ${isBarberia ? "bg-stone-950 shadow-stone-950/25" : "bg-emerald-950 shadow-emerald-950/15"}`}>
            {isBarberia ? (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
                <circle cx="6" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.6" />
                <circle cx="6" cy="17" r="2.5" stroke="currentColor" strokeWidth="1.6" />
                <path d="m8 8.5 11 8M8 15.5l11-8M10 12h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
                <path d="M7 7h10M7 12h10M7 17h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M5 3.75h14A1.25 1.25 0 0 1 20.25 5v14A1.25 1.25 0 0 1 19 20.25H5A1.25 1.25 0 0 1 3.75 19V5A1.25 1.25 0 0 1 5 3.75Z" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            )}
          </span>
          <span>
            <span className="block text-sm font-bold tracking-[0.16em] text-stone-900">MIS TURNOS</span>
            <span className={`mt-0.5 block text-[9px] font-semibold leading-tight tracking-[0.14em] sm:text-[10px] sm:tracking-[0.18em] ${isBarberia ? "text-orange-800" : "text-emerald-800"}`}>
              {isBarberia ? "BARBER CLUB · RESERVAS" : "PELUQUERÍA · RESERVAS"}
            </span>
          </span>
        </a>
        <nav className="grid w-full grid-cols-2 gap-2 sm:w-auto">
          <a href={area === "peluqueria" ? "/barberia" : "/"} className="inline-flex min-h-11 items-center justify-center rounded-full border border-stone-200 bg-white/70 px-3 py-2 text-xs font-semibold text-stone-600 transition hover:border-stone-300 hover:text-stone-950 active:scale-[0.98]">
            {area === "peluqueria" ? "Ir a barbería" : "Ir a peluquería"}
          </a>
          <a href="/admin" className="inline-flex min-h-11 items-center justify-center rounded-full border border-stone-200 bg-white/70 px-3 py-2 text-xs font-semibold text-stone-600 transition hover:border-stone-300 hover:text-stone-950 active:scale-[0.98]">
            Soy el negocio
          </a>
        </nav>
      </header>

      <section className={`relative isolate overflow-hidden rounded-[2rem] px-6 py-7 text-white shadow-xl sm:px-8 ${isBarberia ? "bg-gradient-to-br from-[#171717] via-[#24201e] to-[#613f2d] shadow-stone-950/20" : "bg-gradient-to-br from-emerald-950 via-emerald-950 to-[#164638] shadow-emerald-950/15"}`}>
        <div className={`pointer-events-none absolute -right-8 top-10 -z-10 h-36 w-36 rounded-full blur-3xl ${isBarberia ? "bg-orange-300/15" : "bg-amber-300/10"}`} />
        <div className="pointer-events-none absolute -right-20 -top-28 -z-10 h-72 w-72 rounded-full border border-white/10" />
        <div className={`pointer-events-none absolute -right-8 -top-16 -z-10 h-48 w-48 rounded-full border ${isBarberia ? "border-orange-200/20" : "border-amber-200/15"}`} />
        <p className={`inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-semibold tracking-[0.2em] ${isBarberia ? "text-orange-100" : "text-amber-100"}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${isBarberia ? "bg-orange-300" : "bg-amber-300"}`} />
          {isBarberia ? "CORTE, ESTILO Y PRECISIÓN" : "TU PRÓXIMO MOMENTO"}
        </p>
        <h1 className="mt-5 max-w-sm text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          {isBarberia ? "Tu estilo, a punto." : "Un momento para vos."}
          <span className={`mt-1 block font-medium ${isBarberia ? "text-orange-200" : "text-amber-200"}`}>
            {isBarberia ? "Reservá tu turno." : "Reservá en simples pasos."}
          </span>
        </h1>
        <p className={`mt-3 max-w-sm text-sm leading-6 ${isBarberia ? "text-stone-200/80" : "text-emerald-50/75"}`}>
          {isBarberia
            ? "Cortes clásicos, perfilado y cuidado de barba. Encontrá tu próximo horario."
            : "Elegí tu servicio, encontrá un horario y dejá el resto en nuestras manos."}
        </p>
        <div className={`mt-6 flex items-center gap-3 border-t border-white/10 pt-4 text-xs ${isBarberia ? "text-stone-200/80" : "text-emerald-50/80"}`}>
          <span className={`grid h-8 w-8 place-items-center rounded-full bg-white/10 ${isBarberia ? "text-orange-200" : "text-amber-200"}`}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.5" />
              <path d="M12 7.5v4.75l3 1.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span>{isBarberia ? "El detalle hace el estilo" : "Tu tiempo, a tu manera"}</span>
        </div>
      </section>

      <section className={`booking-card rounded-[2rem] p-5 shadow-xl shadow-stone-900/5 sm:p-7 ${isBarberia ? "barber-card border border-orange-100 bg-[#fffaf5]" : "border border-amber-100/80 bg-[#fffdf8]"}`}>
        <div className="mb-5 flex items-start gap-3">
          <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${isBarberia ? "bg-orange-100 text-orange-900" : "bg-amber-100/70 text-amber-800"}`}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <rect x="4" y="5.5" width="16" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 3.75v3.5M16 3.75v3.5M4 9.5h16M8 13h2M14 13h2M8 16.5h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <p className={`text-[10px] font-bold tracking-[0.2em] ${isBarberia ? "text-orange-900" : "text-amber-800"}`}>
              {isBarberia ? "RESERVAS BARBER CLUB" : "AGENDA ONLINE"}
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-stone-900">{title}</h2>
            <p className="mt-1 text-sm leading-5 text-stone-600">
              {isBarberia ? "Elegí tu corte o servicio y reservá tu lugar." : "Completá tus datos para encontrar tu horario ideal."}
            </p>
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

          <section aria-label="Calendario de turnos" className="space-y-3">
            <label className="block space-y-1.5 text-xs font-semibold text-stone-700">
              Fecha
              <input data-testid="day" type="date" required value={day} onChange={(e) => {
                const nextDay = e.target.value;
                setDay(nextDay);
                if (nextDay) {
                  const selected = new Date(`${nextDay}T12:00:00`);
                  setCalendarMonth(new Date(selected.getFullYear(), selected.getMonth(), 1));
                }
              }}
                className="h-12 rounded-xl border-stone-200 bg-white px-3 text-sm font-normal text-stone-800 outline-none transition hover:border-stone-300 focus:border-amber-600 focus:ring-4 focus:ring-amber-600/10" />
            </label>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <div className="mb-3 flex items-center justify-between">
                <button type="button" aria-label="Mes anterior" onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                  className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 text-stone-700 hover:bg-stone-50">‹</button>
                <h3 className="text-sm font-semibold capitalize text-stone-900">{monthTitle}</h3>
                <button type="button" aria-label="Mes siguiente" onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                  className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 text-stone-700 hover:bg-stone-50">›</button>
              </div>
              <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                {["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"].map((label) => <span key={label} className="py-1">{label}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: startOffset }, (_, index) => <span key={`empty-${index}`} aria-hidden="true" />)}
                {Array.from({ length: daysInMonth }, (_, index) => {
                  const number = index + 1;
                  const cellDate = new Date(year, month, number);
                  const cellKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(number).padStart(2, "0")}`;
                  const sunday = cellDate.getDay() === 0;
                  const unavailable = sunday || cellKey < todayKey;
                  const selected = day === cellKey;
                  return (
                    <button
                      key={cellKey}
                      type="button"
                      disabled={unavailable}
                      data-calendar-sunday={sunday || undefined}
                      aria-label={`${number} de ${monthTitle}${sunday ? ", cerrado los domingos" : ""}`}
                      aria-pressed={selected}
                      onClick={() => setDay(cellKey)}
                      className={`grid aspect-square min-h-9 place-items-center rounded-xl text-xs font-medium transition ${
                        sunday
                          ? "cursor-not-allowed bg-stone-100 text-stone-400"
                          : selected
                            ? isBarberia ? "bg-orange-950 text-white" : "bg-emerald-950 text-white"
                            : unavailable
                              ? "cursor-not-allowed text-stone-400"
                              : "text-stone-700 hover:bg-amber-50 hover:text-stone-950"
                      }`}
                    >
                      {number}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-center text-[11px] text-stone-500">Domingos cerrados · Atención de 09:00 a 19:00</p>
            </div>
          </section>

          <fieldset>
            <legend className="mb-1 text-xs font-semibold text-stone-700">Horario disponible</legend>
            <p className="mb-2 text-[11px] text-stone-500">Martes a sábado · 09:00–13:00 y 14:00–19:00</p>
            {slots.length ? (
              <div className="grid grid-cols-4 gap-2">
                {slots.map((s) => (
                  <button type="button" key={s.iso} data-testid="slot" aria-pressed={slot === s.iso} onClick={() => setSlot(s.iso)}
                    className={`min-h-11 rounded-xl border px-2 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-600/20 ${
                      slot === s.iso
                        ? isBarberia
                          ? "border-orange-950 bg-orange-950 text-white shadow-md shadow-orange-950/15"
                          : "border-emerald-950 bg-emerald-950 text-white shadow-md shadow-emerald-950/15"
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

          <button disabled={!slot} className={`group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl p-3.5 text-sm font-semibold text-white shadow-lg transition hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 ${isBarberia ? "bg-orange-950 shadow-orange-950/15 hover:bg-orange-900 focus-visible:ring-orange-900/20" : "bg-emerald-950 shadow-emerald-950/15 hover:bg-emerald-900 focus-visible:ring-emerald-900/20"}`}>
            Confirmar reserva
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
          </button>
          {demoMode && <p className="-mt-2 text-center text-[11px] text-stone-500">Servicios de muestra; las reservas no se guardan sin Supabase.</p>}
          <p data-testid="message" role="status" className={`min-h-5 text-center text-sm ${message.includes("confirmado") ? "text-emerald-800" : "text-rose-700"}`}>
            {message}
          </p>
        </form>
      </section>

      <p className="text-center text-[10px] tracking-[0.16em] text-stone-400">CUIDAMOS CADA DETALLE DE TU VISITA</p>
    </div>
  );
}

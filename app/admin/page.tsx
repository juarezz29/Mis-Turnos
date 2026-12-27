"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { errorMessage, freeSlots, TZ } from "@/lib/slots";

type Appointment = {
  id: string; client_name: string; client_phone: string; starts_at: string; professional_id: string;
  professionals: { name: string; area: string };
  services: { name: string; duration_min: number; price: number };
};

export default function Admin() {
  const [logged, setLogged] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [items, setItems] = useState<Appointment[]>([]);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState("");
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("");
  const [slots, setSlots] = useState<{ label: string; iso: string }[]>([]);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("appointments")
      .select("*, professionals(name, area), services(name, duration_min, price)")
      .eq("status", "confirmado")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at");
    if (error) setMessage("No se pudo cargar la agenda.");
    setItems((data as Appointment[]) ?? []);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setLogged(!!data.session));
  }, []);
  useEffect(() => { if (logged) load(); }, [logged, load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? "Email o contraseña incorrectos." : "");
    setLogged(!error);
  }

  async function update(id: string, changes: object, ok: string) {
    const { error } = await supabase.from("appointments").update(changes).eq("id", id);
    setMessage(error ? errorMessage(error.message) : ok);
    setEditing("");
    load();
  }

  const dayOf = (d: string | Date) => new Date(d).toLocaleDateString("es-AR", { timeZone: TZ });
  const inArea = items.filter((a) => !area || a.professionals.area === area);
  const visible = inArea.filter((a) =>
    `${a.client_name} ${a.professionals.name}`.toLowerCase().includes(query.trim().toLowerCase()));

  if (!logged) {
    return (
      <form onSubmit={login} className="space-y-3">
        <h1 className="text-2xl font-bold">Acceso del negocio</h1>
        <input data-testid="email" type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <input data-testid="password" type="password" placeholder="Contraseña" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="w-full rounded-lg bg-stone-900 p-3 text-white">Entrar</button>
        <p data-testid="message" role="status">{message}</p>
      </form>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Agenda</h1>
      <p data-testid="message" role="status">{message}</p>
      <div className="grid grid-cols-2 gap-2 text-center">
        <p className="rounded-lg border bg-white p-3"><b data-testid="total" className="block text-2xl">{inArea.length}</b>Próximos</p>
        <p className="rounded-lg border bg-white p-3"><b data-testid="today" className="block text-2xl">{inArea.filter((a) => dayOf(a.starts_at) === dayOf(new Date())).length}</b>Para hoy</p>
      </div>
      <input data-testid="search" placeholder="Buscar cliente o profesional" value={query} onChange={(e) => setQuery(e.target.value)} />
      <select data-testid="area" value={area} onChange={(e) => setArea(e.target.value)}>
        <option value="">Todas las áreas</option>
        <option value="peluqueria">Peluquería</option>
        <option value="barberia">Barbería</option>
      </select>
      {!visible.length && <p>No hay turnos para mostrar.</p>}
      {visible.map((a) => (
        <article key={a.id} data-testid="appointment" className="space-y-2 rounded-lg border bg-white p-3">
          <p className="font-semibold">
            {new Date(a.starts_at).toLocaleString("es-AR", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" })}
          </p>
          <p>{a.client_name} · {a.client_phone}</p>
          <p>{a.services.name} con {a.professionals.name}</p>
          <div className="flex flex-wrap gap-2">
            <button className="min-h-11 rounded-lg px-3 py-2 underline" onClick={() => { setEditing(a.id); setSlots([]); }}>Reprogramar</button>
            <button className="min-h-11 rounded-lg px-3 py-2 underline" onClick={() => confirm("¿Cancelar este turno?") && update(a.id, { status: "cancelado" }, "Turno cancelado.")}>Cancelar</button>
          </div>
          {editing === a.id && (
            <>
              <input type="date" data-testid="new-day"
                onChange={async (e) => setSlots(e.target.value
                  ? await freeSlots(a.professional_id, e.target.value, a.services.duration_min)
                  : [])} />
              <div className="grid grid-cols-4 gap-2">
                {slots.map((s) => (
                  <button key={s.iso} data-testid="new-slot" className="min-h-11 rounded-lg border p-2"
                    onClick={() => update(a.id, { starts_at: s.iso }, "Turno reprogramado.")}>{s.label}</button>
                ))}
              </div>
            </>
          )}
        </article>
      ))}
    </>
  );
}

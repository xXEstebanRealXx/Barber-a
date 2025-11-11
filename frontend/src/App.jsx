import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { CalendarDays, Scissors, Clock, User, Phone, Mail, CheckCircle } from "lucide-react";

const API = "http://localhost:4000/api";


function Section({ id, title, children, subtitle }) {
  return (
    <section id={id} className="max-w-5xl mx-auto px-4 py-8">
      <h2 className="text-2xl md:text-3xl font-bold text-slate-800">{title}</h2>
      {subtitle && <p className="text-slate-500 mt-1">{subtitle}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}


function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur border-b border-slate-200">
      <div className="max-w-5xl mx-auto flex items-center justify-between px-4 h-14">
        <div className="font-black tracking-tight text-slate-800">BARBERÍA</div>
        <nav className="text-sm text-slate-600">
          <a href="#reservar" className="hover:text-slate-900">Reservar</a>
          <span className="mx-3">•</span>
          <a href="#servicios" className="hover:text-slate-900">Servicios</a>
          <span className="mx-3">•</span>
          <a href="#equipo" className="hover:text-slate-900">Equipo</a>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 text-white">
      <div className="max-w-5xl mx-auto px-4 py-16 md:py-24">
        <h1 className="text-3xl md:text-5xl font-black leading-tight">
          Agenda tu corte en minutos
        </h1>
        <p className="mt-3 text-slate-300 max-w-2xl">
          Sistema simple y rápido para agendar citas. Elige servicio, barbero y horario disponible.
        </p>
        <a href="#reservar" className="inline-block mt-6 rounded-2xl px-5 py-3 bg-white text-slate-900 font-semibold">
          Reservar ahora
        </a>
      </div>
    </div>
  );
}

function Price({ cents }) {
  return <span>${(cents/100).toLocaleString("es-CO")}</span>;
}

function Services({ services }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {services.map(s => (
        <div key={s.id} className="rounded-2xl border bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-slate-800 font-semibold">
            <Scissors className="w-5 h-5" />
            {s.name}
          </div>
          <div className="mt-2 text-slate-600 text-sm">
            Duración: {s.duration_min} min
          </div>
          <div className="mt-2 font-bold text-slate-900">
            <Price cents={s.price_cents} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Team({ barbers }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {barbers.map(b => (
        <div key={b.id} className="rounded-2xl border bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <img src={b.avatar_url} alt={b.name} className="w-14 h-14 rounded-full object-cover" />
            <div>
              <div className="font-semibold text-slate-800">{b.name}</div>
              <div className="text-slate-500 text-sm">{b.bio}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Booking() {
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [form, setForm] = useState({ service_id: "", barber_id: "", date: "", time: "", name: "", email: "", phone: "", notes: "" });
  const [slots, setSlots] = useState([]);
  const [done, setDone] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    axios.get(API + "/services").then(r => setServices(r.data));
    axios.get(API + "/barbers").then(r => setBarbers(r.data));
  }, []);

  const selectedService = useMemo(() => services.find(s => String(s.id) === String(form.service_id)), [services, form.service_id]);

  function onChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function loadSlots() {
    if (!form.service_id || !form.barber_id || !form.date) return;
    setLoadingSlots(true);
    try {
      const { data } = await axios.get(API + "/appointments/availability", {
        params: { service_id: form.service_id, barber_id: form.barber_id, date: form.date }
      });
      setSlots(data.slots);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSlots(false);
    }
  }

  useEffect(() => {
    setSlots([]);
    setForm(prev => ({ ...prev, time: "" }));
    if (form.service_id && form.barber_id && form.date) {
      loadSlots();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.service_id, form.barber_id, form.date]);

  async function submit(e) {
    e.preventDefault();
    try {
      const payload = { ...form };
      const { data } = await axios.post(API + "/appointments", payload);
      setDone(data);
    } catch (err) {
      alert(err?.response?.data?.error || "Error al reservar");
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 text-green-700 font-semibold">
          <CheckCircle className="w-5 h-5" /> ¡Reserva confirmada!
        </div>
        <p className="text-slate-600 mt-2">
          Te esperamos el {new Date(done.start_time).toLocaleString("es-CO")}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border bg-white p-6 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">Servicio</label>
          <select name="service_id" value={form.service_id} onChange={onChange} className="mt-1 w-full rounded-xl border p-2">
            <option value="">Selecciona...</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.name} ({s.duration_min} min)</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Barbero</label>
          <select name="barber_id" value={form.barber_id} onChange={onChange} className="mt-1 w-full rounded-xl border p-2">
            <option value="">Selecciona...</option>
            {barbers.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Fecha</label>
          <div className="flex items-center gap-2">
            <input type="date" name="date" value={form.date} onChange={onChange} className="mt-1 w-full rounded-xl border p-2" />
            <CalendarDays className="w-5 h-5 text-slate-400" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Hora disponible</label>
          <div className="mt-1 flex flex-wrap gap-2">
            {loadingSlots && <span className="text-slate-500">Cargando...</span>}
            {!loadingSlots && slots.length === 0 && form.date && (
              <span className="text-slate-500">Sin disponibilidad</span>
            )}
            {slots.map(s => (
              <button type="button" key={s.time}
                onClick={() => setForm(prev => ({ ...prev, time: s.time }))}
                className={`px-3 py-1 rounded-xl border ${form.time === s.time ? "bg-slate-900 text-white" : "bg-white"}`}>
                <Clock className="inline w-4 h-4 mr-1" />
                {s.time}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Tu nombre</label>
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-slate-400" />
            <input name="name" value={form.name} onChange={onChange} placeholder="Nombre y apellido" className="mt-1 w-full rounded-xl border p-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Correo</label>
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-slate-400" />
            <input type="email" name="email" value={form.email} onChange={onChange} placeholder="tu@email.com" className="mt-1 w-full rounded-xl border p-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Teléfono</label>
          <div className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-slate-400" />
            <input name="phone" value={form.phone} onChange={onChange} placeholder="+57 3xx ..." className="mt-1 w-full rounded-xl border p-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Notas (opcional)</label>
          <textarea name="notes" value={form.notes} onChange={onChange} rows="2" className="mt-1 w-full rounded-xl border p-2" />
        </div>
      </div>
      <button disabled={!form.service_id || !form.barber_id || !form.date || !form.time || !form.name || !form.email || !form.phone}
        className="mt-6 w-full md:w-auto rounded-2xl bg-slate-900 text-white px-5 py-3 font-semibold disabled:opacity-50">
        Confirmar reserva
      </button>
      {selectedService && (
        <p className="mt-3 text-slate-500 text-sm">
          Duración estimada: {selectedService.duration_min} min
        </p>
      )}
    </form>
  );
}

export default function App() {
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);

  useEffect(() => {
    axios.get(API + "/services").then(r => setServices(r.data));
    axios.get(API + "/barbers").then(r => setBarbers(r.data));
  }, []);

  return (
    <div>
      <Navbar />
      <Hero />
      <Section id="servicios" title="Servicios" subtitle="Precios transparentes y tiempos claros.">
        <Services services={services} />
      </Section>
      <Section id="equipo" title="Nuestro equipo" subtitle="Profesionales listos para atenderte.">
        <Team barbers={barbers} />
      </Section>
      <Section id="reservar" title="Reservar cita" subtitle="Elige servicio, barbero, fecha y hora.">
        <Booking />
      </Section>
      <footer className="border-t border-slate-200 py-6 text-center text-slate-500 text-sm">
        © {new Date().getFullYear()} Barbería. 
      </footer>
    </div>
  );
}

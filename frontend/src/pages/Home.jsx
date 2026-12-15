import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Plane, ShieldCheck, Clock, Headphones, BadgeIndianRupee, Star, ArrowRight } from 'lucide-react';

const DESTINATIONS = [
  { city: 'Goa', tag: 'Beaches & nightlife', from: 3900, gradient: 'from-amber-400 via-orange-400 to-rose-400', code: 'GOI' },
  { city: 'Mumbai', tag: 'City of dreams', from: 4300, gradient: 'from-indigo-500 via-sky-500 to-cyan-400', code: 'BOM' },
  { city: 'Jaipur', tag: 'Pink city heritage', from: 3200, gradient: 'from-rose-400 via-pink-400 to-fuchsia-400', code: 'JAI' },
  { city: 'Bengaluru', tag: 'Garden city', from: 3400, gradient: 'from-emerald-400 via-teal-400 to-cyan-500', code: 'BLR' },
  { city: 'Delhi', tag: 'Capital of India', from: 5200, gradient: 'from-sky-500 via-blue-500 to-indigo-500', code: 'DEL' },
  { city: 'Hyderabad', tag: 'City of pearls', from: 3400, gradient: 'from-violet-500 via-purple-500 to-indigo-500', code: 'HYD' }
];

const OFFERS = [
  {
    title: 'Festive sale is live',
    desc: 'Up to ₹1,200 instant off on domestic one-way fares with code SKYFEST.',
    tag: 'Limited period',
    icon: Star,
    accent: 'bg-sky-500/10 text-sky-600 border-sky-200'
  },
  {
    title: 'Students fly lighter',
    desc: 'Extra 10 kg baggage and zero convenience fee for verified student travellers.',
    tag: 'Students',
    icon: BadgeIndianRupee,
    accent: 'bg-emerald-500/10 text-emerald-600 border-emerald-200'
  },
  {
    title: 'Business class, better fares',
    desc: 'Flat 15% off business class seats on select routes when you book 14 days ahead.',
    tag: 'Premium cabin',
    icon: Plane,
    accent: 'bg-violet-500/10 text-violet-600 border-violet-200'
  }
];

const WHY = [
  { icon: ShieldCheck, title: 'Secure by design', desc: 'JWT-protected accounts, encrypted passwords and server-verified payments on every booking.' },
  { icon: BadgeIndianRupee, title: 'Transparent fares', desc: 'See the full fare breakdown — base fare, taxes and fees — before you pay a rupee.' },
  { icon: Clock, title: 'Instant e-tickets', desc: 'Your PNR and downloadable PDF ticket arrive the moment your payment is verified.' },
  { icon: Headphones, title: '24/7 support', desc: 'Real humans available round the clock for changes, cancellations and refunds.' }
];

export default function Home() {
  const navigate = useNavigate();
  const [cities, setCities] = useState([]);
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState({
    tripType: 'one-way',
    from: '',
    to: '',
    date: new Date().toISOString().slice(0, 10),
    returnDate: '',
    passengers: '1',
    travelClass: 'economy'
  });

  useEffect(() => {
    api
      .get('/flights/options')
      .then(({ data }) => setCities(data.cities || []))
      .catch(() => setCities([]));
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    if (!search.from.trim() || !search.to.trim()) return;
    if (search.from.trim().toLowerCase() === search.to.trim().toLowerCase()) {
      setSearch((s) => ({ ...s, to: '' }));
      return;
    }
    setSearching(true);
    const params = new URLSearchParams({
      from: search.from.trim(),
      to: search.to.trim(),
      date: search.date,
      passengers: search.passengers,
      class: search.travelClass
    });
    if (search.tripType === 'round-trip' && search.returnDate) params.set('returnDate', search.returnDate);
    navigate(`/flights?${params.toString()}`);
  };

  const set = (key) => (e) => setSearch((s) => ({ ...s, [key]: e.target.value }));

  return (
    <div className="page-enter">
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="hero-gradient relative overflow-hidden text-white -mt-[72px] pt-[72px]">
        <div className="hero-grid absolute inset-0" />
        <div className="absolute -right-24 top-24 hidden h-72 w-72 rounded-full bg-sky-400/20 blur-3xl lg:block" />
        <div className="absolute -left-16 bottom-10 hidden h-56 w-56 rounded-full bg-sky-600/20 blur-3xl lg:block" />

        <div className="relative mx-auto max-w-7xl px-4 pb-56 pt-14 sm:px-6 lg:px-8 lg:pt-20">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-sky-100 backdrop-blur">
              <Plane className="h-3.5 w-3.5" /> India's favourite way to fly
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Your Journey <span className="text-gradient">Begins Here</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Search hundreds of flights, lock your seat in seconds and travel with complete peace of mind —
              all from one beautifully simple platform.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-6 text-sm text-slate-300">
            <div><span className="block text-2xl font-extrabold text-white">648+</span> daily flights</div>
            <div><span className="block text-2xl font-extrabold text-white">40+</span> destinations</div>
            <div><span className="block text-2xl font-extrabold text-white">4.8★</span> traveller rating</div>
          </div>
        </div>
      </section>

      {/* ── Search card overlapping the hero ─────────────── */}
      <section className="relative z-10 mx-auto -mt-44 max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white p-4 shadow-[0_30px_60px_-20px_rgba(11,37,69,0.35)] sm:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {[
              { id: 'one-way', label: 'One way' },
              { id: 'round-trip', label: 'Round trip' }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSearch((s) => ({ ...s, tripType: t.id }))}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  search.tripType === t.id
                    ? 'bg-navy-900 text-white shadow-soft'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={onSearch} className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.1fr_1.1fr_1fr_1fr_auto] xl:items-end">
            <Field label="Departure city" icon={<Plane className="h-4 w-4 -rotate-45" />}>
              <input
                list="city-options"
                value={search.from}
                onChange={set('from')}
                placeholder="Where from?"
                required
                className="input-field"
                autoComplete="off"
              />
            </Field>
            <Field label="Destination city" icon={<Plane className="h-4 w-4 rotate-45" />}>
              <input
                list="city-options"
                value={search.to}
                onChange={set('to')}
                placeholder="Where to?"
                required
                className="input-field"
                autoComplete="off"
              />
            </Field>
            <Field label="Departure date">
              <input
                type="date"
                value={search.date}
                onChange={set('date')}
                min={new Date().toISOString().slice(0, 10)}
                required
                className="input-field"
              />
            </Field>
            <Field label="Return date (optional)" muted={search.tripType === 'one-way'}>
              <input
                type="date"
                value={search.returnDate}
                onChange={set('returnDate')}
                disabled={search.tripType === 'one-way'}
                min={search.date || undefined}
                className="input-field disabled:bg-slate-50 disabled:text-slate-400"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-1">
              <Field label="Passengers">
                <select value={search.passengers} onChange={set('passengers')} className="input-field">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'passenger' : 'passengers'}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Travel class">
                <select value={search.travelClass} onChange={set('travelClass')} className="input-field">
                  <option value="economy">Economy</option>
                  <option value="business">Business</option>
                  <option value="first">First Class</option>
                </select>
              </Field>
            </div>
            <datalist id="city-options">
              {cities.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <button
              type="submit"
              disabled={searching}
              className="flex h-[46px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-8 text-sm font-bold text-white shadow-soft transition hover:bg-sky-600 hover:shadow-md disabled:opacity-60 md:col-span-2 xl:col-span-1"
            >
              <Plane className="h-4 w-4" /> {searching ? 'Searching…' : 'Search Flights'}
            </button>
          </form>
        </div>
      </section>

      {/* ── Popular destinations ─────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="Trending now" title="Popular destinations" desc="Where travellers are flying this season" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {DESTINATIONS.map((d) => (
            <Link
              key={d.city}
              to={`/flights?to=${encodeURIComponent(d.city)}&date=${new Date().toISOString().slice(0, 10)}&passengers=1&class=economy`}
              className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${d.gradient} p-6 text-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-xl min-h-[190px] flex flex-col justify-between`}
            >
              <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/15 blur-xl transition group-hover:scale-125" />
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-white/80">{d.code}</p>
                  <h3 className="mt-1 text-2xl font-extrabold">{d.city}</h3>
                </div>
                <Plane className="h-5 w-5 -rotate-45 text-white/80 transition group-hover:-translate-x-1 group-hover:-translate-y-1" />
              </div>
              <div className="mt-6 flex items-end justify-between">
                <div>
                  <p className="text-xs text-white/80">{d.tag}</p>
                  <p className="text-sm font-bold">Flights from ₹{d.from.toLocaleString('en-IN')}</p>
                </div>
                <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Featured offers ───────────────────────────────── */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Deals for you" title="Featured flight offers" desc="Hand-picked fares and exclusive benefits" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {OFFERS.map((o) => {
              const Icon = o.icon;
              return (
                <div key={o.title} className="group rounded-3xl border border-slate-100 bg-white p-6 shadow-soft transition hover:-translate-y-1 hover:border-sky-200 hover:shadow-card">
                  <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border ${o.accent}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="ml-3 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-600">{o.tag}</span>
                  <h3 className="mt-5 text-lg font-bold text-navy-900">{o.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{o.desc}</p>
                  <Link to="/flights" className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-sky-600 hover:text-sky-700">
                    Book now <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Why SkyBook ──────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="Why SkyBook" title="Travel with total confidence" desc="Everything you need for a smooth journey, built into one platform" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map((w) => {
            const Icon = w.icon;
            return (
              <div key={w.title} className="rounded-3xl bg-navy-900 p-6 text-white shadow-card">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-bold">{w.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{w.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Field({ label, icon, muted, children }) {
  return (
    <label className={`block ${muted ? 'opacity-70' : ''}`}>
      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
        {icon} {label}
      </span>
      {children}
    </label>
  );
}

export function SectionHeading({ eyebrow, title, desc, align = 'center' }) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-600">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">{title}</h2>
      {desc && <p className="mt-3 text-slate-500">{desc}</p>}
    </div>
  );
}

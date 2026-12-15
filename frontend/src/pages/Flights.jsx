import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CalendarDays, ChevronDown, Filter, Plane, Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../api/axios';
import FlightCard, { FlightSkeleton } from '../components/FlightCard';
import { TRAVEL_CLASSES, classLabel, formatCurrency } from '../utils/format';

const SORTS = [
  { value: 'departure', label: 'Departure time' },
  { value: 'price', label: 'Lowest price' },
  { value: 'duration', label: 'Duration' }
];

export default function Flights() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const query = useMemo(
    () => ({
      from: params.get('from') || '',
      to: params.get('to') || '',
      date: params.get('date') || '',
      returnDate: params.get('returnDate') || '',
      passengers: params.get('passengers') || '1',
      travelClass: params.get('class') || 'economy'
    }),
    [params]
  );

  const [form, setForm] = useState(query);
  const [leg, setLeg] = useState('outbound'); // outbound | return
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [airlines, setAirlines] = useState([]);
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('departure');

  useEffect(() => setForm(query), [query]);
  useEffect(() => setLeg('outbound'), [params]);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const date = leg === 'return' && query.returnDate ? query.returnDate : query.date;
        const { data: res } = await api.get('/flights', {
          params: {
            from: leg === 'return' ? query.to : query.from,
            to: leg === 'return' ? query.from : query.to,
            date,
            passengers: query.passengers,
            class: query.travelClass,
            sort: 'departure'
          },
          signal: controller.signal
        });
        setData(res);
      } catch (err) {
        if (err.name !== 'CanceledError') setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, [query, leg]);

  useEffect(() => {
    if (data?.filters) {
      setAirlines([]);
      setMaxPrice('');
    }
  }, [data?.filters]);

  const [cities, setCities] = useState([]);
  useEffect(() => {
    api.get('/flights/options').then(({ data }) => setCities(data.cities || [])).catch(() => {});
  }, []);

  const headerFrom = leg === 'return' ? query.to : query.from;
  const headerTo = leg === 'return' ? query.from : query.to;
  const legDate = leg === 'return' && query.returnDate ? query.returnDate : query.date;

  const results = useMemo(() => {
    let list = data?.results || [];
    if (airlines.length) list = list.filter((f) => airlines.includes(f.airline.name));
    if (maxPrice) list = list.filter((f) => f.price <= Number(maxPrice));
    const sorters = {
      price: (a, b) => a.price - b.price,
      duration: (a, b) => a.durationMinutes - b.durationMinutes,
      departure: (a, b) => new Date(a.departureTime) - new Date(b.departureTime)
    };
    return [...list].sort(sorters[sort] || sorters.departure);
  }, [data, airlines, maxPrice, sort]);

  const submitSearch = (e) => {
    e.preventDefault();
    const next = new URLSearchParams();
    Object.entries(form).forEach(([k, v]) => v && next.set(k === 'travelClass' ? 'class' : k, v));
    setParams(next);
  };

  const toggleAirline = (name) =>
    setAirlines((a) => (a.includes(name) ? a.filter((x) => x !== name) : [...a, name]));

  const onSelect = (flight) => {
    const next = new URLSearchParams({
      class: query.travelClass,
      passengers: query.passengers,
      date: leg === 'return' && query.returnDate ? query.returnDate : query.date
    });
    navigate(`/booking/${flight.id}?${next.toString()}`);
  };

  const hasFilters = airlines.length > 0 || maxPrice;
  const priceMax = data?.filters?.priceRange?.max || 20000;

  return (
    <div className="page-enter min-h-screen bg-slate-50 pb-20">
      {/* Search bar */}
      <div className="bg-navy-900 pb-24 pt-6 text-white">
        <form onSubmit={submitSearch} className="mx-auto grid max-w-7xl gap-3 px-4 sm:px-6 lg:px-8 md:grid-cols-[1fr_1fr_1fr_1fr_auto_auto]">
          <input className="input-field" list="city-options" placeholder="From" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} required />
          <input className="input-field" list="city-options" placeholder="To" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} required />
          <input className="input-field" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          <input className="input-field" type="number" min="1" max="9" title="Passengers" value={form.passengers} onChange={(e) => setForm({ ...form, passengers: e.target.value })} />
          <select className="input-field" value={form.travelClass} onChange={(e) => setForm({ ...form, travelClass: e.target.value })}>
            {TRAVEL_CLASSES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <button type="submit" className="btn-primary bg-sky-500">
            <Search className="h-4 w-4" /> Search
          </button>
        </form>
      </div>

      <div className="mx-auto -mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Demo notice */}
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <p>
            <span className="font-bold">Demo inventory.</span> These flights are realistic sample data for demonstration — they are not live airline
            schedules and cannot be used for actual travel.
          </p>
        </div>

        {/* Heading + round trip tabs */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-sky-600">
              {leg === 'return' ? 'Return journey' : 'Outbound'} · {legDate}
            </p>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-navy-900 sm:text-3xl">
              {headerFrom || 'Anywhere'} <Plane className="h-5 w-5 -rotate-45 text-sky-500" /> {headerTo || 'Anywhere'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {query.passengers} {query.passengers === '1' ? 'traveller' : 'travellers'} · {classLabel(query.travelClass)}
              {!loading && !error && ` · ${results.length} flights found`}
            </p>
          </div>
          {query.returnDate && (
            <div className="inline-flex rounded-xl bg-white p-1 shadow-soft">
              {[
                { id: 'outbound', label: `Outbound · ${query.date}` },
                { id: 'return', label: `Return · ${query.returnDate}` }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeg(t.id)}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                    leg === t.id ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <CalendarDays className="h-4 w-4" /> {t.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
          {/* Filters */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className="btn-secondary w-full justify-between lg:hidden"
            >
              <span className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4" /> Filters {hasFilters && `(${airlines.length + (maxPrice ? 1 : 0)})`}</span>
              <ChevronDown className={`h-4 w-4 transition ${filtersOpen ? 'rotate-180' : ''}`} />
            </button>
            <div className={`${filtersOpen ? 'mt-3' : 'hidden'} card space-y-6 p-5 lg:mt-0 lg:block`}>
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900"><Filter className="h-4 w-4" /> Filters</h3>
                {hasFilters && (
                  <button type="button" onClick={() => { setAirlines([]); setMaxPrice(''); }} className="text-xs font-semibold text-sky-600 hover:text-sky-700">
                    Clear all
                  </button>
                )}
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Airline</h4>
                <ul className="mt-3 space-y-2.5">
                  {(data?.filters?.airlines || []).sort().map((a) => (
                    <li key={a} className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        id={`air-${a}`}
                        checked={airlines.includes(a)}
                        onChange={() => toggleAirline(a)}
                        className="h-4 w-4 rounded border-slate-300 text-sky-500 focus:ring-sky-400"
                      />
                      <label htmlFor={`air-${a}`} className="cursor-pointer text-sm text-slate-700">{a}</label>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Max price</h4>
                  <span className="text-sm font-bold text-navy-900">{maxPrice ? formatCurrency(maxPrice) : 'Any'}</span>
                </div>
                <input
                  type="range"
                  min={data?.filters?.priceRange?.min || 0}
                  max={priceMax}
                  step={100}
                  value={maxPrice || priceMax}
                  onChange={(e) => setMaxPrice(e.target.value === String(priceMax) ? '' : e.target.value)}
                  className="mt-3 w-full accent-sky-500"
                />
                <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                  <span>{formatCurrency(data?.filters?.priceRange?.min || 0)}</span>
                  <span>{formatCurrency(priceMax)}</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Results */}
          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-600">
                {loading ? 'Searching flights…' : `${results.length} of ${data?.count ?? 0} flights`}
              </p>
              <label className="flex items-center gap-2 text-sm text-slate-500">
                Sort by
                <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-navy-900 focus:border-sky-400 focus:outline-none">
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </label>
            </div>

            {loading && Array.from({ length: 5 }).map((_, i) => <div key={i} className="mb-4"><FlightSkeleton /></div>)}

            {!loading && error && (
              <div className="card p-8 text-center">
                <p className="font-semibold text-rose-600">{error}</p>
                <button type="button" onClick={() => navigate('/')} className="btn-primary mt-4">Back to home</button>
              </div>
            )}

            {!loading && !error && results.length === 0 && (
              <div className="card flex flex-col items-center p-10 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-500"><Plane className="h-7 w-7" /></span>
                <h3 className="mt-4 text-lg font-bold text-navy-900">No flights match your filters</h3>
                <p className="mt-1 text-sm text-slate-500">Try widening your price range, removing airline filters or choosing another date.</p>
                {hasFilters && (
                  <button type="button" onClick={() => { setAirlines([]); setMaxPrice(''); }} className="btn-secondary mt-5"><X className="h-4 w-4" /> Clear filters</button>
                )}
              </div>
            )}

            {!loading && !error && results.map((f) => (
              <div key={f.id} className="mb-4">
                <FlightCard flight={f} travelClass={query.travelClass} passengers={Number(query.passengers)} onSelect={onSelect} />
              </div>
            ))}
          </section>
        </div>
      </div>

      <datalist id="city-options">
        {cities.map((c) => <option key={c} value={c} />)}
      </datalist>
    </div>
  );
}

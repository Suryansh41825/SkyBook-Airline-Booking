import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plane, Plus, Search, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { PageLoader, InlineSpinner } from '../../components/Loader';
import Modal from '../../components/Modal';
import { formatCurrency, formatDate, formatDuration, formatTime } from '../../utils/format';
import { TRAVEL_CLASSES } from '../../utils/format';

const EMPTY = {
  flightNumber: '',
  airlineName: '',
  airlineCode: '',
  fromCity: '',
  fromCode: '',
  fromAirport: '',
  toCity: '',
  toCode: '',
  toAirport: '',
  departureTime: '',
  arrivalTime: '',
  priceEconomy: '',
  priceBusiness: '',
  priceFirst: ''
};

const toLocalInput = (d) => {
  if (!d) return '';
  const dt = new Date(d);
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
};

export default function ManageFlights() {
  const toast = useToast();
  const [flights, setFlights] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modal, setModal] = useState(null); // { mode: 'add' } | { mode: 'edit', flight }
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/flights', { params: { search, page, limit: 20 } });
      setFlights(data.results);
      setTotalPages(data.pages);
    } catch (err) {
      toast.error(err.message);
    }
  }, [search, page, toast]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => setPage(1), [search]);

  const toggleActive = async (flight) => {
    setBusyId(flight.id);
    try {
      await api.put(`/admin/flights/${flight.id}`, { isActive: !flight.isActive });
      toast.success(`Flight ${flight.flightNumber} ${flight.isActive ? 'deactivated' : 'activated'}.`);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (flight) => {
    if (!window.confirm(`Delete flight ${flight.flightNumber}? This cannot be undone.`)) return;
    setBusyId(flight.id);
    try {
      await api.delete(`/admin/flights/${flight.id}`);
      toast.success('Flight deleted.');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const save = async (payload) => {
    setSaving(true);
    try {
      if (modal.mode === 'add') {
        await api.post('/admin/flights', payload);
        toast.success('Flight added to inventory.');
      } else {
        await api.put(`/admin/flights/${modal.flight.id}`, payload);
        toast.success('Flight updated.');
      }
      setModal(null);
      await load();
    } catch (err) {
      toast.error(err.message + (err.details ? ` (${err.details.join(', ')})` : ''));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input-field !pl-10" placeholder="Search flight no., city or airline" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button type="button" onClick={() => setModal({ mode: 'add' })} className="btn-primary">
          <Plus className="h-4 w-4" /> Add flight
        </button>
      </div>

      {!flights ? (
        <PageLoader />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Flight</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Departs</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Prices (E / B / F)</th>
                    <th className="px-4 py-3">Seats sold</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {flights.length === 0 && (
                    <tr><td colSpan="8" className="px-4 py-10 text-center text-slate-500">No flights match your search.</td></tr>
                  )}
                  {flights.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg text-[10px] font-extrabold text-white" style={{ backgroundColor: f.airline.logoColor }}>{f.airline.code}</span>
                          <div>
                            <p className="font-bold text-navy-900">{f.flightNumber}</p>
                            <p className="text-xs text-slate-500">{f.airline.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{f.from.code} <span className="text-slate-400">→</span> {f.to.code}</td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(f.departureTime, { year: false })} · {formatTime(f.departureTime)}</td>
                      <td className="px-4 py-3 text-slate-600">{formatDuration(f.durationMinutes)}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatCurrency(f.prices.economy)} / {formatCurrency(f.prices.business)} / {formatCurrency(f.prices.first)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{f.bookedSeats}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${f.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {f.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <IconBtn title="Edit" onClick={() => setModal({ mode: 'edit', flight: f })}><Pencil className="h-4 w-4" /></IconBtn>
                          <IconBtn title={f.isActive ? 'Deactivate' : 'Activate'} onClick={() => toggleActive(f)} disabled={busyId === f.id}>
                            {busyId === f.id ? <InlineSpinner className="h-4 w-4" /> : f.isActive ? <ToggleRight className="h-4 w-4 text-emerald-600" /> : <ToggleLeft className="h-4 w-4 text-slate-400" />}
                          </IconBtn>
                          <IconBtn title="Delete" onClick={() => remove(f)} danger disabled={busyId === f.id}><Trash2 className="h-4 w-4" /></IconBtn>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary !py-1.5 disabled:opacity-40">Previous</button>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary !py-1.5 disabled:opacity-40">Next</button>
            </div>
          </div>
        </>
      )}

      {modal && <FlightForm modal={modal} onClose={() => setModal(null)} onSave={save} saving={saving} />}
    </div>
  );
}

function IconBtn({ children, title, onClick, danger, disabled }) {
  return (
    <button type="button" title={title} onClick={onClick} disabled={disabled} className={`rounded-lg p-2 transition disabled:opacity-50 ${danger ? 'text-rose-500 hover:bg-rose-50' : 'text-slate-500 hover:bg-sky-50 hover:text-sky-600'}`}>
      {children}
    </button>
  );
}

function FlightForm({ modal, onClose, onSave, saving }) {
  const isEdit = modal.mode === 'edit';
  const f = modal.flight || {};
  const [form, setForm] = useState(
    isEdit
      ? {
          flightNumber: f.flightNumber,
          airlineName: f.airline.name,
          airlineCode: f.airline.code,
          fromCity: f.from.city,
          fromCode: f.from.code,
          fromAirport: f.from.airport,
          toCity: f.to.city,
          toCode: f.to.code,
          toAirport: f.to.airport,
          departureTime: toLocalInput(f.departureTime),
          arrivalTime: toLocalInput(f.arrivalTime),
          priceEconomy: f.prices.economy,
          priceBusiness: f.prices.business,
          priceFirst: f.prices.first
        }
      : EMPTY
  );
  const set = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const payload = { ...form };
    if (form.departureTime) payload.departureTime = new Date(form.departureTime).toISOString();
    if (form.arrivalTime) payload.arrivalTime = new Date(form.arrivalTime).toISOString();
    onSave(payload);
  };

  const field = (key, label, props = {}) => (
    <div>
      <label className="label">{label}</label>
      <input className="input-field" value={form[key]} onChange={set(key)} {...props} />
    </div>
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? `Edit flight ${f.flightNumber}` : 'Add a new flight'}
      size="max-w-3xl"
      footer={
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" form="flight-form" disabled={saving} className="btn-primary">
            {saving ? <InlineSpinner /> : <Plane className="h-4 w-4" />} {isEdit ? 'Save changes' : 'Add flight'}
          </button>
        </div>
      }
    >
      <form id="flight-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {field('flightNumber', 'Flight number', { placeholder: 'AI203', required: true })}
        {field('airlineName', 'Airline name', { placeholder: 'Air India', required: true })}
        {field('airlineCode', 'Airline code (2 chars)', { placeholder: 'AI', maxLength: 2, required: true })}
        <div className="hidden" />
        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3 sm:col-span-2">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Departure</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {field('fromCity', 'City', { placeholder: 'Delhi', required: true })}
            {field('fromCode', 'IATA code', { placeholder: 'DEL', maxLength: 3, required: true })}
            {field('fromAirport', 'Airport', { placeholder: 'Indira Gandhi International Airport', required: true })}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3 sm:col-span-2">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Arrival</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {field('toCity', 'City', { placeholder: 'Mumbai', required: true })}
            {field('toCode', 'IATA code', { placeholder: 'BOM', maxLength: 3, required: true })}
            {field('toAirport', 'Airport', { placeholder: 'Chhatrapati Shivaji Maharaj International Airport', required: true })}
          </div>
        </div>
        {field('departureTime', 'Departure time', { type: 'datetime-local', required: true })}
        {field('arrivalTime', 'Arrival time', { type: 'datetime-local', required: true })}
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 sm:col-span-2">Prices per seat (₹)</p>
        {field('priceEconomy', 'Economy', { type: 'number', min: 0, required: true })}
        {field('priceBusiness', 'Business', { type: 'number', min: 1, required: true })}
        {field('priceFirst', 'First class', { type: 'number', min: 1, required: true })}
      </form>
    </Modal>
  );
}

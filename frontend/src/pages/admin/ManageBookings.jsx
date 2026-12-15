import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { PageLoader } from '../../components/Loader';
import { StatusBadge } from './ui';
import { formatCurrency, formatDate, formatTime, classLabel } from '../../utils/format';

const FILTERS = ['', 'pending', 'confirmed', 'cancelled', 'completed', 'expired'];

export default function ManageBookings() {
  const toast = useToast();
  const [bookings, setBookings] = useState(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/bookings', { params: { status, search } });
      setBookings(data.results);
    } catch (err) {
      toast.error(err.message);
    }
  }, [status, search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input-field !pl-10" placeholder="Search PNR, email or passenger name" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field sm:w-48">
          {FILTERS.map((f) => (
            <option key={f} value={f}>{f ? f.charAt(0).toUpperCase() + f.slice(1) : 'All statuses'}</option>
          ))}
        </select>
      </div>

      {!bookings ? (
        <PageLoader />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">PNR</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Flight</th>
                  <th className="px-4 py-3">Departure</th>
                  <th className="px-4 py-3">Passengers</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.length === 0 && (
                  <tr><td colSpan="8" className="px-4 py-10 text-center text-slate-500">No bookings found.</td></tr>
                )}
                {bookings.map((b) => (
                  <tr key={b._id} className="align-top hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-bold text-navy-900">{b.pnr}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <p className="font-semibold text-navy-900">{b.user?.name || '—'}</p>
                      <p className="text-xs text-slate-500">{b.user?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p className="font-semibold text-navy-900">{b.flight?.airline?.name} {b.flight?.flightNumber}</p>
                      <p className="text-xs text-slate-500">{b.flight?.from?.code} → {b.flight?.to?.code} · {classLabel(b.travelClass)}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(b.flight?.departureTime, { year: false })} · {formatTime(b.flight?.departureTime)}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <button type="button" onClick={() => setExpanded(expanded === b._id ? null : b._id)} className="flex items-center gap-1 font-semibold text-sky-600 hover:text-sky-700">
                        {b.passengers.length} passenger{b.passengers.length > 1 ? 's' : ''} <ChevronDown className={`h-3.5 w-3.5 transition ${expanded === b._id ? 'rotate-180' : ''}`} />
                      </button>
                      {expanded === b._id && (
                        <ul className="mt-2 space-y-1 text-xs text-slate-600">
                          {b.passengers.map((p) => (
                            <li key={p.seat} className="rounded bg-slate-50 px-2 py-1">{p.firstName} {p.lastName} · {p.age} yrs · <span className="font-bold text-navy-900">{p.seat}</span></li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-navy-900">{formatCurrency(b.fare?.total)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <span className="capitalize">{b.paymentStatus}</span>
                      <span className="block text-[11px] text-slate-400">{b.paymentMode === 'razorpay' ? 'Razorpay' : b.paymentMode === 'demo' ? 'Demo (no charge)' : '—'}</span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

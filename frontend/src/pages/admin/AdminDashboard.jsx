import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeIndianRupee, BookOpen, CalendarClock, Plane, TicketX, Users, Wallet, Eye } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { PageLoader } from '../../components/Loader';
import { StatCard, StatusBadge } from './ui';
import { formatCurrency, formatDate, formatTime } from '../../utils/format';

export default function AdminDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);

  useEffect(() => {
    api
      .get('/admin/stats')
      .then(({ data: res }) => setData(res))
      .catch((err) => toast.error(err.message));
  }, [toast]);

  if (!data) return <PageLoader />;
  const s = data.stats;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total bookings" value={s.totalBookings} icon={BookOpen} accent="sky" sub={`${s.confirmedBookings} confirmed`} />
        <StatCard label="Total users" value={s.totalUsers} icon={Users} accent="violet" sub="Registered travellers" />
        <StatCard label="Total flights" value={s.totalFlights} icon={Plane} accent="navy" sub="Active in inventory" />
        <StatCard label="Revenue (paid)" value={formatCurrency(s.revenue)} icon={BadgeIndianRupee} accent="emerald" sub={`${s.demoPayments} demo payments`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Upcoming trips" value={s.upcomingBookings} icon={CalendarClock} accent="sky" />
        <StatCard label="Cancelled" value={s.cancelledBookings} icon={TicketX} accent="amber" />
        <StatCard label="Payments" value={`${s.demoPayments} demo`} icon={Wallet} accent="violet" sub="Gateway not configured" />
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy-900">Recent bookings</h2>
          <Link to="/admin/bookings" className="text-sm font-bold text-sky-600 hover:text-sky-700">View all</Link>
        </div>
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">PNR</th>
                  <th className="px-4 py-3">Traveller</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Departure</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentBookings.length === 0 && (
                  <tr><td colSpan="6" className="px-4 py-8 text-center text-slate-500">No bookings yet.</td></tr>
                )}
                {data.recentBookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-bold text-navy-900">{b.pnr}</td>
                    <td className="px-4 py-3 text-slate-600">{b.user?.name || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{b.flight?.from?.code} → {b.flight?.to?.code}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(b.flight?.departureTime, { year: false })} · {formatTime(b.flight?.departureTime)}</td>
                    <td className="px-4 py-3 font-semibold text-navy-900">{formatCurrency(b.fare?.total)}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        <Eye className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
        <p>Flight inventory is seeded demo data. Payments are simulated until Razorpay keys are configured in <code className="rounded bg-white/70 px-1">backend/.env</code>.</p>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarX, Download, Plane, Ticket, X } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { PageLoader, InlineSpinner } from '../components/Loader';
import Modal from '../components/Modal';
import { formatCurrency, formatDate, formatDuration, formatTime, classLabel } from '../utils/format';

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  expired: 'bg-slate-100 text-slate-500 border-slate-200',
  completed: 'bg-sky-50 text-sky-700 border-sky-200'
};

const PAYMENT_LABEL = {
  pending: 'Awaiting payment',
  paid: 'Paid',
  refunded: 'Refunded',
  failed: 'Failed'
};

export default function MyBookings() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data: res } = await api.get('/bookings');
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const { data } = await api.post(`/bookings/${cancelTarget._id}/cancel`);
      toast.success(data.message);
      setCancelTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  };

  const download = async (booking) => {
    setDownloadingId(booking._id);
    try {
      const { data } = await api.get(`/bookings/${booking._id}/ticket`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `SkyBook-${booking.pnr}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) return <PageLoader />;

  const list = data?.[tab] || [];
  const cancellable = (b) =>
    b.status === 'pending' ||
    (b.status === 'confirmed' && (new Date(b.flight.departureTime) - new Date()) / 3600000 >= 24);

  return (
    <div className="page-enter bg-slate-50 pb-20">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-sky-600">Your trips</p>
            <h1 className="mt-1 text-3xl font-extrabold text-navy-900">My bookings</h1>
            <p className="mt-1 text-sm text-slate-500">Manage upcoming journeys, download tickets and review past trips.</p>
          </div>
          <Link to="/flights" className="btn-primary"><Plane className="h-4 w-4 -rotate-45" /> Book a new flight</Link>
        </div>

        <div className="mt-8 inline-flex rounded-2xl bg-white p-1.5 shadow-soft">
          {[
            { id: 'upcoming', label: 'Upcoming', count: data?.upcoming?.length || 0 },
            { id: 'past', label: 'Previous', count: data?.past?.length || 0 }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-5 py-2 text-sm font-bold transition ${
                tab === t.id ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label} <span className={`ml-1 rounded-full px-1.5 text-[11px] ${tab === t.id ? 'bg-sky-500/40 text-sky-100' : 'bg-slate-100 text-slate-500'}`}>{t.count}</span>
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-4">
          {list.length === 0 && (
            <div className="card flex flex-col items-center p-12 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-500"><Ticket className="h-7 w-7" /></span>
              <h3 className="mt-4 text-lg font-bold text-navy-900">{tab === 'upcoming' ? 'No upcoming trips' : 'No previous trips'}</h3>
              <p className="mt-1 text-sm text-slate-500">{tab === 'upcoming' ? 'Time to plan your next journey.' : 'Your completed and cancelled bookings will appear here.'}</p>
              {tab === 'upcoming' && <Link to="/flights" className="btn-primary mt-5">Search flights</Link>}
            </div>
          )}

          {list.map((b) => (
            <article key={b._id} className={`card overflow-hidden transition hover:shadow-card ${b.status === 'cancelled' || b.status === 'expired' ? 'opacity-75' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 sm:px-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg text-[10px] font-extrabold text-white" style={{ backgroundColor: b.flight.airline?.logoColor || '#0b2545' }}>
                    {b.flight.airline?.code || 'SB'}
                  </span>
                  <p className="text-sm font-bold text-navy-900">{b.flight.airline?.name} {b.flight.flightNumber}</p>
                  <span className="hidden text-xs text-slate-400 sm:inline">PNR</span>
                  <span className="rounded-md bg-navy-900 px-2 py-0.5 text-xs font-bold tracking-widest text-white">{b.pnr}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full border px-3 py-1 text-[11px] font-bold capitalize ${STATUS_STYLES[b.status] || STATUS_STYLES.pending}`}>{b.status}</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">{PAYMENT_LABEL[b.paymentStatus]}</span>
                </div>
              </div>

              <div className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <p className="text-lg font-extrabold text-navy-900">{formatTime(b.flight.departureTime)}</p>
                    <p className="text-sm font-bold text-sky-600">{b.flight.from.code}</p>
                    <span className="text-xs text-slate-400">{b.flight.from.city}</span>
                    <Plane className="h-4 w-4 -rotate-45 text-slate-300" />
                    <p className="text-lg font-extrabold text-navy-900">{formatTime(b.flight.arrivalTime)}</p>
                    <p className="text-sm font-bold text-sky-600">{b.flight.to.code}</p>
                    <span className="text-xs text-slate-400">{b.flight.to.city}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(b.flight.departureTime)} · {formatDuration(b.flight.durationMinutes)} · {classLabel(b.travelClass)} · {b.passengers.length}{' '}
                    {b.passengers.length === 1 ? 'passenger' : 'passengers'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {b.passengers.map((p) => (
                      <span key={p.seat} className="rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                        {p.firstName} {p.lastName} · {p.age} yrs · <span className="text-sky-600">{p.seat}</span>
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <p className="text-xl font-extrabold text-navy-900">{formatCurrency(b.fare.total)}</p>
                  <p className="text-[11px] text-slate-400">
                    {b.paymentMode === 'demo' ? 'Demo payment' : b.paymentMode === 'razorpay' ? 'Paid via Razorpay' : 'Not paid'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(b.status === 'confirmed' || b.status === 'completed') && (
                      <button type="button" onClick={() => download(b)} disabled={downloadingId === b._id} className="btn-secondary !px-3 !py-1.5 text-xs">
                        {downloadingId === b._id ? <InlineSpinner className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />} Ticket PDF
                      </button>
                    )}
                    {cancellable(b) && (
                      <button type="button" onClick={() => setCancelTarget(b)} className="btn-danger !py-1.5 text-xs">
                        <X className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel this booking?"
        footer={
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setCancelTarget(null)} className="btn-secondary">Keep booking</button>
            <button type="button" onClick={cancel} disabled={cancelling} className="btn-danger !bg-rose-600 !px-5 !py-2.5 !text-white hover:!bg-rose-700">
              {cancelling ? 'Cancelling…' : 'Yes, cancel booking'}
            </button>
          </div>
        }
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-500"><CalendarX className="h-5 w-5" /></span>
          <p className="text-sm leading-relaxed text-slate-600">
            {cancelTarget?.status === 'pending'
              ? 'This unpaid booking will be released and its seats returned to the flight.'
              : `Booking ${cancelTarget?.pnr} will be cancelled and the full amount refunded to your original payment method. This cannot be undone.`}
          </p>
        </div>
      </Modal>
    </div>
  );
}

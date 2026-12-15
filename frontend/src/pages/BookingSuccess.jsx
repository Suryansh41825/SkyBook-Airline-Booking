import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Download, Mail, Ticket } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { PageLoader } from '../components/Loader';
import { FlightSummary } from '../components/BookingSummary';
import { formatDate, formatTime } from '../utils/format';

export default function BookingSuccess() {
  const { bookingId } = useParams();
  const toast = useToast();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    api
      .get(`/bookings/${bookingId}`)
      .then(({ data }) => setBooking(data.booking))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [bookingId, toast]);

  const download = async () => {
    setDownloading(true);
    try {
      const { data } = await api.get(`/bookings/${bookingId}/ticket`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `SkyBook-${booking.pnr}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Could not download the ticket. ' + (err.message || ''));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <PageLoader />;
  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-navy-900">Booking not found</h1>
        <Link to="/bookings" className="btn-primary mt-6">Go to my bookings</Link>
      </div>
    );
  }

  return (
    <div className="page-enter bg-slate-50 pb-20">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="card overflow-hidden text-center">
          <div className="bg-gradient-to-br from-navy-900 via-navy-800 to-sky-700 px-6 py-12 text-white">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white/10 ring-4 ring-white/15">
              <CheckCircle2 className="h-14 w-14 text-emerald-400" strokeWidth={1.6} />
            </span>
            <h1 className="mt-6 text-3xl font-extrabold sm:text-4xl">Booking confirmed!</h1>
            <p className="mt-2 text-sky-100">
              {booking.paymentMode === 'demo'
                ? 'Demo payment verified — no real money was charged.'
                : 'Payment verified successfully.'}
            </p>
            <div className="mx-auto mt-6 inline-block rounded-2xl bg-white/10 px-8 py-4 backdrop-blur">
              <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-sky-200">Your PNR</p>
              <p className="mt-1 text-4xl font-extrabold tracking-[0.2em]">{booking.pnr}</p>
            </div>
          </div>

          <div className="p-6 text-left sm:p-8">
            <FlightSummary flight={booking.flight} travelClass={booking.travelClass} />
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Departing</p>
                <p className="mt-1 font-bold text-navy-900">{formatDate(booking.flight.departureTime)}</p>
                <p className="text-sm text-slate-500">{formatTime(booking.flight.departureTime)} · {booking.flight.from.airport}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Passengers</p>
                {booking.passengers.map((p) => (
                  <p key={p.seat} className="mt-1 text-sm font-semibold text-navy-900">
                    {p.firstName} {p.lastName} <span className="font-normal text-slate-500">· Seat {p.seat}</span>
                  </p>
                ))}
              </div>
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm text-slate-500">
              <Mail className="h-4 w-4 text-sky-500" /> Your e-ticket has been sent to <span className="font-semibold text-navy-900">{booking.contact.email}</span>
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={download} disabled={downloading} className="btn-primary flex-1">
                <Download className="h-4 w-4" /> {downloading ? 'Preparing PDF…' : 'Download e-ticket (PDF)'}
              </button>
              <Link to="/bookings" className="btn-secondary flex-1">
                <Ticket className="h-4 w-4" /> View my bookings <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

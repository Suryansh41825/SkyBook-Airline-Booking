import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CreditCard, Landmark, Lock, Smartphone, Wallet, CheckCircle2 } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { PageLoader } from '../components/Loader';
import { FlightSummary, FareBreakdown } from '../components/BookingSummary';
import { formatCurrency, classLabel } from '../utils/format';

const DEMO_METHODS = [
  { id: 'card', label: 'Card', icon: CreditCard, hint: 'Visa, Mastercard, RuPay' },
  { id: 'upi', label: 'UPI', icon: Smartphone, hint: 'GPay, PhonePe, Paytm' },
  { id: 'netbanking', label: 'Net banking', icon: Landmark, hint: 'All major banks' },
  { id: 'wallet', label: 'Wallet', icon: Wallet, hint: 'Paytm, Amazon Pay, Mobikwik' }
];

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function Payment() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [booking, setBooking] = useState(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  const [method, setMethod] = useState('card');
  const [remaining, setRemaining] = useState('');
  const orderStarted = useRef(false);

  useEffect(() => {
    if (!booking) return undefined;
    const tick = () => {
      const ms = new Date(booking.expiresAt) - new Date();
      if (ms <= 0) return setRemaining('Hold expired');
      const m = Math.floor(ms / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setRemaining(`${m}:${String(s).padStart(2, '0')}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [booking]);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/bookings/${bookingId}`);
        const b = data.booking;
        if (b.status === 'confirmed') {
          navigate(`/booking-success/${bookingId}`, { replace: true });
          return;
        }
        setBooking(b);
        if (!orderStarted.current) {
          orderStarted.current = true;
          const pay = await api.post(`/bookings/${bookingId}/payments`);
          setOrder(pay.data);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [bookingId, navigate]);

  const confirm = useCallback(
    async (payload) => {
      setPaying(true);
      try {
        const { data } = await api.post('/bookings/payments/verify', payload);
        toast.success(data.message);
        navigate(`/booking-success/${bookingId}`, { replace: true });
      } catch (err) {
        toast.error(err.message);
        setPaying(false);
      }
    },
    [bookingId, navigate, toast]
  );

  const handleDemoPay = async () => {
    if (!order) return;
    // Simulate gateway latency so the UX reflects a real checkout
    setPaying(true);
    await new Promise((r) => setTimeout(r, 1200));
    confirm({ orderId: order.orderId, paymentId: order.orderId, method });
  };

  const handleRazorpayPay = async () => {
    const ok = await loadRazorpayScript();
    if (!ok) {
      toast.error('Could not load the Razorpay checkout. Please check your connection and try again.');
      return;
    }
    setPaying(true);
    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amount * 100,
      currency: order.currency,
      name: 'SkyBook',
      description: `Booking ${booking.pnr}`,
      order_id: order.orderId,
      theme: { color: '#0ea5e9' },
      handler: (res) => {
        confirm({
          orderId: res.razorpay_order_id,
          paymentId: res.razorpay_payment_id,
          signature: res.razorpay_signature
        });
      },
      modal: { ondismiss: () => setPaying(false) },
      prefill: { name: booking.user?.name || '', email: booking.contact.email, contact: booking.contact.phone }
    });
    rzp.open();
  };

  if (loading) return <PageLoader />;
  if (error && !booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-rose-500" />
        <h1 className="mt-4 text-2xl font-bold text-navy-900">Unable to load this booking</h1>
        <p className="mt-2 text-slate-500">{error}</p>
        <Link to="/bookings" className="btn-primary mt-6">Go to my bookings</Link>
      </div>
    );
  }

  const isDemo = order?.mode === 'demo';

  return (
    <div className="page-enter bg-slate-50 pb-20">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link to={`/booking/${booking.flight._id}?class=${booking.travelClass}&passengers=${booking.passengers.length}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-navy-900">
          <ArrowLeft className="h-4 w-4" /> Back to passenger details
        </Link>
        <h1 className="mt-3 text-3xl font-extrabold text-navy-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-500">
          Booking reference <span className="font-bold text-navy-900">{booking.pnr}</span> · {classLabel(booking.travelClass)} · {booking.passengers.length}{' '}
          {booking.passengers.length === 1 ? 'passenger' : 'passengers'}
          {remaining && <span className="ml-2 rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">Seat hold {remaining}</span>}
        </p>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            {isDemo ? (
              <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
                <div>
                  <p className="font-bold">Demo payment — no real money will be charged.</p>
                  <p className="mt-1 text-sky-800/80">
                    Razorpay API keys are not configured on this server. The payment below is simulated and clearly recorded as a demo
                    payment. Add <code className="rounded bg-white/60 px-1">RAZORPAY_KEY_ID</code> and{' '}
                    <code className="rounded bg-white/60 px-1">RAZORPAY_KEY_SECRET</code> to enable real gateway payments.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                <Lock className="mt-0.5 h-5 w-5 shrink-0" />
                <p>Razorpay is configured. You will be redirected to the secure Razorpay checkout to complete a real payment.</p>
              </div>
            )}

            <section className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold text-navy-900">Payment method</h2>
              {isDemo ? (
                <>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {DEMO_METHODS.map((m) => {
                      const Icon = m.icon;
                      const active = method === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMethod(m.id)}
                          className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                            active ? 'border-sky-500 bg-sky-50' : 'border-slate-100 hover:border-sky-200'
                          }`}
                        >
                          <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${active ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                            <Icon className="h-5 w-5" />
                          </span>
                          <span>
                            <span className="block text-sm font-bold text-navy-900">{m.label}</span>
                            <span className="block text-xs text-slate-500">{m.hint}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                    <p className="font-semibold text-slate-700">No card details are required in demo mode.</p>
                    <p className="mt-1">The backend verifies this demo payment record and only then confirms your booking — the client cannot mark a booking as paid on its own.</p>
                  </div>
                  <button type="button" onClick={handleDemoPay} disabled={paying || !order} className="btn-primary mt-5 w-full">
                    {paying ? 'Processing demo payment…' : `Pay ${formatCurrency(order?.amount ?? booking.fare.total)} (demo)`}
                  </button>
                </>
              ) : (
                <button type="button" onClick={handleRazorpayPay} disabled={paying || !order} className="btn-primary mt-5 w-full">
                  <Lock className="h-4 w-4" /> {paying ? 'Opening Razorpay…' : `Pay ${formatCurrency(order?.amount ?? booking.fare.total)} with Razorpay`}
                </button>
              )}
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold text-navy-900">Traveller & contact</h2>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {booking.passengers.map((p) => (
                  <li key={p.seat} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <span className="font-semibold text-navy-900">{p.firstName} {p.lastName}</span>
                    <span>{p.age} yrs · Seat {p.seat}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-slate-500">E-ticket will be sent to <span className="font-semibold text-navy-900">{booking.contact.email}</span></p>
            </section>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="card overflow-hidden">
              <div className="bg-navy-900 px-5 py-4 text-white">
                <p className="text-xs font-semibold uppercase tracking-widest text-sky-300">Review & pay</p>
              </div>
              <div className="p-5">
                <FlightSummary flight={booking.flight} travelClass={booking.travelClass} compact />
                <div className="mt-5">
                  <FareBreakdown fare={booking.fare} seats={booking.seats} />
                </div>
                <p className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {isDemo ? 'Demo checkout — nothing is charged' : '256-bit encrypted checkout'}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Armchair, CreditCard, Info, ShieldCheck, UserRound, AlertCircle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageLoader } from '../components/Loader';
import SeatMap from '../components/SeatMap';
import { FlightSummary, FareBreakdown, estimateFare } from '../components/BookingSummary';
import { classLabel, formatCurrency, formatDate } from '../utils/format';

const emptyPassenger = () => ({ firstName: '', lastName: '', age: '' });

export default function Booking() {
  const { flightId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const travelClass = params.get('class') || 'economy';
  const passengerCount = Math.min(9, Math.max(1, Number(params.get('passengers')) || 1));

  const [flight, setFlight] = useState(null);
  const [seatMap, setSeatMap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [passengers, setPassengers] = useState(Array.from({ length: passengerCount }, emptyPassenger));
  const [seats, setSeats] = useState([]);
  const [contact, setContact] = useState({ email: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [f, s] = await Promise.all([
          api.get(`/flights/${flightId}`, { params: { class: travelClass } }),
          api.get(`/flights/${flightId}/seats`, { params: { class: travelClass } })
        ]);
        setFlight(f.data.flight);
        setSeatMap(s.data.seatMap);
        if (s.data.seatsAvailable < passengerCount) {
          setError(`Only ${s.data.seatsAvailable} seats are left in ${classLabel(travelClass)} for this flight.`);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [flightId, travelClass, passengerCount]);

  useEffect(() => {
    if (user) setContact((c) => ({ email: c.email || user.email, phone: c.phone || user.phone || '' }));
  }, [user]);

  const fare = useMemo(
    () => (flight ? estimateFare(flight.price, seats.length || passengerCount) : null),
    [flight, seats.length, passengerCount]
  );

  const updatePassenger = (index, key, value) => {
    setPassengers((list) => list.map((p, i) => (i === index ? { ...p, [key]: value } : p)));
  };

  const toggleSeat = (id) => {
    setSeats((current) => {
      if (current.includes(id)) return current.filter((s) => s !== id);
      if (current.length >= passengerCount) {
        toast.info(`You can select up to ${passengerCount} seat${passengerCount > 1 ? 's' : ''}. Deselect one first.`);
        return current;
      }
      return [...current, id];
    });
  };

  const validate = () => {
    if (seats.length !== passengerCount) return `Please select ${passengerCount} seat${passengerCount > 1 ? 's' : ''} to continue.`;
    for (let i = 0; i < passengers.length; i += 1) {
      const p = passengers[i];
      if (p.firstName.trim().length < 2) return `Passenger ${i + 1}: first name must be at least 2 characters.`;
      if (!p.lastName.trim()) return `Passenger ${i + 1}: last name is required.`;
      const age = Number(p.age);
      if (!Number.isInteger(age) || age < 0 || age > 120) return `Passenger ${i + 1}: please enter a valid age.`;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) return 'Please provide a valid contact email.';
    if (!/^[0-9+\-\s]{7,15}$/.test(contact.phone.trim())) return 'Please provide a valid phone number.';
    return null;
  };

  const handleSubmit = async () => {
    setTouched(true);
    const problem = validate();
    if (problem) {
      toast.error(problem);
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        flightId,
        travelClass,
        seats,
        passengers: passengers.map((p) => ({ ...p, age: Number(p.age) })),
        contactEmail: contact.email,
        contactPhone: contact.phone
      });
      toast.success(data.message);
      navigate(`/payment/${data.booking._id}`, { replace: true });
    } catch (err) {
      toast.error(err.message);
      if (err.status === 409) {
        // Seats were taken meanwhile – refresh the map
        const s = await api.get(`/flights/${flightId}/seats`, { params: { class: travelClass } }).catch(() => null);
        if (s) setSeatMap(s.data.seatMap);
        setSeats([]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader />;
  if (error && !flight) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-rose-500" />
        <h1 className="mt-4 text-2xl font-bold text-navy-900">Unable to load this flight</h1>
        <p className="mt-2 text-slate-500">{error}</p>
        <Link to="/flights" className="btn-primary mt-6">Browse flights</Link>
      </div>
    );
  }

  const steps = ['Passengers & seats', 'Payment', 'Confirmed'];
  const seatsComplete = seats.length === passengerCount;

  return (
    <div className="page-enter bg-slate-50 pb-20">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Stepper */}
        <ol className="mb-8 flex items-center gap-3 text-xs font-bold sm:text-sm">
          {steps.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-3">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${i === 0 ? 'bg-sky-500 text-white' : 'bg-white text-slate-400 shadow-soft'}`}>{i + 1}</span>
              <span className={i === 0 ? 'text-navy-900' : 'text-slate-400'}>{s}</span>
              {i < steps.length - 1 && <span className="h-px flex-1 bg-slate-200" />}
            </li>
          ))}
        </ol>

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            {error && (
              <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /> {error}
              </div>
            )}

            {/* Passengers */}
            <section className="card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
                <UserRound className="h-5 w-5 text-sky-500" /> Passenger details
              </h2>
              <p className="mt-1 text-sm text-slate-500">Names must match the government ID presented at the airport.</p>
              <div className="mt-5 space-y-5">
                {passengers.map((p, i) => (
                  <div key={i} className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4">
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Passenger {i + 1}</p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="label" htmlFor={`fn-${i}`}>First name</label>
                        <input id={`fn-${i}`} className="input-field" value={p.firstName} onChange={(e) => updatePassenger(i, 'firstName', e.target.value)} placeholder="Aarav" />
                      </div>
                      <div>
                        <label className="label" htmlFor={`ln-${i}`}>Last name</label>
                        <input id={`ln-${i}`} className="input-field" value={p.lastName} onChange={(e) => updatePassenger(i, 'lastName', e.target.value)} placeholder="Mehta" />
                      </div>
                      <div>
                        <label className="label" htmlFor={`age-${i}`}>Age</label>
                        <input id={`age-${i}`} type="number" min="0" max="120" className="input-field" value={p.age} onChange={(e) => updatePassenger(i, 'age', e.target.value)} placeholder="30" />
                      </div>
                    </div>
                    {touched && p.firstName.trim().length < 2 && <p className="mt-2 text-xs font-semibold text-rose-600">First name is required (min 2 characters).</p>}
                  </div>
                ))}
              </div>
            </section>

            {/* Seats */}
            <section className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
                  <Armchair className="h-5 w-5 text-sky-500" /> Select seats
                </h2>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${seatsComplete ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                  {seats.length} / {passengerCount} selected
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">{classLabel(travelClass)} cabin · seat selection is complimentary on SkyBook.</p>
              <div className="mt-5">
                <SeatMap seatMap={seatMap} selected={seats} onToggle={toggleSeat} />
              </div>
            </section>

            {/* Contact */}
            <section className="card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
                <CreditCard className="h-5 w-5 text-sky-500" /> Contact details
              </h2>
              <p className="mt-1 text-sm text-slate-500">Your e-ticket and booking updates will be sent here.</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="contact-email">Email</label>
                  <input id="contact-email" type="email" className="input-field" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="contact-phone">Phone</label>
                  <input id="contact-phone" className="input-field" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="+91 98765 43210" />
                </div>
              </div>
            </section>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="card overflow-hidden">
              <div className="bg-navy-900 px-5 py-4 text-white">
                <p className="text-xs font-semibold uppercase tracking-widest text-sky-300">Fare summary</p>
                <p className="mt-1 text-sm text-slate-300">{flight.from.city} → {flight.to.city} · {formatDate(flight.departureTime)}</p>
              </div>
              <div className="p-5">
                <FlightSummary flight={flight} travelClass={travelClass} />
                <div className="mt-5">
                  <FareBreakdown fare={fare} seats={seats} />
                </div>
                <button type="button" onClick={handleSubmit} disabled={submitting || !seatsComplete} className="btn-primary mt-6 w-full">
                  {submitting ? 'Reserving seats…' : `Continue to payment · ${formatCurrency(fare.total)}`}
                </button>
                <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Seats are held for 15 minutes while you complete the payment. Nothing is charged until you confirm.
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
                  <ShieldCheck className="h-3.5 w-3.5" /> Secure checkout · server-verified payments
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

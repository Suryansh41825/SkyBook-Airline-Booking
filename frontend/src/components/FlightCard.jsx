import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Plane, Wifi, UtensilsCrossed, Luggage, Armchair } from 'lucide-react';
import { formatCurrency, formatDuration, formatTime } from '../utils/format';
import { classLabel } from '../utils/format';

const AMENITY_ICONS = {
  Meal: UtensilsCrossed,
  'Cabin baggage': Luggage,
  Wi: Wifi,
  USB: Armchair
};

const Amenity = ({ label }) => {
  const Icon = Object.keys(AMENITY_ICONS).find((k) => label.startsWith(k));
  const I = Icon ? AMENITY_ICONS[Icon] : Plane;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
      <I className="h-3 w-3" /> {label}
    </span>
  );
};

export default function FlightCard({ flight, travelClass, passengers, onSelect }) {
  const lowSeats = flight.seatsAvailable <= 6;
  return (
    <article className="group card overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-card">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center lg:p-6">
        {/* Airline */}
        <div className="flex items-center gap-3 sm:w-44 sm:shrink-0">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white shadow-soft"
            style={{ backgroundColor: flight.airline.logoColor || '#0b2545' }}
          >
            {flight.airline.code}
          </span>
          <div>
            <p className="text-sm font-bold text-navy-900">{flight.airline.name}</p>
            <p className="text-xs text-slate-500">
              {flight.flightNumber} · {flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop`}
            </p>
          </div>
        </div>

        {/* Times */}
        <div className="flex flex-1 items-center gap-3">
          <div>
            <p className="text-xl font-extrabold text-navy-900">{formatTime(flight.departureTime)}</p>
            <p className="text-xs font-semibold text-slate-500">{flight.from.code}</p>
            <p className="text-[11px] text-slate-400">{flight.from.city}</p>
          </div>
          <div className="flex flex-1 flex-col items-center px-1">
            <span className="text-[11px] font-semibold text-slate-500">{formatDuration(flight.durationMinutes)}</span>
            <div className="relative my-1 flex w-full items-center">
              <span className="h-px flex-1 border-t border-dashed border-slate-300" />
              <Plane className="mx-1 h-4 w-4 -rotate-45 text-sky-500 transition group-hover:translate-x-1" fill="currentColor" strokeWidth={0} />
              <span className="h-px flex-1 border-t border-dashed border-slate-300" />
            </div>
            <span className="text-[11px] text-slate-400">{classLabel(travelClass)}</span>
          </div>
          <div className="text-right">
            <p className="text-xl font-extrabold text-navy-900">{formatTime(flight.arrivalTime)}</p>
            <p className="text-xs font-semibold text-slate-500">{flight.to.code}</p>
            <p className="text-[11px] text-slate-400">{flight.to.city}</p>
          </div>
        </div>

        {/* Price + CTA */}
        <div className="flex items-center justify-between gap-4 border-t border-dashed border-slate-200 pt-4 sm:w-48 sm:shrink-0 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <div className="text-left sm:text-right">
            <p className="text-2xl font-extrabold text-navy-900">{formatCurrency(flight.price)}</p>
            <p className="text-[11px] text-slate-500">
              per traveller · {passengers > 1 ? `${formatCurrency(flight.price * passengers)} total` : 'all inclusive base'}
            </p>
            <p className={`mt-1 text-[11px] font-semibold ${lowSeats ? 'text-amber-600' : 'text-emerald-600'}`}>
              {lowSeats ? `Only ${flight.seatsAvailable} seats left` : `${flight.seatsAvailable} seats available`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelect(flight)}
            className="btn-primary w-full sm:w-auto"
          >
            Book now <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3 lg:px-6">
        {flight.amenities.slice(0, 4).map((a) => (
          <Amenity key={a} label={a} />
        ))}
      </div>
    </article>
  );
}

export function FlightSkeleton() {
  return (
    <div className="card p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="skeleton h-11 w-40" />
        <div className="skeleton h-14 flex-1" />
        <div className="skeleton h-16 w-44" />
      </div>
      <div className="skeleton mt-4 h-8 w-full" />
    </div>
  );
}

import { Plane, ArrowRight } from 'lucide-react';
import { formatCurrency, formatDuration, formatDate, formatTime, classLabel } from '../utils/format';

export function FlightSummary({ flight, travelClass, compact = false }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold text-white" style={{ backgroundColor: flight.airline?.logoColor || '#0b2545' }}>
          {flight.airline?.code || 'SB'}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-navy-900">
            {flight.airline?.name} {flight.flightNumber}
          </p>
          <p className="text-xs text-slate-500">
            {formatDate(flight.departureTime, { year: false })} · {classLabel(travelClass)} · {formatDuration(flight.durationMinutes)}
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <div>
          <p className="text-lg font-extrabold text-navy-900">{formatTime(flight.departureTime)}</p>
          <p className="text-xs font-semibold text-slate-600">{flight.from.code}</p>
          <p className="text-[11px] text-slate-400">{flight.from.city}</p>
        </div>
        <div className="flex flex-1 items-center px-2">
          <span className="h-px flex-1 border-t border-dashed border-slate-300" />
          <Plane className="mx-1 h-4 w-4 -rotate-45 text-sky-500" fill="currentColor" strokeWidth={0} />
          <span className="h-px flex-1 border-t border-dashed border-slate-300" />
        </div>
        <div className="text-right">
          <p className="text-lg font-extrabold text-navy-900">{formatTime(flight.arrivalTime)}</p>
          <p className="text-xs font-semibold text-slate-600">{flight.to.code}</p>
          <p className="text-[11px] text-slate-400">{flight.to.city}</p>
        </div>
      </div>
      {!compact && (
        <p className="mt-3 text-[11px] text-slate-400">
          {flight.from.airport} ({flight.from.terminal}) → {flight.to.airport} ({flight.to.terminal})
        </p>
      )}
    </div>
  );
}

export function FareBreakdown({ fare, seats = [] }) {
  const rows = [
    ['Base fare', fare.baseFare],
    ['Taxes & fees', fare.taxesAndFees],
    ['Convenience fee', fare.convenienceFee]
  ];
  return (
    <div className="space-y-2.5 text-sm">
      {seats.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {seats.map((s) => (
            <span key={s} className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-bold text-sky-700">{s}</span>
          ))}
        </div>
      )}
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between text-slate-600">
          <span>{label}</span>
          <span className="font-semibold text-slate-800">{formatCurrency(value)}</span>
        </div>
      ))}
      <div className="flex items-center justify-between border-t border-dashed border-slate-200 pt-3">
        <span className="font-bold text-navy-900">Total payable</span>
        <span className="text-xl font-extrabold text-navy-900">{formatCurrency(fare.total)}</span>
      </div>
    </div>
  );
}

export const estimateFare = (pricePerSeat, count) => {
  const baseFare = Math.round(pricePerSeat * count);
  const taxesAndFees = Math.round(baseFare * 0.12);
  const convenienceFee = 349;
  return { baseFare, taxesAndFees, convenienceFee, total: baseFare + taxesAndFees + convenienceFee };
};

export function ContinueButton({ onClick, disabled, loading, children }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled || loading} className="btn-primary w-full">
      {loading ? 'Please wait…' : children} {!loading && <ArrowRight className="h-4 w-4" />}
    </button>
  );
}

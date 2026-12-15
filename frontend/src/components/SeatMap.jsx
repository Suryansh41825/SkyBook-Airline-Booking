import { Plane, X } from 'lucide-react';

const GROUP_SIZES = { 6: [3, 3], 4: [2, 2], 2: [2] };

export default function SeatMap({ seatMap, selected, onToggle, disabled = false }) {
  if (!seatMap) return null;
  const groups = GROUP_SIZES[seatMap.cols.length] || [Math.ceil(seatMap.cols.length / 2)];
  let colIndex = 0;
  const grouped = groups.map((size) => {
    const g = seatMap.cols.slice(colIndex, colIndex + size);
    colIndex += size;
    return g;
  });

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
        <Legend className="bg-white border-slate-300" label="Available" />
        <Legend className="bg-sky-500 border-sky-500" label="Selected" />
        <Legend className="bg-slate-200 border-slate-200" label="Occupied" />
      </div>
      <div className="max-h-[440px] overflow-y-auto overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="mb-3 flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
          <Plane className="h-3.5 w-3.5 -rotate-45" /> Front of aircraft
        </div>
        <div className="min-w-max">
          {Array.from({ length: seatMap.rows }).map((_, rowIdx) => {
            const row = rowIdx + 1;
            return (
              <div key={row} className="flex items-center gap-2">
                <span className="w-5 text-right text-[11px] font-bold text-slate-400">{row}</span>
                {grouped.map((group, gIdx) => (
                  <div key={gIdx} className="flex gap-1.5">
                    {group.map((col) => {
                      const id = `${seatMap.prefix}${row}${col}`;
                      const booked = seatMap.bookedSeats.includes(id);
                      const isSelected = selected.includes(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={booked || disabled}
                          onClick={() => onToggle(id)}
                          title={`${id}${booked ? ' — occupied' : ''}`}
                          aria-pressed={isSelected}
                          className={`flex h-8 w-8 items-center justify-center rounded-md border text-[10px] font-bold transition sm:h-9 sm:w-9 ${
                            booked
                              ? 'cursor-not-allowed border-slate-200 bg-slate-200 text-slate-400'
                              : isSelected
                                ? 'border-sky-500 bg-sky-500 text-white shadow-soft scale-105'
                                : 'border-slate-300 bg-white text-slate-600 hover:border-sky-400 hover:bg-sky-50'
                          }`}
                        >
                          {booked ? <X className="h-3.5 w-3.5" /> : col}
                        </button>
                      );
                    })}
                  </div>
                ))}
                <span className="w-5 text-[11px] font-bold text-slate-400">{row}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Legend({ className, label }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-4 w-4 rounded border-2 ${className}`} /> {label}
    </span>
  );
}

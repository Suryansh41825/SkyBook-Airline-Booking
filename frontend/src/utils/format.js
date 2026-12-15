export const formatCurrency = (value, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

export const formatTime = (value) =>
  new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });

export const formatDate = (value, opts = {}) =>
  new Date(value).toLocaleDateString('en-IN', {
    weekday: opts.weekday === false ? undefined : 'short',
    day: '2-digit',
    month: 'short',
    year: opts.year === false ? undefined : 'numeric'
  });

export const formatDuration = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
};

export const classNames = (...parts) => parts.filter(Boolean).join(' ');

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const addDaysISO = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const TRAVEL_CLASSES = [
  { value: 'economy', label: 'Economy' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'First Class' }
];

export const classLabel = (value) => TRAVEL_CLASSES.find((c) => c.value === value)?.label || value;

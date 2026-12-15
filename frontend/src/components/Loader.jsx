import { Loader2 } from 'lucide-react';

export const Spinner = ({ label = 'Loading...', className = 'py-16' }) => (
  <div className={`flex flex-col items-center justify-center gap-3 text-slate-500 ${className}`}>
    <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const PageLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-sky-100 border-t-sky-500" />
      <p className="text-sm font-semibold tracking-wide text-navy-900">Preparing your journey…</p>
    </div>
  </div>
);

export const InlineSpinner = ({ className = 'h-4 w-4' }) => (
  <Loader2 className={`animate-spin ${className}`} />
);

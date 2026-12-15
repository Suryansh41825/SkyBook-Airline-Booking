import { Link } from 'react-router-dom';
import { Plane } from 'lucide-react';

export default function Logo({ light = false, className = '' }) {
  return (
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="SkyBook home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-sky-600 shadow-soft transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105">
        <Plane className="h-5 w-5 -rotate-45 text-white" fill="white" strokeWidth={1.5} />
      </span>
      <span
        className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}
      >
        Sky<span className="text-sky-500">Book</span>
      </span>
    </Link>
  );
}

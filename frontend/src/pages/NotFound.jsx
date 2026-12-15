import { Link } from 'react-router-dom';
import { Plane, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="page-enter flex min-h-[calc(100vh-72px)] items-center justify-center bg-slate-50 px-4">
      <div className="text-center">
        <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-sky-50 text-sky-500">
          <Plane className="h-12 w-12 -rotate-45" />
        </span>
        <p className="mt-6 text-7xl font-extrabold text-navy-900">404</p>
        <h1 className="mt-2 text-2xl font-bold text-navy-900">This flight has departed without you</h1>
        <p className="mt-2 text-slate-500">The page you're looking for doesn't exist or has been moved.</p>
        <Link to="/" className="btn-primary mt-8"><Home className="h-4 w-4" /> Back to home</Link>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Plane } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { InlineSpinner } from '../components/Loader';
import Logo from '../components/Logo';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const location = useLocation();
  const redirect = params.get('redirect') || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(redirect, { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fill = (email, password) => setForm({ email, password });

  return (
    <div className="page-enter relative flex min-h-[calc(100vh-72px)] items-center justify-center overflow-hidden bg-slate-50 px-4 py-12">
      <div className="absolute inset-0 hero-gradient opacity-[0.06]" />
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="card p-7 sm:p-8">
          <h1 className="text-2xl font-extrabold text-navy-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to manage bookings and download e-tickets.</p>
          {location.state?.message && (
            <p className="mt-4 rounded-xl bg-sky-50 px-4 py-3 text-sm font-medium text-sky-700">{location.state.message}</p>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="email">Email address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input id="email" type="email" required autoComplete="email" className="input-field !pl-10" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input id="password" type={show ? 'text' : 'password'} required autoComplete="current-password" className="input-field !pl-10 !pr-11" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Your password" />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label={show ? 'Hide password' : 'Show password'}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
              {loading ? <InlineSpinner /> : <><Plane className="h-4 w-4 -rotate-45" /> Sign in</>}
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-dashed border-sky-200 bg-sky-50/60 p-4 text-xs text-slate-600">
            <p className="font-bold text-navy-900">Demo accounts</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => fill('traveller@skybook.com', 'Travel@12345')} className="rounded-lg bg-white px-2.5 py-1 font-semibold text-sky-700 shadow-soft hover:bg-sky-100">Traveller</button>
              <button type="button" onClick={() => fill('admin@skybook.com', 'Admin@12345')} className="rounded-lg bg-white px-2.5 py-1 font-semibold text-sky-700 shadow-soft hover:bg-sky-100">Admin</button>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">traveller@skybook.com / Travel@12345 · admin@skybook.com / Admin@12345</p>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            New to SkyBook?{' '}
            <Link to={`/register${redirect !== '/' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="font-bold text-sky-600 hover:text-sky-700">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

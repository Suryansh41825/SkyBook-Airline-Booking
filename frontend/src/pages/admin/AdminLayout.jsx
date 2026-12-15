import { NavLink, Outlet } from 'react-router-dom';
import { BookOpen, LayoutDashboard, Plane, Users } from 'lucide-react';
import Logo from '../../components/Logo';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/flights', label: 'Flights', icon: Plane, end: false },
  { to: '/admin/bookings', label: 'Bookings', icon: BookOpen, end: false },
  { to: '/admin/users', label: 'Users', icon: Users, end: false }
];

export default function AdminLayout() {
  return (
    <div className="page-enter min-h-[calc(100vh-72px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-1">
          <p className="text-xs font-bold uppercase tracking-widest text-sky-600">Admin console</p>
          <h1 className="text-3xl font-extrabold text-navy-900">Operations dashboard</h1>
        </div>
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <aside>
            <nav className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible">
              {NAV.map((n) => {
                const Icon = n.icon;
                return (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    end={n.end}
                    className={({ isActive }) =>
                      `flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition ${
                        isActive ? 'bg-navy-900 text-white shadow-soft' : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" /> {n.label}
                  </NavLink>
                );
              })}
            </nav>
          </aside>
          <section className="min-w-0">
            <Outlet />
          </section>
        </div>
      </div>
    </div>
  );
}

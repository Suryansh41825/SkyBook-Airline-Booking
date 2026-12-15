import { Link } from 'react-router-dom';
import { Facebook, Instagram, Mail, MapPin, Phone, Twitter, Youtube } from 'lucide-react';
import Logo from './Logo';

const COLUMNS = [
  {
    title: 'Company',
    links: ['About SkyBook', 'Careers', 'Press', 'Investors', 'Partners']
  },
  {
    title: 'Support',
    links: ['Help centre', 'FAQs', 'Cancellation policy', 'Refund status', 'Contact us']
  },
  {
    title: 'Travel',
    links: ['Flight deals', 'Popular routes', 'Group bookings', 'Travel insurance', 'Visa information']
  },
  {
    title: 'Legal',
    links: ['Terms of use', 'Privacy policy', 'Cookie policy', 'Security', 'Accessibility']
  }
];

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              Your Journey Begins Here. Book flights across India and beyond with transparent pricing,
              instant e-tickets and 24/7 support.
            </p>
            <div className="mt-5 space-y-2 text-sm text-slate-400">
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-sky-400" /> +91 1800 200 300</p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-sky-400" /> support@skybook.com</p>
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" /> SkyBook House, Aerocity, New Delhi 110037</p>
            </div>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-bold uppercase tracking-wider text-white">{col.title}</h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l}>
                    <Link to="/flights" className="text-sm text-slate-400 transition hover:text-sky-300">
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} SkyBook. Demonstration platform — flights shown are sample inventory, not live airline schedules.
          </p>
          <div className="flex gap-3">
            {[Twitter, Instagram, Youtube, Facebook].map((Icon, i) => (
              <a key={i} href="#" onClick={(e) => e.preventDefault()} className="rounded-full bg-white/5 p-2 text-slate-300 transition hover:bg-sky-500 hover:text-white" aria-label="Social link">
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

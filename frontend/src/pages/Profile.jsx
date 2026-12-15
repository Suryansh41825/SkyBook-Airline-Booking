import { useState } from 'react';
import { KeyRound, Mail, Phone, ShieldCheck, UserRound, BadgeCheck } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { InlineSpinner } from '../components/Loader';
import { formatDate } from '../utils/format';

export default function Profile() {
  const { user, setUser, isAdmin } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', form);
      setUser(data.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast.error('New passwords do not match.');
    setSavingPw(true);
    try {
      await api.put('/auth/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success('Password changed successfully.');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  if (!user) return null;

  return (
    <div className="page-enter bg-slate-50 pb-20">
      <div className="bg-navy-900 pb-20 pt-10 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-400 to-navy-700 text-2xl font-extrabold shadow-card">
              {user.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
            </span>
            <div>
              <h1 className="text-2xl font-extrabold sm:text-3xl">{user.name}</h1>
              <p className="text-sm text-slate-300">Member since {formatDate(user.createdAt, { weekday: false })}</p>
              <span className={`mt-2 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${isAdmin ? 'bg-sky-500 text-white' : 'bg-white/10 text-sky-200'}`}>
                <BadgeCheck className="h-3.5 w-3.5" /> {isAdmin ? 'Administrator' : 'Traveller account'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={saveProfile} className="card -mt-10 p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900"><UserRound className="h-5 w-5 text-sky-500" /> Personal information</h2>
            <div className="mt-5 space-y-4">
              <div>
                <label className="label" htmlFor="p-name">Full name</label>
                <input id="p-name" className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="p-phone">Phone</label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input id="p-phone" className="input-field !pl-10" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="p-email">Email (sign-in id)</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input id="p-email" className="input-field !pl-10 bg-slate-50 text-slate-500" value={user.email} disabled />
                </div>
              </div>
            </div>
            <button type="submit" disabled={saving} className="btn-primary mt-6 w-full">
              {saving ? <InlineSpinner /> : 'Save changes'}
            </button>
          </form>

          <form onSubmit={changePassword} className="card -mt-10 p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900"><KeyRound className="h-5 w-5 text-sky-500" /> Change password</h2>
            <div className="mt-5 space-y-4">
              <div>
                <label className="label" htmlFor="current">Current password</label>
                <input id="current" type="password" required className="input-field" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="new">New password</label>
                <input id="new" type="password" required minLength={8} className="input-field" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="confirm">Confirm new password</label>
                <input id="confirm" type="password" required className="input-field" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              </div>
            </div>
            <button type="submit" disabled={savingPw} className="btn-secondary mt-6 w-full">
              {savingPw ? <InlineSpinner /> : 'Update password'}
            </button>
          </form>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50/50 p-4 text-sm text-slate-600">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sky-500" />
          <p>Your password is stored with bcrypt hashing and your session uses a signed JWT. Never share your password with anyone, including SkyBook support staff.</p>
        </div>
      </div>
    </div>
  );
}

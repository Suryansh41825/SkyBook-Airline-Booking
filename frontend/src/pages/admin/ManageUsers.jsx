import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, ShieldOff, Trash2, UserX, Search } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageLoader, InlineSpinner } from '../../components/Loader';
import Modal from '../../components/Modal';
import { formatDate } from '../../utils/format';

export default function ManageUsers() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState(null);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/users');
      setUsers(data.results);
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const update = async (u, payload, message) => {
    setBusyId(u._id);
    try {
      await api.put(`/admin/users/${u._id}`, payload);
      toast.success(message);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/users/${deleteTarget._id}`);
      toast.success('User deleted.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = (users || []).filter((u) => {
    const q = search.trim().toLowerCase();
    return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  if (!users) return <PageLoader />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">{users.length} registered account{users.length === 1 ? '' : 's'}</p>
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input-field !pl-10" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 && (
                <tr><td colSpan="6" className="px-4 py-10 text-center text-slate-500">No users found.</td></tr>
              )}
              {filtered.map((u) => {
                const isSelf = u._id === me.id || u.id === me.id;
                return (
                  <tr key={u._id || u.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-navy-700 text-xs font-bold text-white">
                          {u.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                        </span>
                        <div>
                          <p className="font-semibold text-navy-900">{u.name}{isSelf && <span className="ml-2 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-600">You</span>}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${u.role === 'admin' ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-600'}`}>{u.role}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(u.createdAt, { year: false })}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              title={u.role === 'admin' ? 'Demote to user' : 'Promote to admin'}
                              disabled={busyId === u._id}
                              onClick={() => update(u, { role: u.role === 'admin' ? 'user' : 'admin' }, `${u.name} is now ${u.role === 'admin' ? 'a user' : 'an admin'}.`)}
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-violet-50 hover:text-violet-600"
                            >
                              {u.role === 'admin' ? <ShieldOff className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                            </button>
                            <button
                              type="button"
                              title={u.isActive ? 'Deactivate account' : 'Activate account'}
                              disabled={busyId === u._id}
                              onClick={() => update(u, { isActive: !u.isActive }, `${u.name} ${u.isActive ? 'deactivated' : 'activated'}.`)}
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-amber-50 hover:text-amber-600"
                            >
                              {busyId === u._id ? <InlineSpinner className="h-4 w-4" /> : <UserX className="h-4 w-4" />}
                            </button>
                            <button
                              type="button"
                              title="Delete user"
                              onClick={() => setDeleteTarget(u)}
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this user?"
        footer={
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setDeleteTarget(null)} className="btn-secondary">Cancel</button>
            <button type="button" onClick={remove} disabled={deleting} className="btn-danger !bg-rose-600 !px-5 !py-2.5 !text-white hover:!bg-rose-700">
              {deleting ? 'Deleting…' : 'Delete user'}
            </button>
          </div>
        }
      >
        <p className="text-sm text-slate-600">
          <span className="font-bold text-navy-900">{deleteTarget?.name}</span> ({deleteTarget?.email}) will be permanently removed. Their booking history is retained for audit purposes.
        </p>
      </Modal>
    </div>
  );
}

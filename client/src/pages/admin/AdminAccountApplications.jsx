import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, Eye, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const badge = {
  pending: 'bg-amber-50 text-amber-700',
  reviewing: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
};

export default function AdminAccountApplications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState('reviewing');
  const [reviewNote, setReviewNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/account-applications', { params: { page: 1, limit: 100, search, status } });
      const data = response.data?.data;
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load applications.');
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => { load(); }, [load]);

  const saveReview = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.patch(`/admin/account-applications/${selected._id}`, { status: nextStatus, reviewNote });
      toast.success('Application status updated.');
      setSelected(null);
      setReviewNote('');
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update application.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-slate-900">Account Applications</h1><p className="mt-1 text-sm text-slate-500">Review public account-opening requests before KYC and onboarding.</p></div>
        <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700"><RefreshCw size={16}/> Refresh</button>
      </div>
      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative min-w-60 flex-1"><Search className="absolute left-3 top-3 text-slate-400" size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email, phone or reference" className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-amber-500"/></div>
        <select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm"><option value="">All statuses</option><option value="pending">Pending</option><option value="reviewing">Reviewing</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? <p className="p-8 text-center text-sm text-slate-500">Loading applications...</p> : items.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No applications found.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-4">Reference</th><th className="px-5 py-4">Applicant</th><th className="px-5 py-4">Account type</th><th className="px-5 py-4">Submitted</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{items.map(item=><tr key={item._id}><td className="px-5 py-4 font-semibold text-slate-800">{item.applicationNumber}</td><td className="px-5 py-4"><p className="font-semibold text-slate-800">{item.fullName}</p><p className="text-xs text-slate-500">{item.email}</p></td><td className="px-5 py-4 capitalize">{item.accountType?.replace('_',' ')}</td><td className="px-5 py-4">{new Date(item.createdAt).toLocaleDateString()}</td><td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${badge[item.status] || ''}`}>{item.status}</span></td><td className="px-5 py-4"><button onClick={()=>{setSelected(item);setNextStatus(item.status==='pending'?'reviewing':item.status);setReviewNote(item.reviewNote||'');}} className="inline-flex items-center gap-2 font-semibold text-amber-700"><Eye size={16}/> Review</button></td></tr>)}</tbody></table></div>}
      </div>
      {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h2 className="text-xl font-bold text-slate-900">Review application</h2><p className="mt-1 text-sm text-slate-500">{selected.applicationNumber}</p></div><button onClick={()=>setSelected(null)} aria-label="Close" className="rounded-lg p-2 hover:bg-slate-100"><X size={20}/></button></div><div className="mt-6 grid gap-4 text-sm sm:grid-cols-2"><p><span className="text-slate-500">Applicant</span><br/><strong>{selected.fullName}</strong></p><p><span className="text-slate-500">Email</span><br/><strong>{selected.email}</strong></p><p><span className="text-slate-500">Phone</span><br/><strong>{selected.phone}</strong></p><p><span className="text-slate-500">Date of birth</span><br/><strong>{new Date(selected.dateOfBirth).toLocaleDateString()}</strong></p><p><span className="text-slate-500">Account type</span><br/><strong className="capitalize">{selected.accountType?.replace('_',' ')}</strong></p><p><span className="text-slate-500">Preferred branch</span><br/><strong>{selected.preferredBranch || 'Not specified'}</strong></p><p className="sm:col-span-2"><span className="text-slate-500">Address</span><br/><strong>{[selected.address?.line1,selected.address?.line2,selected.address?.city,selected.address?.state,selected.address?.postalCode,selected.address?.country].filter(Boolean).join(', ')}</strong></p></div><div className="mt-6 border-t border-slate-100 pt-5"><label className="block text-sm font-semibold text-slate-700">Application status<select value={nextStatus} onChange={e=>setNextStatus(e.target.value)} disabled={['approved','rejected'].includes(selected.status)} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-3"><option value="reviewing">Reviewing</option><option value="approved">Approved for KYC/onboarding</option><option value="rejected">Rejected</option></select></label><label className="mt-4 block text-sm font-semibold text-slate-700">Internal review note<textarea value={reviewNote} onChange={e=>setReviewNote(e.target.value)} maxLength={500} rows={3} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-3 font-normal" placeholder="Optional note for bank staff"/></label><p className="mt-3 text-xs leading-5 text-slate-500">Approval here means the application can proceed to KYC and customer onboarding. It does not create or activate a bank account.</p><div className="mt-5 flex justify-end gap-3"><button onClick={()=>setSelected(null)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold">Close</button><button onClick={saveReview} disabled={saving || ['approved','rejected'].includes(selected.status)} className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving?'Saving...':'Save review'}</button></div></div></div></div>}
    </div>
  );
}

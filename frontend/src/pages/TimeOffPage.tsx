import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';

type Leave = { _id: string; leaveType: string; startDate: string; endDate: string; daysRequested: number; status: string; remarks?: string; employee?: { name?: string } };

export default function TimeOffPage() {
  const { currentUser } = useAuth();
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [leaveType, setLeaveType] = useState('paid-time-off');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const canManage = currentUser?.employee.role !== 'employee';

  async function refresh() {
    const result = await api.get<Leave[]>('/leaves');
    if (!result.success) toast.error(result.error || 'Unable to load leave requests');
    setLeaves(result.data || []);
  }

  useEffect(() => { refresh(); }, []);

  async function apply() {
    if (!startDate || !endDate) { toast.error('Select start and end dates'); return; }
    const result = await api.post<Leave>('/leaves', { leaveType, startDate, endDate, remarks });
    if (!result.success) { toast.error(result.error || 'Unable to submit leave'); return; }
    toast.success('Leave request submitted');
    setStartDate(''); setEndDate(''); setRemarks('');
    refresh();
  }

  async function updateStatus(id: string, status: 'approved' | 'rejected') {
    const result = await api.put<Leave>(`/leaves/${id}/status`, { status });
    if (!result.success) { toast.error(result.error || 'Unable to update leave'); return; }
    toast.success(`Leave ${status}`);
    refresh();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Time Off</h1>
      <div className="bg-surface-800 border border-surface-700 rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3">
        <select value={leaveType} onChange={e => setLeaveType(e.target.value)} className="bg-surface-900 border border-surface-700 rounded-lg p-2 text-white"><option value="paid-time-off">Paid Time Off</option><option value="sick-leave">Sick Leave</option><option value="unpaid-leave">Unpaid Leave</option></select>
        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-surface-900 border border-surface-700 rounded-lg p-2 text-white" />
        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-surface-900 border border-surface-700 rounded-lg p-2 text-white" />
        <input value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Remarks" className="bg-surface-900 border border-surface-700 rounded-lg p-2 text-white" />
        <button onClick={apply} className="bg-accent-600 rounded-lg text-white font-medium">Apply</button>
      </div>
      <div className="bg-surface-800 border border-surface-700 rounded-xl overflow-x-auto">
        {leaves.length === 0 ? <p className="p-5 text-surface-400">No leave requests found.</p> : (
          <table className="w-full text-sm">
            <thead className="text-surface-400"><tr><th className="p-4 text-left">Employee</th><th className="p-4 text-left">Type</th><th className="p-4 text-left">Dates</th><th className="p-4 text-left">Status</th>{canManage && <th className="p-4 text-left">Actions</th>}</tr></thead>
            <tbody>{leaves.map(leave => <tr key={leave._id} className="border-t border-surface-700 text-surface-200"><td className="p-4">{leave.employee?.name || '-'}</td><td className="p-4">{leave.leaveType}</td><td className="p-4">{leave.startDate} – {leave.endDate}</td><td className="p-4">{leave.status}</td>{canManage && <td className="p-4 flex gap-2">{leave.status === 'pending' && <><button onClick={() => updateStatus(leave._id, 'approved')} className="text-green-400">Approve</button><button onClick={() => updateStatus(leave._id, 'rejected')} className="text-red-400">Reject</button></>}</td>}</tr>)}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}

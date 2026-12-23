import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarOff, Clock, UserCheck, Users, UserX } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';

type AttendanceRecord = { _id: string; date: string; checkIn?: string; checkOut?: string; workHours?: number; totalWorkHours?: number; status?: string };

export default function DashboardPage() {
  const { currentUser } = useAuth();
  const role = currentUser?.employee.role;
  if (role === 'admin' || role === 'hr') return <ManagementDashboard role={role} />;
  return <EmployeeDashboard />;
}

function ManagementDashboard({ role }: { role: 'admin' | 'hr' }) {
  const [stats, setStats] = useState<{ employeeCount: number; presentCount: number; absentCount: number; pendingLeaves: number } | null>(null);
  const [employees, setEmployees] = useState<Array<{ _id: string; name?: string; firstName?: string; lastName?: string; department?: string; title?: string }>>([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get<typeof stats>('/attendance/stats').then(r => r.success && r.data && setStats(r.data));
    api.get<typeof employees>('/employees').then(r => r.success && r.data && setEmployees(r.data));
  }, []);

  const cards = [
    { label: 'Total Employees', value: stats?.employeeCount ?? 0, icon: <Users /> },
    { label: 'Present Today', value: stats?.presentCount ?? 0, icon: <UserCheck /> },
    { label: 'Pending Leave', value: stats?.pendingLeaves ?? 0, icon: <CalendarOff /> },
    { label: 'Absent', value: stats?.absentCount ?? 0, icon: <UserX /> },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-white">{role === 'admin' ? 'Admin' : 'HR'} Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(card => <div key={card.label} className="bg-surface-800 border border-surface-700 rounded-xl p-5 flex justify-between"><div><p className="text-sm text-surface-400">{card.label}</p><p className="text-3xl font-bold text-white mt-2">{card.value}</p></div><div className="text-accent-400">{card.icon}</div></div>)}
      </div>
      <section>
        <h2 className="text-xl font-semibold text-white mb-4">Employees</h2>
        {employees.length === 0 ? <p className="text-surface-400">No employees found.</p> : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {employees.map(employee => <button key={employee._id} onClick={() => navigate(`/employees/${employee._id}`)} className="bg-surface-800 border border-surface-700 rounded-xl p-4 text-left"><p className="text-white font-medium">{employee.name || `${employee.firstName || ''} ${employee.lastName || ''}`}</p><p className="text-sm text-accent-400">{employee.title || ''}</p><p className="text-xs text-surface-400">{employee.department || ''}</p></button>)}
          </div>
        )}
      </section>
    </div>
  );
}

function EmployeeDashboard() {
  const [today, setToday] = useState<AttendanceRecord | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    const result = await api.get<AttendanceRecord | null>('/attendance/today');
    if (result.success) setToday(result.data ?? null);
    else toast.error(result.error || 'Unable to load attendance');
    setLoading(false);
  }

  useEffect(() => { refresh(); }, []);

  async function action(kind: 'check-in' | 'check-out') {
    const result = kind === 'check-in'
      ? await api.post<AttendanceRecord>('/attendance/check-in', {})
      : await api.post<AttendanceRecord>('/attendance/check-out', {});
    if (!result.success) { toast.error(result.error || `Unable to ${kind}`); return; }
    toast.success(kind === 'check-in' ? 'Checked in successfully' : 'Checked out successfully');
    await refresh();
  }

  const hours = today?.totalWorkHours ?? today?.workHours;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Employee Dashboard</h1>
      <div className="bg-surface-800 border border-surface-700 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="flex items-center gap-4"><Clock className="text-accent-400" /><div><p className="text-white font-semibold">{today?.checkOut ? 'Checked Out' : today?.checkIn ? 'Checked In' : 'Not checked in'}</p>{today?.checkIn && <p className="text-sm text-surface-400">Check-in: {new Date(today.checkIn).toLocaleString()}</p>}{today?.checkOut && <p className="text-sm text-surface-400">Check-out: {new Date(today.checkOut).toLocaleString()}</p>}{hours != null && <p className="text-sm text-surface-400">Total: {hours.toFixed(2)} hours</p>}</div></div>
        {loading ? <span className="text-surface-400">Loading...</span> : !today?.checkIn ? <button onClick={() => action('check-in')} className="h-11 px-6 rounded-lg bg-green-600 text-white">Check In</button> : !today?.checkOut ? <button onClick={() => action('check-out')} className="h-11 px-6 rounded-lg bg-red-600 text-white">Check Out</button> : <span className="text-surface-300">Checked Out</span>}
      </div>
    </div>
  );
}

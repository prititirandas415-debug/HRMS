import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';

type RecordItem = {
  _id: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  workHours?: number;
  totalWorkHours?: number;
  status?: string;
  employee?: { name?: string; firstName?: string; lastName?: string };
};

export default function AttendancePage() {
  const { currentUser } = useAuth();
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<RecordItem[]>('/attendance').then(result => {
      if (!result.success) toast.error(result.error || 'Unable to load attendance');
      setRecords(result.data || []);
      setLoading(false);
    });
  }, []);

  const canViewAll = currentUser?.employee.role !== 'employee';
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">{canViewAll ? 'Attendance' : 'My Attendance'}</h1>
      <div className="bg-surface-800 border border-surface-700 rounded-xl overflow-x-auto">
        {loading ? <p className="p-6 text-surface-400">Loading...</p> : records.length === 0 ? (
          <p className="p-6 text-surface-400">No attendance records available.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-surface-400 border-b border-surface-700"><tr>{canViewAll && <th className="p-4 text-left">Employee</th>}<th className="p-4 text-left">Date</th><th className="p-4 text-left">Status</th><th className="p-4 text-left">Check In</th><th className="p-4 text-left">Check Out</th><th className="p-4 text-left">Hours</th></tr></thead>
            <tbody>
              {records.map(record => (
                <tr key={record._id} className="border-b border-surface-700/50 text-surface-200">
                  {canViewAll && <td className="p-4">{record.employee?.name || `${record.employee?.firstName || ''} ${record.employee?.lastName || ''}`}</td>}
                  <td className="p-4">{record.date}</td><td className="p-4">{record.status || '-'}</td>
                  <td className="p-4">{record.checkIn ? new Date(record.checkIn).toLocaleTimeString() : '-'}</td>
                  <td className="p-4">{record.checkOut ? new Date(record.checkOut).toLocaleTimeString() : '-'}</td>
                  <td className="p-4">{record.totalWorkHours ?? record.workHours ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';

type Employee = { _id: string; name?: string; firstName?: string; lastName?: string; email?: string; phone?: string; department?: string; title?: string; designation?: string; role?: string };

export default function EmployeeProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { currentUser } = useAuth();
  const [employee, setEmployee] = useState<Employee | null>(null);

  useEffect(() => {
    const employeeId = id || currentUser?.employee.id;
    if (!employeeId) return;
    api.get<Employee>(`/employees/${employeeId}`).then(result => {
      if (!result.success) toast.error(result.error || 'Unable to load employee');
      setEmployee(result.data || null);
    });
  }, [id, currentUser]);

  if (!employee) return <p className="text-surface-400">Employee profile unavailable.</p>;
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-xl p-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-white">{employee.name || `${employee.firstName || ''} ${employee.lastName || ''}`}</h1>
      <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div><dt className="text-surface-400">Email</dt><dd className="text-white">{employee.email || '-'}</dd></div>
        <div><dt className="text-surface-400">Phone</dt><dd className="text-white">{employee.phone || '-'}</dd></div>
        <div><dt className="text-surface-400">Department</dt><dd className="text-white">{employee.department || '-'}</dd></div>
        <div><dt className="text-surface-400">Title</dt><dd className="text-white">{employee.title || employee.designation || '-'}</dd></div>
        <div><dt className="text-surface-400">Role</dt><dd className="text-white">{employee.role || '-'}</dd></div>
      </dl>
    </div>
  );
}

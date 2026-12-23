import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

type Employee = { _id: string; name?: string; firstName?: string; lastName?: string; email?: string; department?: string; title?: string; designation?: string; role?: string; active?: boolean };

export default function EmployeesPage() {
  const { isAdmin } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('employee');
  const navigate = useNavigate();

  async function refresh() {
    setLoading(true);
    const result = await api.get<Employee[]>('/employees');
    if (!result.success) toast.error(result.error || 'Unable to load users');
    setEmployees(result.data || []);
    setLoading(false);
  }

  useEffect(() => { refresh(); }, []);

  async function createUser() {
    if (!name || !email || password.length < 6) { toast.error('Name, email and a 6-character password are required'); return; }
    const result = await api.post<Employee>('/employees', { name, email, password, role });
    if (!result.success) { toast.error(result.error || 'Unable to create account'); return; }
    toast.success('Account created');
    setName(''); setEmail(''); setPassword(''); setRole('employee');
    refresh();
  }

  async function updateUser(id: string, updates: { role?: string; active?: boolean }) {
    const result = await api.put<Employee>(`/employees/${id}`, updates);
    if (!result.success) { toast.error(result.error || 'Unable to update account'); return; }
    toast.success('Account updated');
    refresh();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">{isAdmin ? 'User Management' : 'Employees'}</h1>
      {isAdmin && (
        <div className="bg-surface-800 border border-surface-700 rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3">
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" className="bg-surface-900 border border-surface-700 rounded-lg p-2 text-white" />
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="bg-surface-900 border border-surface-700 rounded-lg p-2 text-white" />
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="bg-surface-900 border border-surface-700 rounded-lg p-2 text-white" />
          <select value={role} onChange={e => setRole(e.target.value)} className="bg-surface-900 border border-surface-700 rounded-lg p-2 text-white"><option value="employee">Employee</option><option value="hr">HR</option><option value="admin">Admin</option></select>
          <button onClick={createUser} className="bg-accent-600 rounded-lg text-white font-medium">Create account</button>
        </div>
      )}
      {loading ? <p className="text-surface-400">Loading...</p> : employees.length === 0 ? <p className="text-surface-400">No users found.</p> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {employees.map(employee => (
            <div key={employee._id} className="bg-surface-800 border border-surface-700 rounded-xl p-5">
              <button onClick={() => navigate(`/employees/${employee._id}`)} className="text-left w-full">
                <p className="text-white font-medium">{employee.name || `${employee.firstName || ''} ${employee.lastName || ''}`}</p>
                <p className="text-sm text-accent-400">{employee.role}</p>
                <p className="text-xs text-surface-400 mt-1">{employee.department || ''}</p>
                <p className="text-xs text-surface-500 mt-2">{employee.email || ''}</p>
              </button>
              {isAdmin && <div className="flex gap-2 mt-4">
                <select value={employee.role || 'employee'} onChange={e => updateUser(employee._id, { role: e.target.value })} className="bg-surface-900 border border-surface-700 rounded p-1 text-xs text-white"><option value="employee">Employee</option><option value="hr">HR</option><option value="admin">Admin</option></select>
                <button onClick={() => updateUser(employee._id, { active: employee.active === false })} className={employee.active === false ? 'text-green-400 text-xs' : 'text-red-400 text-xs'}>{employee.active === false ? 'Activate' : 'Deactivate'}</button>
              </div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

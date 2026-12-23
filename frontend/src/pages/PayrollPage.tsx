/**
 * Payroll Page
 * - Employee: read-only view of their own salary breakdown
 * - Admin: list all employees with salary summary, click to see/edit details
 */

import { useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getComputedSalary, getSalaryStructure, updateSalaryStructure } from '../services/salaryService';
import { getEmployees, getEmployee } from '../services/employeeService';
import { computeSalary } from '../utils/salaryCalculator';
import type { SalaryStructure } from '../types';
import { DollarSign, ChevronRight, TrendingUp, AlertCircle, Check, Edit2, X, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const INR = (amount: number) =>
  '₹' + Math.round(amount).toLocaleString('en-IN');

export default function PayrollPage() {
  const { isAdmin, currentUser } = useAuth();
  if (!currentUser) return null;
  return isAdmin ? <AdminPayrollView /> : <EmployeePayrollView employeeId={currentUser.employee.id} />;
}

/* ──────────────────────────────────────────
   Employee read-only salary view
────────────────────────────────────────── */
function EmployeePayrollView({ employeeId }: { employeeId: string }) {
  const computed = useMemo(() => getComputedSalary(employeeId), [employeeId]);
  const structure = useMemo(() => getSalaryStructure(employeeId), [employeeId]);

  if (!computed || !structure) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-surface-500 gap-3">
        <DollarSign size={40} className="opacity-30" />
        <p className="text-lg">No payroll data found.</p>
        <p className="text-sm">Please contact your HR team.</p>
      </div>
    );
  }

  const netPay = computed.totalComputed - structure.professionalTax - computed.pfAmount;

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">My Payroll</h1>
        <p className="text-surface-400 text-sm mt-1">Your current salary structure — read only</p>
      </div>

      {/* Net pay hero card */}
      <div className="relative bg-gradient-to-br from-accent-900/60 to-surface-800 border border-accent-700/40 rounded-2xl p-6 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(168,85,247,0.15),transparent_60%)]" />
        <div className="relative">
          <p className="text-surface-400 text-sm font-medium mb-1">Monthly Net Pay (Take-Home)</p>
          <p className="text-4xl font-bold text-white tracking-tight">{INR(netPay)}</p>
          <p className="text-surface-400 text-xs mt-2">
            CTC: {INR(structure.totalWage)} &nbsp;·&nbsp; {structure.wageType === 'monthly' ? 'Monthly' : 'Yearly'}
          </p>
        </div>
      </div>

      {/* Earnings breakdown */}
      <div className="bg-surface-800 border border-surface-700 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-700">
          <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">Earnings</h2>
        </div>
        <div className="divide-y divide-surface-700/50">
          {computed.components
            .sort((a, b) => a.order - b.order)
            .map(comp => (
              <div key={comp.id} className="flex items-center justify-between px-5 py-3.5">
                <div>
                  <span className="text-surface-200 text-sm font-medium">{comp.name}</span>
                  {comp.computationType === 'percentage' && (
                    <span className="ml-2 text-xs text-surface-500">
                      ({comp.percentageValue}% of {comp.percentageBase === 'wage' ? 'CTC' : 'Basic'})
                    </span>
                  )}
                </div>
                <span className="text-white font-semibold tabular-nums">{INR(comp.computedAmount ?? 0)}</span>
              </div>
            ))}
        </div>
        <div className="flex items-center justify-between px-5 py-4 bg-surface-700/30 font-semibold">
          <span className="text-surface-200">Gross Earnings</span>
          <span className="text-accent-400">{INR(computed.totalComputed)}</span>
        </div>
      </div>

      {/* Deductions */}
      <div className="bg-surface-800 border border-surface-700 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-700">
          <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">Deductions</h2>
        </div>
        <div className="divide-y divide-surface-700/50">
          <div className="flex items-center justify-between px-5 py-3.5">
            <div>
              <span className="text-surface-200 text-sm font-medium">PF Contribution</span>
              <span className="ml-2 text-xs text-surface-500">({structure.pfContributionRate}% of Basic)</span>
            </div>
            <span className="text-[#ef4444] font-semibold tabular-nums">- {INR(computed.pfAmount)}</span>
          </div>
          <div className="flex items-center justify-between px-5 py-3.5">
            <span className="text-surface-200 text-sm font-medium">Professional Tax</span>
            <span className="text-[#ef4444] font-semibold tabular-nums">- {INR(structure.professionalTax)}</span>
          </div>
        </div>
        <div className="flex items-center justify-between px-5 py-4 bg-surface-700/30 font-semibold">
          <span className="text-surface-200">Total Deductions</span>
          <span className="text-[#ef4444]">- {INR(computed.pfAmount + structure.professionalTax)}</span>
        </div>
      </div>

      {/* Net pay summary */}
      <div className="bg-surface-800 border border-surface-700 rounded-xl px-5 py-4 flex items-center justify-between">
        <span className="text-white font-semibold text-lg">Net Pay (Take-Home)</span>
        <span className="text-2xl font-bold text-[#22c55e]">{INR(netPay)}</span>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────
   Admin payroll management view
────────────────────────────────────────── */
function AdminPayrollView() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const employees = useMemo(() => getEmployees(), []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return employees.filter(e =>
      !q ||
      `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
      e.department.toLowerCase().includes(q) ||
      e.title.toLowerCase().includes(q)
    );
  }, [employees, search]);

  if (selectedId) {
    return (
      <AdminEmployeeSalaryEditor
        employeeId={selectedId}
        onBack={() => setSelectedId(null)}
      />
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Payroll Management</h1>
          <p className="text-surface-400 text-sm mt-1">View and edit salary structures for all employees</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500" />
          <input
            type="text"
            placeholder="Search employees..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-surface-900 border border-surface-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:outline-none focus:border-accent-500 transition-colors"
          />
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Payroll Cost"
          value={INR(employees.reduce((s, e) => s + (getSalaryStructure(e.id)?.totalWage ?? 0), 0))}
          icon={<DollarSign size={18} />}
          color="accent"
        />
        <StatCard
          label="Employees on Payroll"
          value={String(employees.length)}
          icon={<TrendingUp size={18} />}
          color="green"
        />
        <StatCard
          label="Avg. Monthly CTC"
          value={INR(employees.reduce((s, e) => s + (getSalaryStructure(e.id)?.totalWage ?? 0), 0) / Math.max(employees.length, 1))}
          icon={<DollarSign size={18} />}
          color="yellow"
        />
      </div>

      {/* Employee list */}
      <div className="bg-surface-800 border border-surface-700 rounded-xl overflow-hidden">
        <div className="hidden sm:grid grid-cols-[1fr_1fr_1fr_auto] gap-4 px-5 py-3 bg-surface-900/50 text-xs font-semibold text-surface-400 uppercase tracking-wider border-b border-surface-700">
          <span>Employee</span>
          <span>Department</span>
          <span>Monthly CTC</span>
          <span />
        </div>
        <div className="divide-y divide-surface-700/50">
          {filtered.map(emp => {
            const struct = getSalaryStructure(emp.id);
            const computed = struct ? computeSalary(struct) : null;
            const netPay = computed && struct ? computed.totalComputed - struct.professionalTax - computed.pfAmount : 0;

            return (
              <button
                key={emp.id}
                onClick={() => setSelectedId(emp.id)}
                className="w-full grid sm:grid-cols-[1fr_1fr_1fr_auto] gap-4 px-5 py-4 items-center text-left hover:bg-surface-700/30 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-accent-600/20 text-accent-400 flex items-center justify-center text-xs font-bold shrink-0">
                    {emp.firstName[0]}{emp.lastName[0]}
                  </div>
                  <div>
                    <div className="font-medium text-white text-sm">{emp.firstName} {emp.lastName}</div>
                    <div className="text-xs text-surface-400">{emp.title}</div>
                  </div>
                </div>
                <div className="text-sm text-surface-300 hidden sm:block">{emp.department}</div>
                <div className="hidden sm:block">
                  <div className="text-sm font-semibold text-white">{struct ? INR(struct.totalWage) : '—'}</div>
                  <div className="text-xs text-surface-400">Take-home: {struct ? INR(netPay) : '—'}</div>
                </div>
                <ChevronRight size={16} className="text-surface-500 group-hover:text-accent-400 transition-colors hidden sm:block" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────
   Admin: edit a specific employee's salary
────────────────────────────────────────── */
function AdminEmployeeSalaryEditor({ employeeId, onBack }: { employeeId: string; onBack: () => void }) {
  const emp = getEmployee(employeeId);
  const [structure, setStructure] = useState<SalaryStructure | undefined>(() => getSalaryStructure(employeeId));
  const [editingWage, setEditingWage] = useState(false);
  const [wageInput, setWageInput] = useState(String(structure?.totalWage ?? 0));
  const [isSaving, setIsSaving] = useState(false);

  if (!emp || !structure) {
    return (
      <div className="text-center py-24 text-surface-500">
        <p>No salary data found for this employee.</p>
        <button onClick={onBack} className="mt-4 btn-secondary">← Back</button>
      </div>
    );
  }

  const computed = computeSalary(structure);
  const netPay = computed.totalComputed - structure.professionalTax - computed.pfAmount;

  const handleSaveWage = () => {
    const newWage = parseFloat(wageInput);
    if (isNaN(newWage) || newWage <= 0) {
      toast.error('Please enter a valid wage amount');
      return;
    }
    setIsSaving(true);
    setTimeout(() => {
      const updated = updateSalaryStructure(employeeId, { totalWage: newWage });
      if (updated) {
        setStructure({ ...updated });
        toast.success('Salary updated successfully');
      }
      setEditingWage(false);
      setIsSaving(false);
    }, 400);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="text-surface-400 hover:text-white transition-colors p-1">
          <ChevronRight size={20} className="rotate-180" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-white">{emp.firstName} {emp.lastName}</h1>
          <p className="text-surface-400 text-sm">{emp.title} · {emp.department}</p>
        </div>
      </div>

      {/* Gross wage editor */}
      <div className="bg-surface-800 border border-surface-700 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">Monthly CTC</h2>
          {!editingWage ? (
            <button
              onClick={() => { setEditingWage(true); setWageInput(String(structure.totalWage)); }}
              className="flex items-center gap-1.5 text-xs text-accent-400 hover:text-accent-300 transition-colors"
            >
              <Edit2 size={12} /> Edit Wage
            </button>
          ) : null}
        </div>

        {editingWage ? (
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 text-sm">₹</span>
              <input
                type="number"
                value={wageInput}
                onChange={e => setWageInput(e.target.value)}
                className="input-base pl-7"
                placeholder="Monthly CTC"
              />
            </div>
            <button onClick={handleSaveWage} disabled={isSaving} className="btn-primary px-4">
              <Check size={16} />
            </button>
            <button onClick={() => setEditingWage(false)} className="btn-secondary px-3">
              <X size={16} />
            </button>
          </div>
        ) : (
          <p className="text-3xl font-bold text-white">{INR(structure.totalWage)}</p>
        )}
      </div>

      {computed.warning && (
        <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          {computed.warning}
        </div>
      )}

      {/* Earnings breakdown */}
      <div className="bg-surface-800 border border-surface-700 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-700">
          <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">Earnings Breakdown</h2>
        </div>
        <div className="divide-y divide-surface-700/50">
          {computed.components.sort((a, b) => a.order - b.order).map(comp => (
            <div key={comp.id} className="flex items-center justify-between px-5 py-3.5">
              <div>
                <span className="text-surface-200 text-sm font-medium">{comp.name}</span>
                {comp.computationType === 'percentage' && (
                  <span className="ml-2 text-xs text-surface-500">
                    ({comp.percentageValue}% of {comp.percentageBase === 'wage' ? 'CTC' : 'Basic'})
                  </span>
                )}
                {comp.isFixedAllowance && (
                  <span className="ml-2 badge badge-pending text-[10px]">auto</span>
                )}
              </div>
              <span className="text-white font-semibold tabular-nums">{INR(comp.computedAmount ?? 0)}</span>
            </div>
          ))}
        </div>
        <div className="flex justify-between px-5 py-4 bg-surface-700/30 font-semibold">
          <span className="text-surface-200">Gross Earnings</span>
          <span className="text-accent-400">{INR(computed.totalComputed)}</span>
        </div>
      </div>

      {/* Deductions */}
      <div className="bg-surface-800 border border-surface-700 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-700">
          <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">Deductions</h2>
        </div>
        <div className="divide-y divide-surface-700/50">
          <div className="flex justify-between px-5 py-3.5">
            <span className="text-surface-200 text-sm font-medium">PF ({structure.pfContributionRate}% of Basic)</span>
            <span className="text-[#ef4444] font-semibold tabular-nums">- {INR(computed.pfAmount)}</span>
          </div>
          <div className="flex justify-between px-5 py-3.5">
            <span className="text-surface-200 text-sm font-medium">Professional Tax</span>
            <span className="text-[#ef4444] font-semibold tabular-nums">- {INR(structure.professionalTax)}</span>
          </div>
        </div>
        <div className="flex justify-between px-5 py-4 bg-surface-700/30 font-semibold">
          <span className="text-surface-200">Total Deductions</span>
          <span className="text-[#ef4444]">- {INR(computed.pfAmount + structure.professionalTax)}</span>
        </div>
      </div>

      <div className="bg-surface-800 border border-surface-700 rounded-xl px-5 py-4 flex justify-between items-center">
        <span className="text-white font-semibold text-lg">Net Pay (Take-Home)</span>
        <span className="text-2xl font-bold text-[#22c55e]">{INR(netPay)}</span>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color }: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: 'accent' | 'green' | 'yellow';
}) {
  const colorMap = {
    accent: 'text-accent-400 bg-accent-500/10 border-accent-500/20',
    green: 'text-[#22c55e] bg-[#22c55e]/10 border-[#22c55e]/20',
    yellow: 'text-[#eab308] bg-[#eab308]/10 border-[#eab308]/20',
  };
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-xl p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-surface-400 mb-1">{label}</p>
          <p className="text-xl font-bold text-white">{value}</p>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${colorMap[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

import React from 'react';

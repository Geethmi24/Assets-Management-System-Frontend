import { useEffect, useState } from 'react';
import api from '../services/api';

const AssetsAssign = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/assignments');
      setAssignments(res.data || []);
    } catch (err) {
      console.error('Failed to fetch assignments', err.response?.data || err.message);
      setError(err.response?.data?.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  };

  // Metrics
  const total = assignments.length;
  const assignedCount = assignments.filter((a) => a.status === 'Assigned').length;
  const returnedCount = assignments.filter((a) => a.status === 'Returned').length;
  const damagedCount = assignments.filter((a) => (a.asset && a.asset.status === 'Damaged') || a.status === 'Damaged').length;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8 shadow-lg shadow-slate-950/25">
        <h2 className="text-2xl font-semibold text-slate-100">Assets Assign</h2>
        <p className="mt-2 text-slate-400">Assign assets to employees and view assignment metrics.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-700 bg-slate-950/80 p-4">
          <p className="text-sm text-slate-400">Total Assignments</p>
          <p className="mt-2 text-2xl font-bold text-slate-100">{total}</p>
        </div>
        <div className="rounded-2xl border border-slate-700 bg-slate-950/80 p-4">
          <p className="text-sm text-slate-400">Currently Assigned</p>
          <p className="mt-2 text-2xl font-bold text-emerald-300">{assignedCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-700 bg-slate-950/80 p-4">
          <p className="text-sm text-slate-400">Returned</p>
          <p className="mt-2 text-2xl font-bold text-slate-100">{returnedCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-700 bg-slate-950/80 p-4">
          <p className="text-sm text-slate-400">Damaged / Issues</p>
          <p className="mt-2 text-2xl font-bold text-rose-400">{damagedCount}</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-2xl border border-slate-700 bg-slate-950/75 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Employee Details</p>
          <p className="mt-2 text-sm text-slate-300">Employee ID, Name, Department, Email / Contact</p>
        </div>
        <div className="rounded-2xl border border-slate-700 bg-slate-950/75 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Asset Details</p>
          <p className="mt-2 text-sm text-slate-300">Asset ID, Name, Category, Serial, Model / Brand</p>
        </div>
        <div className="rounded-2xl border border-slate-700 bg-slate-950/75 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Assignment Details</p>
          <p className="mt-2 text-sm text-slate-300">Assigned Date, Return Date, Assigned By, Status</p>
        </div>
        <div className="rounded-2xl border border-slate-700 bg-slate-950/75 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Condition Details</p>
          <p className="mt-2 text-sm text-slate-300">Asset condition, Notes / Remarks</p>
        </div>
        <div className="rounded-2xl border border-slate-700 bg-slate-950/75 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Location</p>
          <p className="mt-2 text-sm text-slate-300">Office / Branch, Room / Floor</p>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 text-slate-200">
        {loading ? (
          <p>Loading assignments...</p>
        ) : error ? (
          <div className="text-red-300">{error}</div>
        ) : assignments.length === 0 ? (
          <div>No assignments found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-slate-100">
              <thead className="bg-slate-950">
                <tr>
                  <th colSpan={4} className="px-3 py-2 text-left text-slate-300">Employee Details</th>
                  <th colSpan={5} className="px-3 py-2 text-left text-slate-300">Asset Details</th>
                  <th colSpan={4} className="px-3 py-2 text-left text-slate-300">Assignment Details</th>
                  <th colSpan={2} className="px-3 py-2 text-left text-slate-300">Condition Details</th>
                  <th colSpan={1} className="px-3 py-2 text-left text-slate-300">Location</th>
                </tr>
                <tr className="bg-slate-950/90">
                  <th className="px-3 py-2 text-left text-slate-400">Employee ID</th>
                  <th className="px-3 py-2 text-left text-slate-400">Employee Name</th>
                  <th className="px-3 py-2 text-left text-slate-400">Department</th>
                  <th className="px-3 py-2 text-left text-slate-400">Email / Contact</th>

                  <th className="px-3 py-2 text-left text-slate-400">Asset ID</th>
                  <th className="px-3 py-2 text-left text-slate-400">Asset Name</th>
                  <th className="px-3 py-2 text-left text-slate-400">Category</th>
                  <th className="px-3 py-2 text-left text-slate-400">Serial Number</th>
                  <th className="px-3 py-2 text-left text-slate-400">Model / Brand</th>

                  <th className="px-3 py-2 text-left text-slate-400">Assigned Date</th>
                  <th className="px-3 py-2 text-left text-slate-400">Return Date</th>
                  <th className="px-3 py-2 text-left text-slate-400">Assigned By</th>
                  <th className="px-3 py-2 text-left text-slate-400">Status</th>

                  <th className="px-3 py-2 text-left text-slate-400">Asset Condition</th>
                  <th className="px-3 py-2 text-left text-slate-400">Notes / Remarks</th>
                  <th className="px-3 py-2 text-left text-slate-400">Location</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => (
                  <tr key={a._id} className="border-b border-slate-800">
                    <td className="px-3 py-2">{a.employee?.employeeId || ''}</td>
                    <td className="px-3 py-2">{a.employee?.fullName || ''}</td>
                    <td className="px-3 py-2">{a.employee?.department || ''}</td>
                    <td className="px-3 py-2">{a.employee?.email || a.employee?.phone || ''}</td>

                    <td className="px-3 py-2">{a.asset?.tagId || a.asset?._id}</td>
                    <td className="px-3 py-2">{a.asset?.name || ''}</td>
                    <td className="px-3 py-2">{a.asset?.category || ''}</td>
                    <td className="px-3 py-2">{a.asset?.serialNumber || ''}</td>
                    <td className="px-3 py-2">{a.asset?.brand || a.asset?.model || ''}</td>

                    <td className="px-3 py-2">{a.assignedDate ? new Date(a.assignedDate).toLocaleDateString() : ''}</td>
                    <td className="px-3 py-2">{a.returnDate ? new Date(a.returnDate).toLocaleDateString() : ''}</td>
                    <td className="px-3 py-2">{a.assignedBy || ''}</td>
                    <td className="px-3 py-2">{a.status || ''}</td>

                    <td className="px-3 py-2">{a.asset?.condition || a.asset?.status || ''}</td>
                    <td className="px-3 py-2">{a.notes || ''}</td>
                    <td className="px-3 py-2">{a.asset?.location || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AssetsAssign;

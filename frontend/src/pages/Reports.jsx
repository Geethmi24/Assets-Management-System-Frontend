import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const Reports = () => {
  const [assignments, setAssignments] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedAssignmentId, setExpandedAssignmentId] = useState(null);
  const [expandedMaintenanceId, setExpandedMaintenanceId] = useState(null);

  useEffect(() => {
    fetchReportData();
  }, []);

  const formatDate = (value) => {
    if (!value) return 'N/A';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString();
  };

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const [assignmentsRes, maintenanceRes] = await Promise.all([
        api.get('/assets/assignments'),
        api.get('/maintenance'),
      ]);
      setAssignments(assignmentsRes.data || []);
      setMaintenance(maintenanceRes.data || []);
    } catch (error) {
      console.error('Failed to fetch report data:', error);
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  const renderAssignmentSummary = () => {
    if (!assignments.length) {
      return <p className="mt-4 text-sm text-text-secondary">No assignments created yet.</p>;
    }

    return (
      <div className="mt-4 space-y-3">
        {assignments.slice(0, 5).map((assignment) => {
          const id = assignment?._id || assignment?.id;
          const employeeName = assignment?.employee?.fullName || 'Unknown employee';
          const assetName = assignment?.asset?.name || assignment?.asset?.assetId || 'Unknown asset';
          const assetId = assignment?.asset?.assetId || assignment?.asset?.mpitNumber || 'N/A';
          const status = assignment?.assignment?.status || 'Assigned';
          const department = assignment?.employee?.department || '—';
          const email = assignment?.employee?.email || '—';
          const phone = assignment?.employee?.contactNumber || '—';
          const assignedDate = formatDate(assignment?.assignment?.assignedDate);
          const returnDate = formatDate(assignment?.assignment?.returnDate);
          const condition = assignment?.condition?.condition || '—';
          const notes = assignment?.condition?.notes || 'No notes';
          const branch = assignment?.location?.branchName || '—';
          const room = assignment?.location?.room || '—';
          const floor = assignment?.location?.floor || '—';
          const isExpanded = expandedAssignmentId === id;

          return (
            <div key={id} className="rounded-xl border border-slate-700/70 bg-slate-950/70 p-3 text-left">
              <button
                type="button"
                onClick={() => setExpandedAssignmentId(isExpanded ? null : id)}
                className="w-full text-left"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-text-main">{employeeName}</p>
                    <p className="text-sm text-text-secondary">{assetName}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">Asset ID: {assetId}</p>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300">
                    {status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-text-secondary">
                  Assigned {assignedDate} • {department}
                </p>
              </button>

              {isExpanded && (
                <div className="mt-3 space-y-3 rounded-2xl border border-slate-700/70 bg-slate-900/70 p-4 text-sm text-slate-300">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Employee details</p>
                      <p className="mt-1 font-semibold text-slate-100">{employeeName}</p>
                      <p>{department}</p>
                      <p>{email}</p>
                      <p>{phone}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Asset details</p>
                      <p className="mt-1 font-semibold text-slate-100">{assetName}</p>
                      <p>Asset ID: {assetId}</p>
                      <p>Category: {assignment?.asset?.category || '—'}</p>
                      <p>Serial: {assignment?.asset?.serialNumber || '—'}</p>
                      <p>Model: {assignment?.asset?.model || '—'}</p>
                      <p>Brand: {assignment?.asset?.brand || '—'}</p>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Assignment details</p>
                      <p>Assigned date: {assignedDate}</p>
                      <p>Return date: {returnDate}</p>
                      <p>Assigned by: {assignment?.assignment?.assignedBy || '—'}</p>
                      <p>Status: {status}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Condition & location</p>
                      <p>Condition: {condition}</p>
                      <p>Notes: {notes}</p>
                      <p>Branch: {branch}</p>
                      <p>Room: {room}</p>
                      <p>Floor: {floor}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderMaintenanceSummary = () => {
    if (!maintenance.length) {
      return <p className="mt-4 text-sm text-text-secondary">No maintenance requests logged yet.</p>;
    }

    return (
      <div className="mt-4 space-y-3">
        {maintenance.slice(0, 5).map((record) => {
          const id = record?._id || record?.id;
          const assetName = record?.asset?.name || record?.asset?.assetId || 'Unknown asset';
          const assetId = record?.asset?.assetId || record?.asset?.mpitNumber || 'N/A';
          const problem = record?.problemDescription || 'No issue described';
          const status = record?.repairStatus || 'Pending';
          const repairDate = formatDate(record?.repairDate);
          const technician = record?.technicianName || '—';
          const serviceCenter = record?.serviceCenter || '—';
          const repairCost = record?.repairCost || 0;
          const notes = record?.notes || 'No notes';
          const parts = Array.isArray(record?.partsReplaced) && record?.partsReplaced.length > 0
            ? record.partsReplaced.join(', ')
            : 'None';
          const isExpanded = expandedMaintenanceId === id;

          return (
            <div key={id} className="rounded-xl border border-slate-700/70 bg-slate-950/70 p-3 text-left">
              <button
                type="button"
                onClick={() => setExpandedMaintenanceId(isExpanded ? null : id)}
                className="w-full text-left"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-text-main">{assetName}</p>
                    <p className="text-sm text-text-secondary">{problem}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">Asset ID: {assetId}</p>
                  </div>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300">
                    {status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-text-secondary">Reported {repairDate}</p>
              </button>

              {isExpanded && (
                <div className="mt-3 space-y-3 rounded-2xl border border-slate-700/70 bg-slate-900/70 p-4 text-sm text-slate-300">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Asset details</p>
                      <p className="mt-1 font-semibold text-slate-100">{assetName}</p>
                      <p>Asset ID: {assetId}</p>
                      <p>Category: {record?.asset?.category || '—'}</p>
                      <p>Serial: {record?.asset?.serialNumber || '—'}</p>
                      <p>Model: {record?.asset?.model || '—'}</p>
                      <p>Brand: {record?.asset?.brand || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Maintenance details</p>
                      <p>Status: {status}</p>
                      <p>Reported date: {repairDate}</p>
                      <p>Technician: {technician}</p>
                      <p>Service center: {serviceCenter}</p>
                      <p>Repair cost: {repairCost ? `$${repairCost}` : 'N/A'}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Issue & notes</p>
                    <p className="mt-1">{problem}</p>
                    <p className="mt-2">Notes: {notes}</p>
                    <p className="mt-2">Parts replaced: {parts}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-neon-blue">Reports</h1>
        <div className="text-center text-text-secondary">Loading report data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-neon-blue">Reports</h1>
        <p className="text-text-secondary mt-2">View all asset assignments and maintenance records in a centralized dashboard.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="glassmorphism rounded-lg p-6">
          <h2 className="mb-2 text-2xl font-bold text-text-main">Asset Assignments</h2>
          <p className="text-4xl font-extrabold text-neon-blue">{assignments.length}</p>
          <p className="mt-2 text-text-secondary">Total assignments recorded.</p>
          {renderAssignmentSummary()}
        </div>

        <div className="glassmorphism rounded-lg p-6">
          <h2 className="mb-2 text-2xl font-bold text-text-main">Maintenance Records</h2>
          <p className="text-4xl font-extrabold text-neon-blue">{maintenance.length}</p>
          <p className="mt-2 text-text-secondary">Total maintenance requests recorded.</p>
          {renderMaintenanceSummary()}
        </div>
      </div>
    </div>
  );
};

export default Reports;

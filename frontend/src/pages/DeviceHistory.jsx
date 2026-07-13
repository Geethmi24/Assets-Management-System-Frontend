import React, { useState, useEffect } from 'react';
import { useDeviceHistory } from '../context/DeviceHistoryContext';
import { Calendar, AlertCircle, Filter, User, Download } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const DeviceHistoryPage = () => {
  const { deviceHistory, fetchDeviceHistory } = useDeviceHistory();
  const [allHistory, setAllHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    assetId: '',
    deviceId: '',
    startDate: '',
    endDate: '',
    status: ''
  });
  const [assets, setAssets] = useState([]);
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    loadInitialData();
  }, []);

  const [changeHistory, setChangeHistory] = React.useState([]);
  const [assetAssignments, setAssetAssignments] = React.useState([]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [historyRes, assetsRes, devicesRes, changesRes, assignmentsRes] = await Promise.all([
        api.get('/device-history'),
        api.get('/assets'),
        api.get('/network'),
        api.get('/change-history'),
        api.get('/assets/assignments'),
      ]);

      setAllHistory(historyRes.data);
      setAssets(assetsRes.data);
      setDevices(devicesRes.data);
      setChangeHistory(changesRes.data || []);
      setAssetAssignments(assignmentsRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => {
    let filtered = [...allHistory];

    if (filters.assetId) {
      filtered = filtered.filter(h => h.asset?._id === filters.assetId);
    }

    if (filters.deviceId) {
      filtered = filtered.filter(h => h.networkDevice?._id === filters.deviceId);
    }

    if (filters.status) {
      filtered = filtered.filter(h => h.deviceStatus === filters.status);
    }

    if (filters.startDate) {
      const start = new Date(filters.startDate).getTime();
      filtered = filtered.filter(h => new Date(h.createdAt).getTime() >= start);
    }

    if (filters.endDate) {
      const end = new Date(filters.endDate).getTime();
      filtered = filtered.filter(h => new Date(h.createdAt).getTime() <= end);
    }

    return filtered;
  };

  const filteredHistory = applyFilters();

  const exportToCSV = () => {
    const headers = ['Asset', 'Device', 'Previous User', 'Current User', 'Status', 'Error Notes', 'Date', 'Recorded By'];
    const rows = filteredHistory.map(h => [
      h.asset?.name || 'N/A',
      h.networkDevice?.name || 'N/A',
      h.previousUser || 'N/A',
      h.currentUser || 'N/A',
      h.deviceStatus || 'N/A',
      h.errorNotes || 'N/A',
      new Date(h.createdAt).toLocaleDateString(),
      h.recordedBy || 'System'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `device-history-${new Date().toISOString()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8 shadow-lg shadow-slate-950/20">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-100">Device History</h1>
            <p className="mt-2 text-slate-400">Track all device usage, assignments, and maintenance records</p>
          </div>
          <button
            onClick={exportToCSV}
            className="inline-flex items-center gap-2 rounded-full bg-green-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-green-500"
          >
            <Download size={18} /> Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-3xl border border-slate-700 bg-slate-950/80 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={18} className="text-slate-400" />
          <h3 className="text-lg font-semibold text-slate-100">Filters</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Asset</label>
            <select
              name="assetId"
              value={filters.assetId}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 text-sm outline-none focus:border-blue-500"
            >
              <option value="">All Assets</option>
              {assets.map(asset => (
                <option key={asset._id} value={asset._id}>
                  {asset.name} ({asset.mpitNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Network Device</label>
            <select
              name="deviceId"
              value={filters.deviceId}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 text-sm outline-none focus:border-blue-500"
            >
              <option value="">All Devices</option>
              {devices.map(device => (
                <option key={device._id} value={device._id}>
                  {device.name} ({device.ipAddress})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Device Status</label>
            <select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 text-sm outline-none focus:border-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="Working">Working</option>
              <option value="Damaged">Damaged</option>
              <option value="Under Maintenance">Under Maintenance</option>
              <option value="Retired">Retired</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Start Date</label>
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">End Date</label>
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => setFilters({ assetId: '', deviceId: '', startDate: '', endDate: '', status: '' })}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Change History */}
      <div className="rounded-3xl border border-slate-700 bg-slate-950/80 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-100">Change History</h3>
        </div>

        {changeHistory.length === 0 ? (
          <div className="text-center py-6 text-slate-400">No change history records found</div>
        ) : (
          <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
            {changeHistory.map((c) => (
              <div key={c._id} className="border border-slate-700 rounded-2xl bg-slate-900/50 p-3">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs text-slate-500">{c.entityType}</p>
                    <p className="font-medium text-slate-100">{c.entityType} - {c.entityId}</p>
                    <p className="text-xs text-slate-400">{new Date(c.createdAt).toLocaleString()} • {c.changedBy}</p>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="bg-slate-900/30 p-2 rounded">
                    <p className="text-xs text-slate-500 mb-1">Before</p>
                    <pre className="text-xs text-slate-300 whitespace-pre-wrap max-h-36 overflow-auto">{JSON.stringify(c.previousData, null, 2)}</pre>
                  </div>
                  <div className="bg-slate-900/30 p-2 rounded">
                    <p className="text-xs text-slate-500 mb-1">After</p>
                    <pre className="text-xs text-slate-300 whitespace-pre-wrap max-h-36 overflow-auto">{JSON.stringify(c.newData, null, 2)}</pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

          {/* Assignment Records */}
          <div className="rounded-3xl border border-slate-700 bg-slate-950/80 p-6 mt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-100">Assignment Records</h3>
            </div>

            {assetAssignments.length === 0 ? (
              <div className="text-center py-6 text-slate-400">No assignment records found</div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
                {assetAssignments.filter(a => {
                  if (!filters.assetId) return true;
                  const selected = assets.find(as => as._id === filters.assetId);
                  if (!selected) return true;
                  return (a.asset && (a.asset.assetId === selected.mpitNumber || a.asset.assetId === String(selected._id)));
                }).map((rec) => (
                  <div key={rec._id} className="border border-slate-700 rounded-2xl bg-slate-900/50 p-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-xs text-slate-500">Asset Assignment</p>
                        <p className="font-medium text-slate-100">{rec.asset?.name || rec.asset?.assetId || 'Unknown asset'}</p>
                        <p className="text-xs text-slate-400">{rec.asset?.assetId || ''} • {new Date(rec.assignment?.assignedDate || rec.createdAt).toLocaleString()}</p>
                      </div>
                      <div className="text-sm text-slate-300 text-right">
                        <p className="font-medium text-slate-100">{rec.currentEmployee?.fullName}</p>
                        <p className="text-xs text-slate-400">Assigned by {rec.assignment?.assignedBy || 'System'}</p>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div className="bg-slate-900/30 p-2 rounded">
                        <p className="text-xs text-slate-500 mb-1">Before</p>
                        <pre className="text-xs text-slate-300 whitespace-pre-wrap max-h-36 overflow-auto">{JSON.stringify(rec.previousEmployee || { message: 'Unassigned' }, null, 2)}</pre>
                      </div>
                      <div className="bg-slate-900/30 p-2 rounded">
                        <p className="text-xs text-slate-500 mb-1">After</p>
                        <pre className="text-xs text-slate-300 whitespace-pre-wrap max-h-36 overflow-auto">{JSON.stringify(rec.currentEmployee || {}, null, 2)}</pre>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

      {/* Results */}
      <div className="rounded-3xl border border-slate-700 bg-slate-950/80 p-6">
        <h3 className="text-lg font-semibold text-slate-100 mb-4">
          Results {filteredHistory.length > 0 && <span className="text-slate-400">({filteredHistory.length})</span>}
        </h3>

        {loading ? (
          <div className="text-center py-8 text-slate-400">Loading...</div>
        ) : filteredHistory.length === 0 ? (
          <div className="text-center py-8 text-slate-400">No device history records found</div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredHistory.map((entry) => (
              <div
                key={entry._id}
                className="border border-slate-700 rounded-2xl bg-slate-900/50 p-4 hover:bg-slate-900/70 transition"
              >
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Asset</p>
                    <p className="font-medium text-slate-100">{entry.asset?.name || 'Unknown'}</p>
                    <p className="text-xs text-slate-400">{entry.asset?.mpitNumber}</p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500 mb-1">Network Device</p>
                    <p className="font-medium text-slate-100">{entry.networkDevice?.name || 'Unknown'}</p>
                    <p className="text-xs text-slate-400">{entry.networkDevice?.ipAddress}</p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500 mb-1">User Assignment</p>
                    <div className="flex items-center gap-1">
                      {entry.previousUser && (
                        <>
                          <span className="text-slate-300">{entry.previousUser}</span>
                          <span className="text-slate-500">→</span>
                        </>
                      )}
                      <span className="font-medium text-slate-100">
                        {entry.currentUser || 'Unassigned'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500 mb-1">Device Status</p>
                    <span className={`inline-block text-xs px-2 py-1 rounded-full ${
                      entry.deviceStatus === 'Working' ? 'bg-green-900/30 text-green-300' :
                      entry.deviceStatus === 'Damaged' ? 'bg-red-900/30 text-red-300' :
                      entry.deviceStatus === 'Under Maintenance' ? 'bg-yellow-900/30 text-yellow-300' :
                      'bg-gray-900/30 text-gray-300'
                    }`}>
                      {entry.deviceStatus || 'Working'}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500 mb-1">Date Recorded</p>
                    <div className="flex items-center gap-1">
                      <Calendar size={14} className="text-slate-400" />
                      <p className="text-sm text-slate-300">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500 mb-1">Recorded By</p>
                    <div className="flex items-center gap-1">
                      <User size={14} className="text-slate-400" />
                      <p className="text-sm text-slate-300">{entry.recordedBy || 'System'}</p>
                    </div>
                  </div>
                </div>

                {entry.errorNotes && (
                  <div className="mt-3 pt-3 border-t border-slate-700 flex items-start gap-2">
                    <AlertCircle size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500">Error Notes</p>
                      <p className="text-red-300 text-sm">{entry.errorNotes}</p>
                    </div>
                  </div>
                )}

                {entry.notes && (
                  <div className="mt-3 pt-3 border-t border-slate-700">
                    <p className="text-xs text-slate-500 mb-1">Notes</p>
                    <p className="text-slate-300 text-sm">{entry.notes}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DeviceHistoryPage;

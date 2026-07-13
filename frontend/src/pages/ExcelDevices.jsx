import { useEffect, useState } from 'react';
import { Search, Loader2, Download, Edit2, Trash2, X } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const ExcelDevices = () => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [excelFiles, setExcelFiles] = useState([]);
  const [selectedFileId, setSelectedFileId] = useState('');
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    loadExcelFiles();
    loadDevices();
  }, []);

  const loadExcelFiles = async () => {
    setLoadingFiles(true);
    let lastError;

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const response = await api.get('/excel/files');
        setExcelFiles(response.data.files || []);
        return;
      } catch (error) {
        lastError = error;
        const status = error.response?.status;
        const shouldRetry = !status || status === 503 || status >= 500;
        if (attempt === 3 || !shouldRetry) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }

    console.error('Failed to load Excel files:', lastError);
    setLoadingFiles(false);
  };

  const loadDevices = async (fileId = '', search = '') => {
    setLoading(true);
    let lastError;

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const params = new URLSearchParams();
        if (fileId) params.append('fileId', fileId);
        if (search) params.append('search', search);

        const response = await api.get(`/excel/devices?${params}`);
        setDevices(response.data.devices || []);
        return;
      } catch (error) {
        lastError = error;
        const status = error.response?.status;
        const shouldRetry = !status || status === 503 || status >= 500;
        if (attempt === 3 || !shouldRetry) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }

    console.error('Failed to load imported devices:', lastError);
    toast.error('Failed to load imported devices. Please try again in a moment.');
    setLoading(false);
  };

  const handleFileChange = (fileId) => {
    setSelectedFileId(fileId);
    loadDevices(fileId, searchTerm);
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    loadDevices(selectedFileId, term);
  };

  const openEditModal = (device) => {
    setEditingDevice(device);
    setEditFormData({ ...device });
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setEditingDevice(null);
    setEditFormData({});
  };

  const handleEditFormChange = (field, value) => {
    setEditFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const saveEdits = async () => {
    if (!editingDevice?._id) {
      toast.error('Device ID not found');
      return;
    }

    setSavingEdit(true);
    try {
      const response = await api.patch(`/excel/devices/${editingDevice._id}`, editFormData);

      if (response.data.success) {
        toast.success('Device updated successfully and synced to assets collection');
        closeEditModal();
        loadDevices(selectedFileId, searchTerm);
      } else {
        toast.error(response.data.message || 'Failed to update device');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to update device';
      toast.error(errorMsg);
      console.error('Edit device error:', error);
    } finally {
      setSavingEdit(false);
    }
  };

  const deleteDevice = async (deviceId, deviceMpit) => {
    if (!window.confirm(`Are you sure you want to delete the device "${deviceMpit}"? It will also be removed from the assets collection.`)) {
      return;
    }

    setDeletingId(deviceId);
    try {
      const response = await api.delete(`/excel/devices/${deviceId}`, {
        data: { deleteFromAssets: true },
      });

      if (response.data.success) {
        toast.success('Device deleted successfully');
        loadDevices(selectedFileId, searchTerm);
      } else {
        toast.error(response.data.message || 'Failed to delete device');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to delete device';
      toast.error(errorMsg);
      console.error('Delete device error:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const downloadDevicesCSV = () => {
    if (devices.length === 0) {
      toast.error('No devices to download');
      return;
    }

    const headers = [
      'MPIT',
      'Tag ID',
      'Serial Number',
      'Brand',
      'Model',
      'Category',
      'Current User',
      'Department',
      'Status',
      'Condition',
      'Source File',
      'Uploaded At',
    ];

    const rows = devices.map((device) => [
      device.mpitNumber || '',
      device.tagId || '',
      device.serialNumber || '',
      device.brand || '',
      device.model || '',
      device.category || '',
      device.currentUser || '',
      device.department || '',
      device.status || '',
      device.condition || '',
      device.sourceFile || '',
      device.uploadedAt ? new Date(device.uploadedAt).toLocaleString() : '',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `imported-devices-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
    toast.success('Devices exported successfully');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8 shadow-lg shadow-slate-950/25">
        <h2 className="text-2xl font-semibold text-slate-100">Imported Excel Devices</h2>
        <p className="mt-2 text-slate-400">View, search, edit, and delete all assets and devices imported from Excel files.</p>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 shadow-lg shadow-slate-950/20">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Filter by Excel File</label>
            <select
              value={selectedFileId}
              onChange={(e) => handleFileChange(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
            >
              <option value="">All Files</option>
              {excelFiles.map((file) => (
                <option key={file._id} value={file._id}>
                  {file.filename} ({file.rowCount} rows)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-300 mb-2">Search Devices</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-5 w-5 text-slate-500" />
              <input
                type="text"
                placeholder="Search by MPIT, Tag ID, Serial Number, Brand, Model, User..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2 text-slate-100 placeholder-slate-500 focus:border-primary-accent focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-slate-400">
            {loading ? 'Loading...' : `${devices.length} device${devices.length !== 1 ? 's' : ''} found`}
          </div>
          <button
            onClick={downloadDevicesCSV}
            disabled={devices.length === 0 || loading}
            className="inline-flex items-center gap-2 rounded-full bg-primary-accent px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-hover-orange disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 shadow-lg shadow-slate-950/20">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary-accent" />
          </div>
        ) : devices.length === 0 ? (
          <div className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-8 text-center">
            <p className="text-slate-400">No imported devices found. Upload an Excel file to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1400px] border-collapse text-sm text-slate-200">
              <thead>
                <tr className="border-b border-slate-700 text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-3 py-2">MPIT / Device ID</th>
                  <th className="px-3 py-2">Tag ID</th>
                  <th className="px-3 py-2">Serial Number</th>
                  <th className="px-3 py-2">Brand & Model</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Current User</th>
                  <th className="px-3 py-2">Department</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Source File</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device, idx) => (
                  <tr
                    key={device._id || idx}
                    className="border-b border-slate-800 transition hover:bg-slate-950/50"
                  >
                    <td className="px-3 py-2 font-medium text-slate-100">
                      {device.mpitNumber || '—'}
                    </td>
                    <td className="px-3 py-2 text-slate-300">{device.tagId || '—'}</td>
                    <td className="px-3 py-2 text-slate-300">{device.serialNumber || '—'}</td>
                    <td className="px-3 py-2">
                      <div className="text-slate-100">
                        {device.brand && <span>{device.brand}</span>}
                        {device.model && <span className="text-slate-400"> {device.model}</span>}
                      </div>
                      {!device.brand && !device.model && <span className="text-slate-500">—</span>}
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-block rounded-full bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200">
                        {device.category || 'Uncategorized'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-300">{device.currentUser || '—'}</td>
                    <td className="px-3 py-2 text-slate-300">{device.department || '—'}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${
                          device.status?.toLowerCase().includes('working') ||
                          device.status?.toLowerCase().includes('active')
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : device.status?.toLowerCase().includes('not') ||
                              device.status?.toLowerCase().includes('inactive') ||
                              device.status?.toLowerCase().includes('broken') ||
                              device.status?.toLowerCase().includes('damaged')
                            ? 'bg-red-500/20 text-red-200'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {device.status || 'Unknown'}
                      </span>
                    </td>
                    <td className="px-3 py-2 truncate text-slate-400 max-w-[120px]">{device.sourceFile || '—'}</td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(device)}
                          title="Edit device"
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-500/20 px-2.5 py-1.5 text-xs font-medium text-blue-200 transition hover:bg-blue-500/30"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => deleteDevice(device._id, device.mpitNumber || device.tagId || 'Device')}
                          disabled={deletingId === device._id}
                          title="Delete device"
                          className="inline-flex items-center gap-1 rounded-lg bg-red-500/20 px-2.5 py-1.5 text-xs font-medium text-red-200 transition hover:bg-red-500/30 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {deletingId === device._id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && editingDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-slate-100">Edit Device</h3>
              <button
                onClick={closeEditModal}
                className="rounded-lg text-slate-400 hover:text-slate-100"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">MPIT / Device ID</label>
                <input
                  type="text"
                  value={editFormData.mpitNumber || ''}
                  onChange={(e) => handleEditFormChange('mpitNumber', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Tag ID</label>
                <input
                  type="text"
                  value={editFormData.tagId || ''}
                  onChange={(e) => handleEditFormChange('tagId', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Serial Number</label>
                <input
                  type="text"
                  value={editFormData.serialNumber || ''}
                  onChange={(e) => handleEditFormChange('serialNumber', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Brand</label>
                <input
                  type="text"
                  value={editFormData.brand || ''}
                  onChange={(e) => handleEditFormChange('brand', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Model</label>
                <input
                  type="text"
                  value={editFormData.model || ''}
                  onChange={(e) => handleEditFormChange('model', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Category</label>
                <input
                  type="text"
                  value={editFormData.category || ''}
                  onChange={(e) => handleEditFormChange('category', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Current User</label>
                <input
                  type="text"
                  value={editFormData.currentUser || ''}
                  onChange={(e) => handleEditFormChange('currentUser', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Department</label>
                <input
                  type="text"
                  value={editFormData.department || ''}
                  onChange={(e) => handleEditFormChange('department', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Status</label>
                <input
                  type="text"
                  value={editFormData.status || ''}
                  onChange={(e) => handleEditFormChange('status', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Condition</label>
                <input
                  type="text"
                  value={editFormData.condition || ''}
                  onChange={(e) => handleEditFormChange('condition', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-primary-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-8 flex gap-3 justify-end">
              <button
                onClick={closeEditModal}
                className="rounded-full border border-slate-700 px-6 py-2 font-semibold text-slate-300 transition hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={saveEdits}
                disabled={savingEdit}
                className="inline-flex items-center gap-2 rounded-full bg-primary-accent px-6 py-2 font-semibold text-slate-950 transition hover:bg-hover-orange disabled:opacity-50"
              >
                {savingEdit ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExcelDevices;

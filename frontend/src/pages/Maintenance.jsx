import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

// Maintenance.jsx
// Frontend page for creating maintenance records.
// Uses useState for form handling and posts to /api/maintenance/create

const initialState = {
  deviceDetails: {
    assetId: '',
    assetName: '',
    deviceType: '',
    brand: '',
    model: '',
    serialNumber: '',
  },
  employeeDetails: {
    employeeId: '',
    employeeName: '',
    department: '',
  },
  maintenanceDetails: {
    maintenanceId: '',
    maintenanceType: 'Repair',
    problemDescription: '',
    maintenanceStatus: 'Pending',
    priority: 'Medium',
  },
  vendorDetails: {
    vendorName: '',
    technicianName: '',
    contactNumber: '',
    companyName: '',
  },
  dates: {
    reportedDate: '',
    sentDate: '',
    expectedReturnDate: '',
  },
  notes: {
    remarks: '',
    additionalNotes: '',
  },
};

const Maintenance = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialState);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [fetchingAsset, setFetchingAsset] = useState(false);
  const assetIdTimeout = useRef(null);

  // Generic nested update helper
  const updateSection = (section, key, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
  };

  const validate = () => {
    const errors = [];
    if (!form.deviceDetails.assetId.trim()) errors.push('Asset ID is required');
    if (!form.maintenanceDetails.maintenanceId.trim()) errors.push('Maintenance ID is required');
    if (!form.maintenanceDetails.maintenanceType) errors.push('Maintenance Type is required');
    if (!form.maintenanceDetails.maintenanceStatus) errors.push('Maintenance Status is required');
    return errors;
  };

  const fetchAssetDetails = async (assetId) => {
    const trimmedId = String(assetId || '').trim();
    if (!trimmedId) return;

    setFetchingAsset(true);
    try {
      let asset = null;
      try {
        const response = await api.get(`/assets/${encodeURIComponent(trimmedId)}`);
        asset = response.data;
      } catch (err) {
        // fallback if direct ID lookup fails
      }

      if (!asset) {
        const response = await api.get('/assets/search-combined', { params: { search: trimmedId } });
        const assets = Array.isArray(response.data.assets) ? response.data.assets : [];
        const excelDevices = Array.isArray(response.data.excelDevices) ? response.data.excelDevices : [];
        const exactAsset = assets.find((item) => String(item.mpitNumber || '').trim().toLowerCase() === trimmedId.toLowerCase());
        asset = exactAsset || assets[0] || null;

        if (!asset && excelDevices.length > 0) {
          const exactExcel = excelDevices.find((item) => String(item.mpitNumber || '').trim().toLowerCase() === trimmedId.toLowerCase());
          asset = exactExcel || excelDevices[0];
        }
      }

      if (asset) {
        setForm((prev) => ({
          ...prev,
          deviceDetails: {
            ...prev.deviceDetails,
            assetId: asset.mpitNumber || asset.assetId || prev.deviceDetails.assetId,
            assetName: asset.name || asset.itemInfo || prev.deviceDetails.assetName,
            deviceType: asset.category || prev.deviceDetails.deviceType,
            brand: asset.brand || prev.deviceDetails.brand,
            model: asset.model || prev.deviceDetails.model,
            serialNumber: asset.serialNumber || prev.deviceDetails.serialNumber,
          },
          employeeDetails: {
            employeeId: asset.assignedEmployee?.employeeId || prev.employeeDetails.employeeId,
            employeeName: asset.assignedEmployee?.fullName || asset.currentUser || prev.employeeDetails.employeeName,
            department: asset.assignedEmployee?.department || asset.department || prev.employeeDetails.department,
          },
        }));
      }
    } catch (err) {
      console.error('Failed to fetch asset details for maintenance:', err);
    } finally {
      setFetchingAsset(false);
    }
  };

  useEffect(() => {
    if (assetIdTimeout.current) {
      clearTimeout(assetIdTimeout.current);
    }

    if (!form.deviceDetails.assetId.trim()) return;

    assetIdTimeout.current = setTimeout(() => {
      fetchAssetDetails(form.deviceDetails.assetId);
    }, 500);

    return () => {
      if (assetIdTimeout.current) {
        clearTimeout(assetIdTimeout.current);
      }
    };
  }, [form.deviceDetails.assetId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess('');
    setError('');

    const errs = validate();
    if (errs.length > 0) {
      setError(errs.join('; '));
      return;
    }

    setLoading(true);
    try {
      // POST to backend
      const resp = await api.post('/maintenance/create', form);
      console.log('Maintenance create response:', resp.data);
      setSuccess(resp.data?.message || 'Maintenance record created.');
      setForm(initialState);
      navigate('/reports');
    } catch (err) {
      console.error('Maintenance submit error:', err);
      setError(err.response?.data?.message || err.message || 'Failed to submit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8">
        <h2 className="text-2xl font-semibold text-slate-100">Maintenance Management</h2>
        <p className="mt-2 text-slate-400">Create and track device maintenance records.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-slate-700 bg-slate-900/95 p-6">
        {success && <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-200">{success}</div>}
        {error && <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-200">{error}</div>}

        {/* Device / Asset Details */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold text-slate-100">Device / Asset Details</h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <label className="grid gap-2 text-sm text-slate-300">
              Asset ID*
              <div className="relative">
                <input
                  value={form.deviceDetails.assetId}
                  onChange={(e) => updateSection('deviceDetails', 'assetId', e.target.value)}
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                  placeholder="ASSET-001"
                />
                {fetchingAsset && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">Loading...</span>
                )}
              </div>
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Asset Name
              <input
                value={form.deviceDetails.assetName}
                onChange={(e) => updateSection('deviceDetails', 'assetName', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                placeholder="Laptop"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Device Type
              <input
                value={form.deviceDetails.deviceType}
                onChange={(e) => updateSection('deviceDetails', 'deviceType', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                placeholder="Electronics"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Brand
              <input
                value={form.deviceDetails.brand}
                onChange={(e) => updateSection('deviceDetails', 'brand', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                placeholder="Lenovo"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Model
              <input
                value={form.deviceDetails.model}
                onChange={(e) => updateSection('deviceDetails', 'model', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                placeholder="ThinkPad X1"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Serial Number
              <input
                value={form.deviceDetails.serialNumber}
                onChange={(e) => updateSection('deviceDetails', 'serialNumber', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                placeholder="SN-123456"
              />
            </label>
          </div>
        </section>

        {/* Employee / User Details */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold text-slate-100">Employee / User Details</h3>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="grid gap-2 text-sm text-slate-300">
              Employee ID
              <input
                value={form.employeeDetails.employeeId}
                onChange={(e) => updateSection('employeeDetails', 'employeeId', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                placeholder="EMP-12345"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Employee Name
              <input
                value={form.employeeDetails.employeeName}
                onChange={(e) => updateSection('employeeDetails', 'employeeName', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                placeholder="John Doe"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Department
              <input
                value={form.employeeDetails.department}
                onChange={(e) => updateSection('employeeDetails', 'department', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                placeholder="IT"
              />
            </label>
          </div>
        </section>

        {/* Maintenance Details */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold text-slate-100">Maintenance Details</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm text-slate-300">
              Maintenance ID*
              <input
                value={form.maintenanceDetails.maintenanceId}
                onChange={(e) => updateSection('maintenanceDetails', 'maintenanceId', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                placeholder="MT-0001"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Maintenance Type
              <select
                value={form.maintenanceDetails.maintenanceType}
                onChange={(e) => updateSection('maintenanceDetails', 'maintenanceType', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              >
                <option>Repair</option>
                <option>Service</option>
                <option>Upgrade</option>
                <option>Inspection</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm text-slate-300 md:col-span-2">
              Problem Description
              <textarea
                value={form.maintenanceDetails.problemDescription}
                onChange={(e) => updateSection('maintenanceDetails', 'problemDescription', e.target.value)}
                rows={4}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                placeholder="Describe the problem"
              />
            </label>

            <label className="grid gap-2 text-sm text-slate-300">
              Maintenance Status
              <select
                value={form.maintenanceDetails.maintenanceStatus}
                onChange={(e) => updateSection('maintenanceDetails', 'maintenanceStatus', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              >
                <option>Pending</option>
                <option>In Progress</option>
                <option>Completed</option>
                <option>Returned</option>
              </select>
            </label>

            <label className="grid gap-2 text-sm text-slate-300">
              Priority
              <select
                value={form.maintenanceDetails.priority}
                onChange={(e) => updateSection('maintenanceDetails', 'priority', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>
          </div>
        </section>

        {/* Vendor / Technician Details */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold text-slate-100">Vendor / Technician Details</h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <label className="grid gap-2 text-sm text-slate-300">
              Vendor Name
              <input
                value={form.vendorDetails.vendorName}
                onChange={(e) => updateSection('vendorDetails', 'vendorName', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Technician Name
              <input
                value={form.vendorDetails.technicianName}
                onChange={(e) => updateSection('vendorDetails', 'technicianName', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Contact Number
              <input
                value={form.vendorDetails.contactNumber}
                onChange={(e) => updateSection('vendorDetails', 'contactNumber', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Company Name
              <input
                value={form.vendorDetails.companyName}
                onChange={(e) => updateSection('vendorDetails', 'companyName', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </label>
          </div>
        </section>

        {/* Dates */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold text-slate-100">Dates</h3>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="grid gap-2 text-sm text-slate-300">
              Reported Date
              <input
                type="date"
                value={form.dates.reportedDate}
                onChange={(e) => updateSection('dates', 'reportedDate', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Sent Date
              <input
                type="date"
                value={form.dates.sentDate}
                onChange={(e) => updateSection('dates', 'sentDate', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Expected Return Date
              <input
                type="date"
                value={form.dates.expectedReturnDate}
                onChange={(e) => updateSection('dates', 'expectedReturnDate', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </label>
          </div>
        </section>

        {/* Notes */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold text-slate-100">Notes</h3>
          <div className="grid gap-4">
            <label className="grid gap-2 text-sm text-slate-300">
              Remarks
              <textarea
                rows={3}
                value={form.notes.remarks}
                onChange={(e) => updateSection('notes', 'remarks', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Additional Notes
              <textarea
                rows={3}
                value={form.notes.additionalNotes}
                onChange={(e) => updateSection('notes', 'additionalNotes', e.target.value)}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </label>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setForm(initialState)}
            className="rounded-2xl border border-slate-700 px-4 py-2 text-slate-200"
            disabled={loading}
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-2xl bg-orange-500 px-6 py-2 text-white disabled:opacity-60"
          >
            {loading ? 'Saving...' : 'Save Maintenance'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Maintenance;


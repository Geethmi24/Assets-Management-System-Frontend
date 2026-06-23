import { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';

const initialFormState = {
  employeeId: '',
  employeeName: '',
  company: '',
  division: '',
  department: '',
  email: '',
  contactNumber: '',
  assetId: '',
  assetName: '',
  assetCategory: '',
  serialNumber: '',
  model: '',
  brand: '',
  assignedDate: '',
  returnDate: '',
  assignedBy: '',
  status: 'Assigned',
  condition: 'Good',
  notes: '',
  branchName: '',
  room: '',
  floor: '',
};

const normalizeText = (value) => {
  if (value === null || value === undefined) return '';
  return String(value).trim();
};

const getCell = (row, keys) => {
  for (const key of keys) {
    if (!row) continue;
    const value = row[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return String(value).trim();
    }
  }
  return '';
};

const generateEmployeeId = (name) => {
  const normalized = normalizeText(name)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!normalized) {
    return `EMP-${Date.now()}`;
  }

  return `EMP-${normalized}`;
};

const mapExcelRowToAssignState = (row) => ({
  employeeId: getCell(row, ['EMPLOYEE ID', 'Employee ID', 'ID', 'id', 'User ID']) || '',
  employeeName: getCell(row, ['Full Name', 'NAME', 'Name', 'USER NAME', 'User Name', 'user']) || '',
  company: getCell(row, ['Company', 'COMPANY', 'Bill Company', 'Vendor']) || '',
  division: getCell(row, ['Division', 'DIVISION']) || '',
  department: getCell(row, ['Department', 'DEPARTMENT']) || '',
  email: getCell(row, ['Email', 'EMAIL', 'email']) || '',
  contactNumber: getCell(row, ['Phone', 'PHONE', 'Contact Number', 'CONTACT', 'CONTACT NUMBER']) || '',
  assetId: getCell(row, ['MPIT-NO', 'MPIT', 'Tag', 'TAG', 'Serial', 'Serial Number', 'serialNumber']) || '',
  assetName: getCell(row, ['Item Info', 'ITEM', 'Asset', 'Device', 'Model', 'Model Name', 'description']) || '',
  assetCategory: getCell(row, ['Category', 'CATEGORY', 'Asset Category', 'assetCategory']) || '',
  serialNumber: getCell(row, ['Serial', 'SERIAL', 'Serial Number', 'serialNumber', 'SN']) || '',
  model: getCell(row, ['Model', 'MODEL', 'model']) || '',
  brand: getCell(row, ['Brand', 'BRAND', 'brand']) || '',
  assignedDate: getCell(row, ['Issue Date', 'IssueDate', 'assignedDate', 'Assigned Date']) || '',
  returnDate: getCell(row, ['Return Date', 'ReturnDate', 'returnDate', 'Asset Return Date']) || '',
  status: getCell(row, ['Working Status', 'Status', 'Asset Status']) || 'Assigned',
  condition: getCell(row, ['Condition', 'Asset Condition', 'workingStatus']) || 'Good',
});

const AssetAssign = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [formData, setFormData] = useState(initialFormState);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [fetchingAsset, setFetchingAsset] = useState(false);
  const [searchingEmployee, setSearchingEmployee] = useState(false);
  const assetIdTimeoutRef = useRef(null);
  const employeeNameTimeoutRef = useRef(null);

  const fetchExcelEmployeeDetails = async (employeeName) => {
    const trimmedName = normalizeText(employeeName);
    if (!trimmedName) {
      return;
    }

    setSearchingEmployee(true);
    try {
      // Search imported Excel rows
      const response = await api.get('/excel/search', { params: { username: trimmedName } });
      const rows = (response.data && response.data.rows) || [];
      // Also search persisted assets for devices assigned to this employee name
      const assetsResp = await api.get('/assets', { params: { search: trimmedName } });
      const assets = Array.isArray(assetsResp.data) ? assetsResp.data : [];
      if (rows.length === 0 && assets.length === 0) {
        setFormData((prev) => ({
          ...prev,
          employeeName: trimmedName,
          employeeId: prev.employeeId || generateEmployeeId(trimmedName),
        }));
        return;
      }

      const normalizedSearch = trimmedName.toLowerCase();
      const exactRow = rows.find((row) => {
        const fullName = normalizeText(getCell(row, ['Full Name', 'NAME', 'Name', 'USER NAME', 'User Name', 'user']));
        return fullName.toLowerCase() === normalizedSearch;
      }) || rows[0];

      const mapped = mapExcelRowToAssignState(exactRow);
      setFormData((prev) => ({
        ...prev,
        employeeId: mapped.employeeId || prev.employeeId || generateEmployeeId(trimmedName),
        employeeName: mapped.employeeName || trimmedName,
        company: mapped.company || prev.company,
        division: mapped.division || prev.division,
        department: mapped.department || prev.department,
        email: mapped.email || prev.email,
        contactNumber: mapped.contactNumber || prev.contactNumber,
        assetId: mapped.assetId || prev.assetId,
        assetName: mapped.assetName || prev.assetName,
        assetCategory: mapped.assetCategory || prev.assetCategory,
        serialNumber: mapped.serialNumber || prev.serialNumber,
        model: mapped.model || prev.model,
        brand: mapped.brand || prev.brand,
        assignedDate: mapped.assignedDate || prev.assignedDate,
        returnDate: mapped.returnDate || prev.returnDate,
        status: mapped.status || prev.status,
        condition: mapped.condition || prev.condition,
      }));

      // If there are persisted assets assigned to this employee name, prefer those device details
      if (assets && assets.length > 0) {
        // Try to find exact match by assignedEmployee fullName or currentUser
        const normalizedSearch = trimmedName.toLowerCase();
        const exactAsset = assets.find((a) => {
          const assignedName = a.assignedEmployee?.fullName || a.currentUser || '';
          return String(assignedName).trim().toLowerCase() === normalizedSearch;
        }) || assets[0];

        if (exactAsset) {
          setFormData((prev) => ({
            ...prev,
            assetId: exactAsset.mpitNumber || prev.assetId,
            assetName: exactAsset.name || prev.assetName,
            assetCategory: exactAsset.category || prev.assetCategory,
            serialNumber: exactAsset.serialNumber || prev.serialNumber,
            model: exactAsset.model || prev.model,
            brand: exactAsset.brand || prev.brand,
            // If asset has assignedEmployee populated, prefer DB employee info
            employeeId: exactAsset.assignedEmployee?.employeeId || prev.employeeId,
            employeeName: exactAsset.assignedEmployee?.fullName || prev.employeeName,
            company: exactAsset.assignedEmployee?.company || prev.company,
            division: exactAsset.assignedEmployee?.division || prev.division,
            department: exactAsset.assignedEmployee?.department || prev.department,
            email: exactAsset.assignedEmployee?.email || prev.email,
            contactNumber: exactAsset.assignedEmployee?.phone || prev.contactNumber,
          }));
        }
      }
    } catch (error) {
      console.error('Failed to fetch employee details from Excel:', error);
      setFormData((prev) => ({
        ...prev,
        employeeName: trimmedName,
        employeeId: prev.employeeId || generateEmployeeId(trimmedName),
      }));
    } finally {
      setSearchingEmployee(false);
    }
  };

  const fetchEmployeeById = async (id) => {
    if (!id) return;
    setSearchingEmployee(true);
    try {
      const resp = await api.get(`/employees/${id}`);
      const emp = resp.data;
      if (!emp) return;
      const normalizedName = normalizeText(emp.fullName);
      setFormData((prev) => ({
        ...prev,
        employeeId: emp.employeeId || prev.employeeId,
        employeeName: emp.fullName || prev.employeeName,
        company: emp.company || prev.company,
        division: emp.division || prev.division,
        department: emp.department || prev.department,
        email: emp.email || prev.email,
        contactNumber: emp.phone || prev.contactNumber,
      }));

      // Search for assets related to this employee
      const assetsResp = await api.get('/assets', { params: { search: normalizedName } });
      const assets = Array.isArray(assetsResp.data) ? assetsResp.data : [];
      if (assets.length > 0) {
        const exact = assets.find((a) => String(a.assignedEmployee?._id) === String(id)) || assets[0];
        if (exact) {
          setFormData((prev) => ({
            ...prev,
            assetId: exact.mpitNumber || prev.assetId,
            assetName: exact.name || prev.assetName,
            assetCategory: exact.category || prev.assetCategory,
            serialNumber: exact.serialNumber || prev.serialNumber,
            model: exact.model || prev.model,
            brand: exact.brand || prev.brand,
          }));
        }
      }
    } catch (error) {
      console.error('Failed to fetch employee by id:', error);
    } finally {
      setSearchingEmployee(false);
    }
  };

  useEffect(() => {
    if (location.state) {
      setFormData((prev) => ({
        ...prev,
        employeeId: location.state.employeeId || prev.employeeId,
        employeeName: location.state.employeeName || prev.employeeName,
        company: location.state.company || prev.company,
        division: location.state.division || prev.division,
        department: location.state.department || prev.department,
        email: location.state.email || prev.email,
        contactNumber: location.state.contactNumber || prev.contactNumber,
      }));

      if (location.state._id) {
        // If we have the DB _id, fetch employee and any assigned asset from the database
        fetchEmployeeById(location.state._id);
      } else if (location.state.employeeName && !location.state.employeeId) {
        // Fallback: if only a name exists, try Excel imports and persisted assets by name
        fetchExcelEmployeeDetails(location.state.employeeName);
      }
    }
  }, [location.state]);

  const fetchAssetDetails = async (assetId) => {
    const trimmedAssetId = String(assetId || '').trim();
     if (!trimmedAssetId) {
      setFormData((prev) => ({
        ...prev,
        assetName: '',
        assetCategory: '',
        serialNumber: '',
        model: '',
        brand: '',
      }));
      return;
    }

    setFetchingAsset(true);
    try {
      const exactSearch = trimmedAssetId.toLowerCase();

      // First try exact asset lookup by id/mpit
      try {
        const resp = await api.get(`/assets/${encodeURIComponent(trimmedAssetId)}`);
        const a = resp.data;
        if (a) {
          setFormData((prev) => ({
            ...prev,
            assetId: a.mpitNumber || prev.assetId,
            assetName: a.name || prev.assetName,
            assetCategory: a.category || prev.assetCategory,
            serialNumber: a.serialNumber || prev.serialNumber,
            model: a.model || prev.model,
            brand: a.brand || prev.brand,
          }));
          return;
        }
      } catch (err) {
        // ignore and fallback to combined search
      }

      // Fallback: search both persisted assets and imported excel devices
      const combined = await api.get('/assets/search-combined', { params: { search: trimmedAssetId } });
      const foundAssets = (combined.data && combined.data.assets) || [];
      const foundExcel = (combined.data && combined.data.excelDevices) || [];

      const exactAsset = foundAssets.find((asset) =>
        String(asset.mpitNumber || '').trim().toLowerCase() === exactSearch
      );
      const exactExcel = foundExcel.find((device) =>
        String(device.mpitNumber || '').trim().toLowerCase() === exactSearch
      );

      if (exactAsset) {
        const a = exactAsset;
        setFormData((prev) => ({
          ...prev,
          assetId: a.mpitNumber || prev.assetId,
          assetName: a.name || prev.assetName,
          assetCategory: a.category || prev.assetCategory,
          serialNumber: a.serialNumber || prev.serialNumber,
          model: a.model || prev.model,
          brand: a.brand || prev.brand,
        }));
      } else if (exactExcel) {
        const d = exactExcel;
        setFormData((prev) => ({
          ...prev,
          assetId: d.mpitNumber || prev.assetId,
          assetName: d.itemInfo || d.mpitNumber || prev.assetName,
          assetCategory: d.category || prev.assetCategory,
          serialNumber: d.serialNumber || prev.serialNumber,
          model: d.model || prev.model,
          brand: d.brand || prev.brand,
        }));
      } else if (foundAssets.length > 0) {
        const a = foundAssets[0];
        setFormData((prev) => ({
          ...prev,
          assetId: a.mpitNumber || prev.assetId,
          assetName: a.name || prev.assetName,
          assetCategory: a.category || prev.assetCategory,
          serialNumber: a.serialNumber || prev.serialNumber,
          model: a.model || prev.model,
          brand: a.brand || prev.brand,
        }));
      } else if (foundExcel.length > 0) {
        const d = foundExcel[0];
        setFormData((prev) => ({
          ...prev,
          assetId: d.mpitNumber || prev.assetId,
          assetName: d.itemInfo || d.mpitNumber || prev.assetName,
          assetCategory: d.category || prev.assetCategory,
          serialNumber: d.serialNumber || prev.serialNumber,
          model: d.model || prev.model,
          brand: d.brand || prev.brand,
        }));
      } else {
        // not found: clear auto-fill fields
        setFormData((prev) => ({
          ...prev,
          assetName: '',
          assetCategory: '',
          serialNumber: '',
          model: '',
          brand: '',
        }));
      }
    } catch (error) {
      console.error('Failed to fetch combined asset details:', error);
      setFormData((prev) => ({
        ...prev,
        assetName: '',
        assetCategory: '',
        serialNumber: '',
        model: '',
        brand: '',
      }));
    } finally {
      setFetchingAsset(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Auto-fetch asset details when assetId changes
    if (name === 'assetId') {
      if (assetIdTimeoutRef.current) {
        clearTimeout(assetIdTimeoutRef.current);
      }

      if (value.trim()) {
        assetIdTimeoutRef.current = setTimeout(() => {
          fetchAssetDetails(value);
        }, 500); // Debounce: wait 500ms after user stops typing
      }
    }

    // Auto-fetch imported Excel employee details when employeeName changes
    if (name === 'employeeName') {
      if (employeeNameTimeoutRef.current) {
        clearTimeout(employeeNameTimeoutRef.current);
      }

      if (value.trim()) {
        employeeNameTimeoutRef.current = setTimeout(() => {
          fetchExcelEmployeeDetails(value);
        }, 500);
      } else {
        setFormData((prev) => ({
          ...prev,
          employeeId: '',
          company: '',
          division: '',
          department: '',
          email: '',
          contactNumber: '',
        }));
      }
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSuccessMessage('');
    setErrorMessage('');

    const requiredFields = [
      'employeeId',
      'employeeName',
      'department',
      'email',
      'contactNumber',
      'assetId',
      'assetName',
      'assetCategory',
      'serialNumber',
      'model',
      'brand',
      'assignedDate',
      'assignedBy',
      'status',
      'condition',
    ];

    const missingFields = requiredFields.filter((field) => !formData[field]?.trim());

    if (missingFields.length > 0) {
      setErrorMessage('Please complete all required fields before submitting.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/assets/assign', formData);
      setSuccessMessage(response.data?.message || 'Assignment created successfully.');
      setFormData(initialFormState);
      // navigate to Reports so the newly created assignment is visible immediately
      navigate('/reports');
    } catch (error) {
      console.error('Assignment submit error:', error);
      setErrorMessage(
        error.response?.data?.message || 'Unable to save assignment. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8 shadow-lg shadow-slate-950/25">
        <h2 className="text-2xl font-semibold text-slate-100">Asset Assignment</h2>
        <p className="mt-2 text-slate-400">Capture employee details, asset data, assignment rules, condition, and location in one form.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-slate-700 bg-slate-900/95 p-6 shadow-lg shadow-slate-950/20">
        {successMessage && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-emerald-200">
            {successMessage}
          </div>
        )}

        {errorMessage && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-rose-200">
            {errorMessage}
          </div>
        )}

        <section className="space-y-4">
          <h3 className="text-xl font-semibold text-slate-100">Employee Details</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm text-slate-300">
              Employee ID*
              <input
                name="employeeId"
                value={formData.employeeId}
                onChange={handleChange}
                disabled
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="EMP-12345"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Employee Name*
              <input
                name="employeeName"
                value={formData.employeeName}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="John Doe"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Company
              <input
                name="company"
                value={formData.company}
                onChange={handleChange}
                disabled
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Mega Pharma (Pvt) Ltd"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Division
              <input
                name="division"
                value={formData.division}
                onChange={handleChange}
                disabled
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Mega Pharma"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Department*
              <input
                name="department"
                value={formData.department}
                onChange={handleChange}
                disabled
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="IT"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Email*
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                disabled
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="john.doe@example.com"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300 md:col-span-2">
              Contact Number*
              <input
                name="contactNumber"
                value={formData.contactNumber}
                onChange={handleChange}
                disabled
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="012-345-6789"
              />
            </label>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-xl font-semibold text-slate-100">Asset Details</h3>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <label className="grid gap-2 text-sm text-slate-300">
              Asset ID (MPIT-NO)*
              <div className="relative">
                <input
                  name="assetId"
                  value={formData.assetId}
                  onChange={handleChange}
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                  placeholder="MPIT-001"
                />
                {fetchingAsset && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-500 border-t-primary-accent"></div>
                  </div>
                )}
              </div>
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Asset Name*
              <input
                name="assetName"
                value={formData.assetName}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Laptop"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Asset Category*
              <input
                name="assetCategory"
                value={formData.assetCategory}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Electronics"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Serial Number*
              <input
                name="serialNumber"
                value={formData.serialNumber}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="SN-123456"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Model*
              <input
                name="model"
                value={formData.model}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="ThinkPad X1"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Brand*
              <input
                name="brand"
                value={formData.brand}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Lenovo"
              />
            </label>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-xl font-semibold text-slate-100">Assignment Details</h3>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="grid gap-2 text-sm text-slate-300">
              Assigned Date*
              <input
                type="date"
                name="assignedDate"
                value={formData.assignedDate}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Return Date
              <input
                type="date"
                name="returnDate"
                value={formData.returnDate}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Assigned By*
              <input
                name="assignedBy"
                value={formData.assignedBy}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Admin Name"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Status*
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
              >
                <option value="Assigned">Assigned</option>
                <option value="Returned">Returned</option>
                <option value="Damaged">Damaged</option>
              </select>
            </label>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-xl font-semibold text-slate-100">Condition Details</h3>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <label className="grid gap-2 text-sm text-slate-300">
              Condition*
              <select
                name="condition"
                value={formData.condition}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
              >
                <option value="New">New</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Damaged">Damaged</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm text-slate-300 md:col-span-2">
              Notes
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={4}
                className="min-h-[120px] rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Enter condition notes or remarks"
              />
            </label>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-xl font-semibold text-slate-100">Location Details</h3>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="grid gap-2 text-sm text-slate-300">
              Branch Name
              <input
                name="branchName"
                value={formData.branchName}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Head Office"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Room
              <input
                name="room"
                value={formData.room}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Room 308"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Floor
              <input
                name="floor"
                value={formData.floor}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="3rd Floor"
              />
            </label>
          </div>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-400">Fields marked with * are required.</p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center rounded-full bg-primary-accent px-6 py-3 text-sm font-semibold text-text-main transition hover:bg-hover-orange disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Submit Assignment'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AssetAssign;

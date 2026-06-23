import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import {
  FiSearch,
  FiPlus,
  FiEdit2,
  FiEye,
  FiTrash2,
  FiCheckCircle,
  FiLoader,
} from 'react-icons/fi';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useCategories } from '../context/CategoriesContext';

const genderOptions = ['Male', 'Female', 'Other'];
const employmentTypes = ['Full-Time', 'Part-Time', 'Contract', 'Intern'];
const assetStatusOptions = ['Assigned', 'Returned', 'In Repair', 'Pending'];
const roleOptions = ['Admin', 'IT Staff', 'Employee'];

const emptyEmployee = {
  employeeId: '',
  fullName: '',
  nicNumber: '',
  email: '',
  phone: '',
  address: '',
  gender: 'Other',
  dateOfBirth: '',
  company: '',
  division: '',
  department: '',
  position: '',
  branchLocation: '',
  joinDate: '',
  employmentType: 'Full-Time',
  assignedAsset: '',
  assetCategory: '',
  assetIssueDate: '',
  assetReturnDate: '',
  assetCondition: '',
  warrantyDetails: '',
  assetStatus: 'Assigned',
  username: '',
  password: '',
  confirmPassword: '',
  role: 'Employee',
};

const formatDate = (value) => {
  if (!value) return '';
  return value.split('T')[0];
};

const normalizeUsername = (username) => {
  if (!username && username !== 0) return '';
  return String(username).trim().toLowerCase();
};

const generateUsername = (payload) => {
  if (payload.username && String(payload.username).trim() !== '') {
    return String(payload.username).trim();
  }
  if (payload.email && String(payload.email).trim() !== '') {
    return String(payload.email).split('@')[0].trim().toLowerCase();
  }
  if (payload.employeeId && String(payload.employeeId).trim() !== '') {
    return String(payload.employeeId).trim().toLowerCase();
  }
  if (payload.fullName && String(payload.fullName).trim() !== '') {
    return String(payload.fullName).trim().replace(/\s+/g, '').toLowerCase();
  }
  return `user${Date.now()}`;
};

const generatePassword = () => `P${Math.random().toString(36).slice(2, 10)}A1`;

const getCell = (row, keys) => {
  for (const k of keys) {
    if (!row) continue;
    const v = row[k];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
  }
  return '';
};

const mapExcelRowToEmployee = (row) => {
  if (!row) return {};

  return {
    employeeId: getCell(row, ['EMPLOYEE ID', 'Employee ID', 'ID', 'id', 'User ID']),
    fullName: getCell(row, ['Full Name', 'NAME', 'Name', 'user', 'USER NAME']),
    nicNumber: getCell(row, ['NIC Number', 'NIC', 'nicNumber']),
    email: getCell(row, ['Email', 'EMAIL', 'email']),
    phone: getCell(row, ['Phone', 'PHONE', 'Contact Number', 'CONTACT', 'CONTACT NUMBER']),
    address: getCell(row, ['Address', 'ADDRESS', 'Location']),
    gender: getCell(row, ['Gender', 'GENDER']) || 'Other',
    dateOfBirth: getCell(row, ['Date of Birth', 'DOB', 'dob']),
    company: getCell(row, ['Company', 'COMPANY', 'Bill Company', 'Vendor']),
    division: getCell(row, ['Division', 'DIVISION']),
    department: getCell(row, ['Department', 'DEPARTMENT']),
    position: getCell(row, ['Position', 'POSITION', 'Job Role', 'Job Title']),
    branchLocation: getCell(row, ['Branch Location', 'Branch', 'branchLocation', 'Location']),
    joinDate: getCell(row, ['Join Date', 'JOIN DATE', 'joinDate']),
    employmentType: getCell(row, ['Employment Type', 'employmentType']) || 'Full-Time',
    assignedAsset: getCell(row, ['Item Info', 'ITEM', 'Asset', 'assetName', 'Device']),
    assetCategory: getCell(row, ['Category', 'CATEGORY', 'Asset Category', 'assetCategory']),
    assetIssueDate: getCell(row, ['Issue Date', 'issueDate', 'Asset Issue Date']),
    assetReturnDate: getCell(row, ['Return Date', 'returnDate', 'Asset Return Date']),
    assetCondition: getCell(row, ['Condition', 'Asset Condition', 'workingStatus']),
    warrantyDetails: getCell(row, ['Warranty Details', 'Warranty', 'warrantyDetails']),
    assetStatus: getCell(row, ['Working Status', 'Status', 'Asset Status']) || 'Assigned',
    username: getCell(row, ['USER NAME', 'User Name', 'USERNAME', 'user', 'Name']),
    role: 'Employee',
    password: '',
    confirmPassword: '',
  };
};

const mapExcelRowToAssignState = (row) => ({
  employeeId: getCell(row, ['EMPLOYEE ID', 'Employee ID', 'ID', 'id', 'User ID']) || getCell(row, ['USER NAME', 'User Name', 'USERNAME', 'user', 'Name']) || '',
  employeeName: getCell(row, ['Full Name', 'NAME', 'Name', 'user', 'USER NAME']) || getCell(row, ['USER NAME', 'User Name', 'USERNAME', 'user', 'Name']) || '',
  company: getCell(row, ['Company', 'COMPANY', 'Bill Company', 'Vendor']) || '',
  division: getCell(row, ['Division', 'DIVISION']) || '',
  department: getCell(row, ['Department', 'DEPARTMENT']) || '',
  email: getCell(row, ['Email', 'EMAIL', 'email']) || '',
  contactNumber: getCell(row, ['Phone', 'PHONE', 'Contact Number', 'CONTACT', 'CONTACT NUMBER']) || '',
  assetId: getCell(row, ['MPIT-NO', 'MPIT', 'Tag', 'TAG', 'Serial', 'Serial Number', 'serialNumber']) || '',
  assetName: getCell(row, ['Item Info', 'Asset', 'Device', 'Model', 'Model Name', 'description']) || '',
  assetCategory: getCell(row, ['Category', 'CATEGORY', 'Asset Category', 'assetCategory']) || '',
  serialNumber: getCell(row, ['Serial', 'SERIAL', 'Serial Number', 'serialNumber', 'SN']) || '',
  model: getCell(row, ['Model', 'MODEL', 'model']) || '',
  brand: getCell(row, ['Brand', 'BRAND', 'brand']) || '',
  assignedDate: getCell(row, ['Issue Date', 'IssueDate', 'Issue Date', 'assignedDate']) || '',
  returnDate: getCell(row, ['Return Date', 'ReturnDate', 'returnDate']) || '',
  assignedBy: '',
  status: getCell(row, ['Working Status', 'Status', 'Asset Status']) || 'Assigned',
  condition: getCell(row, ['Condition', 'Asset Condition', 'workingStatus']) || 'Good',
  notes: '',
  branchName: getCell(row, ['Branch Location', 'Branch', 'branchLocation', 'Location']) || '',
  room: '',
  floor: '',
});

const Employees = () => {
  const navigate = useNavigate();
  const { companies: contextCompanies, divisions: contextDivisions, fetchCategories } = useCategories();
  
  const [employees, setEmployees] = useState([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [assetSearchResults, setAssetSearchResults] = useState([]);
  const [assetSearchLoading, setAssetSearchLoading] = useState(false);
  const [excelRows, setExcelRows] = useState([]);
  const [excelLoading, setExcelLoading] = useState(false);
  const [excelImportStats, setExcelImportStats] = useState({
    totalEmployees: 0,
    workingDevices: 0,
    nonWorkingDevices: 0,
    totalImportedRows: 0,
  });
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [detailEmployee, setDetailEmployee] = useState(null);
  const [detailExcelRow, setDetailExcelRow] = useState(null);
  const [editedExcelRow, setEditedExcelRow] = useState(null);
  const [savedExcelDetails, setSavedExcelDetails] = useState(null);
  const [rowDeletingId, setRowDeletingId] = useState(null);
  const [formVisible, setFormVisible] = useState(false);
  const [recentlyCreated, setRecentlyCreated] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: emptyEmployee });

  const passwordValue = watch('password');
  const selectedCompany = watch('company');
  const selectedDivision = watch('division');

  const companies = useMemo(() => contextCompanies.map((company) => company.companyName), [contextCompanies]);
  const filteredDivisions = useMemo(
    () => contextDivisions
      .filter((division) => division.companyName === selectedCompany)
      .map((division) => division.divisionName),
    [contextDivisions, selectedCompany]
  );

  useEffect(() => {
    if (selectedDivision && selectedCompany && !filteredDivisions.includes(selectedDivision)) {
      setValue('division', '');
    }
  }, [selectedCompany, selectedDivision, filteredDivisions, setValue]);

  const fetchEmployees = async () => {
    setTableLoading(true);
    try {
      const response = await api.get('/employees');
      setEmployees(response.data);
    } catch (error) {
      toast.error('Unable to load employees.');
    } finally {
      setTableLoading(false);
    }
  };

  const fetchExcelStats = async () => {
    try {
      const response = await api.get('/excel/stats');
      if (response.data && response.data.success) {
        setExcelImportStats({
          totalEmployees: response.data.totalEmployees || 0,
          workingDevices: response.data.workingDevices || 0,
          nonWorkingDevices: response.data.nonWorkingDevices || 0,
          totalImportedRows: response.data.totalImportedRows || 0,
        });
      }
    } catch (error) {
      // ignore; the dashboard may not have imported data yet
    }
  };

  const fetchAssetsForSearch = async (query) => {
    if (!query || query.trim() === '') {
      setAssetSearchResults([]);
      setExcelRows([]);
      return;
    }

    setAssetSearchLoading(true);
    setExcelLoading(true);
    try {
      const [assetsRes, excelRes] = await Promise.allSettled([
        api.get('/assets', { params: { search: query } }),
        api.get('/excel/search', { params: { username: query } }),
      ]);

      if (assetsRes.status === 'fulfilled') setAssetSearchResults(assetsRes.value.data || []);
      else setAssetSearchResults([]);

      if (excelRes.status === 'fulfilled' && excelRes.value.data && excelRes.value.data.rows) {
        setExcelRows(excelRes.value.data.rows || []);
      } else {
        setExcelRows([]);
      }
    } catch (e) {
      setAssetSearchResults([]);
      setExcelRows([]);
    } finally {
      setAssetSearchLoading(false);
      setExcelLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchExcelStats();
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchAssetsForSearch(searchTerm);
    }, 250);

    return () => clearTimeout(timeout);
  }, [searchTerm]);

  const departments = useMemo(() => {
    const dynamic = Array.from(new Set(employees.map((item) => item.department).filter(Boolean)));
    return ['All', ...dynamic];
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    const tokens = search.split(/\s+/).filter(Boolean);

    const normalizeName = (value) =>
      String(value || '')
        .trim()
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ' )
        .replace(/\s+/g, ' ' );

    const matchedEmployeeIds = new Set();
    const matchedFullNames = new Set();

    employees.forEach((employee) => {
      const fullName = String(employee.fullName || '').toLowerCase();
      const employeeId = String(employee.employeeId || '').toLowerCase();
      const username = String(employee.username || '').toLowerCase();
      const email = String(employee.email || '').toLowerCase();

      const matchesSearch =
        tokens.length === 0 ||
        tokens.every((t) =>
          fullName.includes(t) ||
          employeeId.includes(t) ||
          username.includes(t) ||
          email.includes(t)
        );

      if (matchesSearch) {
        matchedEmployeeIds.add(employee._id);
        const normalized = normalizeName(employee.fullName);
        if (normalized) matchedFullNames.add(normalized);
      }
    });

    return employees.filter((employee) => {
      const matchesDepartment = departmentFilter === 'All' || employee.department === departmentFilter;
      if (!matchesDepartment) return false;

      if (matchedEmployeeIds.has(employee._id)) return true;

      const normalized = normalizeName(employee.fullName);
      return normalized && matchedFullNames.has(normalized);
    });
  }, [employees, searchTerm, departmentFilter]);

  // Only show search results when the user has entered a search term.
  const showSearchResults = searchTerm.trim() !== '';
  const matchingEmployees = showSearchResults ? filteredEmployees : [];

  const stats = useMemo(() => {
    const uniqueIdentifiers = new Set(
      employees.map((item) => {
        const username = normalizeUsername(item.username);
        return username !== '' ? username : `__id:${item._id}`;
      })
    );

    return {
      total: excelImportStats.totalEmployees || uniqueIdentifiers.size,
      active: employees.filter((item) => item.active).length,
      withAssets: employees.filter((item) => item.assignedAsset).length,
      returnedAssets: employees.filter((item) => item.assetStatus === 'Returned').length,
    };
  }, [employees, excelImportStats.totalEmployees]);

  const startAddEmployee = () => {
    setEditingEmployee(null);
    reset(emptyEmployee);
    // refresh categories (companies/divisions) so the company dropdown is up-to-date
    try {
      fetchCategories();
    } catch (e) {
      // ignore
    }
    setFormVisible(true);
    // scroll to form panel
    setTimeout(() => {
      const el = document.querySelector('.employee-form-panel');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const startEditEmployee = (employee) => {
    setEditingEmployee(employee);
    reset({
      ...employee,
      dateOfBirth: formatDate(employee.dateOfBirth || ''),
      joinDate: formatDate(employee.joinDate || ''),
      assetIssueDate: formatDate(employee.assetIssueDate || ''),
      assetReturnDate: formatDate(employee.assetReturnDate || ''),
      password: '',
      confirmPassword: '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setFormVisible(true);
  };

  const openDetail = (employee) => {
    setDetailEmployee(employee);
  };

  const closeDetail = () => {
    setDetailEmployee(null);
  };

  const viewExcelRow = (row) => {
    setDetailExcelRow(row);
  };

  const closeExcelRowDetail = () => {
    setDetailExcelRow(null);
  };

  const editExcelRow = (row) => {
    const mapped = mapExcelRowToEmployee(row);
    reset({
      ...emptyEmployee,
      ...mapped,
      username: mapped.username || mapped.employeeId || mapped.email || '',
      password: '',
      confirmPassword: '',
    });
    setEditingEmployee(null);
    setEditedExcelRow(row);
    setSavedExcelDetails(null);
    setDetailExcelRow(null);
    setFormVisible(true);
    setTimeout(() => {
      const el = document.querySelector('.employee-form-panel');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const deleteExcelRow = async (row) => {
    if (!window.confirm('Delete this imported Excel record? This action cannot be undone.')) return;
    try {
      setRowDeletingId(row._id);
      await api.delete(`/excel/rows/${row._id}`);
      setExcelRows((prev) => prev.filter((item) => item._id !== row._id));
      toast.success('Excel record deleted successfully.');
      if (detailExcelRow && detailExcelRow._id === row._id) {
        setDetailExcelRow(null);
      }
    } catch (error) {
      toast.error('Unable to delete Excel record.');
    } finally {
      setRowDeletingId(null);
    }
  };

  const assignExcelRowAsset = (row) => {
    navigate('/assets/assign', {
      state: {
        ...mapExcelRowToAssignState(row),
      },
    });
  };

  const clearForm = () => {
    setEditingEmployee(null);
    setEditedExcelRow(null);
    reset(emptyEmployee);
    setFormVisible(false);
  };

  const handleDelete = async (employee) => {
    if (!window.confirm(`Delete ${employee.fullName}? This cannot be undone.`)) return;
    try {
      await api.delete(`/employees/${employee._id}`);
      setEmployees((prev) => prev.filter((item) => item._id !== employee._id));
      toast.success('Employee deleted');
    } catch (error) {
      toast.error('Unable to delete employee');
    }
  };

  const handleAssignAsset = (employee) => {
    navigate('/assets/assign', {
      state: {
        _id: employee._id,
        employeeId: employee.employeeId || '',
        employeeName: employee.fullName || '',
        company: employee.company || '',
        division: employee.division || '',
        department: employee.department || '',
        email: employee.email || '',
        contactNumber: employee.phone || '',
      },
    });
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      const formData = new FormData();
      const payload = { ...data };

      if (!editingEmployee) {
        if (!payload.username || String(payload.username).trim() === '') {
          payload.username = generateUsername(payload);
        }
        if (!payload.password || String(payload.password).trim() === '') {
          payload.password = generatePassword();
        }
      }

      Object.entries(payload).forEach(([key, value]) => {
        if (key === 'photo') {
          if (value && value.length > 0) {
            formData.append('photo', value[0]);
          }
          return;
        }

        if (key === 'confirmPassword') {
          return;
        }

        formData.append(key, value ?? '');
      });

      const request = editingEmployee
        ? api.put(`/employees/${editingEmployee._id}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
        : api.post('/employees', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });

      const response = await request;
      const savedEmployee = response.data;
      const isExcelSource = !!editedExcelRow;

      if (editingEmployee) {
        setEmployees((prev) => prev.map((item) => (item._id === savedEmployee._id ? savedEmployee : item)));
        toast.success('Employee updated successfully');
      } else {
        setEmployees((prev) => [savedEmployee, ...prev]);
        toast.success('Employee created successfully');
        setRecentlyCreated(savedEmployee);
        setSearchTerm(savedEmployee.fullName);
        if (isExcelSource) {
          setSavedExcelDetails({ sourceRow: editedExcelRow, savedEmployee });
          setExcelRows([]);
        }
        // reveal the created summary under the directory
        setTimeout(() => {
          const el = document.querySelector('#recently-created-card');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      }

      setEditedExcelRow(null);
      clearForm();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save employee');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-orange-500/10 bg-black/80 p-8 shadow-[0_28px_80px_rgba(0,0,0,0.24)]"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-orange-400">Employee Management</p>
            <h1 className="mt-4 text-3xl font-semibold text-white">Manage your asset workforce with confidence</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
              Add new staff, assign equipment, configure access, and keep employee records centralized in a professional dashboard.
            </p>
          </div>
          <div className="rounded-3xl border border-orange-500/20 bg-slate-950/80 p-5 text-slate-200">
            <p className="text-sm font-medium text-orange-300">Quick actions</p>
            <p className="mt-2 text-sm text-slate-300">Use the add form to capture personal, company, asset and permissions data in one pass.</p>
          </div>
        </div>
      </motion.div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Employees', value: stats.total },
          { label: 'Active Employees', value: stats.active },
          { label: 'Employees With Assets', value: stats.withAssets },
          { label: 'Returned Assets', value: stats.returnedAssets },
        ].map((card) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-orange-500/10 bg-slate-950/95 p-6 shadow-xl shadow-orange-500/5"
          >
            <p className="text-sm uppercase tracking-[0.24em] text-orange-300">{card.label}</p>
            <p className="mt-4 text-4xl font-semibold text-white">{card.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-orange-500/10 bg-slate-950/95 p-6 shadow-xl shadow-orange-500/5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-white">Employee Directory</h2>
              <p className="mt-1 text-sm text-slate-400">Search, filter, view details, and manage employee records.</p>
            </div>
            <button
              type="button"
              onClick={startAddEmployee}
              className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-semibold text-black transition hover:bg-orange-400"
            >
              <FiPlus className="h-4 w-4" /> Add Employee
            </button>
          </div>

          <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <FiSearch className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full rounded-2xl border border-slate-700 bg-black/80 py-3 pl-11 pr-4 text-white outline-none transition focus:border-orange-400"
                placeholder="Search by name, ID, or email"
              />
            </div>
            <select
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
              className="rounded-2xl border border-slate-700 bg-black/80 py-3 px-4 text-white outline-none transition focus:border-orange-400"
            >
              {departments.map((department) => (
                <option key={department} value={department} className="bg-slate-950">
                  {department}
                </option>
              ))}
            </select>
          </div>


          {savedExcelDetails ? (
            <div id="saved-excel-details" className="mt-6 rounded-3xl border border-emerald-500/20 bg-emerald-950/80 p-6 text-slate-100">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">Saved Excel details</h2>
                  <p className="mt-1 text-sm text-slate-300">Only the edited and saved record is shown here. Use the link to stay on the same page.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="/employees#saved-excel-details"
                    className="inline-flex items-center rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                  >
                    View on this page
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSavedExcelDetails(null);
                      setSearchTerm('');
                    }}
                    className="inline-flex items-center rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 transition hover:bg-slate-800"
                  >
                    Back to search
                  </button>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries({ ...savedExcelDetails.sourceRow, ...savedExcelDetails.savedEmployee })
                  .filter(([, value]) => String(value ?? '').trim() !== '')
                  .map(([key, value]) => (
                    <div key={key} className="rounded-2xl border border-slate-700 bg-slate-950/90 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{key}</p>
                      <p className="mt-2 text-slate-100">{String(value)}</p>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto rounded-3xl border border-slate-800 bg-slate-950/80 p-4 text-slate-300">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">Employee search results for {searchTerm}</h2>
                  <p className="text-sm text-slate-400">Use the actions below to view, edit, or delete employee records from the database.</p>
                </div>
              </div>

              {!showSearchResults ? (
                <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/80 p-8 text-center text-slate-400">Enter a name, ID, or email in the search box to find employees.</div>
              ) : tableLoading ? (
                <div className="text-center py-10 text-slate-500">Loading employees...</div>
              ) : (
                <>
                  {matchingEmployees.length === 0 ? (
                    <div className="text-center py-10 text-slate-500">No employees found matching your search.</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-slate-800 text-left text-sm text-slate-300">
                        <thead>
                          <tr>
                            <th className="px-4 py-3 font-medium text-slate-400">ID</th>
                            <th className="px-4 py-3 font-medium text-slate-400">Name</th>
                            <th className="px-4 py-3 font-medium text-slate-400">Department</th>
                            <th className="px-4 py-3 font-medium text-slate-400">Role</th>
                            <th className="px-4 py-3 font-medium text-slate-400">Asset Status</th>
                            <th className="px-4 py-3 font-medium text-slate-400">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {matchingEmployees.map((employee) => (
                            <tr key={employee._id} className="transition hover:bg-slate-900/70">
                              <td className="px-4 py-4">{employee.employeeId}</td>
                              <td className="px-4 py-4">
                                <div className="font-semibold text-white">{employee.fullName}</div>
                                <div className="text-xs text-slate-500">{employee.email}</div>
                              </td>
                              <td className="px-4 py-4">{employee.department || '—'}</td>
                              <td className="px-4 py-4">{employee.role}</td>
                              <td className="px-4 py-4">{employee.assetStatus}</td>
                              <td className="px-4 py-4">
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openDetail(employee)}
                                    className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 transition hover:bg-slate-800"
                                  >
                                    <FiEye className="h-4 w-4" /> View
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => startEditEmployee(employee)}
                                    className="inline-flex items-center gap-2 rounded-full border border-orange-500 bg-orange-500/10 px-3 py-2 text-xs text-orange-300 transition hover:bg-orange-500/20"
                                  >
                                    <FiEdit2 className="h-4 w-4" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(employee)}
                                    className="inline-flex items-center gap-2 rounded-full border border-red-500 bg-red-500/10 px-3 py-2 text-xs text-red-300 transition hover:bg-red-500/20"
                                  >
                                    <FiTrash2 className="h-4 w-4" /> Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAssignAsset(employee)}
                                    className="inline-flex items-center gap-2 rounded-full border border-emerald-500 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300 transition hover:bg-emerald-500/20"
                                  >
                                    Assign Asset
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {excelRows.length > 0 && (
                    <div className="mt-10 rounded-3xl border border-slate-800 bg-slate-950/80 p-4 text-slate-300">
                      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 className="text-lg font-semibold text-white">Imported Excel rows matching {searchTerm}</h2>
                          <p className="text-sm text-slate-400">All imported Excel records for the same employee name are shown below.</p>
                        </div>
                        <div className="text-sm text-slate-400">{excelRows.length} record{excelRows.length !== 1 ? 's' : ''}</div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-800 text-left text-sm text-slate-300">
                          <thead>
                            <tr>
                              <th className="px-4 py-3 font-medium text-slate-400">Name</th>
                              <th className="px-4 py-3 font-medium text-slate-400">Employee ID</th>
                              <th className="px-4 py-3 font-medium text-slate-400">Email</th>
                              <th className="px-4 py-3 font-medium text-slate-400">Department</th>
                              <th className="px-4 py-3 font-medium text-slate-400">Position</th>
                              <th className="px-4 py-3 font-medium text-slate-400">Asset</th>
                              <th className="px-4 py-3 font-medium text-slate-400">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {excelRows.map((row) => {
                              const mapped = mapExcelRowToEmployee(row);
                              return (
                                <tr key={row._id} className="transition hover:bg-slate-900/70">
                                  <td className="px-4 py-4 font-semibold text-white">{mapped.fullName || '—'}</td>
                                  <td className="px-4 py-4">{mapped.employeeId || '—'}</td>
                                  <td className="px-4 py-4">{mapped.email || '—'}</td>
                                  <td className="px-4 py-4">{mapped.department || '—'}</td>
                                  <td className="px-4 py-4">{mapped.position || '—'}</td>
                                  <td className="px-4 py-4">{mapped.assignedAsset || '—'}</td>
                                  <td className="px-4 py-4">
                                    <div className="flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        onClick={() => viewExcelRow(row)}
                                        className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 transition hover:bg-slate-800"
                                      >
                                        <FiEye className="h-4 w-4" /> View
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => editExcelRow(row)}
                                        className="inline-flex items-center gap-2 rounded-full border border-orange-500 bg-orange-500/10 px-3 py-2 text-xs text-orange-300 transition hover:bg-orange-500/20"
                                      >
                                        <FiEdit2 className="h-4 w-4" /> Create
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => deleteExcelRow(row)}
                                        disabled={rowDeletingId === row._id}
                                        className="inline-flex items-center gap-2 rounded-full border border-red-500 bg-red-500/10 px-3 py-2 text-xs text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                                      >
                                        <FiTrash2 className="h-4 w-4" /> {rowDeletingId === row._id ? 'Deleting...' : 'Delete'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => assignExcelRowAsset(row)}
                                        className="inline-flex items-center gap-2 rounded-full border border-emerald-500 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300 transition hover:bg-emerald-500/20"
                                      >
                                        <FiCheckCircle className="h-4 w-4" /> Assign
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {recentlyCreated && (
          <div id="recently-created-card" className="mt-6 rounded-3xl border border-emerald-600/10 bg-emerald-900/10 p-4">
            <p className="text-sm text-emerald-300 font-medium">Recently created employee</p>
            <div className="mt-3 flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold text-white">{recentlyCreated.fullName}</p>
                <p className="text-sm text-slate-300">{recentlyCreated.employeeId} • {recentlyCreated.department || '—'}</p>
                <p className="mt-1 text-sm text-slate-400">{recentlyCreated.assignedAsset ? `Assigned: ${recentlyCreated.assignedAsset}` : 'No asset assigned'}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-emerald-200">Role: {recentlyCreated.role}</p>
                <p className="mt-1 text-xs text-slate-400">Username: {recentlyCreated.username}</p>
              </div>
            </div>
          </div>
        )}

        {(formVisible || editingEmployee) && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="employee-form-panel rounded-3xl border border-orange-500/10 bg-slate-950/95 p-6 shadow-xl shadow-orange-500/5"
          >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-white">
                {editingEmployee ? 'Edit Employee' : editedExcelRow ? 'Create Employee from Excel Record' : 'Add Employee'}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {editingEmployee
                  ? 'Update employee profile, asset assignment, and permissions.'
                  : editedExcelRow
                  ? 'Review and save the imported Excel record as an employee.'
                  : 'Capture new employee details and assign assets in one modern form.'}
              </p>
            </div>
            <button
              type="button"
              onClick={clearForm}
              className="rounded-full border border-slate-700 bg-black/50 px-4 py-2 text-sm text-slate-200 transition hover:border-orange-400 hover:text-white"
            >
              Reset
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-6">
            <div className="rounded-3xl border border-orange-500/10 bg-black/80 p-5">
              <h3 className="text-lg font-semibold text-orange-300">Personal Information</h3>
              <div className="mt-5 grid gap-4">
                <label className="grid gap-2 text-sm text-slate-300">
                  Employee ID
                  <input
                    {...register('employeeId', { required: 'Employee ID is required' })}
                    className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.employeeId ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                    placeholder="EMP-1234"
                  />
                  {errors.employeeId && <span className="text-xs text-red-400">{errors.employeeId.message}</span>}
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  Full Name
                  <input
                    {...register('fullName', { required: 'Full name is required' })}
                    className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.fullName ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                    placeholder="Ayesha Kamal"
                  />
                  {errors.fullName && <span className="text-xs text-red-400">{errors.fullName.message}</span>}
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm text-slate-300">
                    NIC Number
                    <input
                      {...register('nicNumber', { required: 'NIC number is required' })}
                      className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.nicNumber ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                      placeholder="123456789V"
                    />
                    {errors.nicNumber && <span className="text-xs text-red-400">{errors.nicNumber.message}</span>}
                  </label>

                  <label className="grid gap-2 text-sm text-slate-300">
                    Email
                    <input
                      type="email"
                      {...register('email', {
                        required: 'Email is required',
                        pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' },
                      })}
                      className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.email ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                      placeholder="ayesha@example.com"
                    />
                    {errors.email && <span className="text-xs text-red-400">{errors.email.message}</span>}
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm text-slate-300">
                    Phone Number
                    <input
                      {...register('phone', { required: 'Phone number is required' })}
                      className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.phone ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                      placeholder="071 123 4567"
                    />
                    {errors.phone && <span className="text-xs text-red-400">{errors.phone.message}</span>}
                  </label>

                  <label className="grid gap-2 text-sm text-slate-300">
                    Address
                    <input
                      {...register('address', { required: 'Address is required' })}
                      className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.address ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                      placeholder="No. 24, Galle Road, Colombo"
                    />
                    {errors.address && <span className="text-xs text-red-400">{errors.address.message}</span>}
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm text-slate-300">
                    Gender
                    <select
                      {...register('gender')}
                      className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                    >
                      {genderOptions.map((item) => (
                        <option key={item} value={item} className="bg-slate-950">
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="grid gap-2 text-sm text-slate-300">
                    Date of Birth
                    <input
                      type="date"
                      {...register('dateOfBirth', { required: 'Date of birth is required' })}
                      className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.dateOfBirth ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                    />
                    {errors.dateOfBirth && <span className="text-xs text-red-400">{errors.dateOfBirth.message}</span>}
                  </label>
                </div>

                <label className="grid gap-2 text-sm text-slate-300">
                  Employee Photo Upload
                  <input
                    type="file"
                    accept="image/*"
                    {...register('photo')}
                    className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400 file:mr-4 file:rounded-full file:border-0 file:bg-orange-500 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-3xl border border-orange-500/10 bg-black/80 p-5">
              <h3 className="text-lg font-semibold text-orange-300">Company Information</h3>
              <div className="mt-5 grid gap-4">
                <label className="grid gap-2 text-sm text-slate-300">
                  Company
                  <select
                    {...register('company', { required: 'Company is required' })}
                    className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.company ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                  >
                    <option value="" className="bg-slate-950">Select company</option>
                    {companies.map((company) => (
                      <option key={company} value={company} className="bg-slate-950">
                        {company}
                      </option>
                    ))}
                  </select>
                  {errors.company && <span className="text-xs text-red-400">{errors.company.message}</span>}
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  Division
                  <select
                    {...register('division', {
                      validate: (value) => {
                        if (selectedCompany) {
                          return value ? true : 'Division is required';
                        }
                        return true;
                      },
                    })}
                    disabled={!selectedCompany}
                    className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.division ? 'border-red-500' : 'border-slate-700 bg-black/80'} ${!selectedCompany ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <option value="" className="bg-slate-950">
                      {selectedCompany ? 'Select division' : 'Select a company first'}
                    </option>
                    {filteredDivisions.map((division) => (
                      <option key={division} value={division} className="bg-slate-950">
                        {division}
                      </option>
                    ))}
                  </select>
                  {errors.division && <span className="text-xs text-red-400">{errors.division.message}</span>}
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  Department
                  <input
                    {...register('department', { required: 'Department is required' })}
                    className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.department ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                    placeholder="IT"
                  />
                  {errors.department && <span className="text-xs text-red-400">{errors.department.message}</span>}
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  Job Role / Position
                  <input
                    {...register('position', { required: 'Position is required' })}
                    className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.position ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                    placeholder="Asset Coordinator"
                  />
                  {errors.position && <span className="text-xs text-red-400">{errors.position.message}</span>}
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  Branch Location
                  <input
                    {...register('branchLocation', { required: 'Branch location is required' })}
                    className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.branchLocation ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                    placeholder="Colombo Office"
                  />
                  {errors.branchLocation && <span className="text-xs text-red-400">{errors.branchLocation.message}</span>}
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm text-slate-300">
                    Join Date
                    <input
                      type="date"
                      {...register('joinDate', { required: 'Join date is required' })}
                      className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.joinDate ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                    />
                    {errors.joinDate && <span className="text-xs text-red-400">{errors.joinDate.message}</span>}
                  </label>

                  <label className="grid gap-2 text-sm text-slate-300">
                    Employment Type
                    <select
                      {...register('employmentType')}
                      className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                    >
                      {employmentTypes.map((type) => (
                        <option key={type} value={type} className="bg-slate-950">
                          {type}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>

            {(editingEmployee || editedExcelRow) && (
              <div className="rounded-3xl border border-orange-500/10 bg-black/80 p-5">
                <h3 className="text-lg font-semibold text-orange-300">Asset Assignment</h3>
                <div className="mt-5 grid gap-4">
                <label className="grid gap-2 text-sm text-slate-300">
                  Assigned Asset
                  <input
                    {...register('assignedAsset')}
                    className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                    placeholder="Laptop - Dell Latitude"
                  />
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  Asset Category
                  <input
                    {...register('assetCategory')}
                    className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                    placeholder="Laptop"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm text-slate-300">
                    Asset Issue Date
                    <input
                      type="date"
                      {...register('assetIssueDate')}
                      className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                    />
                  </label>

                  <label className="grid gap-2 text-sm text-slate-300">
                    Asset Return Date
                    <input
                      type="date"
                      {...register('assetReturnDate')}
                      className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                    />
                  </label>
                </div>

                <label className="grid gap-2 text-sm text-slate-300">
                  Asset Condition
                  <input
                    {...register('assetCondition')}
                    className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                    placeholder="New / Good / Fair"
                  />
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  Warranty Details
                  <textarea
                    rows="3"
                    {...register('warrantyDetails')}
                    className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                    placeholder="Warranty expires 2027"
                  />
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  Asset Status
                  <select
                    {...register('assetStatus')}
                    className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                  >
                    {assetStatusOptions.map((status) => (
                      <option key={status} value={status} className="bg-slate-950">
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            )}

            {(editingEmployee || editedExcelRow) && (
              <div className="rounded-3xl border border-orange-500/10 bg-black/80 p-5">
                <h3 className="text-lg font-semibold text-orange-300">Login & Permissions</h3>
                <div className="mt-5 grid gap-4">
                  <label className="grid gap-2 text-sm text-slate-300">
                  Username
                  <input
                    {...register('username', { required: 'Username is required' })}
                    className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.username ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                    placeholder="ayesha.kamal"
                  />
                  {errors.username && <span className="text-xs text-red-400">{errors.username.message}</span>}
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  Password
                  <input
                    type="password"
                    {...register('password', {
                      required: editingEmployee ? false : 'Password is required',
                      minLength: editingEmployee ? 0 : { value: 6, message: 'Password must be at least 6 characters' },
                    })}
                    className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.password ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                    placeholder={editingEmployee ? 'Leave empty to keep current password' : 'Enter a password'}
                  />
                  {errors.password && <span className="text-xs text-red-400">{errors.password.message}</span>}
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  Confirm Password
                  <input
                    type="password"
                    {...register('confirmPassword', {
                      validate: (value) => {
                        if (!editingEmployee && !value) return 'Please confirm password';
                        if ((value || passwordValue) && value !== passwordValue) return 'Passwords must match';
                        return true;
                      },
                    })}
                    className={`rounded-2xl border px-4 py-3 text-white outline-none transition focus:border-orange-400 ${errors.confirmPassword ? 'border-red-500' : 'border-slate-700 bg-black/80'}`}
                    placeholder={editingEmployee ? 'Confirm new password' : 'Confirm password'}
                  />
                  {errors.confirmPassword && <span className="text-xs text-red-400">{errors.confirmPassword.message}</span>}
                </label>

                <label className="grid gap-2 text-sm text-slate-300">
                  User Role
                  <select
                    {...register('role')}
                    className="rounded-2xl border border-slate-700 bg-black/80 px-4 py-3 text-white outline-none transition focus:border-orange-400"
                  >
                    {roleOptions.map((role) => (
                      <option key={role} value={role} className="bg-slate-950">
                        {role}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="submit"
                disabled={saving || isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-6 py-3 text-sm font-semibold text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {saving ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiCheckCircle className="h-4 w-4" />}
                {editingEmployee
                  ? 'Update Employee'
                  : editedExcelRow
                  ? 'Save Imported Employee'
                  : 'Create Employee'}
              </button>
              {(editingEmployee || editedExcelRow) && (
                <button
                  type="button"
                  onClick={clearForm}
                  className="rounded-2xl border border-slate-700 bg-slate-900/80 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-orange-400 hover:text-white"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </motion.div>
        )}
      </div>

      {detailEmployee && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 p-4">
          <div className="mx-auto max-w-3xl rounded-3xl border border-orange-500/20 bg-slate-950 p-6 shadow-2xl shadow-black/50">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-2xl font-semibold text-white">Employee Details</h3>
                <p className="mt-1 text-sm text-slate-400">Review employee profile, assigned asset, and permissions.</p>
              </div>
              <button
                type="button"
                onClick={closeDetail}
                className="rounded-full border border-slate-700 bg-black/70 px-4 py-2 text-sm text-slate-200 transition hover:bg-orange-500/20"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <div className="space-y-4 rounded-3xl border border-slate-800 bg-black/70 p-5">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 overflow-hidden rounded-3xl bg-slate-800">
                    {detailEmployee.photoUrl ? (
                      <img
                        src={detailEmployee.photoUrl}
                        alt={detailEmployee.fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-slate-500">No Image</div>
                    )}
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-white">{detailEmployee.fullName}</p>
                    <p className="text-sm text-slate-400">{detailEmployee.role}</p>
                  </div>
                </div>
                <p className="text-sm text-slate-300">{detailEmployee.address || 'No address provided'}</p>
              </div>

              <div className="grid gap-4 rounded-3xl border border-slate-800 bg-black/70 p-5">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Employee ID</p>
                  <p className="mt-2 text-sm text-white">{detailEmployee.employeeId}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Email</p>
                  <p className="mt-2 text-sm text-white">{detailEmployee.email}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Company</p>
                  <p className="mt-2 text-sm text-white">{detailEmployee.company || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Division</p>
                  <p className="mt-2 text-sm text-white">{detailEmployee.division || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Department</p>
                  <p className="mt-2 text-sm text-white">{detailEmployee.department || 'N/A'}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-slate-800 bg-black/70 p-5">
                <p className="text-sm font-semibold text-orange-300">Company Profile</p>
                <div className="mt-4 space-y-3 text-sm text-slate-300">
                  <p>
                    <span className="font-medium text-slate-100">Role:</span> {detailEmployee.position || '—'}
                  </p>
                  <p>
                    <span className="font-medium text-slate-100">Branch:</span> {detailEmployee.branchLocation || '—'}
                  </p>
                  <p>
                    <span className="font-medium text-slate-100">Join Date:</span> {detailEmployee.joinDate ? formatDate(detailEmployee.joinDate) : '—'}
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-800 bg-black/70 p-5">
                <p className="text-sm font-semibold text-orange-300">Asset Assignment</p>
                <div className="mt-4 space-y-3 text-sm text-slate-300">
                  <p>
                    <span className="font-medium text-slate-100">Asset:</span> {detailEmployee.assignedAsset || 'Unassigned'}
                  </p>
                  <p>
                    <span className="font-medium text-slate-100">Category:</span> {detailEmployee.assetCategory || '—'}
                  </p>
                  <p>
                    <span className="font-medium text-slate-100">Status:</span> {detailEmployee.assetStatus}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {detailExcelRow && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 p-4">
          <div className="mx-auto max-w-3xl rounded-3xl border border-orange-500/20 bg-slate-950 p-6 shadow-2xl shadow-black/50">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-2xl font-semibold text-white">Excel Record Details</h3>
                <p className="mt-1 text-sm text-slate-400">Review all imported Excel fields stored for this record.</p>
              </div>
              <button
                type="button"
                onClick={closeExcelRowDetail}
                className="rounded-full border border-slate-700 bg-black/70 px-4 py-2 text-sm text-slate-200 transition hover:bg-orange-500/20"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid gap-4">
              {Object.entries(detailExcelRow).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => (
                <div key={key} className="grid gap-2 rounded-3xl border border-slate-800 bg-black/70 p-4 text-sm text-slate-300">
                  <p className="font-medium text-slate-200">{key}</p>
                  <p>{value ?? '—'}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Employees;

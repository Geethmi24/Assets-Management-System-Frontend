import { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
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
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [assetSuggestions, setAssetSuggestions] = useState([]);
  const [assetSuggestionLoading, setAssetSuggestionLoading] = useState(false);
  const [showAssetSuggestions, setShowAssetSuggestions] = useState(false);
  const [currentAssignedEmployee, setCurrentAssignedEmployee] = useState(null);
  const [reassignmentPending, setReassignmentPending] = useState(false);
  const [employeeAssignments, setEmployeeAssignments] = useState([]);
  const [assignmentHistory, setAssignmentHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const assetIdTimeoutRef = useRef(null);
  const assetNameTimeoutRef = useRef(null);
  const employeeNameTimeoutRef = useRef(null);
  const lookupTimeoutRef = useRef(null);
  const assetSuggestionTimeoutRef = useRef(null);

  const fillAssetDetails = (assetData) => {
    setFormData((prev) => ({
      ...prev,
      assetId: assetData?.assetId || '',
      assetName: assetData?.assetName || '',
      assetCategory: assetData?.assetCategory || '',
      serialNumber: assetData?.serialNumber || '',
      model: assetData?.model || '',
      brand: assetData?.brand || '',
    }));
  };

  const getAssignedUserFromAsset = (asset) => {
    if (!asset) return '';
    return normalizeText(
      asset.currentUser ||
      asset.assignedEmployee?.fullName ||
      asset['User Name'] ||
      asset.userName ||
      asset.assignedEmployee?.name ||
      ''
    );
  };

  const handleAssignedAssetFound = async (asset) => {
    const assignedUser = getAssignedUserFromAsset(asset);
    const assignedEmployee = asset.assignedEmployee || {};

    if (!assignedUser) {
      return true;
    }

    const confirmed = window.confirm(
      `Asset ${String(asset.mpitNumber || asset.assetId || asset.tagId || 'unknown')} is currently assigned to ${assignedUser}.\n` +
      `Employee ID: ${assignedEmployee.employeeId || 'N/A'}\n` +
      'Do you want to change this assignment?'
    );

    if (!confirmed) {
      return false;
    }

    const previousEmployee = {
      employeeId: assignedEmployee.employeeId || '',
      employeeName: assignedEmployee.fullName || assignedUser,
      company: assignedEmployee.company || '',
      division: assignedEmployee.division || '',
      department: assignedEmployee.department || '',
      email: assignedEmployee.email || '',
      contactNumber: assignedEmployee.phone || assignedEmployee.contactNumber || '',
    };

    setCurrentAssignedEmployee(previousEmployee);
    setReassignmentPending(true);
    setFormData((prev) => ({
      ...prev,
      ...previousEmployee,
      assetId: asset.mpitNumber || asset.assetId || asset.tagId || prev.assetId,
      assetName: asset.name || asset.itemInfo || prev.assetName,
      assetCategory: asset.category || prev.assetCategory,
      serialNumber: asset.serialNumber || prev.serialNumber,
      model: asset.model || prev.model,
      brand: asset.brand || prev.brand,
    }));

    toast.info('Loaded the currently assigned employee and device details. Update the employee to assign a new user.');
    return true;
  };

  const fetchEmployeeDetailsByName = async (employeeName) => {
    const trimmedName = normalizeText(employeeName);
    if (!trimmedName) return;

    try {
      const response = await api.get('/employees', { params: { search: trimmedName } });
      const employees = Array.isArray(response.data) ? response.data : [];
      const exactMatch = employees.find((emp) => normalizeText(emp.fullName).toLowerCase() === trimmedName.toLowerCase()) || employees[0];
      if (!exactMatch) return;

      setFormData((prev) => ({
        ...prev,
        employeeId: exactMatch.employeeId || prev.employeeId,
        employeeName: exactMatch.fullName || prev.employeeName,
        company: exactMatch.company || prev.company,
        division: exactMatch.division || prev.division,
        department: exactMatch.department || prev.department,
        email: exactMatch.email || prev.email,
        contactNumber: exactMatch.phone || prev.contactNumber,
      }));
    } catch (error) {
      console.error('Failed to fetch employee details by name:', error);
    }
  };

  const loadAssignmentHistory = async (assetValue) => {
    const trimmedAsset = normalizeText(assetValue);
    if (!trimmedAsset) {
      setAssignmentHistory([]);
      return;
    }

    setHistoryLoading(true);
    try {
      const response = await api.get('/assets/assignments');
      const records = Array.isArray(response.data) ? response.data : [];
      const matched = records
        .filter((record) => {
          const asset = record?.asset || {};
          const candidateValues = [asset.assetId, asset.serialNumber, asset.name, asset.model, asset.brand];
          return candidateValues.some((value) => normalizeText(value).toLowerCase().includes(trimmedAsset.toLowerCase()));
        })
        .sort((a, b) => new Date(b.assignment?.assignedDate || b.createdAt || 0) - new Date(a.assignment?.assignedDate || a.createdAt || 0));

      setAssignmentHistory(matched);
    } catch (error) {
      console.error('Failed to load assignment history:', error);
      setAssignmentHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const fetchEmployeeAssignments = async (employeeName, employeeId = '') => {
    const trimmedName = normalizeText(employeeName);
    if (!trimmedName) {
      setEmployeeAssignments([]);
      return [];
    }

    try {
      const response = await api.get('/assets', { params: { search: trimmedName } });
      const assets = Array.isArray(response.data) ? response.data : [];
      const normalizedTarget = trimmedName.toLowerCase();
      const assignedAssets = assets.filter((asset) => {
        const currentUser = normalizeText(asset.currentUser || asset.assignedEmployee?.fullName || '');
        const assignedName = normalizeText(asset.assignedEmployee?.fullName || '');
        const assetEmployeeId = normalizeText(asset.assignedEmployee?.employeeId || '');
        return Boolean(currentUser) && (
          currentUser.toLowerCase() === normalizedTarget ||
          assignedName.toLowerCase() === normalizedTarget ||
          (employeeId && assetEmployeeId.toLowerCase() === employeeId.toLowerCase())
        );
      });

      const mappedAssignments = assignedAssets.map((asset) => ({
        id: asset._id,
        assetId: asset.mpitNumber || asset.assetId || '',
        assetName: asset.name || asset.itemInfo || '',
        serialNumber: asset.serialNumber || '',
        model: asset.model || '',
        brand: asset.brand || '',
        department: asset.department || '',
        currentUser: asset.currentUser || asset.assignedEmployee?.fullName || '',
      }));

      setEmployeeAssignments(mappedAssignments);
      return mappedAssignments;
    } catch (error) {
      console.error('Failed to load employee assignments:', error);
      setEmployeeAssignments([]);
      return [];
    }
  };

  const handleAssignmentLookupSelect = async (item) => {
    if (item?.isAssigned && item?.currentUser) {
      const confirmed = window.confirm(`This device is currently assigned to ${item.currentUser}. Do you want to change the assignment?`);
      if (!confirmed) {
        return;
      }
    }

    fillAssetDetails({
      assetId: item?.assetId || '',
      assetName: item?.assetName || '',
      assetCategory: item?.assetCategory || '',
      serialNumber: item?.serialNumber || '',
      model: item?.model || '',
      brand: item?.brand || '',
    });

    if (item?.assetId) {
      loadAssignmentHistory(item.assetId);
    }

    if (item?.type === 'employee') {
      setFormData((prev) => ({
        ...prev,
        employeeId: item.employeeId || prev.employeeId,
        employeeName: item.employeeName || prev.employeeName,
        company: item.company || prev.company,
        division: item.division || prev.division,
        department: item.department || prev.department,
        email: item.email || prev.email,
        contactNumber: item.contactNumber || prev.contactNumber,
      }));
      await fetchEmployeeAssignments(item.employeeName, item.employeeId);
      toast.success('Loaded the employee profile and current assignment list.');
      return;
    }

    if (item?.currentUser) {
      setFormData((prev) => ({
        ...prev,
        employeeName: prev.employeeName || item.currentUser,
      }));
      await fetchExcelEmployeeDetails(item.currentUser);
      await fetchEmployeeAssignments(item.currentUser);
    }

    toast.success(item?.isAssigned ? `Loaded ${item.assetId || item.assetName || 'the device'} for reassignment.` : 'Loaded the device for assignment.');
  };

  const buildSuggestionItem = (item, sourceLabel) => {
    const currentUser = normalizeText(item.currentUser || item.assignedEmployee?.fullName || item['User Name'] || item.username || '');
    return {
      id: item._id || `${item.mpitNumber || item.assetId || item.serialNumber || 'asset'}-${sourceLabel}`,
      assetId: String(item.mpitNumber || item.assetId || item.tagId || '').trim(),
      assetName: String(item.name || item.itemInfo || item.assetName || '').trim(),
      assetCategory: String(item.category || '').trim(),
      serialNumber: String(item.serialNumber || '').trim(),
      model: String(item.model || '').trim(),
      brand: String(item.brand || '').trim(),
      currentUser,
      isAssigned: Boolean(currentUser),
      sourceLabel,
      raw: item,
    };
  };

  const fetchAssetSuggestions = async (term) => {
    const trimmedTerm = normalizeText(term);
    if (!trimmedTerm) {
      setAssetSuggestions([]);
      setShowAssetSuggestions(false);
      return;
    }

    setAssetSuggestionLoading(true);
    try {
      const response = await api.get('/assets/search-combined', { params: { search: trimmedTerm } });
      const assets = Array.isArray(response.data?.assets) ? response.data.assets : [];
      const excelDevices = Array.isArray(response.data?.excelDevices) ? response.data.excelDevices : [];

      const suggestions = [
        ...assets.map((asset) => buildSuggestionItem(asset, 'Persisted asset')),
        ...excelDevices.map((device) => buildSuggestionItem(device, 'Excel import')),
      ]
        .filter((item) => {
          const lowercase = trimmedTerm.toLowerCase();
          return (
            item.assetId.toLowerCase().includes(lowercase) ||
            item.assetName.toLowerCase().includes(lowercase) ||
            item.serialNumber.toLowerCase().includes(lowercase)
          );
        })
        .slice(0, 15);

      setAssetSuggestions(suggestions);
      setShowAssetSuggestions(Boolean(suggestions.length));
    } catch (error) {
      console.error('Failed to load asset suggestions:', error);
      setAssetSuggestions([]);
      setShowAssetSuggestions(false);
    } finally {
      setAssetSuggestionLoading(false);
    }
  };

  const handleSelectAssetSuggestion = async (suggestion) => {
    setFormData((prev) => ({
      ...prev,
      assetId: suggestion.assetId,
      assetName: suggestion.assetName,
      assetCategory: suggestion.assetCategory,
      serialNumber: suggestion.serialNumber,
      model: suggestion.model,
      brand: suggestion.brand,
    }));
    setShowAssetSuggestions(false);
    setAssetSuggestions([]);

    setCurrentAssignedEmployee(null);
    setReassignmentPending(false);

    if (suggestion.raw && suggestion.isAssigned) {
      const shouldContinue = await handleAssignedAssetFound(suggestion.raw);
      if (!shouldContinue) {
        return;
      }
    }

    if (suggestion.assetId) {
      loadAssignmentHistory(suggestion.assetId);
    }

    if (suggestion.isAssigned) {
      toast.info('This device is already assigned. You can reassign it if needed.');
    } else {
      toast.success('Unassigned device selected. You can assign it now.');
    }
  };

  const fetchAssignmentLookup = async (term) => {
    const trimmedTerm = normalizeText(term);
    if (!trimmedTerm) {
      setSearchResults([]);
      return;
    }

    setSearchLoading(true);
    try {
      const [assetsResponse, employeesResponse] = await Promise.allSettled([
        api.get('/assets/search-combined', { params: { search: trimmedTerm } }),
        api.get('/employees', { params: { search: trimmedTerm } }),
      ]);

      const assetResults = [];
      if (assetsResponse.status === 'fulfilled') {
        const assets = Array.isArray(assetsResponse.value?.data?.assets) ? assetsResponse.value.data.assets : [];
        const excelDevices = Array.isArray(assetsResponse.value?.data?.excelDevices) ? assetsResponse.value.data.excelDevices : [];

        assets.forEach((asset) => {
          const currentUser = normalizeText(asset.currentUser || asset.assignedEmployee?.fullName || '');
          assetResults.push({
            id: asset._id || `${asset.mpitNumber || asset.serialNumber || 'asset'}-asset`,
            type: 'device',
            source: 'asset',
            assetId: asset.mpitNumber || asset.assetId || '',
            assetName: asset.name || asset.itemInfo || '',
            assetCategory: asset.category || '',
            serialNumber: asset.serialNumber || '',
            model: asset.model || '',
            brand: asset.brand || '',
            currentUser,
            department: asset.department || asset.assignedEmployee?.department || '',
            isAssigned: Boolean(currentUser),
            sourceLabel: 'Asset record',
          });
        });

        excelDevices.forEach((device) => {
          const currentUser = normalizeText(device.currentUser || device['User Name'] || device.username || '');
          assetResults.push({
            id: device._id || `${device.mpitNumber || device.serialNumber || 'device'}-excel`,
            type: 'device',
            source: 'excel',
            assetId: device.mpitNumber || device.assetId || '',
            assetName: device.itemInfo || device.name || device.assetName || '',
            assetCategory: device.category || '',
            serialNumber: device.serialNumber || '',
            model: device.model || '',
            brand: device.brand || '',
            currentUser,
            department: device.department || '',
            isAssigned: Boolean(currentUser),
            sourceLabel: 'Excel import',
          });
        });
      }

      const employeeResults = [];
      if (employeesResponse.status === 'fulfilled') {
        const employees = Array.isArray(employeesResponse.value?.data) ? employeesResponse.value.data : [];
        employees.forEach((employee) => {
          employeeResults.push({
            id: employee._id || `${employee.employeeId || employee.fullName || 'employee'}-employee`,
            type: 'employee',
            employeeId: employee.employeeId || '',
            employeeName: employee.fullName || employee.username || '',
            company: employee.company || '',
            division: employee.division || '',
            department: employee.department || '',
            email: employee.email || '',
            contactNumber: employee.phone || '',
            sourceLabel: 'Recently added employee',
            isAssigned: Boolean(employee.assignedAsset),
          });
        });
      }

      const groups = [];
      if (employeeResults.length > 0) {
        groups.push({ label: 'Matching employees', items: employeeResults });
      }
      if (assetResults.length > 0) {
        groups.push({ label: 'Matching devices', items: assetResults });
      }

      setSearchResults(groups);
    } catch (error) {
      console.error('Assignment lookup failed:', error);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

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

      await fetchEmployeeAssignments(trimmedName);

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

      await fetchEmployeeAssignments(normalizedName, id);
    } catch (error) {
      console.error('Failed to fetch employee by id:', error);
    } finally {
      setSearchingEmployee(false);
    }
  };

  useEffect(() => {
    if (lookupTimeoutRef.current) {
      clearTimeout(lookupTimeoutRef.current);
    }

    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }

    lookupTimeoutRef.current = setTimeout(() => {
      fetchAssignmentLookup(searchTerm);
    }, 400);

    return () => {
      if (lookupTimeoutRef.current) {
        clearTimeout(lookupTimeoutRef.current);
      }
    };
  }, [searchTerm]);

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

  const fetchAssetDetails = async (value, field = 'assetId') => {
    const trimmedValue = String(value || '').trim();
    if (!trimmedValue) {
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
      const exactSearch = trimmedValue.toLowerCase();
      const searchByAssetId = field === 'assetId';
      const looksLikeExactAssetId = (value) => {
        const normalized = String(value || '').trim();
        return (
          /^[0-9a-fA-F]{24}$/.test(normalized) ||
          /^mpit-\d+$/i.test(normalized) ||
          /^[A-Za-z0-9]+-\d+$/.test(normalized)
        );
      };
      const tryExactLookup = searchByAssetId && looksLikeExactAssetId(trimmedValue);

      // Only call exact asset route for full asset identifiers, not partial typing.
      if (tryExactLookup) {
        try {
          const resp = await api.get(`/assets/${encodeURIComponent(trimmedValue)}`);
          const a = resp.data;
          if (a) {
            const assignedUser = getAssignedUserFromAsset(a);
            if (assignedUser) {
              const shouldContinue = await handleAssignedAssetFound(a);
              if (!shouldContinue) return;
            }
            const assetData = {
              assetId: a.mpitNumber || '',
              assetName: a.name || '',
              assetCategory: a.category || '',
              serialNumber: a.serialNumber || '',
              model: a.model || '',
              brand: a.brand || '',
            };
            setFormData((prev) => ({
              ...prev,
              ...assetData,
            }));
            return;
          }
        } catch (err) {
          // ignore and fallback to combined search
        }
      }

      // Search both persisted assets and imported excel devices
      const combined = await api.get('/assets/search-combined', { params: { search: trimmedValue } });
      const foundAssets = (combined.data && combined.data.assets) || [];
      const foundExcel = (combined.data && combined.data.excelDevices) || [];

      const exactAsset = foundAssets.find((asset) => {
        if (searchByAssetId) {
          return String(asset.mpitNumber || '').trim().toLowerCase() === exactSearch;
        }
        return (
          String(asset.mpitNumber || '').trim().toLowerCase() === exactSearch ||
          String(asset.name || '').trim().toLowerCase() === exactSearch
        );
      });
      const exactExcel = foundExcel.find((device) => {
        if (searchByAssetId) {
          return String(device.mpitNumber || '').trim().toLowerCase() === exactSearch;
        }
        return (
          String(device.mpitNumber || '').trim().toLowerCase() === exactSearch ||
          String(device.itemInfo || '').trim().toLowerCase() === exactSearch
        );
      });

      const populateAsset = (asset) => {
        const assetData = {
          assetId: asset.mpitNumber || '',
          assetName: asset.name || asset.itemInfo || '',
          assetCategory: asset.category || '',
          serialNumber: asset.serialNumber || '',
          model: asset.model || '',
          brand: asset.brand || '',
        };
        setFormData((prev) => ({
          ...prev,
          ...assetData,
        }));
      };

      if (exactAsset) {
        const assignedUser = getAssignedUserFromAsset(exactAsset);
        if (assignedUser) {
          const shouldContinue = await handleAssignedAssetFound(exactAsset);
          if (!shouldContinue) return;
        }
        populateAsset(exactAsset);
      } else if (exactExcel) {
        const assignedUser = getAssignedUserFromAsset(exactExcel);
        if (assignedUser) {
          const shouldContinue = await handleAssignedAssetFound(exactExcel);
          if (!shouldContinue) return;
        }
        populateAsset(exactExcel);
      } else if (!searchByAssetId && foundAssets.length > 0) {
        const asset = foundAssets[0];
        const assignedUser = getAssignedUserFromAsset(asset);
        if (assignedUser) {
          const shouldContinue = await handleAssignedAssetFound(asset);
          if (!shouldContinue) return;
        }
        populateAsset(asset);
      } else if (!searchByAssetId && foundExcel.length > 0) {
        const device = foundExcel[0];
        const assignedUser = getAssignedUserFromAsset(device);
        if (assignedUser) {
          const shouldContinue = await handleAssignedAssetFound(device);
          if (!shouldContinue) return;
        }
        populateAsset(device);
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

    if (name === 'assetId' || name === 'assetName') {
      const timeoutRef = name === 'assetId' ? assetIdTimeoutRef : assetNameTimeoutRef;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      if (assetSuggestionTimeoutRef.current) {
        clearTimeout(assetSuggestionTimeoutRef.current);
      }

      if (value.trim()) {
        timeoutRef.current = setTimeout(() => {
          fetchAssetDetails(value, name);
          loadAssignmentHistory(value);
        }, 500); // Debounce: wait 500ms after user stops typing

        if (name === 'assetId') {
          assetSuggestionTimeoutRef.current = setTimeout(() => {
            fetchAssetSuggestions(value);
          }, 300);
        }
      } else {
        setFormData((prev) => ({
          ...prev,
          assetName: '',
          assetCategory: '',
          serialNumber: '',
          model: '',
          brand: '',
        }));
        setAssetSuggestions([]);
        setShowAssetSuggestions(false);
      }
    }

    if (name === 'employeeName') {
      if (employeeNameTimeoutRef.current) {
        clearTimeout(employeeNameTimeoutRef.current);
      }

      if (value.trim()) {
        employeeNameTimeoutRef.current = setTimeout(() => {
          fetchEmployeeDetailsByName(value);
          fetchEmployeeAssignments(value);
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

    const currentAssignmentOwner = assignmentHistory[0]?.employee?.fullName;
    const previousAssignmentExists = assignmentHistory.length > 0 && currentAssignmentOwner && currentAssignmentOwner.toLowerCase() !== normalizeText(formData.employeeName).toLowerCase();
    if (previousAssignmentExists) {
      const confirmed = window.confirm(`This device was previously assigned to ${currentAssignmentOwner}. Reassign it to ${formData.employeeName}?`);
      if (!confirmed) {
        return;
      }
    }

    setLoading(true);

    try {
      const response = await api.post('/assets/assign', formData);
      setSuccessMessage(response.data?.message || 'Assignment created successfully.');
      toast.success(`Device ${formData.assetId || formData.assetName} assigned to ${formData.employeeName}.`);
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

      <section className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 shadow-lg shadow-slate-950/20">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h3 className="text-xl font-semibold text-slate-100">Find existing assignments</h3>
            <p className="mt-1 text-sm text-slate-400">Search by employee name, device name, or asset ID. If a username is present, the device is already assigned.</p>
          </div>
          <label className="w-full md:max-w-md">
            <span className="mb-2 block text-sm text-slate-300">Search</span>
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="e.g. John Doe, Laptop, MPIT-001"
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
            />
          </label>
        </div>

        {searchLoading ? (
          <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-950/70 p-4 text-sm text-slate-400">Checking assignment records...</div>
        ) : searchTerm.trim() && searchResults.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-950/70 p-4 text-sm text-slate-400">No matching assigned or unassigned devices found.</div>
        ) : (
          <div className="mt-4 space-y-4">
            {searchResults.map((group) => (
              <div key={group.label} className="rounded-2xl border border-slate-700/70 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-slate-100">{group.label === 'Unassigned' ? 'Unassigned' : group.label}</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${group.label === 'Unassigned' ? 'bg-slate-700/70 text-slate-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                    {group.label === 'Unassigned' ? 'Not assigned' : 'Assigned'}
                  </span>
                </div>
                <div className="mt-3 space-y-3">
                  {group.items.map((item) => (
                    <div key={`${item.id}-${item.assetId}`} className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3">
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div>
                          <p className="font-medium text-slate-100">{item.assetName || item.assetId || 'Unnamed device'}</p>
                          <p className="mt-1 text-sm text-slate-400">Asset ID: {item.assetId || '—'}</p>
                          <p className="text-sm text-slate-400">Source: {item.sourceLabel}</p>
                          {item.currentUser ? <p className="text-sm text-slate-400">Assigned to: {item.currentUser}</p> : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAssignmentLookupSelect(item)}
                          className="rounded-full border border-primary-accent/40 px-3 py-2 text-sm font-medium text-primary-accent transition hover:bg-primary-accent/10"
                        >
                          {item.isAssigned ? 'Reassign this device' : 'Assign this device'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {(employeeAssignments.length > 0 || assignmentHistory.length > 0) && (
        <section className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 shadow-lg shadow-slate-950/20">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-xl font-semibold text-slate-100">Assignment history</h3>
              <p className="mt-1 text-sm text-slate-400">Current and previous employee assignments are shown below for context before reassigning.</p>
            </div>
          </div>

          {employeeAssignments.length > 0 && (
            <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-950/70 p-4">
              <p className="text-sm font-semibold text-slate-100">Assigned devices for {formData.employeeName || 'the selected employee'}</p>
              <div className="mt-3 space-y-2">
                {employeeAssignments.map((device) => (
                  <div key={device.id} className="rounded-2xl border border-slate-700 bg-slate-900/60 p-3 text-sm text-slate-300">
                    <p className="font-medium text-slate-100">{device.assetName || device.assetId || 'Unnamed device'}</p>
                    <p className="mt-1 text-slate-400">Asset ID: {device.assetId || '—'} • Serial: {device.serialNumber || '—'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {assignmentHistory.length > 0 && (
            <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-950/70 p-4">
              <p className="text-sm font-semibold text-slate-100">Previous assignment records</p>
              <div className="mt-3 space-y-2">
                {assignmentHistory.slice(0, 5).map((record) => (
                  <div key={record._id} className="rounded-2xl border border-slate-700 bg-slate-900/60 p-3 text-sm text-slate-300">
                    <p className="font-medium text-slate-100">{record.previousEmployee?.fullName || record.currentEmployee?.fullName || 'Unknown employee'} → {record.currentEmployee?.fullName || record.employee?.fullName || 'Unknown employee'} • {record.asset?.name || record.asset?.assetId || 'Unknown asset'}</p>
                    <p className="mt-1 text-slate-400">Assigned: {record.assignment?.assignedDate ? new Date(record.assignment.assignedDate).toLocaleDateString() : '—'} • Status: {record.assignment?.status || '—'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {historyLoading && <div className="mt-3 text-sm text-slate-400">Loading assignment history…</div>}
        </section>
      )}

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
          {reassignmentPending && currentAssignedEmployee && (
            <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
              <div className="mb-2 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Current assigned employee</p>
                  <p className="mt-1 text-slate-300">This asset is currently assigned to the employee below. Change the employee name to reassign to someone new.</p>
                </div>
                <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-amber-100">Reassignment pending</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Employee</p>
                  <p className="mt-1 font-medium text-slate-100">{currentAssignedEmployee.employeeName || 'Unknown'}</p>
                  <p className="text-slate-400">{currentAssignedEmployee.employeeId || 'No employee ID'}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Department</p>
                  <p className="mt-1 font-medium text-slate-100">{currentAssignedEmployee.department || 'Unknown'}</p>
                  <p className="text-slate-400">{currentAssignedEmployee.company || ''} {currentAssignedEmployee.division ? `• ${currentAssignedEmployee.division}` : ''}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Contact</p>
                  <p className="mt-1 text-slate-100">{currentAssignedEmployee.email || 'No email provided'}</p>
                  <p className="text-slate-400">{currentAssignedEmployee.contactNumber || 'No phone provided'}</p>
                </div>
              </div>
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm text-slate-300">
              Employee ID*
              <input
                name="employeeId"
                value={formData.employeeId}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="EMP-12345"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Employee Name*
              <input
                name="employeeName"
                value={formData.employeeName}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
                  placeholder="MPIT-001"
                />
                {fetchingAsset && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-500 border-t-primary-accent"></div>
                  </div>
                )}
                {showAssetSuggestions && assetSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 z-20 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 p-2 shadow-xl shadow-black/40">
                    <div className="mb-2 flex items-center justify-between gap-2 px-2 text-xs uppercase tracking-[0.18em] text-slate-400">
                      <span>Matching devices</span>
                      {assetSuggestionLoading ? <span>Searching…</span> : <span>{assetSuggestions.length} result{assetSuggestions.length === 1 ? '' : 's'}</span>}
                    </div>
                    <div className="space-y-1">
                      {assetSuggestions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectAssetSuggestion(item)}
                          className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-3 text-left text-sm text-slate-100 transition hover:border-primary-accent/70 hover:bg-slate-800"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-100">{item.assetId || item.assetName || 'Unknown device'}</span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.isAssigned ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                              {item.isAssigned ? 'Assigned' : 'Unassigned'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">{item.assetName || item.model || 'No device name'} • {item.sourceLabel}</p>
                        </button>
                      ))}
                    </div>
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
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Laptop"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Asset Category*
              <input
                name="assetCategory"
                value={formData.assetCategory}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Electronics"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Serial Number*
              <input
                name="serialNumber"
                value={formData.serialNumber}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="SN-123456"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Model*
              <input
                name="model"
                value={formData.model}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="ThinkPad X1"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Brand*
              <input
                name="brand"
                value={formData.brand}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Return Date
              <input
                type="date"
                name="returnDate"
                value={formData.returnDate}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Assigned By*
              <input
                name="assignedBy"
                value={formData.assignedBy}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Admin Name"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Status*
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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
                className="min-h-[120px] rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Head Office"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Room
              <input
                name="room"
                value={formData.room}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
                placeholder="Room 308"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Floor
              <input
                name="floor"
                value={formData.floor}
                onChange={handleChange}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-primary-accent"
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

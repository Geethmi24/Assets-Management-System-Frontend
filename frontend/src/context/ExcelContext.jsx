import { createContext, useContext, useMemo, useState } from 'react';
import { read, utils } from 'xlsx';
import api from '../services/api';

const ExcelContext = createContext(null);

const allowedExcelColumns = [
  'MPIT-NO',
  'S/R NO',
  'DATE',
  'USER NAME',
  'LAP',
  'PC',
  'LAP/PC',
  'TAB',
  'PRINTER',
  'PHOTO COPY MACHINE',
  'OTHER',
  'POWER ADAPTER',
  'MONITOR',
  'PROCESSOR',
  'HDD',
  'SSD/M.2',
  'RAM',
  'KEY BOARD',
  'MOUSE',
  'KEY BOARD MOUSE',
  'OS',
  'UPS',
  'MODEL',
  'UPS MODEL',
  'S/N OR C/T',
  'WARRENTY',
  'LOCATION',
  'BILL',
  'DATE EXPIRE DATE',
  'BILL COMPANY',
  'WARRENTTY COMPANY',
  'PRICE',
  'BRAND NEW'
];

const deviceColumns = [
  'LAP',
  'PC',
  'LAP/PC',
  'TAB',
  'PRINTER',
  'PHOTO COPY MACHINE',
  'OTHER',
  'POWER ADAPTER',
  'MONITOR',
  'PROCESSOR',
  'HDD',
  'SSD/M.2',
  'RAM',
  'KEY BOARD',
  'MOUSE',
  'KEY BOARD MOUSE',
  'OS',
  'UPS',
  'MODEL',
  'UPS MODEL'
];

const headerAlias = {
  'MPIT NO': 'MPIT-NO',
  'MPITNO': 'MPIT-NO',
  'SR NO': 'S/R NO',
  'SERIAL NO': 'S/R NO',
  'SN OR CT': 'S/N OR C/T',
  'S N OR C T': 'S/N OR C/T',
  'PHOTO COPY MACHINE': 'PHOTO COPY MACHINE',
  'DATE EXPIRE': 'DATE EXPIRE DATE',
  'EXPIRE DATE': 'DATE EXPIRE DATE',
  'EXPIRY DATE': 'DATE EXPIRE DATE',
  'EXPIRY': 'DATE EXPIRE DATE',
  'EXPIRE': 'DATE EXPIRE DATE',
  'WARRANTY': 'WARRENTY',
  'WARRANTY COMPANY': 'WARRENTTY COMPANY',
  'KEYBOARD': 'KEY BOARD',
  'KEYBOARD MOUSE': 'KEY BOARD MOUSE',
  'MOUSE': 'MOUSE',
  'WORKING STATUS': 'BRAND NEW',
  'WORKING STATUS BRAND NEW': 'BRAND NEW',
  'BRAND NEW': 'BRAND NEW',
  'USER NAME': 'USER NAME',
  'DATE': 'DATE',
  'BILL COMPANY': 'BILL COMPANY',
  'BILL': 'BILL',
  'PC': 'PC',
  'LAP': 'LAP',
  'UPS': 'UPS',
  'MODEL': 'MODEL'
};

const normalizeHeader = (header) =>
  String(header || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .replace(/[\W_]+/g, ' ')
    .trim();

const workingKeywords = ['working', 'active', 'good', 'running'];
const nonWorkingKeywords = ['not working', 'inactive', 'damaged', 'repair', 'broken', 'faulty'];

const computeExcelAssetStats = (rows) => {
  let workingAssets = 0;
  let nonWorkingAssets = 0;

  rows.forEach((row) => {
    const statusValue = String(row['BRAND NEW'] || row['WORKING STATUS BRAND NEW'] || row['WARRENTY'] || Object.values(row).find((cell) => String(cell)?.trim() !== '') || '')
      .trim()
      .toLowerCase();

    if (!statusValue) return;
    if (nonWorkingKeywords.some((keyword) => statusValue.includes(keyword))) {
      nonWorkingAssets += 1;
    } else if (workingKeywords.some((keyword) => statusValue.includes(keyword))) {
      workingAssets += 1;
    }
  });

  return {
    totalAssets: rows.length,
    workingAssets,
    nonWorkingAssets,
  };
};

const mapHeaderToCanonical = (header) => {
  const normalized = normalizeHeader(header);
  if (!normalized) return null;
  if (headerAlias[normalized]) return headerAlias[normalized];
  const exact = allowedExcelColumns.find((allowed) => normalizeHeader(allowed) === normalized);
  if (exact) return exact;
  if (normalized === 'PC') return 'PC';
  if (normalized === 'LAP') return 'LAP';
  if (normalized.includes('MPIT')) return 'MPIT-NO';
  if (normalized.includes('SR NO') || normalized.includes('S R NO') || normalized.includes('SERIAL')) return 'S/R NO';
  if (normalized.includes('USER') && normalized.includes('NAME')) return 'USER NAME';
  if (normalized.includes('PHOTO') && normalized.includes('COPY')) return 'PHOTO COPY MACHINE';
  if (normalized.includes('KEY') && normalized.includes('MOUSE')) return 'KEY BOARD';
  if (normalized.includes('WARRANT') && normalized.includes('COMPANY')) return 'WARRENTTY COMPANY';
  if (normalized.includes('WARRANT')) return 'WARRENTY';
  if (normalized.includes('UPS') && normalized.includes('MODEL')) return 'UPS MODEL';
  if (normalized.includes('DATE') && normalized.includes('EXPIRE')) return 'DATE EXPIRE DATE';
  if (normalized.includes('S N') || normalized.includes('S/N') || normalized.includes('C T')) return 'S/N OR C/T';
  return null;
};

const getVisibleColumns = (headers, rows) => {
  const canonicalMap = {};

  headers.forEach((header) => {
    const canonical = mapHeaderToCanonical(header);
    if (canonical) canonicalMap[canonical] = canonicalMap[canonical] || header;
  });

  return Object.keys(canonicalMap).filter((canonical) =>
    allowedExcelColumns.includes(canonical) &&
    rows.some((row) => String(row[canonicalMap[canonical]] ?? '').trim() !== '')
  );
};

const filterEmptyRows = (rows, headers) =>
  rows.filter((row) => headers.some((header) => String(row[header] ?? '').trim() !== ''));

const getBrandNewStatusFromRow = (row) =>
  String(row['BRAND NEW'] ?? row['WARRENTY'] ?? '').trim();

const getDeviceOptions = (headers) => [
  'All devices',
  ...deviceColumns.filter((col) => headers.includes(col))
];

const searchHeaders = ['MPIT-NO', 'S/R NO', 'USER NAME'];

export const ExcelProvider = ({ children }) => {
  const [excelFile, setExcelFile] = useState(null);
  const [excelFileName, setExcelFileName] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [parsedHeaders, setParsedHeaders] = useState([]);
  const [previewSearch, setPreviewSearch] = useState('');
  const [selectedDeviceFilter, setSelectedDeviceFilter] = useState('');
  const [selectedBrandNew, setSelectedBrandNew] = useState('All statuses');
  const [selectedRow, setSelectedRow] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadSummary, setUploadSummary] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [excelAssetStats, setExcelAssetStats] = useState({
    totalAssets: 0,
    workingAssets: 0,
    nonWorkingAssets: 0,
  });
  const [uploaded, setUploaded] = useState(false);

  const handleExcelFileChange = (event) => {
    setUploadError('');
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) {
      setExcelFile(null);
      setExcelFileName('');
      return;
    }

    const validExtension = /\.(xlsx|xls)$/i;
    if (!validExtension.test(selectedFile.name)) {
      setUploadError('Please select a valid .xlsx or .xls file.');
      setExcelFile(null);
      setExcelFileName('');
      return;
    }

    setExcelFile(selectedFile);
    setExcelFileName(selectedFile.name);
    setUploaded(false);
  };

  const parseExcelFile = async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = read(arrayBuffer, { type: 'array' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawRows = utils.sheet_to_json(worksheet, {
      defval: '',
      blankrows: false,
      cellDates: true,
      raw: false,
      dateNF: 'yyyy-mm-dd',
    });

    const rawHeaders = rawRows.length ? Object.keys(rawRows[0]) : [];
    const visibleHeaders = getVisibleColumns(rawHeaders, rawRows);

    const mappedRows = filterEmptyRows(
      rawRows.map((row) => {
        const mappedRow = {};
        visibleHeaders.forEach((header) => {
          const rawHeader = rawHeaders.find((rh) => mapHeaderToCanonical(rh) === header);
          mappedRow[header] = rawHeader ? row[rawHeader] : '';
        });
        return mappedRow;
      }),
      visibleHeaders
    );

    return { parsedRows: mappedRows, parsedHeaders: visibleHeaders };
  };

  const handleExcelUpload = async () => {
    if (!excelFile) {
      setUploadError('Choose an Excel file before uploading.');
      return;
    }

    if (uploaded && uploadSummary?.fileName === excelFileName) {
      return;
    }

    setUploadLoading(true);
    setUploadError('');

    try {
      // Always parse locally first so the user can preview/search immediately
      const { parsedRows: rows, parsedHeaders: headers } = await parseExcelFile(excelFile);
      setParsedRows(rows);
      setParsedHeaders(headers);
      setExcelAssetStats(computeExcelAssetStats(rows));
      setSelectedDeviceFilter('');
      setSelectedBrandNew('All statuses');
      setSelectedRow(null);
      setPreviewSearch('');

      // Attempt to persist via server import. This may require elevated privileges.
      try {
        const importFormData = new FormData();
        importFormData.append('file', excelFile);
        const importResponse = await api.post('/import', importFormData);

        setUploadSummary({
          fileName: excelFile.name,
          rowCount: rows.length,
          columnCount: headers.length,
          importedCount: importResponse.data.importedCount,
          updatedCount: importResponse.data.updatedCount,
        });
        setUploaded(true);
      } catch (importErr) {
        // If import fails due to permission (403) or other reasons, keep local preview available
        const status = importErr?.response?.status;
        if (status === 403) {
          setUploadSummary({
            fileName: excelFile.name,
            rowCount: rows.length,
            columnCount: headers.length,
            importedCount: 0,
            updatedCount: 0,
          });
          setUploaded(false);
          setUploadError('Import forbidden: you need Admin privileges to persist the Excel data. Preview is available locally.');
        } else {
          setUploadSummary({
            fileName: excelFile.name,
            rowCount: rows.length,
            columnCount: headers.length,
            importedCount: 0,
            updatedCount: 0,
          });
          setUploaded(false);
          setUploadError(importErr.response?.data?.message || 'Import failed, but preview is available locally.');
        }
      }
    } catch (error) {
      setUploadSummary(null);
      setParsedRows([]);
      setParsedHeaders([]);
      setPreviewSearch('');
      setUploadError(error.response?.data?.message || 'Upload failed.');
    } finally {
      setUploadLoading(false);
    }
  };

  const visibleHeaders = useMemo(() => {
    if (!parsedHeaders.length) return [];
    if (!selectedDeviceFilter || selectedDeviceFilter === 'All devices') return parsedHeaders;
    return parsedHeaders.filter((header) => !deviceColumns.includes(header) || header === selectedDeviceFilter);
  }, [parsedHeaders, selectedDeviceFilter]);

  const brandNewOptions = useMemo(() => {
    const statusSet = new Set();
    parsedRows.forEach((row) => {
      const status = getBrandNewStatusFromRow(row);
      if (status) statusSet.add(status);
    });
    return ['All statuses', ...Array.from(statusSet).sort((a, b) => a.localeCompare(b))];
  }, [parsedRows]);

  const filteredPreviewRows = useMemo(() => {
    const searchTerm = previewSearch.trim().toLowerCase();

    const matchesDevice = (row) =>
      !selectedDeviceFilter ||
      selectedDeviceFilter === 'All devices' ||
      String(row[selectedDeviceFilter] ?? '').trim() !== '';

    const matchesStatus = (row) => {
      const statusValue = getBrandNewStatusFromRow(row).toLowerCase();
      if (selectedBrandNew === 'Working') {
        return workingKeywords.some((kw) => statusValue.includes(kw)) &&
          !nonWorkingKeywords.some((kw) => statusValue.includes(kw));
      }
      if (selectedBrandNew === 'Not working') {
        return nonWorkingKeywords.some((kw) => statusValue.includes(kw));
      }
      return selectedBrandNew === 'All statuses' || statusValue.includes(selectedBrandNew.toLowerCase());
    };

    if (!searchTerm) {
      return parsedRows.filter((row) => matchesDevice(row) && matchesStatus(row));
    }

    const matchingKeys = new Set();
    parsedRows.forEach((row) => {
      if (searchHeaders.some((header) => String(row[header] ?? '').toLowerCase().includes(searchTerm))) {
        const mpit = String(row['MPIT-NO'] ?? '').trim().toLowerCase();
        const user = String(row['USER NAME'] ?? '').trim().toLowerCase();
        if (mpit) matchingKeys.add(mpit);
        if (user) matchingKeys.add(user);
      }
    });

    return parsedRows.filter((row) => {
      if (!matchesDevice(row) || !matchesStatus(row)) return false;
      const rowMatchesSearch = searchHeaders.some((header) => String(row[header] ?? '').toLowerCase().includes(searchTerm));
      if (rowMatchesSearch) return true;
      const mpit = String(row['MPIT-NO'] ?? '').trim().toLowerCase();
      const user = String(row['USER NAME'] ?? '').trim().toLowerCase();
      return (mpit && matchingKeys.has(mpit)) || (user && matchingKeys.has(user));
    });
  }, [parsedRows, previewSearch, selectedDeviceFilter, selectedBrandNew]);

  const deviceOptions = useMemo(() => getDeviceOptions(parsedHeaders), [parsedHeaders]);

  return (
    <ExcelContext.Provider
      value={{
        excelFile,
        excelFileName,
        parsedRows,
        parsedHeaders,
        visibleHeaders,
        previewSearch,
        selectedDeviceFilter,
        selectedBrandNew,
        selectedRow,
        uploadLoading,
        uploadSummary,
        uploadError,
        excelAssetStats,
        brandNewOptions,
        uploaded,
        handleExcelFileChange,
        handleExcelUpload,
        setParsedRows,
        setPreviewSearch,
        setSelectedDeviceFilter,
        setSelectedBrandNew,
        setSelectedRow,
        filteredPreviewRows,
        deviceOptions,
      }}
    >
      {children}
    </ExcelContext.Provider>
  );
};

export const useExcel = () => {
  const context = useContext(ExcelContext);
  if (!context) {
    throw new Error('useExcel must be used within ExcelProvider');
  }
  return context;
};

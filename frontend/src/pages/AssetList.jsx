import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExcel } from '../context/ExcelContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Search, Plus } from 'lucide-react';

const formatHeaderLabel = (header) => {
  if (header === 'DATE') return 'Date';
  if (header === 'DATE EXPIRE DATE') return 'Expire Date';
  if (header === 'BRAND NEW') return 'Brand New';
  if (header === 'KEY BOARD') return 'Key Board';
  if (header === 'KEY BOARD MOUSE') return 'Key Board & Mouse';
  if (header === 'UPS MODEL') return 'UPS Model';
  return header;
};

const AssetList = () => {
  const navigate = useNavigate();
  const {
    excelFile,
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
    handleExcelFileChange,
    handleExcelUpload,
    setParsedRows,
    setPreviewSearch,
    setSelectedDeviceFilter,
    setSelectedBrandNew,
    setSelectedRow,
    filteredPreviewRows,
    deviceOptions,
    brandNewOptions,
  } = useExcel();
  const [persistedAsset, setPersistedAsset] = useState(null);
  const [persistedAssetLoading, setPersistedAssetLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editableRow, setEditableRow] = useState({});
  const [assetSearchQuery, setAssetSearchQuery] = useState('');
  const [assetSearchLoading, setAssetSearchLoading] = useState(false);
  const [assetSearchResults, setAssetSearchResults] = useState([]);
  const [assetSearchError, setAssetSearchError] = useState('');

    const [excelSearchResults, setExcelSearchResults] = useState([]);
  const nonWorkingKeywords = ['not working', 'inactive', 'damaged', 'repair', 'broken', 'faulty'];
  const workingKeywords = ['working', 'active', 'good', 'running'];

  const isNonWorkingRow = (row) => {
    const statusValue = String(row['BRAND NEW'] || row['WARRENTY'] || row['WORKING STATUS BRAND NEW'] || '').trim().toLowerCase();
    return nonWorkingKeywords.some((kw) => statusValue.includes(kw));
  };

  const excelSearchHeaders = ['MPIT-NO', 'USER NAME', 'S/R NO'];
  const deviceSearchHeaders = ['LAP', 'PC', 'LAP/PC', 'TAB', 'PRINTER', 'PHOTO COPY MACHINE', 'OTHER', 'POWER ADAPTER', 'MONITOR', 'PROCESSOR', 'HDD', 'SSD/M.2', 'RAM', 'KEY BOARD', 'MOUSE', 'KEY BOARD MOUSE', 'OS', 'UPS', 'MODEL', 'UPS MODEL'];

  const searchSuggestions = useMemo(() => {
    const term = previewSearch.trim().toLowerCase();
    if (!term) return [];

    const suggestions = [];
    const seen = new Set();

    parsedRows.forEach((row) => {
      const searchableText = [
        ...excelSearchHeaders,
        ...deviceSearchHeaders,
      ]
        .map((header) => String(row[header] ?? '').toLowerCase())
        .join(' ');

      if (!searchableText.includes(term)) return;

      const key = `${String(row['MPIT-NO'] ?? '').trim()}|${String(row['USER NAME'] ?? '').trim()}|${String(row['S/R NO'] ?? '').trim()}`;
      if (seen.has(key)) return;
      seen.add(key);

      suggestions.push({ row, label: row['MPIT-NO'] || row['USER NAME'] || row['S/R NO'] || 'Matched device' });
    });

    return suggestions.slice(0, 8);
  }, [previewSearch, parsedRows]);

  useEffect(() => {
    if (previewSearch || selectedDeviceFilter || selectedBrandNew !== 'All statuses') {
      setSelectedRow(null);
    }
  }, [previewSearch, selectedDeviceFilter, selectedBrandNew, setSelectedRow]);

  useEffect(() => {
    if (!selectedRow) {
      setEditMode(false);
      setEditableRow({});
    }
  }, [selectedRow]);

  useEffect(() => {
    const exactSearch = String(previewSearch).trim().toLowerCase();
    if (!exactSearch || selectedRow) return;

    const exactMatch = parsedRows.find((row) =>
      ['MPIT-NO', 'USER NAME', 'S/R NO'].some((header) => String(row[header] ?? '').trim().toLowerCase() === exactSearch)
    );

    if (exactMatch) {
      setSelectedRow(exactMatch);
    }
  }, [previewSearch, selectedRow, parsedRows, setSelectedRow]);

  useEffect(() => {
    const fetchPersistedAsset = async () => {
      if (!selectedRow?.['MPIT-NO']) {
        setPersistedAsset(null);
        return;
      }

      setPersistedAssetLoading(true);
      try {
        const response = await api.get(`/assets/${encodeURIComponent(selectedRow['MPIT-NO'])}`);
        setPersistedAsset(response.data);
      } catch (error) {
        setPersistedAsset(null);
      } finally {
        setPersistedAssetLoading(false);
      }
    };

    fetchPersistedAsset();
  }, [selectedRow]);

  const handleSelectSuggestion = (row) => {
    setSelectedRow(row);
    setPreviewSearch(String(row['MPIT-NO'] || row['USER NAME'] || row['S/R NO'] || '').trim());
  };

  const handleEditField = (header, value) => {
    setEditableRow((prev) => ({ ...prev, [header]: value }));
  };

  const handleStartEdit = () => {
    if (!selectedRow) return;
    setEditableRow({ ...selectedRow });
    setEditMode(true);
  };

  const handleSaveEditedRow = () => {
    if (!selectedRow) return;
    const updatedRows = parsedRows.map((row) => (row === selectedRow ? editableRow : row));
    setParsedRows(updatedRows);
    setSelectedRow(editableRow);
    setEditMode(false);
    toast.success('Selected row updated in Excel preview.');
  };

  const handleDeleteSelectedRow = () => {
    if (!selectedRow) return;
    setParsedRows(parsedRows.filter((row) => row !== selectedRow));
    setSelectedRow(null);
    setPreviewSearch('');
    setEditMode(false);
    toast.success('Selected row removed from the current Excel preview.');
  };

    const searchAssets = async (query) => {
    setAssetSearchQuery(query);
    setAssetSearchError('');

    if (!query.trim()) {
      setAssetSearchResults([]);
      setExcelSearchResults([]);
      return;
    }

    setAssetSearchLoading(true);
    try {
      const response = await api.get('/assets/search-combined', { params: { search: query } });
      if (response.data.success) {
        const assets = Array.isArray(response.data.assets) ? response.data.assets : [];
        const excelDevices = Array.isArray(response.data.excelDevices) ? response.data.excelDevices : [];
        setAssetSearchResults(assets);
        setExcelSearchResults(excelDevices);
      } else {
        setAssetSearchResults([]);
        setExcelSearchResults([]);
      }
    } catch (error) {
      console.error('Asset search failed', error);
      setAssetSearchError('Unable to search assets right now.');
      toast.error('Failed to query persisted assets');
      setAssetSearchResults([]);
      setExcelSearchResults([]);
    } finally {
      setAssetSearchLoading(false);
    }
  };

  const handleEditPersistedAsset = async (asset) => {
    const nextValue = window.prompt('Edit device name', asset.name || '');
    if (nextValue === null) return;

    try {
      const response = await api.patch(`/assets/search-edit/${asset._id}`, {
        name: nextValue.trim(),
        currentUser: asset.currentUser || '',
        category: asset.category || '',
        status: asset.status || '',
      });
      toast.success('Persisted asset updated successfully.');
      setAssetSearchResults((prev) => prev.map((item) => (item._id === asset._id ? response.data : item)));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update persisted asset');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8 shadow-lg shadow-slate-950/25 flex-1">
          <h2 className="text-2xl font-semibold text-slate-100">Assets Devices</h2>
          <p className="mt-2 text-slate-400">Upload your asset Excel sheet and view the mapped columns here.</p>
        </div>
        <button
          onClick={() => navigate('/assets/add')}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-primary-accent px-6 py-3 text-sm font-semibold text-text-main transition hover:bg-hover-orange h-fit whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Add Device Asset Details
        </button>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 text-slate-200">
        <div className="grid gap-4 xl:grid-cols-[minmax(280px,1fr)_auto]">
          <div className="space-y-3">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Asset Search</p>
            <p className="text-slate-400">Search persisted assets by MPIT Number or device name.</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_auto]">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="search"
                placeholder="Search assets by MPIT Number or Device Name"
                value={assetSearchQuery}
                onChange={(event) => searchAssets(event.target.value)}
                className="w-full bg-transparent text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>
            <div className="flex items-center gap-3">
              {assetSearchLoading ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-400">Searching…</div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-200">Asset search</div>
              )}
            </div>
          </div>
        </div>

        {assetSearchQuery.trim() && (
          <div className="mt-6 rounded-3xl border border-slate-700 bg-slate-950/80 p-4 text-slate-200">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Persisted asset results</p>
                <p className="mt-1 text-slate-400">Click a record to view, edit, or delete that asset.</p>
              </div>
              <div className="text-sm text-slate-400">{assetSearchResults.length} result{assetSearchResults.length === 1 ? '' : 's'}</div>
            </div>

            {assetSearchError ? (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {assetSearchError}
              </div>
            ) : assetSearchLoading ? (
              <div className="rounded-2xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-slate-400">Loading persisted assets…</div>
            ) : assetSearchResults.length === 0 ? (
              <div className="rounded-2xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-slate-400">No persisted asset records matched that search.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm text-slate-100">
                  <thead className="bg-slate-950">
                    <tr>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">Asset ID</th>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">Name</th>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">Category</th>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">Status</th>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assetSearchResults.slice(0, 20).map((asset) => (
                      <tr
                        key={asset._id}
                        className="transition hover:bg-slate-900/80"
                      >
                        <td className="border-b border-slate-800 px-3 py-3">{asset.mpitNumber}</td>
                        <td className="border-b border-slate-800 px-3 py-3">{asset.name}</td>
                        <td className="border-b border-slate-800 px-3 py-3">{asset.category}</td>
                        <td className="border-b border-slate-800 px-3 py-3">{asset.status}</td>
                        <td className="border-b border-slate-800 px-3 py-3">
                          <div className="flex flex-wrap gap-2 text-sm">
                            <button
                              type="button"
                              onClick={() => navigate(`/assets/${asset._id}`)}
                              className="rounded-full border border-slate-700 px-3 py-1 text-slate-300 hover:bg-slate-800"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditPersistedAsset(asset)}
                              className="rounded-full border border-blue-500/40 px-3 py-1 text-blue-200 hover:bg-blue-500/10"
                            >
                              Edit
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
        )}

          {assetSearchQuery.trim() && excelSearchResults.length > 0 && (
            <div className="mt-6 rounded-3xl border border-slate-700 bg-slate-950/80 p-4 text-slate-200">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Excel imported devices</p>
                  <p className="mt-1 text-slate-400">Devices from your imported Excel files.</p>
                </div>
                <div className="text-sm text-slate-400">{excelSearchResults.length} result{excelSearchResults.length === 1 ? '' : 's'}</div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-sm text-slate-100">
                  <thead className="bg-slate-950">
                    <tr>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">MPIT / ID</th>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">Tag ID</th>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">Brand & Model</th>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">Category</th>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">User</th>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">Status</th>
                      <th className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {excelSearchResults.slice(0, 20).map((device) => (
                      <tr
                        key={device._id}
                        className="transition hover:bg-slate-900/80"
                      >
                        <td className="border-b border-slate-800 px-3 py-3 font-medium">{device.mpitNumber || '—'}</td>
                        <td className="border-b border-slate-800 px-3 py-3">{device.tagId || '—'}</td>
                        <td className="border-b border-slate-800 px-3 py-3">
                          {device.brand && device.model ? `${device.brand} ${device.model}` : device.brand || device.model || '—'}
                        </td>
                        <td className="border-b border-slate-800 px-3 py-3">
                          <span className="inline-block rounded-full bg-slate-800 px-2 py-1 text-xs font-medium">
                            {device.category || 'Uncategorized'}
                          </span>
                        </td>
                        <td className="border-b border-slate-800 px-3 py-3">{device.currentUser || '—'}</td>
                        <td className="border-b border-slate-800 px-3 py-3">
                          <span
                            className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${
                              device.status?.toLowerCase().includes('working') || device.status?.toLowerCase().includes('active')
                                ? 'bg-emerald-500/20 text-emerald-200'
                                : device.status?.toLowerCase().includes('not') || device.status?.toLowerCase().includes('inactive') || device.status?.toLowerCase().includes('broken')
                                ? 'bg-red-500/20 text-red-200'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {device.status || 'Unknown'}
                          </span>
                        </td>
                        <td className="border-b border-slate-800 px-3 py-3">
                          <button
                            type="button"
                            onClick={() => navigate('/excel-devices')}
                            className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300 hover:bg-slate-800"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        {uploadError && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {uploadError}
          </div>
        )}

        {uploadSummary && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-700 bg-slate-950/80 px-3 py-2">
              <p className="text-sm text-slate-400">File</p>
              <p className="mt-2 text-slate-100">{uploadSummary.fileName}</p>
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-950/80 px-3 py-2">
              <p className="text-sm text-slate-400">Rows</p>
              <p className="mt-2 text-slate-100">{uploadSummary.rowCount}</p>
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-950/80 px-3 py-2">
              <p className="text-sm text-slate-400">Columns</p>
              <p className="mt-2 text-slate-100">{uploadSummary.columnCount}</p>
            </div>
          </div>
        )}
      </div>

      {parsedRows.length > 0 && (
        <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 text-slate-200">
          <div className="grid gap-4 xl:grid-cols-[minmax(280px,1fr)_minmax(280px,1fr)]">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Excel Asset Data</p>
              <p className="mt-1 text-slate-400">Search by MPIT-NO, USER NAME or S/R NO, and filter by device type.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_minmax(220px,1fr)_minmax(220px,1fr)]">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  placeholder="Search MPIT-NO, USER NAME, S/R NO"
                  value={previewSearch}
                  onChange={(event) => setPreviewSearch(event.target.value)}
                  className="w-full bg-transparent text-slate-100 outline-none placeholder:text-slate-500"
                />
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200">
                <label htmlFor="device-filter" className="text-slate-400 text-sm whitespace-nowrap">Select device</label>
                <select
                  id="device-filter"
                  value={selectedDeviceFilter}
                  onChange={(event) => setSelectedDeviceFilter(event.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none"
                >
                  <option value={''} className="bg-slate-950 text-slate-100">Select your Device</option>
                  <option value={'All devices'} className="bg-slate-950 text-slate-100">All devices</option>
                  {deviceOptions.filter((opt) => opt !== 'All devices').map((option) => (
                    <option key={option} value={option} className="bg-slate-950 text-slate-100">
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200">
                <label htmlFor="status-filter" className="text-slate-400 text-sm whitespace-nowrap">Status</label>
                <select
                  id="status-filter"
                  value={selectedBrandNew}
                  onChange={(event) => setSelectedBrandNew(event.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none"
                >
                  <option value={'All statuses'} className="bg-slate-950 text-slate-100">All statuses</option>
                  <option value={'Working'} className="bg-slate-950 text-slate-100">Working</option>
                  <option value={'Not working'} className="bg-slate-950 text-slate-100">Not working</option>
                </select>
              </div>
            </div>

            {previewSearch.trim() && searchSuggestions.length > 0 && (
              <div className="mt-4 rounded-3xl border border-slate-700 bg-slate-950/90 p-4 text-slate-200">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Excel suggestions</p>
                <div className="mt-3 grid gap-2">
                  {searchSuggestions.map(({ row, label }, index) => (
                    <button
                      key={`${label}-${index}`}
                      type="button"
                      onClick={() => handleSelectSuggestion(row)}
                      className="text-left rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 transition hover:border-cyan-500/40 hover:bg-slate-800"
                    >
                      <div className="flex items-center justify-between gap-3 text-sm text-slate-100">
                        <span className="font-medium">{label}</span>
                        <span className="text-slate-500">Select</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-400">{String(row['USER NAME'] || row['S/R NO'] || row['MPIT-NO'] || '').trim()}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {selectedRow ? (
            <div className="mt-6 rounded-3xl border border-slate-700 bg-slate-900/95 p-6 text-slate-200">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Selected asset summary</p>
                  <p className="mt-1 text-slate-400">Only relevant details are shown for the selected row.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {persistedAssetLoading ? (
                    <div className="rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-400">Checking persisted asset...</div>
                  ) : persistedAsset ? (
                    <>
                      <button
                        type="button"
                        onClick={() => navigate(`/assets/${persistedAsset._id}`)}
                        className="inline-flex items-center rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                      >
                        View details
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/assets/edit/${persistedAsset._id}`)}
                        className="inline-flex items-center rounded-full bg-slate-950 px-4 py-2 text-sm text-slate-100 transition hover:bg-slate-900"
                      >
                        Edit asset
                      </button>
                    </>
                  ) : selectedRow?.['MPIT-NO'] ? (
                    <div className="rounded-full border border-amber-500 bg-amber-500/10 px-4 py-2 text-sm text-amber-200">
                      No persisted asset found for MPIT {selectedRow['MPIT-NO']}.
                    </div>
                  ) : null}

                  {!editMode && selectedRow && (
                    <>
                      <button
                        type="button"
                        onClick={handleStartEdit}
                        className="inline-flex items-center rounded-full bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200 transition hover:bg-emerald-500/15"
                      >
                        Edit row
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteSelectedRow}
                        className="inline-flex items-center rounded-full bg-red-500/10 px-4 py-2 text-sm text-red-200 transition hover:bg-red-500/15"
                      >
                        Delete row
                      </button>
                    </>
                  )}

                  {editMode && (
                    <>
                      <button
                        type="button"
                        onClick={handleSaveEditedRow}
                        className="inline-flex items-center rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500"
                      >
                        Save changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditMode(false)}
                        className="inline-flex items-center rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-100 transition hover:bg-slate-900"
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRow(null);
                      setEditMode(false);
                    }}
                    className="inline-flex items-center rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-100 transition hover:bg-slate-900"
                  >
                    Clear selection
                  </button>
                </div>
              </div>
              {editMode ? (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(editableRow)
                    .filter(([, value]) => String(value ?? '').trim() !== '')
                    .map(([header, value]) => (
                      <div key={header} className="rounded-2xl border border-slate-700 bg-slate-950/80 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{formatHeaderLabel(header)}</p>
                        <input
                          type="text"
                          value={String(value)}
                          onChange={(event) => handleEditField(header, event.target.value)}
                          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none"
                        />
                      </div>
                    ))}
                </div>
              ) : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(selectedRow)
                    .filter(([, value]) => String(value ?? '').trim() !== '')
                    .map(([header, value]) => (
                      <div key={header} className="rounded-2xl border border-slate-700 bg-slate-950/80 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{formatHeaderLabel(header)}</p>
                        <p className="mt-2 text-slate-100">{String(value)}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              {filteredPreviewRows.length === 0 ? (
                <div className="rounded-3xl border border-slate-700 bg-slate-950/70 p-6 text-slate-400">
                  No matching rows found for that search or filter.
                </div>
              ) : (
                <table className="min-w-full text-sm text-slate-100">
                  <thead className="bg-slate-950">
                    <tr>
                      {visibleHeaders.map((header) => (
                        <th key={header} className="border-b border-slate-700 px-3 py-3 text-left font-semibold text-slate-400 uppercase">
                          {formatHeaderLabel(header)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPreviewRows.slice(0, 50).map((row, rowIndex) => {
                      const isSelected = selectedRow === row;
                      const isNonWorking = isNonWorkingRow(row);
                      const rowClass = isSelected
                        ? 'bg-primary-accent/15'
                        : isNonWorking
                          ? 'not-working-row border-b border-red-500/30'
                          : rowIndex % 2 === 0
                            ? 'bg-slate-950/40'
                            : 'bg-slate-950/10';
                      const tdTextClass = isNonWorking ? 'text-white' : 'text-slate-100';
                      return (
                        <tr
                          key={rowIndex}
                          onClick={() => setSelectedRow(row)}
                          className={`${rowClass} cursor-pointer`}
                        >
                          {visibleHeaders.map((header) => (
                            <td key={`${rowIndex}-${header}`} className={`border-b border-slate-800 px-3 py-3 align-top ${tdTextClass}`}>
                              {String(row[header] ?? '')}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AssetList;

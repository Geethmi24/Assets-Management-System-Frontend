
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, ChevronDown, ChevronUp, Search, RotateCcw } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const AssetFilter = () => {
  const navigate = useNavigate();
  const [assets, setAssets] = useState([]);
  const [excelDevices, setExcelDevices] = useState([]);
  const [allData, setAllData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [expandedUser, setExpandedUser] = useState(null);
  const [selectedDetailItem, setSelectedDetailItem] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Filter states
  const [usernames, setUsernames] = useState([]);
  const [mpitNumbers, setMpitNumbers] = useState([]);
  const [statusOptions] = useState(['Working', 'Not Working']);

  const [selectedUsernames, setSelectedUsernames] = useState(new Set(['all']));
  const [selectedMpits, setSelectedMpits] = useState(new Set(['all']));
  const [selectedStatus, setSelectedStatus] = useState(new Set(['all']));

  const [showUsernameList, setShowUsernameList] = useState(false);
  const [showMpitList, setShowMpitList] = useState(false);

  // Fetch all assets and Excel data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch database assets
        const assetsRes = await fetch(`${API_BASE_URL}/assets`).catch(err => {
          console.error('Error fetching assets:', err);
          return null;
        });
        const assetsData = assetsRes && assetsRes.ok ? await assetsRes.json() : [];
        const normalizedAssets = Array.isArray(assetsData) ? assetsData : [];
        setAssets(normalizedAssets);

        // Fetch Excel imported devices
        let excelData = [];
        try {
          const excelDevicesRes = await fetch(`${API_BASE_URL}/excel/devices`).catch(() => null);
          const excelPayload = excelDevicesRes && excelDevicesRes.ok ? await excelDevicesRes.json() : [];
          const excelDevices = Array.isArray(excelPayload)
            ? excelPayload
            : Array.isArray(excelPayload?.devices)
              ? excelPayload.devices
              : [];
          
          excelData = excelDevices.map((row, idx) => ({
            ...row,
            _id: `excel-${idx}-${Math.random()}`,
            source: 'excel',
            currentUser: row.currentUser || row['Full Name'] || row['NAME'] || row['User Name'] || row['username'] || row['User'] || row.itemInfo || row['Item Info'] || 'Unassigned',
            mpitNumber: row.mpitNumber || row['MPIT-NO'] || row['MPIT'] || row['Asset ID'] || '',
            name: row.name || row['Item Info'] || row['ITEM'] || row.itemInfo || row.model || row['Model'] || '',
            category: row.category || row['Category'] || '',
            serialNumber: row.serialNumber || row['Serial'] || row['Serial Number'] || row['SN'] || '',
            status: (() => {
              const rawStatus = String(row['WORKING STATUS'] || row.status || row['Status'] || row['STATUS'] || '').trim().toLowerCase();
              if (!rawStatus) return 'Working';
              const nonWorkingKeywords = ['not working', 'not-working', 'inactive', 'damaged', 'repair', 'broken', 'faulty', 'lost', 'retired', 'scrapped'];
              return nonWorkingKeywords.some((keyword) => rawStatus.includes(keyword)) ? 'Not Working' : 'Working';
            })(),
            condition: row.condition || row['Condition'] || 'Good',
          }));
        } catch (err) {
          console.error('Error fetching Excel devices:', err);
        }

        setExcelDevices(excelData);

        // Combine both data sources
        const combined = [...normalizedAssets, ...excelData];
        setAllData(combined);

        // Extract unique usernames and MPIT numbers
        const uniqueUsernames = [...new Set(
          combined
            .map(d => d.currentUser || d.assignedEmployee?.fullName || 'Unassigned')
            .filter(Boolean)
        )].sort();

        const uniqueMpits = [...new Set(
          combined
            .map(d => d.mpitNumber)
            .filter(d => d && d.trim().length > 0)
        )].sort();

        setUsernames(uniqueUsernames);
        setMpitNumbers(uniqueMpits);
      } catch (error) {
        console.error('Failed to fetch data:', error);
        toast.error('Failed to load assets');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Apply filters whenever filter selections or search changes
  useEffect(() => {
    let filtered = allData;

    // Filter by username
    if (!selectedUsernames.has('all')) {
      filtered = filtered.filter(d => {
        const username = d.currentUser || d.assignedEmployee?.fullName || 'Unassigned';
        return selectedUsernames.has(username);
      });
    }

    // Filter by MPIT number
    if (!selectedMpits.has('all')) {
      filtered = filtered.filter(d => selectedMpits.has(d.mpitNumber));
    }

    // Filter by status
    if (!selectedStatus.has('all')) {
      filtered = filtered.filter(d => {
        const statusLabel = d.status === 'Working' ? 'Working' : 'Not Working';
        return selectedStatus.has(statusLabel);
      });
    }

    // Apply search filter
    if (searchText.trim()) {
      const search = searchText.toLowerCase().trim();
      filtered = filtered.filter(d => {
        const username = (d.currentUser || d.assignedEmployee?.fullName || d.itemInfo || d.name || 'Unassigned').toString().toLowerCase();
        const mpit = (d.mpitNumber || '').toString().toLowerCase();
        const name = (d.name || d.itemInfo || d.model || '').toString().toLowerCase();
        return username.includes(search) || mpit.includes(search) || name.includes(search);
      });
    }

    setFilteredData(filtered);
  }, [allData, selectedUsernames, selectedMpits, selectedStatus, searchText]);

  // Handle filter checkbox changes
  const toggleSelection = (value, currentSet, setter, allValue = 'all') => {
    const newSet = new Set(currentSet);

    if (value === allValue) {
      if (newSet.has(allValue)) {
        newSet.clear();
      } else {
        newSet.clear();
        newSet.add(allValue);
      }
    } else {
      newSet.delete(allValue);
      if (newSet.has(value)) {
        newSet.delete(value);
      } else {
        newSet.add(value);
      }
      if (newSet.size === 0) {
        newSet.add(allValue);
      }
    }

    setter(newSet);
  };

  const toggleUsername = (username) => {
    toggleSelection(username, selectedUsernames, setSelectedUsernames);
  };

  const toggleMpit = (mpit) => {
    toggleSelection(mpit, selectedMpits, setSelectedMpits);
  };

  const toggleStatus = (status) => {
    toggleSelection(status, selectedStatus, setSelectedStatus);
  };

  const resetFilters = () => {
    setSelectedUsernames(new Set(['all']));
    setSelectedMpits(new Set(['all']));
    setSelectedStatus(new Set(['all']));
    setSearchText('');
    setExpandedUser(null);
    setShowUsernameList(true);
    setShowMpitList(true);
  };

  // Group filtered data by username
  const groupedData = filteredData.reduce((acc, item) => {
    const username = item.currentUser || item.assignedEmployee?.fullName || 'Unassigned';
    if (!acc[username]) acc[username] = [];
    acc[username].push(item);
    return acc;
  }, {});

  const getStatusColor = (status) => {
    return status === 'Working'
      ? 'bg-emerald-500/10 text-emerald-200 border-emerald-500/30'
      : 'bg-red-500/10 text-red-200 border-red-500/30';
  };

  const handleAssetClick = (item) => {
    if (item.source === 'excel') {
      setSelectedDetailItem(item);
      setShowDetailModal(true);
    } else {
      navigate(`/assets/${item._id}`);
    }
  };

  const getDetailFields = (item) => {
    if (!item) return [];
    return [
      { label: 'Asset ID', value: item.mpitNumber || 'N/A' },
      { label: 'Device Name', value: item.name || item.itemInfo || 'N/A' },
      { label: 'Username', value: item.currentUser || item.assignedEmployee?.fullName || 'N/A' },
      { label: 'Category', value: item.category || 'N/A' },
      { label: 'Serial Number', value: item.serialNumber || 'N/A' },
      { label: 'Status', value: item.status || 'N/A' },
      { label: 'Condition', value: item.condition || 'N/A' },
      { label: 'Department', value: item.department || 'N/A' },
      { label: 'Source', value: item.source === 'excel' ? 'Excel Import' : 'Database' },
    ];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-slate-400">Loading assets...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/assets')}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-100 transition hover:bg-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-semibold text-slate-100">Asset Filtering</h2>
          <p className="mt-1 text-slate-400">Filter assets by username, asset ID, and status</p>
        </div>
      </div>

      {showDetailModal && selectedDetailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-slate-100">Asset Details</h3>
                <p className="mt-1 text-sm text-slate-400">Imported Excel record</p>
              </div>
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedDetailItem(null);
                }}
                className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {getDetailFields(selectedDetailItem).map((field) => (
                <div key={field.label} className="rounded-2xl border border-slate-700 bg-slate-950/80 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{field.label}</p>
                  <p className="mt-2 text-sm text-slate-100">{field.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Filters Sidebar */}
        <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 shadow-lg h-fit">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-100">Filters</h3>
            <button
              onClick={resetFilters}
              className="text-xs text-slate-400 hover:text-slate-100 transition flex items-center gap-1"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          {/* Search Box */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-100 mb-2">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search username, asset ID..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-10 pr-3 py-2 text-slate-100 placeholder:text-slate-500 outline-none transition hover:border-slate-600 focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Username Filter */}
          <div className="mb-6">
            <button
              onClick={() => setShowUsernameList(!showUsernameList)}
              className="w-full flex items-center justify-between text-sm font-medium text-slate-100 mb-3 hover:text-cyan-400 transition"
            >
              <span>Username</span>
              {showUsernameList ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              <label className="flex items-center gap-3 cursor-pointer hover:text-cyan-400 transition">
                <input
                  type="checkbox"
                  checked={selectedUsernames.has('all')}
                  onChange={() => toggleUsername('all')}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-950 cursor-pointer"
                />
                <span className="text-sm text-slate-300">All</span>
                <span className="text-xs text-slate-500">({allData.length})</span>
              </label>
              {(showUsernameList || selectedUsernames.has('all')) && usernames.map((username) => (
                <label key={username} className="flex items-center gap-3 cursor-pointer hover:text-cyan-400 transition ml-6">
                  <input
                    type="checkbox"
                    checked={selectedUsernames.has(username)}
                    onChange={() => toggleUsername(username)}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-950 cursor-pointer"
                  />
                  <span className="text-sm text-slate-300">{username}</span>
                  <span className="text-xs text-slate-500">
                    ({allData.filter(d => (d.currentUser || d.assignedEmployee?.fullName || 'Unassigned') === username).length})
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Asset ID (MPIT) Filter */}
          <div className="mb-6">
            <button
              onClick={() => setShowMpitList(!showMpitList)}
              className="w-full flex items-center justify-between text-sm font-medium text-slate-100 mb-3 hover:text-cyan-400 transition"
            >
              <span>Asset ID (MPIT)</span>
              {showMpitList ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              <label className="flex items-center gap-3 cursor-pointer hover:text-cyan-400 transition">
                <input
                  type="checkbox"
                  checked={selectedMpits.has('all')}
                  onChange={() => toggleMpit('all')}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-950 cursor-pointer"
                />
                <span className="text-sm text-slate-300">All</span>
                <span className="text-xs text-slate-500">({allData.filter(d => d.mpitNumber).length})</span>
              </label>
              {(showMpitList || selectedMpits.has('all')) && mpitNumbers.map((mpit) => (
                <label key={mpit} className="flex items-center gap-3 cursor-pointer hover:text-cyan-400 transition ml-6">
                  <input
                    type="checkbox"
                    checked={selectedMpits.has(mpit)}
                    onChange={() => toggleMpit(mpit)}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-950 cursor-pointer"
                  />
                  <span className="text-sm text-slate-300">{mpit}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium text-slate-100 mb-3">Status</label>
            <div className="space-y-2">
              <label className="flex items-center gap-3 cursor-pointer hover:text-cyan-400 transition">
                <input
                  type="checkbox"
                  checked={selectedStatus.has('all')}
                  onChange={() => toggleStatus('all')}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-950 cursor-pointer"
                />
                <span className="text-sm text-slate-300">All</span>
                <span className="text-xs text-slate-500">({allData.length})</span>
              </label>
              {statusOptions.map((status) => (
                <label key={status} className="flex items-center gap-3 cursor-pointer hover:text-cyan-400 transition">
                  <input
                    type="checkbox"
                    checked={selectedStatus.has(status) && !selectedStatus.has('all')}
                    onChange={() => toggleStatus(status)}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-950 cursor-pointer"
                  />
                  <span className="text-sm text-slate-300">{status}</span>
                  <span className="text-xs text-slate-500">
                    ({allData.filter(d => (d.status === 'Working' ? 'Working' : 'Not Working') === status).length})
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Results Section */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-100 mb-4">
              Results ({filteredData.length} assets found)
            </h3>

            {filteredData.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-slate-400">No assets match your filters. Try adjusting your selections.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(groupedData).map(([username, userItems]) => (
                  <div key={username} className="border border-slate-700 rounded-lg overflow-hidden">
                    {/* Username Header */}
                    <button
                      onClick={() => setExpandedUser(expandedUser === username ? null : username)}
                      className="w-full flex items-center justify-between gap-3 bg-slate-950 hover:bg-slate-900 transition p-4"
                    >
                      <div className="flex items-center gap-3 flex-1 text-left">
                        <span className="font-medium text-slate-100">{username}</span>
                        <span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded">
                          {userItems.length} {userItems.length === 1 ? 'asset' : 'assets'}
                        </span>
                      </div>
                      {expandedUser === username ? (
                        <ChevronUp className="h-5 w-5 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-slate-400" />
                      )}
                    </button>

                    {/* Assets for this user */}
                    {expandedUser === username && (
                      <div className="bg-slate-900/50 border-t border-slate-700 divide-y divide-slate-700">
                        {userItems.map((item) => (
                          <div
                            key={item._id}
                            onClick={() => handleAssetClick(item)}
                            className={`p-4 transition ${item.source === 'excel' ? 'bg-slate-900/30 opacity-75' : 'hover:bg-slate-800/50 cursor-pointer'}`}
                          >
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <div className="text-xs text-slate-500 mb-1">Asset ID</div>
                                <div className="font-medium text-slate-100">{item.mpitNumber || 'N/A'}</div>
                              </div>
                              <div>
                                <div className="text-xs text-slate-500 mb-1">Device Name</div>
                                <div className="font-medium text-slate-100">{item.name}</div>
                              </div>
                              <div>
                                <div className="text-xs text-slate-500 mb-1">Category</div>
                                <div className="text-slate-300">{item.category || 'N/A'}</div>
                              </div>
                              <div>
                                <div className="text-xs text-slate-500 mb-1">Serial Number</div>
                                <div className="text-slate-300 text-sm">{item.serialNumber || 'N/A'}</div>
                              </div>
                              <div>
                                <div className="text-xs text-slate-500 mb-1">Status</div>
                                <span className={`inline-block text-xs px-3 py-1 rounded-full border ${getStatusColor(item.status)}`}>
                                  {item.status}
                                </span>
                              </div>
                              <div>
                                <div className="text-xs text-slate-500 mb-1">Source</div>
                                <span className={`inline-block text-xs px-3 py-1 rounded-full border ${
                                  item.source === 'excel'
                                    ? 'bg-orange-500/10 text-orange-200 border-orange-500/30'
                                    : 'bg-blue-500/10 text-blue-200 border-blue-500/30'
                                }`}>
                                  {item.source === 'excel' ? 'Excel Import' : 'Database'}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssetFilter;

import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExcel } from '../context/ExcelContext';
import { useAssets } from '../context/AssetContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import {
  Package,
  Users,
  Wrench,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Ticket,
  Monitor,
  Network,
  UploadCloud,
  Loader2,
  Search
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const {
    excelFile,
    parsedRows,
    parsedHeaders,
    visibleHeaders,
    previewSearch,
    selectedDeviceFilter,
    uploadLoading,
    uploadSummary,
    uploadError,
    handleExcelFileChange,
    handleExcelUpload,
    setPreviewSearch,
    setSelectedDeviceFilter,
    filteredPreviewRows,
    deviceOptions,
  } = useExcel();
  const [stats, setStats] = useState({});
  const [excelImportStats, setExcelImportStats] = useState({
    totalEmployees: 0,
    workingDevices: 0,
    nonWorkingDevices: 0,
    totalImportedRows: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showResults, setShowResults] = useState(false);
  const { assetRefreshSignal } = useAssets();

  const nonWorkingKeywords = ['not working', 'inactive', 'damaged', 'repair', 'broken', 'faulty', 'fail', 'failure'];

  const isNonWorkingRow = (row) => {
    const statusValue = String(row['BRAND NEW'] || row['WARRENTY'] || row['WORKING STATUS BRAND NEW'] || '')
      .trim()
      .toLowerCase();
    return nonWorkingKeywords.some((keyword) => statusValue.includes(keyword));
  };

  const headersToRender = visibleHeaders.length ? visibleHeaders : parsedHeaders;

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (assetRefreshSignal) {
      fetchDashboardData();
    }
  }, [assetRefreshSignal]);

  useEffect(() => {
    if (!parsedRows.length) return;
    setShowResults(false);
  }, [parsedRows]);

  useEffect(() => {
    if (!parsedRows.length) return;
    if (previewSearch || (selectedDeviceFilter && selectedDeviceFilter !== '')) {
      setShowResults(true);
    }
  }, [previewSearch, selectedDeviceFilter, parsedRows]);

  useEffect(() => {
    if (!uploadSummary || uploadError) return;
    toast.success('Upload successful. Use the search box and device dropdown below to show matching rows.');
    fetchDashboardData();
  }, [uploadSummary, uploadError]);

  const fetchDashboardData = async () => {
    try {
      const [assetsRes, ticketsRes, softwareRes, networkRes, excelStatsRes] = await Promise.all([
        api.get('/assets'),
        api.get('/tickets'),
        api.get('/software'),
        api.get('/network'),
        api.get('/excel/stats'),
      ]);

      const assets = assetsRes.data;
      const tickets = ticketsRes.data;
      const software = softwareRes.data;
      const networkDevices = networkRes.data;
      const excelStats = excelStatsRes.data;

      setStats({
        totalAssets: assets.length,
        workingAssets: assets.filter(a => a.status === 'Working').length,
        damagedAssets: assets.filter(a => a.status === 'Damaged').length,
        openTickets: tickets.filter(t => t.status === 'Open').length,
        totalTickets: tickets.length,
        totalSoftware: software.length,
        onlineDevices: networkDevices.filter(d => d.status === 'Online').length,
        totalNetworkDevices: networkDevices.length,
        expiringLicenses: software.filter(s => {
          if (!s.licenseExpiry) return false;
          const days = Math.ceil((new Date(s.licenseExpiry) - new Date()) / (1000 * 60 * 60 * 24));
          return days <= 30 && days > 0;
        }).length,
      });

      if (excelStats && excelStats.success) {
        setExcelImportStats({
          totalEmployees: excelStats.totalEmployees || 0,
          workingDevices: excelStats.workingDevices || 0,
          nonWorkingDevices: excelStats.nonWorkingDevices || 0,
          totalImportedRows: excelStats.totalImportedRows || 0,
        });
      }
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getRoleBasedWidgets = () => {
    const baseWidgets = [
      {
        title: 'Imported Employees',
        value: excelImportStats.totalEmployees,
        icon: Users,
        color: 'text-cyan-400',
        bgColor: 'bg-cyan-500/10'
      },
      {
        title: 'Working Devices',
        value: excelImportStats.workingDevices,
        icon: CheckCircle,
        color: 'text-green-400',
        bgColor: 'bg-green-500/10'
      },
      {
        title: 'Not Working Devices',
        value: excelImportStats.nonWorkingDevices,
        icon: AlertTriangle,
        color: 'text-red-400',
        bgColor: 'bg-red-500/10'
      }
    ];

    if (['Admin', 'Technician', 'Manager'].includes(user?.role)) {
      baseWidgets.push(
        {
          title: 'Open Tickets',
          value: stats.openTickets || 0,
          icon: Ticket,
          color: 'text-orange-400',
          bgColor: 'bg-orange-500/10'
        },
        {
          title: 'Total Tickets',
          value: stats.totalTickets || 0,
          icon: Ticket,
          color: 'text-purple-400',
          bgColor: 'bg-purple-500/10'
        }
      );
    }

    if (['Admin', 'Manager'].includes(user?.role)) {
      baseWidgets.push(
        {
          title: 'Software Licenses',
          value: stats.totalSoftware || 0,
          icon: Monitor,
          color: 'text-cyan-400',
          bgColor: 'bg-cyan-500/10'
        },
        {
          title: 'Expiring Licenses',
          value: stats.expiringLicenses || 0,
          icon: Clock,
          color: 'text-yellow-400',
          bgColor: 'bg-yellow-500/10'
        },
        {
          title: 'Online Devices',
          value: stats.onlineDevices || 0,
          icon: Network,
          color: 'text-green-400',
          bgColor: 'bg-green-500/10'
        }
      );
    }

    return baseWidgets;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-14 w-14 border-4 border-slate-800 border-t-cyan-400/80"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2rem] border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950/95 p-8 shadow-[0_30px_90px_rgba(15,23,42,0.4)]">
        <div className="pointer-events-none absolute left-0 top-0 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-3xl animate-float" />
        <div className="pointer-events-none absolute right-0 top-16 h-72 w-72 translate-x-1/4 rounded-full bg-orange-500/10 blur-3xl animate-float" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950 to-transparent" />

        <div className="relative grid gap-8 lg:grid-cols-[1.5fr_0.9fr] lg:items-center">
          <div className="space-y-5">
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-4 py-2 text-xs uppercase tracking-[0.35em] text-cyan-200 shadow-glow">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              Live analytics
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">IT Asset Dashboard For Mega Phamer Group of Company</h1>
            <p className="max-w-3xl text-lg text-slate-300/90">A modern command center for asset visibility, ticket flow, and Excel import intelligence — now with animated insights and a polished visual surface.</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="glass-card rounded-3xl border border-slate-700/80 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Imported employees</p>
                <p className="mt-3 text-3xl font-semibold text-white">{excelImportStats.totalEmployees}</p>
              </div>
              <div className="glass-card rounded-3xl border border-slate-700/80 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Working devices</p>
                <p className="mt-3 text-3xl font-semibold text-white">{excelImportStats.workingDevices}</p>
              </div>
              <div className="glass-card rounded-3xl border border-slate-700/80 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Open tickets</p>
                <p className="mt-3 text-3xl font-semibold text-white">{stats.openTickets || 0}</p>
              </div>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-slate-700/80 bg-slate-950/90 p-6 shadow-glow backdrop-blur-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Signed in as</p>
                <p className="mt-2 text-xl font-semibold text-white">{user?.fullName || 'Guest'}</p>
              </div>
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-300 shadow-neon">
                <Users className="h-7 w-7" />
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-3xl bg-slate-900/75 p-4 text-sm text-slate-300">
                <p className="text-slate-400">Device status</p>
                <p className="mt-2 text-2xl font-semibold text-white">{excelImportStats.workingDevices + excelImportStats.nonWorkingDevices}</p>
              </div>
              <div className="rounded-3xl bg-slate-900/75 p-4 text-sm text-slate-300">
                <p className="text-slate-400">Imported rows</p>
                <p className="mt-2 text-2xl font-semibold text-white">{excelImportStats.totalImportedRows}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <div className="space-y-6">
          <div className="rounded-[2rem] border border-slate-800 bg-sidebar-dark/95 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.25)]">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Overview</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">System metrics at a glance</h2>
              </div>
              <div className="inline-flex gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-4 py-2 text-sm text-slate-200">
                <TrendingUp className="h-4 w-4 text-cyan-300" />
                Real-time refresh
              </div>
            </div>
            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {getRoleBasedWidgets().map((widget, index) => {
                const Icon = widget.icon;
                return (
                  <div key={index} className="glass-card group rounded-[1.75rem] border border-slate-700/80 p-5 transition duration-300 hover:-translate-y-1 hover:border-cyan-500/40 hover:shadow-glow">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{widget.title}</p>
                        <p className="mt-4 text-3xl font-semibold text-white">{widget.value}</p>
                      </div>
                      <div className={`flex h-14 w-14 items-center justify-center rounded-3xl ${widget.bgColor} transition duration-300 group-hover:scale-105`}>
                        <Icon className={`h-7 w-7 ${widget.color}`} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-800 bg-sidebar-dark/95 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.25)]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Excel preview</p>
                <h2 className="mt-2 text-xl font-semibold text-white">Search, filter, and inspect records instantly.</h2>
              </div>
              <div className="rounded-full bg-slate-900/70 px-4 py-2 text-sm text-slate-300">Preview only, local mode</div>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
              <label className="flex items-center gap-3 rounded-3xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-200 cursor-pointer transition hover:border-cyan-500/40">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleExcelFileChange}
                  className="hidden"
                />
                <UploadCloud className="h-5 w-5 text-cyan-300" />
                <span className="text-sm font-medium">{excelFile?.name || 'Choose Excel file'}</span>
              </label>
              <button
                onClick={handleExcelUpload}
                disabled={uploadLoading}
                className="inline-flex items-center justify-center gap-2 rounded-3xl bg-primary-accent px-5 py-3 text-sm font-semibold text-text-main transition hover:bg-hover-orange disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploadLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                {uploadLoading ? 'Uploading…' : 'Upload Excel'}
              </button>
            </div>

            {parsedRows.length > 0 ? (
              <div className="mt-6 overflow-hidden rounded-[1.75rem] border border-slate-700 bg-slate-950/90 p-4 shadow-[0_15px_40px_rgba(15,23,42,0.16)]">
                <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
                  <div>
                    <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Filtered Excel data</p>
                    <p className="mt-1 text-sm text-slate-400">Search by USER NAME or MPIT-NO, then filter by device.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-slate-200">
                      <Search className="h-4 w-4 text-slate-400" />
                      <input
                        type="search"
                        placeholder="Search by USER NAME or MPIT-NO"
                        value={previewSearch}
                        onChange={(event) => setPreviewSearch(event.target.value)}
                        className="w-full bg-transparent text-slate-100 outline-none placeholder:text-slate-500"
                      />
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-slate-200">
                      <label htmlFor="device-filter" className="text-slate-400 text-sm whitespace-nowrap">Device</label>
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
                  </div>
                </div>

                {showResults ? (
                  <div className="mt-4 overflow-x-auto rounded-[1.5rem] border border-slate-800 bg-slate-950/95">
                    <table className="min-w-full text-sm text-slate-100">
                      <thead className="bg-slate-900/95">
                        <tr>
                          {headersToRender.map((header) => (
                            <th key={header} className="border-b border-slate-800 px-3 py-3 text-left font-semibold text-slate-400 uppercase">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPreviewRows.slice(0, 50).map((row, rowIndex) => {
                          const rowClass = isNonWorkingRow(row) && selectedDeviceFilter === 'All devices'
                            ? 'not-working-row border-b border-red-500/20'
                            : rowIndex % 2 === 0
                              ? 'bg-slate-950/40'
                              : 'bg-slate-950/10';
                          const tdTextClass = isNonWorkingRow(row) && selectedDeviceFilter === 'All devices' ? 'text-inherit' : 'text-slate-200';
                          return (
                            <tr key={rowIndex} className={rowClass}>
                              {headersToRender.map((header) => (
                                <td key={`${rowIndex}-${header}`} className={`border-b border-slate-800 px-3 py-3 align-top ${tdTextClass}`}>
                                  {String(row[header] ?? '')}
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="mt-4 rounded-3xl border border-dashed border-slate-700 bg-slate-950/70 p-6 text-slate-400">
                    Search or select a device to display the parsed Excel results here.
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 rounded-[1.75rem] border border-dashed border-slate-700 bg-slate-950/80 p-8 text-center text-slate-400">
                No preview available yet. Upload an Excel file to explore the local dataset.
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-6">
          <div className="glass-card rounded-[2rem] border border-slate-700/80 p-6 shadow-glow">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Insight</p>
                <h3 className="mt-3 text-xl font-semibold text-white">Fast filtering</h3>
              </div>
              <div className="rounded-3xl bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">Live</div>
            </div>
            <p className="mt-4 text-slate-300">Use the search and device dropdown to instantly expose the most relevant imported rows without leaving the dashboard.</p>
          </div>

          <div className="glass-card rounded-[2rem] border border-slate-700/80 p-6 shadow-glow">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Status</p>
                <h3 className="mt-3 text-xl font-semibold text-white">Growing visibility</h3>
              </div>
              <Wrench className="h-7 w-7 text-orange-300" />
            </div>
            <p className="mt-4 text-slate-300">Asset, ticket, license, and network totals are surfaced in a single responsive view with animated card motion.</p>
          </div>
        </aside>
      </section>
    </div>
  );
};

export default Dashboard;

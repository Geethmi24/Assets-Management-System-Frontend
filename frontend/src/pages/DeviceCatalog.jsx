import { useEffect, useMemo, useState } from 'react';
import { Layers, Search, Loader2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const DeviceCatalog = () => {
  const [assets, setAssets] = useState([]);
  const [excelDevices, setExcelDevices] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadDevices = async () => {
      setLoading(true);
      try {
        const [assetsRes, excelRes] = await Promise.all([
          api.get('/assets'),
          api.get('/excel/devices'),
        ]);

        setAssets(assetsRes.data || []);
        setExcelDevices((excelRes.data && excelRes.data.devices) || []);
      } catch (error) {
        console.error('Device catalog load failed', error);
        toast.error('Unable to load device catalog.');
      } finally {
        setLoading(false);
      }
    };

    loadDevices();
  }, []);

  const categories = useMemo(() => {
    const categorySet = new Set(['All']);
    assets.forEach((asset) => {
      if (asset.category && String(asset.category).trim() !== '') {
        categorySet.add(String(asset.category).trim());
      }
    });
    excelDevices.forEach((device) => {
      if (device.category && String(device.category).trim() !== '') {
        categorySet.add(String(device.category).trim());
      }
    });
    return Array.from(categorySet).sort((a, b) => a.localeCompare(b));
  }, [assets, excelDevices]);

  useEffect(() => {
    if (selectedCategory !== 'All' && !categories.includes(selectedCategory)) {
      setSelectedCategory('All');
    }
  }, [categories, selectedCategory]);

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredSavedDevices = useMemo(() => {
    return assets.filter((device) => {
      const matchesCategory =
        selectedCategory === 'All' || String(device.category || '').trim() === selectedCategory;
      if (!matchesCategory) return false;

      if (!normalizedSearch) return true;

      return [
        device.mpitNumber,
        device.tagId,
        device.serialNumber,
        device.brand,
        device.model,
        device.category,
        device.currentUser,
        device.department,
        device.status,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedSearch));
    });
  }, [assets, selectedCategory, normalizedSearch]);

  const filteredImportedDevices = useMemo(() => {
    return excelDevices.filter((device) => {
      const matchesCategory =
        selectedCategory === 'All' || String(device.category || '').trim() === selectedCategory;
      if (!matchesCategory) return false;

      if (!normalizedSearch) return true;

      return [
        device.mpitNumber,
        device.tagId,
        device.serialNumber,
        device.brand,
        device.model,
        device.category,
        device.currentUser,
        device.department,
        device.status,
        device.sourceFile,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedSearch));
    });
  }, [excelDevices, selectedCategory, normalizedSearch]);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-950/95 p-8 shadow-xl shadow-slate-950/20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-slate-950">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-white">Device Catalog</h1>
              <p className="mt-2 text-sm text-slate-400">
                View saved database devices and imported Excel devices side by side.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="rounded-3xl bg-slate-900/95 px-3 py-2 text-slate-200">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Saved devices</p>
              <p className="mt-1 text-lg font-semibold text-white">{assets.length}</p>
            </div>
            <div className="rounded-3xl bg-slate-900/95 px-3 py-2 text-slate-200">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Imported Excel devices</p>
              <p className="mt-1 text-lg font-semibold text-white">{excelDevices.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-950/95 p-6 shadow-xl shadow-slate-950/20">
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="space-y-2">
            <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Filter devices</p>
            <p className="text-slate-400">Select a category to view each source separately. Use search to narrow results within the selected category.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-slate-300">Category</span>
              <select
                value={selectedCategory}
                onChange={(event) => setSelectedCategory(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-orange-500"
              >
                {categories.map((category) => (
                  <option key={category} value={category} className="bg-slate-950 text-slate-100">
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-300">Search within category</span>
              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search MPIT, Tag, Model, User..."
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/95 py-3 pl-11 pr-4 text-slate-100 outline-none focus:border-orange-500"
                />
              </div>
            </label>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-3xl border border-slate-700 bg-slate-950/95 p-6 shadow-xl shadow-slate-950/20">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white">Saved Database Devices</h2>
              <p className="text-sm text-slate-400">Devices stored in the assets database.</p>
            </div>
            <div className="rounded-full bg-slate-900/90 px-4 py-2 text-sm text-slate-200">
              {filteredSavedDevices.length} result{filteredSavedDevices.length !== 1 ? 's' : ''}
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[240px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
            </div>
          ) : filteredSavedDevices.length === 0 ? (
            <div className="rounded-3xl border border-slate-700 bg-slate-900/80 p-8 text-center text-slate-400">
              No saved devices found for the selected category.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm text-slate-200">
                <thead className="border-b border-slate-700 text-slate-400 text-xs uppercase tracking-[0.18em]">
                  <tr>
                    <th className="px-3 py-2">MPIT</th>
                    <th className="px-3 py-2">Tag ID</th>
                    <th className="px-3 py-2">Serial</th>
                    <th className="px-3 py-2">Brand / Model</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">User</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSavedDevices.map((device) => (
                    <tr key={device._id} className="border-b border-slate-800 hover:bg-slate-900/80">
                      <td className="px-3 py-2 text-slate-100">{device.mpitNumber || '—'}</td>
                      <td className="px-3 py-2">{device.tagId || '—'}</td>
                      <td className="px-3 py-2">{device.serialNumber || '—'}</td>
                      <td className="px-3 py-2">{[device.brand, device.model].filter(Boolean).join(' / ') || '—'}</td>
                      <td className="px-3 py-2">{device.category || '—'}</td>
                      <td className="px-3 py-2">{device.currentUser || '—'}</td>
                      <td className="px-3 py-2">{device.status || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-slate-700 bg-slate-950/95 p-6 shadow-xl shadow-slate-950/20">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white">Imported Excel Devices</h2>
              <p className="text-sm text-slate-400">Devices imported from Excel files.</p>
            </div>
            <div className="rounded-full bg-slate-900/90 px-4 py-2 text-sm text-slate-200">
              {filteredImportedDevices.length} result{filteredImportedDevices.length !== 1 ? 's' : ''}
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[240px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
            </div>
          ) : filteredImportedDevices.length === 0 ? (
            <div className="rounded-3xl border border-slate-700 bg-slate-900/80 p-8 text-center text-slate-400">
              No imported Excel devices found for the selected category.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm text-slate-200">
                <thead className="border-b border-slate-700 text-slate-400 text-xs uppercase tracking-[0.18em]">
                  <tr>
                    <th className="px-3 py-2">MPIT</th>
                    <th className="px-3 py-2">Tag ID</th>
                    <th className="px-3 py-2">Serial</th>
                    <th className="px-3 py-2">Brand / Model</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">User</th>
                    <th className="px-3 py-2">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredImportedDevices.map((device) => (
                    <tr key={device._id} className="border-b border-slate-800 hover:bg-slate-900/80">
                      <td className="px-3 py-2 text-slate-100">{device.mpitNumber || '—'}</td>
                      <td className="px-3 py-2">{device.tagId || '—'}</td>
                      <td className="px-3 py-2">{device.serialNumber || '—'}</td>
                      <td className="px-3 py-2">{[device.brand, device.model].filter(Boolean).join(' / ') || '—'}</td>
                      <td className="px-3 py-2">{device.category || '—'}</td>
                      <td className="px-3 py-2">{device.currentUser || '—'}</td>
                      <td className="px-3 py-2">{device.sourceFile || 'Excel import'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default DeviceCatalog;

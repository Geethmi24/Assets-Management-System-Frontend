import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCategories } from '../context/CategoriesContext';
import { useExcel } from '../context/ExcelContext';
import { useAssets } from '../context/AssetContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Loader2 } from 'lucide-react';

const AddAsset = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { brands: contextBrands, warrantyCompanies, billCompanies } = useCategories();
  const { parsedRows } = useExcel();
  const { signalAssetUpdate } = useAssets();
  
  const [loading, setLoading] = useState(false);
  const [brands, setBrands] = useState([]);
  const [fetchingMpit, setFetchingMpit] = useState(false);
  const [formData, setFormData] = useState({
    mpitNumber: '',
    name: '',
    category: '',
    brand: '',
    model: '',
    serialNumber: '',
    tagId: '',
    purchaseDate: '',
    warrantyExpireDate: '',
    warrantyCompany: '',
    billCompany: '',
    condition: '',
    status: 'Working',
  });

  // Update local brands when context changes (real-time updates)
  useEffect(() => {
    setBrands(contextBrands.map(b => b.brandName));
  }, [contextBrands]);

  const nextExcelMpit = useMemo(() => {
    const rowsWithMpit = parsedRows
      .map((row) => String(row['MPIT-NO'] ?? '').trim())
      .filter((mpit) => mpit);

    if (!rowsWithMpit.length) return null;

    const parsedList = rowsWithMpit
      .map((mpit) => {
        const match = mpit.match(/^(.+?)-(\d+)$/i);
        if (!match) return null;
        return {
          prefix: match[1],
          number: parseInt(match[2], 10),
          width: match[2].length,
        };
      })
      .filter(Boolean);

    if (!parsedList.length) return null;

    // Find the globally highest MPIT number across all prefixes
    const highestEntry = parsedList.reduce((max, current) => {
      if (current.number > max.number) return current;
      // On tie, prefer the one with matching prefix for consistency
      if (current.number === max.number && current.prefix === max.prefix) return current;
      return max;
    });

    // If multiple prefixes exist, find the most common one as the target prefix
    const prefixGroups = parsedList.reduce((groups, item) => {
      const key = `${item.prefix}-${item.width}`;
      if (!groups[key]) groups[key] = { prefix: item.prefix, width: item.width, count: 0 };
      groups[key].count += 1;
      return groups;
    }, {});

    const targetPrefix = Object.values(prefixGroups).sort((a, b) => b.count - a.count)[0];

    // Increment the globally highest number in the target prefix's format
    const nextNumber = highestEntry.number + 1;
    const width = targetPrefix.width || String(nextNumber).length;

    return `${targetPrefix.prefix}-${String(nextNumber).padStart(width, '0')}`;
  }, [parsedRows]);

  useEffect(() => {
    const fetchNextMpit = async () => {
      setFetchingMpit(true);
      try {
        if (nextExcelMpit) {
          setFormData((prev) => ({ ...prev, mpitNumber: nextExcelMpit }));
        } else {
          const response = await api.get('/assets/next-mpit');
          if (response.data?.nextMpitNumber) {
            setFormData((prev) => ({ ...prev, mpitNumber: response.data.nextMpitNumber }));
          }
        }
      } catch (error) {
        console.error('Unable to fetch next MPIT number:', error);
      } finally {
        setFetchingMpit(false);
      }
    };

    fetchNextMpit();
  }, [nextExcelMpit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate required fields
    if (
      !formData.mpitNumber.trim() ||
      !formData.name.trim() ||
      !formData.category ||
      !formData.serialNumber.trim() ||
      !formData.tagId.trim() ||
      !formData.condition ||
      !formData.status
    ) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const submitData = {
        ...formData,
        purchaseDate: formData.purchaseDate ? new Date(formData.purchaseDate) : null,
        warrantyExpireDate: formData.warrantyExpireDate ? new Date(formData.warrantyExpireDate) : null,
      };

      await api.post('/assets', submitData);
      signalAssetUpdate();
      toast.success('Asset added successfully!');
      navigate('/assets');
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to add asset. Please try again.';
      toast.error(errorMessage);
      console.error('Error adding asset:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/assets')}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-100 transition hover:bg-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-semibold text-slate-100">Add Device Asset Details</h2>
          <p className="mt-1 text-slate-400">Enter the asset information below</p>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 shadow-lg shadow-slate-950/25">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* First Row */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Asset ID */}
            <div>
              <label htmlFor="mpitNumber" className="block text-sm font-medium text-slate-100 mb-2">
                Asset ID <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="mpitNumber"
                name="mpitNumber"
                value={formData.mpitNumber}
                onChange={handleChange}
                placeholder={fetchingMpit ? 'Generating Asset ID…' : 'e.g., MPIT-001'}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 placeholder:text-slate-500 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
                required
                readOnly
              />
              <p className="text-xs text-slate-500 mt-1">Asset ID is generated automatically and guaranteed unique.</p>
            </div>

            {/* Device Name */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-slate-100 mb-2">
                Device Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g., Dell Laptop"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 placeholder:text-slate-500 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
                required
              />
            </div>
          </div>

          {/* Second Row */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Device Type */}
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-slate-100 mb-2">
                Device Type <span className="text-red-400">*</span>
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
                required
              >
                <option value="">Select Device Type</option>
                <option value="Laptop">Laptop</option>
                <option value="PC">PC</option>
                <option value="Monitor">Monitor</option>
                <option value="Printer">Printer</option>
                <option value="Router">Router</option>
                <option value="Switch">Switch</option>
                <option value="Tablet">Tablet</option>
                <option value="Phone">Phone</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Brand */}
            <div>
              <label htmlFor="brand" className="block text-sm font-medium text-slate-100 mb-2">
                Brand
              </label>
              <select
                id="brand"
                name="brand"
                value={formData.brand}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
              >
                <option value="">Select a brand</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Warranty Company and Bill Company Row */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Warranty Company */}
            <div>
              <label htmlFor="warrantyCompany" className="block text-sm font-medium text-slate-100 mb-2">
                Warranty Company
              </label>
              <select
                id="warrantyCompany"
                name="warrantyCompany"
                value={formData.warrantyCompany}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
              >
                <option value="">Select warranty company</option>
                {warrantyCompanies.map((company) => (
                  <option key={company._id} value={company.warrantyCompanyName}>
                    {company.warrantyCompanyName}
                  </option>
                ))}
              </select>
            </div>

            {/* Bill Company */}
            <div>
              <label htmlFor="billCompany" className="block text-sm font-medium text-slate-100 mb-2">
                Bill Company
              </label>
              <select
                id="billCompany"
                name="billCompany"
                value={formData.billCompany}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
              >
                <option value="">Select bill company</option>
                {billCompanies.map((company) => (
                  <option key={company._id} value={company.billCompanyName}>
                    {company.billCompanyName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Third Row */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Model */}
            <div>
              <label htmlFor="model" className="block text-sm font-medium text-slate-100 mb-2">
                Model
              </label>
              <input
                type="text"
                id="model"
                name="model"
                value={formData.model}
                onChange={handleChange}
                placeholder="e.g., XPS 13"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 placeholder:text-slate-500 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
              />
            </div>

            {/* Serial Number */}
            <div>
              <label htmlFor="serialNumber" className="block text-sm font-medium text-slate-100 mb-2">
                Serial Number <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="serialNumber"
                name="serialNumber"
                value={formData.serialNumber}
                onChange={handleChange}
                placeholder="e.g., SN123456"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 placeholder:text-slate-500 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
                required
              />
            </div>
          </div>

          {/* Fourth Row */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Asset Tag Number */}
            <div>
              <label htmlFor="tagId" className="block text-sm font-medium text-slate-100 mb-2">
                Asset Tag Number <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="tagId"
                name="tagId"
                value={formData.tagId}
                onChange={handleChange}
                placeholder="e.g., TAG-001"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 placeholder:text-slate-500 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
                required
              />
            </div>

            {/* Purchase Date */}
            <div>
              <label htmlFor="purchaseDate" className="block text-sm font-medium text-slate-100 mb-2">
                Purchase Date
              </label>
              <input
                type="date"
                id="purchaseDate"
                name="purchaseDate"
                value={formData.purchaseDate}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
              />
            </div>
          </div>

          {/* Fifth Row */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Warranty Expiry Date */}
            <div>
              <label htmlFor="warrantyExpireDate" className="block text-sm font-medium text-slate-100 mb-2">
                Warranty Expiry Date
              </label>
              <input
                type="date"
                id="warrantyExpireDate"
                name="warrantyExpireDate"
                value={formData.warrantyExpireDate}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
              />
            </div>

            {/* Condition */}
            <div>
              <label htmlFor="condition" className="block text-sm font-medium text-slate-100 mb-2">
                Condition <span className="text-red-400">*</span>
              </label>
              <select
                id="condition"
                name="condition"
                value={formData.condition}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
                required
              >
                <option value="">Select Condition</option>
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Poor">Poor</option>
              </select>
            </div>
          </div>

          {/* Sixth Row */}
          <div className="grid gap-4 md:grid-cols-1">
            {/* Status */}
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-slate-100 mb-2">
                Status <span className="text-red-400">*</span>
              </label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition hover:border-slate-600 focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/20"
                required
              >
                <option value="">Select Status</option>
                <option value="Working">Working</option>
                <option value="Damaged">Damaged</option>
                <option value="Repairing">Repairing</option>
                <option value="Retired">Retired</option>
                <option value="In Stock">In Stock</option>
              </select>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-6">
            <button
              type="button"
              onClick={() => navigate('/assets')}
              className="flex-1 rounded-full border border-slate-700 bg-slate-950 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-primary-accent px-4 py-3 text-sm font-semibold text-text-main transition hover:bg-hover-orange disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Adding Asset…
                </>
              ) : (
                'Add Asset'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddAsset;

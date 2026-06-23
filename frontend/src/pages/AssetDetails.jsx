import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, Trash2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const fieldLabels = {
  mpitNumber: 'Asset ID (MPIT-NO)',
  name: 'Device Name',
  category: 'Device Type',
  brand: 'Brand',
  model: 'Model',
  serialNumber: 'Serial Number',
  tagId: 'Asset Tag',
  currentUser: 'Username',
  assignedEmployee: 'Assigned Employee',
  department: 'Department',
  location: 'Location',
  status: 'Working Status',
  purchaseDate: 'Purchase Date',
  warrantyExpireDate: 'Warranty Expiry',
  warrantyCompany: 'Warranty Company',
  billCompany: 'Bill Company',
  price: 'Price',
  condition: 'Condition',
  itemInfo: 'Item Info',
  processor: 'Processor',
  ram: 'RAM',
  hdd: 'HDD',
  ssd: 'SSD',
  monitor: 'Monitor',
  keyboard: 'Keyboard',
  mouse: 'Mouse',
  os: 'Operating System',
  ups: 'UPS',
  notes: 'Notes',
  createdAt: 'Created At',
  updatedAt: 'Updated At',
};

const formatValue = (key, value) => {
  if (!value && value !== 0) return '';
  if (key === 'purchaseDate' || key === 'warrantyExpireDate' || key === 'createdAt' || key === 'updatedAt') {
    return value ? new Date(value).toLocaleDateString() : '';
  }
  if (key === 'price') {
    return Number(value).toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
  }
  if (key === 'assignedEmployee' && typeof value === 'object' && value !== null) {
    return value.fullName || value.username || value.employeeId || 'Assigned employee';
  }
  return String(value);
};

const AssetDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchAsset = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/assets/${encodeURIComponent(id)}`);
        setAsset(response.data);
      } catch (error) {
        toast.error('Unable to load asset details.');
      } finally {
        setLoading(false);
      }
    };

    fetchAsset();
  }, [id]);

  const assetFields = useMemo(() => {
    if (!asset) return [];
    return Object.entries(asset)
      .filter(([key, value]) => key !== '__v' && key !== '_id' && key !== 'image' && key !== 'qrCode' && value !== null && value !== undefined && value !== '')
      .map(([key, value]) => ({ label: fieldLabels[key] || key, value: formatValue(key, value) }));
  }, [asset]);

  const handleDelete = async () => {
    if (!asset) return;
    const confirmed = window.confirm('Are you sure you want to permanently delete this device asset? This action cannot be undone.');
    if (!confirmed) return;

    setDeleting(true);
    try {
      await api.delete(`/assets/${asset._id}`);
      toast.success('Asset deleted successfully.');
      navigate('/assets');
    } catch (error) {
      toast.error('Unable to delete asset.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8 shadow-lg shadow-slate-950/20 text-slate-400">
        Loading asset details...
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8 shadow-lg shadow-slate-950/20 text-slate-400">
        Asset record not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8 shadow-lg shadow-slate-950/20">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-slate-100">Asset Details</h2>
            <p className="mt-2 text-slate-400">Full device information for {asset.name || asset.mpitNumber}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/assets')}
              className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-100 transition hover:bg-slate-900"
            >
              <ArrowLeft size={16} /> Back
            </button>
            <button
              type="button"
              onClick={() => navigate(`/assets/edit/${asset._id}`)}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              <Edit3 size={16} /> Edit
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 size={16} /> {deleting ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 text-slate-200">
        <div className="grid gap-6 lg:grid-cols-2">
          {assetFields.map(({ label, value }) => (
            <div key={label} className="rounded-2xl border border-slate-700 bg-slate-950/80 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</p>
              <p className="mt-2 text-slate-100 whitespace-pre-wrap">{value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AssetDetails;

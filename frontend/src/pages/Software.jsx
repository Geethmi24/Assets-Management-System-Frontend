import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Search, Eye, Edit, Trash2, AlertTriangle } from 'lucide-react';

const Software = () => {
  const [software, setSoftware] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchSoftware();
  }, []);

  const fetchSoftware = async () => {
    try {
      const response = await api.get('/software');
      setSoftware(response.data);
    } catch (error) {
      toast.error('Failed to fetch software');
    } finally {
      setLoading(false);
    }
  };

  const filteredSoftware = software.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.version.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isExpiringSoon = (expiryDate) => {
    if (!expiryDate) return false;
    const now = new Date();
    const expiry = new Date(expiryDate);
    const daysUntilExpiry = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
  };

  const isExpired = (expiryDate) => {
    if (!expiryDate) return false;
    return new Date(expiryDate) < new Date();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-100">Software Management</h1>
        <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-lg text-white transition-colors">
          <Plus size={18} />
          Add Software
        </button>
      </div>

      <div className="flex gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search software..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSoftware.map((item) => (
          <div key={item._id} className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-100">{item.name}</h3>
                <p className="text-sm text-slate-400">v{item.version || 'N/A'}</p>
              </div>
              <div className="flex items-center gap-2">
                {isExpired(item.licenseExpiry) && (
                  <AlertTriangle className="text-red-500" size={18} />
                )}
                {isExpiringSoon(item.licenseExpiry) && !isExpired(item.licenseExpiry) && (
                  <AlertTriangle className="text-yellow-500" size={18} />
                )}
                <div className="flex gap-1">
                  <button className="text-slate-400 hover:text-slate-100 p-1">
                    <Eye size={16} />
                  </button>
                  <button className="text-slate-400 hover:text-slate-100 p-1">
                    <Edit size={16} />
                  </button>
                  <button className="text-slate-400 hover:text-red-400 p-1">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-slate-400">License Expiry:</span>
                <span className={`text-sm ${isExpired(item.licenseExpiry) ? 'text-red-400' : isExpiringSoon(item.licenseExpiry) ? 'text-yellow-400' : 'text-slate-300'}`}>
                  {item.licenseExpiry ? new Date(item.licenseExpiry).toLocaleDateString() : 'N/A'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm text-slate-400">Authorized:</span>
                <span className={`text-sm ${item.authorized ? 'text-green-400' : 'text-red-400'}`}>
                  {item.authorized ? 'Yes' : 'No'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm text-slate-400">Installed on:</span>
                <span className="text-sm text-slate-300">{item.installedOn?.length || 0} assets</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredSoftware.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-400">No software found matching your search.</p>
        </div>
      )}
    </div>
  );
};

export default Software;

import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Search, Eye, Edit, Trash2, Wifi, WifiOff } from 'lucide-react';

const Network = () => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    fetchDevices();
  }, []);

  const fetchDevices = async () => {
    try {
      const response = await api.get('/network');
      setDevices(response.data);
    } catch (error) {
      toast.error('Failed to fetch network devices');
    } finally {
      setLoading(false);
    }
  };

  const filteredDevices = devices.filter(device => {
    const matchesSearch = device.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         device.ipAddress.includes(searchTerm) ||
                         device.macAddress.includes(searchTerm);
    const matchesStatus = statusFilter === 'All' || device.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'Online': return 'text-green-400';
      case 'Offline': return 'text-red-400';
      case 'Maintenance': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Online': return <Wifi className="text-green-400" size={18} />;
      case 'Offline': return <WifiOff className="text-red-400" size={18} />;
      case 'Maintenance': return <Wifi className="text-yellow-400" size={18} />;
      default: return <WifiOff className="text-gray-400" size={18} />;
    }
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
        <h1 className="text-2xl font-bold text-slate-100">Network Monitoring</h1>
        <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-lg text-white transition-colors">
          <Plus size={18} />
          Add Device
        </button>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="flex-1 min-w-64">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search devices..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="All">All Status</option>
          <option value="Online">Online</option>
          <option value="Offline">Offline</option>
          <option value="Maintenance">Maintenance</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDevices.map((device) => (
          <div key={device._id} className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-100">{device.name}</h3>
                <p className="text-sm text-slate-400">{device.type}</p>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(device.status)}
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
                <span className="text-sm text-slate-400">IP Address:</span>
                <span className="text-sm text-slate-300 font-mono">{device.ipAddress}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm text-slate-400">MAC Address:</span>
                <span className="text-sm text-slate-300 font-mono">{device.macAddress || 'N/A'}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm text-slate-400">Status:</span>
                <span className={`text-sm font-medium ${getStatusColor(device.status)}`}>
                  {device.status}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm text-slate-400">Location:</span>
                <span className="text-sm text-slate-300">{device.location || 'N/A'}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm text-slate-400">Last Seen:</span>
                <span className="text-sm text-slate-300">
                  {new Date(device.lastSeen).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredDevices.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-400">No network devices found matching your criteria.</p>
        </div>
      )}
    </div>
  );
};

export default Network;

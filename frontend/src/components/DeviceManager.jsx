import React, { useState, useEffect } from 'react';
import { useDeviceHistory } from '../context/DeviceHistoryContext';
import { Plus, Trash2, AlertCircle, Save, History } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const DeviceManager = ({ assetId, assetCurrentUser }) => {
  const { devices, deviceHistory, fetchAssetDevices, fetchDeviceHistory, recordDeviceUsage } = useDeviceHistory();
  const [loading, setLoading] = useState(false);
  const [allNetworkDevices, setAllNetworkDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [editingDeviceId, setEditingDeviceId] = useState(null);
  const [formData, setFormData] = useState({
    currentUser: '',
    errorNotes: '',
    deviceStatus: 'Working',
    notes: ''
  });

  useEffect(() => {
    if (assetId) {
      fetchAssetDevices(assetId);
      fetchDeviceHistory(assetId);
      fetchAllNetworkDevices();
    }
  }, [assetId, fetchAssetDevices, fetchDeviceHistory]);

  const fetchAllNetworkDevices = async () => {
    try {
      const response = await api.get('/network');
      // Filter out devices already associated with this asset
      const availableDevices = response.data.filter(
        device => !device.asset || device.asset === assetId
      );
      setAllNetworkDevices(availableDevices);
    } catch (error) {
      console.error('Error fetching network devices:', error);
    }
  };

  const handleAddDevice = async () => {
    if (!selectedDeviceId) {
      toast.error('Please select a device');
      return;
    }

    try {
      setLoading(true);
      await api.post(`/device-history/asset/${assetId}/link`, {
        networkDeviceId: selectedDeviceId
      });
      toast.success('Device linked successfully');
      setSelectedDeviceId(null);
      fetchAssetDevices(assetId);
      fetchAllNetworkDevices();
    } catch (error) {
      toast.error('Failed to link device');
    } finally {
      setLoading(false);
    }
  };

  const handleEditDevice = (device) => {
    setEditingDeviceId(device._id);
    setFormData({
      currentUser: device.currentUser || '',
      errorNotes: device.errorNotes || '',
      deviceStatus: device.deviceStatus || 'Working',
      notes: ''
    });
  };

  const handleSaveDeviceUsage = async (deviceId) => {
    try {
      setLoading(true);
      await recordDeviceUsage({
        assetId,
        networkDeviceId: deviceId,
        currentUser: formData.currentUser || assetCurrentUser,
        errorNotes: formData.errorNotes,
        deviceStatus: formData.deviceStatus,
        notes: formData.notes
      });
      
      setEditingDeviceId(null);
      setFormData({
        currentUser: '',
        errorNotes: '',
        deviceStatus: 'Working',
        notes: ''
      });
      
      fetchAssetDevices(assetId);
      fetchDeviceHistory(assetId);
    } catch (error) {
      console.error('Error saving device usage:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveDevice = async (deviceId) => {
    if (!confirm('Are you sure you want to unlink this device?')) return;
    
    try {
      setLoading(true);
      await api.delete(`/device-history/asset/${assetId}/device/${deviceId}`);
      toast.success('Device removed successfully');
      fetchAssetDevices(assetId);
      fetchAllNetworkDevices();
    } catch (error) {
      toast.error('Failed to remove device');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Device Section */}
      <div className="rounded-3xl border border-slate-700 bg-slate-950/80 p-6">
        <h3 className="text-lg font-semibold text-slate-100 mb-4">Associated Devices</h3>
        
        {devices.length === 0 ? (
          <p className="text-slate-400 text-sm mb-4">No devices linked to this asset</p>
        ) : null}

        {/* List of Associated Devices */}
        <div className="space-y-3 mb-6">
          {devices.map((device) => (
            <div key={device._id} className="border border-slate-700 rounded-2xl bg-slate-900/50 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-medium text-slate-100">{device.name}</h4>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      device.deviceStatus === 'Working' ? 'bg-green-900/30 text-green-300' :
                      device.deviceStatus === 'Damaged' ? 'bg-red-900/30 text-red-300' :
                      device.deviceStatus === 'Under Maintenance' ? 'bg-yellow-900/30 text-yellow-300' :
                      'bg-gray-900/30 text-gray-300'
                    }`}>
                      {device.deviceStatus || 'Working'}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 text-sm text-slate-300">
                    <div>
                      <p className="text-slate-500 text-xs">Type</p>
                      <p>{device.type}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-xs">IP Address</p>
                      <p>{device.ipAddress}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-xs">Current User</p>
                      <p className="font-medium">{device.currentUser || assetCurrentUser || 'Unassigned'}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-xs">MAC Address</p>
                      <p>{device.macAddress || 'N/A'}</p>
                    </div>
                  </div>

                  {device.previousUsers && device.previousUsers.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-700">
                      <p className="text-slate-500 text-xs mb-2">Previous Users</p>
                      <div className="space-y-1">
                        {device.previousUsers.slice(0, 3).map((user, idx) => (
                          <div key={idx} className="flex justify-between text-xs text-slate-400">
                            <span>{user.name}</span>
                            {user.assignedDate && (
                              <span>{new Date(user.assignedDate).toLocaleDateString()}</span>
                            )}
                          </div>
                        ))}
                        {device.previousUsers.length > 3 && (
                          <p className="text-xs text-slate-500">+{device.previousUsers.length - 3} more</p>
                        )}
                      </div>
                    </div>
                  )}

                  {device.errorNotes && (
                    <div className="mt-3 pt-3 border-t border-slate-700 flex items-start gap-2">
                      <AlertCircle size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-slate-500 text-xs">Error Notes</p>
                        <p className="text-red-300 text-sm">{device.errorNotes}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {editingDeviceId === device._id ? (
                    <>
                      <button
                        onClick={() => handleSaveDeviceUsage(device._id)}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-green-500 disabled:opacity-50"
                      >
                        <Save size={14} /> Save
                      </button>
                      <button
                        onClick={() => setEditingDeviceId(null)}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-900"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => handleEditDevice(device)}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-500"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleRemoveDevice(device._id)}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-red-500 disabled:opacity-50"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Edit Form */}
              {editingDeviceId === device._id && (
                <div className="mt-4 pt-4 border-t border-slate-700 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Current User</label>
                    <input
                      type="text"
                      value={formData.currentUser}
                      onChange={(e) => setFormData({ ...formData, currentUser: e.target.value })}
                      placeholder={assetCurrentUser || 'Device user'}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Device Status</label>
                    <select
                      value={formData.deviceStatus}
                      onChange={(e) => setFormData({ ...formData, deviceStatus: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="Working">Working</option>
                      <option value="Damaged">Damaged</option>
                      <option value="Under Maintenance">Under Maintenance</option>
                      <option value="Retired">Retired</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Error Notes</label>
                    <textarea
                      value={formData.errorNotes}
                      onChange={(e) => setFormData({ ...formData, errorNotes: e.target.value })}
                      placeholder="Note any errors or issues with the device..."
                      rows={3}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 text-sm outline-none focus:border-blue-500 resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Additional Notes</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Any additional notes..."
                      rows={2}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 text-sm outline-none focus:border-blue-500 resize-none"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Add New Device */}
        <div className="border-t border-slate-700 pt-4 space-y-3">
          <div className="flex gap-2">
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 text-sm outline-none focus:border-blue-500"
            >
              <option value="">Select a device to link...</option>
              {allNetworkDevices.map((device) => (
                <option key={device._id} value={device._id}>
                  {device.name} ({device.type}) - {device.ipAddress}
                </option>
              ))}
            </select>
            <button
              onClick={handleAddDevice}
              disabled={loading || !selectedDeviceId}
              className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus size={16} /> Add Device
            </button>
          </div>
        </div>
      </div>

      {/* Device History */}
      {deviceHistory.length > 0 && (
        <div className="rounded-3xl border border-slate-700 bg-slate-950/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
              <History size={18} /> Device History
            </h3>
            <button
              onClick={() => setShowHistoryModal(!showHistoryModal)}
              className="text-sm text-blue-400 hover:text-blue-300"
            >
              {showHistoryModal ? 'Hide' : 'Show All'}
            </button>
          </div>

          {showHistoryModal && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {deviceHistory.map((entry) => (
                <div key={entry._id} className="border border-slate-700 rounded-lg bg-slate-900/50 p-3">
                  <div className="flex items-start justify-between gap-2 text-sm">
                    <div className="flex-1">
                      <p className="font-medium text-slate-100">
                        {entry.networkDevice?.name || 'Unknown Device'}
                      </p>
                      <p className="text-slate-400 text-xs mt-1">
                        {entry.previousUser && `From: ${entry.previousUser} `}
                        → {entry.currentUser || 'Unassigned'}
                      </p>
                      {entry.errorNotes && (
                        <p className="text-red-300 text-xs mt-1 flex items-start gap-1">
                          <AlertCircle size={12} className="mt-0.5 flex-shrink-0" />
                          {entry.errorNotes}
                        </p>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DeviceManager;

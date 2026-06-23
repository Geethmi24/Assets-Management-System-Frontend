import React, { createContext, useContext, useState, useCallback } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const DeviceHistoryContext = createContext();

export const useDeviceHistory = () => {
  const context = useContext(DeviceHistoryContext);
  if (!context) {
    throw new Error('useDeviceHistory must be used within DeviceHistoryProvider');
  }
  return context;
};

export const DeviceHistoryProvider = ({ children }) => {
  const [devices, setDevices] = useState([]);
  const [deviceHistory, setDeviceHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchAssetDevices = useCallback(async (assetId) => {
    if (!assetId) return;
    try {
      setLoading(true);
      const response = await api.get(`/device-history/asset/${assetId}`);
      setDevices(response.data);
    } catch (error) {
      console.error('Error fetching devices:', error);
      toast.error('Failed to load devices');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDeviceHistory = useCallback(async (assetId) => {
    if (!assetId) return;
    try {
      setLoading(true);
      const response = await api.get(`/device-history/asset/${assetId}/history`);
      setDeviceHistory(response.data);
    } catch (error) {
      console.error('Error fetching device history:', error);
      toast.error('Failed to load device history');
    } finally {
      setLoading(false);
    }
  }, []);

  const recordDeviceUsage = useCallback(async (data) => {
    try {
      const response = await api.post('/device-history/record', data);
      toast.success('Device usage recorded successfully');
      return response.data;
    } catch (error) {
      console.error('Error recording device usage:', error);
      toast.error(error.response?.data?.message || 'Failed to record device usage');
      throw error;
    }
  }, []);

  const linkDeviceToAsset = useCallback(async (assetId, networkDeviceId) => {
    try {
      const response = await api.post(`/device-history/asset/${assetId}/link`, {
        networkDeviceId
      });
      toast.success('Device linked successfully');
      return response.data;
    } catch (error) {
      console.error('Error linking device:', error);
      toast.error('Failed to link device');
      throw error;
    }
  }, []);

  const unlinkDeviceFromAsset = useCallback(async (assetId, deviceId) => {
    try {
      await api.delete(`/device-history/asset/${assetId}/device/${deviceId}`);
      toast.success('Device unlinked successfully');
    } catch (error) {
      console.error('Error unlinking device:', error);
      toast.error('Failed to unlink device');
      throw error;
    }
  }, []);

  const value = {
    devices,
    deviceHistory,
    loading,
    fetchAssetDevices,
    fetchDeviceHistory,
    recordDeviceUsage,
    linkDeviceToAsset,
    unlinkDeviceFromAsset,
  };

  return (
    <DeviceHistoryContext.Provider value={value}>
      {children}
    </DeviceHistoryContext.Provider>
  );
};

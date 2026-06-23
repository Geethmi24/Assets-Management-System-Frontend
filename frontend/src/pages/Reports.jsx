import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const Reports = () => {
  const [assignments, setAssignments] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReportData();
  }, []);

  const formatDate = (value) => {
    if (!value) return 'N/A';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString();
  };

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const [assignmentsRes, maintenanceRes] = await Promise.all([
        api.get('/assets/assignments'),
        api.get('/maintenance'),
      ]);
      setAssignments(assignmentsRes.data || []);
      setMaintenance(maintenanceRes.data || []);
    } catch (error) {
      console.error('Failed to fetch report data:', error);
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-neon-blue">Reports</h1>
        <div className="text-center text-text-secondary">Loading report data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-neon-blue">Reports</h1>
        <p className="text-text-secondary mt-2">View all asset assignments and maintenance records in a centralized dashboard.</p>
      </div>

      {/* Summaries only: hide detailed rows */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glassmorphism rounded-lg p-6 text-center">
          <h2 className="text-2xl font-bold text-text-main mb-2">Asset Assignments</h2>
          <p className="text-4xl font-extrabold text-neon-blue">{assignments.length}</p>
          <p className="text-text-secondary mt-2">Total assignments (details removed)</p>
        </div>

        <div className="glassmorphism rounded-lg p-6 text-center">
          <h2 className="text-2xl font-bold text-text-main mb-2">Maintenance Records</h2>
          <p className="text-4xl font-extrabold text-neon-blue">{maintenance.length}</p>
          <p className="text-text-secondary mt-2">Total maintenance records (details removed)</p>
        </div>
      </div>
    </div>
  );
};

export default Reports;

import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Save, X, FileText } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import DeviceManager from '../components/DeviceManager';
import { DeviceHistoryProvider } from '../context/DeviceHistoryContext';

const EditAsset = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [asset, setAsset] = useState(location.state?.asset || null);
  const [formValues, setFormValues] = useState({});
  const [assignmentNotes, setAssignmentNotes] = useState('');
  const [notesOpen, setNotesOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const isLocalExcelPreview = asset?.__fromExcel && String(id).startsWith('excel-');

  const initializeForm = (sourceAsset) => {
    if (!sourceAsset) return;
    if (sourceAsset.rawRow) {
      setFormValues(
        Object.entries(sourceAsset.rawRow).reduce((acc, [key, value]) => {
          acc[key] = value ?? '';
          return acc;
        }, {})
      );
      return;
    }

    const values = Object.entries(sourceAsset).reduce((acc, [key, value]) => {
      if (['_id', '__v', 'rawRow', 'history', 'assignedEmployee'].includes(key)) return acc;
      if (typeof value === 'object' && value !== null) return acc;
      acc[key] = value ?? '';
      return acc;
    }, {});

    setFormValues(values);
    setAssignmentNotes(sourceAsset.notes || '');
  };

  useEffect(() => {
    if (asset) {
      initializeForm(asset);
      return;
    }

    if (!id.startsWith('excel-')) {
      const fetchAsset = async () => {
        setLoading(true);
        try {
          const response = await api.get(`/assets/${id}`);
          setAsset(response.data);
          initializeForm(response.data);
        } catch (error) {
          toast.error('Unable to load asset details.');
        } finally {
          setLoading(false);
        }
      };

      fetchAsset();
    }
  }, [asset, id]);

  const handleFieldChange = (key, value) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (!asset) return;
    if (isLocalExcelPreview) {
      toast.success('Changes saved locally for preview. Import or persist this record to save permanently.');
      setAsset((prev) => ({ ...prev, rawRow: { ...formValues } }));
      return;
    }

    setLoading(true);
    try {
      const dataToSave = { ...formValues, notes: assignmentNotes };
      const response = await api.put(`/assets/${id}`, dataToSave);
      setAsset(response.data);
      initializeForm(response.data);
      toast.success('Asset details updated successfully.');
    } catch (error) {
      toast.error('Unable to save asset details.');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <DeviceHistoryProvider>
      <div className="space-y-6">
        <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8 shadow-lg shadow-slate-950/20">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-100">Edit Asset</h2>
              <p className="mt-2 text-slate-400">Modify the selected device details on a separate page.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-200 transition hover:bg-slate-900"
            >
              <ArrowLeft size={16} /> Back
            </button>
          </div>
        </div>

        {!asset ? (
          <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-950/80 p-8 text-center text-slate-400">
            {id.startsWith('excel-')
              ? 'Select a device from the Employees page to edit its Excel preview details.'
              : 'Loading asset details...'}
          </div>
        ) : (
          <>
            <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 shadow-lg shadow-slate-950/20">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Editing asset</p>
                  <h3 className="mt-1 text-2xl font-semibold text-slate-100">{asset.rawRow?.['USER NAME'] || asset.currentUser || 'Unknown device'}</h3>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-400">Asset ID</p>
                  <p className="font-semibold text-slate-100">{id}</p>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div className="rounded-3xl border border-slate-700 bg-slate-950/80 p-5">
                  <p className="text-sm text-slate-400">Current User Assignment</p>
                  <div className="mt-4">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-slate-300">User Name</label>
                      <input
                        type="text"
                        value={String(formValues.currentUser ?? '')}
                        onChange={(event) => handleFieldChange('currentUser', event.target.value)}
                        placeholder="Name of person currently assigned to this device"
                        className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-blue-500"
                      />
                      <p className="text-xs text-slate-500 mt-1">This field shows who the device is currently assigned to.</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-700 bg-slate-950/80 p-5">
                  <p className="text-sm text-slate-400">Edit all available fields below.</p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {Object.entries(formValues)
                      .filter(([field, value]) => field !== 'currentUser' && value !== '' && value !== null && value !== undefined)
                      .map(([field, value]) => (
                        <div key={field} className="space-y-2">
                          <label className="block text-sm font-medium text-slate-300">{field}</label>
                          <input
                            type="text"
                            value={String(value ?? '')}
                            onChange={(event) => handleFieldChange(field, event.target.value)}
                            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-blue-500"
                          />
                        </div>
                      ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setNotesOpen(true)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-slate-700 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-600"
                    >
                      <FileText size={16} /> Notes
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="rounded-3xl border border-slate-700 bg-slate-950/80 px-5 py-4 text-slate-300">
                      {isLocalExcelPreview
                        ? 'Local Excel preview only: Save will not persist to the server. Import the asset to persist these changes.'
                        : user?.role === 'Admin'
                          ? 'Save changes to persist this asset to the server.'
                          : 'Only admins can persist changes. You can still edit the preview locally.'}
                    </div>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={loading}
                      className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Save size={16} /> Save changes
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Device Management Section */}
            {!isLocalExcelPreview && asset._id && (
              <DeviceManager assetId={asset._id} assetCurrentUser={asset.currentUser} />
            )}
          </>
        )}
      </div>

      {/* Notes Side Panel */}
      {notesOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/50 transition-opacity"
            onClick={() => setNotesOpen(false)}
          />
          {/* Side Panel */}
          <div className="fixed right-0 top-0 z-50 h-screen w-full max-w-md overflow-y-auto bg-slate-900 shadow-2xl transition-all duration-300 ease-in-out">
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-700 bg-slate-900/95 p-6">
                <div>
                  <h3 className="text-lg font-semibold text-slate-100">Assignment Notes</h3>
                  <p className="text-xs text-slate-400 mt-1">Add notes about the new user, date of assignment, and device information</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotesOpen(false)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 flex flex-col p-6">
                <textarea
                  value={assignmentNotes}
                  onChange={(event) => setAssignmentNotes(event.target.value)}
                  placeholder="Example: Assigned to John Doe on 2025-05-20. Device in excellent condition. Includes charger and mouse."
                  className="flex-1 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-blue-500 resize-none"
                />
              </div>

              {/* Footer */}
              <div className="border-t border-slate-700 bg-slate-900/95 p-6">
                <button
                  type="button"
                  onClick={() => setNotesOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  <Save size={16} /> Done
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </DeviceHistoryProvider>
  );
};

export default EditAsset;

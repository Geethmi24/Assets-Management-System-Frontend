import { useEffect, useState } from 'react';
import { UploadCloud, Loader2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const ExcelImport = () => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [savedFiles, setSavedFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedRows, setSelectedRows] = useState([]);
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    loadSavedFiles();
  }, []);

  const loadSavedFiles = async () => {
    setLoadingFiles(true);
    setError('');

    let lastError;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const response = await api.get('/excel/files');
        setSavedFiles(response.data.files || []);
        return;
      } catch (fetchError) {
        lastError = fetchError;
        const status = fetchError.response?.status;
        const shouldRetry = !status || status === 503 || status >= 500;
        if (attempt === 3 || !shouldRetry) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }

    console.error('Failed to load saved Excel files:', lastError?.response?.data || lastError);
    setError('Unable to load saved Excel files. Please try again in a moment.');
    setLoadingFiles(false);
  };

  const loadSavedFileRows = async (fileId) => {
    setLoadingPreview(true);
    setError('');
    setSelectedRows([]);
    setSelectedFile(null);

    let lastError;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const response = await api.get(`/excel/files/${fileId}/rows`);
        setSelectedFile(response.data.file || null);
        setSelectedRows(response.data.rows?.slice(0, 20) || []);
        return;
      } catch (fetchError) {
        lastError = fetchError;
        const status = fetchError.response?.status;
        const shouldRetry = !status || status === 503 || status >= 500;
        if (attempt === 3 || !shouldRetry) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }

    console.error('Failed to load Excel rows:', lastError?.response?.data || lastError);
    setError('Unable to read rows from the selected Excel file. Please try again in a moment.');
    setLoadingPreview(false);
  };

  const handleFileChange = (event) => {
    setError('');
    setResult(null);

    const selectedFile = event.target.files[0];
    if (!selectedFile) {
      setFile(null);
      return;
    }

    const validExtension = /\.xlsx$/i;
    if (!validExtension.test(selectedFile.name)) {
      setError('Please select a valid Excel file (.xlsx).');
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Select a .xlsx file before uploading.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await api.post('/excel/upload', formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        },
      });

      if (response.data.success) {
        setResult({
          message: response.data.message,
          insertedCount: response.data.insertedCount,
          fileId: response.data.fileId,
        });
        toast.success(`Imported ${response.data.insertedCount} rows successfully.`);
        setFile(null);
        loadSavedFiles();
        setSelectedFile(null);
        setSelectedRows([]);
      } else {
        setError(response.data.message || 'Upload failed. Please try again.');
      }
    } catch (uploadError) {
      const errorMsg = uploadError.response?.data?.message || uploadError.message || 'Upload failed. Please try again.';
      setError(errorMsg);
      toast.error(errorMsg);
      console.error('Upload error details:', uploadError.response?.data || uploadError);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-8 shadow-lg shadow-slate-950/25">
        <h2 className="text-2xl font-semibold text-slate-100">Excel Upload</h2>
        <p className="mt-2 text-slate-400">Upload a .xlsx file and import all rows into MongoDB.</p>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6">
        <div className="space-y-4">
          <div className="text-sm uppercase tracking-[0.2em] text-slate-500">Upload .xlsx File</div>
          <p className="text-sm text-slate-400">Only .xlsx files are allowed. The first worksheet will be imported.</p>

          <label className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-slate-700 bg-slate-950 px-4 py-6 text-slate-200 cursor-pointer transition hover:border-slate-600">
            <input type="file" accept=".xlsx" onChange={handleFileChange} className="hidden" />
            <UploadCloud className="h-5 w-5 text-slate-400" />
            <div>
              <p className="font-medium text-slate-100">{file?.name || 'Choose Excel file'}</p>
              <p className="text-xs text-slate-500">Click to select a .xlsx file</p>
            </div>
          </label>

          {error && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          )}

          {result && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
              <p>{result.message}</p>
              <p className="mt-1 font-semibold">Rows inserted: {result.insertedCount}</p>
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary-accent px-3 py-2 text-sm font-semibold text-text-main transition hover:bg-hover-orange disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading {uploadProgress}%
              </>
            ) : (
              <>
                <UploadCloud className="h-4 w-4" />
                Upload Excel
              </>
            )}
          </button>

          {uploading && (
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-accent transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/95 p-6 shadow-lg shadow-slate-950/20">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-xl font-semibold text-slate-100">Saved Excel Files</h3>
            <p className="mt-1 text-sm text-slate-400">View the .xlsx files saved in the system and preview their rows.</p>
          </div>
        </div>

        {loadingFiles ? (
          <div className="mt-6 text-slate-400">Loading saved files…</div>
        ) : savedFiles.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-5 text-sm text-slate-400">
            No saved Excel files found yet. Upload a file to preserve it in the database.
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-sm text-slate-200">
              <thead>
                <tr className="border-b border-slate-700 text-left text-slate-500">
                  <th className="px-3 py-3">Filename</th>
                  <th className="px-3 py-3">Rows</th>
                  <th className="px-3 py-3">Sheet</th>
                  <th className="px-3 py-3">Uploaded At</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {savedFiles.map((savedFileItem) => (
                  <tr key={savedFileItem._id} className="border-b border-slate-800">
                    <td className="px-3 py-3 text-slate-100">{savedFileItem.filename}</td>
                    <td className="px-3 py-3 text-slate-300">{savedFileItem.rowCount}</td>
                    <td className="px-3 py-3 text-slate-300">{savedFileItem.sheetName || 'N/A'}</td>
                    <td className="px-3 py-3 text-slate-300">{new Date(savedFileItem.createdAt).toLocaleString()}</td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => loadSavedFileRows(savedFileItem._id)}
                        className="rounded-full bg-primary-accent px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-hover-orange"
                      >
                        Preview
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedFile && (
          <div className="mt-6 rounded-3xl border border-slate-700 bg-slate-950/80 p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h4 className="text-lg font-semibold text-slate-100">Previewing {selectedFile.filename}</h4>
                <p className="text-sm text-slate-400">Showing the first {selectedRows.length} rows from the saved Excel file.</p>
              </div>
              <div className="text-sm text-slate-500">
                {selectedFile.sheetName && <span className="mr-3">Sheet: {selectedFile.sheetName}</span>}
                <span>Rows: {selectedFile.totalRows}</span>
              </div>
            </div>

            {loadingPreview ? (
              <div className="mt-4 text-slate-400">Loading rows…</div>
            ) : selectedRows.length === 0 ? (
              <div className="mt-4 text-slate-400">No rows available for this file.</div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-sm text-slate-200">
                  <thead>
                    <tr className="border-b border-slate-700 text-left text-slate-500">
                      {Object.keys(selectedRows[0]).map((column) => (
                        <th key={column} className="px-3 py-3">{column}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedRows.map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-b border-slate-800">
                        {Object.values(row).map((value, cellIndex) => (
                          <td key={cellIndex} className="px-3 py-3 text-slate-300">
                            {String(value ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExcelImport;

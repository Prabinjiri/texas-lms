import React, { useState, useRef } from 'react';
import axios from 'axios';
import Papa from 'papaparse';
import { Upload, X, FileSpreadsheet, Download, AlertCircle, CheckCircle2 } from 'lucide-react';

const CSV_HEADERS = [
  'Full Name*', 
  'Contact Number*', 
  'Email', 
  'Parents Name', 
  'Parents Number', 
  'Address', 
  'Previous School', 
  'Counselor', 
  'Source', 
  'Remarks'
];

export default function BulkUploadModal({ isOpen, onClose, onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [previewData, setPreviewData] = useState([]);
  const [uploadStats, setUploadStats] = useState(null); // { total, success, skipped }
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const downloadTemplate = () => {
    const csvContent = CSV_HEADERS.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'student_bulk_upload_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.type !== 'text/csv' && !selectedFile.name.endsWith('.csv')) {
        setError('Please upload a valid CSV file.');
        return;
      }
      setFile(selectedFile);
      setError(null);
      setUploadStats(null);
      parseFile(selectedFile);
    }
  };

  const parseFile = (file) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data;
        if (data.length === 0) {
          setError('The CSV file is empty.');
          setPreviewData([]);
          return;
        }
        
        // Validate headers (check if required ones exist)
        const headers = results.meta.fields;
        if (!headers.includes('Full Name*') || !headers.includes('Contact Number*')) {
          setError('Missing required columns: "Full Name*" and/or "Contact Number*". Please use the template.');
          setPreviewData([]);
          return;
        }

        // Add a status to each row for preview
        const validatedData = data.map((row, index) => {
          const name = row['Full Name*']?.trim();
          const phone = row['Contact Number*']?.trim();
          const isValid = !!name && !!phone;
          
          return {
            ...row,
            _isValid: isValid,
            _error: isValid ? null : 'Missing Name or Contact Number',
            _index: index + 1
          };
        });

        setPreviewData(validatedData);
      },
      error: (err) => {
        setError('Failed to parse CSV: ' + err.message);
      }
    });
  };

  const handleUpload = async () => {
    const validRows = previewData.filter(row => row._isValid);
    if (validRows.length === 0) {
      setError('No valid rows found to upload.');
      return;
    }

    setIsUploading(true);
    setError(null);

    // Map CSV rows to Backend expected structure
    const payload = validRows.map(row => ({
      fullName: row['Full Name*'],
      phoneNumber: row['Contact Number*'],
      email: row['Email'] || null,
      parentsName: row['Parents Name'] || null,
      parentsNumber: row['Parents Number'] || null,
      address: row['Address'] || null,
      previousSchool: row['Previous School'] || null,
      councelorName: row['Counselor'] || null,
      source: row['Source'] || null,
      remarks: row['Remarks'] || null,
    }));

    try {
      const res = await axios.post('/api/students/bulk', { students: payload }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      setUploadStats({
        total: payload.length,
        success: res.data.successCount,
        skipped: res.data.skippedCount
      });
      
      if (onUploadSuccess) {
        onUploadSuccess();
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'An error occurred during upload.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPreviewData([]);
    setError(null);
    setUploadStats(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Bulk Upload Students</h2>
              <p className="text-xs text-slate-500 font-medium">Upload multiple students via CSV</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          
          {/* Template Download */}
          {!file && !uploadStats && (
            <div className="mb-8 p-5 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-between">
              <div>
                <h3 className="font-bold text-indigo-900 text-sm">Download Template</h3>
                <p className="text-indigo-700/70 text-xs mt-1">Use our standard CSV format to ensure your data imports correctly. "Full Name*" and "Contact Number*" are compulsory.</p>
              </div>
              <button 
                onClick={downloadTemplate}
                className="flex items-center gap-2 bg-white border border-indigo-200 hover:border-indigo-300 text-indigo-700 px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-all"
              >
                <Download className="w-4 h-4" /> Template.csv
              </button>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex gap-3 items-start">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {/* Success Summary */}
          {uploadStats && (
            <div className="mb-6">
              <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-2xl text-center">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-emerald-900 mb-2">Upload Complete!</h3>
                <p className="text-emerald-700 text-sm mb-6">Successfully processed {uploadStats.total} valid rows.</p>
                
                <div className="flex justify-center gap-6">
                  <div className="text-center">
                    <p className="text-3xl font-black text-emerald-600">{uploadStats.success}</p>
                    <p className="text-xs font-bold text-emerald-800 uppercase tracking-wide mt-1">Added</p>
                  </div>
                  <div className="w-px bg-emerald-200"></div>
                  <div className="text-center">
                    <p className="text-3xl font-black text-amber-500">{uploadStats.skipped}</p>
                    <p className="text-xs font-bold text-emerald-800 uppercase tracking-wide mt-1">Skipped (Duplicates)</p>
                  </div>
                </div>
              </div>
              
              <div className="mt-6 flex justify-center">
                <button 
                  onClick={onClose}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg"
                >
                  Close & View Students
                </button>
              </div>
            </div>
          )}

          {/* Upload Area */}
          {!file && !uploadStats && (
            <div 
              className="border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50 hover:bg-indigo-50/50 rounded-2xl p-10 transition-all text-center cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept=".csv" 
                className="hidden" 
              />
              <div className="w-16 h-16 bg-white border border-slate-200 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                <FileSpreadsheet className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-700 mb-1">Click to upload CSV</h3>
              <p className="text-sm text-slate-500 font-medium">or drag and drop your file here</p>
            </div>
          )}

          {/* Preview Area */}
          {file && !uploadStats && previewData.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">{file.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">{previewData.length} rows found</p>
                  </div>
                </div>
                <button 
                  onClick={handleReset}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  Change File
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                <div className="max-h-64 overflow-y-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 sticky top-0">
                      <tr>
                        <th className="px-4 py-3 text-left font-bold text-slate-500 text-xs uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-left font-bold text-slate-500 text-xs uppercase tracking-wider">Name</th>
                        <th className="px-4 py-3 text-left font-bold text-slate-500 text-xs uppercase tracking-wider">Phone</th>
                        <th className="px-4 py-3 text-left font-bold text-slate-500 text-xs uppercase tracking-wider">Email</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewData.slice(0, 50).map((row) => (
                        <tr key={row._index} className={row._isValid ? 'hover:bg-slate-50' : 'bg-rose-50/50'}>
                          <td className="px-4 py-2.5">
                            {row._isValid ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-xs font-bold">
                                <CheckCircle2 className="w-3 h-3" /> Valid
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-xs font-bold" title={row._error}>
                                <AlertCircle className="w-3 h-3" /> Error
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-slate-800">{row['Full Name*'] || '-'}</td>
                          <td className="px-4 py-2.5 text-slate-600">{row['Contact Number*'] || '-'}</td>
                          <td className="px-4 py-2.5 text-slate-500">{row['Email'] || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {previewData.length > 50 && (
                    <div className="px-4 py-3 bg-slate-50 text-center text-xs font-bold text-slate-500 border-t border-slate-200">
                      Showing first 50 rows only. All valid rows will be uploaded.
                    </div>
                  )}
                </div>
              </div>

              {previewData.some(r => !r._isValid) && (
                <p className="text-xs font-semibold text-rose-600 mt-3 text-center bg-rose-50 p-2 rounded-lg border border-rose-100">
                  Rows with errors will be skipped during upload.
                </p>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        {!uploadStats && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
            <button 
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-colors text-sm"
              disabled={isUploading}
            >
              Cancel
            </button>
            <button 
              onClick={handleUpload}
              disabled={!file || isUploading || !previewData.some(r => r._isValid)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md hover:shadow-lg text-sm"
            >
              {isUploading ? (
                <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> Uploading...</>
              ) : (
                <><Upload className="w-4 h-4" /> Upload {previewData.filter(r => r._isValid).length} Students</>
              )}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

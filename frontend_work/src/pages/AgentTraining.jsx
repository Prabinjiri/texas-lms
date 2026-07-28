import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { UploadCloud, FileText, Trash2, CheckCircle, BrainCircuit, Clock, XCircle } from 'lucide-react';

function AgentTraining() {
  const [documents, setDocuments] = useState([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await axios.get('/api/ai/documents', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setDocuments(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      await axios.post('/api/ai/upload', formData, {
        headers: { 
          Authorization: `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      fetchDocuments();
    } catch (err) {
      console.error(err);
      alert('Failed to upload document. Is your OpenAI API Key configured?');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this training document? The AI agent will no longer use this information.')) return;
    try {
      await axios.delete(`/api/ai/documents/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchDocuments();
    } catch (err) {
      console.error(err);
      alert('Failed to delete document.');
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl">
          <BrainCircuit size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">AI Agent Training</h1>
          <p className="text-slate-500 text-sm mt-1">Upload knowledge base documents for the bot to learn from.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 mb-8 text-center">
        <div className="w-16 h-16 bg-slate-50 border-2 border-dashed border-slate-300 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
          <UploadCloud size={24} />
        </div>
        <h3 className="font-bold text-slate-700 mb-2">Upload Knowledge Base</h3>
        <p className="text-sm text-slate-500 mb-6">Upload PDFs, CSVs, or TXT files containing FAQs, course details, or pricing.</p>
        
        <label className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold cursor-pointer hover:bg-indigo-700 transition-colors">
          {isUploading ? 'Training AI...' : 'Select File'}
          <input type="file" className="hidden" accept=".pdf,.txt,.csv" onChange={handleFileUpload} disabled={isUploading} />
        </label>
      </div>

      <h2 className="text-lg font-bold text-slate-800 mb-4">Trained Documents</h2>
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {documents.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">No documents uploaded yet.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs uppercase tracking-wider">
                <th className="p-4 font-semibold">Filename</th>
                <th className="p-4 font-semibold text-center">Status</th>
                <th className="p-4 font-semibold text-center">Uploaded At</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map(doc => (
                <tr key={doc.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-medium text-slate-700 flex items-center gap-2">
                    <FileText size={16} className="text-indigo-500" />
                    {doc.filename}
                  </td>
                  <td className="p-4 text-center">
                    {doc.status === 'completed' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-600">
                        <CheckCircle size={12} /> Indexed
                      </span>
                    )}
                    {doc.status === 'in_progress' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-600">
                        <Clock size={12} /> Processing...
                      </span>
                    )}
                    {(doc.status === 'failed' || doc.status === 'cancelled') && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-600">
                        <XCircle size={12} /> Failed
                      </span>
                    )}
                    {(!['completed', 'in_progress', 'failed', 'cancelled'].includes(doc.status)) && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50 text-slate-600">
                        <CheckCircle size={12} /> {doc.status}
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-center text-slate-500 text-sm">
                    {new Date(doc.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-right">
                    <button 
                      onClick={() => handleDelete(doc.id)}
                      className="text-rose-600 hover:text-rose-800 p-1.5 hover:bg-rose-50 rounded-lg transition-colors inline-flex items-center gap-1 text-xs font-semibold"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default AgentTraining;

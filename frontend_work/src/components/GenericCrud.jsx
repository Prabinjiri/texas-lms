import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, Trash2, Edit, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

function GenericCrud({ endpoint, title, columns, entity }) {
  const [items, setItems] = useState([]);
  const [formData, setFormData] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [options, setOptions] = useState({});

  const [error, setError] = useState(null);

  const getHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
       const res = await axios.get(`/api/${endpoint}?all=true`, getHeaders());
       if (Array.isArray(res.data)) {
         setItems(res.data);
       } else {
         console.warn(`API for ${endpoint} returned non-array data:`, res.data);
         setItems([]);
       }

       // Fetch options for select fields
       const selectCols = columns.filter(col => col.type === 'select' && col.optionsKey);
       if (selectCols.length > 0) {
         const optionsMap = { ...options };
         await Promise.all(selectCols.map(async (col) => {
           try {
             const optRes = await axios.get(`/api/${col.optionsKey}`, getHeaders());
             optionsMap[col.optionsKey] = optRes.data;
           } catch (err) {
             console.error(`Failed to fetch options for ${col.optionsKey}:`, err);
           }
         }));
         setOptions(optionsMap);
       }
    } catch (e) {
       console.error(`FetchData error for ${endpoint}:`, e);
       setError(e.response?.data?.error || e.message || "Failed to load data");
    } finally {
       setLoading(false);
    }
  };

  useEffect(() => { fetchData() }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Process formData to ensure numbers are sent as numbers
      const processedData = { ...formData };
      columns.forEach(col => {
        if (col.type === 'number') {
          if (processedData[col.key] === '' || processedData[col.key] === undefined) {
            processedData[col.key] = null;
          } else {
            const isInt = ['durationYears', 'totalCredits'].includes(col.key);
            processedData[col.key] = isInt ? parseInt(processedData[col.key]) : parseFloat(processedData[col.key]);
          }
        }
      });

      if (isEditing) {
        await axios.put(`/api/${endpoint}/${formData.id}`, processedData, getHeaders());
      } else {
        await axios.post(`/api/${endpoint}`, processedData, getHeaders());
      }
      setFormData({});
      setIsEditing(false);
      fetchData();
      alert("Saved successfully!");
    } catch(e) { 
      console.error(e);
      alert("Failed to save: " + (e.response?.data?.error || e.message));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Are you sure you want to delete this ${entity}?`)) return;
    try {
      await axios.delete(`/api/${endpoint}/${id}`, getHeaders());
      fetchData();
    } catch(e) { 
      console.error(e); 
      alert("Failed to delete: " + (e.response?.data?.error || "This item might be in use and cannot be deleted."));
    }
  };

  const handleToggleBoolean = async (item, colKey) => {
    try {
      await axios.put(`/api/${endpoint}/${item.id}`, { [colKey]: !item[colKey] }, getHeaders());
      fetchData();
    } catch(e) {
      console.error(e);
      alert("Failed to update status.");
    }
  };

  const handleFileUpload = async (e, key) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    const formDataUpload = new FormData();
    formDataUpload.append('brochure', file);
    
    try {
      const res = await axios.post('/api/upload/brochure', formDataUpload, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setFormData(prev => ({ ...prev, [key]: res.data.url }));
      alert("File uploaded successfully! Don't forget to click Save.");
    } catch (err) {
      console.error(err);
      alert("Upload failed: " + (err.response?.data?.error || err.message));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-4 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">{title} <span className="text-indigo-600">Management</span></h1>
            <p className="text-slate-500 text-sm font-medium mt-1">Configure and manage your system {endpoint}.</p>
          </div>
        </div>
        
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 mb-8 overflow-hidden">
           <div className="flex items-center gap-2 mb-6">
             <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                {isEditing ? <Edit size={20} /> : <Upload size={20} />}
             </div>
             <h3 className="font-bold text-slate-800">{isEditing ? 'Edit' : 'Add New'} {entity}</h3>
           </div>

           <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {columns.map(col => (
                  <div key={col.key} className="flex flex-col">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">{col.label}</label>
                    {col.type === 'file' ? (
                      <div className="relative">
                         <div className={`flex flex-col gap-3 p-4 border-2 border-dashed rounded-2xl transition-all ${formData[col.key] ? 'border-green-200 bg-green-50' : 'border-slate-200 bg-slate-50 hover:border-indigo-300'}`}>
                            <div className="flex items-center gap-3">
                               <input 
                                 type="file" 
                                 id={`file-${col.key}`}
                                 className="hidden" 
                                 onChange={e => handleFileUpload(e, col.key)} 
                                 accept=".pdf,.doc,.docx"
                               />
                               <label 
                                 htmlFor={`file-${col.key}`}
                                 className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer hover:bg-slate-50 transition-all shadow-sm"
                               >
                                 {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                 {formData[col.key] ? 'Change File' : 'Select PDF'}
                               </label>
                               
                               {formData[col.key] && (
                                 <div className="flex items-center gap-1.5 text-green-600">
                                   <CheckCircle size={14} />
                                   <span className="text-[10px] font-bold uppercase">Ready to save</span>
                                 </div>
                               )}
                            </div>
                            
                            {formData[col.key] && (
                              <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-green-100">
                                <FileText size={14} className="text-slate-400" />
                                <span className="text-[10px] text-slate-500 font-medium truncate flex-1">{formData[col.key]}</span>
                              </div>
                            )}
                         </div>
                      </div>
                    ) : col.type === 'select' ? (
                      <select 
                        className="w-full bg-slate-50 border border-slate-200 p-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-medium" 
                        value={formData[col.key] || ''} 
                        onChange={e => setFormData({...formData, [col.key]: e.target.value})} 
                        required 
                      >
                        <option value="">Select {col.label}</option>
                        {options[col.optionsKey]?.map(opt => (
                          <option key={opt.id} value={opt.id}>{opt.name}</option>
                        ))}
                      </select>
                    ) : col.type === 'boolean' ? (
                      <div className="flex items-center gap-3 h-full pt-1">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="sr-only peer"
                            checked={formData[col.key] === true || (formData[col.key] === undefined && true)} 
                            onChange={e => setFormData({...formData, [col.key]: e.target.checked})}
                          />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                        </label>
                        <span className="text-sm font-bold text-slate-700">{formData[col.key] === false ? 'Inactive' : 'Active'}</span>
                      </div>
                    ) : (
                      <input 
                        type={col.type || "text"} 
                        className="w-full bg-slate-50 border border-slate-200 p-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-medium" 
                        value={formData[col.key] || ''} 
                        onChange={e => setFormData({...formData, [col.key]: e.target.value})} 
                        placeholder={`Enter ${col.label.toLowerCase()}`}
                        required 
                      />
                    )}
                  </div>
                ))}
              </div>
              
              <div className="flex gap-3 pt-2">
                <button 
                  type="submit" 
                  disabled={uploading}
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-white px-6 py-3.5 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-slate-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                >
                  {isEditing ? 'Update Details' : `Save ${entity}`}
                </button>
                {isEditing && (
                  <button 
                    type="button" 
                    onClick={() => {setIsEditing(false); setFormData({});}} 
                    className="px-6 py-3.5 bg-slate-100 text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                )}
              </div>
           </form>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
             <h3 className="font-bold text-slate-800">Existing {title}</h3>
             <span className="bg-slate-100 text-slate-500 text-[10px] font-black px-2 py-1 rounded-md uppercase">{items.length} Total</span>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-left">
                  {columns.map(col => <th key={col.key} className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{col.label}</th>)}
                  <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  <tr>
                    <td colSpan={columns.length + 1} className="p-12 text-center">
                      <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-3" />
                      <p className="text-slate-400 font-medium text-sm">Loading {endpoint}...</p>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={columns.length + 1} className="p-12 text-center">
                      <div className="flex flex-col items-center gap-3 text-rose-500">
                        <AlertCircle size={32} />
                        <p className="font-bold">{error}</p>
                        <button 
                          onClick={fetchData}
                          className="px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all"
                        >
                          Try Again
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length + 1} className="p-12 text-center text-slate-400 font-medium italic">
                      No {endpoint} found. Add your first one above!
                    </td>
                  </tr>
                ) : items.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    {columns.map(col => (
                      <td key={col.key} className="p-4 text-sm font-semibold text-slate-700">
                        {col.type === 'file' ? (
                          item[col.key] ? (
                            <a 
                              href={item[col.key]} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg border border-indigo-100 hover:bg-indigo-600 hover:text-white transition-all text-xs"
                            >
                              <FileText size={12} />
                              View PDF
                            </a>
                          ) : (
                            <span className="text-slate-300 italic text-xs font-normal">No file</span>
                          )
                        ) : col.type === 'date' ? (
                          new Date(item[col.key]).toLocaleDateString()
                        ) : col.type === 'select' ? (
                          item[col.relationKey]?.name || 'N/A'
                        ) : col.type === 'boolean' ? (
                          <button 
                            onClick={() => handleToggleBoolean(item, col.key)}
                            className={`px-3 py-1 text-xs font-bold rounded-full border transition-all ${
                              item[col.key] 
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300' 
                                : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                            }`}
                          >
                            {item[col.key] ? 'Active' : 'Inactive'}
                          </button>
                        ) : item[col.key]}
                      </td>
                    ))}
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => {setFormData(item); setIsEditing(true); window.scrollTo({top: 0, behavior: 'smooth'});}} 
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          title="Edit"
                        >
                          <Edit size={18} />
                        </button>
                        <button 
                          onClick={() => handleDelete(item.id)} 
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GenericCrud;

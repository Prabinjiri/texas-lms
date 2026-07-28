import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Volume2, Users, Phone, Send, Loader2, AlertCircle, CheckCircle, Upload, History, Search } from 'lucide-react';

function VoiceBroadcast() {
  const [broadcastType, setBroadcastType] = useState('students');
  const [recordingName, setRecordingName] = useState('custom_recording');
  
  // Student Select Mode
  const [students, setStudents] = useState([]);
  const [selectedStudentNumbers, setSelectedStudentNumbers] = useState([]);
  
  // Raw Phone Mode
  const [rawPhones, setRawPhones] = useState('');
  
  // History Mode
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // UI State
  const [loading, setLoading] = useState(false);
  const [fetchingStudents, setFetchingStudents] = useState(true);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // Filters State
  const [filterQuery, setFilterQuery] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceQuery, setSourceQuery] = useState('');
  const [dateRangeQuery, setDateRangeQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [zoneQuery, setZoneQuery] = useState('');
  const [programQuery, setProgramQuery] = useState('');

  // History Filters State
  const [historyStatusFilter, setHistoryStatusFilter] = useState('all');
  const [historyDateFilter, setHistoryDateFilter] = useState('today');
  const [selectedHistoryRows, setSelectedHistoryRows] = useState([]);

  const [allPrograms, setAllPrograms] = useState([]);

  useEffect(() => {
    fetchHistory();
    const fetchPrograms = async () => {
      try {
        const res = await axios.get('/api/public/programs');
        setAllPrograms(res.data);
      } catch (e) {
        console.error("Failed to load programs:", e);
      }
    };
    fetchPrograms();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudents();
    }, 300); // Debounce for search
    return () => clearTimeout(timer);
  }, [filterQuery, searchQuery, sourceQuery, dateRangeQuery, locationQuery, zoneQuery, programQuery]);

  const getHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });

  const fetchStudents = async () => {
    try {
      setFetchingStudents(true);
      const queryParams = new URLSearchParams();
      queryParams.append('filter', filterQuery);
      if (searchQuery) queryParams.append('search', searchQuery);
      if (zoneQuery) queryParams.append('zone', zoneQuery);
      if (locationQuery) queryParams.append('location', locationQuery);
      if (sourceQuery) queryParams.append('source', sourceQuery);
      if (programQuery) queryParams.append('program', programQuery);
      if (dateRangeQuery) {
        const today = new Date();
        if (dateRangeQuery === 'today') {
           queryParams.append('startDate', today.toISOString().split('T')[0]);
           queryParams.append('endDate', today.toISOString().split('T')[0]);
        } else if (dateRangeQuery === 'week') {
           const start = new Date(today);
           start.setDate(today.getDate() - today.getDay());
           queryParams.append('startDate', start.toISOString().split('T')[0]);
           queryParams.append('endDate', today.toISOString().split('T')[0]);
        } else if (dateRangeQuery === 'month') {
           const start = new Date(today.getFullYear(), today.getMonth(), 1);
           queryParams.append('startDate', start.toISOString().split('T')[0]);
           queryParams.append('endDate', today.toISOString().split('T')[0]);
        }
      }

      const res = await axios.get(`/api/students?${queryParams.toString()}`, getHeaders());
      if (Array.isArray(res.data)) {
        setStudents(res.data);
      }
    } catch (e) {
      console.error('Failed to fetch students', e);
    } finally {
      setFetchingStudents(false);
    }
  };

  const fetchHistory = async () => {
    try {
      setLoadingHistory(true);
      const queryParams = new URLSearchParams();
      queryParams.append('status', historyStatusFilter);
      
      if (historyDateFilter) {
        const today = new Date();
        if (historyDateFilter === 'today') {
           queryParams.append('startDate', today.toISOString().split('T')[0]);
           queryParams.append('endDate', today.toISOString().split('T')[0]);
        } else if (historyDateFilter === 'week') {
           const start = new Date(today);
           start.setDate(today.getDate() - today.getDay());
           queryParams.append('startDate', start.toISOString().split('T')[0]);
           queryParams.append('endDate', today.toISOString().split('T')[0]);
        } else if (historyDateFilter === 'month') {
           const start = new Date(today.getFullYear(), today.getMonth(), 1);
           queryParams.append('startDate', start.toISOString().split('T')[0]);
           queryParams.append('endDate', today.toISOString().split('T')[0]);
        }
      }

      const res = await axios.get(`/api/dialer/broadcast/history?${queryParams.toString()}`, getHeaders());
      if (Array.isArray(res.data)) {
        setHistory(res.data);
      }
    } catch (e) {
      console.error('Failed to fetch history', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [historyStatusFilter, historyDateFilter]);

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedStudentNumbers(students.map(s => s.studentNumber));
    } else {
      setSelectedStudentNumbers([]);
    }
  };

  const handleSelectStudent = (studentNumber) => {
    setSelectedStudentNumbers(prev => 
      prev.includes(studentNumber) 
        ? prev.filter(n => n !== studentNumber) 
        : [...prev, studentNumber]
    );
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const parsedNumbers = text
        .split(/[\r\n,]+/)
        .map(n => n.trim().replace(/\D/g, ''))
        .filter(n => n.length > 5); // Keep valid phone lengths

      const existingNumbers = rawPhones.split(',').map(n => n.trim()).filter(n => n);
      const allNumbers = [...new Set([...existingNumbers, ...parsedNumbers])];
      setRawPhones(allNumbers.join(', '));
    };
    reader.readAsText(file);
    e.target.value = null; // reset
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    
    if (!recordingName.trim()) {
      setError('Recording name is required.');
      return;
    }

    try {
      setLoading(true);
      if (broadcastType === 'students') {
        if (selectedStudentNumbers.length === 0) {
          setError('Please select at least one student.');
          setLoading(false);
          return;
        }
        const res = await axios.post('/api/dialer/broadcast', {
          studentNumbers: selectedStudentNumbers,
          recordingName: recordingName
        }, getHeaders());
        setMessage(res.data.message || 'Broadcast initiated successfully!');
        setSelectedStudentNumbers([]);
      } else {
        const phonesList = rawPhones.split(',').map(p => p.trim()).filter(p => p);
        if (phonesList.length === 0) {
          setError('Please enter at least one phone number.');
          setLoading(false);
          return;
        }
        const res = await axios.post('/api/dialer/broadcast-raw', {
          phoneNumbers: phonesList,
          recordingName: recordingName
        }, getHeaders());
        setMessage(res.data.message || 'Raw broadcast initiated successfully!');
        setRawPhones('');
      }
      // Refresh history after sending
      fetchHistory();
    } catch (e) {
      console.error('Broadcast failed:', e);
      setError(e.response?.data?.error || 'Failed to initiate broadcast');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAllHistory = (e) => {
    if (e.target.checked) {
      setSelectedHistoryRows(history.map(item => item.id));
    } else {
      setSelectedHistoryRows([]);
    }
  };

  const handleSelectHistoryRow = (id) => {
    setSelectedHistoryRows(prev => 
      prev.includes(id) 
        ? prev.filter(rowId => rowId !== id) 
        : [...prev, id]
    );
  };

  const handleResendSelected = () => {
    const selectedItems = history.filter(item => selectedHistoryRows.includes(item.id));
    if (selectedItems.length === 0) return;
    
    // Extract unique phone numbers from selected rows
    const uniquePhones = [...new Set(selectedItems.map(item => item.phoneNumber.replace(/\D/g, '')).filter(p => p.length > 5))];
    
    // Populate rawPhones
    const existingNumbers = rawPhones.split(',').map(n => n.trim()).filter(n => n);
    const combinedNumbers = [...new Set([...existingNumbers, ...uniquePhones])];
    
    setRawPhones(combinedNumbers.join(', '));
    setBroadcastType('raw');
    setSelectedHistoryRows([]);
    
    // Optional: Scroll to top smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setMessage(`Added ${uniquePhones.length} numbers to Raw Broadcast list.`);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <Volume2 className="text-indigo-600" size={32} />
            Voice Broadcast
          </h1>
          <p className="text-slate-500 mt-2">Send automated voice messages to your leads or custom numbers.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Broadcast Form Section */}
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm">
          <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Send size={20} className="text-indigo-500" />
            New Broadcast
          </h2>
          
          <form onSubmit={handleBroadcast} className="space-y-6">
            
            {/* Recording Name */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Asterisk Recording Name</label>
              <input 
                type="text" 
                value={recordingName}
                onChange={e => setRecordingName(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="e.g., custom_recording"
                required
              />
              <p className="text-xs text-slate-400 mt-1">This must match a recording file configured on your PBX server.</p>
            </div>

            {/* Broadcast Type Selection */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-3">Target Audience</label>
              <div className="flex gap-4">
                <label className={`flex-1 flex flex-col items-center gap-2 p-4 border-2 rounded-2xl cursor-pointer transition-all ${broadcastType === 'students' ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:border-indigo-200'}`}>
                  <input type="radio" name="btype" value="students" checked={broadcastType === 'students'} onChange={() => setBroadcastType('students')} className="hidden" />
                  <Users size={24} className={broadcastType === 'students' ? 'text-indigo-600' : 'text-slate-400'} />
                  <div className="text-center">
                    <h4 className={`font-bold text-sm ${broadcastType === 'students' ? 'text-indigo-900' : 'text-slate-700'}`}>Students</h4>
                  </div>
                </label>

                <label className={`flex-1 flex flex-col items-center gap-2 p-4 border-2 rounded-2xl cursor-pointer transition-all ${broadcastType === 'raw' ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:border-indigo-200'}`}>
                  <input type="radio" name="btype" value="raw" checked={broadcastType === 'raw'} onChange={() => setBroadcastType('raw')} className="hidden" />
                  <Phone size={24} className={broadcastType === 'raw' ? 'text-indigo-600' : 'text-slate-400'} />
                  <div className="text-center">
                    <h4 className={`font-bold text-sm ${broadcastType === 'raw' ? 'text-indigo-900' : 'text-slate-700'}`}>Raw Numbers</h4>
                  </div>
                </label>
              </div>
            </div>

            {/* Target Input */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              {broadcastType === 'students' ? (
                <div>
                  <div className="flex flex-wrap items-center gap-3 mb-5">
                    <div className="flex-1 min-w-[200px] relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input 
                        type="text" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search name, phone..." 
                        className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all shadow-sm"
                      />
                    </div>
                    
                    <select 
                      value={sourceQuery} 
                      onChange={(e) => setSourceQuery(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm"
                    >
                      <option value="">All Sources</option>
                      <option value="Website">Website Leads</option>
                      <option value="Facebook">Facebook Leads</option>
                      <option value="Chatbot">Chatbot</option>
                      <option value="College Visit">College Visitors</option>
                      <option value="Reference">References</option>
                      <option value="Agent">Agent Sourced</option>
                    </select>

                    <select 
                      value={dateRangeQuery} 
                      onChange={(e) => setDateRangeQuery(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm"
                    >
                      <option value="">All Time</option>
                      <option value="today">Today</option>
                      <option value="week">This Week</option>
                      <option value="month">This Month</option>
                    </select>

                    <select 
                      value={locationQuery} 
                      onChange={(e) => setLocationQuery(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm"
                    >
                      <option value="">All Campuses</option>
                      <option value="TIC">TIC</option>
                      <option value="TCMIT">TCMIT</option>
                      <option value="SOBM">SOBM</option>
                    </select>
                    
                    <select 
                      value={zoneQuery} 
                      onChange={(e) => setZoneQuery(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm"
                    >
                      <option value="">All Zones</option>
                      <option value="Green">Green Zone</option>
                      <option value="Yellow">Yellow Zone</option>
                      <option value="Red">Red Zone</option>
                    </select>

                    <select 
                      value={programQuery} 
                      onChange={(e) => setProgramQuery(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm"
                    >
                      <option value="">All Programs</option>
                      {allPrograms.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-slate-700 text-sm">Select Recipients</h3>
                    <label className="flex items-center gap-2 text-xs text-indigo-600 font-bold cursor-pointer hover:bg-indigo-50 px-2 py-1 rounded transition-colors">
                      <input 
                        type="checkbox" 
                        checked={students.length > 0 && selectedStudentNumbers.length === students.length}
                        onChange={handleSelectAll}
                        className="rounded text-indigo-600"
                      />
                      Select All ({students.length})
                    </label>
                  </div>
                  
                  {fetchingStudents ? (
                    <div className="text-center py-8 text-slate-400 flex flex-col items-center">
                      <Loader2 className="w-8 h-8 animate-spin mb-2" />
                      <p className="text-sm">Loading students...</p>
                    </div>
                  ) : (
                    <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl bg-white divide-y divide-slate-50">
                      {students.map(student => (
                        <label key={student.studentNumber} className="flex items-center gap-3 p-3 hover:bg-slate-50 cursor-pointer">
                          <input 
                            type="checkbox"
                            checked={selectedStudentNumbers.includes(student.studentNumber)}
                            onChange={() => handleSelectStudent(student.studentNumber)}
                            className="rounded text-indigo-600"
                          />
                          <div>
                            <p className="font-bold text-xs text-slate-800">{student.fullName}</p>
                            <p className="text-[10px] text-slate-500">{student.phoneNumber} - {student.studyProgram?.name}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                  <p className="text-xs font-bold text-indigo-600 mt-3">Selected: {selectedStudentNumbers.length}</p>
                </div>
              ) : (
                <div>
                  <div className="flex justify-between items-end mb-2">
                    <label className="block text-sm font-bold text-slate-700">Phone Numbers</label>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg cursor-pointer transition-colors border border-indigo-100">
                      <Upload size={14} />
                      Upload CSV/TXT
                      <input type="file" accept=".csv, .txt" className="hidden" onChange={handleFileUpload} />
                    </label>
                  </div>
                  <textarea 
                    value={rawPhones}
                    onChange={e => setRawPhones(e.target.value)}
                    placeholder="e.g., 9800000000, 9811111111"
                    className="w-full h-40 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none font-mono text-sm"
                    required={broadcastType === 'raw'}
                  ></textarea>
                  <p className="text-[10px] text-slate-500 mt-2">Enter numbers separated by commas, or upload a CSV file.</p>
                </div>
              )}
            </div>

            {/* Feedback Messages */}
            {message && (
              <div className="p-4 bg-green-50 text-green-700 border border-green-200 rounded-xl flex items-center gap-2 font-bold text-sm">
                <CheckCircle size={18} />
                {message}
              </div>
            )}
            
            {error && (
              <div className="p-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl flex items-center gap-2 font-bold text-sm">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            {/* Submit Action */}
            <button 
              type="submit" 
              disabled={loading || (broadcastType === 'students' && selectedStudentNumbers.length === 0) || (broadcastType === 'raw' && !rawPhones.trim())}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-2xl font-black transition-all shadow-xl shadow-indigo-200 active:scale-[0.98] flex justify-center items-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" /> : <Send size={20} />}
              {loading ? 'Initiating Broadcast...' : 'Start Voice Broadcast'}
            </button>

          </form>
        </div>

        {/* Broadcast History Section */}
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col max-h-[85vh]">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <History size={20} className="text-emerald-500" />
              Broadcast History
              <span className="ml-2 px-2.5 py-0.5 bg-slate-100 text-slate-500 rounded-full text-sm font-bold">{history.length}</span>
            </h2>
            <div className="flex gap-2">
              {selectedHistoryRows.length > 0 && (
                <button 
                  onClick={handleResendSelected}
                  className="text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 shadow-sm"
                >
                  <Send size={14} /> Resend Selected ({selectedHistoryRows.length})
                </button>
              )}
              <select 
                value={historyStatusFilter} 
                onChange={(e) => setHistoryStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="all">All Status</option>
                <option value="Answered">Answered</option>
                <option value="No Answer">No Answer</option>
                <option value="Busy">Busy</option>
                <option value="Failed">Failed</option>
                <option value="Initiated">Initiated</option>
              </select>
              
              <select 
                value={historyDateFilter} 
                onChange={(e) => setHistoryDateFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>

              <button onClick={fetchHistory} className="text-xs font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors border border-indigo-100">
                Refresh
              </button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto border border-slate-200 rounded-xl bg-slate-50 relative">
            {loadingHistory ? (
              <div className="absolute inset-0 flex items-center justify-center bg-white/50">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <p className="text-sm font-medium">No broadcast history yet.</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-white sticky top-0 border-b border-slate-200 shadow-sm">
                  <tr>
                    <th className="p-3 w-10 text-center">
                      <input 
                        type="checkbox" 
                        checked={history.length > 0 && selectedHistoryRows.length === history.length}
                        onChange={handleSelectAllHistory}
                        className="rounded text-indigo-600 cursor-pointer"
                      />
                    </th>
                    <th className="p-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Phone</th>
                    <th className="p-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Recording</th>
                    <th className="p-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                    <th className="p-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {history.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3 text-center">
                        <input 
                          type="checkbox"
                          checked={selectedHistoryRows.includes(item.id)}
                          onChange={() => handleSelectHistoryRow(item.id)}
                          className="rounded text-indigo-600 cursor-pointer"
                        />
                      </td>
                      <td className="p-3">
                        <p className="text-sm font-bold text-slate-700">{item.phoneNumber}</p>
                        {item.studentNumber && <p className="text-[9px] font-medium text-emerald-600">Student ID: {item.studentNumber}</p>}
                      </td>
                      <td className="p-3 text-xs text-slate-600 font-medium">
                        {item.recordingName}
                      </td>
                      <td className="p-3">
                        <span className={`inline-block px-2 py-1 rounded-full text-[10px] font-bold ${
                          item.status === 'Answered' ? 'bg-emerald-100 text-emerald-700' :
                          item.status === 'Initiated' ? 'bg-blue-100 text-blue-700' :
                          item.status === 'Busy' ? 'bg-amber-100 text-amber-700' :
                          item.status === 'No Answer' ? 'bg-orange-100 text-orange-700' :
                          'bg-rose-100 text-rose-700'
                        }`}>
                          {item.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="p-3">
                        <p className="text-xs font-bold text-slate-700">{new Date(item.broadcastDate).toLocaleDateString()}</p>
                        <p className="text-[10px] text-slate-500">{new Date(item.broadcastDate).toLocaleTimeString()}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        
      </div>
    </div>
  );
}

export default VoiceBroadcast;

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Download, FileText, Calendar, Filter, BarChart2 } from 'lucide-react';
import Papa from 'papaparse';

export default function Reports() {
  const [reportType, setReportType] = useState('raw_dump');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [error, setError] = useState(null);

  const reportTypes = [
    { id: 'raw_dump', name: 'Raw Student Dump', description: 'Full export of student details within the date range.' },
    { id: 'counselor_performance', name: 'Counselor Performance', description: 'Aggregated leads and admission metrics by counselor.' },
    { id: 'source_distribution', name: 'Source Distribution', description: 'Leads count broken down by their acquisition source.' },
    { id: 'program_distribution', name: 'Program-wise Leads', description: 'Leads count broken down by Study Program.' },
    { id: 'college_distribution', name: 'College-wise Leads', description: 'Leads count broken down by College/Location.' },
    { id: 'zone_distribution', name: 'Zone-wise Leads', description: 'Leads count broken down by Zone (Red, Yellow, Green, etc.).' },
    { id: 'program_zone_matrix', name: 'Program vs Zone Matrix', description: 'Matrix showing Red, Yellow, Green counts per Program.' },
    { id: 'sentiment_analysis', name: 'AI Sentiment Analysis', description: 'Call-by-call sentiment analysis logs and AI scores.' },
    { id: 'agent_sentiment_summary', name: 'Agent-wise Sentiment Summary', description: 'Aggregated sentiment metrics grouped by Call Center Agent.' },
    { id: 'system_logs', name: 'System Activity Logs', description: 'Export of system audit and user activity logs.' }
  ];

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setReportData(null);
    
    try {
      const res = await axios.get('/api/reports/generate', {
        params: { type: reportType, startDate, endDate },
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setReportData(res.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to generate report.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadCSV = () => {
    if (!reportData || reportData.length === 0) return;
    
    const csv = Papa.unparse(reportData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${reportType}_report_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-8 font-sans bg-slate-50/50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <BarChart2 className="w-8 h-8 text-indigo-600" />
            Analytics <span className="text-indigo-600">Reports</span>
          </h1>
          <p className="text-slate-500 text-sm font-medium mt-1">
            Generate and export custom data reports for deeper insights.
          </p>
        </div>

        {/* Configuration Panel */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            <div className="col-span-1 md:col-span-1">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Report Type</label>
              <div className="space-y-3">
                {reportTypes.map(type => (
                  <label key={type.id} className={`flex items-start p-3 rounded-xl border cursor-pointer transition-all ${reportType === type.id ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-200' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}>
                    <input 
                      type="radio" 
                      name="reportType" 
                      value={type.id} 
                      checked={reportType === type.id} 
                      onChange={(e) => setReportType(e.target.value)} 
                      className="mt-1 w-4 h-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                    />
                    <div className="ml-3">
                      <p className={`text-sm font-bold ${reportType === type.id ? 'text-indigo-900' : 'text-slate-700'}`}>{type.name}</p>
                      <p className={`text-xs mt-0.5 ${reportType === type.id ? 'text-indigo-700' : 'text-slate-500'}`}>{type.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="col-span-1 md:col-span-2 flex flex-col justify-between">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Date Range</label>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Calendar className="h-4 w-4 text-slate-400" />
                      </div>
                      <input 
                        type="date" 
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all outline-none"
                      />
                    </div>
                  </div>
                  <span className="text-slate-400 font-bold">to</span>
                  <div className="flex-1">
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Calendar className="h-4 w-4 text-slate-400" />
                      </div>
                      <input 
                        type="date" 
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button 
                  onClick={handleGenerate}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-200 text-sm w-full md:w-auto"
                >
                  {loading ? (
                    <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> Generating...</>
                  ) : (
                    <><Filter className="w-4 h-4" /> Generate Report</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Results Preview Section */}
        {error && (
          <div className="mb-8 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-medium text-sm">
            {error}
          </div>
        )}

        {reportData && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Report Preview</h3>
                <p className="text-xs text-slate-500 font-medium">{reportData.length} total rows found</p>
              </div>
              <button 
                onClick={handleDownloadCSV}
                className="flex items-center justify-center gap-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 px-5 py-2.5 rounded-xl font-bold transition-colors text-sm"
              >
                <Download className="w-4 h-4" /> Download Sheet (CSV)
              </button>
            </div>
            
            <div className="overflow-x-auto">
              {reportData.length > 0 ? (
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-white">
                    <tr>
                      {Object.keys(reportData[0]).map((header) => (
                        <th key={header} className="px-6 py-3 text-left font-bold text-slate-500 text-xs uppercase tracking-wider whitespace-nowrap bg-slate-50/50">
                          {header.replace(/([A-Z])/g, ' $1').trim()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {reportData.slice(0, 50).map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                        {Object.values(row).map((val, j) => (
                          <td key={j} className="px-6 py-3 text-slate-700 whitespace-nowrap">
                            {val !== null && val !== undefined ? String(val) : '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="p-12 text-center text-slate-500 flex flex-col items-center">
                  <FileText className="w-12 h-12 text-slate-300 mb-3" />
                  <p className="font-medium text-lg text-slate-600">No data found</p>
                  <p className="text-sm">Try adjusting your date range parameters.</p>
                </div>
              )}
            </div>
            {reportData.length > 50 && (
              <div className="px-6 py-3 bg-indigo-50/50 border-t border-indigo-100 text-center text-xs font-bold text-indigo-700">
                Showing preview of first 50 rows. Download the sheet to see all {reportData.length} rows.
              </div>
            )}
          </div>
        )}
        
      </div>
    </div>
  );
}

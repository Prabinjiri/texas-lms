import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Target, Users, CheckCircle, Footprints, Flame, TrendingUp, Download } from 'lucide-react';

const ProgramSummaryTable = ({ user }) => {
  const [summaries, setSummaries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummaries = async () => {
      try {
        const res = await axios.get('/api/dashboard/program-summary-all', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        
        let data = res.data;
        // Filter based on user's assigned programs if they are not Admin
        if (user?.role !== 'Admin' && user?.assignedPrograms?.length > 0) {
          const assignedIds = user.assignedPrograms.map(p => p.id);
          data = data.filter(p => assignedIds.includes(p.id));
        }
        
        setSummaries(data);
      } catch (err) {
        console.error("Failed to fetch program summaries", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummaries();
  }, [user]);

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-slate-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in mb-8">
      <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-600 rounded-lg shadow-sm shadow-indigo-200">
            <Target className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">Program Performance Summary</h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Departmental Admission Metrics</p>
          </div>
        </div>
        <button className="text-slate-400 hover:text-slate-600 transition-colors">
          <Download className="w-4 h-4" />
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-[10px] text-slate-500 uppercase tracking-widest bg-slate-50/30 border-b border-slate-100">
            <tr>
              <th scope="col" className="px-6 py-4 font-black">Program Name</th>
              <th scope="col" className="px-6 py-4 font-black text-center">Total Leads</th>
              <th scope="col" className="px-6 py-4 font-black text-center text-orange-600">Hot Leads</th>
              <th scope="col" className="px-6 py-4 font-black text-center text-violet-600">Visits</th>
              <th scope="col" className="px-6 py-4 font-black text-center text-emerald-600">Admitted</th>
              <th scope="col" className="px-6 py-4 font-black text-center text-indigo-600">Conv. Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summaries.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center text-slate-400 font-medium italic">
                  No program data available.
                </td>
              </tr>
            ) : (
              summaries.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-bold text-slate-800">{s.name}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-bold text-xs">
                      <Users size={12} className="text-slate-400" /> {s.totalLeads}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center gap-1 bg-orange-50 text-orange-700 px-2.5 py-1 rounded-lg font-bold text-xs">
                      <Flame size={12} className="text-orange-400" /> {s.hotLeads}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center gap-1 bg-violet-50 text-violet-700 px-2.5 py-1 rounded-lg font-bold text-xs">
                      <Footprints size={12} className="text-violet-400" /> {s.visits}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg font-bold text-xs">
                      <CheckCircle size={12} className="text-emerald-400" /> {s.admitted}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-black text-indigo-600">{s.conversionRate}%</span>
                      <div className="w-16 h-1 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-indigo-500 rounded-full" 
                          style={{ width: `${s.conversionRate}%` }}
                        ></div>
                      </div>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProgramSummaryTable;

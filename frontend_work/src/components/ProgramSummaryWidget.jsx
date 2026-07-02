import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Target, Users, CheckCircle, MapPin, ChevronDown, Filter } from 'lucide-react';

const ProgramSummaryWidget = ({ user }) => {
  const [programs, setPrograms] = useState([]);
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPrograms();
  }, [user]);

  useEffect(() => {
    if (selectedProgramId) {
      fetchSummary(selectedProgramId);
    }
  }, [selectedProgramId]);

  const fetchPrograms = async () => {
    try {
      const res = await axios.get('/api/public/programs');
      let allPrograms = res.data;

      // Filter if not Admin and has assignments
      if (user?.role !== 'Admin' && user?.assignedPrograms?.length > 0) {
        const assignedIds = user.assignedPrograms.map(p => p.id);
        allPrograms = allPrograms.filter(p => assignedIds.includes(p.id));
      }

      setPrograms(allPrograms);
      if (allPrograms.length > 0) {
        setSelectedProgramId(allPrograms[0].id);
      }
    } catch (err) {
      console.error("Failed to fetch programs", err);
    }
  };

  const fetchSummary = async (programId) => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/dashboard/program-summary/${programId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSummary(res.data);
    } catch (err) {
      console.error("Failed to fetch program summary", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-full">
      <div className="p-6 border-b border-slate-50 bg-slate-50/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-100">
              <Target className="text-white" size={20} />
            </div>
            <div>
              <h2 className="text-slate-800 font-black text-lg tracking-tight">Program Performance</h2>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Departmental Summary</p>
            </div>
          </div>

          <div className="relative min-w-[200px]">
            <select
              value={selectedProgramId}
              onChange={(e) => setSelectedProgramId(e.target.value)}
              className="w-full appearance-none bg-white border border-slate-200 text-slate-700 text-[11px] uppercase tracking-wider font-black rounded-xl px-4 py-2.5 pr-10 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all cursor-pointer shadow-sm"
            >
              <option value="" disabled>Select Program</option>
              {programs.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
              <ChevronDown size={16} />
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 flex-1">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : summary ? (
          <div className="flex flex-col h-full">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {/* Main Metrics */}
              <div className="bg-indigo-50 rounded-2xl p-5 border border-indigo-100 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-3 opacity-10 transition-opacity group-hover:opacity-20">
                  <Users size={48} />
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <Users className="text-indigo-600" size={18} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-700">Total Leads</span>
                </div>
                <div className="text-3xl font-black text-slate-800">{summary.totalLeads}</div>
              </div>

              <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-100 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-3 opacity-10 transition-opacity group-hover:opacity-20">
                  <CheckCircle size={48} />
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <CheckCircle className="text-emerald-600" size={18} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700">Admitted</span>
                </div>
                <div className="text-3xl font-black text-slate-800">{summary.admittedCount}</div>
              </div>

              <div className="bg-orange-50 rounded-2xl p-5 border border-orange-100 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-3 opacity-10 transition-opacity group-hover:opacity-20">
                  <MapPin size={48} />
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <MapPin className="text-orange-600" size={18} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-orange-700">Visiting</span>
                </div>
                <div className="text-3xl font-black text-slate-800">{summary.visitingCount}</div>
              </div>
            </div>

            {/* Zone Breakdown */}
            <div className="mt-auto pt-6 border-t border-slate-100">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.25em] mb-5">Lead Quality Distribution</h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm text-center transition-all hover:shadow-md hover:border-emerald-100 group">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 mx-auto mb-3 shadow-[0_0_10px_rgba(16,185,129,0.3)]"></div>
                  <div className="text-xl font-black text-slate-800">{summary.greenZone}</div>
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider group-hover:text-emerald-600 transition-colors">Green Zone</div>
                </div>
                <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm text-center transition-all hover:shadow-md hover:border-amber-100 group">
                  <div className="w-2 h-2 rounded-full bg-amber-500 mx-auto mb-3 shadow-[0_0_10px_rgba(245,158,11,0.3)]"></div>
                  <div className="text-xl font-black text-slate-800">{summary.yellowZone}</div>
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider group-hover:text-amber-600 transition-colors">Yellow Zone</div>
                </div>
                <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm text-center transition-all hover:shadow-md hover:border-rose-100 group">
                  <div className="w-2 h-2 rounded-full bg-rose-500 mx-auto mb-3 shadow-[0_0_10px_rgba(244,63,94,0.3)]"></div>
                  <div className="text-xl font-black text-slate-800">{summary.redZone}</div>
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider group-hover:text-rose-600 transition-colors">Red Zone</div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400 space-y-4">
            <Filter size={32} className="opacity-20" />
            <p className="text-sm font-bold uppercase tracking-widest opacity-50">Select a program to view results</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgramSummaryWidget;

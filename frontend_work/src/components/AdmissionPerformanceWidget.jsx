import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendingUp, Users, MapPin, CheckCircle, Target, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const AdmissionPerformanceWidget = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPerformance();
  }, []);

  const fetchPerformance = async () => {
    try {
      const res = await axios.get('/api/dashboard/admission-performance', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="bg-white rounded-3xl p-8 animate-pulse border border-slate-200 h-[400px]"></div>;

  if (!data) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 h-full min-h-[400px] flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4 border border-slate-100">
          <Target className="w-8 h-8 text-slate-300" />
        </div>
        <h3 className="text-lg font-black text-slate-800 mb-1 tracking-tight">ADMISSION PERFORMANCE</h3>
        <p className="text-xs text-slate-500 max-w-[240px] font-medium leading-relaxed">No admission targets have been set for this week yet. Head to Program Targets to set them.</p>
        <Link to="/program-targets" className="mt-6 px-8 py-3 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-slate-800 transition-all shadow-lg active:scale-95">
          Manage Targets
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-5 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-100">
            <TrendingUp size={18} />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm tracking-tight leading-none uppercase">Admission Performance</h3>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Week {data.weekNumber}, {data.year}</p>
          </div>
        </div>
        <Link to="/program-targets" className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-xl transition-all border border-transparent hover:border-slate-200">
          <Target size={18} />
        </Link>
      </div>

      {/* Stats List */}
      <div className="p-4 overflow-y-auto flex-1 space-y-0">
        {data.stats.map((s) => {
          const progress = s.target > 0 ? Math.min(100, Math.round((s.admittedWeek / s.target) * 100)) : 0;
          
          return (
            <div key={s.programId} className="group py-2.5 border-b border-slate-100 last:border-0 hover:bg-slate-50/50 px-2 -mx-2 transition-colors rounded-lg">
              <div className="grid grid-cols-12 gap-3 items-center">
                {/* Program Name */}
                <div className="col-span-2">
                  <h4 className="text-sm font-bold text-slate-800 truncate uppercase">{s.programName}</h4>
                </div>

                {/* Pipeline Stats */}
                <div className="col-span-3 flex gap-4 text-xs">
                  <span className="text-slate-500">Int: <strong className="text-slate-800">{s.interestedWeek}</strong></span>
                  <span className="text-slate-500">Vis: <strong className="text-slate-800">{s.visitedWeek}</strong></span>
                </div>

                {/* Admission Stats */}
                <div className="col-span-4 flex justify-between text-xs text-slate-500 bg-white border border-slate-100 px-3 py-1.5 rounded-md shadow-sm">
                  <span>Today: <strong className="text-emerald-600">{s.admittedToday}</strong></span>
                  <span>Week: <strong className="text-indigo-600">{s.admittedWeek}</strong></span>
                  <span>Month: <strong className="text-purple-600">{s.admittedMonth}</strong></span>
                </div>

                {/* Target & Progress */}
                <div className="col-span-3 pl-2">
                  <div className="flex justify-between items-end mb-1">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Progress</span>
                    <div className="text-xs font-bold text-slate-800">
                      <span className="text-indigo-600">{s.admittedWeek}</span> / {s.target}
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-1000 ease-out rounded-full ${
                        progress >= 100 ? 'bg-emerald-500' : progress >= 50 ? 'bg-indigo-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {data.stats.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <Target size={48} className="opacity-10 mb-4" />
            <p className="text-sm font-bold">No programs defined</p>
          </div>
        )}
      </div>

      <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
        <Link to="/reports" className="inline-flex items-center gap-1.5 text-[10px] font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest transition-all">
          View Detailed Analytics <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
};

export default AdmissionPerformanceWidget;

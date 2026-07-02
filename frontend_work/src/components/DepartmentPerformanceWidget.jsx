import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendingUp, Users, MapPin, CheckCircle, Target, ArrowRight, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const DepartmentPerformanceWidget = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPerformance();
  }, []);

  const fetchPerformance = async () => {
    try {
      const res = await axios.get('/api/dashboard/department-performance', {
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

  if (!data || data.stats.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 h-full min-h-[400px] flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4 border border-slate-100">
          <Building2 className="w-8 h-8 text-slate-300" />
        </div>
        <h3 className="text-lg font-black text-slate-800 mb-1 tracking-tight">DEPARTMENT PERFORMANCE</h3>
        <p className="text-xs text-slate-500 max-w-[240px] font-medium leading-relaxed">No department performance data available for this week.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-5 bg-indigo-50/50 border-b border-indigo-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-100">
            <Building2 size={18} />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm tracking-tight leading-none uppercase">Department Performance</h3>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Week {data.weekNumber}, {data.year}</p>
          </div>
        </div>
      </div>

      {/* Stats List */}
      <div className="p-6 overflow-y-auto flex-1 space-y-6">
        {data.stats.map((s) => {
          const progress = s.target > 0 ? Math.min(100, Math.round((s.admittedWeek / s.target) * 100)) : 0;
          
          return (
            <div key={s.departmentId} className="group">
              <div className="flex items-end justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-black text-slate-800 truncate group-hover:text-indigo-600 transition-colors uppercase tracking-tight">{s.departmentName}</h4>
                  <div className="flex items-center gap-4 mt-1.5">
                    <div className="flex items-center gap-1">
                      <Users size={10} className="text-blue-500" />
                      <span className="text-[9px] font-black text-slate-500">INT: <span className="text-slate-800">{s.interestedWeek}</span></span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin size={10} className="text-amber-500" />
                      <span className="text-[9px] font-black text-slate-500">VISIT: <span className="text-slate-800">{s.visitedWeek}</span></span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">Aggregate Progress</div>
                  <div className="text-base font-black text-slate-800 leading-none">
                    {s.admittedWeek}<span className="text-slate-300 text-[10px] font-bold mx-0.5">/</span><span className="text-indigo-600">{s.target}</span>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                <div 
                  className={`h-full transition-all duration-1000 ease-out rounded-full ${
                    progress >= 100 ? 'bg-emerald-500' : progress >= 50 ? 'bg-indigo-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${progress}%` }}
                />
              </div>

              {/* Sub Stats Grid */}
              <div className="grid grid-cols-3 gap-2 mt-3">
                <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 flex flex-col items-center">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter mb-1">Today</p>
                  <p className="text-sm font-black text-slate-800 leading-none">{s.admittedToday}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 flex flex-col items-center">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter mb-1">Weekly</p>
                  <p className="text-sm font-black text-slate-800 leading-none">{s.admittedWeek}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 flex flex-col items-center">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter mb-1">Monthly</p>
                  <p className="text-sm font-black text-slate-800 leading-none">{s.admittedMonth}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
        <Link to="/reports" className="inline-flex items-center gap-1.5 text-[10px] font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest transition-all">
          View Detailed Departmental Reports <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
};

export default DepartmentPerformanceWidget;

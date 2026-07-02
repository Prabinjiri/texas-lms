import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Target, Award, TrendingUp, Calendar, ArrowRight, User } from 'lucide-react';
import { Link } from 'react-router-dom';

const MyPerformanceWidget = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPerformance();
  }, []);

  const fetchPerformance = async () => {
    try {
      const res = await axios.get('/api/dashboard/my-performance', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="bg-white rounded-3xl p-8 animate-pulse border border-slate-100 h-[300px]"></div>;
  if (!data) return null;

  const weekProgress = data.week.target > 0 ? Math.min(100, Math.round((data.week.actual / data.week.target) * 100)) : 0;
  const monthProgress = data.month.target > 0 ? Math.min(100, Math.round((data.month.actual / data.month.target) * 100)) : 0;

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-full group hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-500">
      <div className="px-6 py-5 bg-gradient-to-r from-slate-900 to-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-500/20">
            <Award size={18} />
          </div>
          <div>
            <h3 className="font-black text-white text-sm tracking-tight uppercase">My Performance</h3>
            <p className="text-[9px] font-bold text-indigo-300 uppercase tracking-widest">Enrollment Tracking</p>
          </div>
        </div>
        <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white/50">
           <User size={18} />
        </div>
      </div>

      <div className="p-6 space-y-8 flex-1">
        {/* Weekly Stats */}
        <div className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="p-1 bg-blue-50 text-blue-600 rounded-md"><Calendar size={12} /></span>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Weekly (Overall)</span>
              </div>
              <h4 className="text-2xl font-black text-slate-800">{data.week.actual} <span className="text-slate-300 text-sm">Admissions</span></h4>
            </div>
            <div className="text-right">
              <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg">Goal: {data.week.target}</span>
            </div>
          </div>
          <div className="relative pt-1">
            <div className="overflow-hidden h-2.5 mb-1 text-xs flex rounded-full bg-slate-100 shadow-inner">
              <div 
                style={{ width: `${weekProgress}%` }}
                className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center transition-all duration-1000 ${
                  weekProgress >= 100 ? 'bg-emerald-500' : 'bg-indigo-500'
                }`}
              ></div>
            </div>
            <div className="flex justify-between text-[9px] font-black uppercase tracking-tighter text-slate-400">
              <span>{weekProgress}% Complete</span>
              <span>{Math.max(0, data.week.target - data.week.actual)} More to go</span>
            </div>
          </div>
        </div>

        {/* Program Specific Goals (If any) */}
        {data.programStats && data.programStats.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Program-Specific Goals</h5>
            {data.programStats.map((ps, idx) => {
              const progProgress = ps.target > 0 ? Math.min(100, Math.round((ps.actual / ps.target) * 100)) : 0;
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span className="text-slate-700 truncate max-w-[120px]">{ps.programName}</span>
                    <span className="text-slate-500">{ps.actual} / {ps.target}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-1000 ${progProgress >= 100 ? 'bg-emerald-400' : 'bg-rose-400'}`}
                      style={{ width: `${progProgress}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Lifetime Stats Card */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
           <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm">
                <Target size={20} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Admissions</p>
                <p className="text-lg font-black text-slate-800">{data.total}</p>
              </div>
           </div>
           <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
             <Award size={18} />
           </div>
        </div>
      </div>

      <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
        <Link to="/leaderboard" className="inline-flex items-center gap-1.5 text-[10px] font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest transition-all">
          View Leaderboard <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
};

export default MyPerformanceWidget;

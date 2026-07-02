import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Target, TrendingUp, Users, CheckCircle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';

const ConversionAnalytics = () => {
  const [funnel, setFunnel] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/api/dashboard/conversion-rates', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
    .then(res => {
      setFunnel(res.data.funnel || []);
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  // Calculate percentages based on the first item (Total Leads)
  const total = funnel[0]?.count || 1;
  const chartData = funnel.map(item => ({
    ...item,
    percentage: ((item.count / total) * 100).toFixed(1)
  }));

  return (
    <div className="p-6 h-full font-sans max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-2">
          <Target className="text-indigo-600" size={28} /> Conversion Analytics
        </h1>
        <p className="text-sm text-slate-500 mt-2 font-medium">End-to-end Call Center to Admission Funnel tracking</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Funnel Visualization */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="text-emerald-500" size={20} />
            <h3 className="font-bold text-slate-800 text-lg tracking-tight">Lead Progression Funnel</h3>
          </div>
          
          <div className="flex-1 min-h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="stage" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 600, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 600, fill: '#64748b' }} />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload?.length) {
                      return (
                        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-800 text-xs">
                          <p className="font-black mb-1 text-slate-300">{payload[0].payload.stage}</p>
                          <p className="font-bold text-indigo-400 text-lg">{payload[0].value} Students</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">{payload[0].payload.percentage}% of Total Leads</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" activeDot={{ r: 6, strokeWidth: 0, fill: '#4f46e5' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Funnel Steps Breakdown */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-6">
            <Users className="text-indigo-500" size={20} />
            <h3 className="font-bold text-slate-800 text-lg tracking-tight">Stage Breakdown</h3>
          </div>
          
          <div className="space-y-4">
            {chartData.map((item, index) => {
              const prevItem = index > 0 ? chartData[index - 1] : null;
              const dropOff = prevItem ? prevItem.count - item.count : 0;
              const conversionFromPrev = prevItem && prevItem.count > 0 ? ((item.count / prevItem.count) * 100).toFixed(1) : 100;

              return (
                <div key={item.stage} className="relative bg-slate-50 p-4 rounded-2xl border border-slate-100 hover:bg-white hover:border-indigo-100 transition-all group">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-slate-800 text-sm group-hover:text-indigo-600 transition-colors">{item.stage}</span>
                    <span className="font-black text-slate-900 text-lg">{item.count}</span>
                  </div>
                  
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden mb-2">
                    <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${item.percentage}%` }}></div>
                  </div>
                  
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">{item.percentage}% of Pipeline</span>
                    {index > 0 && (
                      <span className={`font-bold ${conversionFromPrev > 50 ? 'text-emerald-500' : 'text-amber-500'}`}>
                        {conversionFromPrev}% Conversion Rate
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConversionAnalytics;

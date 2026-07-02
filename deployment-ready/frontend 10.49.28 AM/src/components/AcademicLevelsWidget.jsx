import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { GraduationCap } from 'lucide-react';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const SectionHeader = ({ title, subtitle, icon: Icon }) => (
  <div className="flex items-center justify-between mb-6">
    <div className="flex items-center gap-3">
      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
        <Icon size={18} />
      </div>
      <div>
        <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">{title}</h3>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{subtitle}</p>
      </div>
    </div>
  </div>
);

const AcademicLevelsWidget = ({ levelSummary }) => {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col h-full">
      <SectionHeader title="Academic Levels" subtitle="Leads by Level" icon={GraduationCap} />
      <div className="flex-1 flex flex-col">
        <div className="h-[240px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie 
                data={levelSummary} 
                cx="50%" 
                cy="50%" 
                innerRadius={65} 
                outerRadius={90} 
                paddingAngle={5} 
                dataKey="count"
                stroke="none"
              >
                {levelSummary.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <RechartsTooltip 
                content={({ active, payload }) => {
                  if (active && payload?.length) {
                    return (
                      <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-800 text-xs">
                        <p className="font-black mb-1">{payload[0].name}</p>
                        <p className="font-bold text-indigo-400 text-lg">{payload[0].value} Leads</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center bg-white/80 backdrop-blur-sm w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-sm">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Segregation</p>
              <p className="text-xl font-black text-slate-900 leading-none">{levelSummary.length} Levels</p>
            </div>
          </div>
        </div>

        {/* Custom Organized Legend for Levels */}
        <div className="grid grid-cols-2 gap-3 mt-2 px-2 overflow-y-auto max-h-[120px] custom-scrollbar">
          {levelSummary.map((item, index) => (
            <div key={index} className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-50 bg-slate-50/50 hover:bg-white hover:shadow-sm transition-all group">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
              <span className="text-[10px] font-bold text-slate-600 truncate">{item.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AcademicLevelsWidget;

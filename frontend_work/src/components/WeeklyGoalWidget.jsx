import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Target } from 'lucide-react';

const WeeklyGoalWidget = () => {
  const navigate = useNavigate();

  return (
    <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200 relative overflow-hidden h-full min-h-[300px]">
      <div className="relative z-10">
        <h3 className="text-2xl font-black mb-2">Weekly Goal</h3>
        <p className="text-indigo-100 text-sm mb-6">Track your program-wise admission targets and push for the green zone!</p>
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
            <Target size={24} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200">Management</p>
            <p className="font-bold text-sm">Review all counselor targets.</p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button onClick={() => navigate('/program-targets')} className="w-full py-3 bg-white text-indigo-600 rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-lg">
            Program Targets
          </button>
          <button onClick={() => navigate('/user-targets')} className="w-full py-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-lg border border-white/20">
            Counselor Targets
          </button>
        </div>
      </div>
      <Target size={200} className="absolute -right-20 -bottom-20 text-white opacity-10 rotate-12" />
    </div>
  );
};

export default WeeklyGoalWidget;

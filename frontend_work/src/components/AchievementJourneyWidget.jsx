import React from 'react';
import { Award } from 'lucide-react';

const AchievementJourneyWidget = () => {
  return (
    <div className="bg-white rounded-3xl p-8 border border-slate-200 h-full flex flex-col justify-center relative overflow-hidden group">
      <div className="relative z-10">
        <h3 className="text-2xl font-black text-slate-800 mb-2 tracking-tight uppercase">Your Achievement Journey</h3>
        <p className="text-slate-500 text-sm mb-6 max-w-md">Every admission counts towards the overall success of the institution. Stay focused on your weekly and monthly goals to reach the top of the leaderboard!</p>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span className="text-[10px] font-black text-slate-400 uppercase">On Track</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
            <span className="text-[10px] font-black text-slate-400 uppercase">Focus Needed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-rose-500"></div>
            <span className="text-[10px] font-black text-slate-400 uppercase">Action Required</span>
          </div>
        </div>
      </div>
      <Award size={120} className="absolute -right-10 -bottom-10 text-slate-100 group-hover:text-indigo-50 group-hover:rotate-12 transition-all duration-700" />
    </div>
  );
};

export default AchievementJourneyWidget;

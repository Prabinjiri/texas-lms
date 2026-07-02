import React from 'react';
import { Trophy, Flame, Star, Zap } from 'lucide-react';

const GamificationWidget = ({ stats, role }) => {
  // Simple logic to calculate level based on admits/calls
  let points = 0;
  if (role === 'call center') {
    points = (stats?.called || 0) * 10;
  } else {
    points = (stats?.admittedCount || 0) * 100 + (stats?.greenZone || 0) * 20;
  }

  const level = Math.max(1, Math.floor(points / 500) + 1);
  const currentXP = points % 500;
  const nextLevelXP = 500;
  const progress = (currentXP / nextLevelXP) * 100;

  // Fake streak for demonstration
  const streak = Math.floor(Math.random() * 5) + 3; 

  return (
    <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-2xl shadow-lg border border-indigo-800 p-6 text-white relative overflow-hidden h-full flex flex-col justify-between">
      {/* Background decorations */}
      <div className="absolute top-0 right-0 -mr-10 -mt-10 w-40 h-40 bg-white opacity-5 rounded-full blur-2xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 -ml-10 -mb-10 w-32 h-32 bg-fuchsia-500 opacity-10 rounded-full blur-2xl pointer-events-none"></div>

      <div className="flex justify-between items-start mb-6 relative z-10">
        <div>
          <h2 className="text-xl font-black flex items-center gap-2 mb-1">
            <Trophy className="text-yellow-400" size={20} /> Level {level}
          </h2>
          <p className="text-indigo-200 text-xs font-bold uppercase tracking-wider">Top Performer</p>
        </div>
        
        <div className="bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 flex items-center gap-2">
          <Flame className="text-orange-400" size={16} />
          <span className="font-black text-sm">{streak} Day Streak</span>
        </div>
      </div>

      <div className="relative z-10">
        <div className="flex justify-between text-xs font-bold mb-2">
          <span className="text-indigo-200">{currentXP} XP</span>
          <span className="text-indigo-300">Level {level + 1} ({nextLevelXP} XP)</span>
        </div>
        <div className="h-3 w-full bg-indigo-950/50 rounded-full overflow-hidden border border-indigo-800/50">
          <div 
            className="h-full bg-gradient-to-r from-fuchsia-500 to-yellow-400 rounded-full transition-all duration-1000 ease-out relative"
            style={{ width: `${progress}%` }}
          >
            <div className="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_2s_infinite]"></div>
          </div>
        </div>
        <p className="text-[10px] text-center text-indigo-300 mt-4 font-semibold">
          {role === 'call center' ? 'Make 10 more calls to level up!' : 'Get 1 more admission to hit the next tier!'}
        </p>
      </div>
    </div>
  );
};

export default GamificationWidget;

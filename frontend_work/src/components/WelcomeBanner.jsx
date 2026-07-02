import React from 'react';
import { Sparkles, Target, Zap } from 'lucide-react';

const WelcomeBanner = ({ user, stats }) => {
  const hour = new Date().getHours();
  let greeting = 'Good evening';
  if (hour < 12) greeting = 'Good morning';
  else if (hour < 17) greeting = 'Good afternoon';

  const role = user?.role?.toLowerCase() || '';
  const firstName = user?.fullName?.split(' ')[0] || user?.username || 'User';

  let message = "Ready to conquer the day? 🚀";
  let Icon = Sparkles;
  let bgClass = "bg-gradient-to-r from-indigo-500 to-purple-600";
  let textClass = "text-indigo-100";

  if (role === 'admin') {
    message = "Here's your bird's eye view of the empire today. 👑";
    bgClass = "bg-gradient-to-r from-slate-800 to-slate-900";
    textClass = "text-slate-400";
  } else if (role === 'counselor') {
    message = `You have ${stats?.visitingToday || 0} visits scheduled today. Let's get those admissions! 🎯`;
    Icon = Target;
    bgClass = "bg-gradient-to-r from-emerald-500 to-teal-600";
    textClass = "text-emerald-100";
  } else if (role === 'callcenter' || role === 'call center') {
    message = "You're doing great! Keep dialing and hitting those targets! 🔥";
    Icon = Zap;
    bgClass = "bg-gradient-to-r from-rose-500 to-orange-500";
    textClass = "text-rose-100";
  }

  return (
    <div className={`rounded-3xl p-6 md:p-8 mb-6 ${bgClass} text-white shadow-lg relative overflow-hidden flex items-center justify-between`}>
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white opacity-5 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 rounded-full bg-black opacity-10 blur-2xl pointer-events-none"></div>
      
      <div className="relative z-10">
        <h1 className="text-3xl md:text-4xl font-black mb-2 flex items-center gap-3 tracking-tight">
          {greeting}, {firstName}! <Icon size={32} className="opacity-80" />
        </h1>
        <p className={`text-sm md:text-base font-medium ${textClass}`}>
          {message}
        </p>
      </div>
    </div>
  );
};

export default WelcomeBanner;

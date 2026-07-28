import React from 'react';
import { MessageSquare, Bot, AlertCircle } from 'lucide-react';

export default function ChatbotStatsWidget({ stats }) {
  const handled = stats?.botHandledCount || 0;
  const unhandled = stats?.botUnhandledCount || 0;
  const total = handled + unhandled;
  
  return (
    <div className="col-span-12">
      <div className="rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col lg:flex-row bg-white">
        
        {/* Left Side: Premium AI Banner */}
        <div 
          className="lg:w-2/5 p-8 relative flex flex-col justify-end text-white overflow-hidden min-h-[220px]"
          style={{ 
            backgroundImage: 'url(/assets/ai_brain.png)', 
            backgroundSize: 'cover', 
            backgroundPosition: 'center' 
          }}
        >
          {/* Dark Overlay for better text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent"></div>
          
          <div className="relative z-10">
            <div className="inline-flex items-center justify-center p-2 bg-white/20 backdrop-blur-md rounded-xl mb-4 border border-white/10 shadow-xl">
              <Bot size={24} className="text-cyan-300 drop-shadow-md" />
            </div>
            <h2 className="text-2xl font-black tracking-tight drop-shadow-sm">
              Chatbot Engine
            </h2>
            <p className="text-sm font-medium text-cyan-50 mt-1 opacity-90 leading-relaxed">
              Real-time analysis of automated responses and human escalations.
            </p>
          </div>
        </div>

        {/* Right Side: Stats */}
        <div className="lg:w-3/5 p-6 lg:p-8 flex flex-col justify-center bg-slate-50">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 transition-all hover:-translate-y-1 hover:shadow-md">
              <p className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400 mb-2">Total Queries</p>
              <p className="text-4xl font-black text-slate-800">{total}</p>
            </div>
            
            <div className="bg-emerald-50 rounded-2xl p-5 shadow-sm border border-emerald-100 transition-all hover:-translate-y-1 hover:shadow-md">
              <p className="text-[10px] font-black uppercase tracking-[0.15em] text-emerald-600 flex items-center gap-1.5 mb-2">
                <MessageSquare size={12} /> Resolved
              </p>
              <p className="text-4xl font-black text-emerald-700">{handled}</p>
              <p className="text-[10px] font-bold text-emerald-600/70 mt-1.5 leading-tight">Without human intervention</p>
            </div>
            
            <div className="bg-rose-50 rounded-2xl p-5 shadow-sm border border-rose-100 transition-all hover:-translate-y-1 hover:shadow-md">
              <p className="text-[10px] font-black uppercase tracking-[0.15em] text-rose-600 flex items-center gap-1.5 mb-2">
                <AlertCircle size={12} /> Escalated
              </p>
              <p className="text-4xl font-black text-rose-700">{unhandled}</p>
              <p className="text-[10px] font-bold text-rose-600/70 mt-1.5 leading-tight">Required agent help</p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

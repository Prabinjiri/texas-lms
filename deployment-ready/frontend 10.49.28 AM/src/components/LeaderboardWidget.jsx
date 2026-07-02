import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trophy, Phone, Flame, Star, Calendar, CheckCircle, UserCheck, Zap } from 'lucide-react';

const MEDAL = ['🥇', '🥈', '🥉'];
const RANK_BG = [
  'bg-gradient-to-r from-yellow-400 to-amber-500',
  'bg-gradient-to-r from-slate-300 to-slate-400',
  'bg-gradient-to-r from-orange-400 to-amber-600',
];
const CARD_STYLE = [
  'bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-300 shadow-amber-100',
  'bg-gradient-to-r from-slate-50 to-gray-100 border-slate-300 shadow-slate-100',
  'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200 shadow-orange-100',
];
const AVATAR_COLORS = [
  'bg-amber-500', 'bg-slate-500', 'bg-orange-500',
  'bg-indigo-500', 'bg-emerald-500', 'bg-pink-500',
];

// ── Competitive Call Center Row ──────────────────────────────────────────────
const CCRow = ({ agent, idx, topScore }) => {
  const isTop3 = idx < 3;
  const pct = topScore > 0 ? Math.min(100, (agent.score / topScore) * 100) : 0;
  const barColor = idx === 0 ? 'bg-amber-500' : idx === 1 ? 'bg-slate-400' : idx === 2 ? 'bg-orange-400' : 'bg-indigo-400';

  return (
    <div className={`relative flex items-center gap-2.5 p-2 rounded-lg border shadow-sm transition-all hover:scale-[1.01] ${
      isTop3 ? `${CARD_STYLE[idx]} shadow-md` : 'bg-white border-slate-100'
    }`}>
      {/* Rank badge */}
      <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
        isTop3 ? `${RANK_BG[idx]} text-white shadow` : 'bg-slate-100 text-slate-500 border border-slate-200'
      }`}>
        {isTop3 ? MEDAL[idx] : idx + 1}
      </div>

      {/* Avatar */}
      <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-white font-black text-xs ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>
        {agent.name.charAt(0).toUpperCase()}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-black text-slate-900 text-xs truncate">{agent.name}</span>
          {idx === 0 && (
            <span className="text-[9px] font-black bg-amber-500 text-white px-1.5 py-0.5 rounded-full animate-pulse">
              🔥 KING
            </span>
          )}
          {idx === 1 && (
            <span className="text-[9px] font-black bg-slate-500 text-white px-1.5 py-0.5 rounded-full">
              ⚡ CHASER
            </span>
          )}
          {idx === 2 && (
            <span className="text-[9px] font-black bg-orange-500 text-white px-1.5 py-0.5 rounded-full">
              🎯 HUNTER
            </span>
          )}
        </div>
        {/* Stats pills */}
        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          <span className="text-[9px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-full font-bold flex items-center gap-0.5 border border-blue-100">
            <Phone size={7} /> {agent.callsToday}
          </span>
          <span className="text-[9px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-full font-bold flex items-center gap-0.5 border border-amber-100">
            <Flame size={7} /> {agent.interested}
          </span>
          <span className="text-[9px] text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded-full font-bold flex items-center gap-0.5 border border-purple-100">
            <Calendar size={7} /> {agent.visitsScheduled}
          </span>
        </div>
        {/* Progress bar */}
        <div className="mt-1.5 w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-1.5 rounded-full transition-all duration-700 ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Score */}
      <div className="text-right shrink-0">
        <div className={`text-lg font-black ${isTop3 ? 'text-slate-900' : 'text-slate-700'}`}>{agent.score}</div>
        <div className="text-[9px] text-slate-400 uppercase font-bold">pts</div>
      </div>
    </div>
  );
};

// ── Counselor Row ─────────────────────────────────────────────────────────────
const AgentRow = ({ agent, idx }) => (
  <div className={`flex items-center gap-2.5 p-2 rounded-lg transition-all ${
    idx === 0 ? 'bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200' :
    idx === 1 ? 'bg-slate-50 border border-slate-200' :
    idx === 2 ? 'bg-purple-50 border border-purple-100' :
    'bg-white border border-slate-100'
  }`}>
    <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
      idx < 3 ? `${RANK_BG[idx]} text-white` : 'bg-slate-100 text-slate-500'
    }`}>
      {idx < 3 ? MEDAL[idx] : idx + 1}
    </div>
    <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-white font-black text-sm ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>
      {agent.name.charAt(0).toUpperCase()}
    </div>
    <div className="flex-1 min-w-0">
      <div className="font-bold text-xs text-slate-800 truncate leading-none">
        {agent.name} {idx === 0 && <span className="text-[8px] text-indigo-600 font-black ml-1">⭐</span>}
      </div>
      <div className="flex items-center gap-2 mt-1">
        <span className="text-[9px] text-slate-500 flex items-center gap-0.5 leading-none"><Calendar size={7} /> {agent.visitsThisMonth}</span>
        <span className="text-[9px] text-emerald-600 font-bold flex items-center gap-0.5 leading-none"><CheckCircle size={7} /> {agent.totalAdmitted}</span>
      </div>
    </div>
    <div className="text-right shrink-0">
      <div className="text-xs font-black text-slate-800 leading-none">{agent.score}</div>
      <div className="text-[8px] text-slate-400 font-semibold uppercase leading-none mt-0.5">pts</div>
    </div>
  </div>
);

// ── Main Widget ───────────────────────────────────────────────────────────────
const LeaderboardWidget = () => {
  const userRaw = localStorage.getItem('user');
  const user    = userRaw ? JSON.parse(userRaw) : null;
  const role    = user?.role || '';
  const isCallCenter = role === 'CallCenter' || role === 'Call Center';

  const [activeTab, setActiveTab] = useState(isCallCenter ? 'cc' : 'agents');
  const [ccData, setCcData]       = useState([]);
  const [agentData, setAgentData] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };
    Promise.all([
      axios.get('/api/leaderboard',        { headers }).then(r => setCcData(r.data)).catch(() => {}),
      axios.get('/api/leaderboard/agents', { headers }).then(r => setAgentData(r.data)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-32">
      <div className="animate-spin w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full" />
    </div>
  );

  const topScore = ccData.length > 0 ? Math.max(...ccData.map(d => d.score)) : 1;

  return (
    <div>
      {/* Tab toggle — hide Counselors tab for Call Center role */}
      <div className="flex gap-1 mb-3 bg-slate-100 p-1 rounded-xl">
        <button
          onClick={() => setActiveTab('cc')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
            activeTab === 'cc'
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Phone size={11} /> Call Center
        </button>
        {/* Only show Counselors tab to non-CallCenter roles */}
        {!isCallCenter && (
          <button
            onClick={() => setActiveTab('agents')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
              activeTab === 'agents'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            🎓 Counselors
          </button>
        )}
      </div>

      {/* Call Center Board */}
      {activeTab === 'cc' && (
        <div className="space-y-2">
          {/* Competitive header bar */}
          {ccData.length > 0 && (
            <div className="flex items-center justify-between px-1 mb-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Zap size={10} className="text-amber-500" /> Live Rankings
              </span>
              <span className="text-[10px] font-black text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                {ccData.length} agents competing
              </span>
            </div>
          )}
          {ccData.length === 0
            ? (
              <div className="text-center py-8 text-slate-400">
                <Trophy size={28} className="mx-auto mb-2 opacity-20" />
                <p className="text-xs font-semibold">No call data yet</p>
                <p className="text-[10px] text-slate-300 mt-1">Start calling to appear here!</p>
              </div>
            )
            : ccData.slice(0, 6).map((agent, idx) => (
              <CCRow key={agent.name} agent={agent} idx={idx} topScore={topScore} />
            ))
          }
        </div>
      )}

      {/* Counselors Board */}
      {activeTab === 'agents' && (
        <div className="space-y-2">
          {agentData.length === 0
            ? (
              <div className="text-center py-6 text-slate-400 text-xs">
                <UserCheck size={24} className="mx-auto mb-2 opacity-20" />
                No counselor data yet
              </div>
            )
            : agentData.slice(0, 6).map((agent, idx) => (
              <AgentRow key={agent.name} agent={agent} idx={idx} />
            ))
          }
        </div>
      )}
    </div>
  );
};

export default LeaderboardWidget;

import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Trophy, Phone, Calendar, CheckCircle, RefreshCw,
  Flame, Target, Users, UserCheck, Star, TrendingUp
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// ─── shared constants ─────────────────────────────────────────────
const MEDAL_BG     = ['bg-gradient-to-br from-yellow-400 to-amber-500','bg-gradient-to-br from-slate-300 to-slate-400','bg-gradient-to-br from-orange-400 to-amber-600'];
const MEDAL_BORDER = ['border-amber-300','border-slate-300','border-orange-300'];
const CARD_BG      = ['bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-200','bg-gradient-to-r from-slate-50 to-gray-50 border-slate-200','bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200'];
const AVATAR_COLORS = ['bg-amber-500','bg-slate-400','bg-orange-400','bg-indigo-500','bg-emerald-500','bg-pink-500','bg-teal-500','bg-violet-500'];
const BAR_COLORS   = ['#f59e0b','#94a3b8','#f97316','#6366f1','#22c55e','#ec4899','#14b8a6','#a855f7'];

const StatPill = ({ icon: Icon, label, value, color }) => (
  <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${color}`}>
    <Icon size={11} /><span>{value}</span>
    <span className="font-medium opacity-70">{label}</span>
  </div>
);

const ProgressBar = ({ value, max, color = 'bg-indigo-500' }) => (
  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
    <div className={`h-1.5 rounded-full transition-all ${color}`}
      style={{ width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%` }} />
  </div>
);

// ─── Call Center Board ───────────────────────────────────────────
const CallCenterBoard = () => {
  const [data, setData]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [period, setPeriod]     = useState('week');
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/leaderboard', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setData(res.data); setLastUpdated(new Date());
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const sorted = [...data].sort((a, b) =>
    period === 'today' ? b.callsToday - a.callsToday :
    period === 'month' ? b.callsMonth - a.callsMonth : b.score - a.score
  );
  const topCalls = Math.max(...data.map(d => period === 'today' ? d.callsToday : period === 'month' ? d.callsMonth : d.callsWeek), 1);
  const chartData = sorted.slice(0, 8).map(a => ({
    name: a.name.split(' ')[0],
    calls: period === 'today' ? a.callsToday : period === 'month' ? a.callsMonth : a.callsWeek,
  }));
  const totals = data.reduce((acc, a) => ({
    calls: acc.calls + a.callsMonth, interested: acc.interested + a.interested,
    visits: acc.visits + a.visitsScheduled, agents: acc.agents + 1
  }), { calls: 0, interested: 0, visits: 0, agents: 0 });

  return (
    <div>
      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Active Agents', value: totals.agents, icon: Users, grad: 'from-violet-500 to-purple-600' },
          { label: 'Calls This Month', value: totals.calls, icon: Phone, grad: 'from-blue-500 to-indigo-600' },
          { label: 'Interested Leads', value: totals.interested, icon: Flame, grad: 'from-amber-500 to-orange-600' },
          { label: 'Visits Scheduled', value: totals.visits, icon: Calendar, grad: 'from-emerald-500 to-green-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${s.grad} flex items-center justify-center mb-3`}>
              <s.icon size={18} className="text-white" />
            </div>
            <div className="text-2xl font-black text-slate-800">{s.value}</div>
            <div className="text-xs text-slate-500 font-medium mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Rankings */}
        <div className="xl:col-span-2 space-y-3">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Rankings</h2>
          {loading ? (
            <div className="flex items-center justify-center h-64 bg-white rounded-2xl border border-slate-200">
              <div className="animate-spin w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full" />
            </div>
          ) : sorted.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 text-slate-400">
              <Trophy size={40} className="mx-auto mb-3 opacity-20" />
              <p className="font-semibold">No call data yet</p>
            </div>
          ) : sorted.map((agent, idx) => {
            const callCount = period === 'today' ? agent.callsToday : period === 'month' ? agent.callsMonth : agent.callsWeek;
            const isTop3 = idx < 3;
            return (
              <div key={agent.name}
                className={`flex items-center gap-4 p-4 rounded-2xl border transition-all hover:shadow-md ${isTop3 ? `${CARD_BG[idx]} border` : 'bg-white border-slate-200'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shrink-0 border-2 ${isTop3 ? `${MEDAL_BG[idx]} text-white ${MEDAL_BORDER[idx]}` : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                  {idx === 0 ? <Trophy size={16} /> : idx + 1}
                </div>
                <div className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-white font-black text-base ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>
                  {agent.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-800 text-sm">{agent.name}</span>
                    {idx === 0 && <span className="text-[10px] font-black text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">⭐ TOP AGENT</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <StatPill icon={Phone}        label="calls"      value={callCount}           color="text-blue-700 bg-blue-50 border-blue-100" />
                    <StatPill icon={Flame}        label="interested" value={agent.interested}     color="text-amber-700 bg-amber-50 border-amber-100" />
                    <StatPill icon={Calendar}     label="visits"     value={agent.visitsScheduled} color="text-purple-700 bg-purple-50 border-purple-100" />
                    <StatPill icon={CheckCircle}  label="admitted"   value={agent.admissions}    color="text-emerald-700 bg-emerald-50 border-emerald-100" />
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={callCount} max={topCalls} color={isTop3 ? ['bg-amber-500','bg-slate-400','bg-orange-400'][idx] : 'bg-indigo-400'} />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-black text-slate-800">{agent.score}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wide font-bold">pts</div>
                  <div className={`text-xs font-bold mt-1 ${agent.answerRate >= 70 ? 'text-emerald-600' : agent.answerRate >= 50 ? 'text-amber-600' : 'text-red-500'}`}>
                    {agent.answerRate}% answer rate
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right side */}
        <div className="space-y-6">
          <div>
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Call Volume</h2>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#475569', fontWeight: 700 }} width={55} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Bar dataKey="calls" name="Calls" radius={[0, 6, 6, 0]}>
                    {chartData.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
              <Target size={14} className="text-indigo-500" /> Scoring Guide
            </h3>
            <div className="space-y-2">
              {[
                ['Call logged (this week)', '+2', 'text-blue-600'],
                ['Student marked Interested', '+8', 'text-amber-600'],
                ['Visit scheduled', '+5', 'text-purple-600'],
                ['Student admitted', '+10', 'text-emerald-600'],
              ].map(([label, pts, color]) => (
                <div key={label} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">{label}</span>
                  <span className={`font-black ${color}`}>{pts} pts</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Agent / Counselor Board ─────────────────────────────────────
const AgentBoard = () => {
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/leaderboard/agents', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setData(res.data);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const topVisits = Math.max(...data.map(d => d.visitsThisMonth), 1);

  const totals = data.reduce((acc, a) => ({
    counselors: acc.counselors + 1,
    visits: acc.visits + a.visitsThisMonth,
    admitted: acc.admitted + a.totalAdmitted,
    hotLeads: acc.hotLeads + a.hotLeads
  }), { counselors: 0, visits: 0, admitted: 0, hotLeads: 0 });

  const chartData = data.slice(0, 8).map(a => ({
    name: a.name.split(' ')[0],
    admitted: a.totalAdmitted,
    visits: a.visitsThisMonth
  }));

  return (
    <div>
      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Counselors', value: totals.counselors, icon: UserCheck, grad: 'from-violet-500 to-purple-600' },
          { label: 'Visits This Month', value: totals.visits, icon: Calendar, grad: 'from-blue-500 to-indigo-600' },
          { label: 'Total Admitted', value: totals.admitted, icon: CheckCircle, grad: 'from-emerald-500 to-green-600' },
          { label: 'Hot Leads', value: totals.hotLeads, icon: Flame, grad: 'from-amber-500 to-orange-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${s.grad} flex items-center justify-center mb-3`}>
              <s.icon size={18} className="text-white" />
            </div>
            <div className="text-2xl font-black text-slate-800">{s.value}</div>
            <div className="text-xs text-slate-500 font-medium mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-3">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Counselor Rankings</h2>
          {loading ? (
            <div className="flex items-center justify-center h-64 bg-white rounded-2xl border border-slate-200">
              <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 text-slate-400">
              <UserCheck size={40} className="mx-auto mb-3 opacity-20" />
              <p className="font-semibold">No counselor data yet</p>
            </div>
          ) : data.map((agent, idx) => {
            const isTop3 = idx < 3;
            return (
              <div key={agent.name}
                className={`flex items-center gap-4 p-4 rounded-2xl border transition-all hover:shadow-md ${isTop3 ? `${CARD_BG[idx]} border` : 'bg-white border-slate-200'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shrink-0 border-2 ${isTop3 ? `${MEDAL_BG[idx]} text-white ${MEDAL_BORDER[idx]}` : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                  {idx === 0 ? <Star size={16} className="fill-current" /> : idx + 1}
                </div>
                <div className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-white font-black text-base ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>
                  {agent.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-800 text-sm">{agent.name}</span>
                    {idx === 0 && <span className="text-[10px] font-black text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full border border-indigo-200">⭐ TOP COUNSELOR</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <StatPill icon={Calendar}    label="visits/mo"   value={agent.visitsThisMonth} color="text-blue-700 bg-blue-50 border-blue-100" />
                    <StatPill icon={CheckCircle} label="completed"   value={agent.completedVisits} color="text-emerald-700 bg-emerald-50 border-emerald-100" />
                    <StatPill icon={Flame}       label="hot leads"   value={agent.hotLeads}        color="text-amber-700 bg-amber-50 border-amber-100" />
                    <StatPill icon={Trophy}      label="admitted"    value={agent.totalAdmitted}   color="text-purple-700 bg-purple-50 border-purple-100" />
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={agent.visitsThisMonth} max={topVisits} color={isTop3 ? ['bg-amber-500','bg-slate-400','bg-orange-400'][idx] : 'bg-indigo-400'} />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-black text-slate-800">{agent.score}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wide font-bold">pts</div>
                  <div className={`text-xs font-bold mt-1 ${agent.conversionRate >= 70 ? 'text-emerald-600' : agent.conversionRate >= 40 ? 'text-amber-600' : 'text-red-500'}`}>
                    {agent.conversionRate}% conversion
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Performance Chart</h2>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#475569', fontWeight: 700 }} width={55} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Bar dataKey="admitted" name="Admitted" radius={[0, 6, 6, 0]} fill="#22c55e" />
                  <Bar dataKey="visits" name="Visits" radius={[0, 6, 6, 0]} fill="#6366f1" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
              <Target size={14} className="text-indigo-500" /> Scoring Guide
            </h3>
            <div className="space-y-2">
              {[
                ['New lead this month', '+2', 'text-blue-600'],
                ['Visit scheduled', '+3', 'text-indigo-600'],
                ['Hot lead', '+4', 'text-amber-600'],
                ['Completed visit', '+5', 'text-purple-600'],
                ['Student admitted', '+15', 'text-emerald-600'],
              ].map(([label, pts, color]) => (
                <div key={label} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">{label}</span>
                  <span className={`font-black ${color}`}>{pts} pts</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Main Leaderboard Page ───────────────────────────────────────
const Leaderboard = () => {
  const userRaw = localStorage.getItem('user');
  const user    = userRaw ? JSON.parse(userRaw) : null;
  const role    = user?.role || '';

  const isCallCenter = role === 'CallCenter' || role === 'Call Center';

  // Default tab by role; all roles can switch freely
  const [activeTab, setActiveTab] = useState(isCallCenter ? 'callcenter' : 'agents');
  const [period, setPeriod]       = useState('week');
  const [loading, setLoading]     = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const refresh = () => setLastUpdated(new Date());

  const tabs = [
    { key: 'callcenter', label: '📞 Call Center', color: 'amber' },
    { key: 'agents',     label: '🎓 Counselors',  color: 'indigo' },
  ];

  const periodColor = { today: 'bg-sky-500', week: 'bg-amber-500', month: 'bg-indigo-500' };

  return (
    <div className="p-6 font-sans min-h-screen bg-slate-50">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
            <Trophy size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Leaderboard</h1>
            <p className="text-sm text-slate-500">Live rankings — {lastUpdated.toLocaleTimeString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
            {[['today','Today'],['week','This Week'],['month','This Month']].map(([k,l]) => (
              <button key={k} onClick={() => setPeriod(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${period === k ? `${periodColor[k]} text-white shadow` : 'text-slate-500 hover:text-slate-700'}`}>
                {l}
              </button>
            ))}
          </div>
          <button onClick={refresh}
            className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-50 shadow-sm transition-all">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Tab selector — available to ALL roles */}
      <div className="flex gap-2 mb-6">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm ${activeTab === tab.key
              ? tab.color === 'amber' ? 'bg-amber-500 text-white' : 'bg-indigo-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Board content */}
      {activeTab === 'callcenter' && <CallCenterBoard key={`cc-${lastUpdated}`} period={period} />}
      {activeTab === 'agents'     && <AgentBoard      key={`ag-${lastUpdated}`} />}
    </div>
  );
};


export default Leaderboard;

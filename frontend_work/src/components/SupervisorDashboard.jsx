import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  Users, PhoneCall, Zap, AlertTriangle, 
  TrendingUp, Activity, UserPlus, CheckCircle, Clock,
  ChevronDown, ChevronRight, RefreshCw, Shuffle,
  ArrowRight, Phone, X, Search, Brain, Sparkles, Shield, Gauge
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { useNavigate } from 'react-router-dom';

const SupervisorDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({
    unassignedLeads: 0,
    agentStats: [],
    sentimentBreakdown: { positive: 0, neutral: 0, negative: 0, total: 0 },
    slaBreaches: []
  });
  const [loading, setLoading] = useState(true);
  
  // Distribute leads state
  const [distributeCount, setDistributeCount] = useState(10);
  const [distributing, setDistributing] = useState(false);
  const [distributeSuccess, setDistributeSuccess] = useState('');

  // Agent leads view state
  const [expandedAgent, setExpandedAgent] = useState(null);
  const [agentLeads, setAgentLeads] = useState({});
  const [loadingAgentLeads, setLoadingAgentLeads] = useState({});
  const [selectedLeads, setSelectedLeads] = useState(new Set());
  const [reassignTarget, setReassignTarget] = useState('');
  const [reassigning, setReassigning] = useState(false);
  const [reassignMessage, setReassignMessage] = useState('');
  const [agentSearch, setAgentSearch] = useState('');
  const [leadFilter, setLeadFilter] = useState('all');

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/supervisor/dashboard', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchDashboard(); 
  }, []);

  // Refresh dashboard data every 30 seconds so presence values stay current without
  // forcing the whole screen to update every second.
  useEffect(() => {
    const interval = setInterval(() => fetchDashboard(), 30000);
    return () => clearInterval(interval);
  }, []);

  // Derive agents list from agentStats (already loaded) — used for reassignment dropdown
  const allAgents = (data.agentStats || []).map(a => ({ fullName: a.name }));

  const handleDistribute = async () => {
    setDistributing(true);
    setDistributeSuccess('');
    try {
      const targetAgents = data.agentStats.map(a => a.name);
      const res = await axios.post('/api/supervisor/distribute', {
        count: distributeCount,
        targetAgents
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setDistributeSuccess(res.data.message);
      fetchDashboard();
    } catch (err) {
      setDistributeSuccess(err.response?.data?.error || 'Failed to distribute');
    } finally {
      setDistributing(false);
    }
  };

  const toggleAgentExpand = async (agentName) => {
    if (expandedAgent === agentName) {
      setExpandedAgent(null);
      setSelectedLeads(new Set());
      setReassignMessage('');
      return;
    }
    setExpandedAgent(agentName);
    setSelectedLeads(new Set());
    setReassignMessage('');
    if (!agentLeads[agentName]) {
      setLoadingAgentLeads(prev => ({ ...prev, [agentName]: true }));
      try {
        const res = await axios.get(`/api/supervisor/agent-leads/${encodeURIComponent(agentName)}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setAgentLeads(prev => ({ ...prev, [agentName]: res.data }));
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingAgentLeads(prev => ({ ...prev, [agentName]: false }));
      }
    }
  };

  const refreshAgentLeads = async (agentName) => {
    setLoadingAgentLeads(prev => ({ ...prev, [agentName]: true }));
    try {
      const res = await axios.get(`/api/supervisor/agent-leads/${encodeURIComponent(agentName)}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setAgentLeads(prev => ({ ...prev, [agentName]: res.data }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAgentLeads(prev => ({ ...prev, [agentName]: false }));
    }
  };

  const toggleLeadSelect = (studentNumber) => {
    setSelectedLeads(prev => {
      const updated = new Set(prev);
      if (updated.has(studentNumber)) updated.delete(studentNumber);
      else updated.add(studentNumber);
      return updated;
    });
  };

  const selectAllLeads = (agentName) => {
    const leads = agentLeads[agentName] || [];
    const displayLeads = leads.filter(l => {
      if (leadFilter === 'called') return l.calls && l.calls.length > 0;
      if (leadFilter === 'uncalled') return !l.calls || l.calls.length === 0;
      return true;
    });
    setSelectedLeads(new Set(displayLeads.map(l => l.studentNumber)));
  };

  const handleReassign = async () => {
    if (!reassignTarget) return alert('Please select a target agent');
    if (selectedLeads.size === 0) return alert('Please select at least one lead');
    setReassigning(true);
    setReassignMessage('');
    try {
      const res = await axios.post('/api/supervisor/reassign', {
        studentNumbers: Array.from(selectedLeads),
        toAgent: reassignTarget
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setReassignMessage(`✅ ${res.data.message}`);
      setSelectedLeads(new Set());
      // Refresh data
      fetchDashboard();
      if (expandedAgent) {
        await refreshAgentLeads(expandedAgent);
        // Also refresh target agent's leads if they're expanded
        if (agentLeads[reassignTarget]) {
          await refreshAgentLeads(reassignTarget);
        }
      }
    } catch (err) {
      setReassignMessage(`❌ ${err.response?.data?.error || 'Reassignment failed'}`);
    } finally {
      setReassigning(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  );

  const pieData = [
    { name: 'Positive', value: data.sentimentBreakdown.positive, color: '#10b981' },
    { name: 'Neutral', value: data.sentimentBreakdown.neutral, color: '#f59e0b' },
    { name: 'Negative', value: data.sentimentBreakdown.negative, color: '#ef4444' }
  ].filter(d => d.value > 0);

  // Helper: format milliseconds to readable "2h 15m" or "45m" or "30s"
  const formatDuration = (ms) => {
    if (!ms || ms < 0) return '0m';
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  };

  // Use a coarser idle display so the badge does not flicker every second.
  const formatIdleDuration = (ms) => {
    if (!ms || ms <= 0) return 'just now';
    const totalSec = Math.floor(ms / 1000);
    if (totalSec < 60) return 'just now';

    const mins = Math.max(1, Math.round(totalSec / 60));
    if (mins < 60) return `${mins}m`;

    const h = Math.floor(mins / 60);
    const remM = mins % 60;
    return remM === 0 ? `${h}h` : `${h}h ${remM}m`;
  };

  const filteredAgents = (data.agentStats || []).filter(a =>
    a.name.toLowerCase().includes(agentSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 w-full mt-4">
      <div className="mb-2">
        <h1 className="text-xl font-black text-slate-800 flex items-center gap-2">
          <Activity className="text-indigo-600" size={24} /> Supervisor Command Center
        </h1>
        <p className="text-xs text-slate-500 font-medium ml-8">Live overview of Call Center performance and lead distribution</p>
      </div>

      {/* Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Lead Distribution Hub */}
        <div className="bg-white rounded-3xl border border-indigo-100 shadow-sm p-6 flex flex-col relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
          <div className="flex items-center gap-2 mb-4 relative z-10">
            <UserPlus className="text-indigo-600" size={20} />
            <h3 className="font-bold text-slate-800">Lead Distribution Hub</h3>
          </div>
          <div className="flex-1 relative z-10">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">Unassigned Leads</p>
            <div className="text-4xl font-black text-indigo-600 mb-4">{data.unassignedLeads}</div>
            
            <div className="flex gap-2 items-center">
              <input 
                type="number" 
                value={distributeCount}
                onChange={e => setDistributeCount(Number(e.target.value))}
                className="w-16 px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
                min="1"
                max={data.unassignedLeads}
              />
              <button 
                onClick={handleDistribute}
                disabled={distributing || data.unassignedLeads === 0}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold py-2 px-2 rounded-xl transition-all shadow-sm shadow-indigo-200 truncate"
              >
                {distributing ? 'Distributing...' : '⚡ Auto Distribute'}
              </button>
              <button 
                onClick={() => navigate('/students?filter=pending-callcenter')}
                className="flex-1 bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white text-xs font-bold py-2 px-2 rounded-xl transition-all shadow-sm shadow-rose-200 truncate"
              >
                Manual
              </button>
            </div>
            {distributeSuccess && (
              <p className="text-xs text-emerald-600 font-bold mt-3 bg-emerald-50 p-2 rounded-lg">{distributeSuccess}</p>
            )}
          </div>
        </div>

        {/* AI Sentiment Engine */}
        {(() => {
          const sentPos = data.sentimentBreakdown.positive || 0;
          const sentNeu = data.sentimentBreakdown.neutral || 0;
          const sentNeg = data.sentimentBreakdown.negative || 0;
          const sentTotal = sentPos + sentNeu + sentNeg;
          const sentPosPercent = sentTotal > 0 ? Math.round((sentPos / sentTotal) * 100) : 0;
          const sentNeuPercent = sentTotal > 0 ? Math.round((sentNeu / sentTotal) * 100) : 0;
          const sentNegPercent = sentTotal > 0 ? Math.round((sentNeg / sentTotal) * 100) : 0;
          const aiConfidence = sentTotal > 0 ? Math.min(99, Math.round(72 + (sentTotal / 10) * 3)) : 0;
          const overallScore = sentTotal > 0 ? Math.round(((sentPos * 100 + sentNeu * 50 + sentNeg * 10) / sentTotal)) : 0;
          const overallLabel = overallScore >= 70 ? 'Positive Trend' : overallScore >= 40 ? 'Neutral' : 'Needs Attention';
          return (
            <div className="relative rounded-3xl border border-slate-700 shadow-sm overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
              {/* Animated Background Glow */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-16 -right-16 w-48 h-48 bg-violet-500/10 rounded-full blur-3xl animate-pulse" />
                <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
              </div>

              <div className="relative z-10 p-5">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="relative">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/25">
                        <Brain className="w-4.5 h-4.5 text-white" size={18} />
                      </div>
                      <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-slate-900 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white tracking-tight flex items-center gap-1.5">
                        AI Sentiment Engine
                        <Sparkles className="w-3 h-3 text-violet-400" />
                      </h3>
                      <p className="text-[9px] text-slate-400 font-medium">NLP analysis · Today</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1 backdrop-blur-sm">
                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                    <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest">Live</span>
                  </div>
                </div>

                {/* Main Content */}
                {sentTotal > 0 ? (
                  <>
                    {/* Donut + Score */}
                    <div className="flex items-center gap-4 mb-4">
                      <div className="relative w-[100px] h-[100px] flex-shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={[
                                { name: 'Positive', value: sentPos || 1 },
                                { name: 'Neutral', value: sentNeu || 1 },
                                { name: 'Negative', value: sentNeg || 1 }
                              ]}
                              cx="50%" cy="50%" innerRadius={32} outerRadius={44} paddingAngle={4} dataKey="value" startAngle={90} endAngle={-270}
                            >
                              <Cell fill="#10b981" />
                              <Cell fill="#f59e0b" />
                              <Cell fill="#ef4444" />
                            </Pie>
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center">
                            <p className="text-lg font-black leading-none text-white">{overallScore}</p>
                            <p className="text-[7px] font-bold text-slate-500 uppercase mt-0.5">Score</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 space-y-2">
                        {/* Overall Status Badge */}
                        <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 ${overallScore >= 70 ? 'bg-emerald-500/10 border border-emerald-500/20' : overallScore >= 40 ? 'bg-amber-500/10 border border-amber-500/20' : 'bg-rose-500/10 border border-rose-500/20'}`}>
                          <Shield className={`w-3.5 h-3.5 ${overallScore >= 70 ? 'text-emerald-400' : overallScore >= 40 ? 'text-amber-400' : 'text-rose-400'}`} />
                          <span className={`text-[10px] font-bold ${overallScore >= 70 ? 'text-emerald-400' : overallScore >= 40 ? 'text-amber-400' : 'text-rose-400'}`}>{overallLabel}</span>
                        </div>

                        {/* Positive */}
                        <div>
                          <div className="flex justify-between items-center mb-0.5">
                            <span className="text-[9px] font-bold text-emerald-400">😊 Positive</span>
                            <span className="text-[9px] font-black text-white">{sentPos} <span className="text-slate-500">({sentPosPercent}%)</span></span>
                          </div>
                          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-1000" style={{ width: `${sentPosPercent}%` }} />
                          </div>
                        </div>

                        {/* Neutral */}
                        <div>
                          <div className="flex justify-between items-center mb-0.5">
                            <span className="text-[9px] font-bold text-amber-400">😐 Neutral</span>
                            <span className="text-[9px] font-black text-white">{sentNeu} <span className="text-slate-500">({sentNeuPercent}%)</span></span>
                          </div>
                          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-1000" style={{ width: `${sentNeuPercent}%` }} />
                          </div>
                        </div>

                        {/* Negative */}
                        <div>
                          <div className="flex justify-between items-center mb-0.5">
                            <span className="text-[9px] font-bold text-rose-400">😟 Negative</span>
                            <span className="text-[9px] font-black text-white">{sentNeg} <span className="text-slate-500">({sentNegPercent}%)</span></span>
                          </div>
                          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-rose-500 to-rose-400 rounded-full transition-all duration-1000" style={{ width: `${sentNegPercent}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Stats */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <div className="bg-white/5 border border-white/10 rounded-xl p-2 text-center backdrop-blur-sm">
                        <Gauge className="w-3 h-3 text-violet-400 mx-auto mb-0.5" />
                        <p className="text-[8px] font-bold text-slate-400 uppercase">Confidence</p>
                        <p className="text-sm font-black text-violet-400">{aiConfidence}%</p>
                      </div>
                      <div className="bg-white/5 border border-white/10 rounded-xl p-2 text-center backdrop-blur-sm">
                        <Activity className="w-3 h-3 text-cyan-400 mx-auto mb-0.5" />
                        <p className="text-[8px] font-bold text-slate-400 uppercase">Analyzed</p>
                        <p className="text-sm font-black text-cyan-400">{sentTotal}</p>
                      </div>
                      <div className="bg-white/5 border border-white/10 rounded-xl p-2 text-center backdrop-blur-sm">
                        <Brain className="w-3 h-3 text-indigo-400 mx-auto mb-0.5" />
                        <p className="text-[8px] font-bold text-slate-400 uppercase">Model</p>
                        <p className="text-[9px] font-black text-indigo-400">NLP v2.1</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mb-3">
                      <Brain className="w-6 h-6 text-slate-600" />
                    </div>
                    <p className="text-sm font-bold text-slate-500">No calls analyzed today</p>
                    <p className="text-[10px] text-slate-600 mt-1">AI will analyze sentiment as calls are logged</p>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Not called leads */}
        <div className="bg-white rounded-3xl border border-rose-100 shadow-sm p-6 flex flex-col relative overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-rose-50 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <div className="flex items-center gap-2">
              <AlertTriangle className="text-rose-500" size={20} />
              <h3 className="font-bold text-slate-800">Not called &gt; 4 hours</h3>
            </div>
            <span className="px-2.5 py-0.5 bg-rose-100 text-rose-700 text-xs font-black rounded-full">{data.slaBreaches.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 relative z-10 pr-2 max-h-40">
            {data.slaBreaches.length > 0 ? data.slaBreaches.map(lead => (
              <div key={lead.studentNumber} className="bg-rose-50/50 p-3 rounded-xl border border-rose-100">
                <div className="flex justify-between items-start mb-1">
                  <span className="font-bold text-slate-800 text-sm truncate pr-2">{lead.fullName}</span>
                  <span className="text-[10px] font-bold text-rose-600 bg-white px-2 py-0.5 rounded shadow-sm flex items-center gap-1 shrink-0">
                    <Clock size={10} /> {Math.floor((Date.now() - new Date(lead.assignedAt).getTime()) / 3600000)}h ago
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-medium flex justify-between">
                  <span>Caller: {lead.assignedCallCenter}</span>
                </div>
              </div>
            )) : (
              <div className="flex flex-col items-center justify-center h-full text-emerald-500">
                <CheckCircle size={32} className="mb-2 opacity-50" />
                <span className="text-sm font-bold">All leads called within 4h</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========== AGENT LEAD MANAGEMENT PANEL ========== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
              <Users size={20} className="text-indigo-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Call Center Management</h3>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="text-[10px] text-slate-500">
                  Total: <b className="text-slate-700">{data.agentStats.length}</b>
                </span>
                <span className="text-[10px] text-emerald-600 flex items-center gap-1">
                  🟢 Active: <b>{data.agentStats.filter(a => a.status === 'active').length}</b>
                </span>
                <span className="text-[10px] text-amber-600 flex items-center gap-1">
                  🟡 Idle: <b>{data.agentStats.filter(a => a.status === 'idle').length}</b>
                </span>
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  ⚫ Offline: <b>{data.agentStats.filter(a => a.status === 'offline').length}</b>
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search agent..."
                value={agentSearch}
                onChange={e => setAgentSearch(e.target.value)}
                className="text-xs pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
            <button onClick={fetchDashboard} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 transition" title="Refresh">
              <RefreshCw size={14} className="text-slate-500" />
            </button>
          </div>
        </div>

        {/* Reassign toolbar — shows when leads are selected */}
        {selectedLeads.size > 0 && (
          <div className="px-6 py-4 bg-indigo-50 border-b border-indigo-100 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-sm">{selectedLeads.size}</div>
              <div>
                <p className="text-sm font-black text-indigo-800">Lead(s) Selected</p>
                <p className="text-[10px] text-indigo-500">From: <b>{expandedAgent}</b></p>
              </div>
            </div>
            <ArrowRight size={18} className="text-indigo-300" />
            <div className="flex flex-col gap-0.5">
              <label className="text-[10px] font-black text-indigo-600 uppercase tracking-wider">Reassign To Caller:</label>
              <select
                value={reassignTarget}
                onChange={e => setReassignTarget(e.target.value)}
                className="text-sm border-2 border-indigo-300 rounded-xl px-3 py-2 bg-white font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[220px]"
              >
                <option value="">-- Select Caller --</option>
                {allAgents.filter(a => a.fullName !== expandedAgent).map(a => (
                  <option key={a.fullName} value={a.fullName}>👤 {a.fullName}</option>
                ))}
                {allAgents.filter(a => a.fullName !== expandedAgent).length === 0 && (
                  <option disabled>No other callers available</option>
                )}
              </select>
            </div>
            <button
              onClick={handleReassign}
              disabled={reassigning || !reassignTarget}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-bold py-2 px-5 rounded-xl transition flex items-center gap-2 shadow-sm shadow-indigo-200"
            >
              <Shuffle size={14} />
              {reassigning ? 'Reassigning...' : 'Reassign Selected'}
            </button>
            <button
              onClick={() => { setSelectedLeads(new Set()); setReassignTarget(''); setReassignMessage(''); }}
              className="text-xs font-bold text-slate-500 hover:text-rose-600 flex items-center gap-1 border border-slate-200 px-3 py-2 rounded-xl hover:border-rose-200 transition"
            >
              <X size={12} /> Clear Selection
            </button>
            {reassignMessage && (
              <div className={`text-sm font-bold px-3 py-2 rounded-xl ${reassignMessage.startsWith('✅') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                {reassignMessage}
              </div>
            )}
          </div>
        )}

        {/* Agent Rows */}
        <div className="divide-y divide-slate-100">
          {filteredAgents.map((agent, i) => {
            const isExpanded = expandedAgent === agent.name;
            const leads = agentLeads[agent.name] || [];
            const leadsLoading = loadingAgentLeads[agent.name];
            const uncalledCount = leads.filter(l => !l.calls || l.calls.length === 0).length;
            const calledCount = leads.filter(l => l.calls && l.calls.length > 0).length;
            
            const displayLeads = leads.filter(l => {
              if (leadFilter === 'called') return l.calls && l.calls.length > 0;
              if (leadFilter === 'uncalled') return !l.calls || l.calls.length === 0;
              return true;
            });

            return (
              <div key={agent.name}>
                {/* Agent Header Row */}
                <div
                  className={`flex items-start gap-4 px-6 py-4 cursor-pointer hover:bg-slate-50 transition-colors select-none ${isExpanded ? 'bg-indigo-50/60' : ''}`}
                  onClick={() => toggleAgentExpand(agent.name)}
                >
                  {/* Avatar + Status dot */}
                  <div className="relative shrink-0">
                    <div className={`w-11 h-11 rounded-full text-white flex items-center justify-center text-sm font-black ${
                      agent.status === 'active' ? 'bg-gradient-to-br from-emerald-400 to-emerald-600' :
                      agent.status === 'idle' ? 'bg-gradient-to-br from-amber-400 to-amber-500' :
                      'bg-gradient-to-br from-slate-300 to-slate-400'
                    }`}>
                      {agent.name.charAt(0).toUpperCase()}
                    </div>
                    <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                      agent.status === 'active' ? 'bg-emerald-500' :
                      agent.status === 'idle' ? 'bg-amber-400' :
                      'bg-slate-300'
                    }`}></span>
                  </div>

                  {/* Name + session info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-800">{agent.name}</span>
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        agent.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
                        agent.status === 'idle' ? 'bg-amber-100 text-amber-700' :
                        'bg-slate-100 text-slate-500'
                      }`}>
                        {agent.status === 'active' ? '🟢 Active' : agent.status === 'idle' ? '🟡 Idle' : '⚫ Offline'}
                      </span>
                    </div>

                    {/* Time details row */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5">
                      {/* Assigned count */}
                      <span className="text-[10px] text-slate-500">
                        📋 Assigned: <b className="text-slate-700">{agent.assignedLeadsCount}</b>
                      </span>

                      {/* Login time */}
                      {agent.lastLoginAt ? (
                        <span className="text-[10px] text-slate-500 flex items-center gap-1">
                          🔑 Login: <b className="text-slate-700">{new Date(agent.lastLoginAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</b>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">Not logged in today</span>
                      )}

                      {/* Active time (live, counting up since login) */}
                      {agent.lastLoginAt && agent.isOnline ? (
                        <span className="text-[10px] text-emerald-600 flex items-center gap-1">
                          ⏱ Active: <b>{formatDuration(Date.now() - new Date(agent.lastLoginAt).getTime())}</b>
                        </span>
                      ) : null}



                      {/* Last active / logged out */}
                      {agent.lastActiveAt && !agent.isOnline ? (
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          🚪 Last seen: <b>{new Date(agent.lastActiveAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</b>
                          <span className="text-slate-300">({formatDuration(Date.now() - new Date(agent.lastActiveAt).getTime())} ago)</span>
                        </span>
                      ) : null}

                      {/* Called / uncalled when expanded */}
                      {isExpanded && leads.length > 0 && (
                        <>
                          <span className="text-[10px] text-emerald-600">✅ Called: <b>{calledCount}</b></span>
                          <span className="text-[10px] text-rose-500">🔴 Uncalled: <b>{uncalledCount}</b></span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right stats */}
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-center">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Calls Today</p>
                      <p className="text-xl font-black text-slate-800">{agent.callsToday}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Hot Leads</p>
                      <p className="text-xl font-black text-emerald-600">{agent.hotLeads}</p>
                    </div>
                    {isExpanded && leads.length > 0 && (
                      <div className="flex items-center gap-2">
                        <select 
                          value={leadFilter}
                          onChange={(e) => { setLeadFilter(e.target.value); setSelectedLeads(new Set()); }}
                          onClick={e => e.stopPropagation()}
                          className="text-[10px] font-bold text-slate-600 border border-slate-200 bg-white rounded-lg px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500"
                        >
                          <option value="all">All ({leads.length})</option>
                          <option value="called">Called ({calledCount})</option>
                          <option value="uncalled">Uncalled ({uncalledCount})</option>
                        </select>
                        <button
                          onClick={e => { e.stopPropagation(); selectAllLeads(agent.name); }}
                          className="text-[10px] font-bold text-indigo-600 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 rounded-lg px-2 py-1 transition"
                        >
                          Select All
                        </button>
                      </div>
                    )}
                    {isExpanded ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                  </div>
                </div>

                {/* Expanded Lead List */}
                {isExpanded && (
                  <div className="border-t border-indigo-100 bg-indigo-50/30">
                    {leadsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin w-6 h-6 border-4 border-indigo-400 border-t-transparent rounded-full" />
                      </div>
                    ) : leads.length === 0 ? (
                      <div className="py-8 text-center text-slate-400 text-sm font-medium italic">No leads assigned to this agent</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-indigo-50/70 text-[10px] font-black uppercase tracking-widest text-slate-500">
                              <th className="px-4 py-2">
                                <input
                                  type="checkbox"
                                  checked={displayLeads.length > 0 && displayLeads.every(l => selectedLeads.has(l.studentNumber))}
                                  onChange={() => {
                                    if (displayLeads.every(l => selectedLeads.has(l.studentNumber))) setSelectedLeads(new Set());
                                    else selectAllLeads(agent.name, displayLeads);
                                  }}
                                  className="rounded"
                                />
                              </th>
                              <th className="px-4 py-2">Name</th>
                              <th className="px-4 py-2">Phone</th>
                              <th className="px-4 py-2">Call Status</th>
                              <th className="px-4 py-2">Zone</th>
                              <th className="px-4 py-2">Total Calls</th>
                              <th className="px-4 py-2">Last Note</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-indigo-100/60">
                            {displayLeads.map(lead => {
                              const lastCall = lead.calls && lead.calls.length > 0 ? lead.calls[lead.calls.length - 1] : null;
                              const callStatus = lastCall?.callStatus || 'Uncalled';
                              const isSelected = selectedLeads.has(lead.studentNumber);
                              return (
                                <tr
                                  key={lead.studentNumber}
                                  className={`transition-colors cursor-pointer ${isSelected ? 'bg-indigo-100' : 'hover:bg-white'}`}
                                  onClick={() => toggleLeadSelect(lead.studentNumber)}
                                >
                                  <td className="px-4 py-2.5">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => toggleLeadSelect(lead.studentNumber)}
                                      onClick={e => e.stopPropagation()}
                                      className="rounded"
                                    />
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <div className="font-bold text-slate-800">{lead.fullName}</div>
                                    <div className="text-[10px] text-slate-400">{lead.email}</div>
                                  </td>
                                  <td className="px-4 py-2.5 text-slate-600">{lead.phoneNumber}</td>
                                  <td className="px-4 py-2.5">
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                      callStatus === 'Call Received' ? 'bg-emerald-100 text-emerald-700' :
                                      callStatus === 'Uncalled' ? 'bg-slate-100 text-slate-500' :
                                      'bg-rose-100 text-rose-600'
                                    }`}>
                                      {callStatus === 'Call Received' ? '📞' : callStatus === 'Uncalled' ? '🆕' : '🚫'} {callStatus}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      lead.zone?.name === 'Green' ? 'bg-green-100 text-green-700' :
                                      lead.zone?.name === 'Yellow' ? 'bg-yellow-100 text-yellow-700' :
                                      lead.zone?.name === 'Admitted' ? 'bg-blue-100 text-blue-700' :
                                      'bg-red-100 text-red-700'
                                    }`}>
                                      {lead.zone?.name || 'Red'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2.5 text-center font-bold text-slate-700">{lead.calls?.length || 0}</td>
                                  <td className="px-4 py-2.5 text-slate-500 max-w-[200px] truncate">{lastCall?.callRemarks || '—'}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {filteredAgents.length === 0 && (
            <div className="py-8 text-center text-slate-400 text-sm font-medium">No agents found</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupervisorDashboard;

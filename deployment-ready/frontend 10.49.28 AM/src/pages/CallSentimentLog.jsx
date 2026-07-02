import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Brain, Smile, Meh, Frown, Phone, Calendar, User, Filter, RefreshCw, TrendingUp, TrendingDown, Activity } from 'lucide-react';

const SENTIMENT = {
  positive: { icon: Smile, bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', badge: 'bg-emerald-100 text-emerald-800', bar: 'bg-emerald-500', label: '😊 Positive' },
  neutral:  { icon: Meh,   bg: 'bg-amber-50',   border: 'border-amber-200',   text: 'text-amber-700',   badge: 'bg-amber-100 text-amber-800',   bar: 'bg-amber-400',  label: '😐 Neutral'  },
  negative: { icon: Frown, bg: 'bg-rose-50',    border: 'border-rose-200',    text: 'text-rose-700',    badge: 'bg-rose-100 text-rose-800',     bar: 'bg-rose-500',   label: '😟 Negative' },
};

const fmtDate = (d) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });

export default function CallSentimentLog() {
  const [data, setData]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate]     = useState('');
  const [sentiment, setSentiment] = useState('');
  const [agentName, setAgentName] = useState('');
  const [expanded, setExpanded]   = useState(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate)   params.endDate   = endDate;
      if (sentiment) params.sentiment = sentiment;
      if (agentName) params.agentName = agentName;
      const res = await axios.get('/api/calls/sentiment-logs', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        params,
      });
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const summary = data?.summary || {};
  const logs    = data?.logs    || [];

  return (
    <div className="p-6 font-sans max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-xl">
              <Brain className="w-6 h-6 text-indigo-600" />
            </div>
            AI Sentiment Logs
          </h1>
          <p className="text-sm text-slate-500 mt-1">Call-by-call sentiment analysis from voice & text notes</p>
        </div>
        <button onClick={fetchLogs} className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-700 transition-all">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Summary Cards */}
      {!loading && summary.total >= 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Analysed', value: summary.total,    icon: Activity,      color: 'bg-slate-100 text-slate-700' },
            { label: 'Positive',       value: summary.positive, icon: Smile,         color: 'bg-emerald-100 text-emerald-700' },
            { label: 'Neutral',        value: summary.neutral,  icon: Meh,           color: 'bg-amber-100 text-amber-700' },
            { label: 'Negative',       value: summary.negative, icon: Frown,         color: 'bg-rose-100 text-rose-700' },
            { label: 'Avg Score',      value: `${summary.avgScore}%`, icon: TrendingUp, color: 'bg-indigo-100 text-indigo-700' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-sm">
              <div className={`p-2 rounded-xl ${color}`}>
                <Icon size={18} />
              </div>
              <div>
                <div className="text-xl font-black text-slate-900">{value}</div>
                <div className="text-xs text-slate-500 font-medium">{label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Positive rate bar */}
      {!loading && summary.total > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-black text-slate-700">Overall Sentiment Distribution</span>
            <span className="text-xs text-slate-500">{summary.total} calls analysed</span>
          </div>
          <div className="flex w-full h-4 rounded-full overflow-hidden gap-0.5">
            <div className="bg-emerald-500 transition-all" style={{ width: `${(summary.positive / summary.total) * 100}%` }} title={`Positive: ${summary.positive}`} />
            <div className="bg-amber-400 transition-all"   style={{ width: `${(summary.neutral  / summary.total) * 100}%` }} title={`Neutral: ${summary.neutral}`}  />
            <div className="bg-rose-500 transition-all"    style={{ width: `${(summary.negative / summary.total) * 100}%` }} title={`Negative: ${summary.negative}`} />
          </div>
          <div className="flex gap-4 mt-2">
            {[['😊 Positive', 'text-emerald-600', summary.positive], ['😐 Neutral', 'text-amber-600', summary.neutral], ['😟 Negative', 'text-rose-600', summary.negative]].map(([l, c, v]) => (
              <span key={l} className={`text-[11px] font-bold ${c}`}>{l}: {summary.total > 0 ? Math.round((v / summary.total) * 100) : 0}%</span>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-end gap-3">
        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block mb-1">From</label>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200" />
        </div>
        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block mb-1">To</label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200" />
        </div>
        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Sentiment</label>
          <select value={sentiment} onChange={e => setSentiment(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200">
            <option value="">All</option>
            <option value="positive">😊 Positive</option>
            <option value="neutral">😐 Neutral</option>
            <option value="negative">😟 Negative</option>
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Agent</label>
          <input type="text" value={agentName} onChange={e => setAgentName(e.target.value)} placeholder="Search agent…"
            className="px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 w-44" />
        </div>
        <button onClick={fetchLogs}
          className="flex items-center gap-2 px-5 py-2 bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-indigo-700 transition-all">
          <Filter size={14} /> Apply
        </button>
        {(startDate || endDate || sentiment || agentName) && (
          <button onClick={() => { setStartDate(''); setEndDate(''); setSentiment(''); setAgentName(''); setTimeout(fetchLogs, 100); }}
            className="text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors px-3 py-2">
            Clear
          </button>
        )}
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <span className="font-black text-slate-800 text-sm">Call Log Details</span>
          <span className="text-xs text-slate-400 font-medium">{logs.length} records</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16">
            <Brain size={40} className="mx-auto text-slate-200 mb-3" />
            <p className="text-slate-400 font-semibold">No sentiment data yet</p>
            <p className="text-slate-300 text-sm mt-1">Agents need to save call notes with AI analysis enabled</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {logs.map(log => {
              const cfg = SENTIMENT[log.sentimentLabel] || SENTIMENT.neutral;
              const Icon = cfg.icon;
              const isOpen = expanded === log.id;
              return (
                <div key={log.id} className={`transition-all ${isOpen ? cfg.bg : 'hover:bg-slate-50'}`}>
                  <button className="w-full px-6 py-4 flex items-center gap-4 text-left" onClick={() => setExpanded(isOpen ? null : log.id)}>
                    {/* Sentiment icon */}
                    <div className={`p-2 rounded-xl border shrink-0 ${cfg.bg} ${cfg.border}`}>
                      <Icon size={18} className={cfg.text} />
                    </div>
                    {/* Student */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 text-sm truncate">{log.student?.fullName || 'Unknown'}</span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${cfg.badge}`}>{cfg.label}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        <span className="text-xs text-slate-500 flex items-center gap-1"><User size={10} /> {log.agentName}</span>
                        <span className="text-xs text-slate-500 flex items-center gap-1"><Calendar size={10} /> {fmtDate(log.callDate)}</span>
                        <span className="text-xs text-slate-500 flex items-center gap-1"><Phone size={10} /> {log.student?.phoneNumber}</span>
                      </div>
                    </div>
                    {/* Score bar */}
                    <div className="w-24 hidden sm:block">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-slate-400">Score</span>
                        <span className={`text-[10px] font-black ${cfg.text}`}>{log.sentimentScore ?? '—'}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div className={`h-1.5 rounded-full ${cfg.bar}`} style={{ width: `${log.sentimentScore ?? 50}%` }} />
                      </div>
                    </div>
                    <span className="text-slate-400 text-xs shrink-0">{isOpen ? '▲' : '▼'}</span>
                  </button>

                  {/* Expanded detail */}
                  {isOpen && (
                    <div className="px-6 pb-4 space-y-3">
                      {log.callRemarks && (
                        <div>
                          <p className="text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1">Call Notes</p>
                          <p className="text-sm text-slate-700 bg-white rounded-xl border border-slate-200 px-4 py-3">{log.callRemarks}</p>
                        </div>
                      )}
                      {log.callTranscript && (
                        <div>
                          <p className="text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                            🎙 Voice Transcript
                          </p>
                          <p className="text-sm text-slate-600 bg-slate-900 text-slate-100 rounded-xl px-4 py-3 font-mono leading-relaxed">{log.callTranscript}</p>
                        </div>
                      )}
                      {log.callStatus && (
                        <span className="text-xs font-bold bg-slate-100 text-slate-600 px-3 py-1 rounded-full border border-slate-200 inline-flex items-center gap-1">
                          Status: {log.callStatus}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Bell, X, Clock, AlertTriangle, PhoneCall, MapPin, Zap, RefreshCw, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const NotificationBell = () => {
  const [notifications, setNotifications] = useState({ upcoming: [], overdue: [], reassignRequests: [] });
  const [isOpen, setIsOpen] = useState(false);
  const [lastCount, setLastCount] = useState(0);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const userRole = (() => {
    try { return JSON.parse(localStorage.getItem('user'))?.role?.trim(); } catch { return null; }
  })();
  const isAdmin = userRole === 'Admin';

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('/api/notifications/upcoming-followups', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const newCount = (res.data.upcoming?.length || 0) + (res.data.overdue?.length || 0)
        + (res.data.visitingToday?.length || 0) + (res.data.hotLeads?.length || 0)
        + (res.data.reassignRequests?.length || 0);
      if (newCount > lastCount && lastCount !== 0) {
        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain); gain.connect(ctx.destination);
          osc.frequency.value = 880;
          gain.gain.setValueAtTime(0.3, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
          osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.5);
        } catch (e) {}
      }
      setLastCount(newCount);
      setNotifications(res.data);
    } catch (err) {}
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalCount = (notifications.upcoming?.length || 0)
    + (notifications.overdue?.length || 0)
    + (notifications.visitingToday?.length || 0)
    + (notifications.hotLeads?.length || 0)
    + (notifications.reassignRequests?.length || 0);

  const reassignCount = notifications.reassignRequests?.length || 0;

  const formatTime = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const now = new Date();
    const diffMin = Math.round((d - now) / 60000);
    const abs = Math.abs(diffMin);
    if (diffMin === 0) return 'Now!';
    const days = Math.floor(abs / 1440);
    const hours = Math.floor((abs % 1440) / 60);
    const mins = abs % 60;
    let timeStr = '';
    if (days > 0) timeStr += `${days}d `;
    if (hours > 0) timeStr += `${hours}h `;
    if (mins > 0 && days === 0) timeStr += `${mins}m `;
    if (timeStr === '') timeStr = 'just now';
    return diffMin < 0 ? `${timeStr.trim()} overdue` : `in ${timeStr.trim()}`;
  };

  const formatAgo = (date) => {
    if (!date) return '';
    const diffMin = Math.round((Date.now() - new Date(date).getTime()) / 60000);
    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const h = Math.floor(diffMin / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  };

  // Parse reassign request details
  const parseReassign = (log) => {
    const details = log.details || '';
    const typeMatch = details.match(/requests (Counselor|Call Center) reassignment/);
    const studentMatch = details.match(/student #(\d+) \(([^)]+)\)/);
    const currentMatch = details.match(/Current (?:Counselor|Call Center): "([^"]*)"/);
    const reasonMatch = details.match(/Reason: (.+)$/);
    return {
      type: typeMatch?.[1] || 'Assignment',
      studentId: studentMatch?.[1],
      studentName: studentMatch?.[2] || 'Unknown Student',
      currentValue: currentMatch?.[1] || 'None',
      reason: reasonMatch?.[1] || 'Not provided',
      requestedBy: log.userName,
    };
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 bg-amber-50 text-amber-600 rounded-full hover:bg-amber-100 hover:scale-105 active:scale-95 transition-all shadow-sm flex items-center justify-center border border-amber-100"
        title="Notifications"
      >
        <Bell size={18} className={totalCount > 0 ? 'animate-[wiggle_1s_ease-in-out_infinite]' : ''} />
        {totalCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 animate-pulse">
            {totalCount > 9 ? '9+' : totalCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-12 w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
          <div className="bg-amber-50 border-b border-amber-100 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell size={16} className="text-amber-600" />
              <span className="font-bold text-amber-800 text-sm">Notifications</span>
              {totalCount > 0 && (
                <span className="px-1.5 py-0.5 bg-amber-200 text-amber-800 text-[10px] font-black rounded-full">{totalCount}</span>
              )}
            </div>
            <button onClick={() => setIsOpen(false)} className="text-amber-400 hover:text-amber-600">
              <X size={16} />
            </button>
          </div>

          <div className="max-h-[480px] overflow-y-auto">

            {/* ── REASSIGN REQUESTS (Admin only) ── */}
            {isAdmin && reassignCount > 0 && (
              <div>
                <div className="px-4 py-2 bg-violet-50 text-violet-700 text-xs font-black uppercase tracking-wider flex items-center justify-between sticky top-0 border-b border-violet-100">
                  <div className="flex items-center gap-1.5">
                    <RefreshCw size={11} />
                    Reassignment Requests ({reassignCount})
                  </div>
                  <span className="text-[9px] bg-violet-600 text-white px-1.5 py-0.5 rounded-full font-black">ACTION NEEDED</span>
                </div>
                {notifications.reassignRequests.map(log => {
                  const r = parseReassign(log);
                  return (
                    <div
                      key={log.id}
                      className="px-4 py-3 border-b border-violet-50 hover:bg-violet-50 cursor-pointer transition-colors"
                      onClick={() => {
                        if (r.studentId) navigate(`/students/edit/${r.studentId}`);
                        setIsOpen(false);
                      }}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[10px] font-black px-1.5 py-0.5 bg-violet-100 text-violet-700 rounded-full whitespace-nowrap flex-shrink-0">
                            {r.type}
                          </span>
                          <span className="font-semibold text-sm text-slate-800 truncate">{r.studentName}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap flex-shrink-0">{formatAgo(log.createdAt)}</span>
                      </div>
                      <p className="text-xs text-slate-500">
                        <span className="font-semibold text-slate-600">{r.requestedBy}</span> wants to change from <span className="text-rose-600 font-semibold">"{r.currentValue}"</span>
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 italic truncate">Reason: {r.reason}</p>
                      <div className="flex items-center gap-1 mt-1.5 text-[10px] text-violet-600 font-bold">
                        <ExternalLink size={9} /> Click to open student & reassign
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── OVERDUE FOLLOW-UPS ── */}
            {notifications.overdue?.length > 0 && (
              <div>
                <div className="px-4 py-2 bg-red-50 text-red-600 text-xs font-bold uppercase tracking-wider flex items-center gap-1 sticky top-0 border-b border-red-100">
                  <AlertTriangle size={11} /> Overdue Follow-ups ({notifications.overdue.length})
                </div>
                {notifications.overdue.map(s => (
                  <div key={s.studentNumber} onClick={() => { navigate(`/students?highlight=${s.studentNumber}`); setIsOpen(false); }}
                    className="px-4 py-3 border-b border-slate-100 hover:bg-red-50 cursor-pointer transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-800">{s.fullName}</span>
                      <span className="text-xs font-bold text-red-500">{formatTime(s.nextFollowUpDate)}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <PhoneCall size={10} /> {s.phoneNumber}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── HOT LEADS ── */}
            {notifications.hotLeads?.length > 0 && (
              <div>
                <div className="px-4 py-2 bg-rose-50 text-rose-600 text-xs font-bold uppercase tracking-wider flex items-center gap-1 border-b border-rose-100">
                  <Zap size={11} /> Hot Leads ({notifications.hotLeads.length})
                </div>
                {notifications.hotLeads.map(s => (
                  <div key={s.studentNumber} onClick={() => { navigate(`/students?highlight=${s.studentNumber}`); setIsOpen(false); }}
                    className="px-4 py-3 border-b border-slate-100 hover:bg-rose-50 cursor-pointer transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-800">{s.fullName}</span>
                      <span className="text-[10px] px-2 py-0.5 bg-rose-500/10 text-rose-600 rounded-full font-bold">New</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <PhoneCall size={10} /> {s.phoneNumber}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 italic">Assigned to: {s.councelorName || 'Unknown'}</div>
                  </div>
                ))}
              </div>
            )}

            {/* ── VISITING TODAY ── */}
            {notifications.visitingToday?.length > 0 && (
              <div>
                <div className="px-4 py-2 bg-emerald-50 text-emerald-600 text-xs font-bold uppercase tracking-wider flex items-center gap-1 border-b border-emerald-100">
                  <MapPin size={11} /> Visiting Today ({notifications.visitingToday.length})
                </div>
                {notifications.visitingToday.map(s => (
                  <div key={s.studentNumber} onClick={() => { navigate(`/students?highlight=${s.studentNumber}&filter=visited`); setIsOpen(false); }}
                    className="px-4 py-3 border-b border-slate-100 hover:bg-emerald-50 cursor-pointer transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-800">{s.fullName}</span>
                      <span className="text-[10px] px-2 py-0.5 bg-emerald-500/10 text-emerald-600 rounded-full font-bold">Today</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <PhoneCall size={10} /> {s.phoneNumber}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── UPCOMING FOLLOW-UPS ── */}
            {notifications.upcoming?.length > 0 && (
              <div>
                <div className="px-4 py-2 bg-amber-50 text-amber-600 text-xs font-bold uppercase tracking-wider flex items-center gap-1 border-b border-amber-100">
                  <Clock size={11} /> Upcoming Follow-ups ({notifications.upcoming.length})
                </div>
                {notifications.upcoming.map(s => (
                  <div key={s.studentNumber} onClick={() => { navigate(`/students?highlight=${s.studentNumber}`); setIsOpen(false); }}
                    className="px-4 py-3 border-b border-slate-100 hover:bg-amber-50 cursor-pointer transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-800">{s.fullName}</span>
                      <span className="text-xs font-bold text-amber-600">{formatTime(s.nextFollowUpDate)}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <PhoneCall size={10} /> {s.phoneNumber}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {totalCount === 0 && (
              <div className="px-4 py-8 text-center text-slate-400 text-sm">
                <Bell size={28} className="mx-auto mb-2 opacity-30" />
                No new notifications
              </div>
            )}
          </div>

          <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <button onClick={() => { navigate('/students?filter=followup'); setIsOpen(false); }}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800">
              View all follow-ups →
            </button>
            {isAdmin && reassignCount > 0 && (
              <span className="text-[10px] text-violet-600 font-bold flex items-center gap-1">
                <RefreshCw size={9} /> {reassignCount} pending reassignment{reassignCount > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;

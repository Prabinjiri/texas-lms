import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Activity, Clock } from 'lucide-react';

const ActivityWidget = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await axios.get('/api/activity-logs', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        // Only show top 5 in the widget
        setLogs(res.data.slice(0, 5));
      } catch (err) {
        console.error("Failed to fetch logs for widget:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const getActionColor = (action) => {
    switch(action.toUpperCase()) {
      case 'CREATE': return 'text-emerald-600 bg-emerald-50';
      case 'UPDATE': return 'text-blue-600 bg-blue-50';
      case 'DELETE': return 'text-rose-600 bg-rose-50';
      case 'LOGIN': return 'text-purple-600 bg-purple-50';
      default: return 'text-slate-600 bg-slate-50';
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-bold text-slate-800 flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-500" />
          Recent Activity
        </h3>
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Live</span>
      </div>
      
      <div className="p-2 flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex justify-center items-center h-32 text-slate-400 text-sm">Loading...</div>
        ) : logs.length === 0 ? (
          <div className="flex justify-center items-center h-32 text-slate-400 text-sm">No recent activity</div>
        ) : (
          <div className="flex flex-col gap-1">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 p-3 hover:bg-slate-50 rounded-xl transition-colors">
                <div className={`mt-0.5 px-2 py-0.5 rounded text-[9px] font-bold tracking-wide border border-transparent ${getActionColor(log.action)}`}>
                  {log.action}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-700">
                    <span className="font-semibold">{log.userName}</span> {log.action === 'LOGIN' ? 'logged in' : `modified ${log.entity}`}
                    {log.entityId && <span className="text-slate-400 ml-1">#{log.entityId}</span>}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate" title={log.details}>
                    {log.details}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 whitespace-nowrap">
                  <Clock className="w-3 h-3" />
                  {new Date(log.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityWidget;

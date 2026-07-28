import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Wifi, WifiOff, Coffee, Clock } from 'lucide-react';

const fmtTime = (dt) => {
  if (!dt) return '—';
  return new Date(dt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const fmtDuration = (ms) => {
  if (!ms || ms < 0) return '—';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
};

const PresenceBadge = ({ user }) => {
  if (user.presenceStatus === 'active') return (
    <div className="flex flex-col gap-0.5">
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black border border-emerald-200 w-fit">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
        Online · Active
      </span>
      <span className="text-[10px] text-slate-400 ml-1">In since {fmtTime(user.lastLoginAt)}</span>
    </div>
  );
  if (user.presenceStatus === 'idle') return (
    <div className="flex flex-col gap-0.5">
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-black border border-amber-200 w-fit">
        <Coffee size={9} />
        Online · Idle
      </span>
      <span className="text-[10px] text-slate-400 ml-1">In since {fmtTime(user.lastLoginAt)}</span>
    </div>
  );
  if (user.lastLoginAt) return (
    <div className="flex flex-col gap-0.5">
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-black border border-slate-200 w-fit">
        <WifiOff size={9} />
        Offline
      </span>
      <span className="text-[10px] text-slate-400 ml-1 flex items-center gap-0.5">
        <Clock size={9} /> Last: {fmtTime(user.lastLoginAt)}
      </span>
    </div>
  );
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 text-slate-400 text-[10px] font-medium border border-slate-200">
      Never logged in
    </span>
  );
};

function UsersList() {
  const [users, setUsers] = useState([]);
  const [user, setUser] = useState(null);
  const [dialerStatus, setDialerStatus] = useState('checking');
  const navigate = useNavigate();

  useEffect(() => {
    const rawUser = localStorage.getItem('user');
    if (rawUser) setUser(JSON.parse(rawUser));
    fetchUsers();
    checkDialerStatus();
    // Refresh every 30s to keep presence current
    const interval = setInterval(fetchUsers, 30000);
    return () => clearInterval(interval);
  }, []);

  const userRole = user?.role?.trim();

  const fetchUsers = async () => {
    try {
      const res = await axios.get('/api/users', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const checkDialerStatus = async () => {
    setDialerStatus('checking');
    try {
      const settingsRes = await axios.get('/api/dialer/settings', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (!settingsRes.data?.issabel_host) { setDialerStatus('unconfigured'); return; }
      await axios.post('/api/dialer/test-connection', {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setDialerStatus('connected');
    } catch (err) {
      const errMsg = err.response?.data?.error || '';
      if (errMsg.toLowerCase().includes('required') || errMsg.toLowerCase().includes('configure')) {
        setDialerStatus('unconfigured');
      } else {
        setDialerStatus('disconnected');
      }
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete the user "${name}"?`)) return;
    try {
      await axios.delete(`/api/users/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUsers(users.filter(u => u.id !== id));
    } catch (err) {
      console.error('Delete failed:', err);
      alert('Failed to delete user');
    }
  };

  const statusConfig = {
    checking: { bg: 'bg-gray-100 border-gray-200', dot: 'bg-gray-400 animate-pulse', text: 'text-gray-600', label: 'Checking Issabel PBX connection...', sub: 'Please wait' },
    connected: { bg: 'bg-green-50 border-green-200', dot: 'bg-green-500', text: 'text-green-700', label: '🟢 Issabel PBX Dialer Connected', sub: 'SIP/AMI connection is active. Agents can make click-to-call.' },
    disconnected: { bg: 'bg-red-50 border-red-200', dot: 'bg-red-500 animate-pulse', text: 'text-red-700', label: '🔴 Dialer Disconnected', sub: 'Cannot reach the Issabel AMI server. Check your network and manager.conf.' },
    unconfigured: { bg: 'bg-yellow-50 border-yellow-200', dot: 'bg-yellow-400', text: 'text-yellow-700', label: '⚠️ Dialer Not Configured', sub: 'No Issabel server configured yet. Go to Dialer Settings to set it up.' },
  };
  const sc = statusConfig[dialerStatus] || statusConfig.checking;

  const SipBadge = ({ user }) => {
    if (!user.extension) return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-500 border border-gray-200">
        <span className="w-2 h-2 rounded-full bg-gray-300 shrink-0" />Not Assigned
      </span>
    );
    if (dialerStatus === 'connected') return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200">
        <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />Ext. {user.extension} · Ready
      </span>
    );
    if (dialerStatus === 'disconnected') return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200">
        <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse shrink-0" />Ext. {user.extension} · Offline
      </span>
    );
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-50 text-yellow-700 border border-yellow-200">
        <span className="w-2 h-2 rounded-full bg-yellow-400 shrink-0" />Ext. {user.extension} · Pending
      </span>
    );
  };

  const onlineCount = users.filter(u => u.presenceStatus !== 'offline' && u.lastLoginAt).length;

  const [sortField, setSortField] = useState('role');
  const [sortDir, setSortDir] = useState('asc');

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const sortedUsers = [...users].sort((a, b) => {
    if (!sortField) return 0;
    let aVal = a[sortField] || '';
    let bVal = b[sortField] || '';
    if (typeof aVal === 'string') aVal = aVal.toLowerCase();
    if (typeof bVal === 'string') bVal = bVal.toLowerCase();
    
    if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  return (
    <div className="p-8 font-sans bg-white min-h-screen">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:justify-between md:items-center mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">User Management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Create users and assign roles. 
            <span className="ml-2 inline-flex items-center gap-1 text-emerald-600 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block" />
              {onlineCount} online now
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {(userRole === 'Admin' || (user?.permissions && (user.permissions.includes('manage_roles') || user.permissions.includes('menu_roles')))) && (
            <button onClick={() => navigate('/roles')} className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 px-5 rounded shadow-sm transition-colors text-sm">
              Manage Roles
            </button>
          )}
          <button onClick={() => navigate('/users/add')} className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold py-2.5 px-6 rounded shadow transition-colors text-sm">
            + Add New User
          </button>
        </div>
      </div>

      {/* Dialer Status Banner */}
      <div className={`mb-6 flex items-center justify-between gap-4 px-5 py-4 rounded-xl border ${sc.bg} transition-all`}>
        <div className="flex items-center gap-3">
          <span className={`w-3 h-3 rounded-full shrink-0 ${sc.dot}`} />
          <div>
            <p className={`font-semibold text-sm ${sc.text}`}>{sc.label}</p>
            <p className={`text-xs mt-0.5 opacity-80 ${sc.text}`}>{sc.sub}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={checkDialerStatus} disabled={dialerStatus === 'checking'}
            className="text-xs font-semibold border border-current px-3 py-1.5 rounded-lg hover:opacity-80 disabled:opacity-40 transition flex items-center gap-1.5"
            style={{ color: 'inherit' }}>
            {dialerStatus === 'checking' ? <><span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" /> Checking...</> : '↺ Re-check'}
          </button>
          <button onClick={() => navigate('/dialer-settings')}
            className="text-xs font-semibold bg-white border border-gray-300 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition">
            Dialer Settings →
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white shadow-md rounded-lg overflow-x-auto border border-gray-200">
        <table className="min-w-full leading-normal">
          <thead>
            <tr>
              <th onClick={() => handleSort('fullName')} className="px-5 py-3 border-b-2 border-gray-200 bg-gray-50 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                User {sortField === 'fullName' && (sortDir === 'asc' ? '↑' : '↓')}
              </th>
              <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-50 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Contact</th>
              <th onClick={() => handleSort('role')} className="px-5 py-3 border-b-2 border-gray-200 bg-gray-50 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                Role {sortField === 'role' && (sortDir === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('isActive')} className="px-5 py-3 border-b-2 border-gray-200 bg-gray-50 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                Account Status {sortField === 'isActive' && (sortDir === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('presenceStatus')} className="px-5 py-3 border-b-2 border-gray-200 bg-gray-50 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap cursor-pointer hover:bg-gray-100">
                🟢 Online Status {sortField === 'presenceStatus' && (sortDir === 'asc' ? '↑' : '↓')}
              </th>
              <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-50 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Session</th>
              <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-50 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">📞 Dialer / SIP</th>
              <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-50 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedUsers.map(u => (
              <tr key={u.id} className={`hover:bg-gray-50 transition-colors ${u.presenceStatus !== 'offline' && u.lastLoginAt ? '' : 'opacity-90'}`}>
                {/* User */}
                <td className="px-5 py-4 border-b border-gray-200 text-sm">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 relative ${
                      u.presenceStatus === 'active' ? 'bg-emerald-100 text-emerald-600' :
                      u.presenceStatus === 'idle' ? 'bg-amber-100 text-amber-600' :
                      'bg-indigo-100 text-indigo-600'
                    }`}>
                      {u.fullName.charAt(0).toUpperCase()}
                      {/* Online dot */}
                      {u.presenceStatus === 'active' && <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />}
                      {u.presenceStatus === 'idle' && <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-white" />}
                    </div>
                    <div>
                      <p className="text-gray-900 font-semibold">{u.fullName}</p>
                      {u.contactPerson && <p className="text-[10px] text-gray-500 italic">CP: {u.contactPerson}</p>}
                      <p className="text-gray-400 text-xs">{u.email}</p>
                    </div>
                  </div>
                </td>

                {/* Contact */}
                <td className="px-5 py-4 border-b border-gray-200 text-sm">
                  <p className="text-gray-900 font-medium">{u.phoneNumber || 'N/A'}</p>
                </td>

                {/* Role */}
                <td className="px-5 py-4 border-b border-gray-200 text-sm">
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${
                    (() => {
                      const r = u.role?.trim();
                      if (r === 'Admin') return 'bg-purple-100 text-purple-800';
                      if (r === 'Counselor' || r === 'Counsellor') return 'bg-blue-100 text-blue-800';
                      if (r === 'CallCenter' || r === 'Call Center') return 'bg-yellow-100 text-yellow-800';
                      return 'bg-orange-100 text-orange-800';
                    })()
                  }`}>
                    {u.role}
                  </span>
                </td>

                {/* Account Active Status */}
                <td className="px-5 py-4 border-b border-gray-200 text-sm">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${u.isActive ? 'text-green-800 bg-green-100' : 'text-red-800 bg-red-100'}`}>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>

                {/* Online Presence Status */}
                <td className="px-5 py-4 border-b border-gray-200 text-sm">
                  <PresenceBadge user={u} />
                </td>

                {/* Session Duration */}
                <td className="px-5 py-4 border-b border-gray-200 text-sm">
                  {u.presenceStatus !== 'offline' && u.activeMs ? (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-bold text-slate-700">{fmtDuration(u.activeMs)}</span>
                      <span className="text-[10px] text-slate-400">session time</span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>

                {/* SIP / Dialer */}
                <td className="px-5 py-4 border-b border-gray-200 text-sm">
                  <SipBadge user={u} />
                  {u.hasSipPassword && u.extension && <p className="text-xs text-gray-400 mt-0.5">SIP pwd ✓</p>}
                </td>

                {/* Actions */}
                <td className="px-5 py-4 border-b border-gray-200 text-sm">
                  <div className="flex gap-2">
                    <button onClick={() => navigate(`/users/edit/${u.id}`)}
                      className="bg-indigo-500 text-white px-3 py-1 rounded text-xs font-bold shadow hover:bg-indigo-600 active:translate-y-0.5 transition">
                      Edit
                    </button>
                    <button onClick={() => handleDelete(u.id, u.fullName)}
                      className="bg-red-500 text-white px-3 py-1 rounded text-xs font-bold shadow hover:bg-red-600 active:translate-y-0.5 transition">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-gray-400 italic text-sm">No users found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Online · Active — heartbeat &lt;2 min</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> Online · Idle — no activity for 2+ min</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-300 inline-block" /> Offline — logged out or session expired</span>
        <span className="ml-auto flex items-center gap-1 text-slate-400">↻ Refreshes every 30s</span>
      </div>
    </div>
  );
}

export default UsersList;

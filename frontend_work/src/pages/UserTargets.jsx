import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Target, Save, Trash2, Plus, Calendar, User as UserIcon, BookOpen } from 'lucide-react';

const UserTargets = () => {
  const [users, setUsers] = useState([]);
  const [targets, setTargets] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState(null);

  const [newTarget, setNewTarget] = useState({
    userId: '',
    studyProgramId: '',
    targetCount: '',
    type: 'weekly',
    year: new Date().getFullYear(),
    periodValue: 1
  });

  useEffect(() => {
    const raw = localStorage.getItem('user');
    if (raw) setUser(JSON.parse(raw));
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [userRes, targetRes, progRes] = await Promise.all([
        axios.get('/api/users', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }),
        axios.get('/api/user-targets', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }),
        axios.get('/api/programs', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
      ]);
      setUsers(userRes.data.filter(u => {
        const role = (u.role || '').trim().toLowerCase();
        return role === 'counselor' || role === 'counsellor' || role === 'admin';
      }));
      setTargets(targetRes.data);
      setPrograms(progRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = user?.role === 'Admin';

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post('/api/user-targets', newTarget, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchData();
      setNewTarget({ ...newTarget, targetCount: '' });
    } catch (err) {
      alert("Failed to save target");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this target?")) return;
    try {
      await axios.delete(`/api/user-targets/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchData();
    } catch (err) {
      alert("Failed to delete");
    }
  };

  const handleDateChange = (dateStr) => {
    if (!dateStr) return;
    const date = new Date(dateStr);
    const y = date.getFullYear();
    
    if (newTarget.type === 'weekly') {
      const firstDayOfYear = new Date(y, 0, 1);
      const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
      const weekNum = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
      setNewTarget({ ...newTarget, year: y, periodValue: weekNum });
    } else {
      setNewTarget({ ...newTarget, year: y, periodValue: date.getMonth() + 1 });
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-rose-100 text-rose-600 rounded-2xl">
          <Target size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Counselor Targets</h1>
          <p className="text-slate-500 text-sm font-medium">Performance goals for individual counselors</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form - Admin Only */}
        {isAdmin && (
          <div className="lg:col-span-1">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 sticky top-6">
              <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Plus size={16} /> Set Individual Target
              </h2>
              <form onSubmit={handleAdd} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Select Counselor</label>
                  <select
                    required
                    value={newTarget.userId}
                    onChange={e => setNewTarget({ ...newTarget, userId: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-100 focus:border-rose-400 transition-all"
                  >
                    <option value="">Choose from System Counselors</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.fullName} ({u.role})</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Study Program (Optional)</label>
                  <select
                    value={newTarget.studyProgramId}
                    onChange={e => setNewTarget({ ...newTarget, studyProgramId: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-100 focus:border-rose-400 transition-all"
                  >
                    <option value="">Overall (All Programs)</option>
                    {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <p className="text-[9px] text-slate-400 mt-1 ml-1 italic">Leave empty to set an overall admission target.</p>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Goal Type</label>
                  <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setNewTarget({ ...newTarget, type: 'weekly' })}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${newTarget.type === 'weekly' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-400'}`}
                    >
                      Weekly
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewTarget({ ...newTarget, type: 'monthly' })}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${newTarget.type === 'monthly' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-400'}`}
                    >
                      Monthly
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Pick Reference Date</label>
                  <div className="relative">
                    <Calendar size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="date"
                      onChange={e => handleDateChange(e.target.value)}
                      className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-100 focus:border-rose-400 transition-all"
                    />
                  </div>
                  <p className="text-[9px] text-slate-400 mt-1.5 ml-1 italic font-medium">Select any date to auto-calculate Year & {newTarget.type === 'weekly' ? 'Week' : 'Month'}.</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Year</label>
                    <input
                      type="number"
                      required
                      value={newTarget.year}
                      onChange={e => setNewTarget({ ...newTarget, year: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-black text-slate-500 outline-none transition-all"
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">
                      {newTarget.type === 'weekly' ? 'Week No.' : 'Month No.'}
                    </label>
                    <input
                      type="number"
                      required
                      value={newTarget.periodValue}
                      onChange={e => setNewTarget({ ...newTarget, periodValue: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-black text-slate-500 outline-none transition-all"
                      readOnly
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Target Admissions</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newTarget.targetCount}
                    onChange={e => setNewTarget({ ...newTarget, targetCount: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-lg font-black text-slate-800 outline-none focus:ring-2 focus:ring-rose-100 focus:border-rose-400 transition-all"
                    placeholder="0"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-4 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-rose-200 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Save size={18} /> {saving ? 'Saving...' : 'Set Admission Goal'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* List */}
        <div className={isAdmin ? "lg:col-span-2" : "lg:col-span-3"}>
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Counselor / Program</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-center">Type</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-center">Period</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-center">Target</th>
                  {isAdmin && <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {targets.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                            <UserIcon size={12} />
                          </div>
                          <span className="text-sm font-bold text-slate-700">{t.user?.fullName}</span>
                        </div>
                        <div className="flex items-center gap-1.5 ml-1">
                          <BookOpen size={10} className="text-rose-400" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">
                            {t.studyProgram?.name || 'Overall Target'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        t.type === 'weekly' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'
                      }`}>
                        {t.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 text-slate-600 rounded-lg text-[10px] font-black uppercase">
                        <Calendar size={10} /> {t.type === 'weekly' ? `Week ${t.periodValue}` : new Date(0, t.periodValue-1).toLocaleString('default', { month: 'short' })}, {t.year}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-lg font-black text-rose-500">{t.targetCount}</span>
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDelete(t.id)}
                          className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {targets.length === 0 && !loading && (
                  <tr>
                    <td colSpan={isAdmin ? 5 : 4} className="px-6 py-12 text-center text-slate-400 text-sm font-medium">
                      {isAdmin ? "No counselor targets defined yet." : "No performance targets have been assigned to you yet."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserTargets;

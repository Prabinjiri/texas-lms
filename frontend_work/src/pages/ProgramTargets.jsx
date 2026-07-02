import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Target, Save, Trash2, Plus, Calendar } from 'lucide-react';

const ProgramTargets = () => {
  const [programs, setPrograms] = useState([]);
  const [targets, setTargets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState(null);

  // New target form
  const [newTarget, setNewTarget] = useState({
    studyProgramId: '',
    targetCount: '',
    year: new Date().getFullYear(),
    weekNumber: 1
  });

  useEffect(() => {
    const raw = localStorage.getItem('user');
    if (raw) setUser(JSON.parse(raw));
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [progRes, targetRes] = await Promise.all([
        axios.get('/api/programs', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }),
        axios.get('/api/program-targets', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
      ]);
      setPrograms(progRes.data);
      setTargets(targetRes.data);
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
      await axios.post('/api/program-targets', newTarget, {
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
      await axios.delete(`/api/program-targets/${id}`, {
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
    const firstDayOfYear = new Date(y, 0, 1);
    const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
    const weekNum = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
    setNewTarget({ ...newTarget, year: y, weekNumber: weekNum });
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl">
          <Target size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Admission Targets</h1>
          <p className="text-slate-500 text-sm font-medium">Weekly enrollment goals for academic programs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form - Admin Only */}
        {isAdmin && (
          <div className="lg:col-span-1">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 sticky top-6">
              <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Plus size={16} /> Set Program Goal
              </h2>
              <form onSubmit={handleAdd} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Study Program</label>
                  <select
                    required
                    value={newTarget.studyProgramId}
                    onChange={e => setNewTarget({ ...newTarget, studyProgramId: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"
                  >
                    <option value="">Select Program</option>
                    {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Pick Target Date</label>
                  <div className="relative">
                    <Calendar size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="date"
                      onChange={e => handleDateChange(e.target.value)}
                      className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"
                    />
                  </div>
                  <p className="text-[9px] text-slate-400 mt-1.5 ml-1 italic font-medium">Auto-fills Year and Week number.</p>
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
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Week No.</label>
                    <input
                      type="number"
                      required
                      value={newTarget.weekNumber}
                      onChange={e => setNewTarget({ ...newTarget, weekNumber: e.target.value })}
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
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-lg font-black text-slate-800 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"
                    placeholder="0"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-200 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Save size={18} /> {saving ? 'Saving...' : 'Set Program Goal'}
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
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Program</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-center">Period</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-center">Target</th>
                  {isAdmin && <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {targets.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-slate-700">{t.studyProgram?.name}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-black uppercase">
                        <Calendar size={10} /> Week {t.weekNumber}, {t.year}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-lg font-black text-indigo-600">{t.targetCount}</span>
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
                    <td colSpan={isAdmin ? 4 : 3} className="px-6 py-12 text-center text-slate-400 text-sm font-medium">
                      {isAdmin ? "No targets defined yet. Use the form to add one." : "No targets have been set by the administration yet."}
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

export default ProgramTargets;

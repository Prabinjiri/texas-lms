import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Send, Users, History, Megaphone, CheckCircle, Settings, Save, Sparkles } from 'lucide-react';

export default function ReEngage() {
  const [platform, setPlatform] = useState('all');
  const [content, setContent] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [successCount, setSuccessCount] = useState(null);
  const [history, setHistory] = useState([]);

  const [activeTab, setActiveTab] = useState('manual');
  
  // Auto Settings State
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [autoDays, setAutoDays] = useState('14');
  const [autoMessage, setAutoMessage] = useState('');
  const [savingAuto, setSavingAuto] = useState(false);

  useEffect(() => {
    fetchHistory();
    fetchAutoSettings();
  }, []);

  const fetchAutoSettings = async () => {
    try {
      const res = await axios.get('/api/chatbot/broadcast/auto-settings', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setAutoEnabled(res.data.reengage_auto_enabled === 'true');
      setAutoDays(res.data.reengage_auto_days || '14');
      setAutoMessage(res.data.reengage_auto_message || '');
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveAutoSettings = async (e) => {
    e.preventDefault();
    setSavingAuto(true);
    try {
      await axios.post('/api/chatbot/broadcast/auto-settings', {
        reengage_auto_enabled: String(autoEnabled),
        reengage_auto_days: String(autoDays),
        reengage_auto_message: autoMessage
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      alert('Automated Re-Engagement Rules Saved!');
    } catch (err) {
      console.error(err);
      alert('Failed to save settings.');
    } finally {
      setSavingAuto(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await axios.get('/api/chatbot/broadcast/history', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setHistory(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    if (!window.confirm(`Are you sure you want to broadcast this message to all contacts on ${platform === 'all' ? 'all platforms' : platform}?`)) return;

    setIsSending(true);
    setSuccessCount(null);
    try {
      const res = await axios.post('/api/chatbot/broadcast', { platform, content }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSuccessCount(res.data.sentCount);
      setContent('');
      fetchHistory();
    } catch (err) {
      console.error(err);
      alert('Failed to send broadcast campaign.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto font-sans">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-rose-100 text-rose-600 rounded-xl">
          <Megaphone size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Re-engage (Chat Broadcast)</h1>
          <p className="text-slate-500 text-sm mt-1">Send bulk marketing, admission updates, or announcements to all chat users.</p>
        </div>
      </div>

      <div className="flex items-center gap-4 border-b border-slate-200 mb-8">
        <button
          onClick={() => setActiveTab('manual')}
          className={`pb-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'manual' ? 'border-rose-500 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <Megaphone size={16} /> Manual Broadcast
        </button>
        <button
          onClick={() => setActiveTab('auto')}
          className={`pb-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'auto' ? 'border-rose-500 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <Sparkles size={16} /> Automated Rules
        </button>
      </div>

      {activeTab === 'manual' ? (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Broadcast Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
              <Megaphone size={20} className="text-rose-500" />
              New Broadcast
            </h2>

            <form onSubmit={handleBroadcast} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Target Platform</label>
                <select 
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm text-slate-700 bg-white"
                  value={platform}
                  onChange={e => setPlatform(e.target.value)}
                >
                  <option value="all">All Channels</option>
                  <option value="website">Website Visitors</option>
                  <option value="facebook">Facebook Messenger</option>
                  <option value="instagram">Instagram</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Message Campaign Content</label>
                <textarea 
                  rows={6}
                  placeholder="e.g. Admission for BSc CSIT Fall 2026 intake is closing soon! Click this link to register:..."
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm text-slate-700 leading-relaxed"
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSending || !content.trim()}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-3 px-4 rounded-xl transition-colors shadow-lg shadow-rose-100 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send size={18} />
                {isSending ? 'Broadcasting...' : 'Launch Broadcast'}
              </button>
            </form>

            {successCount !== null && (
              <div className="mt-4 p-4 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100 flex items-start gap-2.5 text-sm">
                <CheckCircle size={20} className="text-emerald-500 flex-shrink-0 mt-0.5" />
                <div>
                  <strong>Broadcast Complete!</strong>
                  <p className="text-xs text-emerald-600 mt-1">Successfully sent campaign message to {successCount} active contacts.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Campaign logs */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
              <History size={20} className="text-slate-500" />
              Broadcast Campaign History
            </h2>

            {history.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No past broadcast campaigns found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                      <th className="pb-3 font-semibold">Channel</th>
                      <th className="pb-3 font-semibold">Campaign Message</th>
                      <th className="pb-3 font-semibold text-center">Contacts</th>
                      <th className="pb-3 font-semibold text-right">Sent Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((log) => (
                      <tr key={log.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 font-bold text-slate-700 capitalize flex items-center gap-2">
                          <Users size={16} className="text-slate-400" />
                          {log.platform === 'all' ? 'All Channels' : log.platform}
                        </td>
                        <td className="py-3 text-slate-600 max-w-xs truncate pr-4">
                          {log.content}
                        </td>
                        <td className="py-3 text-center font-semibold text-indigo-600">
                          {log.sentCount}
                        </td>
                        <td className="py-3 text-right text-slate-400 text-xs font-medium">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

      </div>
      ) : (
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 max-w-2xl">
          <h2 className="text-xl font-bold text-slate-800 mb-2 flex items-center gap-2">
            <Sparkles size={24} className="text-rose-500" />
            Cold Lead Automation
          </h2>
          <p className="text-slate-500 text-sm mb-8">
            Automatically send follow-up messages to "Cold" leads who haven't been contacted in a specific number of days.
          </p>

          <form onSubmit={handleSaveAutoSettings} className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Enable Automation</h3>
                <p className="text-xs text-slate-500 mt-1">Run cron job daily at 9:00 AM server time.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" checked={autoEnabled} onChange={e => setAutoEnabled(e.target.checked)} />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-500"></div>
              </label>
            </div>

            {autoEnabled && (
              <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Days of Inactivity</label>
                  <div className="flex items-center gap-3">
                    <input 
                      type="number" 
                      min="1"
                      className="w-24 px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm font-bold text-slate-700"
                      value={autoDays}
                      onChange={e => setAutoDays(e.target.value)}
                    />
                    <span className="text-sm font-medium text-slate-500">Days since last call/contact</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Automated Message</label>
                  <textarea 
                    rows={4}
                    placeholder="Hi [Name], we noticed you haven't been in touch lately..."
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm text-slate-700 leading-relaxed"
                    value={autoMessage}
                    onChange={e => setAutoMessage(e.target.value)}
                    required={autoEnabled}
                  />
                  <p className="text-xs text-slate-400 mt-1">This message will be logged in their Call History automatically.</p>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={savingAuto}
              className="bg-slate-800 hover:bg-slate-900 text-white font-bold py-2.5 px-6 rounded-xl transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Save size={16} />
              {savingAuto ? 'Saving...' : 'Save Rule Settings'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

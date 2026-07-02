import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Save, Mail, Server, Eye, EyeOff, Send, RefreshCw, Info } from 'lucide-react';

const DEFAULT = { smtp_host: '', smtp_port: '587', smtp_user: '', smtp_pass: '', smtp_from_name: '', auto_send_welcome_email: 'false' };

const EmailSettings = () => {
  const [settings, setSettings] = useState(DEFAULT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState('config');
  const [testEmail, setTestEmail] = useState('');
  const [testSubject, setTestSubject] = useState('Test from LMS');
  const [testBody, setTestBody] = useState('<p>Hello! This is a test email from your LMS.</p>');
  const [sendingTest, setSendingTest] = useState(false);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    axios.get('/api/email/settings', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    }).then(res => {
      setSettings(prev => ({ ...prev, ...res.data }));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post('/api/email/settings', settings, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('success', '✅ Email settings saved successfully!');
    } catch (err) {
      showToast('error', '❌ ' + (err.response?.data?.error || 'Failed to save'));
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    if (!testEmail) return showToast('error', 'Enter a test email address first.');
    setSendingTest(true);
    try {
      // Find any student to test with — use admin's email or custom
      const res = await axios.post('/api/email/test', {
        to: testEmail,
        subject: testSubject,
        body: testBody
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('success', '✅ Test email sent!');
    } catch (err) {
      showToast('error', '❌ ' + (err.response?.data?.details || err.response?.data?.error || 'Failed to send test email'));
    } finally {
      setSendingTest(false);
    }
  };

  const tabs = [
    { key: 'config', label: '🖥️ SMTP Configuration' },
    { key: 'test', label: '📤 Send Test Email' },
    { key: 'guide', label: '📖 Setup Guide' },
  ];

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-6 h-6 border-4 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="p-8 font-sans bg-white min-h-screen max-w-4xl">
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-4 rounded-xl shadow-xl text-sm font-semibold ${
          toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {toast.message}
        </div>
      )}

      <div className="mb-8 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
          <Mail size={20} className="text-indigo-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Email Settings</h1>
          <p className="text-sm text-gray-500">Configure SMTP to send automated emails to students</p>
        </div>
      </div>

      <div className="flex gap-1 mb-6 bg-slate-100 p-1 rounded-xl w-fit">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === tab.key ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'config' && (
        <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm max-w-2xl space-y-5">
          <h2 className="font-bold text-gray-800 flex items-center gap-2"><Server size={16} className="text-indigo-500" /> SMTP Server</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">From Name</label>
              <input type="text" value={settings.smtp_from_name} onChange={e => setSettings({...settings, smtp_from_name: e.target.value})}
                placeholder="e.g. Texas College LMS" className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">SMTP Host <span className="text-red-500">*</span></label>
              <input type="text" value={settings.smtp_host} onChange={e => setSettings({...settings, smtp_host: e.target.value})}
                placeholder="smtp.gmail.com" className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">SMTP Port</label>
              <select value={settings.smtp_port} onChange={e => setSettings({...settings, smtp_port: e.target.value})}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                <option value="587">587 (TLS - Recommended)</option>
                <option value="465">465 (SSL)</option>
                <option value="25">25 (Legacy)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email Username <span className="text-red-500">*</span></label>
              <input type="email" value={settings.smtp_user} onChange={e => setSettings({...settings, smtp_user: e.target.value})}
                placeholder="your@email.com" className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">App Password <span className="text-red-500">*</span></label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={settings.smtp_pass} onChange={e => setSettings({...settings, smtp_pass: e.target.value})}
                  placeholder="Gmail App Password" className="w-full border border-gray-300 rounded-lg px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" required />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="sm:col-span-2 p-4 bg-indigo-50 rounded-xl border border-indigo-100 flex items-center justify-between">
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-indigo-600 shadow-sm">
                   <Zap size={18} />
                 </div>
                 <div>
                   <p className="text-sm font-bold text-indigo-900">Automated Welcome Email</p>
                   <p className="text-[10px] text-indigo-600">Send an email automatically when a student registers via public forms</p>
                 </div>
               </div>
               <button
                 type="button"
                 onClick={() => setSettings({...settings, auto_send_welcome_email: settings.auto_send_welcome_email === 'true' ? 'false' : 'true'})}
                 className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${settings.auto_send_welcome_email === 'true' ? 'bg-indigo-600' : 'bg-slate-300'}`}
               >
                 <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.auto_send_welcome_email === 'true' ? 'translate-x-6' : 'translate-x-1'}`} />
               </button>
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-lg shadow transition">
              <Save size={14} /> {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      )}

      {activeTab === 'test' && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm max-w-2xl space-y-5">
          <h2 className="font-bold text-gray-800 flex items-center gap-2"><Send size={16} className="text-indigo-500" /> Send Test Email</h2>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Send test to this address</label>
            <input type="email" value={testEmail} onChange={e => setTestEmail(e.target.value)}
              placeholder="recipient@example.com" className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Subject</label>
            <input type="text" value={testSubject} onChange={e => setTestSubject(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Body (HTML)</label>
            <textarea value={testBody} onChange={e => setTestBody(e.target.value)} rows={4}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none" />
          </div>
          <button onClick={handleSendTest} disabled={sendingTest} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-lg shadow transition">
            <Send size={14} /> {sendingTest ? 'Sending...' : 'Send Test Email'}
          </button>
        </div>
      )}

      {activeTab === 'guide' && (
        <div className="max-w-3xl space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-6">
            <h2 className="text-base font-bold text-gray-800">📖 SMTP Setup Guide</h2>
            {[
              { n: 1, title: 'Use Gmail (Recommended)', desc: 'Go to your Google Account → Security → Enable 2-Step Verification. Then go to App Passwords, generate a new password for "Mail" and use it as the password below.' },
              { n: 2, title: 'Gmail Settings', desc: 'Host: smtp.gmail.com, Port: 587, Username: your Gmail address, Password: the 16-character App Password generated above.' },
              { n: 3, title: 'Install nodemailer', desc: 'On your server, run: npm install nodemailer in the server folder. Then restart your Node.js app in Plesk.' },
              { n: 4, title: 'Save & Test', desc: 'Click Save Settings, then go to the "Send Test Email" tab and send a test to yourself to verify everything works.' },
            ].map(step => (
              <div key={step.n} className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center font-bold text-sm shrink-0">{step.n}</div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-1">{step.title}</h3>
                  <p className="text-sm text-gray-600">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailSettings;

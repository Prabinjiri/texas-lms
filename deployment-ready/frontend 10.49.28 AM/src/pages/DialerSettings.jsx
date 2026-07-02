import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Phone, Server, CheckCircle, XCircle, AlertTriangle, Save, RefreshCw, Copy, Eye, EyeOff, Users } from 'lucide-react';

const DEFAULT_SETTINGS = {
  issabel_host: '',
  issabel_port: '5038',
  issabel_user: 'lmsuser',
  issabel_secret: '',
  issabel_context: 'from-internal',
  issabel_channel_prefix: 'SIP',
  issabel_wss_port: '8089',
  dial_prefix: '',
  issabel_use_client_ip: 'false',
};

function DialerSettings() {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [personalExtension, setPersonalExtension] = useState('');
  const [personalSipPassword, setPersonalSipPassword] = useState('');
  const [showPersonalPwd, setShowPersonalPwd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingExt, setSavingExt] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null); // { ok, message }
  const [toast, setToast] = useState(null);
  const [showSecret, setShowSecret] = useState(false);
  const [activeTab, setActiveTab] = useState('personal'); // Default to personal for all

  // User extension assignment state
  const [allUsers, setAllUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [userEdits, setUserEdits] = useState({}); // { [userId]: { extension, sipPassword, showPwd } }
  const [savingUser, setSavingUser] = useState({}); // { [userId]: true/false }
  const [fetchError, setFetchError] = useState(false);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const raw = localStorage.getItem('user');
    if (raw) {
      const u = JSON.parse(raw);
      setUser(u);
      setPersonalExtension(u.extension || '');
      setPersonalSipPassword(u.sipPassword || '');
    }
    fetchSettings();
    fetchAllUsers();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/dialer/settings', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setSettings(prev => ({ ...prev, ...res.data }));
    } catch (err) {
      console.error('Failed to load dialer settings', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveServerSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setTestResult(null);
    try {
      await axios.post('/api/dialer/settings', settings, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      showToast('success', '✅ Server settings saved successfully.');
    } catch (err) {
      showToast('error', '❌ Failed to save settings: ' + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveExtension = async (e) => {
    e.preventDefault();
    setSavingExt(true);
    try {
      await axios.put(`/api/users/${user.id}`, { 
        extension: personalExtension,
        sipPassword: personalSipPassword 
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      // Update local storage
      const updated = { ...user, extension: personalExtension, sipPassword: personalSipPassword };
      localStorage.setItem('user', JSON.stringify(updated));
      window.dispatchEvent(new Event('userUpdate'));
      window.dispatchEvent(new Event('userUpdate'));
      setUser(updated);
      showToast('success', '✅ Your extension has been saved.');
    } catch (err) {
      showToast('error', '❌ Failed to save extension.');
    } finally {
      setSavingExt(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await axios.post('/api/dialer/test-connection', {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setTestResult({ ok: true, message: res.data.message || 'Connection successful!' });
    } catch (err) {
      const msg = err.response?.data?.details || err.response?.data?.error || 'Could not connect to Issabel AMI.';
      setTestResult({ ok: false, message: msg });
    } finally {
      setTesting(false);
    }
  };

  const fetchAllUsers = async () => {
    setFetchError(false);
    try {
      const res = await axios.get('/api/dialer/users', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setAllUsers(res.data);
      // Seed edit state from current DB values
      const edits = {};
      res.data.forEach(u => {
        edits[u.id] = { extension: u.extension || '', sipPassword: u.sipPassword || '', showPwd: false };
      });
      setUserEdits(edits);
    } catch (err) {
      console.error('Failed to load users for extension panel', err);
      setFetchError(true);
    }
  };

  const handleAssignExtension = async (userId) => {
    setSavingUser(prev => ({ ...prev, [userId]: true }));
    try {
      const { extension, sipPassword } = userEdits[userId] || {};
      await axios.put(`/api/users/${userId}`, { extension, sipPassword }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      // Update allUsers list
      setAllUsers(prev => prev.map(u =>
        u.id === userId ? { ...u, extension, hasSipPassword: !!sipPassword } : u
      ));
      showToast('success', `✅ Extension saved for user.`);
    } catch (err) {
      showToast('error', '❌ Failed to save: ' + (err.response?.data?.error || err.message));
    } finally {
      setSavingUser(prev => ({ ...prev, [userId]: false }));
    }
  };

  const updateUserEdit = (userId, field, value) => {
    setUserEdits(prev => ({ ...prev, [userId]: { ...prev[userId], [field]: value } }));
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showToast('info', '📋 Copied to clipboard!');
  };

  const managerConfSnippet = `[general]
enabled = yes
port = ${settings.issabel_port || 5038}
bindaddr = 0.0.0.0

[${settings.issabel_user || 'lmsuser'}]
secret = ${settings.issabel_secret || 'YourStrongPassword'}
read = call,system,originate
write = call,system,originate
permit = YOUR_LMS_SERVER_IP/255.255.255.255`;

  const isAdmin = user?.role === 'Admin';
  const tabs = [
    ...(isAdmin ? [{ key: 'server',  label: '🖥️ Server Config' }] : []),
    ...(isAdmin ? [{ key: 'assign',  label: '👥 Assign Extensions' }] : []),
    { key: 'personal',label: '📞 My Extension' },
    { key: 'guide',   label: '📖 Setup Guide' },
  ];

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="p-8 font-sans bg-white min-h-screen">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-4 rounded-xl shadow-xl text-sm font-semibold max-w-sm transition-all ${
          toast.type === 'success' ? 'bg-green-500 text-white' :
          toast.type === 'error'   ? 'bg-red-500 text-white' :
                                     'bg-blue-500 text-white'
        }`}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
            <Phone size={20} className="text-green-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Dialer Settings</h1>
            <p className="text-sm text-gray-500">Configure your Issabel PBX connection and personal calling extension.</p>
          </div>
        </div>
      </div>

      {/* Status Banner */}
      <div className={`mb-6 rounded-xl px-5 py-4 flex items-center gap-3 border ${
        testResult?.ok === true  ? 'bg-green-50 border-green-200 text-green-700' :
        testResult?.ok === false ? 'bg-red-50 border-red-200 text-red-700' :
                                   'bg-gray-50 border-gray-200 text-gray-600'
      }`}>
        {testResult?.ok === true  && <CheckCircle size={20} className="text-green-500 shrink-0" />}
        {testResult?.ok === false && <XCircle     size={20} className="text-red-500 shrink-0" />}
        {testResult === null      && <Server      size={20} className="text-gray-400 shrink-0" />}
        <div className="flex-1">
          <span className="font-semibold text-sm">
            {testResult === null ? 'Issabel PBX Integration' :
             testResult.ok       ? 'Connection Successful' : 'Connection Failed'}
          </span>
          <p className="text-xs mt-0.5 opacity-80">
            {testResult === null
              ? `Host: ${settings.issabel_host || 'Not configured'} · Port: ${settings.issabel_port} · Context: ${settings.issabel_context}`
              : testResult.message}
          </p>
        </div>
        <button
          onClick={handleTestConnection}
          disabled={testing || !settings.issabel_host}
          className="flex items-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 text-gray-700 text-sm font-medium px-4 py-2 rounded-lg transition shrink-0"
        >
          <RefreshCw size={14} className={testing ? 'animate-spin' : ''} />
          {testing ? 'Testing...' : 'Test Connection'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === tab.key
                ? 'bg-white text-green-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ─── Tab: Server Config ─────────────────────────────────── */}
      {activeTab === 'server' && (
        <form onSubmit={handleSaveServerSettings}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">

            {/* Issabel Host */}
            <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-gray-800 mb-5 flex items-center gap-2">
                <Server size={16} className="text-green-500" /> AMI Server Connection
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Issabel Server IP / Hostname <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 192.168.1.100"
                    value={settings.issabel_host}
                    onChange={e => setSettings({ ...settings, issabel_host: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                    required
                  />
                  <p className="text-xs text-gray-400 mt-1">IP address or hostname of your Issabel server.</p>
                </div>

                <div className="sm:col-span-2 flex items-start gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 mt-2">
                  <input
                    id="issabel_use_client_ip"
                    type="checkbox"
                    checked={settings.issabel_use_client_ip === 'true' || settings.issabel_use_client_ip === true}
                    onChange={e => setSettings({ ...settings, issabel_use_client_ip: e.target.checked ? 'true' : 'false' })}
                    className="h-4 w-4 text-green-600 border-gray-300 rounded mt-1 cursor-pointer"
                  />
                  <div>
                    <label htmlFor="issabel_use_client_ip" className="block text-sm font-bold text-gray-800 cursor-pointer">
                      Use Client Public IP for Connection
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      If enabled, when a counselor initiates a call, the server will connect to the client's current public IP address (the office internet gateway) instead of the configured Issabel Server IP. Use this if the PBX is behind a local router with port forwarding and the LMS is hosted on the public internet.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">AMI Port</label>
                  <input
                    type="number"
                    placeholder="5038"
                    value={settings.issabel_port}
                    onChange={e => setSettings({ ...settings, issabel_port: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                  <p className="text-xs text-gray-400 mt-1">Default is <code className="bg-gray-100 px-1 rounded">5038</code>.</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    AMI Username <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. lmsuser"
                    value={settings.issabel_user}
                    onChange={e => setSettings({ ...settings, issabel_user: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                    required
                  />
                  <p className="text-xs text-gray-400 mt-1">Defined in <code className="bg-gray-100 px-1 rounded">manager.conf</code> on the Issabel server.</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    AMI Secret <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showSecret ? 'text' : 'password'}
                      placeholder="AMI password"
                      value={settings.issabel_secret}
                      onChange={e => setSettings({ ...settings, issabel_secret: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                      required
                    />
                    <button type="button" onClick={() => setShowSecret(!showSecret)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showSecret ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">The AMI user's password from <code className="bg-gray-100 px-1 rounded">manager.conf</code>.</p>
                </div>
              </div>
            </div>

            {/* Dialplan Config */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-gray-800 mb-5">📡 Dialplan Configuration</h2>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Dialplan Context</label>
                  <input
                    type="text"
                    placeholder="from-internal"
                    value={settings.issabel_context}
                    onChange={e => setSettings({ ...settings, issabel_context: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                  <p className="text-xs text-gray-400 mt-1">The Asterisk dialplan context. Usually <code className="bg-gray-100 px-1 rounded">from-internal</code>.</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Channel Technology</label>
                  <select
                    value={settings.issabel_channel_prefix}
                    onChange={e => setSettings({ ...settings, issabel_channel_prefix: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  >
                    <option value="SIP">SIP (Legacy)</option>
                    <option value="PJSIP">PJSIP (Recommended)</option>
                    <option value="IAX2">IAX2</option>
                    <option value="DAHDI">DAHDI (Analog/Digital)</option>
                  </select>
                  <p className="text-xs text-gray-400 mt-1">Check your Issabel admin panel under <strong>PBX → Extensions</strong> to see which technology your extensions use.</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Dialing Prefix</label>
                  <input
                    type="text"
                    placeholder="e.g. 9"
                    value={settings.dial_prefix}
                    onChange={e => setSettings({ ...settings, dial_prefix: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 font-mono"
                  />
                  <p className="text-xs text-gray-400 mt-1">Prepend this to all outgoing numbers (e.g., 9 to dial an external line).</p>
                </div>
              </div>
            </div>

            {/* Call Behavior */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-gray-800 mb-5">⚙️ Call Behavior</h2>
              <div className="space-y-4 text-sm text-gray-600">
                <div className="flex items-start gap-3 bg-blue-50 border border-blue-100 rounded-lg p-4">
                  <div className="text-blue-500 text-lg shrink-0">ℹ️</div>
                  <div>
                    <p className="font-semibold text-blue-700 mb-1">How 2-Leg Click-to-Call Works</p>
                    <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed">
                      <li>Agent clicks <strong>📞 Call</strong> next to a student</li>
                      <li>Issabel rings the agent's <strong>desk phone</strong> (Leg A)</li>
                      <li>Agent answers their desk phone</li>
                      <li>Issabel automatically dials the <strong>student's number</strong> (Leg B)</li>
                      <li>Both parties are connected</li>
                    </ol>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-yellow-50 border border-yellow-100 rounded-lg p-4">
                  <AlertTriangle size={16} className="text-yellow-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-yellow-700 mb-1">Each agent must set their extension</p>
                    <p className="text-xs">Go to the <strong>My Extension</strong> tab to set your Issabel desk phone extension number so the dialer knows which phone to ring first.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="lg:col-span-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={fetchSettings}
                className="flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold px-5 py-2.5 rounded-lg transition"
              >
                <RefreshCw size={14} /> Reset
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white text-sm font-bold px-6 py-2.5 rounded-lg shadow transition"
              >
                <Save size={14} />
                {saving ? 'Saving...' : 'Save Server Settings'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ─── Tab: Personal Extension ────────────────────────────── */}
      {activeTab === 'personal' && (
        <div className="max-w-xl">
          <form onSubmit={handleSaveExtension}>
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-6">
              <div>
                <h2 className="text-base font-bold text-gray-800 mb-1 flex items-center gap-2">
                  <Phone size={16} className="text-green-500" /> My PBX Extension
                </h2>
                <p className="text-sm text-gray-500">Set your Issabel desk phone extension so the dialer rings your phone first when you initiate a call.</p>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm text-green-700 font-medium mb-1">Logged in as: <strong>{user?.fullName}</strong></p>
                <p className="text-xs text-green-600">This extension will be used only for your account.</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Extension Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. 101"
                  value={personalExtension}
                  onChange={e => setPersonalExtension(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-green-400"
                  required
                />
                <p className="text-xs text-gray-400 mt-1">Enter the SIP/PJSIP extension number assigned to your desk phone in Issabel (e.g. <code className="bg-gray-100 px-1 rounded">101</code>).</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  SIP Password / Secret
                </label>
                <div className="relative">
                  <input
                    type={showPersonalPwd ? 'text' : 'password'}
                    placeholder="Your extension secret"
                    value={personalSipPassword}
                    onChange={e => setPersonalSipPassword(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-green-400 pr-12"
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPersonalPwd(!showPersonalPwd)} 
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPersonalPwd ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1">Found in Issabel under <strong>PBX → Extensions</strong>. Required for calling directly from this browser.</p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-600">
                <p className="font-semibold mb-2 text-gray-700">📋 What happens when you call:</p>
                <div className="flex items-center gap-2 text-xs">
                  <span className="bg-green-100 text-green-700 font-bold px-2 py-1 rounded">Extension {personalExtension || '???'}</span>
                  <span>→ rings your desk phone →</span>
                  <span className="bg-blue-100 text-blue-700 font-bold px-2 py-1 rounded">Student's number</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingExt}
                className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white font-bold px-6 py-3 rounded-lg shadow transition"
              >
                <Save size={15} />
                {savingExt ? 'Saving...' : 'Save My Extension'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── Tab: Setup Guide ────────────────────────────────────── */}
      {activeTab === 'guide' && (
        <div className="max-w-3xl space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-gray-800 mb-4">📖 Issabel Server Setup Guide</h2>

            {/* Step 1 */}
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center font-bold text-sm shrink-0">1</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800 mb-1">SSH into your Issabel Server</h3>
                  <div className="bg-gray-900 text-green-400 rounded-lg p-3 text-xs font-mono">
                    ssh root@{settings.issabel_host || 'YOUR_ISSABEL_IP'}
                  </div>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center font-bold text-sm shrink-0">2</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800 mb-1">Edit <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm">/etc/asterisk/manager.conf</code></h3>
                  <div className="relative bg-gray-900 text-green-300 rounded-lg p-4 text-xs font-mono whitespace-pre leading-relaxed">
                    {managerConfSnippet}
                    <button
                      onClick={() => copyToClipboard(managerConfSnippet)}
                      className="absolute top-3 right-3 flex items-center gap-1 bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs px-2 py-1 rounded"
                    >
                      <Copy size={11} /> Copy
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1.5">⚠️ Replace <code className="bg-gray-100 px-1 rounded">YOUR_LMS_SERVER_IP</code> with the actual IP of the machine running this LMS.</p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center font-bold text-sm shrink-0">3</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800 mb-1">Reload Asterisk AMI</h3>
                  <div className="bg-gray-900 text-green-400 rounded-lg p-3 text-xs font-mono">
                    asterisk -rx "manager reload"
                  </div>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center font-bold text-sm shrink-0">4</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800 mb-1">Fill in Server Config & Test</h3>
                  <p className="text-sm text-gray-600">Go to the <strong>Server Config</strong> tab, fill in your Issabel IP, AMI credentials, and click <strong>Test Connection</strong> to verify.</p>
                </div>
              </div>

              {/* Step 5 */}
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center font-bold text-sm shrink-0">5</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800 mb-1">Each Agent Sets Their Extension</h3>
                  <p className="text-sm text-gray-600">Every call center user must go to the <strong>My Extension</strong> tab and enter their Issabel desk phone extension number (e.g. <code className="bg-gray-100 px-1 rounded">101</code>).</p>
                </div>
              </div>
            </div>
          </div>

          {/* Troubleshooting */}
          <div className="bg-white border border-orange-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-gray-800 mb-4">🔧 Troubleshooting</h2>
            <div className="space-y-3">
              {[
                { q: 'Connection refused on port 5038', a: 'Ensure AMI is enabled in manager.conf and the Issabel firewall allows port 5038 from this server\'s IP.' },
                { q: 'Authentication failed', a: 'Double-check the AMI username and secret match exactly what is in manager.conf.' },
                { q: 'Phone rings but no outgoing call', a: 'Verify the dialplan context (from-internal) exists and the trunk is configured for external calls in Issabel.' },
                { q: 'Wrong channel technology error', a: 'Check your Issabel admin panel under PBX → Extensions to see if extensions use SIP or PJSIP and update the setting accordingly.' },
                { q: 'Agent\'s phone doesn\'t ring', a: 'Ensure the extension number is correct and the agent\'s phone is registered to Issabel.' },
              ].map(({ q, a }) => (
                <details key={q} className="border border-gray-200 rounded-lg">
                  <summary className="px-4 py-3 text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-50">❓ {q}</summary>
                  <div className="px-4 pb-3 text-sm text-gray-600">{a}</div>
                </details>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* ─── Tab: Assign Extensions ──────────────────────────────── */}
      {activeTab === 'assign' && (
        <div className="max-w-5xl">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-bold text-gray-800 flex items-center gap-2">
                <Users size={16} className="text-indigo-500" /> User Extension Assignment
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">Set the Issabel PBX extension and SIP password for each user from here.</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-sm text-gray-600 font-medium">Filter by role:</label>
              <select
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                <option value="all">All Users</option>
                <option value="Call Center">Call Center</option>
                <option value="Counsellor">Counselor</option>
                <option value="Agent ">Agent</option>
                <option value="Admin">Admin</option>
              </select>
              <button
                onClick={fetchAllUsers}
                className="flex items-center gap-1.5 border border-gray-300 hover:bg-gray-50 text-gray-600 text-sm px-3 py-2 rounded-lg transition"
              >
                <RefreshCw size={13} /> Refresh
              </button>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase">User</th>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase">Role</th>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase w-36">Extension</th>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase w-48">SIP Password</th>
                  <th className="px-5 py-3 text-center text-xs font-bold text-gray-500 uppercase w-24">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {allUsers
                  .filter(u => roleFilter === 'all' || (u.role && u.role.trim() === roleFilter.trim()))
                  .map(u => {
                    const edit = userEdits[u.id] || { extension: '', sipPassword: '', showPwd: false };
                    const isSaving = !!savingUser[u.id];
                    const roleColors = {
                      Admin: 'bg-purple-100 text-purple-700',
                      Counselor: 'bg-blue-100 text-blue-700',
                      CallCenter: 'bg-yellow-100 text-yellow-700',
                      'Call Center': 'bg-yellow-100 text-yellow-700',
                      Agent: 'bg-orange-100 text-orange-700',
                    };
                    return (
                      <tr key={u.id} className="hover:bg-gray-50 transition">
                        {/* User */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm shrink-0">
                              {u.fullName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-semibold text-gray-800 text-sm">{u.fullName}</div>
                              <div className="text-xs text-gray-400">@{u.username}</div>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="px-5 py-4">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${roleColors[u.role] || 'bg-gray-100 text-gray-600'}`}>
                            {u.role}
                          </span>
                        </td>

                        {/* Extension */}
                        <td className="px-5 py-4">
                          <input
                            type="text"
                            placeholder="e.g. 101"
                            value={edit.extension}
                            onChange={e => updateUserEdit(u.id, 'extension', e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                          />
                        </td>

                        {/* SIP Password */}
                        <td className="px-5 py-4">
                          <div className="relative">
                            <input
                              type={edit.showPwd ? 'text' : 'password'}
                              placeholder={u.hasSipPassword ? '••••••• (set)' : 'Set SIP password'}
                              value={edit.sipPassword}
                              onChange={e => updateUserEdit(u.id, 'sipPassword', e.target.value)}
                              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                            />
                            <button
                              type="button"
                              onClick={() => updateUserEdit(u.id, 'showPwd', !edit.showPwd)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                              {edit.showPwd ? <EyeOff size={13} /> : <Eye size={13} />}
                            </button>
                          </div>
                          {u.hasSipPassword && !edit.sipPassword && (
                            <p className="text-xs text-green-600 mt-0.5">✓ Password is set</p>
                          )}
                        </td>

                        {/* Save */}
                        <td className="px-5 py-4 text-center">
                          <button
                            onClick={() => handleAssignExtension(u.id)}
                            disabled={isSaving}
                            className="inline-flex items-center gap-1.5 bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm transition"
                          >
                            {isSaving
                              ? <span className="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full"></span>
                              : <Save size={12} />}
                            {isSaving ? '' : 'Save'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                {fetchError && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-red-500 font-bold text-sm">
                      <div className="flex flex-col items-center gap-2">
                        <AlertTriangle size={24} />
                        Failed to load users. Please check your connection or try again.
                        <button onClick={fetchAllUsers} className="mt-2 text-indigo-600 hover:underline">Retry</button>
                      </div>
                    </td>
                  </tr>
                )}
                {!fetchError && allUsers.filter(u => roleFilter === 'all' || (u.role && u.role.trim() === roleFilter.trim())).length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-gray-400 italic text-sm">
                      No users found for the selected role filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-gray-400 mt-3">
            💡 The <strong>Extension</strong> is the Issabel desk phone number (e.g. 101). The <strong>SIP Password</strong> is the SIP account password for that extension in Issabel. Leave SIP Password blank to keep the existing one.
          </p>
        </div>
      )}

    </div>
  );
}

export default DialerSettings;

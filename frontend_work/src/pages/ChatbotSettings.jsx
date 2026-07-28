import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Settings, Save, ShieldAlert, Check, Copy, Sliders, Palette, Share2 } from 'lucide-react';

export default function ChatbotSettings() {
  const [settings, setSettings] = useState({
    chatbot_primary_color: '#2e3192',
    chatbot_secondary_color: '#ec008d',
    chatbot_name: 'Texas College Assistant',
    chatbot_welcome_message: "Hi there! I'm the Texas College AI Admissions Counselor. How can I help you today?",
    chatbot_fb_page_id: '',
    chatbot_fb_access_token: '',
    chatbot_fb_enabled: 'false',
    chatbot_fb_page_tokens: '',
    whatsapp_enabled: 'false',
    whatsapp_phone_id: '',
    whatsapp_access_token: ''
  });
  
  const [fbPages, setFbPages] = useState([{ pageId: '', accessToken: '' }]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await axios.get('/api/chatbot/settings', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = res.data;
      
      let waData = {};
      try {
        const waRes = await axios.get('/api/whatsapp/settings', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        waData = waRes.data;
        if (waData.whatsapp_phone_id || waData.whatsapp_access_token) {
          waData.whatsapp_enabled = 'true';
        }
      } catch (err) {
        console.error("Failed to load WhatsApp config:", err);
      }

      setSettings(prev => ({ ...prev, ...data, ...waData }));

      if (data.chatbot_fb_page_tokens) {
        try {
          const parsed = JSON.parse(data.chatbot_fb_page_tokens);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setFbPages(parsed);
          } else if (data.chatbot_fb_page_id) {
            setFbPages([{ pageId: data.chatbot_fb_page_id, accessToken: data.chatbot_fb_access_token }]);
          }
        } catch (e) {
          if (data.chatbot_fb_page_id) {
            setFbPages([{ pageId: data.chatbot_fb_page_id, accessToken: data.chatbot_fb_access_token }]);
          }
        }
      } else if (data.chatbot_fb_page_id) {
        setFbPages([{ pageId: data.chatbot_fb_page_id, accessToken: data.chatbot_fb_access_token }]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    const filteredPages = fbPages.filter(p => p.pageId.trim() && p.accessToken.trim());
    const firstPage = filteredPages[0] || { pageId: '', accessToken: '' };

    const updatedSettings = {
      ...settings,
      chatbot_fb_page_id: firstPage.pageId,
      chatbot_fb_access_token: firstPage.accessToken,
      chatbot_fb_page_tokens: JSON.stringify(filteredPages)
    };

    try {
      await axios.post('/api/chatbot/settings', updatedSettings, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      if (updatedSettings.whatsapp_enabled === 'true' || updatedSettings.whatsapp_phone_id) {
        await axios.post('/api/whatsapp/settings', {
          whatsapp_phone_id: updatedSettings.whatsapp_phone_id,
          whatsapp_access_token: updatedSettings.whatsapp_access_token,
          whatsapp_template_name: '' // optional
        }, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
      }

      setSettings(updatedSettings);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      alert('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyCode = () => {
    const code = `<script type="text/javascript" id="embedScript" bot="texas-college-assistant" src="https://www.tenleads.com/assets/embed.bundle.js"></script>`;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-8 max-w-5xl mx-auto font-sans">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl">
          <Settings size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Chatbot Settings & Channels</h1>
          <p className="text-slate-500 text-sm mt-1">Configure widget design, custom greetings, and third-party integrations.</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Form Columns */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Card: Widget Settings */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
              <Palette size={20} className="text-indigo-600" />
              <h2 className="text-lg font-bold text-slate-800">Widget Appearance & Copy</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Bot Name</label>
                <input 
                  type="text" 
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-slate-700"
                  value={settings.chatbot_name}
                  onChange={e => setSettings({ ...settings, chatbot_name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Welcome Greeting Message</label>
                <textarea 
                  rows={3}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-slate-700"
                  value={settings.chatbot_welcome_message}
                  onChange={e => setSettings({ ...settings, chatbot_welcome_message: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Primary Theme Color</label>
                  <div className="flex gap-2">
                    <input 
                      type="color" 
                      className="w-10 h-10 border border-slate-200 rounded-lg cursor-pointer"
                      value={settings.chatbot_primary_color}
                      onChange={e => setSettings({ ...settings, chatbot_primary_color: e.target.value })}
                    />
                    <input 
                      type="text" 
                      className="flex-1 px-4 py-2 border border-slate-200 rounded-xl focus:outline-none text-sm text-slate-700 uppercase"
                      value={settings.chatbot_primary_color}
                      onChange={e => setSettings({ ...settings, chatbot_primary_color: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Secondary Accent Color</label>
                  <div className="flex gap-2">
                    <input 
                      type="color" 
                      className="w-10 h-10 border border-slate-200 rounded-lg cursor-pointer"
                      value={settings.chatbot_secondary_color}
                      onChange={e => setSettings({ ...settings, chatbot_secondary_color: e.target.value })}
                    />
                    <input 
                      type="text" 
                      className="flex-1 px-4 py-2 border border-slate-200 rounded-xl focus:outline-none text-sm text-slate-700 uppercase"
                      value={settings.chatbot_secondary_color}
                      onChange={e => setSettings({ ...settings, chatbot_secondary_color: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card: Platform Integrations */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
              <Share2 size={20} className="text-indigo-600" />
              <h2 className="text-lg font-bold text-slate-800">Integration Channels</h2>
            </div>

            <div className="space-y-6">
              {/* Web Embedding snippet */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-slate-600">Web Widget Integration Code</span>
                  <button 
                    type="button"
                    onClick={handleCopyCode} 
                    className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copied!' : 'Copy Code'}
                  </button>
                </div>
                <code className="block p-3 bg-slate-900 text-slate-200 rounded-lg text-xs overflow-x-auto select-all leading-relaxed">
                  {`<script type="text/javascript" id="embedScript" bot="texas-college-assistant" src="https://www.tenleads.com/assets/embed.bundle.js"></script>`}
                </code>
              </div>

              <div className="border-t border-slate-100 pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-700">Facebook Messenger Channel</h3>
                    <p className="text-xs text-slate-400">Deploy your chatbot on your Facebook Page to automate responses.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer"
                      checked={settings.chatbot_fb_enabled === 'true'}
                      onChange={e => setSettings({ ...settings, chatbot_fb_enabled: e.target.checked ? 'true' : 'false' })}
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                {settings.chatbot_fb_enabled === 'true' && (
                  <div className="space-y-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100 animate-in fade-in duration-200">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-600">Facebook Pages Configured</span>
                      <button 
                        type="button"
                        onClick={() => setFbPages([...fbPages, { pageId: '', accessToken: '' }])}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        + Add Another Page
                      </button>
                    </div>

                    {fbPages.map((page, idx) => (
                      <div key={idx} className="p-3 bg-white border border-slate-200 rounded-xl space-y-3 relative">
                        {fbPages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setFbPages(fbPages.filter((_, i) => i !== idx))}
                            className="absolute top-2 right-2 text-rose-500 hover:text-rose-700 font-bold text-xs"
                          >
                            Remove
                          </button>
                        )}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Facebook Page ID</label>
                          <input 
                            type="text" 
                            required
                            placeholder="e.g. 1029384756"
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none text-xs text-slate-700"
                            value={page.pageId}
                            onChange={e => {
                              const copy = [...fbPages];
                              copy[idx].pageId = e.target.value;
                              setFbPages(copy);
                            }}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Page Access Token</label>
                          <input 
                            type="password" 
                            required
                            placeholder="EAABw..."
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none text-xs text-slate-700"
                            value={page.accessToken}
                            onChange={e => {
                              const copy = [...fbPages];
                              copy[idx].accessToken = e.target.value;
                              setFbPages(copy);
                            }}
                          />
                        </div>
                      </div>
                    ))}

                    <div className="p-3 bg-amber-50 text-amber-800 rounded-lg text-xs flex gap-2 border border-amber-200">
                      <ShieldAlert size={16} className="flex-shrink-0 mt-0.5" />
                      <div>
                        <strong>Meta Developer Instructions:</strong> Configure Webhook URL in your Meta App to <code className="bg-amber-100 px-1 rounded">https://www.tenleads.com/api/webhooks/meta</code> and Verify Token to <code className="bg-amber-100 px-1 rounded">texaslms_secret_token</code>.
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* WHATSAPP INTEGRATION SECTION */}
              <div className="border-t border-slate-100 pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-700">WhatsApp Cloud API</h3>
                    <p className="text-xs text-slate-400">Automate replies on your official WhatsApp Business number.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer"
                      checked={settings.whatsapp_enabled === 'true'}
                      onChange={e => setSettings({ ...settings, whatsapp_enabled: e.target.checked ? 'true' : 'false' })}
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
                </div>

                {settings.whatsapp_enabled === 'true' && (
                  <div className="space-y-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100 animate-in fade-in duration-200">
                    <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">WhatsApp Phone Number ID</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. 102938475612345"
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none text-xs text-slate-700"
                          value={settings.whatsapp_phone_id}
                          onChange={e => setSettings({ ...settings, whatsapp_phone_id: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Permanent Access Token</label>
                        <input 
                          type="password" 
                          required
                          placeholder="EAABw..."
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none text-xs text-slate-700"
                          value={settings.whatsapp_access_token}
                          onChange={e => setSettings({ ...settings, whatsapp_access_token: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="p-3 bg-amber-50 text-amber-800 rounded-lg text-xs flex gap-2 border border-amber-200">
                      <ShieldAlert size={16} className="flex-shrink-0 mt-0.5" />
                      <div>
                        <strong>Meta Developer Instructions:</strong> Configure Webhook URL in your Meta App to <code className="bg-amber-100 px-1 rounded">https://45.148.29.150/api/webhooks/meta</code> and Verify Token to <code className="bg-amber-100 px-1 rounded">texaslms_secret_token</code>.
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>

        {/* Right Side: Live preview */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 sticky top-8">
            <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
              <Sliders size={20} className="text-indigo-600" />
              <h2 className="text-lg font-bold text-slate-800">Live Preview</h2>
            </div>

            {/* Simulated Chat Widget */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-md flex flex-col h-[380px] bg-slate-50">
              <div 
                className="p-3 text-white flex items-center justify-between shadow-sm"
                style={{ backgroundColor: settings.chatbot_primary_color, borderBottom: `2px solid ${settings.chatbot_secondary_color}` }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
                    TC
                  </div>
                  <div>
                    <h3 className="font-bold text-xs leading-none">{settings.chatbot_name || 'Texas Assistant'}</h3>
                    <span className="text-[10px] text-slate-300">Online</span>
                  </div>
                </div>
              </div>
              
              <div className="flex-1 p-3 space-y-3 overflow-y-auto">
                <div className="flex items-start gap-2 max-w-[85%]">
                  <div className="w-6 h-6 rounded-full bg-slate-200 flex-shrink-0 flex items-center justify-center text-[10px]">🤖</div>
                  <div className="bg-white border border-slate-100 p-2.5 rounded-2xl rounded-tl-sm text-xs text-slate-600 shadow-sm leading-relaxed">
                    {settings.chatbot_welcome_message}
                  </div>
                </div>
              </div>

              <div className="p-2 bg-white border-t border-slate-100 flex items-center gap-2">
                <input 
                  type="text" 
                  disabled 
                  placeholder="Type a message..." 
                  className="flex-1 bg-slate-50 border-0 rounded-full px-3 py-1.5 text-xs focus:ring-0 outline-none"
                />
                <button 
                  type="button" 
                  className="w-8 h-8 rounded-full text-white flex items-center justify-center shadow-sm"
                  style={{ backgroundColor: settings.chatbot_primary_color }}
                >
                  ➔
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full mt-6 bg-indigo-600 text-white font-semibold py-3 px-4 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Save size={18} />
              {isSaving ? 'Saving Changes...' : 'Save Settings'}
            </button>

            {saveSuccess && (
              <div className="mt-3 text-center text-emerald-600 text-xs font-bold animate-pulse">
                ✓ Settings saved successfully!
              </div>
            )}
          </div>
        </div>

      </form>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Save, MessageCircle, Link as LinkIcon, Key, Phone } from 'lucide-react';

const WhatsAppSettings = () => {
  const [settings, setSettings] = useState({
    whatsapp_phone_id: '',
    whatsapp_access_token: '',
    whatsapp_template_name: ''
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState('config'); // 'config' | 'guide'

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await axios.get('/api/whatsapp/settings', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSettings(prev => ({ ...prev, ...res.data }));
    } catch (err) {
      console.error('Failed to load WhatsApp settings:', err);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await axios.post('/api/whatsapp/settings', settings, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setToast({ type: 'success', message: 'WhatsApp configuration saved successfully!' });
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      console.error('Failed to save settings:', err);
      setToast({ type: 'error', message: err.response?.data?.error || 'Failed to save settings.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 pb-32 animate-fade-in relative max-w-4xl mx-auto">
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-4 rounded-xl shadow-xl text-sm font-semibold transition-all ${
          toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {toast.message}
        </div>
      )}

      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
            <MessageCircle size={20} className="text-emerald-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">WhatsApp Business API</h1>
            <p className="text-sm text-gray-500">Configure Meta Cloud API credentials to enable automated messaging</p>
          </div>
        </div>
      </div>

      <div className="flex gap-1 mb-6 bg-slate-100 p-1 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('config')}
          className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
            activeTab === 'config'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          🖥️ API Configuration
        </button>
        <button
          onClick={() => setActiveTab('guide')}
          className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
            activeTab === 'guide'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          📖 Setup Guide
        </button>
      </div>

      {activeTab === 'config' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-emerald-50/50 border-b border-emerald-100 p-6 flex gap-4">
            <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
              <MessageCircle className="text-emerald-600" size={24} />
            </div>
            <div>
              <h3 className="text-emerald-800 font-bold text-lg">Meta Cloud API Integration</h3>
              <p className="text-sm text-emerald-600/80 mt-1 font-medium leading-relaxed">
                To send automated WhatsApp messages, you must have a verified Meta Business Account. 
                Find your Phone Number ID and Access Token in your Meta App Dashboard under <strong>WhatsApp → API Setup</strong>.
              </p>
            </div>
          </div>

          <div className="p-8 space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                <Phone size={16} className="text-slate-400"/> Phone Number ID
              </label>
              <input
                type="text"
                value={settings.whatsapp_phone_id}
                onChange={(e) => setSettings({...settings, whatsapp_phone_id: e.target.value})}
                className="w-full text-sm border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors shadow-sm font-mono"
                placeholder="e.g. 102938475610293"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                <Key size={16} className="text-slate-400"/> Permanent Access Token
              </label>
              <textarea
                value={settings.whatsapp_access_token}
                onChange={(e) => setSettings({...settings, whatsapp_access_token: e.target.value})}
                rows={4}
                className="w-full text-sm border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors shadow-sm font-mono resize-none leading-relaxed"
                placeholder="EAAI..."
              ></textarea>
              <p className="text-[11px] text-slate-500 font-medium mt-2 ml-1">Make sure to generate a permanent System User access token, not a 24-hour temporary token.</p>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                <LinkIcon size={16} className="text-slate-400"/> Message Template Name
              </label>
              <input
                type="text"
                value={settings.whatsapp_template_name}
                onChange={(e) => setSettings({...settings, whatsapp_template_name: e.target.value})}
                className="w-full text-sm border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors shadow-sm font-mono"
                placeholder="e.g. college_location_map"
              />
              <p className="text-[11px] text-slate-500 font-medium mt-2 ml-1">The exact name of the approved template in your WhatsApp Manager.</p>
            </div>
          </div>

          <div className="bg-slate-50 px-8 py-5 border-t border-slate-200 flex justify-end">
            <button
              onClick={handleSave}
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-xl transition-all shadow-sm shadow-emerald-200 flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? 'Saving...' : <><Save size={18} /> Save Configuration</>}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'guide' && (
        <div className="max-w-3xl space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-800 mb-4">📖 WhatsApp Cloud API Setup Guide</h2>

            {/* Step 1 */}
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shrink-0">1</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800 mb-1">Create a Meta Developer App</h3>
                  <p className="text-sm text-slate-600">Go to <a href="https://developers.facebook.com" target="_blank" rel="noreferrer" className="text-emerald-600 font-bold hover:underline">developers.facebook.com</a> and create an app. Select "Other" for the use case, then choose "Business" as the app type.</p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shrink-0">2</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800 mb-1">Add WhatsApp Product</h3>
                  <p className="text-sm text-slate-600">Scroll down your app dashboard and add the "WhatsApp" product. Connect it to your Meta Business Manager account.</p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shrink-0">3</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800 mb-1">Get Phone Number ID</h3>
                  <p className="text-sm text-slate-600 mb-2">In the sidebar, navigate to <strong>WhatsApp → API Setup</strong>. Here you will see your "Phone number ID". Copy this and paste it into the API Configuration tab.</p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shrink-0">4</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800 mb-1">Generate a Permanent Access Token</h3>
                  <p className="text-sm text-slate-600">The token shown in the API Setup page is temporary (expires in 24 hours). You must create a System User in your Business Settings, assign it to your App, and generate a new token with the <code className="bg-slate-100 px-1 rounded text-xs text-pink-600">whatsapp_business_messaging</code> and <code className="bg-slate-100 px-1 rounded text-xs text-pink-600">whatsapp_business_management</code> permissions. Paste this long token into the API Configuration tab.</p>
                </div>
              </div>

              {/* Step 5 */}
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shrink-0">5</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800 mb-1">Create a Message Template</h3>
                  <p className="text-sm text-slate-600">In the WhatsApp Manager, create a message template (Category: Utility or Marketing) with the location details. Once approved by Meta, copy its exact name (e.g., <code className="bg-slate-100 px-1 rounded text-xs">college_location</code>) and put it in the API Configuration tab.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WhatsAppSettings;

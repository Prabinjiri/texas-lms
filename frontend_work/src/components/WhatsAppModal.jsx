import React, { useState } from 'react';
import axios from 'axios';
import { X, MessageCircle, MapPin, Send } from 'lucide-react';

const WhatsAppModal = ({ isOpen, onClose, student, onSuccess }) => {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('fixed'); // 'fixed' or 'custom'

  if (!isOpen || !student) return null;

  const handleSendCustom = (isNativeApp = false) => {
    if (!message.trim()) {
      setError('Message cannot be empty.');
      return;
    }
    
    let formattedPhone = student.phoneNumber.replace(/\D/g, '');
    if (formattedPhone.length === 10) {
      formattedPhone = `977${formattedPhone}`;
    }

    const encodedMessage = encodeURIComponent(message.trim());
    
    // Choose between Web and Native App protocols
    const waUrl = isNativeApp 
      ? `whatsapp://send?phone=${formattedPhone}&text=${encodedMessage}`
      : `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
    
    if (isNativeApp) {
      // Native app URLs don't need '_blank' and shouldn't be window.opened the same way
      // But assigning to window.location.href works best for deep links
      window.location.href = waUrl;
    } else {
      window.open(waUrl, '_blank');
    }
    
    // Log this action silently
    try {
        axios.post(`/api/students/${student.studentNumber}/calls`, {
            callStatus: "Follow-up",
            callRemarks: `📱 Opened personal WhatsApp (${isNativeApp ? 'App' : 'Web'}) to message:\n"${message.trim()}"`
        }, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
    } catch(err) {
        // Silent catch
    }

    onSuccess(`WhatsApp ${isNativeApp ? 'App' : 'Web'} opened!`);
    onClose();
    setMessage('');
  };

  const handleSendTemplate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('/api/whatsapp/send-location', {
        studentNumber: student.studentNumber
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      onSuccess(res.data.message);
      onClose();
    } catch (err) {
      setError(err.response?.data?.details || err.response?.data?.error || 'Failed to send WhatsApp template.');
    } finally {
      setLoading(false);
    }
  };

  const insertLocationLink = () => {
    const locText = "Here is the college location map: https://goo.gl/maps/TexasCollegeExample";
    setMessage(prev => prev ? `${prev}\n\n${locText}` : locText);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-emerald-600 px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full">
              <MessageCircle className="text-white" size={24} />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg leading-tight">Send WhatsApp</h2>
              <p className="text-emerald-100 text-xs font-medium">To: {student.fullName} ({student.phoneNumber})</p>
            </div>
          </div>
          <button onClick={onClose} className="text-emerald-100 hover:text-white transition-colors bg-black/10 hover:bg-black/20 p-1.5 rounded-full">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 shrink-0">
          <button 
            onClick={() => setActiveTab('fixed')}
            className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'fixed' ? 'text-emerald-700 border-b-2 border-emerald-600 bg-emerald-50/30' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Fixed Message (Template)
          </button>
          <button 
            onClick={() => setActiveTab('custom')}
            className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'custom' ? 'text-emerald-700 border-b-2 border-emerald-600 bg-emerald-50/30' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Custom Message
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto min-h-[250px]">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm font-medium mb-5 shadow-sm">
              <span className="font-bold">Error:</span> {error}
              {activeTab === 'custom' && (
                <p className="text-xs mt-1 text-red-500/80 italic">Note: Meta blocks custom text messages if the student hasn't messaged you in the last 24 hours.</p>
              )}
            </div>
          )}

          {activeTab === 'fixed' && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-5 text-center">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <MapPin className="text-emerald-600" size={24} />
                </div>
                <h3 className="font-bold text-emerald-800 text-base mb-1">Official Pre-approved Template</h3>
                <p className="text-sm text-emerald-600/80 mb-4 leading-relaxed">
                  Send the fixed location message template. This uses the Meta Cloud API and <strong>bypasses the 24-hour limit</strong>.
                </p>
                <button 
                  onClick={handleSendTemplate}
                  disabled={loading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-all shadow-sm"
                >
                  {loading ? 'Sending...' : <><Send size={16}/> Send Fixed Message</>}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'custom' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex justify-between items-end mb-2">
                <label className="block text-sm font-bold text-slate-700">Write Custom Message</label>
                <button 
                  onClick={insertLocationLink}
                  className="text-[11px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-full transition-colors flex items-center gap-1"
                >
                  <MapPin size={12}/> Insert Location Link
                </button>
              </div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type any message you want to send..."
                rows={6}
                className="w-full border border-slate-200 rounded-xl p-4 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none resize-none bg-slate-50 focus:bg-white transition-colors"
              ></textarea>
              <div className="flex flex-col sm:flex-row justify-end gap-3 mt-4">
                <button 
                  onClick={() => handleSendCustom(false)}
                  disabled={!message.trim()}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-50 px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm flex items-center justify-center gap-2 transition-all border border-slate-200"
                >
                  <Send size={16}/> WhatsApp Web
                </button>
                <button 
                  onClick={() => handleSendCustom(true)}
                  disabled={!message.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm flex items-center justify-center gap-2 transition-all"
                >
                  <Send size={16}/> WhatsApp App
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 shrink-0">
          <button 
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200/50 rounded-xl transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};

export default WhatsAppModal;

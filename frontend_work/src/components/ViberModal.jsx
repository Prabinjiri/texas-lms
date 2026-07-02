import React, { useState } from 'react';
import axios from 'axios';
import { X, MessageCircle, Send } from 'lucide-react';

const ViberModal = ({ isOpen, onClose, student, onSuccess }) => {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !student) return null;

  const handleSendViber = () => {
    if (!message.trim()) {
      setError('Message cannot be empty.');
      return;
    }
    
    let formattedPhone = student.phoneNumber.replace(/\D/g, '');
    if (formattedPhone.length === 10) {
      formattedPhone = `977${formattedPhone}`;
    }

    const encodedMessage = encodeURIComponent(message.trim());
    const viberUrl = `viber://chat?number=${formattedPhone}&draft=${encodedMessage}`;
    
    window.location.href = viberUrl;
    
    try {
        axios.post(`/api/students/${student.studentNumber}/calls`, {
            callStatus: "Follow-up",
            callRemarks: `📱 Opened Viber to message:\n"${message.trim()}"`
        }, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
    } catch(err) {
        // Silent catch
    }

    onSuccess(`Viber app opened!`);
    onClose();
    setMessage('');
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-violet-600 px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full">
              <MessageCircle className="text-white" size={24} />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg leading-tight">Send Viber</h2>
              <p className="text-violet-100 text-xs font-medium">To: {student.fullName} ({student.phoneNumber})</p>
            </div>
          </div>
          <button onClick={onClose} className="text-violet-100 hover:text-white transition-colors bg-black/10 hover:bg-black/20 p-1.5 rounded-full">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto min-h-[250px]">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm font-medium mb-5 shadow-sm">
              <span className="font-bold">Error:</span> {error}
            </div>
          )}

          <div className="space-y-4 animate-fade-in">
            <div className="flex justify-between items-end mb-2">
              <label className="block text-sm font-bold text-slate-700">Write Custom Message</label>
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type any message you want to send..."
              rows={6}
              className="w-full border border-slate-200 rounded-xl p-4 text-sm focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 outline-none resize-none bg-slate-50 focus:bg-white transition-colors"
            ></textarea>
            <p className="text-[11px] text-slate-500 italic">
              Note: This will open the Viber app on your device with the message pre-filled. You will need to press "Send" in Viber.
            </p>
            <div className="flex justify-end mt-4">
              <button 
                onClick={handleSendViber}
                disabled={!message.trim()}
                className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-8 py-3 rounded-xl text-sm font-bold shadow-lg shadow-violet-200 flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <Send size={16}/> Open in Viber
              </button>
            </div>
          </div>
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

export default ViberModal;

import React, { useState } from 'react';
import axios from 'axios';
import { X, Mail, Send, Loader2, AlertCircle } from 'lucide-react';

export default function EmailModal({ student, onClose }) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [includeBrochure, setIncludeBrochure] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!student) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) {
      setError('Please provide both subject and message body.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await axios.post('/api/email/send', {
        studentNumber: student.studentNumber,
        subject: subject.trim(),
        body: body.trim().replace(/\n/g, '<br/>'), // convert newlines to HTML
        includeBrochure
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
        // Optional: refresh page to see the note in history
        window.location.reload();
      }, 1500);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to send email. Check SMTP settings.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
              <Mail size={20} />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800 tracking-tight">Send Email</h2>
              <p className="text-xs font-semibold text-slate-500">To: {student.fullName} ({student.email})</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-xl transition-all">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {success ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send size={24} />
              </div>
              <h3 className="text-xl font-bold text-slate-800">Email Sent!</h3>
              <p className="text-slate-500 text-sm mt-2">The message was sent to {student.email}</p>
            </div>
          ) : (
            <form onSubmit={handleSend} className="space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
                  <AlertCircle size={16} /> {error}
                </div>
              )}
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Subject</label>
                <input 
                  type="text" 
                  value={subject} 
                  onChange={e => setSubject(e.target.value)}
                  placeholder="e.g. Texas College Admission Details"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-400 placeholder:text-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Message</label>
                <textarea 
                  value={body} 
                  onChange={e => setBody(e.target.value)}
                  rows={8}
                  placeholder="Dear student..."
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-400 placeholder:text-slate-300 resize-none leading-relaxed"
                />
              </div>

              <div className="flex items-center gap-2 bg-indigo-50 p-3 rounded-xl border border-indigo-100">
                <input 
                  type="checkbox" 
                  id="includeBrochure"
                  checked={includeBrochure} 
                  onChange={e => setIncludeBrochure(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <label htmlFor="includeBrochure" className="text-xs font-bold text-indigo-700 cursor-pointer">
                  Attach {student.studyProgram?.name || 'Program'} Brochure
                </label>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {!success && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3 shrink-0">
            <button 
              type="button" 
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-700 bg-white border border-slate-200 rounded-xl transition-all"
            >
              Cancel
            </button>
            <button 
              onClick={handleSend}
              disabled={loading || !subject.trim() || !body.trim()}
              className="px-6 py-2.5 text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? <><Loader2 size={16} className="animate-spin" /> Sending...</> : <><Send size={16} /> Send Email</>}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

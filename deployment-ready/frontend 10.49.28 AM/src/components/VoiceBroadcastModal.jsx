import React, { useState } from 'react';
import axios from 'axios';
import { Volume2, X, AlertCircle } from 'lucide-react';

const VoiceBroadcastModal = ({ selectedStudents, onClose, onSuccess }) => {
  const [recordingName, setRecordingName] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  const handleSend = async () => {
    if (!recordingName.trim()) {
      setError("Please enter the recording name.");
      return;
    }
    setIsSending(true);
    setError(null);
    try {
      await axios.post('/api/dialer/broadcast', {
        studentNumbers: selectedStudents,
        recordingName: recordingName.trim()
      });
      setIsSending(false);
      onSuccess();
      onClose();
    } catch (err) {
      console.error("Broadcast failed:", err);
      setError(err.response?.data?.error || "Failed to send voice broadcast. Please try again.");
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Voice Broadcast</h2>
              <p className="text-xs text-slate-500 font-medium tracking-wide uppercase">
                {selectedStudents.length} Students Selected
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-2 rounded-full hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-2 items-start text-rose-600 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="mb-4">
            <label className="block text-sm font-bold text-slate-700 mb-2">
              Recording Name
            </label>
            <input
              type="text"
              value={recordingName}
              onChange={(e) => setRecordingName(e.target.value)}
              placeholder="e.g. promo_july"
              className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-slate-700 font-medium focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="bg-blue-50/50 rounded-xl p-4 border border-blue-100">
            <h4 className="text-sm font-bold text-blue-800 mb-1 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" /> How to use
            </h4>
            <ul className="list-disc list-inside text-xs text-blue-700/80 space-y-1">
              <li>Upload your audio file in the <strong>Issabel PBX Panel</strong> (PBX &gt; System Recordings).</li>
              <li>Name the recording when saving it.</li>
              <li>Enter exactly that name in the field above.</li>
              <li>When sent, the system will call each student and play the recording when they answer.</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={isSending || selectedStudents.length === 0}
            className="px-5 py-2.5 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 transition-all shadow-md shadow-indigo-200 disabled:opacity-50 disabled:active:scale-100 flex items-center gap-2"
          >
            {isSending ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
            Send Broadcast
          </button>
        </div>
      </div>
    </div>
  );
};

export default VoiceBroadcastModal;

import React, { useState, useRef } from 'react';
import axios from 'axios';
import { Volume2, AlertCircle, Phone, Upload, CheckCircle2, FileUp } from 'lucide-react';
import * as XLSX from 'xlsx';

function VoiceBroadcastPage() {
  const [rawNumbers, setRawNumbers] = useState('');
  const [recordingName, setRecordingName] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 });
        
        let extractedNumbers = [];
        data.forEach(row => {
          row.forEach(cell => {
            if (cell !== null && cell !== undefined) {
              const str = String(cell);
              // Simple extraction: check if cell contains enough digits
              const num = str.replace(/\D/g, '');
              if (num.length >= 7) {
                extractedNumbers.push(num);
              }
            }
          });
        });

        if (extractedNumbers.length > 0) {
          const newText = extractedNumbers.join('\n');
          setRawNumbers(prev => prev ? prev + '\n' + newText : newText);
          setSuccessMsg(`Extracted ${extractedNumbers.length} numbers from file.`);
        } else {
          setError("No valid phone numbers found in the file.");
        }
      } catch (err) {
        console.error(err);
        setError("Error parsing file. Please ensure it's a valid CSV or Excel file.");
      }
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  // Extract phone numbers from text (split by newline, comma, space)
  const extractNumbers = (text) => {
    if (!text) return [];
    const splitArr = text.split(/[\n,\s]+/);
    return splitArr.map(n => n.replace(/\D/g, '')).filter(n => n.length >= 7);
  };

  const handleSend = async () => {
    const numbers = extractNumbers(rawNumbers);
    
    if (numbers.length === 0) {
      setError("Please paste valid phone numbers (at least 7 digits each).");
      setSuccessMsg(null);
      return;
    }
    if (!recordingName.trim()) {
      setError("Please enter the recording name.");
      setSuccessMsg(null);
      return;
    }

    if (!window.confirm(`Are you sure you want to blast this voice message to ${numbers.length} numbers?`)) return;

    setIsSending(true);
    setError(null);
    setSuccessMsg(null);
    
    try {
      const res = await axios.post('/api/dialer/broadcast-raw', {
        phoneNumbers: numbers,
        recordingName: recordingName.trim()
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      setIsSending(false);
      setSuccessMsg(res.data.message || `Successfully initiated broadcast to ${numbers.length} numbers.`);
      setRawNumbers('');
      setRecordingName('');
    } catch (err) {
      console.error("Broadcast failed:", err);
      setError(err.response?.data?.error || "Failed to send voice broadcast. Please try again.");
      setIsSending(false);
    }
  };

  const parsedCount = extractNumbers(rawNumbers).length;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
          <Volume2 className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Raw Voice Broadcast</h1>
          <p className="text-slate-500 font-medium">Blast voice messages to any list of phone numbers (not saved to database).</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden flex flex-col md:flex-row">
        
        {/* Left Side: Form */}
        <div className="flex-1 p-8 border-b md:border-b-0 md:border-r border-slate-100">
          
          {error && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex gap-3 items-start text-rose-600">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="font-medium text-sm">{error}</p>
            </div>
          )}

          {successMsg && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex gap-3 items-start text-emerald-600">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <p className="font-medium text-sm">{successMsg}</p>
            </div>
          )}

          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-bold text-slate-700 flex items-center gap-2">
                  <span>Phone Numbers</span>
                  {parsedCount > 0 && <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg">{parsedCount} Valid Numbers</span>}
                </label>
                <div>
                  <input 
                    type="file" 
                    accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <FileUp size={14} />
                    Upload CSV/XLS
                  </button>
                </div>
              </div>
              <textarea
                value={rawNumbers}
                onChange={(e) => setRawNumbers(e.target.value)}
                placeholder="Paste phone numbers here (separated by commas or new lines)...&#10;e.g.&#10;9800000001&#10;9800000002"
                className="w-full h-48 border-2 border-slate-200 rounded-2xl px-4 py-3 text-slate-700 font-medium focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Recording Name (from Issabel PBX)
              </label>
              <input
                type="text"
                value={recordingName}
                onChange={(e) => setRecordingName(e.target.value)}
                placeholder="e.g. promo_july"
                className="w-full border-2 border-slate-200 rounded-2xl px-4 py-3 text-slate-700 font-medium focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all"
              />
            </div>

            <button
              onClick={handleSend}
              disabled={isSending || parsedCount === 0 || !recordingName.trim()}
              className="w-full py-4 rounded-2xl font-black text-lg bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.98] transition-all shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
            >
              {isSending ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
              {isSending ? 'Blasting...' : `Send to ${parsedCount} Numbers`}
            </button>
          </div>
        </div>

        {/* Right Side: Instructions */}
        <div className="md:w-72 bg-slate-50 p-8">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-indigo-500" /> Instructions
          </h3>
          <ul className="space-y-4 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded bg-white border border-slate-200 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">1</span>
              <span>Open the <strong>Issabel PBX Panel</strong> (PBX &gt; System Recordings).</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded bg-white border border-slate-200 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">2</span>
              <span>Upload your 16-bit 8000Hz WAV file and name it.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded bg-white border border-slate-200 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">3</span>
              <span>Type the exact name into the <strong>Recording Name</strong> field here.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded bg-white border border-slate-200 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">4</span>
              <span>Paste your phone numbers and click send.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default VoiceBroadcastPage;

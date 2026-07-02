import React, { useState } from 'react';
import { Phone, ArrowRight, XCircle } from 'lucide-react';
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';

const FocusMode = ({ students, onExit }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const { width, height } = useWindowSize();

  if (!students || students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-3xl shadow-sm border border-slate-100 min-h-[400px]">
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-2xl font-black text-slate-800">Inbox Zero!</h2>
        <p className="text-slate-500 mb-6">No leads to focus on right now. Take a coffee break ☕</p>
        <button onClick={onExit} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl font-bold transition-colors">
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (currentIndex >= students.length) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-3xl shadow-sm border border-slate-100 min-h-[400px]">
        <Confetti width={width} height={height} recycle={false} numberOfPieces={300} />
        <div className="text-6xl mb-4">🏆</div>
        <h2 className="text-2xl font-black text-slate-800">You did it!</h2>
        <p className="text-slate-500 mb-6">You've gone through all assigned leads for this filter.</p>
        <button onClick={onExit} className="bg-emerald-500 hover:bg-emerald-600 shadow-lg shadow-emerald-200 text-white px-6 py-3 rounded-xl font-bold transition-all transform hover:scale-105">
          Return to Dashboard
        </button>
      </div>
    );
  }

  const student = students[currentIndex];
  const handleNext = () => setCurrentIndex(i => i + 1);

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] bg-slate-50/50 rounded-3xl p-6 relative overflow-hidden border border-slate-100">
      <div className="flex justify-between w-full max-w-2xl mb-4">
        <span className="text-slate-400 font-bold text-sm uppercase tracking-wider">Lead {currentIndex + 1} of {students.length}</span>
        <button onClick={onExit} className="text-slate-400 font-bold hover:text-slate-600 flex items-center gap-1 transition-colors">
          <XCircle size={16} /> Exit Focus Mode
        </button>
      </div>

      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl shadow-indigo-100/50 border border-slate-200 p-8 transform transition-all hover:-translate-y-1 relative">
        <div className="absolute top-4 right-4 bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
          {student.zone?.name || 'New'}
        </div>
        
        <div className="flex items-center gap-5 mb-8">
          <div className="w-16 h-16 rounded-full bg-indigo-600 text-white flex items-center justify-center text-2xl font-black shadow-md shadow-indigo-200">
            {student.fullName.charAt(0)}
          </div>
          <div>
            <h2 className="text-3xl font-black text-slate-800 tracking-tight">{student.fullName}</h2>
            <p className="text-slate-500 flex items-center gap-2 mt-1 font-medium">
              <Phone size={14} className="text-slate-400" /> {student.phoneNumber}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-10">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">Program Interest</p>
            <p className="font-bold text-slate-700">{student.studyProgram?.name || 'Any Program'}</p>
          </div>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">Remarks</p>
            <p className="font-medium text-slate-600 text-sm">{student.remarks || 'No remarks provided.'}</p>
          </div>
        </div>

        <div className="flex justify-between items-center gap-4 pt-2">
          <button onClick={handleNext} className="text-slate-400 font-bold flex items-center gap-2 hover:bg-slate-100 px-5 py-3 rounded-2xl transition-colors">
            Skip for now <ArrowRight size={18} />
          </button>
          
          <button className="bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-200 px-8 py-4 rounded-2xl font-black flex items-center gap-2 transform transition-all hover:scale-105 active:scale-95" 
                  onClick={() => window.open(`tel:${student.phoneNumber}`)}>
            <Phone size={22} /> Call Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default FocusMode;

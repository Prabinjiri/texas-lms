import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Users, Phone, Clock, GripVertical, MessageCircle, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';
const STAGES = [
  { key: 'New', label: 'New Lead', color: 'border-slate-300 bg-slate-50', headerColor: 'bg-slate-200 text-slate-700', dot: 'bg-slate-400' },
  { key: 'Contacted', label: 'Contacted', color: 'border-blue-200 bg-blue-50', headerColor: 'bg-blue-100 text-blue-700', dot: 'bg-blue-400' },
  { key: 'Interested', label: 'Interested', color: 'border-amber-200 bg-amber-50', headerColor: 'bg-amber-100 text-amber-700', dot: 'bg-amber-400' },
  { key: 'VisitScheduled', label: 'Visit Scheduled', color: 'border-purple-200 bg-purple-50', headerColor: 'bg-purple-100 text-purple-700', dot: 'bg-purple-400' },
  { key: 'Admitted', label: 'Admitted ✅', color: 'border-green-200 bg-green-50', headerColor: 'bg-green-100 text-green-700', dot: 'bg-green-500' },
];

const TIER_STYLE = {
  Hot: 'bg-red-100 text-red-700 border-red-200',
  Warm: 'bg-amber-100 text-amber-700 border-amber-200',
  Cold: 'bg-blue-100 text-blue-700 border-blue-200',
};
const TIER_ICON = { Hot: '🔥', Warm: '⚡', Cold: '❄️' };

const Pipeline = () => {
  const [grouped, setGrouped] = useState({});
  const [loading, setLoading] = useState(true);
  const [dragging, setDragging] = useState(null); // { studentNumber, fromStage }
  const [showConfetti, setShowConfetti] = useState(false);
  const { width, height } = useWindowSize();
  const navigate = useNavigate();

  const fetchPipeline = async () => {
    try {
      const res = await axios.get('/api/pipeline/students', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setGrouped(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPipeline(); }, []);

  const handleDragStart = (e, studentNumber, fromStage) => {
    setDragging({ studentNumber, fromStage });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = async (e, toStage) => {
    e.preventDefault();
    if (!dragging || dragging.fromStage === toStage) return;

    // Optimistic update
    const student = (grouped[dragging.fromStage] || []).find(s => s.studentNumber === dragging.studentNumber);
    if (!student) return;

    setGrouped(prev => {
      const newGrouped = { ...prev };
      newGrouped[dragging.fromStage] = (newGrouped[dragging.fromStage] || []).filter(s => s.studentNumber !== dragging.studentNumber);
      newGrouped[toStage] = [{ ...student, pipelineStage: toStage }, ...(newGrouped[toStage] || [])];
      return newGrouped;
    });
    setDragging(null);

    try {
      await axios.patch(`/api/pipeline/students/${dragging.studentNumber}/stage`, { stage: toStage }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      if (toStage === 'Admitted') {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 5000);
      }
    } catch (err) {
      fetchPipeline(); // revert on error
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="p-6 max-w-7xl mx-auto h-full flex flex-col">
      {showConfetti && <Confetti width={width} height={height} recycle={false} numberOfPieces={500} />}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">🗂️ Pipeline Board</h1>
          <p className="text-sm text-slate-500 mt-1">Drag and drop students across stages to update their progress</p>
        </div>
        <button onClick={fetchPipeline} className="text-sm text-indigo-600 font-bold bg-indigo-50 px-4 py-2 rounded-xl hover:bg-indigo-100 transition-colors">
          ↻ Refresh
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: '70vh' }}>
        {STAGES.map(stage => (
          <div
            key={stage.key}
            className={`flex-shrink-0 w-64 rounded-2xl border-2 ${stage.color} flex flex-col`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDrop(e, stage.key)}
          >
            {/* Column Header */}
            <div className={`px-4 py-3 rounded-t-xl ${stage.headerColor} flex items-center justify-between`}>
              <div className="flex items-center gap-2">
                <div className={`w-2.5 h-2.5 rounded-full ${stage.dot}`} />
                <span className="font-bold text-sm">{stage.label}</span>
              </div>
              <span className="text-xs font-black bg-white/50 px-2 py-0.5 rounded-full">
                {(grouped[stage.key] || []).length}
              </span>
            </div>

            {/* Cards */}
            <div className="flex-1 p-3 space-y-2 overflow-y-auto">
              {(grouped[stage.key] || []).map(student => (
                <div
                  key={student.studentNumber}
                  draggable
                  onDragStart={(e) => handleDragStart(e, student.studentNumber, stage.key)}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 cursor-grab active:cursor-grabbing hover:shadow-md transition-all group"
                >
                  <div className="flex items-start gap-2">
                    <GripVertical size={14} className="text-slate-300 mt-0.5 shrink-0 group-hover:text-slate-400" />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm text-slate-800 truncate">{student.fullName}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Phone size={10} /> {student.phoneNumber}
                      </div>
                      <div className="text-xs text-slate-400 mt-1 truncate">{student.studyProgram?.name}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                    {student.leadTier && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${TIER_STYLE[student.leadTier] || TIER_STYLE.Warm}`}>
                        {TIER_ICON[student.leadTier]} {student.leadTier}
                      </span>
                    )}
                    {student.nextFollowUpDate && (
                      <span className="text-[10px] text-slate-500 flex items-center gap-0.5">
                        <Clock size={9} /> {new Date(student.nextFollowUpDate).toLocaleDateString()}
                      </span>
                    )}
                    <button
                      onClick={() => navigate(`/students/edit/${student.studentNumber}`)}
                      className="ml-auto text-indigo-400 hover:text-indigo-600 transition-colors"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              ))}

              {(grouped[stage.key] || []).length === 0 && (
                <div className="text-center py-8 text-slate-300 text-xs border-2 border-dashed border-slate-200 rounded-xl">
                  Drop students here
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Pipeline;

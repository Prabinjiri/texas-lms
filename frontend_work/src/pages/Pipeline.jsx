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
  { key: 'Admitted', label: 'Admitted ✅', color: 'border-blue-200 bg-blue-50', headerColor: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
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
  const [viewModal, setViewModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const { width, height } = useWindowSize();
  const navigate = useNavigate();

  const openStudentById = async (studentNumber) => {
    try {
      const res = await axios.get(`/api/students/${studentNumber}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSelectedStudent(res.data);
      setViewModal(true);
    } catch (error) {
      console.error(error);
      alert('Unable to load student details.');
    }
  };

  const closeViewModal = () => {
    setViewModal(false);
    setSelectedStudent(null);
  };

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
      {showConfetti && (
        <Confetti width={width} height={height} recycle={false} numberOfPieces={300} />
      )}

      {/* View Student Modal */}
      {viewModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-slate-800">{selectedStudent.fullName}</h3>
                <p className="text-xs text-slate-500 mt-0.5">Student Details & Interaction History</p>
              </div>
              <button onClick={closeViewModal} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-8">
              {/* Basic Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Email</label>
                  <p className="text-sm text-slate-700 font-medium">{selectedStudent.email}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Phone</label>
                  <p className="text-sm text-slate-700 font-medium">{selectedStudent.phoneNumber}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Counselor</label>
                  <p className="text-sm text-slate-700 font-medium">{selectedStudent.councelorName || 'Not Assigned'}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Program</label>
                  <p className="text-sm text-slate-700 font-medium">{selectedStudent.studyProgram?.name || '-'}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Zone</label>
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${selectedStudent.zone?.name === 'Green' ? 'bg-green-50 border-green-200 text-green-700' :
                        selectedStudent.zone?.name === 'Yellow' ? 'bg-yellow-50 border-yellow-200 text-yellow-700' :
                          selectedStudent.zone?.name === 'Admitted' ? 'bg-blue-50 border-blue-200 text-blue-700' :
                          'bg-red-50 border-red-200 text-red-700'
                      }`}>
                      {selectedStudent.zone?.name || 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              {/* History Section */}
              <div className="space-y-6 pt-4 border-t border-slate-50">
                {/* Calls History */}
                <div>
                  <h4 className="text-sm font-bold text-indigo-600 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-indigo-500 rounded-full"></span>
                    Call History
                  </h4>
                  {selectedStudent.calls?.length > 0 ? (
                    <div className="space-y-3">
                      {selectedStudent.calls.slice().reverse().map(call => (
                        <div key={call.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-xs font-bold text-slate-700">{call.callStatus}</span>
                            <span className="text-[10px] text-slate-400">{new Date(call.callDate).toLocaleString()}</span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed italic">{call.callRemarks || 'No remarks recorded'}</p>
                        </div>
                      ))}
                    </div>
                  ) : <p className="text-xs text-slate-400 italic bg-slate-50 p-4 rounded-xl text-center">No call logs found</p>}
                </div>

                {/* Visit History */}
                <div>
                  <h4 className="text-sm font-bold text-emerald-600 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-emerald-500 rounded-full"></span>
                    Visit History
                  </h4>
                  {selectedStudent.visits?.length > 0 ? (
                    <div className="space-y-3">
                      {selectedStudent.visits.slice().reverse().map(visit => (
                        <div key={visit.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-xs font-bold text-slate-700">{visit.visitStatus}</span>
                            <span className="text-[10px] text-slate-400">{new Date(visit.visitDate).toLocaleString()}</span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed italic">{visit.visitRemarks || 'No notes recorded'}</p>
                        </div>
                      ))}
                    </div>
                  ) : <p className="text-xs text-slate-400 italic bg-slate-50 p-4 rounded-xl text-center">No visit records found</p>}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button onClick={closeViewModal} className="px-6 py-2 bg-slate-800 text-white text-xs font-bold rounded-lg hover:bg-slate-700 transition shadow-lg">
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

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
                  onClick={() => openStudentById(student.studentNumber)}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 cursor-pointer hover:shadow-md transition-all group"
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
                    <div className="flex items-center gap-2">
                      {student.leadTier && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${TIER_STYLE[student.leadTier] || TIER_STYLE.Warm}`}>
                          {TIER_ICON[student.leadTier]} {student.leadTier}
                        </span>
                      )}
                      
                      {student.zone && (
                        <div 
                          className="w-2.5 h-2.5 rounded-full shadow-sm" 
                          style={{ backgroundColor: student.zone.name === 'Green' ? '#10b981' : student.zone.name === 'Yellow' ? '#f59e0b' : student.zone.name === 'Red' ? '#ef4444' : student.zone.name === 'Admitted' ? '#3b82f6' : '#94a3b8' }} 
                          title={`${student.zone.name} Zone`}
                        />
                      )}
                      
                      {student._count !== undefined && (
                        <span className="text-[10px] text-slate-500 font-medium bg-slate-100 px-1.5 py-0.5 rounded-md flex items-center gap-1" title="Calls Logged">
                          <Phone size={8} /> {student._count.calls}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {student.nextFollowUpDate && (
                        <span className={`text-[10px] flex items-center gap-0.5 ${
                          new Date(student.nextFollowUpDate).setHours(0,0,0,0) < new Date().setHours(0,0,0,0) && stage.key !== 'Admitted'
                            ? 'bg-red-50 text-red-600 font-bold border border-red-200 px-1.5 py-0.5 rounded'
                            : 'text-slate-500'
                        }`}>
                          <Clock size={9} /> {new Date(student.nextFollowUpDate).toLocaleDateString()}
                        </span>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); navigate(`/students/edit/${student.studentNumber}`); }}
                        className="ml-auto text-indigo-400 hover:text-indigo-600 transition-colors"
                        title="Edit Student"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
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

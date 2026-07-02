import re
import sys

with open('/Users/prabin/Desktop/leads/deployment-ready/frontend 10.49.28 AM/src/pages/Students.jsx', 'r') as f:
    content = f.read()

# We need to find the table container block.
# Starts at: <div className="bg-white rounded-2xl shadow-sm border border-indigo-50 overflow-hidden">
# Ends at: {/* Assign Modal */}
start_marker = '<div className="bg-white rounded-2xl shadow-sm border border-indigo-50 overflow-hidden">'
end_marker = '{/* Assign Modal */}'

start_idx = content.find(start_marker)
end_idx = content.find(end_marker, start_idx)

if start_idx == -1 or end_idx == -1:
    print("Could not find markers")
    sys.exit(1)

new_jsx = """      {/* CSS Grid Layout Mirroring Dashboard */}
      <div className="bg-white rounded-2xl shadow-sm border border-indigo-50 overflow-hidden">
        {/* Header */}
        <div className="hidden lg:grid grid-cols-14 gap-2 px-6 py-3 bg-indigo-50/70 border-b border-indigo-50 text-[10px] font-black uppercase tracking-widest text-indigo-900/60" style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}>
          <div className="col-span-3">Student Info</div>
          <div className="col-span-2">Status & Activity</div>
          <div className="col-span-2">Scheduling</div>
          <div className="col-span-1 text-center">Comm</div>
          <div className="col-span-3">Notes & Logs</div>
          <div className="col-span-2 text-center flex items-center justify-center gap-1"><Brain className="w-3 h-3 text-violet-500" /><span>AI Sentiment</span></div>
          <div className="col-span-1 text-right">Action</div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-slate-100 bg-white">
          {students.length === 0 ? (
            <div className="px-6 py-12 text-center text-slate-400 text-sm italic">No students match the current filter.</div>
          ) : students.map((student, index) => {
            const isSelected = selectedStudents.includes(student.studentNumber);
            return (
              <div key={student.studentNumber} className={`grid grid-cols-1 lg:grid-cols-14 gap-2 px-6 py-3 transition-all items-center hover:bg-indigo-50/30 ${isSelected ? 'bg-indigo-50/50' : ''}`} style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}>
                
                {/* Student Info */}
                <div className="col-span-3 flex gap-3 items-start">
                  {showBulkActions && (
                    <div className="pt-0.5">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                        checked={isSelected}
                        onChange={() => handleSelectStudent(student.studentNumber)}
                      />
                    </div>
                  )}
                  <div>
                    <p className="font-bold text-slate-800 text-sm leading-tight hover:text-indigo-600 transition-colors cursor-pointer" onClick={() => openViewModal(student)}>{student.fullName}</p>
                    <p className="text-[10px] text-slate-400 truncate max-w-full font-medium">{student.email}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Phone size={10} className="text-slate-400" /> {student.phoneNumber}</p>
                    {student.studyProgram?.name && <span className="inline-block mt-1 text-[9px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100/30 px-2 py-0.5 rounded">{student.studyProgram.name}</span>}
                  </div>
                </div>

                {/* Status & Activity */}
                <div className="col-span-2 space-y-1 pr-4">
                  {canEdit ? (
                    <select
                      value={student.zoneId || ''}
                      onChange={e => handleZoneChange(student.studentNumber, parseInt(e.target.value))}
                      className={`w-full text-[11px] font-bold rounded-lg px-2 py-1 border transition-all focus:outline-none focus:ring-1 ${
                        student.zone?.name === 'Green' ? 'bg-green-50 border-green-200 text-green-700 focus:ring-green-300' :
                        student.zone?.name === 'Yellow' ? 'bg-yellow-50 border-yellow-200 text-yellow-700 focus:ring-yellow-300' :
                        student.zone?.name === 'Red' ? 'bg-red-50 border-red-200 text-red-700 focus:ring-red-300' :
                        'bg-slate-50 border-slate-200 text-slate-600 focus:ring-slate-300'
                      }`}
                    >
                      <option value="">No Zone</option>
                      {allZones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                    </select>
                  ) : (
                    <span className={`block w-fit px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      student.zone?.name === 'Green' ? 'bg-green-50 text-green-700 border border-green-200' :
                      student.zone?.name === 'Yellow' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
                      student.zone?.name === 'Red' ? 'bg-red-50 text-red-700 border border-red-200' :
                      'bg-slate-50 text-slate-600 border border-slate-200'
                    }`}>
                      {student.zone?.name || 'No Zone'}
                    </span>
                  )}
                  <div className="text-[9px] font-bold text-slate-500 bg-slate-50 border border-slate-200/60 rounded-md px-1.5 py-0.5 flex items-center gap-1 w-fit mt-1">
                    <Phone size={8} className="text-slate-400" /> Calls: {student.calls?.length || 0}
                  </div>
                </div>

                {/* Scheduling */}
                <div className="col-span-2 space-y-1.5 pr-2">
                  <div className="flex flex-col">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Follow-up</span>
                    {canEdit ? (
                      <input type="date" className="text-[10px] border border-slate-200 rounded-lg px-1.5 py-1 focus:ring-1 focus:ring-indigo-400 focus:outline-none bg-slate-50 hover:bg-slate-100 focus:bg-white transition-all text-slate-800"
                        value={student.nextFollowUpDate ? getKathmanduDateString(student.nextFollowUpDate) : ''}
                        onChange={e => handleNextFollowUpDateChange(student.studentNumber, e.target.value)} />
                    ) : (
                      <span className="text-[10px] text-slate-700 font-medium">{student.nextFollowUpDate ? new Date(student.nextFollowUpDate).toLocaleDateString() : '-'}</span>
                    )}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Visit Date</span>
                    {canEdit ? (
                      <input type="date" className="text-[10px] border border-slate-200 rounded-lg px-1.5 py-1 focus:ring-1 focus:ring-indigo-400 focus:outline-none bg-slate-50 hover:bg-slate-100 focus:bg-white transition-all text-slate-800"
                        value={plannedVisitDates[student.studentNumber] || (student.plannedVisitDate ? getKathmanduDateString(student.plannedVisitDate) : '')}
                        onChange={e => {
                          setPlannedVisitDates(prev => ({ ...prev, [student.studentNumber]: e.target.value }));
                          handleSavePlannedVisit(student.studentNumber, e.target.value);
                        }} />
                    ) : (
                      <span className="text-[10px] text-slate-700 font-medium">{student.plannedVisitDate ? new Date(student.plannedVisitDate).toLocaleDateString() : '-'}</span>
                    )}
                  </div>
                </div>

                {/* Communication */}
                <div className="col-span-1 grid grid-cols-2 gap-1 max-w-[60px] mx-auto">
                  <button onClick={() => handleDialerCall(student)} className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center hover:bg-emerald-100 hover:scale-105 active:scale-95 transition-all" title="Call">
                    <Phone size={10} className="text-emerald-600" />
                  </button>
                  <button onClick={() => openWhatsAppModal(student)} className="w-7 h-7 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center hover:bg-green-100 hover:scale-105 active:scale-95 transition-all" title="WhatsApp">
                    <MessageSquare size={10} className="text-green-600" />
                  </button>
                  <button onClick={() => openViberModal(student)} className="w-7 h-7 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-center hover:bg-purple-100 hover:scale-105 active:scale-95 transition-all" title="Viber">
                    <MessageSquare size={10} className="text-purple-600" />
                  </button>
                  <button onClick={() => setEmailModalStudent(student)} className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center hover:bg-amber-100 hover:scale-105 active:scale-95 transition-all" title="Email">
                    <Mail size={10} className="text-amber-600" />
                  </button>
                </div>

                {/* Notes & Logs */}
                <div className="col-span-3 space-y-1.5 pr-4">
                  <p className="text-[10px] text-slate-400 italic truncate max-w-full leading-none mt-1">
                    {student.calls?.length > 0 ? `Last: ${student.calls[student.calls.length - 1].callRemarks || student.calls[student.calls.length - 1].callStatus}` : 'No previous notes'}
                  </p>
                  {canEdit && (
                    <>
                      <input
                        type="text"
                        placeholder="Quick note..."
                        className="w-full text-[11px] border border-slate-200 rounded-lg px-2 py-1 focus:ring-1 focus:ring-indigo-400 focus:outline-none bg-slate-50 hover:bg-slate-100 focus:bg-white transition-all"
                        value={inlineCallNotes[student.studentNumber] || ''}
                        onChange={e => setInlineCallNotes(prev => ({ ...prev, [student.studentNumber]: e.target.value }))}
                      />
                      <div className="flex gap-1">
                        <select
                          className="text-[10px] border border-slate-200 rounded-lg px-1 py-1 bg-white text-slate-700 font-bold focus:outline-none focus:border-indigo-400"
                          value={inlineCallStatus[student.studentNumber] || (student.calls && student.calls.length > 0 ? student.calls[student.calls.length - 1].callStatus : 'Uncalled')}
                          onChange={e => handleInlineCallStatusChange(student.studentNumber, e.target.value)}
                        >
                          {(!student.calls || student.calls.length === 0) && (
                            <option value="Uncalled">🆕 Uncalled</option>
                          )}
                          <option value="Call Received">📞 Received</option>
                          <option value="Call Not Received">🚫 Not Received</option>
                          <option value="No Answer">🔇 No Answer</option>
                          <option value="Busy">⏳ Busy</option>
                        </select>
                        <button onClick={() => handleInlineCallLog(student.studentNumber)}
                          className="flex-1 text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-lg px-2 py-1 transition-all shadow-sm shadow-orange-100 whitespace-nowrap">
                          Log Call
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* AI Sentiment */}
                {(() => {
                  const calls = student.calls || [];
                  const sentimentCalls = calls.filter(c => c.sentimentLabel);
                  const posCount = sentimentCalls.filter(c => c.sentimentLabel === 'positive').length;
                  const neuCount = sentimentCalls.filter(c => c.sentimentLabel === 'neutral').length;
                  const negCount = sentimentCalls.filter(c => c.sentimentLabel === 'negative').length;
                  const totalSent = sentimentCalls.length;
                  const avgScore = totalSent > 0 ? Math.round((posCount * 100 + neuCount * 50 + negCount * 10) / totalSent) : null;
                  const dominantSent = posCount >= neuCount && posCount >= negCount ? 'positive' : negCount >= posCount && negCount >= neuCount ? 'negative' : 'neutral';
                  const sentConfig = {
                    positive: { emoji: '😊', label: 'Positive', color: 'emerald', bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', glow: 'shadow-emerald-100' },
                    neutral: { emoji: '😐', label: 'Neutral', color: 'amber', bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', glow: 'shadow-amber-100' },
                    negative: { emoji: '😟', label: 'Negative', color: 'rose', bg: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-700', glow: 'shadow-rose-100' }
                  };
                  const cfg = sentConfig[dominantSent];
                  const lastCallSent = calls.length > 0 ? calls[calls.length - 1]?.sentimentLabel : null;
                  const lastCfg = lastCallSent ? sentConfig[lastCallSent] : null;
                  return (
                    <div className="col-span-2 flex justify-center">
                      {totalSent === 0 ? (
                        <div className="flex flex-col items-center justify-center text-slate-300">
                          <Brain className="w-5 h-5 mb-0.5" />
                          <span className="text-[9px] font-bold">N/A</span>
                        </div>
                      ) : (
                        <div className={`flex items-center gap-2 ${cfg.bg} border ${cfg.border} rounded-xl px-2.5 py-1.5 shadow-sm transition-all hover:shadow-md cursor-help`} title={`Score: ${avgScore} | Pos: ${posCount}, Neu: ${neuCount}, Neg: ${negCount}`}>
                          <div className="flex flex-col items-center justify-center border-r border-black/5 pr-2">
                            <span className="text-xl leading-none drop-shadow-sm">{cfg.emoji}</span>
                            <span className={`text-[9px] font-black ${cfg.text} mt-0.5 uppercase`}>{cfg.label}</span>
                          </div>
                          <div className="flex flex-col items-center pl-0.5">
                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Last</span>
                            <span className="text-sm leading-none drop-shadow-sm">{lastCfg ? lastCfg.emoji : cfg.emoji}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Action */}
                <div className="col-span-1 flex flex-col gap-1 items-end justify-center">
                  {filter === 'deleted' ? (
                    <>
                      <button onClick={() => handleRestore(student.studentNumber)} className="w-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-1 rounded-lg hover:bg-emerald-500 hover:text-white transition-colors">
                        Restore
                      </button>
                      {user?.role === 'Admin' && (
                        <button onClick={() => handlePermanentDelete(student.studentNumber)} className="w-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200 px-2 py-1 rounded-lg hover:bg-rose-500 hover:text-white transition-colors">
                          Delete
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button onClick={() => openViewModal(student)} className="w-full text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-200 px-2 py-1 rounded-lg hover:bg-blue-500 hover:text-white transition-colors text-center">
                        View
                      </button>
                      {canEdit && (
                        <button onClick={() => navigate(`/students/edit/${student.studentNumber}`)} className="w-full text-[10px] font-bold bg-orange-50 text-orange-600 border border-orange-200 px-2 py-1 rounded-lg hover:bg-orange-500 hover:text-white transition-colors text-center">
                          Edit
                        </button>
                      )}
                      {canEdit && user?.role === 'Admin' && filter !== 'all' && (
                        <button onClick={() => handleDelete(student.studentNumber)} className="w-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200 px-2 py-1 rounded-lg hover:bg-rose-500 hover:text-white transition-colors text-center mt-1">
                          Delete
                        </button>
                      )}
                    </>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      </div>
      \n"""

new_content = content[:start_idx] + new_jsx + content[end_idx:]

with open('/Users/prabin/Desktop/leads/deployment-ready/frontend 10.49.28 AM/src/pages/Students.jsx', 'w') as f:
    f.write(new_content)

print("Patch applied successfully.")

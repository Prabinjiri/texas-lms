import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { Lock, Send, CheckCircle, AlertCircle, UserCheck, PhoneCall } from 'lucide-react';

// --- Reassign Request Modal ---
const ReassignModal = ({ type, studentName, currentValue, onClose, onSubmit, loading }) => {
  const [reason, setReason] = useState('');
  const label = type === 'counselor' ? 'Counselor' : 'Call Center';
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center">
            <Send size={18} className="text-amber-600" />
          </div>
          <div>
            <h3 className="font-black text-slate-800 text-base">Request {label} Reassignment</h3>
            <p className="text-xs text-slate-500">This will notify the admin to approve</p>
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-3 mb-4 border border-slate-100">
          <p className="text-xs text-slate-500 font-medium">Student: <strong className="text-slate-700">{studentName}</strong></p>
          <p className="text-xs text-slate-500 font-medium mt-1">Current {label}: <strong className="text-rose-600">{currentValue || 'Not assigned'}</strong></p>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-bold text-slate-700 mb-1.5">Reason for reassignment <span className="text-rose-500">*</span></label>
          <textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder={`Why does this lead need a different ${label.toLowerCase()}?`}
            rows={3}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
          />
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 text-sm transition">
            Cancel
          </button>
          <button
            onClick={() => onSubmit(reason)}
            disabled={!reason.trim() || loading}
            className="flex-[2] px-4 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition flex items-center justify-center gap-2"
          >
            {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Send size={14} />}
            Send Request to Admin
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Locked Assignment Field ---
const LockedField = ({ label, value, icon: Icon, iconColor, onRequest, canRequest }) => (
  <div>
    <label className="block text-gray-700 text-sm font-bold mb-2">{label}</label>
    <div className="w-full px-3 py-2.5 border border-slate-200 rounded-lg bg-slate-50 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <Icon size={14} className={iconColor} />
        <span className="text-sm font-semibold text-slate-700 truncate">{value || <span className="text-slate-400 italic font-normal">Not assigned</span>}</span>
      </div>
      <Lock size={12} className="text-slate-300 flex-shrink-0" />
    </div>
    {canRequest && (
      <button
        type="button"
        onClick={onRequest}
        className="mt-1.5 flex items-center gap-1.5 text-[11px] font-bold text-amber-600 hover:text-amber-700 transition-colors"
      >
        <Send size={10} />
        Request reassignment from admin
      </button>
    )}
  </div>
);

function EditStudent() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [originalData, setOriginalData] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const [formData, setFormData] = useState({
    fullName: '', email: '', phoneNumber: '', parentsName: '', parentsNumber: '',
    councelorName: '', feeDealt: '', remarks: '', studyProgramId: '',
    zoneId: '', intakeId: '', source: '', agentSourceDetails: '',
    assignedCallCenter: '', address: '', previousSchool: '', location: '', isAdmitted: false,
  });

  const [callCenterAgents, setCallCenterAgents] = useState([]);
  const [counselors, setCounselors] = useState([]);
  const [agents, setAgents] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [zones, setZones] = useState([]);
  const [intakes, setIntakes] = useState([]);

  // Reassign modal state
  const [reassignModal, setReassignModal] = useState(null); // 'counselor' | 'callcenter' | null
  const [reassignLoading, setReassignLoading] = useState(false);

  const userRole = user?.role?.trim();
  const isAdmin = userRole === 'Admin';

  useEffect(() => {
    const rawUser = localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      setUser(parsed);
      const r = parsed.role?.trim();
      if (r === 'CallCenter') { navigate('/students'); return; }
    }

    const fetchData = async () => {
      try {
        const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };
        const [programsRes, zonesRes, intakesRes, usersRes, studentRes] = await Promise.all([
          axios.get('/api/programs', { headers }),
          axios.get('/api/zones', { headers }),
          axios.get('/api/intakes', { headers }),
          axios.get('/api/users', { headers }),
          axios.get(`/api/students/${id}`, { headers })
        ]);
        setPrograms(programsRes.data);
        setZones(zonesRes.data);
        setIntakes(intakesRes.data);
        setCallCenterAgents(usersRes.data.filter(u => {
          const r = u.role?.trim();
          return r === 'CallCenter' || r === 'Call Center' || r === 'Call Center Supervisor';
        }));
        setAgents(usersRes.data.filter(u => u.role?.trim() === 'Agent'));
        setCounselors(usersRes.data.filter(u => {
          const r = (u.role || '').trim().toLowerCase();
          return r !== 'agent' && r !== 'callcenter' && r !== 'call center' && r !== 'call center supervisor';
        }));
        const student = studentRes.data;
        setOriginalData(student);
        setFormData({
          fullName: student.fullName || '', email: student.email || '',
          phoneNumber: student.phoneNumber || '', parentsName: student.parentsName || '',
          parentsNumber: student.parentsNumber || '', councelorName: student.councelorName || '',
          feeDealt: student.feeDealt || '', remarks: student.remarks || '',
          studyProgramId: student.studyProgramId || '', zoneId: student.zoneId || '',
          intakeId: student.intakeId || '', source: student.source || '',
          agentSourceDetails: student.agentSourceDetails || '',
          assignedCallCenter: student.assignedCallCenter || '', address: student.address || '',
          previousSchool: student.previousSchool || '', location: student.location || '',
          isAdmitted: student.isAdmitted || false,
        });
      } catch (err) {
        console.error('Failed to load data', err);
        alert('Failed to load student data');
      }
    };
    fetchData();
  }, [id]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  useEffect(() => {
    if (formData.source && formData.source !== 'Agent' && formData.source !== 'Staff Referral' && formData.source !== 'Other') {
      setFormData(prev => ({ ...prev, agentSourceDetails: '' }));
    }
  }, [formData.source]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);

    if (formData.source === 'Other') {
      const trimmedDetails = formData.agentSourceDetails?.trim().toLowerCase();
      const matchesCounselor = counselors.some(c => c.fullName.trim().toLowerCase() === trimmedDetails);
      const matchesCallCenter = callCenterAgents.some(a => a.fullName.trim().toLowerCase() === trimmedDetails);
      const matchesAgent = agents.some(a => a.fullName.trim().toLowerCase() === trimmedDetails);

      if (matchesAgent) {
        setSubmitError("This name matches a registered Agent. Please select 'Agent' as the Source instead of typing it under 'Specify Other Source'.");
        return;
      }
      if (matchesCounselor || matchesCallCenter) {
        setSubmitError("This name matches a registered staff member. Please select 'Staff Referral' as the Source instead of typing it under 'Specify Other Source'.");
        return;
      }
    }

    try {
      await axios.post(`/api/students/${id}?_method=PUT`, formData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      navigate('/students');
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.details || err.message;
      setSubmitError(message);
    }
  };

  const handleReassignRequest = async (reason) => {
    setReassignLoading(true);
    try {
      const res = await axios.post(`/api/students/${id}/reassign-request`, {
        type: reassignModal,
        reason
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSuccessMsg(res.data.message);
      setReassignModal(null);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to send request');
    } finally {
      setReassignLoading(false);
    }
  };

  // Field editability logic
  const isEditable = (fieldName) => {
    if (!userRole) return false;
    if (isAdmin) return true;
    const allowedRoles = ['Counselor', 'ProgramHead', 'DepartmentHead', 'HOD', 'Counsellor'];
    if (allowedRoles.includes(userRole)) {
      const originalValue = originalData?.[fieldName];
      return !originalValue || originalValue === '' || originalValue === 0;
    }
    return false;
  };

  const counselorAssigned = !!(originalData?.councelorName);
  const callCenterAssigned = !!(originalData?.assignedCallCenter);
  // Whether current user CAN request (non-admin, field is locked)
  const canRequestCounselor = !isAdmin && counselorAssigned;
  const canRequestCallCenter = !isAdmin && callCenterAssigned;

  return (
    <div className="p-8 font-sans bg-white min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Edit Student</h1>
        <button onClick={() => navigate('/students')} className="text-gray-600 hover:text-gray-900 border border-gray-300 px-4 py-2 rounded">
          Back to List
        </button>
      </div>

      {/* Success toast */}
      {successMsg && (
        <div className="mb-4 p-4 bg-emerald-50 border-l-4 border-emerald-500 text-emerald-700 rounded flex items-center gap-3">
          <CheckCircle size={18} />
          <p className="text-sm font-semibold">{successMsg}</p>
        </div>
      )}

      {submitError && (
        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded flex items-start gap-3">
          <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="font-bold text-sm">Update Error</h3>
            <p className="text-sm mt-1">{submitError}</p>
          </div>
        </div>
      )}

      <div className="bg-white shadow-md rounded-lg p-8 border border-gray-200">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Full Name *</label>
            <input type="text" name="fullName" value={formData.fullName} required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Email Address *</label>
            <input type="email" name="email" value={formData.email} required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Phone Number *</label>
            <input type="text" name="phoneNumber" value={formData.phoneNumber} required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Parents Name</label>
            <input type="text" name="parentsName" value={formData.parentsName} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Parents Phone Number</label>
            <input type="text" name="parentsNumber" value={formData.parentsNumber} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          {/* ── COUNSELOR FIELD ── */}
          {counselorAssigned && !isAdmin ? (
            <LockedField
              label="Counselor Name"
              value={originalData?.councelorName}
              icon={UserCheck}
              iconColor="text-indigo-500"
              onRequest={() => setReassignModal('counselor')}
              canRequest={true}
            />
          ) : (
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Counselor Name</label>
              <select name="councelorName" value={formData.councelorName}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                onChange={handleChange}>
                <option value="">Select Counselor</option>
                {counselors.map(c => <option key={c.id} value={c.fullName}>{c.fullName}</option>)}
              </select>
              {!counselorAssigned && !isAdmin && (
                <p className="text-[10px] text-emerald-600 font-bold mt-1 flex items-center gap-1">
                  <CheckCircle size={9} /> You can assign a counselor since none is set yet
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Study Program</label>
            <select name="studyProgramId" value={formData.studyProgramId} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange}>
              <option value="">Select Program</option>
              {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Intake</label>
            <select name="intakeId" value={formData.intakeId} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange}>
              <option value="">Select Intake</option>
              {intakes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Zone mapping</label>
            <select name="zoneId" value={formData.zoneId} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange}>
              <option value="">Select Zone</option>
              {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Source</label>
            <select name="source" value={formData.source} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange}>
              <option value="">Select Source</option>
              <option value="Agent">Agent</option>
              <option value="College Visit">College Visit</option>
              <option value="Website">Website</option>
              <option value="Organic">Organic</option>
              <option value="Student">Student</option>
              <option value="Staff Referral">Staff Referral</option>
              <option value="Program">Program</option>
              <option value="Training">Training</option>
              <option value="Facebook">Facebook</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {formData.source === 'Other' && (
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Specify Other Source</label>
              <input type="text" name="agentSourceDetails" value={formData.agentSourceDetails} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
            </div>
          )}

          {formData.source === 'Agent' && (
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Agent Details</label>
              <select name="agentSourceDetails" value={formData.agentSourceDetails}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white disabled:bg-gray-100"
                onChange={handleChange} disabled={!isEditable('agentSourceDetails')}>
                <option value="">Select Agent</option>
                {agents.map(a => <option key={a.id} value={a.fullName}>{a.fullName}</option>)}
              </select>
            </div>
          )}

          {formData.source === 'Staff Referral' && (
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Referrer Staff Details</label>
              <select name="agentSourceDetails" value={formData.agentSourceDetails}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white disabled:bg-gray-100"
                onChange={handleChange} disabled={!isEditable('agentSourceDetails')}>
                <option value="">Select Staff Member</option>
                {counselors.concat(callCenterAgents).map(u => <option key={u.id} value={u.fullName}>{u.fullName}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Fee Dealt (Rs)</label>
            <input type="number" name="feeDealt" value={formData.feeDealt}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 font-bold text-blue-600"
              onChange={handleChange} disabled={!isEditable('feeDealt')} />
            {!isEditable('feeDealt') && !isAdmin && <p className="text-[10px] text-gray-400 mt-1 italic">Once set, fees can only be modified by administrators.</p>}
          </div>

          {/* ── CALL CENTER FIELD ── */}
          {callCenterAssigned && !isAdmin ? (
            <LockedField
              label="Assigned To (Call Center)"
              value={originalData?.assignedCallCenter}
              icon={PhoneCall}
              iconColor="text-emerald-500"
              onRequest={() => setReassignModal('callcenter')}
              canRequest={true}
            />
          ) : (
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Assigned To (Call Center)</label>
              <select name="assignedCallCenter" value={formData.assignedCallCenter}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                onChange={handleChange}>
                <option value="">Select Call Center Staff</option>
                {callCenterAgents.map(a => <option key={a.id} value={a.fullName}>{a.fullName} ({a.assignedCount || 0})</option>)}
              </select>
              {!callCenterAssigned && !isAdmin && (
                <p className="text-[10px] text-emerald-600 font-bold mt-1 flex items-center gap-1">
                  <CheckCircle size={9} /> You can assign a caller since none is set yet
                </p>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 py-3 border border-gray-200 rounded-lg bg-gray-50 px-4">
            <input id="isAdmitted" type="checkbox" name="isAdmitted" checked={formData.isAdmitted}
              onChange={(e) => setFormData(prev => ({ ...prev, isAdmitted: e.target.checked }))}
              className="h-4 w-4 text-purple-600 border-gray-300 rounded" />
            <label htmlFor="isAdmitted" className="text-gray-700 text-sm font-medium">Mark as Admitted</label>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Student Address</label>
            <input type="text" name="address" value={formData.address} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Location (Campus)</label>
            <select name="location" value={formData.location} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange}>
              <option value="">Select Location</option>
              <option value="TCMIT">TCMIT</option>
              <option value="TIC">TIC</option>
              <option value="SOBM">SOBM</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-gray-700 text-sm font-bold mb-2">Remarks</label>
            <textarea name="remarks" value={formData.remarks} rows="3" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div className="md:col-span-2 mt-4 text-right">
            <button type="submit" className="bg-pink-500 text-white font-bold py-3 px-8 rounded hover:bg-pink-600 transition shadow">
              Update Student Record
            </button>
          </div>
        </form>
      </div>

      {/* Reassign Modal */}
      {reassignModal && (
        <ReassignModal
          type={reassignModal}
          studentName={originalData?.fullName}
          currentValue={reassignModal === 'counselor' ? originalData?.councelorName : originalData?.assignedCallCenter}
          onClose={() => setReassignModal(null)}
          onSubmit={handleReassignRequest}
          loading={reassignLoading}
        />
      )}
    </div>
  );
}

export default EditStudent;

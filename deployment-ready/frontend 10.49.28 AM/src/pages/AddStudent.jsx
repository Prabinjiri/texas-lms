import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
import BulkUploadModal from '../components/BulkUploadModal';

function AddStudent() {
  const navigate = useNavigate();
  const [ user, setUser ] = useState(null);
  const [ submitError, setSubmitError ] = useState(null);
  const [ isBulkModalOpen, setIsBulkModalOpen ] = useState(false);
  const [ formData, setFormData ] = useState( {
    fullName: '',
    email: '',
    phoneNumber: '',
    parentsName: '',
    parentsNumber: '',
    councelorName: '',
    feeDealt: '',
    remarks: '',
    studyProgramId: '',
    zoneId: '',
    intakeId: '',
    source: '',
    agentSourceDetails: '',
    assignedCallCenter: '',
    address: '',
    previousSchool: '',
    location: '',

  } );

  const [ agentSelection, setAgentSelection ] = useState( '' );
  const [ callCenterAgents, setCallCenterAgents ] = useState( [] );
  const [ counselors, setCounselors ] = useState( [] );
  const [ agents, setAgents ] = useState( [] );

  const [ programs, setPrograms ] = useState( [] );
  const [ zones, setZones ] = useState( [] );
  const [ intakes, setIntakes ] = useState( [] );

  useEffect( () => {
    const rawUser = localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      setUser(parsed);
      if (parsed.role === 'CallCenter') {
        navigate('/students');
        return;
      }
      if (parsed.role === 'Counselor' || parsed.role === 'Counsellor') {
        setFormData(prev => ({ ...prev, councelorName: parsed.fullName }));
      }
    }

    const fetchData = async () => {
      try {
        const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };
        const [ programsRes, zonesRes, intakesRes, usersRes ] = await Promise.all( [
          axios.get( '/api/programs', { headers } ),
          axios.get( '/api/zones', { headers } ),
          axios.get( '/api/intakes', { headers } ),
          axios.get( '/api/users', { headers } )
        ] );
        setPrograms( programsRes.data );
        setZones( zonesRes.data );
        setIntakes( intakesRes.data );
        setCallCenterAgents( usersRes.data.filter( u => {
           const r = u.role?.trim();
           return r === 'CallCenter' || r === 'Call Center' || r === 'Call Center Supervisor';
        } ) );
        setCounselors( usersRes.data.filter( u => {
           const r = (u.role || "").trim().toLowerCase();
           return r !== 'agent' && r !== 'callcenter' && r !== 'call center' && r !== 'call center supervisor';
        } ) );
        setAgents( usersRes.data.filter( u => u.role?.trim() === 'Agent' ) );
      } catch ( err ) {
        console.error( 'Failed to load master dropdown data', err );
      }
    };
    fetchData();
  }, [] );

  useEffect( () => {
    if (formData.source !== 'Agent' && formData.source !== 'Staff Referral' && formData.source !== 'Other') {
      setAgentSelection('');
      setFormData(prev => ({ ...prev, agentSourceDetails: '' }));
    }
  }, [formData.source]);

  const handleChange = ( e ) => {
    setFormData( { ...formData, [ e.target.name ]: e.target.value } );
  };

  const handleSubmit = async ( e ) => {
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
      const payload = {
        ...formData,
        councelorName: (user?.role === 'Counselor' || user?.role === 'Counsellor') ? user.fullName : formData.councelorName,

      };
      await axios.post( '/api/students', payload, {
        headers: { Authorization: `Bearer ${localStorage.getItem( 'token' )}` }
      } );
      navigate( (user?.role === 'Counselor' || user?.role === 'Counsellor') ? '/students?filter=visited' : '/students' );
    } catch ( err ) {
      console.error( err );
      const message = err.response?.data?.error || err.response?.data?.details || err.message;
      setSubmitError( message );
    }
  };

  return (
    <div className="p-8 font-sans bg-white min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Add New Student</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsBulkModalOpen(true)} className="flex items-center gap-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 px-4 py-2 rounded font-bold transition-colors">
            <Upload className="w-4 h-4" /> Bulk Upload
          </button>
          <button onClick={() => navigate( '/students' )} className="text-gray-600 hover:text-gray-900 border border-gray-300 px-4 py-2 rounded">
            Back to List
          </button>
        </div>
      </div>

      <BulkUploadModal 
        isOpen={isBulkModalOpen} 
        onClose={() => setIsBulkModalOpen(false)} 
        onUploadSuccess={() => {
          setIsBulkModalOpen(false);
          navigate('/students');
        }} 
      />

      <div className="bg-white shadow-md rounded-lg p-8 border border-gray-200">
        {submitError && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded shadow-sm flex items-start gap-3">
             <span className="text-xl">⚠️</span>
             <div>
                <h3 className="font-bold text-sm">Submission Error</h3>
                <p className="text-sm mt-1">{submitError}</p>
             </div>
          </div>
        )}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Full Name *</label>
            <input type="text" name="fullName" required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Email Address *</label>
            <input type="email" name="email" required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Phone Number *</label>
            <input type="text" name="phoneNumber" required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Parents Name</label>
            <input type="text" name="parentsName" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Parents Phone Number</label>
            <input type="text" name="parentsNumber" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Counselor Name</label>
            <select name="councelorName" value={formData.councelorName} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange} disabled={user?.role === 'Counselor' || user?.role === 'Counsellor'}>
              <option value="">Select Counselor</option>
              {counselors.map( c => <option key={c.id} value={c.fullName}>{c.fullName}</option> )}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Study Program</label>
            <select name="studyProgramId" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange}>
              <option value="">Select Program</option>
              {programs.map( p => <option key={p.id} value={p.id}>{p.name}</option> )}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Intake</label>
            <select name="intakeId" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange}>
              <option value="">Select Intake</option>
              {intakes.map( i => <option key={i.id} value={i.id}>{i.name}</option> )}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Zone mapping</label>
            <select name="zoneId" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange}>
              <option value="">Select Zone</option>
              {zones.map( z => <option key={z.id} value={z.id}>{z.name}</option> )}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Source</label>
            <select name="source" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange}>
              <option value="">Select Source</option>
              <option value="Agent">Agent</option>
              <option value="College Visit">College Visit</option>
              <option value="Website">Website</option>
              <option value="Organic">Organic</option>
              <option value="Student">Student</option>
              <option value="Staff Referral">Staff Referral</option>
              <option value="Program">Program</option>
              <option value="Training">Training</option>
              <option value="Other">Other</option>
            </select>
          </div>

           {formData.source === 'Other' && (
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Specify Other Source</label>
              <input type="text" name="agentSourceDetails" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
            </div>
          )}

          {formData.source === 'Agent' && (
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Agent Details</label>
              <select name="agentSourceDetails" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" value={formData.agentSourceDetails} onChange={handleChange}>
                <option value="">Select Agent</option>
                {agents.map( a => <option key={a.id} value={a.fullName}>{a.fullName}</option> )}
              </select>
            </div>
          )}

          {formData.source === 'Staff Referral' && (
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Referrer Staff Details</label>
              <select name="agentSourceDetails" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" value={formData.agentSourceDetails} onChange={handleChange}>
                <option value="">Select Staff Member</option>
                {counselors.concat(callCenterAgents).map( u => <option key={u.id} value={u.fullName}>{u.fullName}</option> )}
              </select>
            </div>
          )}

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Fee Dealt (Rs)</label>
            <input type="number" name="feeDealt" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Assigned To (Call Center)</label>
            <select name="assignedCallCenter" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" onChange={handleChange}>
              <option value="">Select Call Center Staff</option>
              {callCenterAgents.map( a => <option key={a.id} value={a.fullName}>{a.fullName} ({a.assignedCount || 0})</option> )}
            </select>
          </div>



          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Student Address</label>
            <input type="text" name="address" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange} />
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
            <textarea name="remarks" rows="3" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={handleChange}></textarea>
          </div>

          <div className="md:col-span-2 mt-4 text-right">
            <button type="submit" className="bg-pink-500 text-white font-bold py-3 px-8 rounded hover:bg-pink-600 transition shadow">
              Save Student Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddStudent;

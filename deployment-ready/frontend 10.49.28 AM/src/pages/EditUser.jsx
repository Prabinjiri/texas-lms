import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';

function EditUser() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [roles, setRoles] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [selectedProgramIds, setSelectedProgramIds] = useState([]);
  const [formData, setFormData] = useState({
    username: '', email: '', password: '', fullName: '', phoneNumber: '', contactPerson: '', role: '', roleId: '', extension: ''
  });

  useEffect(() => {
    const loadRolesAndUser = async () => {
      try {
        const [rolesRes, userRes, programsRes] = await Promise.all([
          axios.get('/api/roles', {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
          }),
          axios.get(`/api/users/${id}`, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
          }),
          axios.get('/api/public/programs')
        ]);

        const loadedRoles = rolesRes.data || [];
        setRoles(loadedRoles);
        
        const loadedPrograms = programsRes.data || [];
        setPrograms(loadedPrograms);

        const user = userRes.data;
        const matchedRole = loadedRoles.find((role) => role.name === user.role || role.id === user.roleId);

        setFormData({
          username: user.username || '',
          email: user.email || '',
          password: '',
          fullName: user.fullName || '',
          phoneNumber: user.phoneNumber || '',
          contactPerson: user.contactPerson || '',
          role: matchedRole ? matchedRole.name : user.role || '',
          roleId: matchedRole ? matchedRole.id.toString() : (user.roleId ? user.roleId.toString() : ''),
          extension: user.extension || '',
        });

        if (user.assignedPrograms) {
          setSelectedProgramIds(user.assignedPrograms.map(p => p.id.toString()));
        }
      } catch (err) {
        console.error('Failed to load user or roles', err);
        alert('Failed to load user data');
      }
    };
    loadRolesAndUser();
  }, [id]);

  const handleChange = (e) => setFormData({...formData, [e.target.name]: e.target.value});

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        role: formData.role,
        roleId: formData.roleId ? parseInt(formData.roleId) : undefined,
        assignedProgramIds: selectedProgramIds.map(id => parseInt(id))
      };
      await axios.put(`/api/users/${id}`, payload, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      alert('Changes made to database');
      navigate('/users');
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.details || err.response?.data?.error || 'Error updating user';
      alert(msg);
    }
  };

  return (
    <div className="p-8 font-sans bg-white min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Edit System User</h1>
        <button onClick={() => navigate('/users')} className="text-gray-600 border px-4 py-2 rounded">Back</button>
      </div>

      <div className="bg-white shadow rounded-lg p-8 border max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">Full Name</label>
             <input type="text" name="fullName" value={formData.fullName} required className="w-full px-3 py-2 border rounded" onChange={handleChange} />
          </div>
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">Contact Number</label>
             <input type="text" name="phoneNumber" value={formData.phoneNumber} className="w-full px-3 py-2 border rounded" onChange={handleChange} placeholder="e.g. 98XXXXXXXX" />
          </div>
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">Username</label>
             <input type="text" name="username" value={formData.username} required className="w-full px-3 py-2 border rounded" onChange={handleChange} />
          </div>
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">Email Address</label>
             <input type="email" name="email" value={formData.email} required className="w-full px-3 py-2 border rounded" onChange={handleChange} />
          </div>
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">Password (Leave blank to keep current)</label>
             <input type="text" name="password" value={formData.password} placeholder="Leave blank to keep current password" className="w-full px-3 py-2 border rounded" onChange={handleChange} />
          </div>
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">System Role</label>
             <select name="roleId" value={formData.roleId} required className="w-full px-3 py-2 border rounded" onChange={(e) => {
               const selectedRole = roles.find((role) => role.id.toString() === e.target.value);
               setFormData({
                 ...formData,
                 roleId: e.target.value,
                 role: selectedRole ? selectedRole.name : formData.role,
               });
             }}>
               {roles.length === 0 ? <option value="">No roles available</option> : null}
               {roles.map((role) => (
                 <option key={role.id} value={role.id}>{role.name}</option>
               ))}
             </select>
             {roles.length === 0 && <p className="text-xs text-red-500 mt-2">Create roles first on the Role Management page.</p>}
          </div>

          <div>
             <div className="flex justify-between items-end mb-2">
               <label className="block text-gray-700 text-sm font-bold">Assigned Programs</label>
               {programs.length > 0 && (
                 <button 
                   type="button"
                   onClick={() => {
                     if (selectedProgramIds.length === programs.length) {
                       setSelectedProgramIds([]);
                     } else {
                       setSelectedProgramIds(programs.map(p => p.id.toString()));
                     }
                   }}
                   className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition"
                 >
                   {selectedProgramIds.length === programs.length ? 'Deselect All' : 'Select All'}
                 </button>
               )}
             </div>
             <p className="text-xs text-gray-500 mb-3">Tick the programs this user should have access to. This allows Department Heads to see summaries and data specifically for these programs.</p>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 border rounded-xl max-h-60 overflow-y-auto custom-scrollbar">
               {programs.map((p) => (
                 <label key={p.id} className="flex items-center gap-3 p-2 bg-white border border-slate-200 rounded-lg cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/30 transition-all group">
                   <input 
                     type="checkbox" 
                     checked={selectedProgramIds.includes(p.id.toString())}
                     onChange={(e) => {
                        const idStr = p.id.toString();
                        if (e.target.checked) {
                          setSelectedProgramIds([...selectedProgramIds, idStr]);
                        } else {
                          setSelectedProgramIds(selectedProgramIds.filter(id => id !== idStr));
                        }
                     }}
                     className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                   />
                   <span className="text-xs font-medium text-slate-700 group-hover:text-indigo-700 transition-colors">{p.name}</span>
                 </label>
               ))}
             </div>
          </div>

          {formData.role === 'Agent' && (
            <div>
               <label className="block text-gray-700 text-sm font-bold mb-2">Contact Person Name</label>
               <input type="text" name="contactPerson" value={formData.contactPerson} className="w-full px-3 py-2 border rounded" onChange={handleChange} placeholder="Name of person to contact" />
            </div>
          )}
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">PBX Extension <span className="text-gray-400 font-normal">(Issabel desk phone number, e.g. 101)</span></label>
             <input type="text" name="extension" value={formData.extension} placeholder="e.g. 101" className="w-full px-3 py-2 border rounded" onChange={handleChange} />
             <p className="text-xs text-gray-400 mt-1">Used by the call dialer to ring this user's desk phone first before connecting to the student.</p>
          </div>
          <div className="text-right pt-4 border-t">
            <button type="submit" className="bg-indigo-600 text-white font-bold py-2 px-6 rounded">Update User Settings</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditUser;

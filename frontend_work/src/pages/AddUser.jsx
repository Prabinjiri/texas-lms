import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function AddUser() {
  const navigate = useNavigate();
  const [roles, setRoles] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [selectedProgramIds, setSelectedProgramIds] = useState([]);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    fullName: '',
    phoneNumber: '',
    contactPerson: '',
    role: '',
    roleId: ''
  });

  useEffect(() => {
    const loadRoles = async () => {
      try {
        const res = await axios.get('/api/roles', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setRoles(res.data);
        if (res.data.length > 0) {
          setFormData((prev) => ({
            ...prev,
            roleId: res.data[0].id.toString(),
            role: res.data[0].name,
          }));
        }
      } catch (err) {
        console.error('Unable to load roles', err);
      }
    };

    const loadPrograms = async () => {
      try {
        const res = await axios.get('/api/public/programs');
        setPrograms(res.data);
      } catch (err) {
        console.error('Unable to load programs', err);
      }
    };

    loadRoles();
    loadPrograms();
  }, []);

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
      await axios.post('/api/users', payload, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      navigate('/users');
    } catch (err) {
      console.error(err);
      alert('Error creating user');
    }
  };

  return (
    <div className="p-8 font-sans bg-white min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Add New System User</h1>
        <button onClick={() => navigate('/users')} className="text-gray-600 hover:text-gray-900 border border-gray-300 px-4 py-2 rounded">
          Back to List
        </button>
      </div>

      <div className="bg-white shadow-md rounded-lg p-8 border border-gray-200 max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">Full Name</label>
             <input type="text" name="fullName" required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" onChange={handleChange} />
          </div>
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">Contact Number</label>
             <input type="text" name="phoneNumber" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" onChange={handleChange} placeholder="e.g. 98XXXXXXXX" />
          </div>
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">Username</label>
             <input type="text" name="username" required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" onChange={handleChange} />
          </div>
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">Email Address</label>
             <input type="email" name="email" required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" onChange={handleChange} />
          </div>
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">Password</label>
             <input type="text" name="password" required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" onChange={handleChange} />
          </div>
          <div>
             <label className="block text-gray-700 text-sm font-bold mb-2">System Role</label>
             <p className="text-xs text-gray-500 mb-2">Choose a role defined by the administrator.</p>
             <select name="roleId" required value={formData.roleId} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white" onChange={(e) => {
               const selected = roles.find((role) => role.id.toString() === e.target.value);
               setFormData({
                 ...formData,
                 roleId: e.target.value,
                 role: selected ? selected.name : formData.role,
               });
             }}>
               {roles.length === 0 && <option value="">No roles available</option>}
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
               <input type="text" name="contactPerson" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" onChange={handleChange} placeholder="Name of person to contact" />
            </div>
          )}
          <div className="text-right pt-4 border-t">
            <button type="submit" className="bg-indigo-600 text-white font-bold py-3 px-8 rounded hover:bg-indigo-700 transition shadow">
              Create User Account
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddUser;

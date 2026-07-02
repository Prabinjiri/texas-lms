import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { User, Phone, MapPin, Eye, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const MyStudentsWidget = ({ openViewModal }) => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMyStudents = async () => {
      try {
        const res = await axios.get('/api/students?filter=mystudents&limit=5', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setStudents(res.data.slice(0, 5)); // Just show top 5
      } catch (err) {
        console.error("Failed to fetch my students", err);
      } finally {
        setLoading(false);
      }
    };
    fetchMyStudents();
  }, []);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-600 rounded-lg shadow-sm shadow-indigo-200">
            <User className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">My Recent Students</h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Assigned Leads Overview</p>
          </div>
        </div>
        <Link to="/students?filter=mystudents" className="text-indigo-600 hover:text-indigo-800 transition-colors text-xs font-bold uppercase tracking-widest flex items-center gap-1">
          View All <ArrowRight size={14} />
        </Link>
      </div>

      <div className="p-0 flex-1 overflow-x-auto">
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : students.length === 0 ? (
          <div className="flex justify-center items-center h-48 text-slate-400 text-sm font-medium">
            No students assigned to you yet.
          </div>
        ) : (
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50/50 text-[10px] uppercase font-black text-slate-500 tracking-wider">
              <tr>
                <th className="px-6 py-3">Student Name</th>
                <th className="px-6 py-3">Program</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student) => (
                <tr key={student.studentNumber} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-3">
                    <div className="font-bold text-slate-800">{student.fullName}</div>
                    <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone size={10} /> {student.phoneNumber}
                    </div>
                  </td>
                  <td className="px-6 py-3 text-slate-600 font-medium text-xs">
                    {student.studyProgram?.name || '-'}
                  </td>
                  <td className="px-6 py-3">
                    <span className="inline-flex items-center px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest bg-slate-100 text-slate-600">
                      {student.pipelineStage || 'New'}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right">
                    <button 
                      onClick={() => openViewModal(student)}
                      className="p-1.5 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors inline-flex"
                      title="View Details"
                    >
                      <Eye size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default MyStudentsWidget;

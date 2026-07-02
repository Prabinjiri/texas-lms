import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BookOpen, Clock, CreditCard, DollarSign, FileText, Download, Search, Info, GraduationCap, Calendar } from 'lucide-react';

function ProgramCatalog() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchPrograms();
  }, []);

  const fetchPrograms = async () => {
    try {
      const res = await axios.get('/api/programs', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setPrograms(res.data);
    } catch (err) {
      console.error("Failed to fetch programs:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPrograms = programs.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-1">
              Program <span className="text-indigo-600">Catalog</span>
            </h1>
            <p className="text-slate-500 text-sm font-medium">
              Explore our academic offerings, fee structures, and credit requirements.
            </p>
          </div>
          
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search programs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-medium shadow-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Loading Catalog...</p>
          </div>
        ) : filteredPrograms.length === 0 ? (
          <div className="text-center p-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
            <Info className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <p className="text-slate-500 font-bold">No programs found matching your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPrograms.map(program => (
              <div key={program.id} className="group bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all duration-300 flex flex-col overflow-hidden">
                {/* Card Header */}
                <div className="p-6 pb-4 border-b border-slate-50 bg-slate-50/30">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-white rounded-2xl shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-300">
                      <GraduationCap size={24} />
                    </div>
                    {program.brochureUrl && (
                      <a 
                        href={program.brochureUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-2 px-3 py-1.5 bg-white text-indigo-600 border border-indigo-100 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                        title="Download Brochure"
                      >
                        <Download size={12} />
                        PDF
                      </a>
                    )}
                  </div>
                  <h3 className="text-xl font-black text-slate-900 group-hover:text-indigo-600 transition-colors">{program.name}</h3>
                </div>

                {/* Card Content */}
                <div className="p-6 space-y-5 flex-1">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Clock size={10} className="text-indigo-400" /> Duration
                      </p>
                      <p className="text-sm font-bold text-slate-700">{program.durationYears || 4} Years</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Calendar size={10} className="text-emerald-400" /> Credit Hours
                      </p>
                      <p className="text-sm font-bold text-slate-700">{program.totalCredits || '--'} CR</p>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                      <DollarSign size={10} className="text-pink-500" /> Total Fee Structure
                    </p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-slate-900">
                        {program.totalFee ? `Rs. ${program.totalFee.toLocaleString()}` : 'Contact Admissions'}
                      </span>
                      {program.totalFee && <span className="text-[10px] font-bold text-slate-400 italic">/ total course</span>}
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-50 flex items-center justify-between">
                   <div className="flex -space-x-2">
                      <div className="w-6 h-6 rounded-full border-2 border-white bg-indigo-100 flex items-center justify-center text-[8px] font-black text-indigo-600">TX</div>
                      <div className="w-6 h-6 rounded-full border-2 border-white bg-emerald-100 flex items-center justify-center text-[8px] font-black text-emerald-600">ED</div>
                   </div>
                   <button className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline">
                     More Details
                   </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProgramCatalog;

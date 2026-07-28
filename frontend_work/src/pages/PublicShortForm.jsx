import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  User, Phone, MapPin, School, GraduationCap, CheckCircle2, MessageSquare
} from 'lucide-react';

const inputCls = "w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all placeholder:text-slate-400 font-medium";
const selectCls = "w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all font-medium appearance-none";

function PublicShortForm() {
  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    address: '',
    previousSchool: '',
    studyProgramId: ''
  });

  const [programs, setPrograms] = useState([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        const res = await axios.get('/api/public/programs');
        setPrograms(res.data);
      } catch (err) {
        console.error('Failed to load programs', err);
      }
    };
    fetchPrograms();
  }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Auto-generate required fields to bypass validation while keeping the form short
    const payload = {
      ...formData,
      email: `${formData.phoneNumber}@sms-lead.local`,
      source: 'SMS Campaign',
      location: 'Website', // Required for public registration logic
      intakeId: 1 // Default
    };

    try {
      await axios.post('/api/public/register', payload);
      setIsSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      alert('Error submitting registration. Please check your details and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 font-sans p-6">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-sm w-full text-center border border-slate-100">
          <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">Details Received!</h2>
          <p className="text-slate-500 mb-6 text-sm leading-relaxed">Thank you. Our counselor will reach out to you shortly.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white md:bg-slate-50 font-sans flex flex-col pb-6">
      <div className="bg-white border-b border-slate-100 px-4 py-5 text-center sticky top-0 z-20 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.1)]">
        <img src="/app_logo.png" alt="Texas College" className="h-12 mx-auto object-contain mb-3" />
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-pink-500">Scholarship</span> Form
        </h1>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">Limited Time Offer</p>
      </div>

      <div className="w-full md:max-w-md md:mx-auto md:my-8 flex-1">
        <div className="bg-white md:rounded-3xl md:shadow-sm md:border md:border-slate-200 overflow-hidden">
          <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
            
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                <User className="w-4 h-4 text-indigo-500" /> Full Name <span className="text-red-500">*</span>
              </label>
              <input type="text" name="fullName" required className={inputCls} placeholder="Enter your full name" onChange={handleChange} />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                <Phone className="w-4 h-4 text-indigo-500" /> Phone Number <span className="text-red-500">*</span>
              </label>
              <input type="tel" name="phoneNumber" required className={inputCls} placeholder="98XXXXXXXX" inputMode="numeric" onChange={handleChange} />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                <MapPin className="w-4 h-4 text-indigo-500" /> Address <span className="text-red-500">*</span>
              </label>
              <input type="text" name="address" required className={inputCls} placeholder="City, Area" onChange={handleChange} />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                <School className="w-4 h-4 text-indigo-500" /> Previous School/College <span className="text-red-500">*</span>
              </label>
              <input type="text" name="previousSchool" required className={inputCls} placeholder="Name of previous institution" onChange={handleChange} />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                <GraduationCap className="w-4 h-4 text-indigo-500" /> Interested Program <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select name="studyProgramId" className={selectCls} onChange={handleChange} required>
                  <option value="">Select a Program</option>
                  {programs.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
                  <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full mt-6 bg-indigo-600 text-white font-black text-lg py-4 rounded-2xl hover:bg-indigo-700 active:scale-95 transition-all shadow-xl shadow-indigo-200 disabled:opacity-70 flex justify-center items-center gap-2"
            >
              {isLoading ? 'Submitting...' : 'Submit Application'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default PublicShortForm;

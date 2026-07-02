import React, { useState, useEffect } from 'react';
import PWAInstallBanner from '../components/PWAInstallBanner';
import axios from 'axios';
import { 
  User, Mail, Phone, GraduationCap, Users, MapPin, Calendar,
  MessageSquare, CheckCircle2, ArrowRight, ChevronDown
} from 'lucide-react';

const Label = ({ children, required }) => (
  <label className="block text-sm font-bold text-slate-700 mb-2">
    {children}{required && <span className="text-indigo-500 ml-1">*</span>}
  </label>
);
const inputCls = "w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all placeholder:text-slate-400 font-medium";
const selectCls = "w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all font-medium appearance-none";

const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-3 mb-5 pb-3 border-b border-slate-100">
    <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center">
      <Icon className="w-5 h-5 text-indigo-500" />
    </div>
    <h3 className="text-base font-black text-slate-800 uppercase tracking-wide">{title}</h3>
  </div>
);

function PublicCollegeVisitRegistration() {
  const [formData, setFormData] = useState({
    fullName: '', email: '', phoneNumber: '',
    parentsName: '', parentsNumber: '',
    studyProgramId: '', intakeId: '',
    address: '', previousSchool: '',
    source: 'College Visit', location: '', remarks: ''
  });
  const [programs, setPrograms] = useState([]);
  const [intakes, setIntakes] = useState([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isEmbed = new URLSearchParams(window.location.search).get('embed') === 'true';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [programsRes, intakesRes] = await Promise.all([
          axios.get('/api/public/programs'),
          axios.get('/api/public/intakes')
        ]);
        setPrograms(programsRes.data);
        setIntakes(intakesRes.data);
      } catch (err) { console.error('Failed to load form data', err); }
    };
    fetchData();
  }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await axios.post('/api/public/register', formData);
      setIsSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      alert('Error submitting. Please check your details and try again.');
    } finally { setIsLoading(false); }
  };

  if (isSubmitted) {
    return (
      <div className={`min-h-screen flex items-center justify-center font-sans p-6 ${isEmbed ? 'bg-transparent' : 'bg-indigo-50'}`}>
        <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center border border-indigo-100">
          <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-10 h-10 text-indigo-500" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">Visit Logged!</h2>
          <p className="text-slate-500 mb-6 text-sm leading-relaxed">Thank you for visiting our campus. We'll be in touch with program information.</p>
          <button onClick={() => window.location.reload()}
            className="w-full bg-indigo-600 text-white font-bold py-4 rounded-2xl hover:bg-indigo-700 active:scale-95 transition-all shadow-lg">
            Log Another Visit
          </button>
        </div>
        {!isEmbed && <PWAInstallBanner compact appName="Texas College" />}
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans ${isEmbed ? 'bg-transparent' : 'bg-indigo-50'}`}>
      {/* Header */}
      {!isEmbed && (
        <div className="bg-white border-b border-indigo-100 px-4 py-5 text-center shadow-sm sticky top-0 z-20">
          <img src="/texas_logo.png" alt="Texas College" className="h-10 mx-auto object-contain mb-2" />
          <h1 className="text-xl font-black text-slate-900 tracking-tight">Campus Visitor Form</h1>
          <div className="flex items-center justify-center gap-2 mt-1 text-xs text-indigo-600 font-bold">
            <Calendar className="w-3.5 h-3.5" />
            <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
        </div>
      )}

      {/* Welcome Banner */}
      {!isEmbed && (
        <div className="mx-4 mt-4 bg-indigo-600 text-white rounded-2xl px-5 py-4">
          <p className="text-sm font-bold">👋 Welcome to our College!</p>
          <p className="text-xs text-indigo-200 mt-1">Please fill out this quick form so we can assist you better.</p>
        </div>
      )}

      {/* Form Card */}
      <div className={isEmbed ? "p-2" : "mx-4 my-4 bg-white rounded-3xl shadow-sm border border-indigo-100 overflow-hidden mb-28"}>
        <form onSubmit={handleSubmit} className="p-5 space-y-8">

          {/* Campus Selection — first so staff/student fills it first */}
          <div>
            <SectionHeader icon={MapPin} title="Campus Visited" />
            <div className="space-y-3">
              {[
                { val: 'TIC', label: 'TIC – Texas International College' },
                { val: 'TCMIT', label: 'TCMIT – College of Management & IT' },
                { val: 'SOBM', label: 'SOBM – School of Business & Management' },
              ].map(({ val, label }) => (
                <label key={val} className={`flex items-center gap-4 p-4 border-2 rounded-2xl cursor-pointer transition-all ${formData.location === val ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-slate-50'}`}>
                  <input type="radio" name="location" value={val} required className="hidden" checked={formData.location === val} onChange={handleChange} />
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${formData.location === val ? 'border-indigo-500 bg-indigo-500' : 'border-slate-300'}`}>
                    {formData.location === val && <div className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                  <span className={`text-sm font-bold ${formData.location === val ? 'text-indigo-700' : 'text-slate-600'}`}>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Personal Info */}
          <div>
            <SectionHeader icon={User} title="Personal Information" />
            <div className="space-y-4">
              <div>
                <Label required>Full Name</Label>
                <input type="text" name="fullName" required className={inputCls}
                  placeholder="Your full name" onChange={handleChange} autoComplete="name" />
              </div>
              <div>
                <Label required>Phone Number</Label>
                <input type="tel" name="phoneNumber" required className={inputCls}
                  placeholder="98XXXXXXXX" inputMode="numeric" onChange={handleChange} autoComplete="tel" />
              </div>
              <div>
                <Label required>Email Address</Label>
                <input type="email" name="email" required className={inputCls}
                  placeholder="name@example.com" inputMode="email" onChange={handleChange} autoComplete="email" />
              </div>
            </div>
          </div>

          {/* Parent Info */}
          <div>
            <SectionHeader icon={Users} title="Parent / Guardian" />
            <div className="space-y-4">
              <div>
                <Label>Parent's Name</Label>
                <input type="text" name="parentsName" className={inputCls}
                  placeholder="Full name" onChange={handleChange} />
              </div>
              <div>
                <Label>Parent's Phone</Label>
                <input type="tel" name="parentsNumber" className={inputCls}
                  placeholder="98XXXXXXXX" inputMode="numeric" onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Academic */}
          <div>
            <SectionHeader icon={GraduationCap} title="Academic Interest" />
            <div className="space-y-4">
              <div>
                <Label required>Study Program</Label>
                <div className="relative">
                  <select name="studyProgramId" required className={selectCls} onChange={handleChange}>
                    <option value="">-- Select a Program --</option>
                    {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <Label required>Intake Period</Label>
                <div className="relative">
                  <select name="intakeId" required className={selectCls} onChange={handleChange}>
                    <option value="">-- Select Intake --</option>
                    {intakes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <Label>Last School / College</Label>
                <input type="text" name="previousSchool" className={inputCls}
                  placeholder="Institution name" onChange={handleChange} />
              </div>
              <div>
                <Label>Home Address</Label>
                <input type="text" name="address" className={inputCls}
                  placeholder="City / Area" onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Questions */}
          <div>
            <SectionHeader icon={MessageSquare} title="Questions?" />
            <textarea name="remarks" rows="3" className={inputCls}
              placeholder="Any questions or things you'd like to know..." onChange={handleChange} />
          </div>

        </form>
      </div>

      {/* Sticky Submit */}
      <div className={isEmbed ? "bg-white p-4 z-30 mt-6" : "fixed bottom-0 left-0 right-0 bg-white border-t border-indigo-100 p-4 shadow-2xl z-30"}>
        <button
          disabled={isLoading}
          onClick={handleSubmit}
          className="w-full bg-indigo-600 text-white font-black text-lg py-4 rounded-2xl hover:bg-indigo-700 active:scale-[0.98] transition-all shadow-lg disabled:opacity-60 flex items-center justify-center gap-3"
        >
          {isLoading
            ? <span className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
            : <><span>Submit Visitor Log</span><ArrowRight className="w-5 h-5" /></>
          }
        </button>
      </div>
    </div>
  );
}

export default PublicCollegeVisitRegistration;

import React, { useState, useEffect } from 'react';
import PWAInstallBanner from '../components/PWAInstallBanner';
import axios from 'axios';
import { 
  User, Mail, Phone, Home, GraduationCap, Users,
  MessageSquare, Globe, School, CheckCircle2, ArrowRight, ChevronDown
} from 'lucide-react';

/* ── Reusable field components ─────────────────────────── */
const Label = ({ children, required }) => (
  <label className="block text-sm font-bold text-slate-700 mb-2">
    {children}{required && <span className="text-pink-500 ml-1">*</span>}
  </label>
);

const inputCls = "w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-pink-500 focus:ring-4 focus:ring-pink-100 transition-all placeholder:text-slate-400 font-medium";
const selectCls = "w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-pink-500 focus:ring-4 focus:ring-pink-100 transition-all font-medium appearance-none";

const SectionHeader = ({ icon: Icon, title, color = "text-pink-500" }) => (
  <div className={`flex items-center gap-3 mb-5 pb-3 border-b border-slate-100`}>
    <div className="w-9 h-9 bg-pink-50 rounded-xl flex items-center justify-center">
      <Icon className={`w-5 h-5 ${color}`} />
    </div>
    <h3 className="text-base font-black text-slate-800 uppercase tracking-wide">{title}</h3>
  </div>
);

function PublicRegistration() {
  const [formData, setFormData] = useState({
    fullName: '', email: '', phoneNumber: '',
    parentsName: '', parentsNumber: '',
    studyProgramId: '', intakeId: '',
    address: '', previousSchool: '',
    source: 'Website', location: '', remarks: ''
  });

  const [programs, setPrograms] = useState([]);
  const [intakes, setIntakes] = useState([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [programsRes, intakesRes] = await Promise.all([
          axios.get('/api/public/programs'),
          axios.get('/api/public/intakes')
        ]);
        setPrograms(programsRes.data);
        setIntakes(intakesRes.data);
      } catch (err) {
        console.error('Failed to load form data', err);
      }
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
      alert('Error submitting registration. Please check your details and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-pink-50 font-sans p-6">
        <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center border border-pink-100">
          <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">Registration Sent!</h2>
          <p className="text-slate-500 mb-6 text-sm leading-relaxed">Thank you! Our team will contact you shortly.</p>
          <button onClick={() => window.location.reload()}
            className="w-full bg-pink-600 text-white font-bold py-4 rounded-2xl hover:bg-pink-700 active:scale-95 transition-all shadow-lg">
            Submit Another
          </button>
        </div>
        <PWAInstallBanner compact appName="Texas College" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-pink-50 font-sans">
      {/* ── Header ── */}
      <div className="bg-white border-b border-pink-100 px-4 py-5 text-center shadow-sm sticky top-0 z-20">
        <img src="/texas_logo.png" alt="Texas College" className="h-10 mx-auto object-contain mb-2" />
        <h1 className="text-xl font-black text-slate-900 tracking-tight">Student Registration</h1>
        <p className="text-xs text-slate-500 mt-0.5">Open Enrollment 2026</p>
      </div>

      {/* ── Collapsible Contact Info ── */}
      <div className="mx-4 mt-4 bg-slate-900 text-white rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowInfo(!showInfo)}
          className="w-full flex items-center justify-between px-5 py-4 text-sm font-bold"
        >
          <span className="flex items-center gap-2"><Globe className="w-4 h-4 text-pink-400" /> Contact & Support Info</span>
          <ChevronDown className={`w-4 h-4 transition-transform ${showInfo ? 'rotate-180' : ''}`} />
        </button>
        {showInfo && (
          <div className="px-5 pb-4 space-y-3 text-sm border-t border-slate-700 pt-4">
            <div className="flex items-center gap-3"><Mail className="w-4 h-4 text-pink-400 shrink-0" /><span>inquiry@texascollege.edu.np</span></div>
            <div className="flex items-center gap-3"><Phone className="w-4 h-4 text-pink-400 shrink-0" /><span>9801644462</span></div>
            <div className="flex items-center gap-3"><Home className="w-4 h-4 text-pink-400 shrink-0" /><span>Main Campus, Student Center</span></div>
          </div>
        )}
      </div>

      {/* ── Form Card ── */}
      <div className="mx-4 my-4 bg-white rounded-3xl shadow-sm border border-pink-100 overflow-hidden mb-28">
        <form onSubmit={handleSubmit} className="p-5 space-y-8">

          {/* Personal Info */}
          <div>
            <SectionHeader icon={User} title="Student Details" />
            <div className="space-y-4">
              <div>
                <Label required>Full Name</Label>
                <input type="text" name="fullName" required className={inputCls}
                  placeholder="Enter your full legal name" onChange={handleChange} autoComplete="name" />
              </div>
              <div>
                <Label required>Phone Number</Label>
                <input type="tel" name="phoneNumber" required className={inputCls}
                  placeholder="98XXXXXXXX" inputMode="numeric" onChange={handleChange} autoComplete="tel" />
              </div>
              <div>
                <Label required>Email Address</Label>
                <input type="email" name="email" required className={inputCls}
                  placeholder="name@example.com" onChange={handleChange} autoComplete="email" inputMode="email" />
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
            <SectionHeader icon={GraduationCap} title="Academic Preferences" />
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
                <Label>Previous School / College</Label>
                <input type="text" name="previousSchool" className={inputCls}
                  placeholder="Last attended institution" onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Additional */}
          <div>
            <SectionHeader icon={MessageSquare} title="Additional Info" />
            <div className="space-y-4">
              <div>
                <Label>How did you find us?</Label>
                <div className="grid grid-cols-2 gap-3">
                  {[['Website', Globe], ['College Visit', School]].map(([val, Icon]) => (
                    <label key={val} className={`flex items-center gap-2 p-4 border-2 rounded-2xl cursor-pointer transition-all font-bold text-sm ${formData.source === val ? 'border-pink-500 bg-pink-50 text-pink-700' : 'border-slate-200 bg-slate-50 text-slate-500'}`}>
                      <input type="radio" name="source" value={val} className="hidden" checked={formData.source === val} onChange={handleChange} />
                      <Icon className="w-4 h-4" />{val}
                    </label>
                  ))}
                </div>
              </div>
              {formData.source === 'College Visit' && (
                <div>
                  <Label required>Campus Visited</Label>
                  <div className="relative">
                    <select name="location" required className={selectCls} onChange={handleChange} value={formData.location}>
                      <option value="">-- Select Campus --</option>
                      <option value="TIC">TIC – Texas International College</option>
                      <option value="TCMIT">TCMIT – College of Management & IT</option>
                      <option value="SOBM">SOBM – School of Business & Management</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              )}
              <div>
                <Label>Home Address</Label>
                <input type="text" name="address" className={inputCls}
                  placeholder="City / Area" onChange={handleChange} />
              </div>
              <div>
                <Label>Remarks / Questions</Label>
                <textarea name="remarks" rows="3" className={inputCls}
                  placeholder="Anything you'd like us to know..." onChange={handleChange} />
              </div>
            </div>
          </div>

        </form>
      </div>

      {/* ── Sticky Submit Button ── */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-pink-100 p-4 shadow-2xl z-30">
        <button
          type="submit"
          form=""
          disabled={isLoading}
          onClick={handleSubmit}
          className="w-full bg-pink-600 text-white font-black text-lg py-4 rounded-2xl hover:bg-pink-700 active:scale-[0.98] transition-all shadow-lg disabled:opacity-60 flex items-center justify-center gap-3"
        >
          {isLoading
            ? <span className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
            : <><span>Complete Registration</span><ArrowRight className="w-5 h-5" /></>
          }
        </button>
        <p className="text-center text-slate-400 text-[10px] mt-2">By submitting, you agree to our Privacy Policy.</p>
      </div>
    </div>
  );
}

export default PublicRegistration;

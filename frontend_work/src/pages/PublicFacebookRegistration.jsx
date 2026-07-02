import React, { useState, useEffect } from 'react';
import PWAInstallBanner from '../components/PWAInstallBanner';
import axios from 'axios';
import { 
  User, Mail, Phone, GraduationCap,
  MessageSquare, Globe, CheckCircle2, ArrowRight, ChevronDown, Download
} from 'lucide-react';

const Label = ({ children, required }) => (
  <label className="block text-sm font-bold text-slate-700 mb-2">
    {children}{required && <span className="text-blue-500 ml-1">*</span>}
  </label>
);
const inputCls = "w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all placeholder:text-slate-400 font-medium";
const selectCls = "w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all font-medium appearance-none";

const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-3 mb-5 pb-3 border-b border-slate-100">
    <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
      <Icon className="w-5 h-5 text-blue-500" />
    </div>
    <h3 className="text-base font-black text-slate-800 uppercase tracking-wide">{title}</h3>
  </div>
);

function PublicFacebookRegistration() {
  const [formData, setFormData] = useState({
    fullName: '', email: '', phoneNumber: '',
    parentsName: '', parentsNumber: '',
    studyProgramId: '', intakeId: '',
    address: '', previousSchool: '',
    source: 'Facebook',
    remarks: '',
    agentSourceDetails: 'Facebook Link'
  });
  const [programs, setPrograms] = useState([]);
  const [intakes, setIntakes] = useState([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    });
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

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setShowInstallBtn(false);
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-blue-50 font-sans p-6">
        <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center border border-blue-100">
          <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-10 h-10 text-blue-600" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">Inquiry Received!</h2>
          <p className="text-slate-500 mb-6 text-sm leading-relaxed">Thank you for reaching out via Facebook. Our admissions team will get back to you shortly.</p>
          <button onClick={() => window.location.reload()}
            className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl hover:bg-blue-700 active:scale-95 transition-all shadow-lg">
            Submit Another
          </button>
        </div>
        <PWAInstallBanner compact appName="Texas College" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-blue-50 font-sans">
      {/* Header */}
      <div className="bg-white border-b border-blue-100 px-4 py-5 text-center shadow-sm sticky top-0 z-20">
        <img src="/app_logo.png" alt="Texas College" className="h-10 mx-auto object-contain mb-2" />
        <h1 className="text-xl font-black text-slate-900 tracking-tight">Admissions Inquiry</h1>
        <div className="inline-flex items-center gap-1.5 mt-1 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">
          <Globe className="w-3 h-3" /> Facebook Portal
        </div>
        {showInstallBtn && (
          <div className="mt-3">
            <button onClick={handleInstallClick}
              className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold">
              <Download className="w-3.5 h-3.5" /> Install App
            </button>
          </div>
        )}
      </div>

      {/* Intro Banner */}
      <div className="mx-4 mt-4 bg-blue-600 text-white rounded-2xl px-5 py-4">
        <p className="text-sm font-bold">🎓 Interested in Texas College?</p>
        <p className="text-xs text-blue-200 mt-1">Fill out this quick form and we'll help you find the right program.</p>
      </div>

      {/* Form Card */}
      <div className="mx-4 my-4 bg-white rounded-3xl shadow-sm border border-blue-100 overflow-hidden mb-28">
        <form onSubmit={handleSubmit} className="p-5 space-y-8">

          {/* Personal Info */}
          <div>
            <SectionHeader icon={User} title="Your Details" />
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
                <Label>Email Address</Label>
                <input type="email" name="email" className={inputCls}
                  placeholder="name@example.com" inputMode="email" onChange={handleChange} autoComplete="email" />
              </div>
              <div>
                <Label>Current Address</Label>
                <input type="text" name="address" className={inputCls}
                  placeholder="City / Area" onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Course */}
          <div>
            <SectionHeader icon={GraduationCap} title="Interested Course" />
            <div className="space-y-4">
              <div>
                <Label required>Select Program</Label>
                <div className="relative">
                  <select name="studyProgramId" required className={selectCls} onChange={handleChange}>
                    <option value="">-- Choose a Program --</option>
                    {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <Label required>Intake</Label>
                <div className="relative">
                  <select name="intakeId" required className={selectCls} onChange={handleChange}>
                    <option value="">-- Select Intake --</option>
                    {intakes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* Message */}
          <div>
            <SectionHeader icon={MessageSquare} title="Your Message" />
            <textarea name="remarks" rows="4" className={inputCls}
              placeholder="Ask us anything — fees, programs, scholarships..." onChange={handleChange} />
          </div>

        </form>
      </div>

      {/* Sticky Submit */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-blue-100 p-4 shadow-2xl z-30">
        <button
          disabled={isLoading}
          onClick={handleSubmit}
          className="w-full bg-blue-600 text-white font-black text-lg py-4 rounded-2xl hover:bg-blue-700 active:scale-[0.98] transition-all shadow-lg disabled:opacity-60 flex items-center justify-center gap-3"
        >
          {isLoading
            ? <span className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
            : <><span>Connect with Admissions</span><ArrowRight className="w-5 h-5" /></>
          }
        </button>
      </div>
    </div>
  );
}

export default PublicFacebookRegistration;

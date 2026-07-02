import React, { useState, useEffect } from 'react';
import PWAInstallBanner from '../components/PWAInstallBanner';
import axios from 'axios';
import { 
  User, Mail, Phone, GraduationCap, Users,
  MessageSquare, Globe, CheckCircle2, ArrowRight, ChevronDown, Download
} from 'lucide-react';

const Label = ({ children, required }) => (
  <label className="block text-sm font-bold text-slate-700 mb-2">
    {children}{required && <span className="text-rose-500 ml-1">*</span>}
  </label>
);
const inputCls = "w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-100 transition-all placeholder:text-slate-400 font-medium";
const selectCls = "w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-100 transition-all font-medium appearance-none";

const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-3 mb-5 pb-3 border-b border-slate-100">
    <div className="w-9 h-9 bg-rose-50 rounded-xl flex items-center justify-center">
      <Icon className="w-5 h-5 text-rose-500" />
    </div>
    <h3 className="text-base font-black text-slate-800 uppercase tracking-wide">{title}</h3>
  </div>
);

function PublicWebsiteRegistration() {
  const [formData, setFormData] = useState({
    fullName: '', email: '', phoneNumber: '',
    parentsName: '', parentsNumber: '',
    studyProgramId: '', intakeId: '',
    address: '', previousSchool: '',
    source: 'Website', remarks: ''
  });
  const [programs, setPrograms] = useState([]);
  const [intakes, setIntakes] = useState([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);

  const isEmbed = new URLSearchParams(window.location.search).get('embed') === 'true';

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
      <div className={`min-h-screen flex items-center justify-center font-sans p-6 ${isEmbed ? 'bg-transparent' : 'bg-rose-50'}`}>
        <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center border border-rose-100">
          <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-10 h-10 text-rose-500" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">Application Sent!</h2>
          <p className="text-slate-500 mb-6 text-sm leading-relaxed">Our admissions team will review and contact you soon via email or phone.</p>
          <button onClick={() => window.location.reload()}
            className="w-full bg-rose-600 text-white font-bold py-4 rounded-2xl hover:bg-rose-700 active:scale-95 transition-all shadow-lg">
            Submit Another
          </button>
        </div>
        {!isEmbed && <PWAInstallBanner compact appName="Texas College" />}
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans ${isEmbed ? 'bg-transparent' : 'bg-rose-50'}`}>
      {/* Header */}
      {!isEmbed && (
        <div className="bg-white border-b border-rose-100 px-4 py-5 text-center shadow-sm sticky top-0 z-20">
          <div className="flex justify-center items-center gap-3 mb-2">
            <img src="/tic_logo.png" alt="TIC" className="h-8 object-contain" />
            <div className="h-6 w-px bg-slate-200" />
            <img src="/tcmit_logo.png" alt="TCMIT" className="h-8 object-contain" />
          </div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">Apply for Admission</h1>
          <p className="text-xs text-slate-500 mt-0.5">Online Application Portal</p>
          {showInstallBtn && (
            <button onClick={handleInstallClick}
              className="mt-3 inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold">
              <Download className="w-3.5 h-3.5" /> Install App
            </button>
          )}
        </div>
      )}

      {/* Form Card */}
      <div className={isEmbed ? "p-2" : "mx-4 my-4 bg-white rounded-3xl shadow-sm border border-rose-100 overflow-hidden mb-28"}>
        <form onSubmit={handleSubmit} className="p-5 space-y-8">

          {/* Personal Info */}
          <div>
            <SectionHeader icon={User} title="Applicant Details" />
            <div className="space-y-4">
              <div>
                <Label required>Full Name</Label>
                <input type="text" name="fullName" required className={inputCls}
                  placeholder="Your full legal name" onChange={handleChange} autoComplete="name" />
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
            <SectionHeader icon={Users} title="Guardian Info" />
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
            <SectionHeader icon={GraduationCap} title="Course Selection" />
            <div className="space-y-4">
              <div>
                <Label required>Preferred Program</Label>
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
                <Label>Previous School</Label>
                <input type="text" name="previousSchool" className={inputCls}
                  placeholder="Last attended institution" onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Additional */}
          <div>
            <SectionHeader icon={MessageSquare} title="Anything Else?" />
            <div className="space-y-4">
              <div>
                <Label>Home Address</Label>
                <input type="text" name="address" className={inputCls}
                  placeholder="City / Area" onChange={handleChange} />
              </div>
              <div>
                <Label>Remarks</Label>
                <textarea name="remarks" rows="3" className={inputCls}
                  placeholder="Any questions or notes..." onChange={handleChange} />
              </div>
            </div>
          </div>

        </form>
      </div>

      {/* Sticky Submit */}
      <div className={isEmbed ? "bg-white p-4 z-30 mt-6" : "fixed bottom-0 left-0 right-0 bg-white border-t border-rose-100 p-4 shadow-2xl z-30"}>
        <button
          disabled={isLoading}
          onClick={handleSubmit}
          className="w-full bg-rose-600 text-white font-black text-lg py-4 rounded-2xl hover:bg-rose-700 active:scale-[0.98] transition-all shadow-lg disabled:opacity-60 flex items-center justify-center gap-3"
        >
          {isLoading
            ? <span className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
            : <><span>Submit Application</span><ArrowRight className="w-5 h-5" /></>
          }
        </button>
        <p className="text-center text-slate-400 text-[10px] mt-2">By submitting, you agree to our Privacy Policy.</p>
      </div>
    </div>
  );
}

export default PublicWebsiteRegistration;

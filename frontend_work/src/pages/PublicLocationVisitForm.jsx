import React, { useState, useEffect } from 'react';
import PWAInstallBanner from '../components/PWAInstallBanner';
import axios from 'axios';
import { useParams } from 'react-router-dom';
import { 
  User, Mail, Phone, GraduationCap, Users, Calendar,
  MessageSquare, School, CheckCircle2, ArrowRight, MapPin, Download, ChevronDown
} from 'lucide-react';

const locationMetadata = {
  tcmit: {
    name: 'TCMIT', bgColor: 'bg-indigo-900', lightBg: 'bg-indigo-50',
    textColor: 'text-indigo-700', borderColor: 'border-indigo-100',
    focusRing: 'focus:border-indigo-500 focus:ring-indigo-100',
    btnColor: 'bg-indigo-700 hover:bg-indigo-800',
    badgeBg: 'bg-indigo-100 text-indigo-700',
    logo: '/tcmit_logo.png', logoAlt: 'TCMIT Logo'
  },
  tic: {
    name: 'TIC', bgColor: 'bg-emerald-900', lightBg: 'bg-emerald-50',
    textColor: 'text-emerald-700', borderColor: 'border-emerald-100',
    focusRing: 'focus:border-emerald-500 focus:ring-emerald-100',
    btnColor: 'bg-emerald-700 hover:bg-emerald-800',
    badgeBg: 'bg-emerald-100 text-emerald-700',
    logo: '/tic_logo.png', logoAlt: 'TIC Logo'
  },
  sobm: {
    name: 'SOBM', bgColor: 'bg-rose-900', lightBg: 'bg-rose-50',
    textColor: 'text-rose-700', borderColor: 'border-rose-100',
    focusRing: 'focus:border-rose-500 focus:ring-rose-100',
    btnColor: 'bg-rose-700 hover:bg-rose-800',
    badgeBg: 'bg-rose-100 text-rose-700',
    logo: '/app_logo.png', logoAlt: 'SOBM Logo'
  },
  chatbot: {
    name: 'AI Chatbot', bgColor: 'bg-[#2e3192]', lightBg: 'bg-slate-50',
    textColor: 'text-[#2e3192]', borderColor: 'border-slate-200',
    focusRing: 'focus:border-[#2e3192] focus:ring-[#2e3192]/10',
    btnColor: 'bg-[#2e3192] hover:bg-[#1a1c66]',
    badgeBg: 'bg-indigo-50 text-indigo-700',
    logo: 'https://texasinternational.palmchatbot.com/images/texas/logo.png', logoAlt: 'Texas Logo'
  },
};

function PublicLocationVisitForm() {
  const { loc } = useParams();
  const config = locationMetadata[loc?.toLowerCase()] || locationMetadata.tcmit;

  const [formData, setFormData] = useState({
    fullName: '', email: '', phoneNumber: '',
    parentsName: '', parentsNumber: '',
    studyProgramId: '', intakeId: '',
    address: '', previousSchool: '',
    source: 'College Visit',
    location: config.name,
    remarks: ''
  });

  const [programs, setPrograms] = useState([]);
  const [intakes, setIntakes] = useState([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);

  useEffect(() => {
    document.title = `${config.name} Visitor Registration`;
    setFormData(prev => ({
      ...prev,
      location: config.name,
      source: loc?.toLowerCase() === 'chatbot' ? 'Chatbot' : 'College Visit'
    }));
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
  }, [loc, config]);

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
    } finally { setIsLoading(false); }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setShowInstallBtn(false);
  };

  const inputCls = `w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none ${config.focusRing} focus:ring-4 transition-all placeholder:text-slate-400 font-medium`;
  const selectCls = `w-full px-4 py-4 text-base bg-white border-2 border-slate-200 rounded-2xl focus:outline-none ${config.focusRing} focus:ring-4 transition-all font-medium appearance-none`;

  const SectionHeader = ({ icon: Icon, title }) => (
    <div className="flex items-center gap-3 mb-5 pb-3 border-b border-slate-100">
      <div className={`w-9 h-9 ${config.lightBg} rounded-xl flex items-center justify-center`}>
        <Icon className={`w-5 h-5 ${config.textColor}`} />
      </div>
      <h3 className="text-base font-black text-slate-800 uppercase tracking-wide">{title}</h3>
    </div>
  );

  if (isSubmitted) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${config.lightBg} font-sans p-6`}>
        <div className={`bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center border ${config.borderColor}`}>
          <div className={`w-20 h-20 ${config.lightBg} rounded-full flex items-center justify-center mx-auto mb-5`}>
            <CheckCircle2 className={`w-10 h-10 ${config.textColor}`} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">Visit Logged!</h2>
          <p className="text-slate-500 mb-6 text-sm leading-relaxed">
            Thank you for visiting <strong>{config.name}</strong>. We'll be in touch with program information soon.
          </p>
          <button onClick={() => window.location.reload()}
            className={`w-full ${config.btnColor} text-white font-bold py-4 rounded-2xl active:scale-95 transition-all shadow-lg`}>
            Log Another Visit
          </button>
        </div>
        <PWAInstallBanner compact appName="Texas College" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${config.lightBg} font-sans`}>

      {/* ── Sticky Header ── */}
      <div className="bg-white border-b border-slate-100 px-4 py-4 sticky top-0 z-20 shadow-sm">
        <div className="flex items-center justify-between">
          <img src={config.logo} alt={config.logoAlt} className="h-9 object-contain" />
          <div className={`flex items-center gap-1.5 ${config.badgeBg} px-3 py-1.5 rounded-full`}>
            <School className="w-3.5 h-3.5" />
            <span className="text-xs font-black uppercase tracking-wide">{config.name} Visitor</span>
          </div>
          {showInstallBtn && (
            <button onClick={handleInstallClick}
              className="flex items-center gap-1.5 bg-slate-900 text-white px-3 py-1.5 rounded-xl text-xs font-bold">
              <Download className="w-3.5 h-3.5" /> Install
            </button>
          )}
        </div>
        <h1 className="text-lg font-black text-slate-900 mt-2 tracking-tight">Welcome to {config.name}! 👋</h1>
        <p className="text-xs text-slate-500">Please fill in your details below so we can assist you.</p>
      </div>

      {/* ── FORM (comes first on mobile) ── */}
      <div className="mx-4 mt-4 bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden mb-4">
        <form onSubmit={handleSubmit} className="p-5 space-y-8">

          {/* Student Info */}
          <div>
            <SectionHeader icon={User} title="Student Information" />
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Full Name <span className={config.textColor}>*</span></label>
                <input type="text" name="fullName" required className={inputCls}
                  placeholder="Your full name" onChange={handleChange} autoComplete="name" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Phone Number <span className={config.textColor}>*</span></label>
                <input type="tel" name="phoneNumber" required className={inputCls}
                  placeholder="98XXXXXXXX" inputMode="numeric" onChange={handleChange} autoComplete="tel" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Email Address <span className={config.textColor}>*</span></label>
                <input type="email" name="email" required className={inputCls}
                  placeholder="name@example.com" inputMode="email" onChange={handleChange} autoComplete="email" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Address</label>
                <input type="text" name="address" className={inputCls}
                  placeholder="City / Area" onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Parent Info */}
          <div>
            <SectionHeader icon={Users} title="Parent / Guardian" />
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Parent's Name</label>
                <input type="text" name="parentsName" className={inputCls}
                  placeholder="Guardian full name" onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Parent's Phone</label>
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
                <label className="block text-sm font-bold text-slate-700 mb-2">Interested Program <span className={config.textColor}>*</span></label>
                <div className="relative">
                  <select name="studyProgramId" required className={selectCls} onChange={handleChange}>
                    <option value="">-- Select a Program --</option>
                    {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Target Intake <span className={config.textColor}>*</span></label>
                <div className="relative">
                  <select name="intakeId" required className={selectCls} onChange={handleChange}>
                    <option value="">-- Select Intake --</option>
                    {intakes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Last School / College</label>
                <input type="text" name="previousSchool" className={inputCls}
                  placeholder="Institution name" onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Remarks */}
          <div>
            <SectionHeader icon={MessageSquare} title="Questions?" />
            <textarea name="remarks" rows="3" className={inputCls}
              placeholder="Any questions or things you'd like to know..." onChange={handleChange} />
          </div>

        </form>
      </div>

      {/* ── Visit Details (below the form) ── */}
      <div className={`mx-4 mb-28 ${config.bgColor} rounded-3xl overflow-hidden`}>
        <div className="relative p-6">
          {/* Decorative blobs */}
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-40 h-40 bg-white/10 rounded-full -ml-16 -mb-16 blur-2xl pointer-events-none" />

          <h3 className="text-lg font-black text-white mb-5 relative z-10">Visit Details</h3>

          <div className="space-y-4 relative z-10">
            {[
              { icon: MapPin, label: 'Location', value: `${config.name} Campus` },
              { icon: Calendar, label: 'Date', value: new Date().toLocaleDateString() },
              { icon: Mail, label: 'Email', value: 'inquiry@texascollege.edu.np' },
              { icon: Phone, label: 'WhatsApp', value: '9801644462' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-4">
                <div className="w-11 h-11 bg-white/10 rounded-2xl flex items-center justify-center border border-white/20 shrink-0">
                  <Icon className="w-5 h-5 text-white/80" />
                </div>
                <div>
                  <p className="text-xs text-white/50 font-medium">{label}</p>
                  <p className="text-sm font-bold text-white">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Branding badge */}
          <div className="mt-6 bg-white/5 border border-white/10 rounded-2xl p-4 text-center relative z-10">
            <p className="text-2xl font-black text-white/40 tracking-widest">{config.name}</p>
            <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mt-1">Excellence in Education</p>
          </div>
        </div>
      </div>

      {/* ── Sticky Submit Button ── */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 p-4 shadow-2xl z-30">
        <button
          disabled={isLoading}
          onClick={handleSubmit}
          className={`w-full ${config.btnColor} text-white font-black text-lg py-4 rounded-2xl active:scale-[0.98] transition-all shadow-lg disabled:opacity-60 flex items-center justify-center gap-3`}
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

export default PublicLocationVisitForm;

import React, { useState, useEffect } from 'react';
import PWAInstallBanner from '../components/PWAInstallBanner';
import axios from 'axios';
import { Calendar, User, Phone, BookOpen, CheckCircle, Clock } from 'lucide-react';
import { useParams } from 'react-router-dom';

const PublicBooking = () => {
  const { username } = useParams();
  const [counselor, setCounselor] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    programId: '',
    preferredDate: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    axios.get(`/api/booking/${username}/info`)
      .then(res => {
        setCounselor(res.data.counselor);
        setPrograms(res.data.programs);
        setLoading(false);
      })
      .catch(() => {
        setError('Counselor not found or booking is unavailable.');
        setLoading(false);
      });
  }, [username]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await axios.post(`/api/booking/${username}/confirm`, form);
      setSuccess(res.data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to confirm booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Get tomorrow as min date
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50">
      <div className="animate-spin w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  );

  if (error && !counselor) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50">
      <div className="text-center">
        <div className="text-5xl mb-4">❌</div>
        <h2 className="text-xl font-bold text-slate-700">{error}</h2>
      </div>
    </div>
  );

  if (success) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-50">
      <div className="text-center max-w-md bg-white rounded-3xl shadow-2xl p-10 border border-green-100">
        <CheckCircle size={60} className="text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-black text-slate-800 mb-3">Booking Confirmed!</h2>
        <p className="text-slate-600 leading-relaxed">{success}</p>
        <p className="text-sm text-slate-400 mt-4">We will contact you to confirm your appointment.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 py-12 px-4">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <img src="/texas_logo.png" alt="Texas College Logo" className="h-16 md:h-20 mx-auto mb-6 object-contain" />
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-xl mb-4">
            <Calendar size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-black text-slate-800">Book an Appointment</h1>
          <p className="text-slate-500 mt-2">
            Schedule a visit with <strong className="text-indigo-600">{counselor?.fullName}</strong>
          </p>
        </div>

        {/* Form Card */}
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-8 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <User size={14} className="text-indigo-400" /> Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text" required value={form.fullName}
              onChange={e => setForm({...form, fullName: e.target.value})}
              placeholder="Your full name"
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 bg-slate-50 focus:bg-white transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                <Phone size={14} className="text-indigo-400" /> Phone <span className="text-red-500">*</span>
              </label>
              <input
                type="tel" required value={form.phoneNumber}
                onChange={e => setForm({...form, phoneNumber: e.target.value})}
                placeholder="98XXXXXXXX"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-slate-50 focus:bg-white transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Email</label>
              <input
                type="email" value={form.email}
                onChange={e => setForm({...form, email: e.target.value})}
                placeholder="Optional"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-slate-50 focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <BookOpen size={14} className="text-indigo-400" /> Program of Interest
            </label>
            <select
              value={form.programId} onChange={e => setForm({...form, programId: e.target.value})}
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-slate-50 focus:bg-white transition-colors"
            >
              <option value="">Select a program...</option>
              {programs.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <Clock size={14} className="text-indigo-400" /> Preferred Visit Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date" required min={minDate} value={form.preferredDate}
              onChange={e => setForm({...form, preferredDate: e.target.value})}
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-slate-50 focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Additional Notes</label>
            <textarea
              value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}
              placeholder="Any questions or specific topics you'd like to discuss..."
              rows={3}
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-slate-50 focus:bg-white transition-colors resize-none"
            />
          </div>

          <button
            type="submit" disabled={submitting}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white font-black py-4 rounded-2xl text-base shadow-lg shadow-indigo-200 transition-all hover:scale-[1.01] active:scale-[0.99]"
          >
            {submitting ? '⏳ Confirming...' : '✅ Confirm Appointment'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400 mt-6">
          Your information is handled securely and will only be used to schedule your appointment.
        </p>
      </div>
      <PWAInstallBanner compact appName="Texas College" />
    </div>
  );
};

export default PublicBooking;

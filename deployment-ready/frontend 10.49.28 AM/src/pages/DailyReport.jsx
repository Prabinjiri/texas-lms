import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Download, Mail, Activity, Users, MapPin, TrendingUp, Calendar, ArrowRight, Star } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const DailyReport = () => {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const reportRef = useRef();

  const fetchReport = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/reports/eod-report?date=${date}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReportData(response.data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch EOD report:", err);
      setError("Failed to fetch report data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [date]);

  const handleDownloadPDF = async () => {
    const element = reportRef.current;
    if (!element) return;
    
    // Add a temporary class to fix some styling issues during canvas generation
    element.classList.add('pdf-mode');
    
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`EOD_Report_${date}.pdf`);
    } catch (err) {
      console.error("Failed to generate PDF", err);
      alert("Failed to generate PDF");
    } finally {
      element.classList.remove('pdf-mode');
    }
  };

  const handleSendEmail = async () => {
    setSendingEmail(true);
    try {
      const token = localStorage.getItem('token');
      // Using an existing generic email route or a new specific one we didn't build yet?
      // Wait, we didn't build a manual trigger endpoint! I'll add one.
      await axios.post('/api/reports/eod-report/send', { date }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Report successfully emailed to management!');
    } catch (err) {
      console.error("Failed to send email", err);
      alert('Failed to send email. Ensure SMTP settings are configured.');
    } finally {
      setSendingEmail(false);
    }
  };

  if (loading && !reportData) {
    return <div className="p-8 flex justify-center items-center h-full"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div></div>;
  }

  if (error) {
    return <div className="p-8 text-red-500">{error}</div>;
  }

  const { volume, agentLeaderboard, sentimentStats, visitorsToday, leadsCapturedToday, lookahead } = reportData;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Activity className="text-indigo-600" />
            End of Day Report
          </h1>
          <p className="text-sm text-slate-500">Comprehensive overview of today's call center performance.</p>
        </div>
        <div className="flex items-center gap-3">
          <input 
            type="date" 
            value={date} 
            onChange={(e) => setDate(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          <button 
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold rounded-lg transition-colors text-sm"
          >
            <Download size={16} />
            Download PDF
          </button>
          <button 
            onClick={handleSendEmail}
            disabled={sendingEmail}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 font-bold rounded-lg transition-colors text-sm disabled:opacity-50"
          >
            <Mail size={16} />
            {sendingEmail ? 'Sending...' : 'Email to Mgmt'}
          </button>
        </div>
      </div>

      <div ref={reportRef} className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm space-y-8" style={{ minHeight: '800px' }}>
        {/* Header inside PDF */}
        <div className="border-b border-slate-200 pb-4 mb-6">
          <h2 className="text-3xl font-black text-slate-800">Daily Performance Report</h2>
          <p className="text-slate-500">Generated for: {new Date(date).toDateString()}</p>
        </div>

        {/* 1. Volume & Connectivity */}
        <section>
          <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-blue-500" />
            Volume & Connectivity
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <p className="text-xs text-slate-500 font-bold uppercase">Total Calls Dialed</p>
              <p className="text-3xl font-black text-slate-800">{volume.totalCalls}</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <p className="text-xs text-slate-500 font-bold uppercase">Connected Calls</p>
              <p className="text-3xl font-black text-green-600">{volume.receivedCalls}</p>
              <p className="text-xs text-slate-500 mt-1">Rate: {volume.connectionRate}%</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <p className="text-xs text-slate-500 font-bold uppercase">Unique Leads</p>
              <p className="text-3xl font-black text-slate-800">{volume.uniqueLeads}</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <p className="text-xs text-slate-500 font-bold uppercase">First Time vs Repeat</p>
              <div className="flex justify-between items-center mt-2">
                <div>
                  <p className="text-lg font-black text-indigo-600">{volume.firstTimeCalls}</p>
                  <p className="text-[10px] text-slate-500">New</p>
                </div>
                <div className="h-6 w-px bg-slate-300"></div>
                <div>
                  <p className="text-lg font-black text-purple-600">{volume.repeatCalls}</p>
                  <p className="text-[10px] text-slate-500">Repeat</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Caller Leaderboard */}
        <section>
          <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4 flex items-center gap-2">
            <Users size={20} className="text-orange-500" />
            Caller Leaderboard
          </h3>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-bold text-slate-600">Caller Name</th>
                  <th className="px-4 py-3 font-bold text-slate-600">Total Calls</th>
                  <th className="px-4 py-3 font-bold text-slate-600">Connected</th>
                  <th className="px-4 py-3 font-bold text-slate-600">Connection Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agentLeaderboard.map((agent, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-800">{agent.agent}</td>
                    <td className="px-4 py-3">{agent.totalCalls}</td>
                    <td className="px-4 py-3 text-green-600 font-medium">{agent.connectedCalls}</td>
                    <td className="px-4 py-3">
                      {agent.totalCalls > 0 ? ((agent.connectedCalls/agent.totalCalls)*100).toFixed(1) : 0}%
                    </td>
                  </tr>
                ))}
                {agentLeaderboard.length === 0 && (
                  <tr><td colSpan="4" className="px-4 py-8 text-center text-slate-500">No calls logged today.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* AI Sentiment */}
          <section>
            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4 flex items-center gap-2">
              <Star size={20} className="text-yellow-500" />
              AI Sentiment Overview
            </h3>
            <div className="flex gap-4">
              <div className="flex-1 bg-green-50 p-4 rounded-xl border border-green-100 text-center">
                <p className="text-2xl font-black text-green-600">{sentimentStats.positive}</p>
                <p className="text-xs font-bold text-green-800 uppercase">Positive</p>
              </div>
              <div className="flex-1 bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                <p className="text-2xl font-black text-slate-600">{sentimentStats.neutral}</p>
                <p className="text-xs font-bold text-slate-500 uppercase">Neutral</p>
              </div>
              <div className="flex-1 bg-red-50 p-4 rounded-xl border border-red-100 text-center">
                <p className="text-2xl font-black text-red-600">{sentimentStats.negative}</p>
                <p className="text-xs font-bold text-red-800 uppercase">Negative</p>
              </div>
            </div>
          </section>

          {/* Visitors & Sources */}
          <section>
            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4 flex items-center gap-2">
              <MapPin size={20} className="text-rose-500" />
              Physical Visitors & Leads Captured
            </h3>
            <div className="flex gap-4">
              <div className="flex-1">
                <p className="text-sm font-bold text-slate-700 mb-2">Visits Logged</p>
                <ul className="space-y-1 text-sm">
                  {Object.entries(visitorsToday).map(([loc, count]) => (
                    <li key={loc} className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-600">{loc}</span>
                      <span className="font-bold text-slate-800">{count}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-slate-700 mb-2">Digital Leads (Sources)</p>
                <ul className="space-y-1 text-sm">
                  {Object.entries(leadsCapturedToday).length === 0 ? (
                    <li className="text-slate-400 italic">No new leads today</li>
                  ) : Object.entries(leadsCapturedToday).map(([src, count]) => (
                    <li key={src} className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-600">{src}</span>
                      <span className="font-bold text-slate-800">{count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>

        {/* Lookahead */}
        <section>
          <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4 flex items-center gap-2">
            <Calendar size={20} className="text-teal-500" />
            Upcoming Actions (Next 7 Days)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm font-bold text-slate-700 mb-3 bg-teal-50 text-teal-800 px-3 py-1 rounded-lg inline-block">Scheduled Follow-ups ({lookahead.followUps.length})</p>
              <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl">
                <ul className="divide-y divide-slate-100">
                  {lookahead.followUps.length === 0 && <li className="p-3 text-sm text-slate-500">None scheduled.</li>}
                  {lookahead.followUps.map(s => (
                    <li key={s.studentNumber} className="p-3 text-sm flex justify-between items-center hover:bg-slate-50">
                      <div>
                        <p className="font-semibold text-slate-800">{s.fullName}</p>
                        <p className="text-xs text-slate-500">Agent: {s.assignedCallCenter || s.councelorName || 'Unassigned'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-indigo-600">{new Date(s.nextFollowUpDate).toLocaleDateString()}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-700 mb-3 bg-rose-50 text-rose-800 px-3 py-1 rounded-lg inline-block">Planned Visits ({lookahead.visits.length})</p>
              <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl">
                <ul className="divide-y divide-slate-100">
                  {lookahead.visits.length === 0 && <li className="p-3 text-sm text-slate-500">None scheduled.</li>}
                  {lookahead.visits.map(s => (
                    <li key={s.studentNumber} className="p-3 text-sm flex justify-between items-center hover:bg-slate-50">
                      <div>
                        <p className="font-semibold text-slate-800">{s.fullName}</p>
                        <p className="text-xs text-slate-500">Agent: {s.assignedCallCenter || s.councelorName || 'Unassigned'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-rose-600">{new Date(s.plannedVisitDate).toLocaleDateString()}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default DailyReport;

import React, { useState } from 'react';
import {
  BookOpen, LayoutDashboard, Users, Phone, MessageCircle,
  Bell, Flame, Trophy, Kanban, Mail, Calendar, FileText,
  Settings, ChevronDown, ChevronRight, Search, ExternalLink,
  CheckCircle, Star, Zap, Shield, HelpCircle, AlertTriangle
} from 'lucide-react';

// ─── Data ────────────────────────────────────────────────────────

const ALL_SECTIONS = [
  {
    id: 'dashboard',
    icon: LayoutDashboard,
    color: 'from-pink-500 to-rose-600',
    bg: 'bg-pink-50',
    border: 'border-pink-100',
    title: 'Dashboard',
    roles: ['Admin', 'Counselor', 'Counsellor', 'CallCenter', 'Call Center', 'Agent'],
    summary: 'Your home screen showing real-time key metrics and quick access to follow-ups.',
    steps: [
      { heading: 'Modular Widgets', body: 'The dashboard now features modular widgets like Academic Level Distribution, Weekly Goal Tracker, and Achievement Journey. These are configured by your Admin based on your specific role.' },
      { heading: 'Follow-up Today', body: 'Students with a follow-up scheduled for today appear in a priority card at the top. Click any student to open their details or call them directly.' },
      { heading: 'Visiting Today', body: 'Students whose planned visit date is today are highlighted. You can mark visits as completed directly from this list.' },
      { heading: 'Agent Leaderboard Widget', body: 'The leaderboard widget on the right shows this week\'s top performers. Use the "📞 Call Center" / "🎓 Counselors" tabs to switch between the two boards.' },
      { heading: 'Customizable Layout', body: 'Administrators can enable or disable specific widgets (e.g., charts, goal trackers) for each user role to keep the interface clean and relevant.' },
    ],
    tips: ['Click the 🔔 bell icon in the top header to see upcoming follow-up alerts at any time.', 'The ☎️ phone button in the header opens the global dialer pad.']
  },
  {
    id: 'students',
    icon: Users,
    color: 'from-blue-500 to-indigo-600',
    bg: 'bg-blue-50',
    border: 'border-blue-100',
    title: 'Student Directory',
    roles: ['Admin', 'Counselor', 'CallCenter', 'Call Center', 'Agent'],
    summary: 'Browse, search, filter, and manage all students in the system.',
    steps: [
      { heading: 'Searching', body: 'Type any name, phone number, or email in the search bar at the top. Results filter instantly.' },
      { heading: 'Filters', body: 'Use the filter dropdowns to narrow by Program, Zone, Source, Status, or Follow-up date. Combine multiple filters.' },
      { heading: 'Call a Student', body: 'Click the ☎️ phone icon on a student row to open the dialer pre-filled with their number.' },
      { heading: 'WhatsApp', body: 'Click the WhatsApp icon to open the messaging modal. Choose between a fixed template (official API) or a custom message (opens WhatsApp Web/App).' },
      { heading: 'Log a Call', body: 'Click the "Log Call" button on a student to record a call status (Interested, No Answer, Follow-up Required, etc.) and add remarks.' },
      { heading: 'Edit Student', body: 'Click the ✏️ edit icon to update student details, change their counselor, set a follow-up date, or mark them as Admitted.' },
      { heading: 'Agent Restrictions', body: 'Agents are strictly limited to viewing and managing students they have personally sourced. Access to students from other sources is automatically restricted to ensure data privacy.' },
      { heading: 'Lead Score Badge', body: 'Each student shows a 🔥 Hot / ⚡ Warm / ❄️ Cold badge calculated automatically from their call history and visit records.' },
    ],
    tips: ['Hot leads (🔥) have a score ≥ 70. Focus on these first.', 'Admins and Counselors can use the "My Students" filter to see all leads they are responsible for (both assigned and sourced).']
  },
  {
    id: 'calls',
    icon: Phone,
    color: 'from-green-500 to-emerald-600',
    bg: 'bg-green-50',
    border: 'border-green-100',
    title: 'Dialer & Call Logging',
    roles: ['Admin', 'Counselor', 'CallCenter', 'Call Center', 'Agent'],
    summary: 'Make calls using the integrated SIP dialer and log every interaction automatically.',
    steps: [
      { heading: 'Opening the Dialer', body: 'Click the ☎️ phone button in the top-right header, or click the phone icon on any student row. The dialer opens pre-filled with their number.' },
      { heading: 'Dialing', body: 'Type or paste a number, then click the green call button. The system connects via your Issabel PBX extension.' },
      { heading: 'During a Call', body: 'Use the keypad for DTMF tones (IVR menus). You can hold, transfer, or end the call using the on-screen buttons.' },
      { heading: 'Call Transfer', body: 'During a call, click "Transfer" and enter the target extension number to forward the call to a colleague.' },
      { heading: 'Logging a Call', body: 'After a call, a log form appears (or you can open it manually). Select a status: Interested, No Answer, Busy, Follow-up Required, etc., and add your notes.' },
      { heading: 'Automatic Timeline', body: 'Every logged call is time-stamped and appended to the student\'s history so all team members can see the full interaction history.' },
    ],
    tips: ['Call logs are permanent and cannot be deleted — always add accurate notes.', 'Your extension number is set by your Admin in the Users section.']
  },
  {
    id: 'whatsapp',
    icon: MessageCircle,
    color: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-100',
    title: 'WhatsApp Messaging',
    roles: ['Admin', 'Counselor', 'CallCenter', 'Call Center', 'Agent'],
    summary: 'Send template messages via the Meta API or custom messages directly via WhatsApp Web/App.',
    steps: [
      { heading: 'Opening the Modal', body: 'Click the WhatsApp icon (green) on any student row from the Dashboard or Student Directory.' },
      { heading: 'Fixed Message Tab', body: 'Sends a pre-approved WhatsApp Business template (like a location message). This uses the Meta Cloud API and works anytime, even outside the 24-hour window.' },
      { heading: 'Custom Message Tab', body: 'Type any message in the text box. Click "Open in WhatsApp Web" or "Open in WhatsApp App" — this opens WhatsApp on your browser/phone with the message pre-filled. You send it manually.' },
      { heading: 'Insert Location', body: 'In the Custom Message tab, click the "📍 Insert Location" button to auto-add the college\'s Google Maps link to your message.' },
      { heading: 'Message History', body: 'Every WhatsApp interaction (template sent or custom message opened) is automatically logged in the student\'s activity timeline.' },
    ],
    tips: ['Custom messages bypass the Meta 24-hour restriction because you are sending from your own WhatsApp.', 'Always click "Send" in WhatsApp after the browser opens — the system only logs that you initiated it.']
  },
  {
    id: 'notifications',
    icon: Bell,
    color: 'from-amber-500 to-orange-600',
    bg: 'bg-amber-50',
    border: 'border-amber-100',
    title: 'Follow-up Notifications',
    roles: ['Admin', 'Counselor', 'CallCenter', 'Call Center', 'Agent'],
    summary: 'Get real-time alerts for upcoming and overdue student follow-ups.',
    steps: [
      { heading: 'Notification Bell', body: 'The 🔔 bell icon in the top-right header shows a red badge with the count of pending alerts.' },
      { heading: 'Upcoming Follow-ups', body: 'Students whose follow-up is due within the next 90 minutes appear in the Upcoming section with a countdown timer.' },
      { heading: 'Overdue Follow-ups', body: 'Students who were scheduled for a follow-up that has already passed appear in red under the Overdue section.' },
      { heading: 'Auto-refresh', body: 'The bell checks for new alerts every 60 seconds automatically. A soft chime plays when new alerts arrive.' },
      { heading: 'Setting a Follow-up', body: 'Open a student\'s edit page and set the "Next Follow-up Date" field. The system will then alert you at the right time.' },
    ],
    tips: ['Allow browser notifications for this site for the best experience.', 'Overdue follow-ups remain visible until you complete them or reschedule.']
  },
  {
    id: 'leadscore',
    icon: Flame,
    color: 'from-red-500 to-orange-600',
    bg: 'bg-red-50',
    border: 'border-red-100',
    title: 'Lead Scoring',
    roles: ['Admin', 'Counselor', 'CallCenter', 'Call Center', 'Agent'],
    summary: 'Automatic scoring system that ranks how likely each student is to enroll.',
    steps: [
      { heading: 'Score Badge', body: 'Every student shows a badge: 🔥 Hot (score ≥ 70), ⚡ Warm (40–69), or ❄️ Cold (below 40).' },
      { heading: 'How Score is Calculated', body: 'Starting at 40 base points: +15 for answering/showing interest, −5 for no answer/busy, +20 for a scheduled visit, +30 for a completed visit, +10 for having a follow-up date, −20 if not contacted in 7+ days.' },
      { heading: 'Using Scores', body: 'Sort the student list by lead tier to prioritize your call queue. Always call Hot leads first, then Warm.' },
      { heading: 'Score Recalculation', body: 'Scores update automatically every time a call or visit is logged. You can also manually trigger a recalculation from the student\'s edit page.' },
    ],
    tips: ['A Cold lead is not lost — re-engage them with a WhatsApp message or a personal call to boost their score.']
  },
  {
    id: 'pipeline',
    icon: Kanban,
    color: 'from-violet-500 to-purple-600',
    bg: 'bg-violet-50',
    border: 'border-violet-100',
    title: 'Pipeline Board',
    roles: ['Admin', 'Counselor', 'CallCenter', 'Call Center', 'Agent'],
    summary: 'Visual drag-and-drop Kanban board to track every student\'s journey through the enrollment funnel.',
    steps: [
      { heading: 'Stages', body: 'The board has 5 columns: New Lead → Contacted → Interested → Visit Scheduled → Admitted.' },
      { heading: 'Drag & Drop', body: 'Grab any student card and drag it to a new column to update their stage. The database updates instantly.' },
      { heading: 'Student Cards', body: 'Each card shows the student\'s name, phone, program, lead tier badge, and next follow-up date.' },
      { heading: 'Navigation', body: 'Click the → arrow on any card to go directly to that student\'s edit page.' },
      { heading: 'Filtering by Role', body: 'Call Center agents see students assigned for calls. Agents see their sourced leads. Counselors see their assigned students. Admins see everyone.' },
    ],
    tips: ['Keep the Pipeline board open during team meetings to quickly discuss each student\'s status.', 'Moving a student to "Admitted" now automatically updates their admission status and records the current date.']
  },
  {
    id: 'leaderboard',
    icon: Trophy,
    color: 'from-amber-400 to-yellow-500',
    bg: 'bg-amber-50',
    border: 'border-amber-100',
    title: 'Leaderboard',
    roles: ['Admin', 'Counselor', 'CallCenter', 'Call Center', 'Agent'],
    summary: 'Real-time rankings showing top-performing call center agents and counselors.',
    steps: [
      { heading: 'Call Center Tab', body: 'Shows rankings by: calls logged today/this week, interested leads generated, visits scheduled, and admissions — combined into a point score.' },
      { heading: 'Counselors Tab', body: 'Shows rankings by: visits this month, completed visits, new leads, hot leads, and total admissions.' },
      { heading: 'Time Periods', body: 'Toggle between Today, This Week, and This Month to see how rankings change over different periods.' },
      { heading: 'Answer Rate', body: 'The answer rate % shows how many of an agent\'s calls were answered. Green ≥ 70%, Amber ≥ 50%, Red below 50%.' },
      { heading: 'Dashboard Widget', body: 'A compact leaderboard widget also appears on the Dashboard. Use the tab buttons to switch between Call Center and Counselor views.' },
    ],
    tips: ['Rankings auto-refresh when you click the ↻ button.', 'Points system: Calls ×2, Interested leads ×8, Visits ×5, Admissions ×10 (Call Center board).']
  },
  {
    id: 'reports',
    icon: FileText,
    color: 'from-teal-500 to-cyan-600',
    bg: 'bg-teal-50',
    border: 'border-teal-100',
    title: 'Reports',
    roles: ['Admin', 'Counselor'],
    summary: 'Download CSV reports for data analysis and performance reviews.',
    steps: [
      { heading: 'Raw Student Dump', body: 'Exports all student records with every field. Use this for custom Excel analysis.' },
      { heading: 'Counselor Performance', body: 'Summary of each counselor\'s lead count, admissions, and visit conversions.' },
      { heading: 'Source Distribution', body: 'Breaks down how students were acquired (Agent, Website, Walk-in, etc.).' },
      { heading: 'Program Distribution', body: 'Shows the count of students interested in each study program.' },
      { heading: 'Zone Distribution', body: 'Geographic breakdown of students by zone.' },
    ],
    tips: ['Filter by date range before downloading for period-specific reports.', 'CSV files open directly in Excel or Google Sheets.']
  },
  {
    id: 'booking',
    icon: Calendar,
    color: 'from-indigo-500 to-blue-600',
    bg: 'bg-indigo-50',
    border: 'border-indigo-100',
    title: 'Public Appointment Booking',
    roles: ['Admin', 'Counselor'],
    summary: 'Share a personal booking link so students can self-schedule visits without calling.',
    steps: [
      { heading: 'Your Booking Link', body: 'Every user has a unique link: [your-site]/book/[username]. Share this with prospective students via WhatsApp, email, or social media.' },
      { heading: 'What Students See', body: 'A clean form asking for name, phone, email, program of interest, preferred visit date, and optional notes.' },
      { heading: 'Automatic Registration', body: 'On submission, if the student doesn\'t exist, a new student record is created automatically with your name as counselor. If they already exist, a visit is added to their record.' },
      { heading: 'Pipeline Stage', body: 'New bookings automatically set the student\'s pipeline stage to "Visit Scheduled".' },
    ],
    tips: ['Add your booking link to your college\'s website or WhatsApp Business profile for 24/7 self-service bookings.']
  },
  {
    id: 'email',
    icon: Mail,
    color: 'from-blue-400 to-sky-600',
    bg: 'bg-sky-50',
    border: 'border-sky-100',
    title: 'Email Campaigns',
    roles: ['Admin'],
    summary: 'Send emails directly to students and configure your SMTP server.',
    steps: [
      { heading: 'SMTP Setup', body: 'Go to Admin → Email Settings. Enter your SMTP Host (e.g. smtp.gmail.com), port (587), your email, and the Gmail App Password (not your regular password).' },
      { heading: 'Generating App Password', body: 'In Gmail: Account → Security → 2-Step Verification → App Passwords. Generate one for "Mail". Use that 16-character code as the password.' },
      { heading: 'Install Nodemailer', body: 'On your Plesk server, run: npm install nodemailer in the server folder and restart the Node.js app.' },
      { heading: 'Sending Emails', body: 'After setup, you can send emails to individual students from their profile or use the "Send Test Email" in Email Settings to verify your config.' },
    ],
    tips: ['Always send a test email first before sending to real students.', 'Email sending is logged in the student\'s activity history automatically.']
  },
  {
    id: 'admin',
    icon: Settings,
    color: 'from-slate-500 to-gray-600',
    bg: 'bg-slate-50',
    border: 'border-slate-100',
    title: 'Admin Settings',
    roles: ['Admin'],
    summary: 'Manage users, roles, integrations, and system-wide configuration.',
    steps: [
      { heading: 'User Management', body: 'Go to Admin → Users to create, edit, or deactivate user accounts. Assign roles and SIP extensions for the dialer.' },
      { heading: 'Role Permissions', body: 'Go to Admin → Roles to define custom permissions for each role. You can toggle specific Menu items and Dashboard Widgets for each role independently.' },
      { heading: 'Widget Configuration', body: 'Admins can now customize the dashboard for every role by selecting which widgets (Academic Levels, Goal Tracker, etc.) should be visible. This allows for a role-specific, clean dashboard experience.' },
      { heading: 'Dialer Settings', body: 'Configure your Issabel AMI host, port, username, and password. Test the connection before saving.' },
      { heading: 'WhatsApp Settings', body: 'Enter your Meta Cloud API credentials: Phone ID, Access Token, and Template Name. See the Setup Guide tab for step-by-step instructions.' },
      { heading: 'Email Settings', body: 'Configure SMTP for outbound email. Use the Test Email tab to verify the connection.' },
      { heading: 'Activity Log', body: 'Full audit trail of all system actions — who did what and when. Filter by user, date, or action type.' },
      { heading: 'Master Data', body: 'Manage Programs, Zones, and Intakes from the Management section in the sidebar.' },
    ],
    tips: ['Only Admins can see the Settings and Activity Log sections.', 'Always restart the Node.js app in Plesk after changing backend settings.']
  },
];

// ─── Components ──────────────────────────────────────────────────

const SectionCard = ({ section, isOpen, onToggle }) => {
  const Icon = section.icon;
  return (
    <div className={`rounded-2xl border ${section.border} overflow-hidden transition-all`}>
      {/* Header */}
      <button
        onClick={onToggle}
        className={`w-full flex items-center gap-4 p-5 text-left hover:opacity-90 transition-opacity ${section.bg}`}
      >
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${section.color} flex items-center justify-center shadow-sm shrink-0`}>
          <Icon size={20} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-slate-800 text-base">{section.title}</div>
          <div className="text-sm text-slate-500 mt-0.5 truncate">{section.summary}</div>
        </div>
        <div className="text-slate-400 shrink-0">
          {isOpen ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
        </div>
      </button>

      {/* Content */}
      {isOpen && (
        <div className="bg-white px-6 py-5 space-y-5 border-t border-slate-100">
          {/* Steps */}
          <div className="space-y-4">
            {section.steps.map((step, i) => (
              <div key={i} className="flex gap-3">
                <div className={`w-6 h-6 rounded-full bg-gradient-to-br ${section.color} text-white flex items-center justify-center text-xs font-black shrink-0 mt-0.5`}>
                  {i + 1}
                </div>
                <div>
                  <div className="font-bold text-slate-800 text-sm">{step.heading}</div>
                  <div className="text-sm text-slate-600 mt-0.5 leading-relaxed">{step.body}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Tips */}
          {section.tips?.length > 0 && (
            <div className={`rounded-xl p-4 ${section.bg} border ${section.border}`}>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider">
                <Zap size={12} /> Pro Tips
              </div>
              <ul className="space-y-1.5">
                {section.tips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Main Page ───────────────────────────────────────────────────

const UserGuide = () => {
  const userRaw = localStorage.getItem('user');
  const user    = userRaw ? JSON.parse(userRaw) : null;
  const role    = user?.role || '';

  const [search, setSearch]   = useState('');
  const [openIds, setOpenIds] = useState(['dashboard']); // dashboard open by default

  const toggle = (id) => setOpenIds(prev =>
    prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
  );

  const expandAll  = () => setOpenIds(visible.map(s => s.id));
  const collapseAll= () => setOpenIds([]);

  // Filter by role and search
  const visible = ALL_SECTIONS.filter(s => {
    const roleMatch = s.roles.includes(role);
    if (!roleMatch) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.title.toLowerCase().includes(q) ||
      s.summary.toLowerCase().includes(q) ||
      s.steps.some(st => st.heading.toLowerCase().includes(q) || st.body.toLowerCase().includes(q))
    );
  });

  const ROLE_LABEL = {
    Admin: { label: 'Administrator', color: 'bg-red-100 text-red-700 border-red-200', icon: Shield },
    Counselor: { label: 'Counselor', color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: Star },
    Counsellor: { label: 'Counselor', color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: Star },
    CallCenter: { label: 'Call Center Agent', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: Phone },
    'Call Center': { label: 'Call Center Agent', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: Phone },
    Agent: { label: 'Agent', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: Users },
  };
  const roleInfo = ROLE_LABEL[role] || { label: role, color: 'bg-slate-100 text-slate-700 border-slate-200', icon: HelpCircle };
  const RoleIcon = roleInfo.icon;

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Page Header */}
      <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-700 px-8 py-10 text-white">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shadow-lg">
              <BookOpen size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight">User Guide</h1>
              <p className="text-indigo-200 text-sm mt-1">Everything you need to know to use the LMS effectively</p>
            </div>
          </div>

          {/* Role Badge */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur border border-white/20 rounded-full px-4 py-1.5">
              <RoleIcon size={14} className="text-indigo-200" />
              <span className="text-sm font-bold text-white">Viewing as: {roleInfo.label}</span>
            </div>
            <div className="text-indigo-200 text-xs">
              Showing {visible.length} of {ALL_SECTIONS.length} sections relevant to your role
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8">

        {/* Quick Role Summary */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <RoleIcon size={16} className="text-indigo-500" />
            <span className="font-bold text-slate-800 text-sm">Your Role: {roleInfo.label}</span>
          </div>
          <div className="text-sm text-slate-600 leading-relaxed">
            {role === 'Admin' && 'As an Administrator, you have full access to all features including user management, system settings, activity logs, and all integrations. You can see and manage every student in the system.'}
            {(role === 'Counselor' || role === 'Counsellor') && 'As a Counselor, you can manage your assigned students, schedule visits, log interactions, and track your pipeline. You can generate reports and use the appointment booking link.'}
            {(role === 'CallCenter' || role === 'Call Center') && 'As a Call Center Agent, you can view and call students assigned to you, log call outcomes, send WhatsApp messages, and track follow-ups. Your performance is tracked on the Call Center Leaderboard.'}
            {role === 'Agent' && 'As an Agent, you are restricted to managing only the students you have personally sourced. You can track your pipeline, log calls, and monitor your sourced leads via a simplified, focused dashboard.'}
          </div>
        </div>

        {/* Search + Controls */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search topics, steps, tips..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 shadow-sm"
            />
          </div>
          <div className="flex gap-2">
            <button onClick={expandAll}
              className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 shadow-sm transition-colors">
              Expand All
            </button>
            <button onClick={collapseAll}
              className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 shadow-sm transition-colors">
              Collapse All
            </button>
          </div>
        </div>

        {/* Search empty state */}
        {search && visible.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <HelpCircle size={40} className="mx-auto mb-3 opacity-30" />
            <p className="font-semibold">No results for "{search}"</p>
            <p className="text-sm mt-1">Try a different keyword</p>
          </div>
        )}

        {/* Sections */}
        <div className="space-y-3">
          {visible.map(section => (
            <SectionCard
              key={section.id}
              section={section}
              isOpen={openIds.includes(section.id)}
              onToggle={() => toggle(section.id)}
            />
          ))}
        </div>

        {/* Footer note */}
        <div className="mt-10 bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-start gap-3">
          <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-amber-800 text-sm">Need more help?</div>
            <div className="text-sm text-amber-700 mt-1">
              Contact your system Administrator for account issues or to request access to additional features. All actions in the system are logged for audit purposes.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserGuide;

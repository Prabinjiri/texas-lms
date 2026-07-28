import React, { useState, useEffect, useMemo, useRef } from 'react'; 
import axios from 'axios';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { 
  Users, Phone, Calendar, Footprints, CheckCircle, 
  TrendingUp, TrendingDown, Target, Zap, BarChart3, PieChart as PieChartIcon, 
  Search, Plus, ArrowUpRight, Filter, ChevronDown, Download, MessageCircle, Mail, Brain,
  Activity, GraduationCap, Award, PhoneCall, MessageSquare, Sparkles, Shield, Gauge, AlertTriangle
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, LineChart, Line,
  Legend
} from 'recharts';
import ActivityWidget from './components/ActivityWidget';
import WhatsAppModal from './components/WhatsAppModal';
import ViberModal from './components/ViberModal';
import EmailModal from './components/EmailModal';
import LeaderboardWidget from './components/LeaderboardWidget';
import ProgramSummaryWidget from './components/ProgramSummaryWidget';
import ChatbotStatsWidget from './components/ChatbotStatsWidget';
import ProgramSummaryTable from './components/ProgramSummaryTable';
import AdmissionPerformanceWidget from './components/AdmissionPerformanceWidget';
import DepartmentPerformanceWidget from './components/DepartmentPerformanceWidget';
import MyPerformanceWidget from './components/MyPerformanceWidget';
import MyStudentsWidget from './components/MyStudentsWidget';
import WeeklyGoalWidget from './components/WeeklyGoalWidget';
import AchievementJourneyWidget from './components/AchievementJourneyWidget';
import AcademicLevelsWidget from './components/AcademicLevelsWidget';
import CounselorProgramSummaryTable from './components/CounselorProgramSummaryTable';
import WelcomeBanner from './components/WelcomeBanner';
import SupervisorDashboard from './components/SupervisorDashboard';
import GamificationWidget from './components/GamificationWidget';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const cn = (...inputs) => twMerge(clsx(inputs));

const getKathmanduDateString = (date) => {
  if (!date) return '';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const options = { timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit' };
    return new Intl.DateTimeFormat('en-CA', options).format(d);
  } catch (e) {
    console.error(e);
    return '';
  }
};

const MetricCard = ({ title, value, icon: Icon, trend, trendValue, color, description }) => (
  <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
    <div className="flex items-center justify-between mb-2">
      <div className={cn("p-2 rounded-lg", color.replace('bg-', 'bg-opacity-10 text-').replace('500', '600'))}>
        <Icon size={18} />
      </div>
      {trend && (
        <span className={cn("text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-0.5", 
          trend === 'up' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
        )}>
          {trend === 'up' ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
          {trendValue}
        </span>
      )}
    </div>
    <div>
      <h3 className="text-2xl font-bold text-slate-800 tracking-tight leading-none mb-1">{value}</h3>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
      {description && <p className="text-[9px] text-slate-400 font-medium mt-1 leading-tight">{description}</p>}
    </div>
  </div>
);

const SectionHeader = ({ title, subtitle, icon: Icon, actions }) => (
  <div className="flex items-center justify-between gap-4 mb-4">
    <div className="flex items-center gap-2.5">
      {Icon && (
        <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
          <Icon size={16} className="text-slate-600" />
        </div>
      )}
      <div>
        <h2 className="text-base font-bold text-slate-800 tracking-tight leading-none">{title}</h2>
        {subtitle && <p className="text-[10px] text-slate-500 font-medium mt-1 uppercase tracking-tight">{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="flex items-center gap-1.5">{actions}</div>}
  </div>
);

const DEFAULT_WIDGET_ORDER = [
  'widget_supervisor_command_center',
  'widget_stats',
  'widget_program_summary',
  'widget_search',
  'widget_add_student',
  'widget_recent_activity',
  'widget_priority_desk',
  'widget_pipeline',
  'widget_campus_coverage',
  'widget_department_performance',
  'widget_admission_performance',
  'widget_weekly_goals',
  'widget_my_performance',
  'widget_achievement_journey',
  'widget_interest_analysis',
  'widget_program_hotspots',
  'widget_visit_velocity',
  'widget_academic_levels',
  'widget_level_breakdown',
  'widget_lead_sources',
  'widget_interaction_sentiment',
  'widget_leaderboard',
  'widget_callcenter_summary',
  'widget_agent_summary',
  'widget_counselor_summary',
  'widget_program_summary_table',
  'widget_counselor_program_summary',
  'widget_my_students',
  'widget_callcenter_individual',
  'widget_agent_individual',
  'widget_system_status'
];

function Dashboard() {
  const navigate = useNavigate();

  const { openDialer } = useOutletContext();

  const todayStr = useMemo(() => getKathmanduDateString(new Date()), []);
  const tomorrowStr = useMemo(() => {
    const parts = todayStr.split('-').map(Number);
    const localToday = new Date(parts[0], parts[1] - 1, parts[2]);
    const tomorrowDate = new Date(localToday);
    tomorrowDate.setDate(localToday.getDate() + 1);
    return getKathmanduDateString(tomorrowDate);
  }, [todayStr]);

  // Drag-to-scroll horizontal container ref and states
  const scrollContainerRef = useRef(null);
  const [isDraggingScroll, setIsDraggingScroll] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [initialScrollLeft, setInitialScrollLeft] = useState(0);

  const handleScrollMouseDown = (e) => {
    if (e.target.closest('input, textarea, button, select, a, option')) return;
    setIsDraggingScroll(true);
    setDragStartX(e.pageX - scrollContainerRef.current.offsetLeft);
    setInitialScrollLeft(scrollContainerRef.current.scrollLeft);
  };

  const handleScrollMouseMove = (e) => {
    if (!isDraggingScroll) return;
    e.preventDefault();
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - dragStartX) * 1.5; // Drag scroll multiplier
    scrollContainerRef.current.scrollLeft = initialScrollLeft - walk;
  };

  const handleScrollMouseUpOrLeave = () => {
    setIsDraggingScroll(false);
  };

  // ... existing state ...
  const [stats, setStats] = useState({
    totalStudents: 0,
    visitedStudents: 0,
    totalVisits: 0,
    totalCalls: 0,
    scheduledVisits: 0,
    completedVisits: 0,
    cancelledVisits: 0,
    physicalVisits: 0,
    callVisits: 0,
    messageVisits: 0,
    greenZone: 0,
    yellowZone: 0,
    redZone: 0,
    admittedCount: 0,
    zoneDistribution: [],
    programDistribution: [],
    sourceDistribution: [],
    programZoneDistribution: [],
    visitingToday: 0,
    followUpToday: 0,
    visitingTomorrow: 0,
    thisWeek: 0
  });

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

  const conversionData = useMemo(() => {
    const totalLeads = Number(stats.totalStudents || 0);
    const totalCalls = Number(stats.totalCalls || 0);
    const visited = Number(stats.visitedStudents || 0);
    const admitted = Number(stats.admittedCount || 0);

    return [
      { name: 'Total Leads', value: totalLeads, fill: '#6366f1' },
      { name: 'Contacted', value: Math.min(totalCalls, totalLeads), fill: '#8b5cf6' },
      { name: 'Visited', value: visited, fill: '#10b981' },
      { name: 'Admitted', value: admitted, fill: '#ec4899' },
    ];
  }, [stats]);

  const zonePieData = useMemo(() => [
    { name: `Interested (Green: ${stats.greenZone || 0})`, value: stats.greenZone || 0, color: '#10b981' },
    { name: `Confused (Yellow: ${stats.yellowZone || 0})`, value: stats.yellowZone || 0, color: '#f59e0b' },
    { name: `Not Interested (Red: ${stats.redZone || 0})`, value: stats.redZone || 0, color: '#ef4444' },
    { name: `Admitted (${stats.admittedCount || 0})`, value: stats.admittedCount || 0, color: '#6366f1' },
  ], [stats]);

  const programChartData = useMemo(() => {
    const sourceData = Array.isArray(stats.programDistribution) && stats.programDistribution.length > 0
      ? stats.programDistribution
      : (Array.isArray(stats.programZoneDistribution)
        ? stats.programZoneDistribution.map(item => ({
            name: item.program || 'Unknown Program',
            count: Array.isArray(item.zones)
              ? item.zones.reduce((sum, zone) => sum + Number(zone?.count || 0), 0)
              : 0
          }))
        : []);

    return sourceData
      .filter(item => item && (Number(item.count) > 0 || item.name))
      .map(item => ({
        name: item.name && item.name.length > 10 ? item.name.substring(0, 10) + '...' : (item.name || 'Unknown'),
        fullName: item.name || 'Unknown Program',
        count: Number(item.count || 0)
      }));
  }, [stats]);

  const visitTrendData = useMemo(() => [
    { name: 'Today', value: Number(stats.visitingToday || 0) },
    { name: 'Tomorrow', value: Number(stats.visitingTomorrow || 0) },
    { name: 'This Week', value: Number(stats.thisWeek || 0) },
  ], [stats]);

  const [user, setUser] = useState(null);
  const [searchPhone, setSearchPhone] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Call Center and Agent Summaries state
  const [callCenterSummary, setCallCenterSummary] = useState([]);
  const [agentSummary, setAgentSummary] = useState([]);
  const [counselorSummary, setCounselorSummary] = useState([]);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [allZones, setAllZones] = useState([]);
  const [levelSummary, setLevelSummary] = useState([]);
  const [callCenterDashboardData, setCallCenterDashboardData] = useState({ stats: { totalAssigned: 0, called: 0, leftToCall: 0, visitingToday: 0, visitingTomorrow: 0, thisWeek: 0, upcomingVisits: 0 }, students: [] });

  const [inlineCallNotes, setInlineCallNotes] = useState({});
  const [plannedVisitDates, setPlannedVisitDates] = useState({});
  const [specialCallFilter, setSpecialCallFilter] = useState('');
  const [visitFilter, setVisitFilter] = useState(''); // 'YYYY-MM-DD' to filter by date
  const [visitFilterTo, setVisitFilterTo] = useState(''); // 'YYYY-MM-DD' for date range end
  const [dashboardCurrentPage, setDashboardCurrentPage] = useState(1);
  const [dashboardItemsPerPage, setDashboardItemsPerPage] = useState(7);
  const [showVisitDetails, setShowVisitDetails] = useState(false);
  const [callStatusFilter, setCallStatusFilter] = useState('all'); // 'all' | 'uncalled' | 'called' | 'not_received'
  const [inlineCallStatus, setInlineCallStatus] = useState({});

  const getStudentActivity = React.useCallback((s) => {
    let hasActivityInRange = false;
    let relevantCalls = s.calls || [];

    if (visitFilter && !['followup_today', 'this_week', 'all_upcoming'].includes(visitFilter)) {
      const checkDateInRange = (dateStr) => {
        if (!dateStr) return false;
        if (visitFilterTo) return dateStr >= visitFilter && dateStr <= visitFilterTo;
        return dateStr === visitFilter;
      };

      const eDate = getKathmanduDateString(s.entryDate);
      const pvDate = getKathmanduDateString(s.plannedVisitDate);
      const fuDate = getKathmanduDateString(s.nextFollowUpDate);
      
      const entryInRange = checkDateInRange(eDate);
      const pvInRange = checkDateInRange(pvDate);
      const fuInRange = checkDateInRange(fuDate);
      
      relevantCalls = (s.calls || []).filter(call => {
        return checkDateInRange(getKathmanduDateString(call.callDate));
      });

      hasActivityInRange = entryInRange || pvInRange || fuInRange || relevantCalls.length > 0;
    } else if (visitFilter === 'followup_today') {
       const fuDate = getKathmanduDateString(s.nextFollowUpDate);
       hasActivityInRange = fuDate === todayStr;
    } else if (visitFilter === 'this_week' || visitFilter === 'all_upcoming') {
        const pvDate = getKathmanduDateString(s.plannedVisitDate);
        if (pvDate) {
            const parts = todayStr.split('-').map(Number);
            const localToday = new Date(parts[0], parts[1] - 1, parts[2]);
            const dayOfWeek = localToday.getDay();
            const sundayDate = new Date(localToday);
            sundayDate.setDate(localToday.getDate() - dayOfWeek);
            const sundayStr = getKathmanduDateString(sundayDate);
            const fridayDate = new Date(localToday);
            fridayDate.setDate(localToday.getDate() - dayOfWeek + 5);
            const fridayStr = getKathmanduDateString(fridayDate);

            if (visitFilter === 'this_week') {
                hasActivityInRange = pvDate >= sundayStr && pvDate <= fridayStr;
            } else {
                hasActivityInRange = pvDate >= todayStr;
            }
        }
    } else {
        hasActivityInRange = true;
    }

    const sortedCalls = [...relevantCalls].sort((a, b) => new Date(a.callDate) - new Date(b.callDate));
    
    return {
      hasActivityInRange,
      lastCall: sortedCalls.length > 0 ? sortedCalls[sortedCalls.length - 1] : null,
      relevantCount: sortedCalls.length
    };
  }, [visitFilter, visitFilterTo, todayStr]);

  const filteredDashboardStudents = useMemo(() => {
    return callCenterDashboardData.students
      .filter(s => {
        const { hasActivityInRange, lastCall, relevantCount } = getStudentActivity(s);

        const isAdmitted = s.zone?.name?.toLowerCase() === 'admitted';
        const isRedZone = s.zone?.name?.toLowerCase() === 'red';
        const isExcludedFromFollowups = isAdmitted || isRedZone;

        if (specialCallFilter === 'overdue') {
          if (isExcludedFromFollowups) return false;
          const fuDate = getKathmanduDateString(s.nextFollowUpDate);
          const isRedTier = (s.leadTier || '').trim().toLowerCase() === 'hot';
          if (!fuDate || fuDate >= todayStr || !isRedTier) return false;
        } else if (specialCallFilter === 'stale') {
          if (isExcludedFromFollowups) return false;
          const entryDate = getKathmanduDateString(s.createdAt || s.entryDate);
          if (!entryDate) return false;
          const diffDaysEntry = (new Date(todayStr) - new Date(entryDate)) / (1000 * 60 * 60 * 24);
          if (diffDaysEntry < 7) return false;
          if (relevantCount > 0) {
            const callDate = getKathmanduDateString(lastCall.callDate);
            const diffDaysCall = (new Date(todayStr) - new Date(callDate)) / (1000 * 60 * 60 * 24);
            if (diffDaysCall < 7) return false;
          }
        }

        // Exclude admitted and red zone from followup_today filter
        if (visitFilter === 'followup_today' && isExcludedFromFollowups) {
          return false;
        }

        // 1. Visit / date filter
        if (!hasActivityInRange) return false;

        // 2. Call status filter
        if (callStatusFilter === 'uncalled') {
          return relevantCount === 0;
        }
        if (callStatusFilter === 'called') {
          if (!lastCall) return false;
          const status = (lastCall.callStatus || '').trim().toLowerCase();
          return status !== 'call not received' && status !== 'no answer' && status !== 'busy';
        }
        if (callStatusFilter === 'called_any') {
          return relevantCount > 0;
        }
        if (callStatusFilter === 'not_received') {
          if (!lastCall) return false;
          const status = (lastCall.callStatus || '').trim().toLowerCase();
          return status === 'call not received' || status === 'no answer' || status === 'busy';
        }
        if (callStatusFilter === 'green') {
          return s.zone?.name === 'Green';
        }
        if (callStatusFilter === 'yellow') {
          return s.zone?.name === 'Yellow';
        }
        if (callStatusFilter === 'red') {
          return s.zone?.name === 'Red';
        }
        if (callStatusFilter === 'admitted') {
          return !!s.isAdmitted;
        }
        if (callStatusFilter === 'visited') {
          return s.visits && s.visits.length > 0;
        }

        return true;
      })
      .sort((a, b) => {
        const aHasNoCallOrNote = !a.calls || a.calls.length === 0 || !a.calls[a.calls.length - 1]?.callRemarks || typeof a.calls[a.calls.length - 1].callRemarks !== 'string' || !a.calls[a.calls.length - 1].callRemarks.trim();
        const bHasNoCallOrNote = !b.calls || b.calls.length === 0 || !b.calls[b.calls.length - 1]?.callRemarks || typeof b.calls[b.calls.length - 1].callRemarks !== 'string' || !b.calls[b.calls.length - 1].callRemarks.trim();

        if (aHasNoCallOrNote && !bHasNoCallOrNote) return -1;
        if (!aHasNoCallOrNote && bHasNoCallOrNote) return 1;

        const aCallsCount = a.calls?.length || 0;
        const bCallsCount = b.calls?.length || 0;
        if (aCallsCount !== bCallsCount) {
          return aCallsCount - bCallsCount;
        }

        const aVisit = getKathmanduDateString(a.plannedVisitDate);
        const aFollow = getKathmanduDateString(a.nextFollowUpDate);
        const bVisit = getKathmanduDateString(b.plannedVisitDate);
        const bFollow = getKathmanduDateString(b.nextFollowUpDate);

        const aIsToday = aVisit === todayStr || aFollow === todayStr;
        const bIsToday = bVisit === todayStr || bFollow === todayStr;

        if (aIsToday && !bIsToday) return -1;
        if (!aIsToday && bIsToday) return 1;
        return 0;
      });
  }, [callCenterDashboardData.students, visitFilter, visitFilterTo, getStudentActivity, callStatusFilter, specialCallFilter, todayStr]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Dialer state
  const [dialerLoading, setDialerLoading] = useState({});
  const [dialerToast, setDialerToast] = useState(null); // { type: 'success'|'error', message }
  const [emailModalStudent, setEmailModalStudent] = useState(null);

  const [extensionOverride, setExtensionOverride] = useState(''); // fallback if user has no extension stored

  // Update remarks modal
  const [updateRemarksModal, setUpdateRemarksModal] = useState(false);
  const [selectedStudentForRemarks, setSelectedStudentForRemarks] = useState(null);
  const [remarks, setRemarks] = useState('');

  // View Student Modal state
  const [viewModal, setViewModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const openViewModal = (student) => {
    setSelectedStudent(student);
    setViewModal(true);
  };
  const closeViewModal = () => {
    setViewModal(false);
    setSelectedStudent(null);
  };

  const userRole = user?.role?.trim();
  const normalizedRole = userRole?.toLowerCase();
  const isCallCenter = normalizedRole === 'callcenter' || normalizedRole === 'call center';
  const isAgent = normalizedRole === 'agent';
  const canEdit = normalizedRole === 'admin' || (!isCallCenter && !isAgent);

  const agentIndividualSummary = useMemo(() => {
    if (!user || !Array.isArray(agentSummary) || agentSummary.length === 0) {
      return {
        totalReferrals: 0,
        greenZone: 0,
        yellowZone: 0,
        redZone: 0,
        admittedCount: 0,
        collegeVisited: 0
      };
    }

    const currentAgent = agentSummary.find(a => a.name?.trim() === user.fullName?.trim());
    return currentAgent ? {
      totalReferrals: currentAgent.totalReferrals || 0,
      greenZone: currentAgent.greenZone || 0,
      yellowZone: currentAgent.yellowZone || 0,
      redZone: currentAgent.redZone || 0,
      admittedCount: currentAgent.admittedCount || 0,
      collegeVisited: currentAgent.collegeVisited || 0
    } : {
      totalReferrals: 0,
      greenZone: 0,
      yellowZone: 0,
      redZone: 0,
      admittedCount: 0,
      collegeVisited: 0
    };
  }, [agentSummary, user]);

  const hasWidgetAccess = (widgetKey) => {
    if (normalizedRole === 'admin') return true;

    if (user?.permissions && Array.isArray(user.permissions)) {
      const hasWidgetPermissions = user.permissions.some(p => p.startsWith('widget_'));
      if (!hasWidgetPermissions) {
        // Legacy roles without explicit widget permissions still see the default dashboard.
        return true;
      }
      return user.permissions.includes(widgetKey);
    }

    // If the user does not have a permissions array, allow the standard widget set.
    return true;
  };

  const explicitWidgetKeys = user?.permissions && Array.isArray(user.permissions)
    ? user.permissions.filter(p => p.startsWith('widget_'))
    : [];

  const orderedWidgetKeys = explicitWidgetKeys.length > 0
    ? explicitWidgetKeys.filter(hasWidgetAccess)
    : DEFAULT_WIDGET_ORDER.filter(hasWidgetAccess);

  const rawFinalWidgetKeys = orderedWidgetKeys.length > 0
    ? orderedWidgetKeys
    : DEFAULT_WIDGET_ORDER.filter(hasWidgetAccess);

  // Deduplicate: If both widget_quick_actions and widget_add_student are assigned, only keep widget_quick_actions
  const finalWidgetKeys = rawFinalWidgetKeys.includes('widget_quick_actions') && rawFinalWidgetKeys.includes('widget_add_student')
    ? rawFinalWidgetKeys.filter(k => k !== 'widget_add_student')
    : rawFinalWidgetKeys;

  React.useEffect(() => {
    console.debug('Dashboard render', {
      user,
      explicitWidgetKeys,
      orderedWidgetKeys,
      finalWidgetKeys,
      hasWidgetPermissions: user?.permissions?.some(p => p.startsWith('widget_')) || false,
    });
  }, [user, explicitWidgetKeys.length, orderedWidgetKeys.length, finalWidgetKeys.length]);

  const renderWidget = (widgetKey) => {
    switch (widgetKey) {
      case 'widget_supervisor_command_center':
        return (
          <div key={widgetKey} className="col-span-12">
            <SupervisorDashboard />
          </div>
        );
      case 'widget_stats':
        return (
          <div key={widgetKey} className="col-span-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 mt-2">
              <div>
                <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-1">
                  Analytics <span className="text-indigo-600">Overview</span>
                </h1>
              </div>
              <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
                <div className="px-3 py-1 text-right border-r border-slate-100">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">System Date</p>
                  <p className="text-xs font-bold text-slate-700">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                </div>
                {(hasWidgetAccess('widget_add_student') || hasWidgetAccess('widget_quick_actions')) && (
                  <button 
                    onClick={() => navigate('/students/add')}
                    className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold text-xs transition-all shadow-sm active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Student
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              <MetricCard 
                title="Total Leads" 
                value={stats.totalStudents} 
                icon={Users} 
                color="bg-indigo-600 text-indigo-600"
                trend="up"
                trendValue="12%"
                description="Total registered students"
                gradient="from-indigo-50 to-white"
              />
              <MetricCard 
                title="Admitted" 
                value={stats.admittedCount} 
                icon={CheckCircle} 
                color="bg-emerald-600 text-emerald-600"
                trend="up"
                trendValue="8%"
                description="Successfully enrolled"
                gradient="from-emerald-50 to-white"
              />
              <MetricCard 
                title="Visits" 
                value={stats.totalVisits} 
                icon={Footprints} 
                color="bg-violet-600 text-violet-600"
                trend="down"
                trendValue="3%"
                description="College campus visits"
                gradient="from-violet-50 to-white"
              />
              <MetricCard 
                title="Activity" 
                value={stats.totalCalls} 
                icon={Phone} 
                color="bg-amber-600 text-amber-600"
                trend="up"
                trendValue="24%"
                description="Calls and follow-ups"
                gradient="from-amber-50 to-white"
              />
              <div className="hidden xl:block col-span-1">
                <GamificationWidget stats={stats} role={normalizedRole} />
              </div>
              <div className="xl:hidden col-span-full md:col-span-2 lg:col-span-4">
                <GamificationWidget stats={stats} role={normalizedRole} />
              </div>
            </div>
          </div>
        );
      case 'widget_program_summary':
        return (
          <div key={widgetKey} className="col-span-12">
            <ProgramSummaryWidget user={user} />
          </div>
        );
      case 'widget_search':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
              <SectionHeader title="Quick Search" subtitle="Find student by phone number" icon={Search} />
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchPhone}
                    onChange={(e) => setSearchPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-xs font-medium"
                  />
                </div>
                <button
                  onClick={handleSearch}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm active:scale-95"
                >
                  <Search size={14} />
                </button>
              </div>
              {searchResults.length > 0 && (
                <div className="mt-4 space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                  {searchResults.map(student => (
                    <div key={student.studentNumber} className="group bg-slate-50 p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-white transition-all">
                      <div className="flex justify-between items-start text-xs">
                        <div>
                          <p className="font-bold text-slate-900">{student.fullName}</p>
                          <p className="text-[9px] text-slate-500 font-bold uppercase mt-0.5">{student.phoneNumber} • {student.studyProgram?.name || 'No Program'}</p>
                        </div>
                        <button
                          onClick={() => navigate(`/students?filter=all&highlight=${student.studentNumber}`)}
                          className="p-1.5 bg-white text-indigo-600 rounded-lg border border-slate-200 hover:bg-indigo-600 hover:text-white transition-all"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      case 'widget_quick_actions':
      case 'widget_add_student':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
              <SectionHeader title="Quick Actions" subtitle="Standard operations" icon={Zap} />
              <div className="grid grid-cols-2 gap-2 mt-4">
                <button 
                  onClick={() => navigate('/students/add')}
                  className="flex flex-col items-center justify-center gap-2 p-4 bg-indigo-50 border border-indigo-100 rounded-xl hover:bg-indigo-100 transition-all group"
                >
                  <Plus className="w-6 h-6 text-indigo-600 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">Add Lead</span>
                </button>
                <button 
                  onClick={() => navigate('/students')}
                  className="flex flex-col items-center justify-center gap-2 p-4 bg-slate-50 border border-slate-100 rounded-xl hover:bg-slate-100 transition-all group"
                >
                  <Users className="w-6 h-6 text-slate-600 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">View All</span>
                </button>
              </div>
            </div>
          </div>
        );
      case 'widget_recent_activity':
        return user?.role === 'Admin' ? (
          <div key={widgetKey} className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col min-h-[300px]">
              <SectionHeader title="Recent Activity" subtitle="Real-time system logs" icon={Zap} />
              <div className="flex-1 overflow-hidden">
                <ActivityWidget />
              </div>
            </div>
          </div>
        ) : null;
      case 'widget_priority_desk':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-8">
            <div className="bg-slate-900 rounded-xl p-0.5 shadow-xl">
              <div className="bg-slate-900 text-white p-5 rounded-[10px]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-2xl relative">
                      <Zap className="text-indigo-400 fill-indigo-400" size={20} />
                      <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-rose-500 rounded-full border-2 border-slate-900"></span>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold tracking-tight">Priority Desk</h3>
                      <p className="text-slate-400 text-[10px] font-medium">Critical tasks for immediate attention.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/10">
                    <div className="text-right">
                      <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Daily Goal</p>
                      <p className="text-xs font-bold text-white">{stats.visitingToday + stats.followUpToday} Tasks</p>
                    </div>
                    <TrendingUp className="text-indigo-400" size={18} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white/5 rounded-2xl border border-white/10 p-4 hover:bg-white/[0.08] transition-all group">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                        <Footprints size={20} />
                      </div>
                      <span className="bg-indigo-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-tighter shadow-lg shadow-indigo-500/20">
                        {stats.visitingToday || 0} Visitors
                      </span>
                    </div>
                    <h4 className="text-lg font-bold mb-2">Campus Visitors</h4>
                    <p className="text-slate-400 text-xs mb-6 leading-relaxed">Students scheduled for upcoming campus walkthroughs and counseling sessions.</p>
                    <button 
                      onClick={() => navigate('/students?filter=todays_queue')}
                      className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 group-hover:translate-y-[-2px] shadow-xl shadow-indigo-900/20"
                    >
                      Launch Visit Queue <ArrowUpRight size={14} />
                    </button>
                  </div>

                  <div className="bg-white/5 rounded-3xl border border-white/10 p-6 hover:bg-white/[0.08] transition-all group">
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <Calendar size={20} />
                      </div>
                      <span className="bg-emerald-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-tighter shadow-lg shadow-emerald-500/20">
                        {stats.followUpToday || 0} Pending
                      </span>
                    </div>
                    <h4 className="text-lg font-bold mb-2">Follow-up List</h4>
                    <p className="text-slate-400 text-xs mb-6 leading-relaxed">Critical call-backs and interest follow-ups pending.</p>
                    <button 
                      onClick={() => navigate('/students?filter=followup')}
                      className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 group-hover:translate-y-[-2px] shadow-xl shadow-emerald-900/20"
                    >
                      Start Follow-ups <ArrowUpRight size={14} />
                    </button>
                  </div>

                  <div className="bg-white/5 rounded-3xl border border-rose-500/30 p-6 hover:bg-white/[0.08] transition-all group relative overflow-hidden">
                    <div className="absolute -right-10 -top-10 w-40 h-40 bg-rose-500/10 rounded-full blur-3xl"></div>
                    <div className="flex items-center justify-between mb-6 relative">
                      <div className="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-400">
                        <Zap size={20} />
                      </div>
                      <span className="bg-rose-600 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-tighter shadow-lg shadow-rose-600/30 animate-pulse">
                        {stats.hotHandoffsToday || 0} Hot Leads
                      </span>
                    </div>
                    <h4 className="text-lg font-bold mb-2 relative text-white">Hot Hand-offs</h4>
                    <p className="text-rose-200/70 text-xs mb-6 leading-relaxed relative">High-intent leads directly handed off from Call Center today. Act immediately!</p>
                    <button 
                      onClick={() => navigate('/students?filter=hot')}
                      className="w-full py-3.5 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 group-hover:translate-y-[-2px] shadow-xl shadow-rose-900/30 relative"
                    >
                      Contact Leads <ArrowUpRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'widget_pipeline':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-6">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col">
              <SectionHeader title="Lead Pipeline" subtitle="Conversion funnel overview" icon={Target} />
              <div className="h-[250px] w-full mt-4">
                {conversionData.some(item => item.value > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={conversionData} layout="vertical" margin={{ left: 10, right: 30 }}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }} width={80} />
                      <RechartsTooltip cursor={{ fill: 'transparent' }} content={({ active, payload }) => {
                        if (active && payload?.length) return (
                          <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs">
                            <p className="font-black mb-1">{payload[0].name}</p>
                            <p className="font-bold text-indigo-400 text-lg">{payload[0].value}</p>
                          </div>
                        );
                        return null;
                      }} />
                      <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={24}>
                        {conversionData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                    <p className="text-sm font-medium text-slate-500">No lead activity yet for this view.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      case 'widget_campus_coverage':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-6">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between min-h-[350px]">
              <div>
                <SectionHeader title="Campus Coverage" subtitle="Physical Visits & Digital Leads" icon={Users} />
                
                {/* Header Row */}
                <div className="flex items-center justify-end gap-2 sm:gap-6 px-3 mt-6 mb-2">
                  <span className="text-[9px] font-black uppercase text-slate-400 w-10 text-center">Today</span>
                  <span className="text-[9px] font-black uppercase text-slate-400 w-10 text-center">Week</span>
                  <span className="text-[9px] font-black uppercase text-slate-400 w-10 text-center">Month</span>
                  <span className="text-[9px] font-black uppercase text-slate-400 w-12 text-center border-l border-slate-200 pl-2">Total</span>
                </div>

                <div className="space-y-3">
                  {[
                    { label: 'TIC', sub: 'International', today: stats.visitedTodayTIC, week: stats.visitedThisWeekTIC, month: stats.visitedThisMonthTIC, total: stats.totalVisitedTIC, color: 'emerald' },
                    { label: 'TM', sub: 'Mgmt & IT', today: stats.visitedTodayTCMIT, week: stats.visitedThisWeekTCMIT, month: stats.visitedThisMonthTCMIT, total: stats.totalVisitedTCMIT, color: 'indigo' },
                    { label: 'SB', sub: 'SOBM', today: stats.visitedTodaySOBM, week: stats.visitedThisWeekSOBM, month: stats.visitedThisMonthSOBM, total: stats.totalVisitedSOBM, color: 'rose' }
                  ].map(loc => (
                    <div 
                      key={loc.label} 
                      onClick={() => navigate(`/students?source=College Visit&location=${loc.label === 'TM' ? 'TCMIT' : (loc.label === 'SB' ? 'SOBM' : loc.label)}`)}
                      className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100 hover:bg-white hover:shadow-md transition-all cursor-pointer group/item"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl bg-${loc.color}-100 flex items-center justify-center text-${loc.color}-600 font-black text-xs group-hover/item:scale-110 transition-transform`}>{loc.label}</div>
                        <span className="text-xs font-bold text-slate-600 hidden sm:block">{loc.sub}</span>
                      </div>
                      
                      <div className="flex items-center gap-2 sm:gap-6">
                        <span className="text-xs font-bold text-slate-500 w-10 text-center">{loc.today || 0}</span>
                        <span className="text-xs font-bold text-slate-500 w-10 text-center">{loc.week || 0}</span>
                        <span className="text-xs font-bold text-slate-500 w-10 text-center">{loc.month || 0}</span>
                        <span className="text-sm font-black text-slate-900 w-12 text-center border-l border-slate-200 pl-2 group-hover/item:text-indigo-600 transition-colors">{loc.total || 0}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex flex-col gap-2">
                {[
                  { title: 'Total Webleads', today: stats.websiteLeadsToday, week: stats.websiteLeadsThisWeek, month: stats.websiteLeadsThisMonth, total: stats.totalWebleads, hover: 'hover:bg-indigo-50/50 group/web', textHover: 'group-hover/web:text-indigo-600', valColor: 'text-indigo-600', nav: 'Website' },
                  { title: 'Facebook Leads', today: stats.facebookLeadsToday, week: stats.facebookLeadsThisWeek, month: stats.facebookLeadsThisMonth, total: stats.totalFacebookLeads, hover: 'hover:bg-blue-50/50 group/fb', textHover: 'group-hover/fb:text-blue-600', valColor: 'text-blue-600', nav: 'Facebook' }
                ].map(item => (
                  <div 
                    key={item.title}
                    className={`flex items-center justify-between cursor-pointer p-2 rounded-xl transition-all ${item.hover}`}
                    onClick={() => navigate(`/students?source=${item.nav}`)}
                  >
                    <span className={`text-[10px] font-black text-slate-400 uppercase tracking-widest transition-colors ${item.textHover}`}>
                      {item.title}
                    </span>
                    <div className="flex items-center gap-2 sm:gap-6">
                      <span className="text-xs font-bold text-slate-400 w-10 text-center">{item.today || 0}</span>
                      <span className="text-xs font-bold text-slate-400 w-10 text-center">{item.week || 0}</span>
                      <span className="text-xs font-bold text-slate-400 w-10 text-center">{item.month || 0}</span>
                      <span className={`text-lg font-black w-12 text-center border-l border-slate-200 pl-2 ${item.valColor}`}>{item.total || 0}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      case 'widget_department_performance':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-8">
            <DepartmentPerformanceWidget />
          </div>
        );
      case 'widget_admission_performance':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-8">
            <AdmissionPerformanceWidget />
          </div>
        );
      case 'widget_weekly_goals':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-4">
            <WeeklyGoalWidget />
          </div>
        );
      case 'widget_my_performance':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-4">
            <MyPerformanceWidget />
          </div>
        );
      case 'widget_achievement_journey':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-8">
            <AchievementJourneyWidget />
          </div>
        );
      case 'widget_interest_analysis':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col">
              <SectionHeader title="Lead Interest Analysis" subtitle="Engagement levels" icon={Target} />
              <div className="flex-1 flex flex-col">
                <div className="h-[240px] relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie 
                        data={zonePieData} 
                        cx="50%" 
                        cy="50%" 
                        innerRadius={65} 
                        outerRadius={90} 
                        paddingAngle={5} 
                        dataKey="value"
                        stroke="none"
                      >
                        {zonePieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        content={({ active, payload }) => {
                          if (active && payload?.length) {
                            return (
                              <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-800 text-xs">
                                <p className="font-black mb-1">{payload[0].name.split(' (')[0]}</p>
                                <p className="font-bold text-indigo-400 text-lg">{payload[0].value} Leads</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-center bg-white/80 backdrop-blur-sm w-20 h-20 rounded-full flex flex-col items-center justify-center shadow-sm">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Total</p>
                      <p className="text-2xl font-black text-slate-900 leading-none">{stats.totalStudents}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-2 px-1">
                  {zonePieData.map((item, index) => (
                    <div key={index} className="flex items-start gap-2 p-1.5 rounded-xl border border-slate-50 bg-slate-50/30 hover:bg-white hover:shadow-sm transition-all group">
                      <div className="mt-1 w-1.5 h-1.5 rounded-full ring-2 ring-white shadow-sm" style={{ backgroundColor: item.color }}></div>
                      <div className="flex flex-col">
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-tight">
                          {item.name.includes('(') ? item.name.split(' (')[0] : item.name}
                        </span>
                        <div className="flex items-baseline gap-1 leading-none mt-0.5">
                          <span className="text-sm font-bold text-slate-800">{item.value}</span>
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Leads</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      case 'widget_program_hotspots':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col">
              <SectionHeader title="Program Hotspots" subtitle="By course" icon={BarChart3} />
              <div className="h-[300px] w-full mt-4">
                {programChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={programChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#64748b' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#64748b' }} />
                      <RechartsTooltip cursor={{ fill: '#f8fafc' }} content={({ active, payload }) => {
                        if (active && payload?.length) return (
                          <div className="bg-white p-3 rounded-xl shadow-xl border border-slate-100 text-xs">
                            <p className="font-bold text-slate-500 mb-1">{payload[0].payload.fullName}</p>
                            <p className="font-black text-slate-900 text-lg">{payload[0].value} Students</p>
                          </div>
                        );
                        return null;
                      }} />
                      <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={24} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                    <p className="text-sm font-medium text-slate-500">No program distribution data yet.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      case 'widget_visit_velocity':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col">
              <SectionHeader title="Visit Velocity" subtitle="Upcoming schedule" icon={TrendingUp} />
              <div className="h-[250px] w-full mt-4">
                {visitTrendData.some(item => item.value > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={visitTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorVisit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }} 
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        allowDecimals={false}
                        tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }} 
                      />
                      <RechartsTooltip 
                        content={({ active, payload }) => {
                          if (active && payload?.length) {
                            return (
                              <div className="bg-white p-3 rounded-xl shadow-xl border border-slate-100 text-xs animate-in fade-in zoom-in duration-200">
                                <p className="font-black text-slate-400 uppercase text-[9px] mb-1 tracking-widest">{payload[0].payload.name}</p>
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                                  <p className="font-black text-slate-900 text-lg">{payload[0].value} <span className="text-[10px] text-slate-400 font-bold uppercase">Visits</span></p>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#6366f1" 
                        strokeWidth={4} 
                        fillOpacity={1} 
                        fill="url(#colorVisit)" 
                        activeDot={{ r: 6, strokeWidth: 0, fill: '#4f46e5' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                    <p className="text-sm font-medium text-slate-500">No upcoming visit data yet.</p>
                  </div>
                )}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-50 flex justify-between items-center">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Growth Trend</span>
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                    <TrendingUp size={12} /> Positive
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Next 7 Days</span>
                  <p className="text-sm font-black text-slate-900">{visitTrendData.reduce((acc, curr) => acc + curr.value, 0)} Total Visits</p>
                </div>
              </div>
            </div>
          </div>
        );
      case 'widget_academic_levels':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-4">
            <AcademicLevelsWidget levelSummary={levelSummary} />
          </div>
        );
      case 'widget_level_breakdown':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-8">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col">
              <SectionHeader title="Level Breakdown" subtitle="Detailed count per academic level" icon={Activity} />
              <div className="flex-1 overflow-y-auto mt-4 pr-2 custom-scrollbar">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {levelSummary.map((level, idx) => (
                    <div key={level.id} className="relative bg-slate-50 p-6 rounded-3xl border border-slate-100 flex flex-col items-center text-center group hover:bg-white hover:shadow-xl hover:border-indigo-100 transition-all duration-300">
                      <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-5 text-white font-black shadow-lg transform group-hover:scale-110 transition-transform", 
                        COLORS[idx % COLORS.length] === '#6366f1' ? 'bg-indigo-500 shadow-indigo-100' :
                        COLORS[idx % COLORS.length] === '#10b981' ? 'bg-emerald-500 shadow-emerald-100' :
                        COLORS[idx % COLORS.length] === '#f59e0b' ? 'bg-amber-500 shadow-amber-100' :
                        COLORS[idx % COLORS.length] === '#ef4444' ? 'bg-rose-500 shadow-rose-100' :
                        'bg-slate-500 shadow-slate-100'
                      )}>
                        <span className="text-xl">{level.name.charAt(0)}</span>
                      </div>
                      <h4 className="font-black text-slate-900 text-sm mb-1 group-hover:text-indigo-600 transition-colors">{level.name}</h4>
                      <div className="w-8 h-1 bg-slate-200 rounded-full mb-4 group-hover:w-16 group-hover:bg-indigo-400 transition-all"></div>
                      <div className="flex flex-col items-center">
                        <span className="text-4xl font-black text-slate-900 tracking-tighter mb-1 leading-none">{level.count}</span>
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Total Students</p>
                      </div>
                      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-slate-100/20 to-transparent rounded-bl-full -z-10 group-hover:from-indigo-50/40 transition-all"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      case 'widget_lead_sources':
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
              <SectionHeader title="Lead Sources" subtitle="By channel" icon={Zap} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {stats.sourceDistribution?.map((s, idx) => (
                  <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">{s.source}</span>
                      <span className="text-xs font-black text-slate-900">{s.count}</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-indigo-500 h-full rounded-full transition-all duration-1000"
                        style={{ width: `${(s.count / (stats.totalStudents || 1)) * 100}%` }}
                      ></div>
                    </div>
                    <p className="text-[9px] text-slate-400 mt-1.5 font-medium">
                      {((s.count / (stats.totalStudents || 1)) * 100).toFixed(1)}% share
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      case 'widget_interaction_sentiment': {
        const sentPos = stats.sentiment?.positive || 0;
        const sentNeu = stats.sentiment?.neutral || 0;
        const sentNeg = stats.sentiment?.negative || 0;
        const sentTotal = sentPos + sentNeu + sentNeg;
        const sentPosPercent = sentTotal > 0 ? Math.round((sentPos / sentTotal) * 100) : 0;
        const sentNeuPercent = sentTotal > 0 ? Math.round((sentNeu / sentTotal) * 100) : 0;
        const sentNegPercent = sentTotal > 0 ? Math.round((sentNeg / sentTotal) * 100) : 0;
        const aiConfidence = sentTotal > 0 ? Math.min(99, Math.round(72 + (sentTotal / 10) * 3)) : 0;
        const overallScore = sentTotal > 0 ? Math.round(((sentPos * 100 + sentNeu * 50 + sentNeg * 10) / sentTotal)) : 0;
        const overallLabel = overallScore >= 70 ? 'Positive Trend' : overallScore >= 40 ? 'Neutral' : 'Needs Attention';
        const overallColor = overallScore >= 70 ? 'emerald' : overallScore >= 40 ? 'amber' : 'rose';
        return (
          <div key={widgetKey} className="col-span-12 lg:col-span-6">
            <div className="relative rounded-2xl border border-slate-200 shadow-sm overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
              {/* Animated Background Glow */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-20 -right-20 w-60 h-60 bg-violet-500/10 rounded-full blur-3xl animate-pulse" />
                <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-indigo-500/5 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }} />
              </div>

              <div className="relative z-10 p-5">
                {/* Header */}
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/25">
                        <Brain className="w-5 h-5 text-white" />
                      </div>
                      <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-slate-900 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white tracking-tight flex items-center gap-1.5">
                        AI Sentiment Engine
                        <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                      </h3>
                      <p className="text-[10px] text-slate-400 font-medium">Real-time NLP analysis of call interactions</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 backdrop-blur-sm">
                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                    <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest">Live</span>
                  </div>
                </div>

                {/* Main Score + Donut */}
                <div className="flex items-center gap-5 mb-5">
                  {/* Donut Chart */}
                  <div className="relative w-[120px] h-[120px] flex-shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Positive', value: sentPos || 1 },
                            { name: 'Neutral', value: sentNeu || 1 },
                            { name: 'Negative', value: sentNeg || 1 }
                          ]}
                          cx="50%" cy="50%" innerRadius={38} outerRadius={52} paddingAngle={4} dataKey="value" startAngle={90} endAngle={-270}
                        >
                          <Cell fill="#10b981" />
                          <Cell fill="#f59e0b" />
                          <Cell fill="#ef4444" />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <p className={`text-xl font-black leading-none text-${overallColor}-400`}>{overallScore}</p>
                        <p className="text-[8px] font-bold text-slate-500 uppercase mt-0.5">Score</p>
                      </div>
                    </div>
                  </div>

                  {/* Score Breakdown */}
                  <div className="flex-1 space-y-2.5">
                    {/* Overall Status */}
                    <div className={`flex items-center gap-2 bg-${overallColor}-500/10 border border-${overallColor}-500/20 rounded-xl px-3 py-2`}>
                      <Shield className={`w-4 h-4 text-${overallColor}-400`} />
                      <span className={`text-xs font-bold text-${overallColor}-400`}>{overallLabel}</span>
                    </div>

                    {/* Positive Bar */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">😊 Positive</span>
                        <span className="text-[10px] font-black text-white">{sentPos} <span className="text-slate-500">({sentPosPercent}%)</span></span>
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-1000 ease-out" style={{ width: `${sentPosPercent}%` }} />
                      </div>
                    </div>

                    {/* Neutral Bar */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-bold text-amber-400 flex items-center gap-1">😐 Neutral</span>
                        <span className="text-[10px] font-black text-white">{sentNeu} <span className="text-slate-500">({sentNeuPercent}%)</span></span>
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-1000 ease-out" style={{ width: `${sentNeuPercent}%` }} />
                      </div>
                    </div>

                    {/* Negative Bar */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-bold text-rose-400 flex items-center gap-1">😟 Negative</span>
                        <span className="text-[10px] font-black text-white">{sentNeg} <span className="text-slate-500">({sentNegPercent}%)</span></span>
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-rose-500 to-rose-400 rounded-full transition-all duration-1000 ease-out" style={{ width: `${sentNegPercent}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Stats Row */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center backdrop-blur-sm">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <Gauge className="w-3 h-3 text-violet-400" />
                      <span className="text-[9px] font-bold text-slate-400 uppercase">Confidence</span>
                    </div>
                    <p className="text-lg font-black text-violet-400">{aiConfidence}%</p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center backdrop-blur-sm">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <Activity className="w-3 h-3 text-cyan-400" />
                      <span className="text-[9px] font-bold text-slate-400 uppercase">Analyzed</span>
                    </div>
                    <p className="text-lg font-black text-cyan-400">{sentTotal}</p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center backdrop-blur-sm">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <Brain className="w-3 h-3 text-indigo-400" />
                      <span className="text-[9px] font-bold text-slate-400 uppercase">Model</span>
                    </div>
                    <p className="text-[10px] font-black text-indigo-400 leading-tight">NLP v2.1</p>
                    <p className="text-[8px] text-slate-500">Keyword AI</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      }
      case 'widget_leaderboard':
        return (
          <div key={widgetKey} className="col-span-12">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-amber-50 rounded-lg border border-amber-100">
                  <TrendingUp className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-800 tracking-tight leading-none">Performance Leaderboard</h2>
                  <p className="text-[10px] text-slate-500 font-medium mt-1 uppercase tracking-tight">Real-time team rankings</p>
                </div>
              </div>
              <div className="relative">
                <LeaderboardWidget />
              </div>
            </div>
          </div>
        );
      case 'widget_callcenter_summary':
        return (
          <div key={widgetKey} className="col-span-12">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in">
              <div className="px-6 py-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500 rounded-lg shadow-sm shadow-blue-200">
                    <Phone className="w-4 h-4 text-white" />
                  </div>
                  <h2 className="text-lg font-black text-slate-900 tracking-tight">Call Center Performance</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2 py-1 shadow-sm">
                    <Filter size={12} className="text-slate-400" />
                    <input type="date" className="bg-transparent border-none text-[10px] font-bold text-slate-700 focus:ring-0 p-0" value={startDate} onChange={e => setStartDate(e.target.value)} />
                    <span className="text-slate-300">|</span>
                    <input type="date" className="bg-transparent border-none text-[10px] font-bold text-slate-700 focus:ring-0 p-0" value={endDate} onChange={e => setEndDate(e.target.value)} />
                  </div>
                  <button 
                    onClick={fetchSummaries} 
                    className="bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-lg hover:bg-slate-800 transition-all shadow-sm"
                  >
                    Apply
                  </button>
                  <button className="text-slate-400 hover:text-slate-600 transition-colors ml-2">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-[10px] text-slate-500 uppercase tracking-widest bg-slate-50/30 border-b border-slate-100">
                    <tr>
                      <th scope="col" className="px-6 py-4 font-black">Call Center Name</th>
                      <th scope="col" className="px-6 py-4 font-black text-center">Assigned</th>
                      <th scope="col" className="px-6 py-4 font-black text-center">Made</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-emerald-600">Received</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-orange-600">Missed</th>
                      <th scope="col" className="px-6 py-4 font-black text-center">Remaining</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-green-600">Green</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-yellow-600">Yellow</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-red-600">Red</th>
                      <th scope="col" className="px-6 py-4 font-black text-center">Visited</th>
                      <th scope="col" className="px-6 py-4 font-black text-center">Visiting</th>
                    </tr>
                  </thead>
                  <tbody>
                    {callCenterSummary.length === 0 ? (
                      <tr><td colSpan="11" className="px-6 py-12 text-center text-slate-400 font-medium italic">No data discovered for the selected period.</td></tr>
                    ) : (
                      callCenterSummary.map((cc, i) => (
                        <tr key={i} className="group border-b border-slate-50 hover:bg-slate-50/80 transition-all">
                          <td className="px-6 py-4">
                            <p className="font-bold text-slate-900">{cc.name}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Active Team</p>
                          </td>
                          <td className="px-6 py-4 text-center font-bold text-slate-700">{cc.totalAssigned}</td>
                          <td className="px-6 py-4 text-center font-bold text-slate-700">{cc.totalCalls}</td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center justify-center min-w-[32px] h-6 px-2 bg-emerald-50 text-emerald-600 rounded-lg text-[11px] font-black border border-emerald-100">
                              {cc.callsReceived || 0}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center justify-center min-w-[32px] h-6 px-2 bg-orange-50 text-orange-600 rounded-lg text-[11px] font-black border border-orange-100">
                              {cc.callsNotReceived || 0}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center font-black text-indigo-600">{cc.remainingCalls}</td>
                          <td className="px-6 py-4 text-center"><span className="w-2 h-2 rounded-full bg-green-500 inline-block mr-1.5" />{cc.greenZone}</td>
                          <td className="px-6 py-4 text-center"><span className="w-2 h-2 rounded-full bg-yellow-500 inline-block mr-1.5" />{cc.yellowZone}</td>
                          <td className="px-6 py-4 text-center"><span className="w-2 h-2 rounded-full bg-red-500 inline-block mr-1.5" />{cc.redZone}</td>
                          <td className="px-6 py-4 text-center font-black text-slate-900">{cc.visited}</td>
                          <td className="px-6 py-4 text-center font-medium text-slate-400">{cc.visiting}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      case 'widget_agent_summary':
        return (
          <div key={widgetKey} className="col-span-12">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in">
              <div className="px-6 py-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-500 rounded-lg shadow-sm shadow-purple-200">
                    <Target className="w-4 h-4 text-white" />
                  </div>
                  <h2 className="text-lg font-black text-slate-900 tracking-tight">Agent Group Widget</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2 py-1 shadow-sm">
                    <Filter size={12} className="text-slate-400" />
                    <input type="date" className="bg-transparent border-none text-[10px] font-bold text-slate-700 focus:ring-0 p-0" value={startDate} onChange={e => setStartDate(e.target.value)} />
                    <span className="text-slate-300">|</span>
                    <input type="date" className="bg-transparent border-none text-[10px] font-bold text-slate-700 focus:ring-0 p-0" value={endDate} onChange={e => setEndDate(e.target.value)} />
                  </div>
                  <button 
                    onClick={fetchSummaries} 
                    className="bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-lg hover:bg-slate-800 transition-all shadow-sm"
                  >
                    Apply
                  </button>
                  <button className="text-slate-400 hover:text-slate-600 transition-colors ml-2">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-[10px] text-slate-500 uppercase tracking-widest bg-slate-50/30 border-b border-slate-100">
                    <tr>
                      <th scope="col" className="px-6 py-4 font-black">Agent / Network</th>
                      <th scope="col" className="px-6 py-4 font-black">Program</th>
                      <th scope="col" className="px-6 py-4 font-black text-center">Referrals</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-green-600">Green</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-yellow-600">Yellow</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-red-600">Red</th>
                      <th scope="col" className="px-6 py-4 font-black text-center">Visited</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-amber-600">Upcoming</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-indigo-600">Admitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agentSummary.length === 0 ? (
                      <tr><td colSpan="9" className="px-6 py-8 text-center text-gray-500 italic">No agent data available for the selected dates.</td></tr>
                    ) : (
                      agentSummary.map((ag, i) => (
                        <React.Fragment key={i}>
                          {Object.entries(ag.programs || {}).map(([prog, pinfo], idx) => (
                            <tr key={`${i}-${prog}`} className="bg-white border-b hover:bg-gray-50 transition-colors">
                              {idx === 0 ? (
                                <td rowSpan={Object.keys(ag.programs).length + 1} className="px-6 py-4 font-semibold text-gray-900 border-r align-top bg-white">{ag.name}</td>
                              ) : null}
                              <td className="px-6 py-3 font-medium text-gray-700">{prog}</td>
                              <td className="px-6 py-3 font-semibold text-purple-600 text-center">{pinfo.totalReferrals || 0}</td>
                              <td className="px-6 py-3 text-green-600 text-center">{pinfo.greenZone || 0}</td>
                              <td className="px-6 py-3 text-yellow-600 text-center">{pinfo.yellowZone || 0}</td>
                              <td className="px-6 py-3 text-red-600 text-center">{pinfo.redZone || 0}</td>
                              <td className="px-6 py-3 font-medium text-center">{pinfo.collegeVisited || 0}</td>
                              <td className="px-6 py-3 text-amber-600 text-center">{pinfo.upcomingVisits || 0}</td>
                              <td className="px-6 py-3 font-semibold text-indigo-600 text-center">{pinfo.admittedCount || 0}</td>
                            </tr>
                          ))}
                          <tr className="bg-[#f8f9fc] border-b-2 border-gray-300 font-bold hover:bg-gray-100 transition-colors">
                            {Object.keys(ag.programs || {}).length === 0 ? (
                              <td className="px-6 py-4 font-semibold text-gray-900 border-r align-top">{ag.name}</td>
                            ) : null}
                            <td className="px-6 py-3 text-gray-900 italic">Total</td>
                            <td className="px-6 py-3 text-purple-700 text-center">{ag.totalReferrals}</td>
                            <td className="px-6 py-3 text-green-700 text-center">{ag.greenZone}</td>
                            <td className="px-6 py-3 text-yellow-700 text-center">{ag.yellowZone}</td>
                            <td className="px-6 py-3 text-red-700 text-center">{ag.redZone}</td>
                            <td className="px-6 py-3 text-gray-900 text-center">{ag.collegeVisited}</td>
                            <td className="px-6 py-3 text-amber-700 text-center">{ag.upcomingVisits}</td>
                            <td className="px-6 py-3 text-indigo-700 text-center">{ag.admittedCount || 0}</td>
                          </tr>
                        </React.Fragment>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      case 'widget_counselor_summary':
        return (
          <div key={widgetKey} className="col-span-12">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in mb-8">
              <div className="px-6 py-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500 rounded-lg shadow-sm shadow-indigo-200">
                    <Users className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-900 tracking-tight">Counselor Distribution</h2>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">System Counselor Performance</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2 py-1 shadow-sm">
                    <Filter size={12} className="text-slate-400" />
                    <input type="date" className="bg-transparent border-none text-[10px] font-bold text-slate-700 focus:ring-0 p-0" value={startDate} onChange={e => setStartDate(e.target.value)} />
                    <span className="text-slate-300">|</span>
                    <input type="date" className="bg-transparent border-none text-[10px] font-bold text-slate-700 focus:ring-0 p-0" value={endDate} onChange={e => setEndDate(e.target.value)} />
                  </div>
                  <button 
                    onClick={fetchSummaries} 
                    className="bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-lg hover:bg-slate-800 transition-all shadow-sm"
                  >
                    Apply
                  </button>
                  <button className="text-slate-400 hover:text-slate-600 transition-colors ml-2">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-[10px] text-slate-500 uppercase tracking-widest bg-slate-50/30 border-b border-slate-100">
                    <tr>
                      <th scope="col" className="px-6 py-4 font-black">Counselor</th>
                      <th scope="col" className="px-6 py-4 font-black">Program</th>
                      <th scope="col" className="px-6 py-4 font-black text-center">Total Students</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-green-600">Green</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-yellow-600">Yellow</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-red-600">Red</th>
                      <th scope="col" className="px-6 py-4 font-black text-center">Visited</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-amber-600">Upcoming</th>
                      <th scope="col" className="px-6 py-4 font-black text-center text-indigo-600">Admitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {counselorSummary.length === 0 ? (
                      <tr><td colSpan="9" className="px-6 py-8 text-center text-gray-500 italic">No counselor data available for the selected dates.</td></tr>
                    ) : (
                      counselorSummary.map((c, i) => (
                        <React.Fragment key={i}>
                          {Object.entries(c.programs || {}).map(([prog, pinfo], idx) => (
                            <tr key={`${i}-${prog}`} className="bg-white border-b hover:bg-gray-50 transition-colors">
                              {idx === 0 ? (
                                <td rowSpan={Object.keys(c.programs).length + 1} className="px-6 py-4 font-semibold text-gray-900 border-r align-top bg-white">{c.name}</td>
                              ) : null}
                              <td className="px-6 py-3 font-medium text-gray-700 border-r">{prog}</td>
                              <td className="px-6 py-4 text-center font-bold text-blue-600">{pinfo.totalStudents}</td>
                              <td className="px-6 py-4 text-green-600 text-center bg-green-50/20">{pinfo.greenZone}</td>
                              <td className="px-6 py-4 text-yellow-600 text-center bg-yellow-50/20">{pinfo.yellowZone}</td>
                              <td className="px-6 py-4 text-red-600 text-center bg-red-50/20">{pinfo.redZone}</td>
                              <td className="px-6 py-4 text-center font-medium">{pinfo.visited}</td>
                              <td className="px-6 py-4 text-amber-600 text-center font-medium">{pinfo.visiting}</td>
                              <td className="px-6 py-4 text-indigo-600 text-center font-bold bg-indigo-50/20">{pinfo.admitted}</td>
                            </tr>
                          ))}
                          <tr className="bg-[#f8f9fc] border-b-2 border-gray-300 font-bold hover:bg-gray-100 transition-colors">
                            {Object.keys(c.programs || {}).length === 0 ? (
                              <td className="px-6 py-4 font-semibold text-gray-900 border-r align-top">{c.name}</td>
                            ) : null}
                            <td className="px-6 py-3 text-gray-900 italic border-r">Total</td>
                            <td className="px-6 py-4 text-center font-bold text-blue-800">{c.totalStudents}</td>
                            <td className="px-6 py-4 text-green-800 text-center bg-green-100/30">{c.greenZone}</td>
                            <td className="px-6 py-4 text-yellow-800 text-center bg-yellow-100/30">{c.yellowZone}</td>
                            <td className="px-6 py-4 text-red-800 text-center bg-red-100/30">{c.redZone}</td>
                            <td className="px-6 py-4 text-center font-bold">{c.visited}</td>
                            <td className="px-6 py-4 text-amber-800 text-center font-bold">{c.visiting}</td>
                            <td className="px-6 py-4 text-indigo-800 text-center font-bold bg-indigo-100/30">{c.admitted}</td>
                          </tr>
                        </React.Fragment>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      case 'widget_program_summary_table':
        return (
          <div key={widgetKey} className="col-span-12">
            <ProgramSummaryTable user={user} />
          </div>
        );
      case 'widget_counselor_program_summary':
        return (
          <div key={widgetKey} className="col-span-12">
            <CounselorProgramSummaryTable user={user} />
          </div>
        );
      case 'widget_my_students':
        return (
          <div key={widgetKey} className="col-span-12">
            <MyStudentsWidget openViewModal={openViewModal} />
          </div>
        );
      case 'widget_callcenter_individual': {
        const ccStudents = callCenterDashboardData.students || [];
        const ccStats = callCenterDashboardData.stats;
        const ccGreen = ccStudents.filter(s => s.zone?.name === 'Green').length;
        const ccYellow = ccStudents.filter(s => s.zone?.name === 'Yellow').length;
        const ccRed = ccStudents.filter(s => s.zone?.name === 'Red').length;
        const ccAdmitted = ccStudents.filter(s => s.isAdmitted).length;
        const ccVisited = ccStudents.filter(s => s.visits && s.visits.length > 0).length;

        // Paginate
        const ccPageStart = (dashboardCurrentPage - 1) * dashboardItemsPerPage;
        const ccPageEnd = ccPageStart + dashboardItemsPerPage;
        const ccPagedStudents = filteredDashboardStudents.slice(ccPageStart, ccPageEnd);
        const ccTotalPages = Math.ceil(filteredDashboardStudents.length / dashboardItemsPerPage);

        return (
          <div key={widgetKey} className="col-span-12 space-y-6">

            {/* ── Section 1: Priority & Scheduled Overview ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">Priority & Scheduled Overview</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  { label: 'Visits Today', value: ccStats.visitingToday || 0, emoji: '📋', filter: todayStr, sub: 'Campus visits today' },
                  { label: 'Follow-ups Today', value: ccStats.followUpToday || 0, emoji: '📞', filter: 'followup_today', sub: 'Calls scheduled today' },
                  { label: 'Visits Tomorrow', value: ccStats.visitingTomorrow || 0, emoji: '✨', filter: (() => { const d = new Date(); d.setDate(d.getDate()+1); return getKathmanduDateString(d); })(), sub: 'Campus visits tomorrow' },
                  { label: 'This Week Schedule', value: ccStats.thisWeek || 0, emoji: '📅', filter: 'this_week', sub: 'Visits & Follow-ups' },
                  { label: 'All Upcoming', value: ccStats.upcomingVisits || 0, emoji: '🚀', filter: 'all_upcoming', sub: 'All future events' },
                ].map((item, i) => (
                  <div key={i}
                    onClick={() => { setVisitFilter(prev => prev === item.filter ? '' : item.filter); setDashboardCurrentPage(1); }}
                    className={`rounded-xl border p-4 cursor-pointer transition-all hover:shadow-md ${visitFilter === item.filter ? 'border-blue-400 bg-blue-50 ring-2 ring-blue-200' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{item.emoji}</span>
                      <span className="text-xs font-bold text-slate-700">{item.label}</span>
                    </div>
                    <p className="text-3xl font-black text-slate-900">{item.value}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{item.sub}</p>
                  </div>
                ))}
              </div>
            </div>


            {/* ── Section 2: Calling Progress + Zone Stats ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">Calling Progress</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                {[
                  { label: 'Total Assigned', value: ccStats.totalAssigned || 0, filter: 'all', activeBg: 'bg-green-100/70 border-green-400 ring-2 ring-green-200 scale-[1.02]', inactiveBg: 'border-green-100 bg-green-50/50 hover:bg-green-50 hover:border-green-200 text-green-700', textClass: 'text-green-700' },
                  { label: 'Called', value: ccStats.called || 0, filter: 'called_any', activeBg: 'bg-emerald-100 border-emerald-400 ring-2 ring-emerald-200 scale-[1.02]', inactiveBg: 'border-emerald-100 bg-emerald-50/50 hover:bg-emerald-50 hover:border-emerald-200 text-emerald-700', textClass: 'text-emerald-700' },
                  { label: 'Left to Call', value: ccStats.leftToCall || 0, filter: 'uncalled', activeBg: 'bg-cyan-100 border-cyan-400 ring-2 ring-cyan-200 scale-[1.02]', inactiveBg: 'border-cyan-100 bg-cyan-50/50 hover:bg-cyan-50 hover:border-cyan-200 text-cyan-700', textClass: 'text-cyan-700' },
                  { label: '🟢 Green Zone', value: ccGreen, filter: 'green', activeBg: 'bg-emerald-100 border-emerald-400 ring-2 ring-emerald-200 scale-[1.02]', inactiveBg: 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 hover:border-emerald-300 text-emerald-700', textClass: 'text-emerald-700' },
                  { label: '🟡 Yellow Zone', value: ccYellow, filter: 'yellow', activeBg: 'bg-amber-100 border-amber-400 ring-2 ring-amber-200 scale-[1.02]', inactiveBg: 'border-amber-200 bg-amber-50/50 hover:bg-amber-50 hover:border-amber-300 text-amber-700', textClass: 'text-amber-700' },
                  { label: '🔴 Red Zone', value: ccRed, filter: 'red', activeBg: 'bg-rose-100 border-rose-400 ring-2 ring-rose-200 scale-[1.02]', inactiveBg: 'border-rose-200 bg-rose-50/50 hover:bg-rose-50 hover:border-rose-300 text-rose-700', textClass: 'text-rose-700' },
                  { label: 'Admitted', value: ccAdmitted, filter: 'admitted', activeBg: 'bg-indigo-100 border-indigo-400 ring-2 ring-indigo-200 scale-[1.02]', inactiveBg: 'border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50 hover:border-indigo-300 text-indigo-700', textClass: 'text-indigo-700' },
                  { label: 'College Visited', value: ccVisited, filter: 'visited', activeBg: 'bg-sky-100 border-sky-400 ring-2 ring-sky-200 scale-[1.02]', inactiveBg: 'border-sky-200 bg-sky-50/50 hover:bg-sky-50 hover:border-sky-300 text-sky-700', textClass: 'text-sky-700' },
                ].map((item, idx) => {
                  const isActive = callStatusFilter === item.filter;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setCallStatusFilter(prev => prev === item.filter ? 'all' : item.filter);
                        setSpecialCallFilter('');
                        setDashboardCurrentPage(1);
                      }}
                      className={`rounded-xl border p-4 flex flex-col justify-between text-left transition-all duration-200 hover:shadow-md cursor-pointer ${isActive && !specialCallFilter ? item.activeBg : item.inactiveBg}`}
                    >
                      <p className={`text-xs font-bold ${item.textClass}`}>{item.label}</p>
                      <p className="text-3xl font-black text-slate-900 mt-2">{item.value}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Overdue and Stale Leads Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
              <button
                onClick={() => { setSpecialCallFilter(prev => prev === 'overdue' ? '' : 'overdue'); setDashboardCurrentPage(1); }}
                className={`flex items-center p-5 rounded-2xl border transition-all hover:shadow-lg hover:-translate-y-0.5 ${specialCallFilter === 'overdue' ? 'bg-red-500 border-red-600 shadow-md shadow-red-200' : 'bg-red-50 border-red-200 hover:bg-red-100'}`}
              >
                <div className={`p-4 rounded-xl ${specialCallFilter === 'overdue' ? 'bg-white/20 text-white' : 'bg-white text-red-500 shadow-sm'}`}>
                  <AlertTriangle size={28} />
                </div>
                <div className="ml-5 text-left">
                  <h4 className={`text-sm font-black uppercase tracking-widest ${specialCallFilter === 'overdue' ? 'text-red-100' : 'text-red-500'}`}>OVERDUE FOLLOW-UPS</h4>
                  <div className={`text-2xl font-black mt-1 ${specialCallFilter === 'overdue' ? 'text-white' : 'text-slate-800'}`}>
                    {(callCenterDashboardData.students || []).filter(s => {
                      const fuDate = getKathmanduDateString(s.nextFollowUpDate);
                      const isRed = (s.leadTier || '').trim().toLowerCase() === 'hot';
                      const isAdmitted = s.zone?.name?.toLowerCase() === 'admitted';
                      return fuDate && fuDate < todayStr && isRed && !isAdmitted;
                    }).length} <span className={`text-sm font-bold ml-1 ${specialCallFilter === 'overdue' ? 'text-red-200' : 'text-slate-500'}`}>Leads in Red Zone</span>
                  </div>
                </div>
              </button>

              <button
                onClick={() => { setSpecialCallFilter(prev => prev === 'stale' ? '' : 'stale'); setDashboardCurrentPage(1); }}
                className={`flex items-center p-5 rounded-2xl border transition-all hover:shadow-lg hover:-translate-y-0.5 ${specialCallFilter === 'stale' ? 'bg-indigo-600 border-indigo-700 shadow-md shadow-indigo-200' : 'bg-indigo-50 border-indigo-200 hover:bg-indigo-100'}`}
              >
                <div className={`p-4 rounded-xl text-2xl flex items-center justify-center ${specialCallFilter === 'stale' ? 'bg-white/20' : 'bg-white shadow-sm'}`}>
                  🕵️
                </div>
                <div className="ml-5 text-left">
                  <h4 className={`text-sm font-black uppercase tracking-widest ${specialCallFilter === 'stale' ? 'text-indigo-200' : 'text-indigo-600'}`}>STALE LEADS</h4>
                  <div className={`text-2xl font-black mt-1 ${specialCallFilter === 'stale' ? 'text-white' : 'text-slate-800'}`}>
                    {(callCenterDashboardData.students || []).filter(s => {
                      const isAdmitted = s.zone?.name?.toLowerCase() === 'admitted';
                      if (isAdmitted) return false;
                      const entryDate = getKathmanduDateString(s.createdAt || s.entryDate);
                      if (!entryDate) return false;
                      const diffDaysEntry = (new Date(todayStr) - new Date(entryDate)) / (1000 * 60 * 60 * 24);
                      if (diffDaysEntry < 7) return false;
                      const { relevantCount, lastCall } = getStudentActivity(s);
                      if (relevantCount === 0) return true;
                      const callDate = getKathmanduDateString(lastCall.callDate);
                      const diffDaysCall = (new Date(todayStr) - new Date(callDate)) / (1000 * 60 * 60 * 24);
                      return diffDaysCall >= 7;
                    }).length} <span className={`text-sm font-bold ml-1 ${specialCallFilter === 'stale' ? 'text-indigo-200' : 'text-slate-500'}`}>Ignored for 7+ days</span>
                  </div>
                </div>
              </button>
            </div>

            {/* ── Section 3: Assigned Students Call History ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/80">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-8 bg-blue-600 rounded-full" />
                  <div>
                    <h3 className="text-lg font-black text-slate-800">Assigned Students Call History</h3>
                    <p className="text-xs text-slate-500">Manage calls and track visit dates for your assigned students.</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Show:</span>
                    <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                      {[7, 15, 30, 50].map(n => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setDashboardItemsPerPage(n);
                            setDashboardCurrentPage(1);
                          }}
                          className={`px-2 py-1 text-[10px] font-black rounded-lg transition-all ${
                            dashboardItemsPerPage === n
                              ? 'bg-white text-blue-600 shadow-sm'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-2 py-1 h-[26px]">
                      <span className="text-[9px] font-bold text-slate-400 uppercase">Custom:</span>
                      <input
                        type="number"
                        min={1}
                        value={dashboardItemsPerPage}
                        onChange={e => {
                          const val = Math.max(1, Number(e.target.value));
                          setDashboardItemsPerPage(val);
                          setDashboardCurrentPage(1);
                        }}
                        className="w-8 text-[11px] text-center font-bold text-slate-700 focus:outline-none bg-transparent"
                      />
                    </div>
                  </div>
                  <span className="text-slate-300 hidden sm:inline">|</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-black text-slate-400 uppercase">Filter Date:</span>
                    <input type="date" className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-blue-400 focus:outline-none bg-white text-slate-800" value={visitFilter && !['followup_today','this_week','all_upcoming'].includes(visitFilter) ? visitFilter : ''} onChange={e => { setVisitFilter(e.target.value); setDashboardCurrentPage(1); }} />
                    <span className="text-[10px] font-black text-slate-400 uppercase">To</span>
                    <input type="date" className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-blue-400 focus:outline-none bg-white text-slate-800" value={visitFilterTo} onChange={e => { setVisitFilterTo(e.target.value); setDashboardCurrentPage(1); }} min={visitFilter && !['followup_today','this_week','all_upcoming'].includes(visitFilter) ? visitFilter : undefined} />
                    {visitFilter && <button onClick={() => { setVisitFilter(''); setVisitFilterTo(''); }} className="text-[10px] font-bold text-red-500 hover:text-red-700 border border-red-200 rounded-lg px-2 py-1 bg-white">Clear</button>}
                  </div>
                </div>
              </div>

              {/* Tab Filters to separate Called, Uncalled, Not Received */}
              <div className="px-6 py-3 border-b border-slate-100 bg-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {[
                    { id: 'all', label: '📞 All Students', count: callCenterDashboardData.students?.length || 0 },
                    { id: 'uncalled', label: '🆕 Uncalled', count: (callCenterDashboardData.students || []).filter(s => {
                      const { hasActivityInRange, relevantCount } = getStudentActivity(s);
                      if (!hasActivityInRange) return false;
                      return relevantCount === 0;
                    }).length },
                    { id: 'called', label: '🟢 Called (Received)', count: (callCenterDashboardData.students || []).filter(s => {
                      const { hasActivityInRange, lastCall } = getStudentActivity(s);
                      if (!hasActivityInRange || !lastCall) return false;
                      const status = (lastCall.callStatus || '').trim().toLowerCase();
                      return status !== 'call not received' && status !== 'no answer' && status !== 'busy';
                    }).length },
                    { id: 'not_received', label: '🔴 Not Received', count: (callCenterDashboardData.students || []).filter(s => {
                      const { hasActivityInRange, lastCall } = getStudentActivity(s);
                      if (!hasActivityInRange || !lastCall) return false;
                      const status = (lastCall.callStatus || '').trim().toLowerCase();
                      return status === 'call not received' || status === 'no answer' || status === 'busy';
                    }).length },
                  ].map(tab => {
                    const isActive = callStatusFilter === tab.id && !specialCallFilter;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => { setCallStatusFilter(tab.id); setSpecialCallFilter(''); setDashboardCurrentPage(1); }}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                          isActive 
                            ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-sm' 
                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${isActive ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'}`}>{tab.count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Table Header */}
              <div className="hidden lg:grid lg:[grid-template-columns:repeat(14,minmax(0,1fr))] gap-2 px-6 py-2.5 bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-500">
                <div className="col-span-3">Student Info</div>
                <div className="col-span-2">Status & Activity</div>
                <div className="col-span-2">Scheduling</div>
                <div className="col-span-1 text-center">Comm</div>
                <div className="col-span-3">Notes & Logs</div>
                <div className="col-span-2 text-center flex items-center justify-center gap-1"><Brain className="w-3 h-3 text-violet-500" /><span>AI Sentiment</span></div>
                <div className="col-span-1 text-right">Action</div>
              </div>

              {/* Student Rows */}
              <div className="divide-y divide-slate-200 bg-white">
                {ccPagedStudents.length === 0 ? (
                  <div className="px-6 py-12 text-center text-slate-400 text-sm italic">No students match the current filter.</div>
                ) : ccPagedStudents.map(s => (
                  <div key={s.studentNumber} className="grid grid-cols-1 lg:[grid-template-columns:repeat(14,minmax(0,1fr))] gap-2 px-6 py-2 hover:bg-blue-50/15 transition-all items-center border-b border-slate-100 last:border-b-0">
                    {/* Student Info */}
                    <div className="col-span-3">
                      <p className="font-bold text-slate-800 text-sm leading-tight hover:text-blue-600 transition-colors cursor-pointer" onClick={() => openViewModal(s)}>{s.fullName}</p>
                      <p className="text-[10px] text-slate-400 truncate max-w-full font-medium">{s.email}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Phone size={10} className="text-slate-400" /> {s.phoneNumber}</p>
                      {s.studyProgram?.name && <span className="inline-block mt-1 text-[9px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100/30 px-2 py-0.5 rounded">{s.studyProgram.name}</span>}
                    </div>

                    {/* Status & Activity */}
                    <div className="col-span-2 space-y-1">
                      <select
                        value={s.zoneId || ''}
                        onChange={e => handleZoneChange(s.studentNumber, parseInt(e.target.value))}
                        className={`w-full text-[11px] font-bold rounded-lg px-2 py-0.5 border transition-all focus:outline-none focus:ring-1 h-6 ${
                          s.zone?.name === 'Green' ? 'bg-green-50 border-green-200 text-green-700 focus:ring-green-300' :
                          s.zone?.name === 'Yellow' ? 'bg-yellow-50 border-yellow-200 text-yellow-700 focus:ring-yellow-300' :
                          'bg-red-50 border-red-200 text-red-700 focus:ring-red-300'
                        }`}
                      >
                        {allZones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                      </select>
                      <div className="text-[9px] font-bold text-slate-500 bg-slate-100/80 border border-slate-200/60 rounded-md px-1.5 py-0.5 flex items-center gap-1 w-fit">
                        <Phone size={8} className="text-slate-400" /> Calls: {s.calls?.length || 0}
                      </div>
                    </div>

                    {/* Scheduling */}
                    <div className="col-span-2 space-y-1">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Follow-up</span>
                        <input type="date" className="text-[10px] border border-slate-200 rounded-lg px-1.5 py-0.5 focus:ring-1 focus:ring-blue-400 focus:outline-none bg-slate-50/50 hover:bg-slate-100/50 focus:bg-white transition-all text-slate-800 h-6"
                          value={s.nextFollowUpDate ? getKathmanduDateString(s.nextFollowUpDate) : ''}
                          onChange={e => handleNextFollowUpDateChange(s.studentNumber, e.target.value)} />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Visit Date</span>
                        <input type="date" className="text-[10px] border border-slate-200 rounded-lg px-1.5 py-0.5 focus:ring-1 focus:ring-blue-400 focus:outline-none bg-slate-50/50 hover:bg-slate-100/50 focus:bg-white transition-all text-slate-800 h-6"
                          value={plannedVisitDates[s.studentNumber] || ''}
                          onChange={e => {
                            setPlannedVisitDates(prev => ({ ...prev, [s.studentNumber]: e.target.value }));
                            handleSavePlannedVisit(s.studentNumber, e.target.value);
                          }} />
                      </div>
                    </div>

                    {/* Communication */}
                    <div className="col-span-1 grid grid-cols-2 gap-1 max-w-[60px] mx-auto">
                      <button onClick={() => handleDialerCall(s)} className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center hover:bg-emerald-100 hover:scale-105 active:scale-95 transition-all" title="Call">
                        <Phone size={10} className="text-emerald-600" />
                      </button>
                      <button onClick={() => window.open(`https://wa.me/${s.phoneNumber}`, '_blank')} className="w-7 h-7 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center hover:bg-green-100 hover:scale-105 active:scale-95 transition-all" title="WhatsApp">
                        <MessageSquare size={10} className="text-green-600" />
                      </button>
                      <button onClick={() => window.open(`viber://chat?number=${s.phoneNumber}`, '_blank')} className="w-7 h-7 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-center hover:bg-purple-100 hover:scale-105 active:scale-95 transition-all" title="Viber">
                        <MessageSquare size={10} className="text-purple-600" />
                      </button>
                      <button onClick={() => setEmailModalStudent(s)} className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center hover:bg-amber-100 hover:scale-105 active:scale-95 transition-all" title="Email">
                        <Mail size={10} className="text-amber-600" />
                      </button>
                    </div>

                    {/* Notes & Logs */}
                    <div className="col-span-3 space-y-1 pr-4">
                      <p className="text-[10px] text-slate-400 italic truncate max-w-full leading-none">
                        {s.calls?.length > 0 ? `Last: ${s.calls[s.calls.length - 1].callRemarks || s.calls[s.calls.length - 1].callStatus}` : 'No previous notes'}
                      </p>
                      <input
                        type="text"
                        placeholder="Quick note..."
                        className="w-full text-[11px] border border-slate-200 rounded-lg px-2 py-0.5 focus:ring-1 focus:ring-blue-400 focus:outline-none bg-slate-50/50 hover:bg-slate-100/50 focus:bg-white transition-all h-6"
                        value={inlineCallNotes[s.studentNumber] || ''}
                        onChange={e => setInlineCallNotes(prev => ({ ...prev, [s.studentNumber]: e.target.value }))}
                      />
                      <div className="flex gap-1 h-6">
                        <select
                          className="text-[10px] border border-slate-200 rounded-lg px-1 py-0 bg-white text-slate-700 font-bold focus:outline-none"
                          value={inlineCallStatus[s.studentNumber] || (s.calls && s.calls.length > 0 ? s.calls[s.calls.length - 1].callStatus : 'Uncalled')}
                          onChange={e => handleInlineCallStatusChange(s.studentNumber, e.target.value)}
                        >
                          {(!s.calls || s.calls.length === 0) && (
                            <option value="Uncalled">🆕 Uncalled</option>
                          )}
                          <option value="Call Received">📞 Received</option>
                          <option value="Call Not Received">🚫 Not Received</option>
                          <option value="No Answer">🔇 No Answer</option>
                          <option value="Busy">⏳ Busy</option>
                        </select>
                        <button onClick={() => handleInlineCallLog(s.studentNumber)}
                          className="flex-1 text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-lg px-2 py-0.5 transition-all shadow-sm shadow-orange-100 whitespace-nowrap">
                          Log Call
                        </button>
                      </div>
                    </div>

                    {/* AI Sentiment Column */}
                    {(() => {
                      const calls = s.calls || [];
                      const sentimentCalls = calls.filter(c => c.sentimentLabel);
                      const posCount = sentimentCalls.filter(c => c.sentimentLabel === 'positive').length;
                      const neuCount = sentimentCalls.filter(c => c.sentimentLabel === 'neutral').length;
                      const negCount = sentimentCalls.filter(c => c.sentimentLabel === 'negative').length;
                      const totalSent = sentimentCalls.length;
                      const avgScore = totalSent > 0 ? Math.round((posCount * 100 + neuCount * 50 + negCount * 10) / totalSent) : null;
                      const dominantSent = posCount >= neuCount && posCount >= negCount ? 'positive' : negCount >= posCount && negCount >= neuCount ? 'negative' : 'neutral';
                      const sentConfig = {
                        positive: { emoji: '😊', label: 'Positive', color: 'emerald', bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', glow: 'shadow-emerald-100' },
                        neutral: { emoji: '😐', label: 'Neutral', color: 'amber', bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', glow: 'shadow-amber-100' },
                        negative: { emoji: '😟', label: 'Negative', color: 'rose', bg: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-700', glow: 'shadow-rose-100' }
                      };
                      const cfg = sentConfig[dominantSent];
                      const lastCallSent = calls.length > 0 ? calls[calls.length - 1]?.sentimentLabel : null;
                      const lastCfg = lastCallSent ? sentConfig[lastCallSent] : null;
                      return (
                        <div className="col-span-2 flex justify-center">
                          {totalSent === 0 ? (
                            <div className="flex flex-col items-center justify-center text-slate-300">
                              <Brain className="w-5 h-5 mb-0.5" />
                              <span className="text-[9px] font-bold">N/A</span>
                            </div>
                          ) : (
                            <div className={`flex items-center gap-2 ${cfg.bg} border ${cfg.border} rounded-xl px-2.5 py-1.5 shadow-sm transition-all hover:shadow-md cursor-help`} title={`Score: ${avgScore} | Pos: ${posCount}, Neu: ${neuCount}, Neg: ${negCount}`}>
                              <div className="flex flex-col items-center justify-center border-r border-black/5 pr-2">
                                <span className="text-xl leading-none drop-shadow-sm">{cfg.emoji}</span>
                                <span className={`text-[9px] font-black ${cfg.text} mt-0.5 uppercase`}>{cfg.label}</span>
                              </div>
                              <div className="flex flex-col items-center pl-0.5">
                                <span className="text-[8px] font-bold text-slate-400 uppercase leading-none mb-1">Last</span>
                                <span className="text-sm leading-none drop-shadow-sm" title={`Last call: ${lastCallSent}`}>{lastCfg?.emoji || '❔'}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Actions */}
                    <div className="col-span-1 flex lg:flex-col gap-1 items-end justify-center w-full">
                      <button onClick={() => openViewModal(s)} className="text-[10px] font-bold text-blue-600 border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded-lg hover:scale-105 active:scale-95 transition-all w-fit">View</button>
                      <button onClick={() => navigate(`/students/edit/${s.studentNumber}`)} className="text-[10px] font-bold text-orange-600 border border-orange-200 bg-orange-50 hover:bg-orange-100 px-2 py-0.5 rounded-lg hover:scale-105 active:scale-95 transition-all w-fit">Edit</button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {ccTotalPages > 1 && (
                <div className="px-6 py-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50">
                  <span className="text-[10px] text-slate-400 font-bold">
                    Showing {ccPageStart + 1} - {Math.min(ccPageEnd, filteredDashboardStudents.length)} of {filteredDashboardStudents.length} students
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setDashboardCurrentPage(1)}
                      disabled={dashboardCurrentPage === 1}
                      className="px-2 py-1 rounded-lg border border-slate-200 text-[10px] font-black text-slate-600 bg-white hover:bg-slate-50 disabled:opacity-40 transition-all"
                      title="First Page"
                    >
                      «
                    </button>
                    <button
                      onClick={() => setDashboardCurrentPage(p => Math.max(1, p - 1))}
                      disabled={dashboardCurrentPage === 1}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-600 bg-white hover:bg-slate-50 disabled:opacity-40 transition-all"
                    >
                      Prev
                    </button>
                    
                    {/* Page numbers */}
                    {(() => {
                      const pages = [];
                      const maxVisible = 5;
                      let start = Math.max(1, dashboardCurrentPage - Math.floor(maxVisible / 2));
                      let end = Math.min(ccTotalPages, start + maxVisible - 1);
                      
                      if (end - start + 1 < maxVisible) {
                        start = Math.max(1, end - maxVisible + 1);
                      }
                      
                      for (let i = start; i <= end; i++) {
                        pages.push(
                          <button
                            key={i}
                            onClick={() => setDashboardCurrentPage(i)}
                            className={`w-7 h-7 rounded-lg text-[10px] font-bold transition-all ${
                              dashboardCurrentPage === i
                                ? 'bg-blue-600 text-white shadow-md shadow-blue-100 scale-105'
                                : 'border border-slate-200 text-slate-600 bg-white hover:bg-slate-50'
                            }`}
                          >
                            {i}
                          </button>
                        );
                      }
                      return pages;
                    })()}
                    
                    <button
                      onClick={() => setDashboardCurrentPage(p => Math.min(ccTotalPages, p + 1))}
                      disabled={dashboardCurrentPage === ccTotalPages}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-600 bg-white hover:bg-slate-50 disabled:opacity-40 transition-all"
                    >
                      Next
                    </button>
                    <button
                      onClick={() => setDashboardCurrentPage(ccTotalPages)}
                      disabled={dashboardCurrentPage === ccTotalPages}
                      className="px-2 py-1 rounded-lg border border-slate-200 text-[10px] font-black text-slate-600 bg-white hover:bg-slate-50 disabled:opacity-40 transition-all"
                      title="Last Page"
                    >
                      »
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }
      case 'widget_agent_individual': {
        const ai = agentIndividualSummary;
        return (
          <div key={widgetKey} className="col-span-12">
            <div className="bg-violet-50/80 rounded-3xl border border-violet-100 shadow-sm p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-black text-violet-700">Agent Dashboard</h2>
                  <p className="text-sm text-slate-600">Overview of your referral performance.</p>
                </div>
                <button
                  onClick={() => navigate('/students?filter=mystudents&source=Reference')}
                  className="inline-flex items-center justify-center rounded-2xl bg-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-violet-700"
                >
                  View My Referrals
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
                <div className="rounded-3xl border border-violet-100 bg-white p-5 text-center shadow-sm">
                  <p className="text-xs font-black uppercase tracking-[0.24em] text-violet-600">Total Referrals</p>
                  <p className="mt-4 text-4xl font-black text-slate-900">{ai.totalReferrals}</p>
                </div>
                <div className="rounded-3xl border border-emerald-100 bg-emerald-50 p-5 text-center shadow-sm">
                  <p className="text-xs font-black uppercase tracking-[0.24em] text-emerald-600">Green Zone</p>
                  <p className="mt-4 text-4xl font-black text-slate-900">{ai.greenZone}</p>
                </div>
                <div className="rounded-3xl border border-amber-100 bg-amber-50 p-5 text-center shadow-sm">
                  <p className="text-xs font-black uppercase tracking-[0.24em] text-amber-600">Yellow Zone</p>
                  <p className="mt-4 text-4xl font-black text-slate-900">{ai.yellowZone}</p>
                </div>
                <div className="rounded-3xl border border-rose-100 bg-rose-50 p-5 text-center shadow-sm">
                  <p className="text-xs font-black uppercase tracking-[0.24em] text-rose-600">Red Zone</p>
                  <p className="mt-4 text-4xl font-black text-slate-900">{ai.redZone}</p>
                </div>
                <div className="rounded-3xl border border-indigo-100 bg-indigo-50 p-5 text-center shadow-sm">
                  <p className="text-xs font-black uppercase tracking-[0.24em] text-indigo-600">Admitted</p>
                  <p className="mt-4 text-4xl font-black text-slate-900">{ai.admittedCount}</p>
                </div>
                <div className="rounded-3xl border border-sky-100 bg-sky-50 p-5 text-center shadow-sm">
                  <p className="text-xs font-black uppercase tracking-[0.24em] text-sky-600">College Visited</p>
                  <p className="mt-4 text-4xl font-black text-slate-900">{ai.collegeVisited}</p>
                </div>
              </div>
            </div>
          </div>
        );
      }
      case 'widget_chatbot_stats':
        return <ChatbotStatsWidget key={widgetKey} stats={stats} />;
      case 'widget_system_status':
        return (
          <div key={widgetKey} className="col-span-12">
            <div className="bg-[#f5f8ff] rounded-xl p-8 max-w-5xl mx-auto border border-blue-50/50">
              <h2 className="text-xl font-semibold text-blue-500 mb-2">System Status</h2>
              <p className="text-gray-700 text-sm mb-6 font-medium">You have full access to all system features:</p>
              <ul className="space-y-4 text-sm text-gray-600">
                <li className="flex items-center"><span className="text-gray-500 mr-2 text-md">✓</span> Manage Users & Roles</li>
                <li className="flex items-center"><span className="text-gray-500 mr-2 text-md">✓</span> View All Students & Reports</li>
                <li className="flex items-center"><span className="text-gray-500 mr-2 text-md">✓</span> Manage Programs & Intakes</li>
                <li className="flex items-center"><span className="text-gray-500 mr-2 text-md">✓</span> View All System Data</li>
              </ul>
            </div>
          </div>
        );
      default:
        return (
          <div key={widgetKey} className="col-span-12">
            <div className="rounded-3xl border border-rose-100 bg-rose-50 p-6 text-rose-700 shadow-sm">
              <h3 className="text-lg font-bold">Unknown dashboard widget</h3>
              <p className="text-sm text-rose-700 mt-2">The widget key <span className="font-mono">{widgetKey}</span> is not recognized.</p>
            </div>
          </div>
        );
    }
  };


  const fetchSummaries = async () => {
    try {
      let params = {};
      if (startDate && endDate) {
        params = { startDate, endDate };
      }
      const token = localStorage.getItem('token');
      const query = startDate && endDate ? `?startDate=${startDate}&endDate=${endDate}` : '';
      const [ccRes, agentRes, counselorRes] = await Promise.all([
        axios.get(`/api/dashboard/callcenter-summary${query}`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`/api/dashboard/agent-summary${query}`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`/api/dashboard/counselor-summary${query}`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setCallCenterSummary(ccRes.data);
      setAgentSummary(agentRes.data);
      setCounselorSummary(counselorRes.data);
    } catch (err) {
      console.error("Failed to fetch summaries", err);
    }
  };

  useEffect(() => {
    const rawUser = localStorage.getItem('user');
    let currentUser = null;
    if (rawUser) {
      currentUser = JSON.parse(rawUser);
      setUser(currentUser);
    }

    if (currentUser?.role === 'CallCenter' || currentUser?.role === 'Call Center' || currentUser?.role === 'Call Center Supervisor') {
      axios.get('/api/dashboard/callcenter-dashboard', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      })
        .then(res => {
          setCallCenterDashboardData(res.data);
          // Seed planned visit date inputs from DB
          const map = {};
          (res.data.students || []).forEach(s => {
            if (s.plannedVisitDate) {
              map[s.studentNumber] = getKathmanduDateString(s.plannedVisitDate);
            }
          });
          setPlannedVisitDates(map);
        })
        .catch(err => console.error(err));

      // ALSO fetch stats to populate the actual visits and website leads breakdown
      axios.get('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      })
        .then(res => setStats(res.data))
        .catch(err => console.error(err));
    } else {
      axios.get('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      })
        .then(res => setStats(res.data))
        .catch(err => console.error("Using fallback stats due to missing DB connection length."));
    }

    // Fetch all zones for dropdowns (needed for ALL roles)
    axios.get('/api/zones', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => setAllZones(res.data))
      .catch(err => console.error("Failed to fetch zones", err));

    // Fetch Level Summary
    axios.get('/api/dashboard/level-summary', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => setLevelSummary(res.data))
      .catch(err => console.error("Failed to fetch level summary", err));


    fetchSummaries();
  }, []);

  const handleInlineCallLog = async (studentNumber) => {
    const remarks = inlineCallNotes[studentNumber] || '';
    const student = (callCenterDashboardData.students || []).find(s => s.studentNumber === studentNumber);
    const lastCall = student?.calls && student.calls.length > 0 ? student.calls[student.calls.length - 1] : null;
    const status = inlineCallStatus[studentNumber] || lastCall?.callStatus || "Call Received";

    if (!remarks.trim() && status === 'Call Received') {
      return alert("Please enter call notes or change the status.");
    }

    try {
      await axios.post(`/api/students/${studentNumber}/calls`, {
        callStatus: status === 'Uncalled' ? 'Call Received' : status,
        callRemarks: remarks.trim() || `Status updated to ${status}`
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setInlineCallNotes(prev => ({ ...prev, [studentNumber]: '' }));

      // Refresh the data to update counts instantly
      const res = await axios.get('/api/dashboard/callcenter-dashboard', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setCallCenterDashboardData(res.data);

      const statsRes = await axios.get('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStats(statsRes.data);

      // Clear local status override — server data now reflects the correct status
      setInlineCallStatus(prev => {
        const updated = { ...prev };
        delete updated[studentNumber];
        return updated;
      });

      alert('Call Logged Successfully ✅');
    } catch (err) {
      console.error(err);
      alert('Failed to log call');
    }
  };

  const handleInlineCallStatusChange = async (studentNumber, newStatus) => {
    if (newStatus === 'Uncalled') return;
    const remarks = inlineCallNotes[studentNumber] || '';
    // Optimistically update local state for immediate visual feedback
    setInlineCallStatus(prev => ({ ...prev, [studentNumber]: newStatus }));
    try {
      await axios.post(`/api/students/${studentNumber}/calls`, {
        callStatus: newStatus,
        callRemarks: remarks.trim() || `Status updated to ${newStatus}`
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      // Clear note input for this student since we just logged it
      setInlineCallNotes(prev => ({ ...prev, [studentNumber]: '' }));

      // Refresh the data to update counts instantly
      const res = await axios.get('/api/dashboard/callcenter-dashboard', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setCallCenterDashboardData(res.data);

      const statsRes = await axios.get('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStats(statsRes.data);

      // Clear local override — server data now reflects the correct status
      setInlineCallStatus(prev => {
        const updated = { ...prev };
        delete updated[studentNumber];
        return updated;
      });

    } catch (err) {
      console.error("Failed to auto-save call status", err);
      // Revert local state on failure
      setInlineCallStatus(prev => {
        const updated = { ...prev };
        delete updated[studentNumber];
        return updated;
      });
      alert('Failed to save call status. Please try again.');
    }
  };

  const handleZoneChange = async (studentNumber, zoneId) => {
    try {
      await axios.patch(`/api/students/${studentNumber}/zone`, { zoneId }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      // Update local state to reflect change immediately
      setCallCenterDashboardData(prev => ({
        ...prev,
        students: prev.students.map(s =>
          s.studentNumber === studentNumber ? { ...s, zoneId: parseInt(zoneId), zone: allZones.find(z => z.id === parseInt(zoneId)) } : s
        )
      }));

      // Also refresh stats to update the dashboard breakdown
      axios.get('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      }).then(res => setStats(res.data));

    } catch (err) {
      console.error("Failed to update zone", err);
      alert("Failed to update zone. Please try again.");
    }
  };

  const handleNextFollowUpDateChange = async (studentNumber, date) => {
    try {
      await axios.put(`/api/students/${studentNumber}`, { nextFollowUpDate: date || null }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      // Fetch latest call center dashboard stats and student lists
      const res = await axios.get('/api/dashboard/callcenter-dashboard', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setCallCenterDashboardData(res.data);

      // Also fetch global dashboard stats to synchronize "Actual Visits Today" and other counters
      const statsRes = await axios.get('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStats(statsRes.data);
    } catch (err) {
      console.error("Failed to update next follow up date", err);
    }
  };

  const handleDialerCall = (student) => {
    openDialer(student.phoneNumber, student);
  };

  const [waModalOpen, setWaModalOpen] = useState(false);
  const [waSelectedStudent, setWaSelectedStudent] = useState(null);
  const [viberModalOpen, setViberModalOpen] = useState(false);
  const [viberSelectedStudent, setViberSelectedStudent] = useState(null);

  const openEmailModal = (student) => {
    if (!student.email) {
      setDialerToast({ type: 'error', message: 'No email found for this student' });
      return;
    }
    setEmailModalStudent(student);
  };

  const openWhatsAppModal = (student) => {
    setWaSelectedStudent(student);
    setWaModalOpen(true);
  };

  const openViberModal = (student) => {
    setViberSelectedStudent(student);
    setViberModalOpen(true);
  };

  const handleWhatsAppSuccess = async (message) => {
    setDialerToast({ type: 'success', message });
    // Refresh dashboard to show the new log note
    try {
      const dashRes = await axios.get('/api/dashboard/callcenter-dashboard', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setCallCenterDashboardData(dashRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSavePlannedVisit = async (studentNumber, customValue = undefined) => {
    setSavingVisitDate(prev => ({ ...prev, [studentNumber]: true }));
    try {
      const dateVal = customValue !== undefined ? customValue : (plannedVisitDates[studentNumber] || null);
      await axios.patch(`/api/students/${studentNumber}/planned-visit`, {
        plannedVisitDate: dateVal || null,
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      // Refresh stats to update today/tomorrow counts
      const res = await axios.get('/api/dashboard/callcenter-dashboard', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setCallCenterDashboardData(res.data);

      // Also refresh the stats dashboard breakdown
      const statsRes = await axios.get('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStats(statsRes.data);

      // Re-seed planned visit dates from refreshed data
      const map = {};
      (res.data.students || []).forEach(s => {
        if (s.plannedVisitDate) {
          map[s.studentNumber] = getKathmanduDateString(s.plannedVisitDate);
        }
      });
      setPlannedVisitDates(prev => ({ ...prev, ...map }));
    } catch (err) {
      console.error('Failed to save planned visit date', err);
    } finally {
      setSavingVisitDate(prev => ({ ...prev, [studentNumber]: false }));
    }
  };

  const handleSearch = async () => {
    if (!searchPhone.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await axios.get(`/api/students/search?phone=${searchPhone}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSearchResults(res.data);
      if (res.data.length === 1) {
        navigate(`/students?filter=all&highlight=${res.data[0].studentNumber}`);
      }
    } catch (err) {
      console.error(err);
      setSearchResults([]);
    }
  };

  const handleUpdateRemarks = async () => {
    try {
      await axios.put(`/api/students/${selectedStudentForRemarks.studentNumber}`, {
        remarks,
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUpdateRemarksModal(false);
      setSelectedStudentForRemarks(null);
      setRemarks('');
      // Optionally refresh search results
      handleSearch();
    } catch (error) {
      console.error(error);
      alert('Failed to update remarks.');
    }
  };

  return (
    <div className="p-4 font-sans bg-slate-50/30 min-h-screen">
      <div className="max-w-[1600px] mx-auto">
        {/* Gamified Welcome Banner */}
        <WelcomeBanner user={user} stats={stats} />

        {/* Dynamic Widget Layout Grid */}
        <div className="grid grid-cols-12 gap-6 items-start mt-6">
          {finalWidgetKeys.length > 0 ? (
            finalWidgetKeys.map(widgetKey => renderWidget(widgetKey))
          ) : (
            <div className="col-span-12 rounded-3xl border border-dashed border-slate-300 bg-white/80 p-12 text-center text-slate-500 shadow-sm">
              <p className="text-sm font-medium">No dashboard widgets are enabled for your role yet.</p>
              <p className="text-xs text-slate-400 mt-2">Ask your administrator to assign dashboard widget permissions for your account.</p>
            </div>
          )}
        </div>
      </div>

      {/* Update Remarks Modal */}
      {updateRemarksModal && selectedStudentForRemarks && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Update Remarks for {selectedStudentForRemarks.fullName}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select value={newCallStatus} onChange={e => setNewCallStatus(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                  <option value="">Select call status</option>
                  <option value="Call Received">Call Received</option>
                  <option value="Call Not Received">Call Not Received</option>
                  <option value="Completed">Completed</option>
                  <option value="Follow-up">Follow-up</option>
                  <option value="No Answer">No Answer</option>
                  <option value="Busy">Busy</option>
                  <option value="Rescheduled">Rescheduled</option>
                  <option value="Contacted">Contacted</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Enter remarks..."
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => setUpdateRemarksModal(false)}
                  className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateRemarks}
                  className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 transition"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Student Modal */}
      {viewModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-slate-800">{selectedStudent.fullName}</h3>
                <p className="text-xs text-slate-500 mt-0.5">Student Details & Interaction History</p>
              </div>
              <button onClick={closeViewModal} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-8">
              {/* Basic Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Email</label>
                  <p className="text-sm text-slate-700 font-medium">{selectedStudent.email}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Phone</label>
                  <p className="text-sm text-slate-700 font-medium">{selectedStudent.phoneNumber}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Counselor</label>
                  <p className="text-sm text-slate-700 font-medium">{selectedStudent.councelorName || 'Not Assigned'}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Program</label>
                  <p className="text-sm text-slate-700 font-medium">{selectedStudent.studyProgram?.name || '-'}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Zone</label>
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${selectedStudent.zone?.name === 'Green' ? 'bg-green-50 border-green-200 text-green-700' :
                        selectedStudent.zone?.name === 'Yellow' ? 'bg-yellow-50 border-yellow-200 text-yellow-700' :
                          'bg-red-50 border-red-200 text-red-700'
                      }`}>
                      {selectedStudent.zone?.name || 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              {/* History Section */}
              <div className="space-y-6 pt-4 border-t border-slate-50">
                {/* Calls History */}
                <div>
                  <h4 className="text-sm font-bold text-indigo-600 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-indigo-500 rounded-full"></span>
                    Call History
                  </h4>
                  {selectedStudent.calls?.length > 0 ? (
                    <div className="space-y-3">
                      {selectedStudent.calls.slice().reverse().map(call => (
                        <div key={call.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-xs font-bold text-slate-700">{call.callStatus}</span>
                            <span className="text-[10px] text-slate-400">{new Date(call.callDate).toLocaleString()}</span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed italic">{call.callRemarks || 'No remarks recorded'}</p>
                        </div>
                      ))}
                    </div>
                  ) : <p className="text-xs text-slate-400 italic bg-slate-50 p-4 rounded-xl text-center">No call logs found</p>}
                </div>

                {/* Visit History */}
                <div>
                  <h4 className="text-sm font-bold text-emerald-600 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-emerald-500 rounded-full"></span>
                    Visit History
                  </h4>
                  {selectedStudent.visits?.length > 0 ? (
                    <div className="space-y-3">
                      {selectedStudent.visits.slice().reverse().map(visit => (
                        <div key={visit.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-xs font-bold text-slate-700">{visit.visitStatus}</span>
                            <span className="text-[10px] text-slate-400">{new Date(visit.visitDate).toLocaleString()}</span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed italic">{visit.visitRemarks || 'No notes recorded'}</p>
                        </div>
                      ))}
                    </div>
                  ) : <p className="text-xs text-slate-400 italic bg-slate-50 p-4 rounded-xl text-center">No visit records found</p>}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button onClick={closeViewModal} className="px-6 py-2 bg-slate-800 text-white text-xs font-bold rounded-lg hover:bg-slate-700 transition shadow-lg">
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
      
      <WhatsAppModal 
        isOpen={waModalOpen} 
        onClose={() => setWaModalOpen(false)} 
        student={waSelectedStudent}
        onSuccess={handleWhatsAppSuccess}
      />

      <ViberModal
        isOpen={viberModalOpen}
        onClose={() => setViberModalOpen(false)}
        student={viberSelectedStudent}
        onSuccess={handleWhatsAppSuccess} 
      />

      <ViberModal
        isOpen={viberModalOpen}
        onClose={() => setViberModalOpen(false)}
        student={viberSelectedStudent}
        onSuccess={handleWhatsAppSuccess} 
      />

      <EmailModal 
        student={emailModalStudent} 
        onClose={() => setEmailModalStudent(null)} 
      />
    </div>
  );
}

export default Dashboard;

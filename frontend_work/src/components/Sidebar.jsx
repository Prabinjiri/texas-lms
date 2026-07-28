import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, GraduationCap, BookOpen, Calendar, MapPin, Users, User, Database, BarChart2, LogOut, Phone, Activity, Download, MessageCircle, MessageSquare, Kanban, Mail, Trophy, HelpCircle, Brain, X, ChevronDown, Plus, Volume2, Settings, Megaphone } from 'lucide-react';

function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [studentsOpen, setStudentsOpen] = useState(false);
  const [user, setUser] = useState(null);
  const userRole = user?.role?.trim();
  const normalizedRole = userRole?.toLowerCase();
  const isCallCenter = normalizedRole === 'callcenter' || normalizedRole === 'call center';
  const isAgent = normalizedRole === 'agent';
  const isRestricted = isCallCenter || isAgent;

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);
  const [sentimentEnabled, setSentimentEnabled] = useState(
    () => localStorage.getItem('sentimentEnabled') !== 'false'
  );

  const toggleSentiment = () => {
    setSentimentEnabled(prev => {
      const next = !prev;
      localStorage.setItem('sentimentEnabled', String(next));
      return next;
    });
  };

  useEffect(() => {
    const rawUser = localStorage.getItem('user');
    if (rawUser) setUser(JSON.parse(rawUser));

    const handleInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setShowInstallBtn(false);
    }

    return () => window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
  }, []);

  const isSecure = window.location.protocol === 'https:' || window.location.hostname === 'localhost';

  const handleLogout = () => {
    localStorage.removeItem('user');
    window.location.href = '/';
  };

  const hasMenuAccess = (menuKey) => {
    if (normalizedRole === 'admin') return true;
    
    // Check specific permissions from DB
    if (user?.permissions && Array.isArray(user.permissions)) {
      if (user.permissions.includes(menuKey)) return true;
      // If the user has SOME menu permissions defined, we strictly follow that list
      if (user.permissions.some(p => p.startsWith('menu_'))) return false;
    }
    
    // Fallback for older roles or cases where permissions are not yet defined
    if (menuKey === 'menu_dashboard') return true;
    if (menuKey === 'menu_students') return true;
    if (menuKey === 'menu_programs' && !isRestricted) return true;
    if (menuKey === 'menu_intakes' && !isRestricted) return true;
    if (menuKey === 'menu_zones' && !isRestricted) return true;
    if (menuKey === 'menu_users' && !isRestricted) return true;
    if (menuKey === 'menu_roles' && normalizedRole === 'admin') return true;
    if (menuKey === 'menu_master' && !isRestricted) return true;
    if (menuKey === 'menu_report' && !isRestricted) return true;
    if (menuKey === 'menu_activity_log' && normalizedRole === 'admin') return true;
    if (menuKey === 'menu_dialer_settings') return true;
    if (menuKey === 'menu_whatsapp_settings' && normalizedRole === 'admin') return true;
    if (menuKey === 'menu_email_settings' && normalizedRole === 'admin') return true;
    if (menuKey === 'menu_pipeline') return !isRestricted;
    if (menuKey === 'menu_leaderboard') {
      const isHead = userRole === 'ProgramHead' || userRole === 'DepartmentHead';
      const isCounselor = userRole === 'Counselor' || userRole === 'Counsellor';
      return isHead || isCounselor;
    }
    
    return false;
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-[90] md:hidden backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      <div className={`h-screen w-64 bg-white border-r border-gray-200 flex flex-col fixed md:static inset-y-0 left-0 z-[100] transform transition-transform duration-300 ease-in-out font-sans ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        {/* Logo Section */}
        <div className="p-3 flex items-center justify-between border-b border-gray-100 mb-2 h-16">
          <div className="flex-1 flex justify-center h-full">
            <img src="/app_logo.png" alt="Texas College Logo" className="max-h-full object-contain" onError={( e ) => { e.target.onerror = null; e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="160" height="60"><text x="0" y="35" font-family="sans-serif" font-size="16" fill="%23e11d48">TEXAS COLLEGE</text></svg>' }} />
          </div>
          <button onClick={onClose} className="md:hidden p-1.5 text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto custom-scrollbar px-1.5 py-2">
        <ul className="space-y-0.5">
          {hasMenuAccess('menu_dashboard') && (
            <>
              <div className="px-3 py-1 text-[9px] font-black text-slate-400 uppercase tracking-widest">Overview</div>
              <li>
                <NavLink to="/dashboard" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                  <LayoutDashboard size={16} className={`mr-2.5 transition-colors ${location.pathname === '/dashboard' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                  <span className="font-bold text-xs">Dashboard</span>
                </NavLink>
              </li>
              {hasMenuAccess('menu_pipeline') && (
                <li>
                  <NavLink to="/pipeline" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                    <Kanban size={16} className={`mr-2.5 transition-colors ${location.pathname === '/pipeline' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                    <span className="font-bold text-xs">Visual Pipeline</span>
                  </NavLink>
                </li>
              )}
            </>
          )}
          
          {(hasMenuAccess('menu_students') || hasMenuAccess('menu_programs') || hasMenuAccess('menu_intakes') || hasMenuAccess('menu_zones')) && (
            <div className="px-3 py-1 mt-3 text-[9px] font-black text-slate-400 uppercase tracking-widest">Management</div>
          )}
          
          {hasMenuAccess('menu_students') && (
            isRestricted ? (
              <>
                {userRole === 'Agent' ? (
                  <li>
                    <NavLink to="/students?filter=mystudents" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${location.search.includes('filter=mystudents') ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                      <Users size={16} className={`mr-2.5 transition-colors ${location.search.includes('filter=mystudents') ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                      <span className="font-bold text-xs">My Recommendation</span>
                    </NavLink>
                  </li>
                ) : (
                  <li>
                    <NavLink to="/students" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${location.pathname === '/students' && !location.search ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                      <GraduationCap size={16} className={`mr-2.5 transition-colors ${location.pathname === '/students' && !location.search ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                      <span className="font-bold text-xs">Assigned Students</span>
                    </NavLink>
                  </li>
                )}
              </>
            ) : (
              <li>
                <div onClick={() => setStudentsOpen(!studentsOpen)} className={`cursor-pointer flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200 group ${location.pathname.startsWith('/students') ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                  <div className="flex items-center">
                    <GraduationCap size={16} className={`mr-2.5 transition-colors ${location.pathname.startsWith('/students') ? 'text-indigo-500' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                    <span className="font-bold text-xs">Students</span>
                  </div>
                  <ChevronDown size={12} className={`transition-transform duration-300 ${studentsOpen ? 'rotate-180' : ''}`} />
                </div>
                
                {/* Expanded Child Submenu */}
                {studentsOpen && (() => {
                  const studentMenuGroups = [
                    {
                      label: "My Workspace",
                      items: [
                        ['all', 'Student Directory'],
                        ['mystudents', 'My Assigned Leads'],
                        ['calllist', 'My Call List'],
                        ['hot', 'Hot Leads'],
                        ['todays_queue', "Today's Visit Queue"],
                        ['followup', 'Follow-up List'],
                      ]
                    },
                    {
                      label: "Lead Pipeline",
                      items: [
                        ['pending-callcenter', 'Pending Call Center'],
                        ['pending-counselor', 'Pending Counselor'],
                        ['assigned', 'Assigned Students'],
                        ['admitted', 'Admitted Students'],
                      ]
                    },
                    {
                      label: "Visits & Tracking",
                      items: [
                        ['visiting', 'Future Visits'],
                        ['visited', 'Completed Visits'],
                        ['campus-visitors', 'Campus Visitors', '/students?filter=campus-visitors&source=College Visit'],
                      ]
                    },
                    {
                      label: "Segments",
                      items: [
                        ['references', 'References'],
                        ['idle', 'Idle Leads (1+ Week)'],
                        ...(normalizedRole === 'admin' ? [['deleted', 'Deleted Students']] : [])
                      ]
                    }
                  ];

                  return (
                    <div className="mt-1 ml-4 border-l-2 border-slate-100 flex flex-col space-y-4 py-2 animate-in slide-in-from-top-2 duration-200">
                      {studentMenuGroups.map((group, idx) => (
                        <div key={idx} className="flex flex-col">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-4 mb-1.5">{group.label}</span>
                          {group.items.map(([filter, title, customPath]) => {
                            const isAllActive = filter === 'all' && location.pathname === '/students' && !location.search;
                            const isSearchActive = location.search.includes(`filter=${filter}`);
                            const isActive = isAllActive || (filter !== 'all' && isSearchActive);
                            
                            return (
                              <NavLink 
                                key={filter} 
                                to={customPath || `/students${filter === 'all' ? '' : `?filter=${filter}`}`} 
                                className={`flex items-center text-[11px] py-1.5 pl-4 pr-3 rounded-r-lg transition-all border-l-2 -ml-[2px] ${isActive ? 'bg-indigo-50 text-indigo-700 font-bold border-indigo-500' : 'text-slate-500 border-transparent hover:text-indigo-600 hover:bg-slate-50/50 hover:border-slate-300'}`}
                              >
                                {title}
                              </NavLink>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </li>
            )
          )}

          <li>
            <NavLink to="/program-catalog" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
              <BookOpen size={16} className={`mr-2.5 transition-colors ${location.pathname === '/program-catalog' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
              <span className="font-bold text-xs">Program Catalog</span>
            </NavLink>
          </li>

          {hasMenuAccess('menu_programs') && (
            <li>
              <NavLink to="/programs" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                <Database size={16} className={`mr-2.5 transition-colors ${location.pathname === '/programs' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                <span className="font-bold text-xs">Manage Programs</span>
              </NavLink>
            </li>
          )}
          
          {hasMenuAccess('menu_intakes') && (
            <li>
              <NavLink to="/intakes" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                <Calendar size={16} className={`mr-2.5 transition-colors ${location.pathname === '/intakes' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                <span className="font-bold text-xs">Intakes</span>
              </NavLink>
            </li>
          )}
          
          {hasMenuAccess('menu_zones') && (
            <li>
              <NavLink to="/zones" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                <MapPin size={16} className={`mr-2.5 transition-colors ${location.pathname === '/zones' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                <span className="font-bold text-xs">Zones</span>
              </NavLink>
            </li>
          )}

          {(hasMenuAccess('menu_users') || hasMenuAccess('menu_roles') || hasMenuAccess('menu_master')) && (
            <div className="px-3 py-1 mt-3 text-[9px] font-black text-slate-400 uppercase tracking-widest">Administration</div>
          )}
          
          {hasMenuAccess('menu_users') && (
            <li>
              <NavLink to="/users" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                <Users size={16} className={`mr-2.5 transition-colors ${location.pathname === '/users' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                <span className="font-bold text-xs text-left flex-1">User Management</span>
              </NavLink>
            </li>
          )}
          
          {hasMenuAccess('menu_report') && (
            <>
              <div className="px-3 py-1 mt-3 text-[9px] font-black text-slate-400 uppercase tracking-widest">Analytics</div>
              <li>
                <NavLink to="/report" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                  <BarChart2 size={16} className={`mr-2.5 transition-colors ${location.pathname === '/report' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                  <span className="font-bold text-xs">Reports</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/conversion-analytics" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                  <Activity size={16} className={`mr-2.5 transition-colors ${location.pathname === '/conversion-analytics' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                  <span className="font-bold text-xs">Conversion Funnel</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/activity-logs" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                  <Database size={16} className={`mr-2.5 transition-colors ${location.pathname === '/activity-logs' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                  <span className="font-bold text-xs">System Activity Logs</span>
                </NavLink>
              </li>
            </>
          )}

          {(hasMenuAccess('menu_dialer_settings') || hasMenuAccess('menu_whatsapp_settings') || hasMenuAccess('menu_email_settings') || hasMenuAccess('menu_pipeline') || hasMenuAccess('menu_broadcast') || hasMenuAccess('menu_omni_inbox') || hasMenuAccess('menu_agent_training') || hasMenuAccess('menu_chatbot_settings')) && (
            <>
              <div className="px-3 py-1 mt-3 text-[9px] font-black text-slate-400 uppercase tracking-widest">Tools</div>
              {hasMenuAccess('menu_omni_inbox') && (
                <li>
                  <NavLink to="/omni-inbox" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                    <MessageSquare size={16} className={`mr-2.5 transition-colors ${location.pathname === '/omni-inbox' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                    <span className="font-bold text-xs">Omni Inbox</span>
                  </NavLink>
                </li>
              )}
              {hasMenuAccess('menu_agent_training') && (
                <li>
                  <NavLink to="/agent-training" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                    <Brain size={16} className={`mr-2.5 transition-colors ${location.pathname === '/agent-training' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                    <span className="font-bold text-xs">AI Agent Training</span>
                  </NavLink>
                </li>
              )}
              {hasMenuAccess('menu_chatbot_settings') && (
                <li>
                  <NavLink to="/chatbot-settings" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                    <Settings size={16} className={`mr-2.5 transition-colors ${location.pathname === '/chatbot-settings' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                    <span className="font-bold text-xs">Chatbot Channels</span>
                  </NavLink>
                </li>
              )}
              {hasMenuAccess('menu_broadcast') && (
                <li>
                  <NavLink to="/re-engage" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                    <Megaphone size={16} className={`mr-2.5 transition-colors ${location.pathname === '/re-engage' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                    <span className="font-bold text-xs">Re-engage (Broadcast)</span>
                  </NavLink>
                </li>
              )}
              {hasMenuAccess('menu_broadcast') && (
                <li>
                  <NavLink to="/broadcast" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                    <Volume2 size={16} className={`mr-2.5 transition-colors ${location.pathname === '/broadcast' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                    <span className="font-bold text-xs">Voice Broadcast</span>
                  </NavLink>
                </li>
              )}

              {hasMenuAccess('menu_leaderboard') && (
                <li>
                  <NavLink to="/leaderboard" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                    <Trophy size={16} className={`mr-2.5 transition-colors ${location.pathname === '/leaderboard' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
                    <span className="font-bold text-xs">Leaderboard</span>
                  </NavLink>
                </li>
              )}
            </>
          )}

          <div className="px-3 py-1 mt-3 text-[9px] font-black text-slate-400 uppercase tracking-widest">Support</div>
          <li>
            <NavLink to="/user-guide" className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-all duration-200 group ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
              <HelpCircle size={16} className={`mr-2.5 transition-colors ${location.pathname === '/user-guide' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`} />
              <span className="font-bold text-xs">Guide</span>
            </NavLink>
          </li>
        </ul>
      </nav>

      {/* Logout Button — Fixed at bottom */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50">
        <button onClick={handleLogout} className="flex items-center space-x-2.5 px-3 py-2 w-full rounded-lg hover:bg-rose-50 hover:text-rose-600 text-slate-600 transition-all cursor-pointer font-bold group">
          <LogOut size={16} className="text-slate-400 group-hover:text-rose-500" /> 
          <span className="text-xs">Logout</span>
        </button>
      </div>
      </div>
    </>
  );
}

export default Sidebar;

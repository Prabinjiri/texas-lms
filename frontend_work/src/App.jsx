import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Phone, Menu } from 'lucide-react';
import DialerPad from './components/DialerPad';
import Sidebar from './components/Sidebar';
import Dashboard from './Dashboard';
import Login from './pages/Login';
import Students from './pages/Students';
import AddStudent from './pages/AddStudent';
import EditStudent from './pages/EditStudent';
import UsersList from './pages/Users';
import AddUser from './pages/AddUser';
import EditUser from './pages/EditUser';
import Roles from './pages/Roles';
import GenericCrud from './components/GenericCrud';
import Reports from './pages/Reports';
import PublicRegistration from './pages/PublicRegistration';
import PublicWebsiteRegistration from './pages/PublicWebsiteRegistration';
import PublicCollegeVisitRegistration from './pages/PublicCollegeVisitRegistration';
import PublicLocationVisitForm from './pages/PublicLocationVisitForm';
import DialerSettings from './pages/DialerSettings';
import ProgramTargets from './pages/ProgramTargets';
import UserTargets from './pages/UserTargets';
import PasswordChange from './pages/PasswordChange';
import WhatsAppSettings from './pages/WhatsAppSettings';
import EmailSettings from './pages/EmailSettings';
import ActivityLog from './pages/ActivityLog';
import Pipeline from './pages/Pipeline';
import Leaderboard from './pages/Leaderboard';
import PublicBooking from './pages/PublicBooking';
import NotificationBell from './components/NotificationBell';
import ChangePasswordModal from './components/ChangePasswordModal';
import { Lock } from 'lucide-react';
import UserGuide from './pages/UserGuide';
import CallSentimentLog from './pages/CallSentimentLog';
import PWAInstallBanner from './components/PWAInstallBanner';
import ProgramCatalog from './pages/ProgramCatalog';
import PublicFacebookRegistration from './pages/PublicFacebookRegistration';
import ConversionAnalytics from './pages/ConversionAnalytics';
import VoiceBroadcast from './pages/VoiceBroadcast';
import OmniInbox from './pages/OmniInbox';
import AgentTraining from './pages/AgentTraining';
import PublicBot from './pages/PublicBot';
import ChatbotSettings from './pages/ChatbotSettings';
import PublicShortForm from './pages/PublicShortForm';

import ReEngage from './pages/ReEngage';

// Layout wrapper for authenticated pages
const MainLayout = () => {
  const [user, setUser] = React.useState(null);
  const [isDialerOpen, setIsDialerOpen] = React.useState(false);
  const [dialerNumber, setDialerNumber] = React.useState('');
  const [dialerStudent, setDialerStudent] = React.useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = React.useState(false);

  const openDialer = (phone = '', student = null) => {
    setDialerNumber(phone);
    setDialerStudent(student);
    setIsDialerOpen(true);
  };

  React.useEffect(() => {
    const rawUser = localStorage.getItem('user');
    if (!rawUser) {
      window.location.href = '/';
    } else {
      setUser(JSON.parse(rawUser));
    }
    const handleUpdate = () => {
      const raw = localStorage.getItem('user');
      if (raw) setUser(JSON.parse(raw));
    };

    window.addEventListener('userUpdate', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('userUpdate', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  if (!user) return null;
  
  return (
    <div className="flex h-screen bg-white font-sans overflow-hidden relative">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header matched to screenshot */}
        <header className="bg-white border-b border-gray-200 px-4 py-2 flex justify-between items-center shadow-sm z-10 w-full relative">
          <div className="flex items-center">
            <button 
              onClick={() => setIsSidebarOpen(true)} 
              className="md:hidden mr-2 p-1.5 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Menu size={18} />
            </button>
            <h1 className="text-base font-bold text-slate-800 tracking-tight truncate max-w-[120px] md:max-w-none uppercase">Dashboard</h1>
          </div>
          
          <div className="flex items-center">
             {/* Notification Bell */}
             {user?.role?.toLowerCase() !== 'agent' && <NotificationBell />}
             {/* Global Dialer Button */}
             <button 
               onClick={() => openDialer()} 
               className="mr-2 md:mr-3 p-1.5 md:p-2 bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 transition-all shadow-sm border border-indigo-100"
               title="Open Dialer Pad"
             >
               <Phone size={14} className="fill-indigo-600" />
             </button>
             
             {/* Change Password Trigger */}
             <button 
               onClick={() => setIsPasswordModalOpen(true)} 
               className="mr-2 md:mr-3 p-1.5 md:p-2 bg-slate-50 text-slate-500 rounded-full hover:bg-slate-100 hover:text-indigo-600 transition-all border border-slate-100 shadow-sm flex items-center justify-center"
               title="Change Password / Security"
             >
               <Lock size={14} />
             </button>

             <div className="text-right mr-2 hidden sm:block">
               <div className="font-bold text-[11px] text-gray-900 leading-tight">{user.fullName}</div>
               <div className="text-[9px] text-blue-500 font-bold uppercase tracking-tight">{user.role}</div>
             </div>
             <div className="w-8 h-8 rounded-full bg-blue-100 border-2 border-blue-300 overflow-hidden flex items-center justify-center text-blue-700 text-xs font-bold uppercase shrink-0">
                {user.fullName.charAt(0)}
             </div>
          </div>
        </header>

        {/* Scrollable Main Content */}
        <main className="flex-1 overflow-y-auto bg-white">
          <Outlet context={{ openDialer }} />
        </main>
      </div>

      {/* Global Dialer Pad Modal */}
      {isDialerOpen && (
        <DialerPad 
          initialNumber={dialerNumber} 
          student={dialerStudent} 
          onClose={() => setIsDialerOpen(false)} 
          user={user} 
        />
      )}

      {/* Change Password Modal */}
      <ChangePasswordModal 
        isOpen={isPasswordModalOpen} 
        onClose={() => setIsPasswordModalOpen(false)} 
      />

      {/* PWA Install Banner */}
      <PWAInstallBanner appName="Texas LMS" />
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/s" element={<PublicShortForm />} />
        <Route path="/register" element={<PublicRegistration />} />
        <Route path="/apply/website" element={<PublicWebsiteRegistration />} />
        <Route path="/visit/website" element={<PublicWebsiteRegistration />} />
        <Route path="/apply/visit" element={<PublicCollegeVisitRegistration />} />
        <Route path="/visit/:loc" element={<PublicLocationVisitForm />} />
        <Route path="/book/:username" element={<PublicBooking />} />
        <Route path="/visit/fb" element={<PublicFacebookRegistration />} />
        <Route path="/bot" element={<PublicBot />} />
        
        {/* Protected Routes inside Layout */}
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/students/add" element={<AddStudent />} />
          <Route path="/students/edit/:id" element={<EditStudent />} />
          <Route path="/users" element={<UsersList />} />
          <Route path="/users/add" element={<AddUser />} />
          <Route path="/users/edit/:id" element={<EditUser />} />
          <Route path="/roles" element={<Roles />} />
          <Route path="/program-catalog" element={<ProgramCatalog />} />
          <Route path="/programs" element={<GenericCrud endpoint="programs" title="Programs" entity="Program" columns={[{key: 'name', label: 'Program Name'}, {key: 'levelId', label: 'Academic Level', type: 'select', optionsKey: 'levels', relationKey: 'level'}, {key: 'durationYears', label: 'Duration (Years)', type: 'number'}, {key: 'totalCredits', label: 'Total Credit Hour', type: 'number'}, {key: 'totalFee', label: 'Total Fee', type: 'number'}, {key: 'brochureUrl', label: 'Brochure PDF', type: 'file'}, {key: 'sortOrder', label: 'Display Order', type: 'number'}, {key: 'isActive', label: 'Status', type: 'boolean'}]} />} />
          <Route path="/levels" element={<GenericCrud endpoint="levels" title="Academic Levels" entity="Level" columns={[{key: 'name', label: 'Level Name'}]} />} />
          <Route path="/zones" element={<GenericCrud endpoint="zones" title="Zones" entity="Zone" columns={[{key: 'name', label: 'Zone Name'}]} />} />
          <Route path="/intakes" element={<GenericCrud endpoint="intakes" title="Intakes" entity="Intake" columns={[{key: 'name', label: 'Name'}, {key: 'startDate', type:'date', label: 'Start'}, {key: 'endDate', type:'date', label: 'End'}]} />} />
          <Route path="/dialer-settings" element={<DialerSettings />} />
          <Route path="/program-targets" element={<ProgramTargets />} />
          <Route path="/user-targets" element={<UserTargets />} />
          <Route path="/change-password" element={<PasswordChange />} />
          <Route path="/whatsapp-settings" element={<WhatsAppSettings />} />
          <Route path="/email-settings" element={<EmailSettings />} />
          <Route path="/omni-inbox" element={<OmniInbox />} />
          <Route path="/agent-training" element={<AgentTraining />} />
          <Route path="/chatbot-settings" element={<ChatbotSettings />} />

          <Route path="/re-engage" element={<ReEngage />} />
          <Route path="/broadcast" element={<VoiceBroadcast />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/user-guide" element={<UserGuide />} />
          <Route path="/activity-logs" element={<ActivityLog />} />
          <Route path="/sentiment-logs" element={<CallSentimentLog />} />
          <Route path="/conversion-analytics" element={<ConversionAnalytics />} />
          <Route path="/report" element={<Reports />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

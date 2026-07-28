import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams, useOutletContext } from 'react-router-dom';
import { MessageCircle, MessageSquare, Mail, Calendar, User, Users, MapPin, Activity, Phone, DollarSign, FileText, X, ChevronRight, Eye, Edit, Trash2, Brain, Search, Clock } from 'lucide-react';
import WhatsAppModal from '../components/WhatsAppModal';
import ViberModal from '../components/ViberModal';
import EmailModal from '../components/EmailModal';
import DebouncedTextarea from '../components/DebouncedTextarea';

function Students() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { openDialer } = useOutletContext();
  const filter = searchParams.get('filter') || 'all';
  const zoneQuery = searchParams.get('zone');
  const locationQuery = searchParams.get('location');
  const sourceQuery = searchParams.get('source');
  const programQuery = searchParams.get('program');
  const dateRangeQuery = searchParams.get('dateRange');
  const callStatusQuery = searchParams.get('callStatus');
  const highlightStudentNumber = searchParams.get('highlight');
  const [students, setStudents] = useState([]);
  const [user, setUser] = useState(null);
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [newCallStatus, setNewCallStatus] = useState('');
  const [newCallRemarks, setNewCallRemarks] = useState('');
  const [newCallNextFollowUp, setNewCallNextFollowUp] = useState('');
  const [noFurtherFollowUp, setNoFurtherFollowUp] = useState(false);
  const [newCallZoneId, setNewCallZoneId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filter, zoneQuery, locationQuery, sourceQuery, programQuery, dateRangeQuery, callStatusQuery]);

  // Add visit modal
  const [addVisitModal, setAddVisitModal] = useState(false);
  const [visitDate, setVisitDate] = useState('');
  const [visitedWith, setVisitedWith] = useState('');
  const [visitLocation, setVisitLocation] = useState('');
  const [visitRemarks, setVisitRemarks] = useState('');
  const [visitStatus, setVisitStatus] = useState('Scheduled');
  const [contactMethod, setContactMethod] = useState('');
  const [feeDealt, setFeeDealt] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [nextVisitDate, setNextVisitDate] = useState('');

  // Handoff modal
  const [handoffModal, setHandoffModal] = useState(false);
  const [handoffStudentNumber, setHandoffStudentNumber] = useState(null);
  const [handoffZoneId, setHandoffZoneId] = useState(null);
  const [handoffCounselor, setHandoffCounselor] = useState('');
  const [handoffNoteText, setHandoffNoteText] = useState('');

  // Assign modal
  const [assignModal, setAssignModal] = useState(false);
  const [assigningStudents, setAssigningStudents] = useState([]);
  const [callCenterAgents, setCallCenterAgents] = useState([]);
  const [counselors, setCounselors] = useState([]);
  const [assignType, setAssignType] = useState('callcenter'); // 'callcenter' or 'counselor'
  const [selectedCallCenter, setSelectedCallCenter] = useState('');
  const [selectedCounselor, setSelectedCounselor] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [allZones, setAllZones] = useState([]);
  const [allPrograms, setAllPrograms] = useState([]);
  const [dialerLoading, setDialerLoading] = useState({});
  const [inlineCallNotes, setInlineCallNotes] = useState({});
  const [plannedVisitDates, setPlannedVisitDates] = useState({});
  const [inlineCallStatus, setInlineCallStatus] = useState({});

  // Communication Modals State
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [waSelectedStudent, setWaSelectedStudent] = useState(null);
  const [viberModalOpen, setViberModalOpen] = useState(false);
  const [viberSelectedStudent, setViberSelectedStudent] = useState(null);
  const [emailModalStudent, setEmailModalStudent] = useState(null);

  const userRole = user?.role?.trim();
  const normalizedRole = userRole?.toLowerCase();
  const isCallCenter = normalizedRole === 'callcenter' || normalizedRole === 'call center';
  const isAgent = normalizedRole === 'agent';
  const isRestricted = isCallCenter || isAgent;

  const hasPermission = (permKey) => {
    if (normalizedRole === 'admin') return true;

    // Hardcoded restriction: Agents cannot edit or delete students under any circumstance.
    if (isAgent && (permKey === 'edit_students' || permKey === 'delete_students')) {
      return false;
    }

    if (user?.permissions && Array.isArray(user.permissions)) {
      return user.permissions.includes(permKey);
    }
    
    // Fallback for older roles
    if (permKey === 'create_students') return !isRestricted;
    if (permKey === 'edit_students') return !isRestricted;
    if (permKey === 'delete_students') return userRole === 'Admin';
    return false;
  };

  const canEdit = hasPermission('edit_students');
  const canCreate = hasPermission('create_students');
  const canDelete = hasPermission('delete_students');

  useEffect(() => {
    const rawUser = localStorage.getItem('user');
    if (rawUser) setUser(JSON.parse(rawUser));

    fetchStudents();
    fetchUsers();
    fetchZones();
    fetchPrograms();
  }, [filter, zoneQuery, locationQuery, sourceQuery, programQuery, dateRangeQuery, callStatusQuery]);



  useEffect(() => {
    if (!highlightStudentNumber) return;
    const id = parseInt(highlightStudentNumber, 10);
    if (!Number.isNaN(id)) {
      if (!selectedStudent || selectedStudent.studentNumber !== id) {
        openStudentById(id);
      }
    }
  }, [highlightStudentNumber]);

  const titles = {
    'pending-counselor': 'Pending Counselor',
    'pending-callcenter': 'Pending Call Center',
    assigned: 'Assigned Students',
    visiting: 'Visiting Students',
    visited: 'Visited Students',
    admitted: 'Admitted Students',
    mystudents: 'My Students',
    idle: 'Idle Leads (1+ Week)',
    calllist: 'My Call List',
    followup: 'Follow-up List',
    todays_queue: "Today's Visit Queue",
    hot: 'Hot Leads',
    references: 'References',
    'campus-visitors': 'Location Wise Visitors',
    deleted: 'Deleted Students',
    all: 'Student Directory'
  };

  const getTitle = () => {
    if (locationQuery && sourceQuery === 'College Visit') return `${locationQuery} Campus Visits`;
    if (locationQuery) return `Students at ${locationQuery}`;
    if (sourceQuery) return `${sourceQuery} Leads`;
    if (zoneQuery) return `${zoneQuery} Zone Students`;
    if (callStatusQuery) return `Students (${callStatusQuery.replace('_', ' ')})`;
    return titles[filter] || 'Student Directory';
  };

  const fetchStudents = async () => {
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('filter', filter);
      if (zoneQuery) queryParams.append('zone', zoneQuery);
      if (locationQuery) queryParams.append('location', locationQuery);
      if (sourceQuery) queryParams.append('source', sourceQuery);
      if (programQuery) queryParams.append('program', programQuery);
      if (callStatusQuery) queryParams.append('callStatus', callStatusQuery);
      if (dateRangeQuery) {
        const today = new Date();
        if (dateRangeQuery === 'today') {
           queryParams.append('startDate', today.toISOString().split('T')[0]);
           queryParams.append('endDate', today.toISOString().split('T')[0]);
        } else if (dateRangeQuery === 'week') {
           const start = new Date(today);
           start.setDate(today.getDate() - today.getDay());
           queryParams.append('startDate', start.toISOString().split('T')[0]);
           queryParams.append('endDate', today.toISOString().split('T')[0]);
        } else if (dateRangeQuery === 'month') {
           const start = new Date(today.getFullYear(), today.getMonth(), 1);
           queryParams.append('startDate', start.toISOString().split('T')[0]);
           queryParams.append('endDate', today.toISOString().split('T')[0]);
        }
      }

      const res = await axios.get(`/api/students?${queryParams.toString()}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStudents(res.data);
    } catch (err) {
      console.error(err);
    }
  };
  const fetchUsers = async () => {
    try {
      const res = await axios.get('/api/users', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setCallCenterAgents(res.data.filter(u => {
        const r = u.role?.trim();
        return r === 'CallCenter' || r === 'Call Center' || r === 'Call Center Supervisor';
      }));
      setCounselors(res.data.filter(u => {
        const r = (u.role || '').trim().toLowerCase();
        // Show all users EXCEPT Call Center staff and Agents
        return r !== 'callcenter' && r !== 'call center' && r !== 'agent' && r !== 'call center supervisor';
      }));
    } catch (err) {
      console.error(err);
    }
  };

  const fetchZones = async () => {
    try {
      const res = await axios.get('/api/zones', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setAllZones(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPrograms = async () => {
    try {
      const res = await axios.get('/api/programs', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setAllPrograms(res.data);
    } catch (err) {
      console.error(err);
    }
  };


  const handleSelect = (id) => {
    setSelectedStudents(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSelectAll = () => {
    if (selectedStudents.length === students.length) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(students.map(s => s.studentNumber));
    }
  };

  const handleAssign = async () => {
    const targetValue = assignType === 'callcenter' ? selectedCallCenter : selectedCounselor;
    if (!targetValue) return alert(`Select a ${assignType === 'callcenter' ? 'call center staff' : 'counselor'}`);

    try {
      const updateData = assignType === 'callcenter' 
        ? { assignedCallCenter: targetValue } 
        : { councelorName: targetValue };

      await axios.post('/api/students/bulk-update', { 
        ids: assigningStudents, 
        data: updateData
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      setAssignModal(false);
      setSelectedCallCenter('');
      setSelectedCounselor('');
      setAssigningStudents([]);
      setSelectedStudents([]);
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert('Error assigning students');
    }
  };

  const handleBulkUnassign = async () => {
    if (!selectedStudents.length) return;
    if (!window.confirm(`Are you sure you want to unassign ${selectedStudents.length} students?`)) return;
    
    try {
      await axios.post('/api/students/bulk-update', { 
        ids: selectedStudents, 
        data: { councelorName: null, assignedCallCenter: null }
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSelectedStudents([]);
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert('Failed to unassign students');
    }
  };

  const openStudentById = async (studentNumber) => {
    try {
      const res = await axios.get(`/api/students/${studentNumber}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSelectedStudent(res.data);
      setIsModalOpen(true);
    } catch (error) {
      console.error(error);
      alert('Unable to load student details.');
    }
  };

  const openViewModal = (student) => {
    openStudentById(student.studentNumber);
  };

  const closeViewModal = () => {
    setIsModalOpen(false);
    setSelectedStudent(null);
    setNewCallStatus('');
    setNewCallRemarks('');
    setNewCallNextFollowUp('');
    setNoFurtherFollowUp(false);
    setNewCallZoneId('');
  };

  const handleAddCall = async () => {
    if (!newCallStatus || !newCallRemarks) {
      alert('Please enter call status and notes.');
      return;
    }
    
    if (!noFurtherFollowUp && !newCallNextFollowUp) {
      alert('Please select a Next Follow-Up Date, or check the "No further follow-up required" box if the lead is dead/admitted.');
      return;
    }

    try {
      await axios.post(`/api/students/${selectedStudent.studentNumber}/calls`, {
        callStatus: newCallStatus,
        callRemarks: newCallRemarks,
        nextFollowUpDate: noFurtherFollowUp ? null : newCallNextFollowUp,
        zoneId: newCallZoneId || undefined
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      const res = await axios.get(`/api/students/${selectedStudent.studentNumber}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSelectedStudent(res.data);
      setNewCallStatus('');
      setNewCallRemarks('');
      setNewCallNextFollowUp('');
      setNoFurtherFollowUp(false);
      setNewCallZoneId('');
      fetchStudents();
    } catch (error) {
      console.error(error);
      alert('Failed to save call history.');
    }
  };

  const handleAddVisit = async () => {
    if (!visitStatus || !contactMethod) {
      alert('Please select visit status and contact method.');
      return;
    }
    if (!nextFollowUpDate) {
      alert('Please select a Next Follow-Up Date to ensure this lead is not lost.');
      return;
    }
    try {
      await axios.post('/api/visits', {
        studentNumber: selectedStudent.studentNumber,
        visitDate: visitDate || new Date().toISOString(), // Use current if empty
        visitedWith,
        visitLocation,
        visitRemarks,
        visitStatus,
        contactMethod,
        feeDealt,
        zoneId: selectedZone,
        nextFollowUpDate,
        plannedVisitDate: nextVisitDate
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      const res = await axios.get(`/api/students/${selectedStudent.studentNumber}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSelectedStudent(res.data);
      setAddVisitModal(false);
      // Reset state
      setVisitDate('');
      setVisitedWith('');
      setVisitLocation('');
      setVisitRemarks('');
      setVisitStatus('Scheduled');
      setContactMethod('');
      setFeeDealt('');
      setSelectedZone('');
      setNextFollowUpDate('');
      setNextVisitDate('');
      fetchStudents();
    } catch (error) {
      const msg = error.response?.data?.error || 'Failed to add visit.';
      alert(msg);
    }
  };

  const handleDelete = async (studentNumber) => {
    if (!window.confirm('Are you sure you want to move this student to the recycle bin?')) return;
    try {
      await axios.post(`/api/students/${studentNumber}/soft-delete`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchStudents();
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.error || 'Failed to delete student';
      alert(msg);
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedStudents.length) return;
    if (!window.confirm(`Are you sure you want to move ${selectedStudents.length} students to the recycle bin?`)) return;
    
    try {
      await axios.post('/api/students/bulk-soft-delete', { ids: selectedStudents }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSelectedStudents([]);
      fetchStudents();
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.error || 'Failed to bulk delete students';
      alert(msg);
    }
  };

  const handleRestore = async (studentNumber) => {
    try {
      await axios.post(`/api/students/${studentNumber}/restore`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert('Failed to restore student');
    }
  };

  const handlePermanentDelete = async (studentNumber) => {
    if (!window.confirm('CRITICAL: This will PERMANENTLY delete the student and all their history from the database. This action CANNOT be undone. Proceed?')) return;
    try {
      await axios.delete(`/api/students/${studentNumber}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert('Failed to permanently delete student');
    }
  };

  const handleZoneChange = async (studentNumber, zoneId) => {
    const selectedZoneObj = allZones.find(z => z.id === parseInt(zoneId));
    if (selectedZoneObj && selectedZoneObj.name.trim().toLowerCase() === 'green') {
      const student = students.find(s => s.studentNumber === studentNumber);
      if (!student.councelorName) {
        setHandoffStudentNumber(studentNumber);
        setHandoffZoneId(zoneId);
        setHandoffCounselor('');
        setHandoffNoteText('');
        setHandoffModal(true);
        return;
      }
    }
    await proceedZoneChange(studentNumber, zoneId);
  };

  const proceedZoneChange = async (studentNumber, zoneId, councelorName = null, handoffNote = null) => {
    try {
      const payload = { zoneId };
      if (councelorName) payload.councelorName = councelorName;
      if (handoffNote) payload.handoffNote = handoffNote;

      await axios.patch(`/api/students/${studentNumber}/zone`, payload, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStudents(prev => prev.map(s => 
        s.studentNumber === studentNumber ? { 
          ...s, 
          zoneId: parseInt(zoneId), 
          zone: allZones.find(z => z.id === parseInt(zoneId)),
          ...(councelorName && { councelorName }),
          ...(handoffNote && { handoffNote })
        } : s
      ));
    } catch (err) {
      console.error(err);
      alert('Error updating zone');
    }
  };

  const getKathmanduDateString = (isoString) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kathmandu' });
    } catch {
      return '';
    }
  };

  const handleInlineCallLog = async (studentNumber) => {
    const remarks = inlineCallNotes[studentNumber] || '';
    const student = students.find(s => s.studentNumber === studentNumber);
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
      setInlineCallStatus(prev => {
        const updated = { ...prev };
        delete updated[studentNumber];
        return updated;
      });
      alert('Call Logged Successfully ✅');
      fetchStudents(); // Refresh data instantly
    } catch (err) {
      console.error(err);
      alert('Failed to log call');
    }
  };

  const handleInlineCallStatusChange = async (studentNumber, newStatus) => {
    if (newStatus === 'Uncalled') return;
    const remarks = inlineCallNotes[studentNumber] || '';
    setInlineCallStatus(prev => ({ ...prev, [studentNumber]: newStatus }));
    try {
      await axios.post(`/api/students/${studentNumber}/calls`, {
        callStatus: newStatus,
        callRemarks: remarks.trim() || `Status updated to ${newStatus}`
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert('Failed to update call status');
    }
  };

  const handleSavePlannedVisit = async (studentNumber, customValue = undefined) => {
    const dateToSave = customValue !== undefined ? customValue : plannedVisitDates[studentNumber];
    if (!dateToSave) return;
    try {
      await axios.patch(`/api/students/${studentNumber}/planned-visit`, { plannedVisitDate: dateToSave }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert('Failed to save planned visit date');
    }
  };

  const handleNextFollowUpDateChange = async (studentNumber, newDate) => {
    try {
      await axios.patch(`/api/students/${studentNumber}/followup-date`, { nextFollowUpDate: newDate }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchStudents();
    } catch (err) {
      console.error("Failed to update follow-up date", err);
      alert('Failed to update follow-up date');
    }
  };

  const handleDialerCall = (student) => {
    if (openDialer) {
      openDialer(student.phoneNumber, student.studentNumber, student.fullName);
    } else {
      window.open(`tel:${student.phoneNumber}`, '_self');
    }
  };

  const handleEditSubmit = async (e) => {
    if (!handoffCounselor) return alert("You must select a Counselor for a Hot Hand-off.");
    await proceedZoneChange(handoffStudentNumber, handoffZoneId, handoffCounselor, handoffNoteText);
    setHandoffModal(false);
  };

  const handleHandoffSubmit = async () => {
    if (!handoffCounselor) return alert("You must select a Counselor for a Hot Hand-off.");
    await proceedZoneChange(handoffStudentNumber, handoffZoneId, handoffCounselor, handoffNoteText);
    setHandoffModal(false);
  };


  const openWhatsAppModal = (student) => {
    setWaSelectedStudent(student);
    setWaModalOpen(true);
  };

  const openViberModal = (student) => {
    setViberSelectedStudent(student);
    setViberModalOpen(true);
  };

  const openEmailModal = (student) => {
    setEmailModalStudent(student);
  };

  const handleWhatsAppSuccess = async (message) => {
    alert(message);
    fetchStudents();
  };


  const isPendingView = filter === 'pending-counselor' || filter === 'pending-callcenter' || filter === 'pending';
  const showBulkActions = canEdit;
  const thClass = !showBulkActions ? 'hidden' : 'px-4 py-3';
  const tdClass = !showBulkActions ? 'hidden' : 'px-4 py-4 align-middle text-center';

  const getFilteredAndSortedStudents = () => {
    if (!searchQuery.trim()) return students;
    
    const lowerQuery = searchQuery.toLowerCase().trim();
    
    const filtered = students.filter(s => {
      const matchName = (s.fullName || '').toLowerCase().includes(lowerQuery);
      const matchPhone = (s.phoneNumber || '').includes(lowerQuery);
      return matchName || matchPhone;
    });

    filtered.sort((a, b) => {
      const aName = (a.fullName || '').toLowerCase();
      const bName = (b.fullName || '').toLowerCase();
      
      const aStarts = aName.startsWith(lowerQuery);
      const bStarts = bName.startsWith(lowerQuery);

      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return 0;
    });
    
    return filtered;
  };

  const displayedStudents = getFilteredAndSortedStudents();
  const totalPages = Math.ceil(displayedStudents.length / itemsPerPage);
  const paginatedStudents = displayedStudents.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const renderSummaryBar = () => {
    try {
      if (!Array.isArray(displayedStudents)) return null;
      const totalStudents = displayedStudents.length;
      const visitedCount = displayedStudents.filter(s => s && (s.numberOfCollegeVisits > 0 || (s.visits && s.visits.length > 0))).length;
      const calledCount = displayedStudents.filter(s => s && s.calls && s.calls.length > 0).length;
      const scheduledVisitCount = displayedStudents.filter(s => s && s.plannedVisitDate).length;
      const followUpCount = displayedStudents.filter(s => s && s.nextFollowUpDate).length;
      
      return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
            <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-1.5"><MapPin size={12}/> Total Visited</span>
            <div className="flex items-end gap-2 mt-2">
              <span className="text-3xl font-black text-emerald-700">{visitedCount}</span>
              <span className="text-sm font-bold text-emerald-400 mb-1">/ {totalStudents}</span>
            </div>
          </div>
          
          <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1.5"><Phone size={12}/> Total Called</span>
            <div className="flex items-end gap-2 mt-2">
              <span className="text-3xl font-black text-indigo-700">{calledCount}</span>
              <span className="text-sm font-bold text-indigo-400 mb-1">/ {totalStudents}</span>
            </div>
          </div>
          
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
            <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-1.5"><Calendar size={12}/> Scheduled Visits</span>
            <div className="flex items-end gap-2 mt-2">
              <span className="text-3xl font-black text-blue-700">{scheduledVisitCount}</span>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
            <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest flex items-center gap-1.5"><Clock size={12}/> Scheduled Follow-ups</span>
            <div className="flex items-end gap-2 mt-2">
              <span className="text-3xl font-black text-amber-700">{followUpCount}</span>
            </div>
          </div>
        </div>
      );
    } catch (e) {
      return <div className="p-4 bg-red-100 text-red-700">Error in summary bar: {e.message}</div>;
    }
  };

  return (
    <div className="p-6 relative">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">{isCallCenter && filter === 'all' && !locationQuery && !sourceQuery ? 'My Assigned Students' : getTitle()} ({students.length})</h1>
        {showBulkActions && selectedStudents.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button 
              onClick={() => { setAssigningStudents(selectedStudents); setAssignType('callcenter'); setAssignModal(true); }} 
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-indigo-200 transition-all active:scale-[0.98] flex items-center gap-1.5"
            >
              <Users size={14}/> Caller Assign ({selectedStudents.length})
            </button>
            <button 
              onClick={() => { setAssigningStudents(selectedStudents); setAssignType('counselor'); setAssignModal(true); }} 
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-200 transition-all active:scale-[0.98] flex items-center gap-1.5"
            >
              <Users size={14}/> Counselor Assign ({selectedStudents.length})
            </button>
            {user?.role === 'Admin' && filter === 'assigned' && (
              <button 
                onClick={handleBulkUnassign} 
                className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-amber-200 transition-all active:scale-[0.98] flex items-center gap-1.5"
              >
                <X size={14}/> Unassign ({selectedStudents.length})
              </button>
            )}
            <button 
              onClick={handleBulkDelete} 
              className="bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-rose-200 transition-all active:scale-[0.98] flex items-center gap-1.5"
            >
              <Trash2 size={14}/> Delete ({selectedStudents.length})
            </button>
          </div>
        )}
      </div>

      {renderSummaryBar()}

      {/* Interactive Filter Bar */}
      <div className="flex flex-wrap items-center gap-4 mb-6 p-4 bg-slate-50/80 backdrop-blur-sm rounded-2xl border border-slate-100 shadow-sm">
        
        {/* Search Bar */}
        <div className="flex flex-col gap-1.5 w-full md:w-auto md:flex-1">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Search Student</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={16} className="text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Search by name or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all w-full shadow-sm hover:border-indigo-300"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Registration Source</label>
          <select 
            value={sourceQuery || ''} 
            onChange={(e) => {
              const params = new URLSearchParams(searchParams);
              if (e.target.value) params.set('source', e.target.value);
              else params.delete('source');
              navigate(`/students?${params.toString()}`);
            }}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer min-w-[160px] shadow-sm hover:border-indigo-300"
          >
            <option value="">All Sources</option>
            <option value="Website">Website Leads</option>
            <option value="College Visit">College Visitors</option>
            <option value="Reference">References</option>
            <option value="Agent">Agent Sourced</option>
            <option value="Facebook">Facebook Leads</option>
            <option value="Chatbot">Chatbot</option>
            <option value="SMS Campaign">SMS Campaign</option>
          </select>
        </div>
        
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Date Range</label>
          <select 
            value={dateRangeQuery || ''} 
            onChange={(e) => {
              const params = new URLSearchParams(searchParams);
              if (e.target.value) params.set('dateRange', e.target.value);
              else params.delete('dateRange');
              navigate(`/students?${params.toString()}`);
            }}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer min-w-[140px] shadow-sm hover:border-indigo-300"
          >
            <option value="">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Call Status</label>
          <select 
            value={callStatusQuery || ''} 
            onChange={(e) => {
              const params = new URLSearchParams(searchParams);
              if (e.target.value) params.set('callStatus', e.target.value);
              else params.delete('callStatus');
              navigate(`/students?${params.toString()}`);
            }}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer min-w-[140px] shadow-sm hover:border-indigo-300"
          >
            <option value="">All Calls</option>
            <option value="uncalled">Uncalled</option>
            <option value="received">Call Received</option>
            <option value="not_received">Not Received</option>
          </select>
        </div>


        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Campus Location</label>
          <select 
            value={locationQuery || ''} 
            onChange={(e) => {
              const params = new URLSearchParams(searchParams);
              if (e.target.value) params.set('location', e.target.value);
              else params.delete('location');
              navigate(`/students?${params.toString()}`);
            }}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer min-w-[140px] shadow-sm hover:border-indigo-300"
          >
            <option value="">All Campuses</option>
            <option value="TIC">TIC Campus</option>
            <option value="TCMIT">TCMIT Campus</option>
            <option value="SOBM">SOBM Campus</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Student Zone</label>
          <select 
            value={zoneQuery || ''} 
            onChange={(e) => {
              const params = new URLSearchParams(searchParams);
              if (e.target.value) params.set('zone', e.target.value);
              else params.delete('zone');
              navigate(`/students?${params.toString()}`);
            }}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer min-w-[120px] shadow-sm hover:border-indigo-300"
          >
            <option value="">All Zones</option>
            {allZones.map(z => (
              <option key={z.id} value={z.name}>{z.name} Zone</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Study Program</label>
          <select 
            value={programQuery || ''} 
            onChange={(e) => {
              const params = new URLSearchParams(searchParams);
              if (e.target.value) params.set('program', e.target.value);
              else params.delete('program');
              navigate(`/students?${params.toString()}`);
            }}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer min-w-[160px] shadow-sm hover:border-indigo-300"
          >
            <option value="">All Programs</option>
            {allPrograms.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        {(locationQuery || sourceQuery || zoneQuery || programQuery) && (
          <div className="ml-auto pt-5">
            <button 
              onClick={() => navigate('/students?filter=all')}
              className="px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-100 transition-colors flex items-center gap-2 border border-rose-100"
            >
              <X size={14} /> Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Filter Status Bar */}
      {(locationQuery || sourceQuery || zoneQuery || programQuery) && (
        <div className="flex flex-wrap items-center gap-2 mb-4 bg-indigo-50/50 p-3 rounded-xl border border-indigo-100/50">
          <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mr-2">Active Filters:</span>
          {sourceQuery && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-indigo-200 text-indigo-700 rounded-full text-[10px] font-bold shadow-sm">
              Source: {sourceQuery}
              <X size={10} className="cursor-pointer hover:text-rose-500" onClick={() => {
                const params = new URLSearchParams(searchParams);
                params.delete('source');
                navigate(`/students?${params.toString()}`);
              }} />
            </span>
          )}
          {locationQuery && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-indigo-200 text-indigo-700 rounded-full text-[10px] font-bold shadow-sm">
              Campus: {locationQuery}
              <X size={10} className="cursor-pointer hover:text-rose-500" onClick={() => {
                const params = new URLSearchParams(searchParams);
                params.delete('location');
                navigate(`/students?${params.toString()}`);
              }} />
            </span>
          )}
          {zoneQuery && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-indigo-200 text-indigo-700 rounded-full text-[10px] font-bold shadow-sm">
              Zone: {zoneQuery}
              <X size={10} className="cursor-pointer hover:text-rose-500" onClick={() => {
                const params = new URLSearchParams(searchParams);
                params.delete('zone');
                navigate(`/students?${params.toString()}`);
              }} />
            </span>
          )}
          {programQuery && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-indigo-200 text-indigo-700 rounded-full text-[10px] font-bold shadow-sm">
              Program: {allPrograms.find(p => String(p.id) === String(programQuery))?.name || programQuery}
              <X size={10} className="cursor-pointer hover:text-rose-500" onClick={() => {
                const params = new URLSearchParams(searchParams);
                params.delete('program');
                navigate(`/students?${params.toString()}`);
              }} />
            </span>
          )}
          <button 
            onClick={() => navigate('/students?filter=all')}
            className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:text-rose-600 ml-auto"
          >
            Clear All
          </button>
        </div>
      )}

            {/* CSS Grid Layout Mirroring Dashboard */}
      <div className="bg-white rounded-2xl shadow-sm border border-indigo-50 overflow-hidden mb-6">
        {/* Header */}
        <div className="hidden lg:grid lg:[grid-template-columns:repeat(14,minmax(0,1fr))] gap-2 px-6 py-3 bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-500">
          <div className="col-span-3 flex gap-3 items-center">
            {showBulkActions && (
              <input 
                type="checkbox" 
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                checked={students.length > 0 && selectedStudents.length === students.length}
                onChange={handleSelectAll}
                title="Select All"
              />
            )}
            <span>Student Info</span>
          </div>
          <div className="col-span-2">Status & Activity</div>
          <div className="col-span-2">Scheduling</div>
          <div className="col-span-1 text-center">Comm</div>
          <div className="col-span-3">Notes & Logs</div>
          <div className="col-span-2 text-center flex items-center justify-center gap-1"><Brain className="w-3 h-3 text-violet-500" /><span>AI Sentiment</span></div>
          <div className="col-span-1 text-right">Action</div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-slate-100 bg-white">
          {displayedStudents.length === 0 ? (
            <div className="px-6 py-12 text-center text-slate-400 text-sm italic">No students match the current filter or search.</div>
          ) : paginatedStudents.map((student, index) => {
            const isSelected = selectedStudents.includes(student.studentNumber);
            return (
              <div key={student.studentNumber} className={`grid grid-cols-1 lg:[grid-template-columns:repeat(14,minmax(0,1fr))] gap-2 px-6 py-3 transition-all items-center hover:bg-slate-50/50 ${isSelected ? 'bg-indigo-50/40' : ''}`}>
                
                {/* Student Info */}
                <div className="col-span-3 flex gap-3 items-start">
                  {showBulkActions && (
                    <div className="pt-0.5">
                      <input 
                        type="checkbox" 
                        checked={selectedStudents.includes(student.studentNumber)}
                        onChange={() => handleSelect(student.studentNumber)}
                        className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 mt-1 cursor-pointer"  />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center flex-wrap gap-1">
                      <p className="font-bold text-slate-800 text-sm leading-tight hover:text-indigo-600 transition-colors cursor-pointer" onClick={() => openViewModal(student)}>{student.fullName}</p>
                      {student.numberOfCollegeVisits > 1 && (
                        <span className="inline-block text-[9px] font-black uppercase tracking-wider bg-red-100 text-red-700 px-1.5 py-0.5 rounded-md border border-red-200 shadow-sm">
                          {(() => {
                            const num = student.numberOfCollegeVisits;
                            const suffix = ['th', 'st', 'nd', 'rd'][(num % 100 > 10 && num % 100 < 14) ? 0 : (num % 10 < 4 ? num % 10 : 0)];
                            return `${num}${suffix} Visit`;
                          })()}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 truncate max-w-full font-medium">{student.email}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Phone size={10} className="text-slate-400" /> {student.phoneNumber}</p>
                    {student.studyProgram?.name && <span className="inline-block mt-1 text-[9px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100/30 px-2 py-0.5 rounded">{student.studyProgram.name}</span>}
                    
                    <div className="flex flex-col gap-1 mt-2">
                      {student.councelorName && (
                        <div className="flex items-center gap-1 text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded px-1.5 py-0.5 w-fit">
                          <User size={10} className="text-emerald-500" />
                          <span className="opacity-70 font-medium">Counselor:</span> {student.councelorName}
                        </div>
                      )}
                      {student.assignedCallCenter && (
                        <div className="flex items-center gap-1 text-[9px] font-bold text-blue-700 bg-blue-50 border border-blue-100 rounded px-1.5 py-0.5 w-fit">
                          <Users size={10} className="text-blue-500" />
                          <span className="opacity-70 font-medium">Caller:</span> {student.assignedCallCenter}
                        </div>
                      )}
                      {(student.source || student.location) && (
                        <div className="flex flex-wrap items-center gap-1 mt-0.5">
                          {student.source && (
                            <div className="flex items-center gap-1 text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded px-1.5 py-0.5 w-fit">
                              <Activity size={10} className="text-amber-500" />
                              <span className="opacity-70 font-medium">Source:</span> {student.source}
                            </div>
                          )}
                          {student.location && (
                            <div className="flex items-center gap-1 text-[9px] font-bold text-purple-700 bg-purple-50 border border-purple-100 rounded px-1.5 py-0.5 w-fit">
                              <MapPin size={10} className="text-purple-500" />
                              <span className="opacity-70 font-medium">Location:</span> {student.location}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Status & Activity */}
                <div className="col-span-2 space-y-1 pr-4">
                  {canEdit ? (
                    <select
                      value={student.zoneId || ''}
                      onChange={e => handleZoneChange(student.studentNumber, parseInt(e.target.value))}
                      className={`w-full text-[11px] font-bold rounded-lg px-2 py-1 border transition-all focus:outline-none focus:ring-1 ${
                        student.zone?.name === 'Green' ? 'bg-green-50 border-green-200 text-green-700 focus:ring-green-300' :
                        student.zone?.name === 'Yellow' ? 'bg-yellow-50 border-yellow-200 text-yellow-700 focus:ring-yellow-300' :
                        student.zone?.name === 'Red' ? 'bg-red-50 border-red-200 text-red-700 focus:ring-red-300' :
                        student.zone?.name === 'Admitted' ? 'bg-blue-50 border-blue-200 text-blue-700 focus:ring-blue-300' :
                        'bg-slate-50 border-slate-200 text-slate-600 focus:ring-slate-300'
                      }`}
                    >
                      <option value="">No Zone</option>
                      {allZones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                    </select>
                  ) : (
                    <span className={`block w-fit px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      student.zone?.name === 'Green' ? 'bg-green-50 text-green-700 border border-green-200' :
                      student.zone?.name === 'Yellow' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
                      student.zone?.name === 'Red' ? 'bg-red-50 text-red-700 border border-red-200' :
                      student.zone?.name === 'Admitted' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                      'bg-slate-50 text-slate-600 border border-slate-200'
                    }`}>
                      {student.zone?.name || 'No Zone'}
                    </span>
                  )}
                  <div className="text-[9px] font-bold text-slate-500 bg-slate-50 border border-slate-200/60 rounded-md px-1.5 py-0.5 flex items-center gap-1 w-fit mt-1">
                    <Phone size={8} className="text-slate-400" /> Calls: {student.calls?.length || 0}
                  </div>
                </div>

                {/* Scheduling */}
                <div className="col-span-2 space-y-1.5 pr-2">
                  <div className="flex flex-col">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Follow-up</span>
                    {canEdit ? (
                      <input type="date" className={`text-[10px] border rounded-lg px-1.5 py-1 focus:ring-1 focus:outline-none transition-all ${student.nextFollowUpDate && new Date(student.nextFollowUpDate).setHours(0,0,0,0) < new Date().setHours(0,0,0,0) && !student.isAdmitted ? 'bg-red-50 border-red-300 text-red-700 focus:ring-red-400 font-bold animate-pulse' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 focus:bg-white focus:ring-indigo-400 text-slate-800'}`}
                        value={student.nextFollowUpDate ? getKathmanduDateString(student.nextFollowUpDate) : ''}
                        onChange={e => handleNextFollowUpDateChange(student.studentNumber, e.target.value)} />
                    ) : (
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${student.nextFollowUpDate && new Date(student.nextFollowUpDate).setHours(0,0,0,0) < new Date().setHours(0,0,0,0) && !student.isAdmitted ? 'bg-red-50 text-red-600 border border-red-200 animate-pulse' : 'text-slate-700'}`}>{student.nextFollowUpDate ? new Date(student.nextFollowUpDate).toLocaleDateString() : '-'}</span>
                    )}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Visit Date</span>
                    {canEdit ? (
                      <input type="date" className="text-[10px] border border-slate-200 rounded-lg px-1.5 py-1 focus:ring-1 focus:ring-indigo-400 focus:outline-none bg-slate-50 hover:bg-slate-100 focus:bg-white transition-all text-slate-800"
                        value={plannedVisitDates[student.studentNumber] || (student.plannedVisitDate ? getKathmanduDateString(student.plannedVisitDate) : '')}
                        onChange={e => {
                          setPlannedVisitDates(prev => ({ ...prev, [student.studentNumber]: e.target.value }));
                          handleSavePlannedVisit(student.studentNumber, e.target.value);
                        }} />
                    ) : (
                      <span className="text-[10px] text-slate-700 font-medium">{student.plannedVisitDate ? new Date(student.plannedVisitDate).toLocaleDateString() : '-'}</span>
                    )}
                  </div>
                </div>

                {/* Communication */}
                <div className="col-span-1 grid grid-cols-2 gap-1 max-w-[60px] mx-auto">
                  <button onClick={() => handleDialerCall(student)} className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center hover:bg-emerald-100 hover:scale-105 active:scale-95 transition-all" title="Call">
                    <Phone size={10} className="text-emerald-600" />
                  </button>
                  <button onClick={() => openWhatsAppModal(student)} className="w-7 h-7 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center hover:bg-green-100 hover:scale-105 active:scale-95 transition-all" title="WhatsApp">
                    <MessageSquare size={10} className="text-green-600" />
                  </button>
                  <button onClick={() => openViberModal(student)} className="w-7 h-7 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-center hover:bg-purple-100 hover:scale-105 active:scale-95 transition-all" title="Viber">
                    <MessageSquare size={10} className="text-purple-600" />
                  </button>
                  <button onClick={() => setEmailModalStudent(student)} className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center hover:bg-amber-100 hover:scale-105 active:scale-95 transition-all" title="Email">
                    <Mail size={10} className="text-amber-600" />
                  </button>
                </div>

                {/* Notes & Logs */}
                <div className="col-span-3 space-y-1.5 pr-4">
                  <p className="text-[10px] text-slate-400 italic truncate max-w-full leading-none mt-1">
                    {student.calls?.length > 0 ? `Last: ${student.calls[student.calls.length - 1].callRemarks || student.calls[student.calls.length - 1].callStatus}` : 'No previous notes'}
                  </p>
                  {canEdit && (
                    <>
                      <input
                        type="text"
                        placeholder="Quick note..."
                        className="w-full text-[11px] border border-slate-200 rounded-lg px-2 py-1 focus:ring-1 focus:ring-indigo-400 focus:outline-none bg-slate-50 hover:bg-slate-100 focus:bg-white transition-all"
                        value={inlineCallNotes[student.studentNumber] || ''}
                        onChange={e => setInlineCallNotes(prev => ({ ...prev, [student.studentNumber]: e.target.value }))}
                      />
                      <div className="flex gap-1">
                        <select
                          className="text-[10px] border border-slate-200 rounded-lg px-1 py-1 bg-white text-slate-700 font-bold focus:outline-none focus:border-indigo-400"
                          value={inlineCallStatus[student.studentNumber] || (student.calls && student.calls.length > 0 ? student.calls[student.calls.length - 1].callStatus : 'Uncalled')}
                          onChange={e => handleInlineCallStatusChange(student.studentNumber, e.target.value)}
                        >
                          {(!student.calls || student.calls.length === 0) && (
                            <option value="Uncalled">🆕 Uncalled</option>
                          )}
                          <option value="Call Received">📞 Received</option>
                          <option value="Call Not Received">🚫 Not Received</option>
                          <option value="No Answer">🔇 No Answer</option>
                          <option value="Busy">⏳ Busy</option>
                        </select>
                        <button onClick={() => handleInlineCallLog(student.studentNumber)}
                          className="flex-1 text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-lg px-2 py-1 transition-all shadow-sm shadow-orange-100 whitespace-nowrap">
                          Log Call
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* AI Sentiment */}
                {(() => {
                  const calls = student.calls || [];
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
                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Last</span>
                            <span className="text-sm leading-none drop-shadow-sm">{lastCfg ? lastCfg.emoji : cfg.emoji}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Action */}
                <div className="col-span-1 flex flex-col gap-1 items-end justify-center">
                  {filter === 'deleted' ? (
                    <>
                      <button onClick={() => handleRestore(student.studentNumber)} className="w-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-1 rounded-lg hover:bg-emerald-500 hover:text-white transition-colors">
                        Restore
                      </button>
                      {user?.role === 'Admin' && (
                        <button onClick={() => handlePermanentDelete(student.studentNumber)} className="w-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200 px-2 py-1 rounded-lg hover:bg-rose-500 hover:text-white transition-colors">
                          Delete
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button onClick={() => openViewModal(student)} className="w-full text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-200 px-2 py-1 rounded-lg hover:bg-blue-500 hover:text-white transition-colors text-center">
                        View
                      </button>
                      {canEdit && (
                        <button onClick={() => navigate(`/students/edit/${student.studentNumber}`)} className="w-full text-[10px] font-bold bg-orange-50 text-orange-600 border border-orange-200 px-2 py-1 rounded-lg hover:bg-orange-500 hover:text-white transition-colors text-center">
                          Edit
                        </button>
                      )}
                      {canEdit && user?.role === 'Admin' && filter !== 'all' && (
                        <button onClick={() => handleDelete(student.studentNumber)} className="w-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200 px-2 py-1 rounded-lg hover:bg-rose-500 hover:text-white transition-colors text-center mt-1">
                          Delete
                        </button>
                      )}
                    </>
                  )}
                </div>

              </div>
            );
          })}
        </div>
        
        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-slate-200 sm:px-6 rounded-b-xl">
            <div className="flex flex-1 justify-between sm:hidden">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="relative ml-3 inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-slate-700">
                  Showing <span className="font-medium">{((currentPage - 1) * itemsPerPage) + 1}</span> to <span className="font-medium">{Math.min(currentPage * itemsPerPage, displayedStudents.length)}</span> of <span className="font-medium">{displayedStudents.length}</span> students
                </p>
              </div>
              <div>
                <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center rounded-l-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="sr-only">Previous</span>
                    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                    </svg>
                  </button>
                  <span className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-slate-900 ring-1 ring-inset ring-slate-300 focus:outline-offset-0">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center rounded-r-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="sr-only">Next</span>
                    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                    </svg>
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>
      
{/* Assign Modal */}
      {/* Hot Handoff Modal */}
      {handoffModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-gradient-to-r from-red-600 to-rose-600 px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3 text-white">
                <span className="text-2xl">🔥</span>
                <h3 className="text-xl font-black">Hot Lead Hand-off</h3>
              </div>
              <button onClick={() => setHandoffModal(false)} className="text-white/70 hover:text-white transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-5">
              <p className="text-sm text-slate-600 font-medium">
                You marked this lead as <strong className="text-green-600">Green (Hot)</strong>. 
                Please assign it immediately to a Counselor so they can follow up.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-widest mb-2">Select Counselor</label>
                <div className="max-h-44 overflow-y-auto rounded-xl border-2 border-slate-200 bg-slate-50 divide-y divide-slate-100">
                  {counselors.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-400 italic">No counselors found</div>
                  ) : counselors.map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setHandoffCounselor(c.fullName)}
                      className={`w-full flex items-center justify-between px-4 py-3 text-left transition-all hover:bg-red-50 ${handoffCounselor === c.fullName ? 'bg-red-50 border-l-4 border-red-500' : 'border-l-4 border-transparent'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-red-100 flex items-center justify-center text-red-600 font-black text-xs flex-shrink-0">
                          {c.fullName?.charAt(0)?.toUpperCase()}
                        </div>
                        <span className={`text-sm font-semibold ${handoffCounselor === c.fullName ? 'text-red-700' : 'text-slate-700'}`}>{c.fullName}</span>
                      </div>
                      {handoffCounselor === c.fullName && (
                        <span className="text-[10px] font-black text-red-600 bg-red-100 px-2 py-0.5 rounded-full">✓</span>
                      )}
                    </button>
                  ))}
                </div>
                {handoffCounselor && (
                  <p className="text-xs text-emerald-600 font-bold mt-1 ml-1">✓ Selected: {handoffCounselor}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-widest mb-2">Handoff Note (Optional)</label>
                <DebouncedTextarea
                  value={handoffNoteText}
                  onChange={setHandoffNoteText}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all min-h-[100px]"
                  placeholder="What should the counselor know? (e.g. Parents ready to pay tomorrow...)"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setHandoffModal(false)}
                  className="flex-1 px-4 py-3 border-2 border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleHandoffSubmit}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-200 transition-colors"
                >
                  Complete Hand-off
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {assignModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl max-w-md w-full relative border border-slate-100">
            <button onClick={() => { setAssignModal(false); setSelectedCallCenter(''); setSelectedCounselor(''); setAssigningStudents([]); }} className="absolute right-6 top-6 text-slate-400 hover:text-slate-600 transition-colors"><X size={24} /></button>
            
            <div className="mb-6">
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Bulk Assignment</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Assign {assigningStudents.length} selected leads</p>
            </div>

            <div className="space-y-4">
              <div className="flex bg-slate-100 p-1 rounded-2xl">
                <button 
                  onClick={() => setAssignType('callcenter')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${assignType === 'callcenter' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Call Center
                </button>
                <button 
                  onClick={() => setAssignType('counselor')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${assignType === 'counselor' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Counselor
                </button>
              </div>

              {assignType === 'callcenter' ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Select Call Center User</label>
                  <div className="max-h-52 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 divide-y divide-slate-100">
                    {callCenterAgents.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-400 italic">No call center users found</div>
                    ) : callCenterAgents.map(u => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedCallCenter(u.fullName)}
                        className={`w-full flex items-center justify-between px-4 py-3 text-left transition-all hover:bg-indigo-50 ${selectedCallCenter === u.fullName ? 'bg-indigo-50 border-l-4 border-indigo-500' : 'border-l-4 border-transparent'}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-black text-xs flex-shrink-0">
                            {u.fullName?.charAt(0)?.toUpperCase()}
                          </div>
                          <span className={`text-sm font-semibold ${selectedCallCenter === u.fullName ? 'text-indigo-700' : 'text-slate-700'}`}>{u.fullName}</span>
                        </div>
                        {selectedCallCenter === u.fullName && (
                          <span className="text-[10px] font-black text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded-full">Selected</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Select Counselor</label>
                  <div className="max-h-52 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 divide-y divide-slate-100">
                    {counselors.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-400 italic">No counselors found</div>
                    ) : counselors.map(u => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedCounselor(u.fullName)}
                        className={`w-full flex items-center justify-between px-4 py-3 text-left transition-all hover:bg-emerald-50 ${selectedCounselor === u.fullName ? 'bg-emerald-50 border-l-4 border-emerald-500' : 'border-l-4 border-transparent'}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-black text-xs flex-shrink-0">
                            {u.fullName?.charAt(0)?.toUpperCase()}
                          </div>
                          <span className={`text-sm font-semibold ${selectedCounselor === u.fullName ? 'text-emerald-700' : 'text-slate-700'}`}>{u.fullName}</span>
                        </div>
                        {selectedCounselor === u.fullName && (
                          <span className="text-[10px] font-black text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">Selected</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-8">
              <button onClick={() => { setAssignModal(false); setSelectedCallCenter(''); setSelectedCounselor(''); setAssigningStudents([]); }} className="flex-1 px-4 py-3 bg-white border border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 transition-all">
                Cancel
              </button>
              <button 
                onClick={handleAssign} 
                disabled={!(assignType === 'callcenter' ? selectedCallCenter : selectedCounselor)} 
                className={`flex-[2] px-4 py-3 text-white font-bold rounded-2xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 ${assignType === 'callcenter' ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100'}`}
              >
                Confirm Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {isModalOpen && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-2xl w-full mx-4 relative max-h-[90vh] overflow-y-auto">
            <button onClick={closeViewModal} className="absolute right-4 top-4 text-gray-500 hover:text-gray-900 text-xl font-bold">&times;</button>
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="text-xl font-bold">Student Details</h3>
              {canEdit && (
                <button onClick={() => navigate(`/students/edit/${selectedStudent.studentNumber}`)} className="bg-yellow-500 text-white px-3 py-2 rounded shadow hover:bg-yellow-600 transition text-sm font-semibold">
                  Edit Student
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Name</strong> {selectedStudent.fullName}</div>
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Email</strong> {selectedStudent.email}</div>
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Phone</strong> {selectedStudent.phoneNumber}</div>
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Campus/Location</strong> <span className="font-bold text-indigo-600">{selectedStudent.location || 'Not set'}</span></div>
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Counselor</strong> {selectedStudent.councelorName || 'Not assigned'}</div>
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Program</strong> {selectedStudent.studyProgram?.name || 'Not assigned'}</div>
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Zone</strong> {selectedStudent.zone?.name || 'Not assigned'}</div>
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Intake</strong> {selectedStudent.intake?.name || 'Not assigned'}</div>
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Registered At</strong> {selectedStudent.entryDate ? new Date(selectedStudent.entryDate).toLocaleString() : 'N/A'}</div>
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Assigned to Call Center</strong> {selectedStudent.assignedCallCenter || 'Not assigned'}</div>
              <div><strong className="text-slate-500 text-xs uppercase tracking-wider block">Visit Count</strong> <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">{selectedStudent.numberOfCollegeVisits ?? 0}</span></div>
              
              <div>
                <strong className="text-slate-500 text-xs uppercase tracking-wider block">Fee Dealt</strong> 
                <span className="font-bold text-emerald-600">
                  {selectedStudent.feeDealt ? `Rs. ${selectedStudent.feeDealt}` : 
                   (selectedStudent.visits?.[0]?.feeDealt ? `Rs. ${selectedStudent.visits[0].feeDealt}` : 'Not specified')}
                </span>
              </div>
              
              <div>
                <strong className="text-slate-500 text-xs uppercase tracking-wider block">Lead Source</strong> 
                <span className="font-bold text-slate-700">{selectedStudent.source || 'Not specified'}</span>
              </div>
              
              <div>
                <strong className="text-slate-500 text-xs uppercase tracking-wider block">Source Details</strong> 
                <span className="font-bold text-indigo-600">{selectedStudent.agentSourceDetails || 'Not specified'}</span>
              </div>

              <div className="col-span-2"><strong className="text-slate-500 text-xs uppercase tracking-wider block">Address</strong> {selectedStudent.address || 'Not provided'}</div>
              <div className="col-span-2"><strong className="text-slate-500 text-xs uppercase tracking-wider block">Previous School</strong> {selectedStudent.previousSchool || 'Not provided'}</div>
              <div className="col-span-2"><strong className="text-slate-500 text-xs uppercase tracking-wider block">Remarks</strong> <p className="text-sm text-slate-700 whitespace-pre-wrap mt-1">{selectedStudent.remarks || 'None'}</p></div>
            </div>

            <div className="mt-6">
              <h4 className="text-lg font-semibold mb-3">Visit History</h4>
              {selectedStudent.visits?.length > 0 ? (
                <div className="space-y-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50">
                  {selectedStudent.visits.map(visit => (
                    <div key={visit.id} className="rounded-lg bg-white p-3 shadow-sm">
                      <div className="flex justify-between items-center text-sm text-gray-600 mb-2">
                        <span>{new Date(visit.visitDate).toLocaleString()}</span>
                        <select
                          value={visit.visitStatus || 'Scheduled'}
                          disabled={!canEdit}
                          onChange={async (e) => {
                            try {
                              await axios.put(`/api/visits/${visit.id}`, {
                                visitStatus: e.target.value
                              }, {
                                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                              });
                              // Refresh the student data
                              const res = await axios.get(`/api/students/${selectedStudent.studentNumber}`, {
                                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                              });
                              setSelectedStudent(res.data);
                            } catch (error) {
                              console.error(error);
                              alert('Failed to update visit status.');
                            }
                          }}
                          className={`px-2 py-1 border border-gray-300 rounded text-xs ${!canEdit ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                        >
                          <option value="Scheduled">Scheduled</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                      <div className="text-sm text-gray-600 mb-2">Visited With: {visit.visitedWith || 'N/A'}</div>
                      <div className="text-sm text-gray-600 mb-2">Location: {visit.visitLocation || 'N/A'}</div>
                      <div className="text-sm text-gray-600 mb-2">Contact Method: {visit.contactMethod === 'Facebook' ? 'Facebook/Social Media' : visit.contactMethod || 'N/A'}</div>
                      <div className="text-sm text-gray-600 mb-2 font-medium text-indigo-700">Counselled by: {visit.addedBy || 'Unknown'}</div>
                      <div className="text-sm text-gray-600 mb-2 font-medium text-indigo-700">Fee Dealt: {visit.feeDealt ? `Rs. ${visit.feeDealt}` : 'N/A'}</div>
                      <div className="text-sm text-gray-700">{visit.visitRemarks || 'No notes provided'}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500">No visit history yet.</div>
              )}
              {canEdit && (
                <button
                  onClick={() => {
                    setVisitDate('');
                    setVisitedWith('');
                    setVisitLocation('');
                    setVisitRemarks('');
                    setVisitStatus('Scheduled');
                    setContactMethod('');
                    setFeeDealt('');
                    setSelectedZone(selectedStudent.zoneId?.toString() || '');
                    setAddVisitModal(true);
                  }}
                  className="mt-3 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm shadow transform transition hover:scale-105"
                >
                  + Add Visit
                </button>
              )}
            </div>

            <div className="mt-6">
              <h4 className="text-lg font-semibold mb-3">Call History</h4>
              {selectedStudent.calls?.length > 0 ? (
                <div className="space-y-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50">
                  {selectedStudent.calls.map(call => (
                    <div key={call.id} className="rounded-lg bg-white p-3 shadow-sm">
                      <div className="flex justify-between items-center text-sm text-gray-600 mb-2">
                        <span>{new Date(call.callDate).toLocaleString()}</span>
                        <span className="font-semibold">{call.callStatus || 'No status'}</span>
                      </div>
                      <div className="text-sm text-gray-600 mb-2">Agent: {call.callCenterName || call.agentName || 'Unknown'}</div>
                      <div className="text-sm text-gray-700">{call.callRemarks || 'No notes provided'}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500">No call history yet.</div>
              )}
            </div>

            {/* Log a Call Section - Now for ALL users except Agents */}
            {canEdit && (
              <div className="mt-8 pt-8 border-t border-slate-100">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-amber-500 rounded-lg shadow-sm shadow-amber-200">
                    <Phone className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-black text-slate-900 tracking-tight">Log a New Call</h4>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Record phone interaction details</p>
                  </div>
                </div>
                
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 space-y-5">
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                      <Activity className="w-3 h-3" /> Call Status
                    </label>
                    <select 
                      value={newCallStatus} 
                      onChange={e => setNewCallStatus(e.target.value)} 
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-slate-700"
                    >
                      <option value="">Select status</option>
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

                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                      <FileText className="w-3 h-3" /> Call Notes
                    </label>
                    <DebouncedTextarea 
                      value={newCallRemarks} 
                      onChange={setNewCallRemarks} 
                      rows={3} 
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-slate-700 resize-none" 
                      placeholder="Describe the conversation and key outcomes..." 
                    />
                  </div>

                  {/* Anti-Leakage Controls: Follow-Up & Zone */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-xs font-bold text-indigo-700 uppercase tracking-widest ml-1">
                        <Calendar className="w-3 h-3" /> Next Follow-Up (Required)
                      </label>
                      <input 
                        type="datetime-local" 
                        value={newCallNextFollowUp} 
                        onChange={(e) => setNewCallNextFollowUp(e.target.value)}
                        disabled={noFurtherFollowUp}
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm disabled:opacity-50 disabled:bg-slate-50"
                      />
                      <label className="flex items-center gap-2 mt-2 text-xs text-slate-600 font-medium cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={noFurtherFollowUp} 
                          onChange={(e) => {
                            setNoFurtherFollowUp(e.target.checked);
                            if(e.target.checked) setNewCallNextFollowUp('');
                          }}
                          className="rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        No further follow-up required
                      </label>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-xs font-bold text-indigo-700 uppercase tracking-widest ml-1">
                        Update Zone (Optional)
                      </label>
                      <select
                        value={newCallZoneId}
                        onChange={(e) => setNewCallZoneId(e.target.value)}
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm font-medium text-slate-700"
                      >
                        <option value="">-- Keep Current Zone --</option>
                        {allZones.map(z => (
                          <option key={z.id} value={z.id}>{z.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button 
                      onClick={handleAddCall} 
                      disabled={!newCallStatus || (!newCallNextFollowUp && !noFurtherFollowUp)} 
                      className="px-8 py-3 bg-amber-500 text-white font-bold rounded-2xl hover:bg-amber-600 shadow-lg shadow-amber-200 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      Save Call Log <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end mt-4">
              <button onClick={closeViewModal} className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400 transition">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Visit Modal */}
      {addVisitModal && selectedStudent && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200 w-full max-w-lg mx-4 overflow-hidden border border-slate-100 transform transition-all">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-8 py-6 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Record Visit</h3>
                  <p className="text-indigo-100 text-[11px] font-medium uppercase tracking-wider">Student: {selectedStudent.fullName}</p>
                </div>
              </div>
              <button onClick={() => setAddVisitModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 p-2 rounded-full transition-all">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
              {/* Row 1: Visited With & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                    <User className="w-3 h-3" /> Visited With
                  </label>
                  <input
                    type="text"
                    value={visitedWith}
                    onChange={(e) => setVisitedWith(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-slate-700"
                    placeholder="Parent / Friend"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                    <MapPin className="w-3 h-3" /> Visit Location
                  </label>
                  <select
                    value={visitLocation}
                    onChange={(e) => setVisitLocation(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-slate-700"
                  >
                    <option value="">Select Location</option>
                    <option value="TIC">TIC</option>
                    <option value="TCMIT">TCMIT</option>
                    <option value="SOBM">SOBM</option>
                  </select>
                </div>
              </div>

              {/* Row 3: Status & Method */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                    <Activity className="w-3 h-3" /> Visit Status
                  </label>
                  <select
                    value={visitStatus}
                    onChange={(e) => setVisitStatus(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-slate-700"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                    <Phone className="w-3 h-3" /> Contact Method
                  </label>
                  <select
                    value={contactMethod}
                    onChange={(e) => setContactMethod(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-slate-700"
                  >
                    <option value="">Select method</option>
                    <option value="Call">Call</option>
                    <option value="Facebook">Social Media</option>
                    <option value="Physical Visit">Physical Visit</option>
                  </select>
                </div>
              </div>

              {/* Row 4: Fee Dealt */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                  <DollarSign className="w-3 h-3" /> Fee Dealt (NPR)
                </label>
                <input
                  type="number"
                  value={feeDealt}
                  onChange={(e) => setFeeDealt(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-black text-emerald-700 text-lg"
                  placeholder="0.00"
                />
              </div>

              {/* Row 5: Zone & Next Follow-up */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                    <Activity className="w-3 h-3" /> Update Lead Zone
                  </label>
                  <select
                    value={selectedZone}
                    onChange={(e) => setSelectedZone(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-slate-700"
                  >
                    <option value="">Current Zone</option>
                    {allZones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                    <Calendar className="w-3 h-3" /> Next Follow-up (Required)
                  </label>
                  <input
                    type="date"
                    value={nextFollowUpDate}
                    onChange={(e) => setNextFollowUpDate(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-slate-700"
                  />
                </div>
              </div>

              {/* Row 6: Next Visit */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                  <Calendar className="w-3 h-3" /> Next Planned Visit
                </label>
                <input
                  type="date"
                  value={nextVisitDate}
                  onChange={(e) => setNextVisitDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-slate-700"
                />
              </div>

              {/* Row 7: Remarks */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                  <FileText className="w-3 h-3" /> Visit Notes / Remarks
                </label>
                <DebouncedTextarea
                  value={visitRemarks}
                  onChange={setVisitRemarks}
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-slate-700 resize-none"
                  placeholder="Summarize the discussion and outcomes..."
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-8 bg-slate-50 flex gap-3">
              <button
                onClick={() => setAddVisitModal(false)}
                className="flex-1 px-6 py-4 bg-white border border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-100 transition-all active:scale-[0.98]"
              >
                Discard
              </button>
              <button
                onClick={handleAddVisit}
                disabled={!nextFollowUpDate}
                className="flex-[2] px-6 py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                Save Record <ChevronRight className="w-4 h-4" />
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

      <EmailModal 
        student={emailModalStudent} 
        onClose={() => setEmailModalStudent(null)} 
      />
    </div>
  );
}

export default Students;

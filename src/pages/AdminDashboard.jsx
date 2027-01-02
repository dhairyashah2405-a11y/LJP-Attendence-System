import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { 
  Building2, 
  Users, 
  GraduationCap, 
  AlertTriangle, 
  CheckCircle2, 
  Mail, 
  FileSpreadsheet, 
  Send, 
  Search, 
  ShieldCheck, 
  TrendingUp, 
  BarChart3, 
  Plus, 
  Trash2, 
  Edit3, 
  X, 
  Sliders, 
  Bell, 
  BookOpen, 
  MapPin, 
  QrCode, 
  Filter, 
  Download, 
  Check,
  Calendar,
  Layers,
  Phone,
  Clock,
  LogOut,
  Activity,
  ShieldAlert,
  Camera,
  Scan,
  RefreshCw,
  Key,
  Upload,
  Menu,
  AlertCircle,
  FileText
} from 'lucide-react';
import {
  validateLegalName,
  validateEmailAddress,
  validatePhoneNumber,
  validateStudentForm,
  validateFacultyForm,
  validateSubjectForm,
  validateAnnouncementForm,
  validateSettingsForm,
  validateScheduleSlotForm,
  validateAssignmentForm
} from '../utils/adminValidation';
import { TiltCard3D } from '../components/TiltCard3D';
import { UserAvatar } from '../components/UserAvatar';
import { UserProfileModal } from '../components/UserProfileModal';
import { ThemeSelector } from '../components/ThemeSelector';
import { FaceDatasetManager } from '../components/FaceDatasetManager';

export const AdminDashboard = ({ setCurrentPath }) => {
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const { 
    currentUser,
    logout,
    roster, 
    subjects, 
    leaves, 
    history, 
    announcements, 
    facultyList, 
    adminSettings,
    addStudentToRoster,
    updateStudentInRoster,
    deleteStudentFromRoster,
    addFaculty,
    deleteFaculty,
    addSubject,
    publishAnnouncement,
    deleteAnnouncement,
    updateAdminSettings,
    refreshData,
    reviewLeave,
    faceProfiles,
    enrollFaceProfile,
    systemActivities,
    faceFailureLogs,
    loginActivity = [],
    schedule = [],
    addScheduleSlot,
    updateScheduleSlot,
    deleteScheduleSlot,
    assignments = [],
    addAssignment,
    deleteAssignment,
    theme
  } = useApp();

  // Active Tab: 'overview' | 'students' | 'faculty' | 'courses' | 'timetable' | 'assignments' | 'faceHub' | 'deficits' | 'settings'
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setMobileSidebarOpen(false);
  };

  // Timetable Slot Editor State
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [slotForm, setSlotForm] = useState({
    time: '09:30 AM - 10:30 AM',
    subject: 'Analysis & Design of Algorithms (ADA)',
    code: '3150703',
    type: 'Lecture',
    faculty: 'Prof. Rajesh Sharma',
    room: 'Room 402',
    status: 'Upcoming'
  });
  const [scheduleSuccessMsg, setScheduleSuccessMsg] = useState('');

  // Assignment Upload State
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    subject: 'Analysis & Design of Algorithms (ADA)',
    code: '3150703',
    dueDate: '',
    points: 20,
    faculty: 'Prof. Rajesh Sharma',
    instructions: '',
    attachmentName: ''
  });
  const [assignmentSuccessMsg, setAssignmentSuccessMsg] = useState('');

  // Search & Filter States
  const [studentSearch, setStudentSearch] = useState('');
  const [studentDeptFilter, setStudentDeptFilter] = useState('ALL');
  const [studentStatusFilter, setStudentStatusFilter] = useState('ALL');

  const [facultySearch, setFacultySearch] = useState('');
  const [facultyDeptFilter, setFacultyDeptFilter] = useState('ALL');

  // Parent alert state
  const [alertSentStatus, setAlertSentStatus] = useState({});
  const [bulkAlertSent, setBulkAlertSent] = useState(false);

  // Modals
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [showEditStudentModal, setShowEditStudentModal] = useState(false);
  const [selectedStudentForEdit, setSelectedStudentForEdit] = useState(null);

  const [showAddFacultyModal, setShowAddFacultyModal] = useState(false);
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [showAddAnnouncementModal, setShowAddAnnouncementModal] = useState(false);

  // Form States
  const [studentForm, setStudentForm] = useState({
    name: '',
    rollNo: '',
    enrollmentNo: '',
    department: 'Information Technology',
    semester: 'Sem 5',
    email: '',
    parentEmail: '',
    parentPhone: '',
    attendanceRate: 85
  });

  const [facultyForm, setFacultyForm] = useState({
    name: '',
    email: '',
    designation: 'Assistant Professor',
    department: 'Information Technology',
    phone: '',
    subjects: ''
  });

  const [subjectForm, setSubjectForm] = useState({
    code: '',
    name: '',
    shortName: '',
    faculty: '',
    facultyEmail: '',
    credits: 4,
    room: 'Room 301',
    totalLectures: 36
  });

  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    category: 'Academic',
    priority: 'NORMAL',
    content: ''
  });

  const [settingsForm, setSettingsForm] = useState({
    minAttendanceThreshold: adminSettings?.minAttendanceThreshold || 75,
    geoFenceRadius: adminSettings?.geoFenceRadius || 50,
    qrRefreshRate: adminSettings?.qrRefreshRate || 15
  });

  const [formErrors, setFormErrors] = useState({});
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  // Admin-managed User Profiles & Role Assignment
  const [userProfiles, setUserProfiles] = useState([]);
  const [roleUpdateMsg, setRoleUpdateMsg] = useState('');

  const loadUserProfiles = async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, name, role, department, roll_no, is_logged_in, last_login_at, last_logout_at, created_at')
      .order('last_login_at', { ascending: false, nullsFirst: false });
    if (!error && data) setUserProfiles(data);
  };

  useEffect(() => {
    loadUserProfiles();
  }, [loginActivity]);

  const handleRoleChange = async (profileId, nextRole) => {
    if (!supabase) return;
    setRoleUpdateMsg('');
    const { error } = await supabase
      .from('profiles')
      .update({ role: nextRole })
      .eq('id', profileId);
    if (error) {
      setRoleUpdateMsg(`Error: ${error.message}`);
      return;
    }
    setRoleUpdateMsg(`Role updated to ${nextRole}.`);
    loadUserProfiles();
    refreshData?.();
  };

  const setFormError = (key, message) =>
    setFormErrors(prev => ({ ...prev, [key]: message }));

  const clearFormError = (key) =>
    setFormErrors(prev => (prev[key] ? { ...prev, [key]: '' } : prev));

  const renderFormError = (key) =>
    formErrors[key] ? (
      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold flex items-start gap-2">
        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <span>{formErrors[key]}</span>
      </div>
    ) : null;

  // Derived Analytics (Students only — exclude Faculty/Admin/Parent/Librarian accounts)
  const studentOnlyRoster = useMemo(() => {
    const nonStudentEmails = new Set(
      (userProfiles || [])
        .filter((p) => p.role && p.role !== 'STUDENT')
        .map((p) => String(p.email || '').toLowerCase())
    );
    (facultyList || []).forEach((f) => {
      if (f?.email) nonStudentEmails.add(String(f.email).toLowerCase());
    });
    return roster.filter((s) => {
      const email = String(s?.email || '').toLowerCase();
      return !nonStudentEmails.has(email);
    });
  }, [roster, userProfiles, facultyList]);

  const minThreshold = adminSettings?.minAttendanceThreshold || 75;
  const atRiskStudents = useMemo(() => {
    return studentOnlyRoster.filter(s => Number(s.attendanceRate) < minThreshold);
  }, [studentOnlyRoster, minThreshold]);

  const totalStudents = studentOnlyRoster.length;
  const eligibleStudents = studentOnlyRoster.filter(s => Number(s.attendanceRate) >= minThreshold);
  const overallAvgAttendance = studentOnlyRoster.length > 0 
    ? (studentOnlyRoster.reduce((acc, curr) => acc + Number(curr.attendanceRate), 0) / studentOnlyRoster.length).toFixed(1)
    : 0;

  const pendingLeaves = leaves.filter(l => l.status === 'PENDING');

  // Filtered Students
  const filteredStudents = useMemo(() => {
    return studentOnlyRoster.filter(st => {
      const matchSearch = 
        st.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
        st.rollNo.toLowerCase().includes(studentSearch.toLowerCase()) ||
        (st.enrollmentNo && st.enrollmentNo.includes(studentSearch)) ||
        st.email.toLowerCase().includes(studentSearch.toLowerCase());
      
      const matchDept = studentDeptFilter === 'ALL' || st.department === studentDeptFilter;
      
      const isEligible = Number(st.attendanceRate) >= minThreshold;
      const matchStatus = 
        studentStatusFilter === 'ALL' ||
        (studentStatusFilter === 'ELIGIBLE' && isEligible) ||
        (studentStatusFilter === 'DEFICIT' && !isEligible);

      return matchSearch && matchDept && matchStatus;
    });
  }, [studentOnlyRoster, studentSearch, studentDeptFilter, studentStatusFilter, minThreshold]);

  // Filtered Faculty
  const filteredFaculty = useMemo(() => {
    return (facultyList || []).filter(fac => {
      const matchSearch = 
        fac.name.toLowerCase().includes(facultySearch.toLowerCase()) ||
        fac.email.toLowerCase().includes(facultySearch.toLowerCase()) ||
        fac.designation.toLowerCase().includes(facultySearch.toLowerCase());
      const matchDept = facultyDeptFilter === 'ALL' || fac.department === facultyDeptFilter;
      return matchSearch && matchDept;
    });
  }, [facultyList, facultySearch, facultyDeptFilter]);

  // Actions
  const handleSendParentAlert = (studentId, studentName) => {
    setAlertSentStatus(prev => ({ ...prev, [studentId]: true }));
    setTimeout(() => {
      alert(`Automated parent deficiency notice dispatched to ${studentName}'s parent email address.`);
    }, 200);
  };

  const handleBulkAlertSend = () => {
    atRiskStudents.forEach(st => {
      setAlertSentStatus(prev => ({ ...prev, [st.id]: true }));
    });
    setBulkAlertSent(true);
    setTimeout(() => {
      alert(`Automated deficiency notices sent to parents of all ${atRiskStudents.length} at-risk students.`);
    }, 300);
  };

  // Add Student Handler
  const handleAddStudentSubmit = (e) => {
    e.preventDefault();
    const check = validateStudentForm(studentForm, { roster, requireEnrollment: true });
    if (!check.valid) {
      setFormError('addStudent', check.error);
      return;
    }
    clearFormError('addStudent');
    addStudentToRoster(check.sanitized);
    setShowAddStudentModal(false);
    setStudentForm({
      name: '',
      rollNo: '',
      enrollmentNo: '',
      department: 'Information Technology',
      semester: 'Sem 5',
      email: '',
      parentEmail: '',
      parentPhone: '',
      attendanceRate: 85
    });
  };

  // Edit Student Handler
  const handleEditStudentSubmit = (e) => {
    e.preventDefault();
    if (!selectedStudentForEdit) return;
    const check = validateStudentForm(selectedStudentForEdit, {
      roster,
      excludeId: selectedStudentForEdit.id,
      requireEnrollment: false
    });
    if (!check.valid) {
      setFormError('editStudent', check.error);
      return;
    }
    clearFormError('editStudent');
    updateStudentInRoster(selectedStudentForEdit.id, check.sanitized);
    setShowEditStudentModal(false);
    setSelectedStudentForEdit(null);
  };

  // Add Faculty Handler
  const handleAddFacultySubmit = (e) => {
    e.preventDefault();
    const check = validateFacultyForm(facultyForm, { facultyList });
    if (!check.valid) {
      setFormError('addFaculty', check.error);
      return;
    }
    clearFormError('addFaculty');
    addFaculty({
      ...check.sanitized,
      subjects: facultyForm.subjects
        ? facultyForm.subjects.split(',').map(s => s.trim()).filter(Boolean)
        : ['General Engineering']
    });
    setShowAddFacultyModal(false);
    setFacultyForm({
      name: '',
      email: '',
      designation: 'Assistant Professor',
      department: 'Information Technology',
      phone: '',
      subjects: ''
    });
  };

  // Add Subject Handler
  const handleAddSubjectSubmit = (e) => {
    e.preventDefault();
    const check = validateSubjectForm(subjectForm, { subjects });
    if (!check.valid) {
      setFormError('addSubject', check.error);
      return;
    }
    clearFormError('addSubject');
    addSubject(check.sanitized);
    setShowAddSubjectModal(false);
    setSubjectForm({
      code: '',
      name: '',
      shortName: '',
      faculty: '',
      facultyEmail: '',
      credits: 4,
      room: 'Room 301',
      totalLectures: 36
    });
  };

  // Publish Announcement
  const handleAnnouncementSubmit = (e) => {
    e.preventDefault();
    const check = validateAnnouncementForm(announcementForm);
    if (!check.valid) {
      setFormError('announcement', check.error);
      return;
    }
    clearFormError('announcement');
    publishAnnouncement(check.sanitized);
    setShowAddAnnouncementModal(false);
    setAnnouncementForm({
      title: '',
      category: 'Academic',
      priority: 'NORMAL',
      content: ''
    });
  };

  // Save Settings
  const handleSaveSettings = (e) => {
    e.preventDefault();
    const check = validateSettingsForm(settingsForm);
    if (!check.valid) {
      setFormError('settings', check.error);
      return;
    }
    clearFormError('settings');
    updateAdminSettings(check.sanitized);
    setSettingsSavedMsg('Admin policy settings updated successfully!');
    setTimeout(() => setSettingsSavedMsg(''), 3500);
  };

  // Export CSV
  const exportStudentsCSV = () => {
    const headers = ["Roll No", "Enrollment No", "Name", "Department", "Semester", "Email", "Parent Phone", "Parent Email", "Attendance Rate", "Eligibility"];
    const rows = filteredStudents.map(s => [
       `"${s.rollNo}"`,
       `"${s.enrollmentNo || ''}"`,
       `"${s.name}"`,
       `"${s.department || 'Information Technology'}"`,
       `"${s.semester || 'Sem 5'}"`,
       `"${s.email}"`,
       `"${s.parentPhone || '+91 98765 43210'}"`,
       `"${s.parentEmail || ''}"`,
       `"${s.attendanceRate}%"`,
       `"${Number(s.attendanceRate) >= minThreshold ? 'ELIGIBLE' : 'DEFICIT'}"`
     ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `LJP_Student_Roster_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const departmentsData = [
    { name: "Information Technology", hod: "Prof. Rajesh Sharma", students: 240, avgAttendance: 87.2, code: "IT" },
    { name: "Computer Engineering", hod: "Dr. Sandip Patel", students: 360, avgAttendance: 85.6, code: "CE" },
    { name: "Mechanical Engineering", hod: "Dr. K. N. Shah", students: 180, avgAttendance: 78.4, code: "ME" },
    { name: "Civil Engineering", hod: "Prof. M. B. Dave", students: 160, avgAttendance: 81.0, code: "CL" },
    { name: "Electrical Engineering", hod: "Dr. R. T. Joshi", students: 140, avgAttendance: 82.5, code: "EE" }
  ];

  return (
    <div className="flex min-h-screen bg-slate-100/70 font-sans relative overflow-x-hidden">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 1. SISTARA-STYLE FIXED LEFT SIDEBAR (Drawer on mobile, fixed on lg+) */}
      <aside className={`w-64 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 border-r border-slate-800 fixed inset-y-0 left-0 z-40 select-none overflow-y-auto transform transition-transform duration-300 ease-in-out ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div>
          {/* Logo Area */}
          <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/25 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-extrabold text-base text-white tracking-tight leading-tight truncate">LJ Polytechnic</h2>
                <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider block">ADMIN SUITE</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close admin menu"
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <button
              onClick={() => handleSelectTab('overview')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4" />
                <span>Overview & Telemetry</span>
              </div>
            </button>

            <button
              onClick={() => handleSelectTab('students')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'students'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4" />
                <span>Student Directory</span>
              </div>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300">
                {totalStudents}
              </span>
            </button>


            <button
              onClick={() => handleSelectTab('faculty')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'faculty'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-4 h-4" />
                <span>Faculty & Staff</span>
              </div>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300">
                {facultyList?.length || 0}
              </span>
            </button>

            <button
              onClick={() => handleSelectTab('courses')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'courses'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4" />
                <span>Courses & Subjects</span>
              </div>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300">
                {subjects.length}
              </span>
            </button>

            <button
              onClick={() => handleSelectTab('timetable')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'timetable'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-blue-400" />
                <span>Master Timetable</span>
              </div>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300">
                {schedule.length}
              </span>
            </button>

            <button
              onClick={() => handleSelectTab('assignments')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'assignments'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Upload className="w-4 h-4 text-indigo-400" />
                <span>Assignments Hub</span>
              </div>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300">
                {assignments.length}
              </span>
            </button>

            <button
              onClick={() => handleSelectTab('faceHub')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'faceHub'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Scan className="w-4 h-4 text-emerald-400" />
                <span>Face AI Hub</span>
              </div>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                Live
              </span>
            </button>

            <button
              onClick={() => handleSelectTab('leaves')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'leaves'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-amber-400" />
                <span>Leave Approvals</span>
              </div>
              {pendingLeaves.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  {pendingLeaves.length}
                </span>
              )}
            </button>

            <button
              onClick={() => handleSelectTab('deficits')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'deficits'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 font-bold'
                  : 'text-rose-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Deficit Interventions</span>
              </div>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800">
                {atRiskStudents.length}
              </span>
            </button>

            <button
              onClick={() => handleSelectTab('settings')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4" />
                <span>System Policies</span>
              </div>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer with Profile & Logout */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-slate-800/80 transition-all text-left cursor-pointer group"
            title="View & Edit Profile"
          >
            <UserAvatar
              user={currentUser}
              size="sm"
              ring={false}
              className="ring-1 ring-purple-500/40"
            />
            <div className="text-left text-xs overflow-hidden flex-1 min-w-0">
              <p className="font-bold text-white group-hover:text-purple-300 transition-colors truncate">
                {currentUser?.name || "Shah Dhairya"}
              </p>
              <p className="text-[11px] text-slate-400 font-mono truncate">
                {currentUser?.email || "admin.ljp@gmail.com"}
              </p>
            </div>
          </button>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-950 hover:text-rose-300 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* 2. MAIN ADMIN CONTENT CONTAINER (Offset by sidebar width on lg+: lg:ml-64) */}
      <div className="flex-1 lg:ml-64 min-w-0 flex flex-col min-h-screen">
        {/* Top Header Bar */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sticky top-0 z-20 shadow-xs">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline font-semibold text-slate-400 truncate">Institutional Governance</span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-600">/</span>
            <span className="font-bold text-slate-900 dark:text-white capitalize text-sm truncate">{activeTab}</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeSelector compact={true} />
            <button
              onClick={exportStudentsCSV}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
              <span>Export</span>
              <span className="hidden sm:inline">Roster</span>
            </button>
          </div>
        </header>

        {/* Content Body */}
        <div className="p-4 sm:p-6 lg:p-8 flex-1 space-y-6">

      {/* TAB 1: OVERVIEW & TELEMETRY */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          
          {/* Key KPI Cards with 3D Parallax Tilt - Full 8-Metric Spectrum */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <TiltCard3D intensity={10} scale={1.02} className="h-full">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Students</span>
                    <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                      <Users className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-slate-900">1,080</div>
                </div>
                <p className="text-xs text-slate-500 mt-2">Active in 5 Engineering Programs</p>
              </div>
            </TiltCard3D>

            <TiltCard3D intensity={10} scale={1.02} className="h-full">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Teaching Faculty</span>
                    <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                      <GraduationCap className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-slate-900">48 Professors</div>
                </div>
                <p className="text-xs text-slate-500 mt-2">5 on active duty • 100% attendance</p>
              </div>
            </TiltCard3D>

            <TiltCard3D intensity={10} scale={1.02} className="h-full">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Courses</span>
                    <span className="p-2 rounded-xl bg-purple-50 text-purple-600">
                      <BookOpen className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-purple-700">{subjects.length} Subjects</div>
                </div>
                <p className="text-xs text-slate-500 mt-2">Accredited Engineering Syllabus</p>
              </div>
            </TiltCard3D>

            <TiltCard3D intensity={10} scale={1.02} className="h-full">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overall Attendance</span>
                    <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                      <TrendingUp className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-emerald-600">{overallAvgAttendance}%</div>
                </div>
                <p className="text-xs text-emerald-600 font-medium mt-2">✓ Meets Minimum {minThreshold}%</p>
              </div>
            </TiltCard3D>

            <TiltCard3D intensity={10} scale={1.02} className="h-full">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Today's Present</span>
                    <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                      <Check className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-emerald-700">986 <span className="text-sm font-normal text-slate-500">(91.3%)</span></div>
                </div>
                <p className="text-xs text-emerald-600 font-medium mt-2">✓ Verified inside classrooms</p>
              </div>
            </TiltCard3D>

            <TiltCard3D intensity={10} scale={1.02} className="h-full">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Today's Absent</span>
                    <span className="p-2 rounded-xl bg-rose-50 text-rose-600">
                      <X className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-rose-600">94 <span className="text-sm font-normal text-slate-500">(8.7%)</span></div>
                </div>
                <p className="text-xs text-rose-500 mt-2">Absence notices relayed to parents</p>
              </div>
            </TiltCard3D>

            <TiltCard3D intensity={10} scale={1.02} className="h-full">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Face AI Failures</span>
                    <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
                      <ShieldAlert className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-amber-600">{faceFailureLogs?.length || 3} Incidents</div>
                </div>
                <p className="text-xs text-amber-600 mt-2">Gate 2 spoof blocked • Lux/yaw warnings</p>
              </div>
            </TiltCard3D>

            <TiltCard3D intensity={10} scale={1.02} className="h-full">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {`At-Risk (< ${minThreshold}%)`}
                    </span>
                    <span className="p-2 rounded-xl bg-rose-50 text-rose-600">
                      <AlertTriangle className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-rose-600">{atRiskStudents.length} Students</div>
                </div>
                <p className="text-xs text-rose-500 mt-2">Facing exam condonation review</p>
              </div>
            </TiltCard3D>

          </div>

          {/* Quick Action Banner */}
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-indigo-950">Broadcast Notice or Alert</h4>
                <p className="text-xs text-indigo-700">Dispatch announcements directly to student & faculty dashboards.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAddAnnouncementModal(true)}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
              >
                Create Announcement
              </button>
              <button
                onClick={() => setActiveTab('deficits')}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors"
              >
                Review At-Risk ({atRiskStudents.length})
              </button>
            </div>
          </div>

          {/* 2-Column: Departmental Comparison & Recent Attendance History */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Department Compliance */}
            <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Departmental Compliance Overview</h3>
                  <p className="text-xs text-slate-500">Average student attendance across diploma engineering branches</p>
                </div>
                <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                  Min Norm: &gt;= {minThreshold}%
                </span>
              </div>

              <div className="space-y-4">
                {departmentsData.map((dept, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900">{dept.name}</span>
                        <span className="px-1.5 py-0.2 rounded bg-slate-200 text-slate-700 font-mono text-[10px]">
                          {dept.code}
                        </span>
                      </div>
                      <span className={`font-mono font-bold text-sm ${
                        dept.avgAttendance >= 80 ? 'text-emerald-700' : 'text-amber-700'
                      }`}>
                        {dept.avgAttendance}%
                      </span>
                    </div>

                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>HOD: <strong className="text-slate-700">{dept.hod}</strong></span>
                      <span>{dept.students} Active Students</span>
                    </div>

                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div 
                        className={`h-2 rounded-full transition-all ${
                          dept.avgAttendance >= 80 ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${dept.avgAttendance}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Attendance Session Logs */}
            <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Recent Class Sessions</h3>
                  <p className="text-xs text-slate-500">Live lecture submissions recorded</p>
                </div>
                <span className="text-xs text-slate-400 font-mono">Today</span>
              </div>

              <div className="space-y-3">
                {history.slice(0, 5).map((rec) => (
                  <div key={rec.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-800">{rec.subject}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{rec.date} • {rec.takenBy}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-indigo-700 font-mono block">{rec.percentage}%</span>
                      <span className="text-[10px] text-slate-400">{rec.presentCount}/{rec.total} Present</span>
                    </div>
                  </div>
                ))}
              </div>

              {pendingLeaves.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs flex items-center justify-between">
                    <div className="flex items-center gap-2 text-amber-900">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <span><strong>{pendingLeaves.length}</strong> Leave Requests Pending (Faculty & Student)</span>
                    </div>
                    <button
                      onClick={() => handleSelectTab('leaves')}
                      className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-semibold text-[11px] cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* 2-Column: Face Recognition Failures Telemetry & Real-Time System Activity Stream */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Column 1: Face Failures & Anti-Spoofing Telemetry */}
            <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Biometric & Anti-Spoofing Telemetry</h3>
                    <p className="text-xs text-slate-500">Live hardware scanners & edge camera exception logs</p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  {faceFailureLogs?.length || 3} Exceptions Logged
                </span>
              </div>

              <div className="space-y-3">
                {(faceFailureLogs || []).map((fail) => (
                  <div key={fail.id} className="p-3.5 rounded-xl border border-amber-200/60 bg-amber-50/40 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{fail.location}</span>
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono font-bold text-[10px]">
                          Conf: {fail.confidence}
                        </span>
                      </div>
                      <span className="text-slate-400 font-mono text-[11px]">{fail.time}</span>
                    </div>
                    <p className="text-slate-700 text-[11px] font-medium leading-relaxed">
                      {fail.reason}
                    </p>
                    <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500">
                      <span className="text-emerald-700 font-semibold flex items-center gap-1">
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Security Action: Access Denied & Incident Logged</span>
                      </span>
                      <span className="font-mono text-slate-400">NIST PAD v2</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: Live System Audit Activity Stream */}
            <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Institutional System Activity Stream</h3>
                    <p className="text-xs text-slate-500">Immutable compliance audit records</p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                  Real-Time Audit
                </span>
              </div>

              <div className="space-y-3">
                {(systemActivities || []).map((act) => (
                  <div key={act.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50 flex items-start justify-between text-xs gap-3">
                    <div className="space-y-0.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">{act.user}</span>
                        <span className={`px-1.5 py-0.2 rounded font-mono text-[9px] font-bold ${
                          act.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-800' :
                          act.status === 'WARNING' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {act.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">{act.event}</p>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">{act.time}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Logged-In Students & Faculty List (Synced with Supabase) */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Students & Faculty Login Directory</h3>
                  <p className="text-xs text-slate-500">All Student & Faculty accounts synced with Supabase (`logged_in_students_and_faculty`)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={loadUserProfiles}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Refresh List
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {userProfiles
                .filter((u) => u.role === 'STUDENT' || u.role === 'FACULTY')
                .map((u) => (
                  <div key={u.id} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 truncate">{u.name || 'User'}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.role === 'FACULTY' ? 'bg-indigo-100 text-indigo-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {u.role}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono truncate">{u.email}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {u.department || 'Information Technology'} {u.roll_no ? `• ${u.roll_no}` : ''}
                        {u.last_login_at ? ` • Last Login: ${new Date(u.last_login_at).toLocaleString()}` : ' • Never logged in'}
                      </p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                      u.is_logged_in
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}>
                      {u.is_logged_in ? 'Logged In' : 'Logged Out'}
                    </span>
                  </div>
                ))}
              {userProfiles.filter((u) => u.role === 'STUDENT' || u.role === 'FACULTY').length === 0 && (
                <p className="text-xs text-slate-400">No Student or Faculty logins found yet.</p>
              )}
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: STUDENT DIRECTORY & ATTENDANCE MANAGEMENT */}
      {activeTab === 'students' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Student Directory & Attendance Management</h2>
              <p className="text-xs text-slate-500">Manage student records, review individual attendance, and grant administrative condonations</p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={exportStudentsCSV}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </button>
              <button
                onClick={() => setShowAddStudentModal(true)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Student</span>
              </button>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by Name, Roll No, Enrollment, Email..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <select
                value={studentDeptFilter}
                onChange={(e) => setStudentDeptFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-700"
              >
                <option value="ALL">All Departments</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Computer Engineering">Computer Engineering</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Civil Engineering">Civil Engineering</option>
                <option value="Electrical Engineering">Electrical Engineering</option>
              </select>
            </div>

            <div>
              <select
                value={studentStatusFilter}
                onChange={(e) => setStudentStatusFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-700"
              >
                <option value="ALL">All Eligibility Statuses</option>
                <option value="ELIGIBLE">Eligible (&gt;= {minThreshold}%)</option>
                <option value="DEFICIT">Deficit / Disqualified (&lt; {minThreshold}%)</option>
              </select>
            </div>
          </div>

          {/* Students Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Student Details</th>
                  <th className="py-3 px-4">Enrollment & Roll No</th>
                  <th className="py-3 px-4">Department & Term</th>
                  <th className="py-3 px-4">Parent Contact</th>
                  <th className="py-3 px-4">Attendance Rate</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-400">
                      No students match the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((st) => {
                    const isEligible = Number(st.attendanceRate) >= minThreshold;
                    return (
                      <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{st.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{st.email}</div>
                        </td>
                        <td className="py-3 px-4 font-mono">
                          <div className="font-semibold text-slate-800">{st.rollNo}</div>
                          <div className="text-[11px] text-slate-400">{st.enrollmentNo || '210410116000'}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-slate-800">{st.department || 'Information Technology'}</div>
                          <div className="text-[11px] text-slate-400">{st.semester || 'Sem 5'}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <a
                              href={`tel:${st.parentPhone || '+91 98765 43210'}`}
                              className="font-mono text-xs font-semibold text-slate-800 hover:text-indigo-600 hover:underline"
                              title="Click to call parent"
                            >
                              {st.parentPhone || '+91 98765 43210'}
                            </a>
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono truncate max-w-[160px]" title={st.parentEmail || ('parent.' + st.email)}>
                            {st.parentEmail || ('parent.' + st.email)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className={`font-mono font-bold ${
                              isEligible ? 'text-emerald-700' : 'text-rose-600'
                            }`}>
                              {st.attendanceRate}%
                            </span>
                            <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-1.5 rounded-full ${isEligible ? 'bg-emerald-500' : 'bg-rose-500'}`}
                                style={{ width: `${Math.min(st.attendanceRate, 100)}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isEligible
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}>
                            {isEligible ? 'ELIGIBLE' : 'DEFICIT'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedStudentForEdit({ ...st });
                                setShowEditStudentModal(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                              title="Edit / Attendance Override"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`Remove student ${st.name} (${st.rollNo}) from roster?`)) {
                                  deleteStudentFromRoster(st.id);
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete Student"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* TAB 3: FACULTY & STAFF DIRECTORY */}
      {activeTab === 'faculty' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Faculty & Academic Staff</h2>
              <p className="text-xs text-slate-500">Academic leadership, subject professorships, and departmental faculty assignments</p>
            </div>
            
            <button
              onClick={() => setShowAddFacultyModal(true)}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Faculty Member</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search faculty by name, email, or designation..."
                value={facultySearch}
                onChange={(e) => setFacultySearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <select
                value={facultyDeptFilter}
                onChange={(e) => setFacultyDeptFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700"
              >
                <option value="ALL">All Departments</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Computer Engineering">Computer Engineering</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Civil Engineering">Civil Engineering</option>
                <option value="General Department">General Department</option>
              </select>
            </div>
          </div>

          {/* Faculty Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredFaculty.map((fac) => (
              <div key={fac.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{fac.name}</h3>
                    <p className="text-xs text-indigo-600 font-semibold">{fac.designation}</p>
                    <p className="text-[11px] text-slate-500">{fac.department}</p>
                  </div>
                  <button
                    onClick={() => {
                      if (confirm(`Remove faculty ${fac.name}?`)) {
                        deleteFaculty(fac.id);
                      }
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600"
                    title="Remove Faculty"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1 text-[11px] text-slate-500 border-t border-slate-100 pt-2">
                  <div className="flex items-center gap-1.5 font-mono">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{fac.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{fac.phone}</span>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-2">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Assigned Subjects:</p>
                  <div className="flex flex-wrap gap-1">
                    {(fac.subjects || []).map((sub, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-medium">
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* TAB 4: COURSES & SUBJECTS MANAGEMENT */}
      {activeTab === 'courses' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Curriculum & Subjects Overview</h2>
              <p className="text-xs text-slate-500">Curriculum subjects, lecture quotas, faculty in-charge assignments, and room allocations</p>
            </div>
            
            <button
              onClick={() => setShowAddSubjectModal(true)}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Subject</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.map((sub) => (
              <div key={sub.id} className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3">
                <div className="flex items-start justify-between">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    CODE: {sub.code}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                    {sub.credits} Credits
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-sm text-slate-900">{sub.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Faculty: <strong className="text-slate-700">{sub.faculty}</strong></p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Location</span>
                    <strong className="text-slate-700">{sub.room}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Lectures Logged</span>
                    <strong className="text-indigo-700">{sub.totalLectures} Conducted</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* TAB: MASTER TIMETABLE MANAGEMENT */}
      {activeTab === 'timetable' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                  <Calendar className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Institutional Master Timetable
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 text-[10px] font-bold border border-blue-200 dark:border-blue-800">
                  Live Student & Faculty Sync
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Manage all class lecture, lab, and seminar slots across departments. Real-time updates push automatically to all student and faculty timetables.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setEditingSlot(null);
                  setSlotForm({
                    time: '09:30 AM - 10:30 AM',
                    subject: subjects[0]?.name || 'Analysis & Design of Algorithms (ADA)',
                    code: subjects[0]?.code || '3150703',
                    type: 'Lecture',
                    faculty: 'Prof. Rajesh Sharma',
                    room: 'Room 402',
                    status: 'Upcoming'
                  });
                  setIsSlotModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Lecture Slot</span>
              </button>
            </div>
          </div>

          {scheduleSuccessMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{scheduleSuccessMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {schedule.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-850 transition-all space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {item.code && (
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {item.code}
                        </span>
                      )}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        {item.type || 'Lecture'}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.status === 'Ongoing' ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' :
                        item.status === 'Completed' ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300' : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white mt-1.5">{item.subject}</h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setEditingSlot(item);
                        setSlotForm({
                          time: item.time || '09:30 AM - 10:30 AM',
                          subject: item.subject || '',
                          code: item.code || '',
                          type: item.type || 'Lecture',
                          faculty: item.faculty || 'Prof. Rajesh Sharma',
                          room: item.room || 'Room 402',
                          status: item.status || 'Upcoming'
                        });
                        setIsSlotModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                      title="Edit Slot"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete lecture slot for "${item.subject}"? This removes it from student & faculty timetables.`)) {
                          deleteScheduleSlot(item.id);
                          setScheduleSuccessMsg(`Removed "${item.subject}" from timetable.`);
                          setTimeout(() => setScheduleSuccessMsg(''), 3000);
                        }
                      }}
                      className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                      title="Delete Slot"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 font-mono">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{item.time}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{item.room}</span>
                  </div>
                </div>

                {item.faculty && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">
                    Faculty: <strong className="text-slate-800 dark:text-slate-200">{item.faculty}</strong>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: ASSIGNMENTS HUB */}
      {activeTab === 'assignments' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <Upload className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Institutional Assignments Hub
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 text-[10px] font-bold border border-indigo-200 dark:border-indigo-800">
                  {assignments.length} Active
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Central repository for all course homework, laboratory sheets, and project assignments published to students.
              </p>
            </div>

            <button
              onClick={() => {
                setAssignmentForm({
                  title: '',
                  subject: subjects[0]?.name || 'Analysis & Design of Algorithms (ADA)',
                  code: subjects[0]?.code || '3150703',
                  dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
                  points: 20,
                  faculty: 'Prof. Rajesh Sharma',
                  instructions: 'Implement in Python/C++ and submit documented report.',
                  attachmentName: 'assignment_problem_statement.pdf'
                });
                setIsAssignmentModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Upload New Assignment</span>
            </button>
          </div>

          {assignmentSuccessMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{assignmentSuccessMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {assignments.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-850 transition-all space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      {item.code || 'COURSE'}
                    </span>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete assignment "${item.title}"? This removes it from all student dashboards.`)) {
                          deleteAssignment(item.id);
                          setAssignmentSuccessMsg(`Removed assignment "${item.title}".`);
                          setTimeout(() => setAssignmentSuccessMsg(''), 3000);
                        }
                      }}
                      className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-500 transition-colors cursor-pointer"
                      title="Delete Assignment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Subject: <strong className="text-slate-700 dark:text-slate-300">{item.subject}</strong>
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex items-center justify-between">
                    <span>Due Date:</span>
                    <strong className="font-mono text-slate-900 dark:text-white">{item.dueDate}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Marks / Points:</span>
                    <strong className="font-mono text-indigo-600 dark:text-indigo-400">{item.points} pts</strong>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    <span>Status:</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Live on Student Portals
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: LEAVE APPROVALS (FACULTY & STUDENT) */}
      {activeTab === 'leaves' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">Faculty & Student Leave Approvals</h2>
                <p className="text-xs text-slate-500">
                  Approve or reject leave requests submitted by Faculty and Students in real time
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold self-start sm:self-auto">
                {pendingLeaves.length} Pending Review
              </span>
            </div>

            {leaves.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">No leave requests found.</p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {leaves.map((lv) => {
                  const isFacultyLeave = lv.applicantRole === 'FACULTY';
                  return (
                    <div key={lv.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 text-xs space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900 text-sm">{lv.studentName}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isFacultyLeave
                                ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                : 'bg-blue-100 text-blue-800 border border-blue-200'
                            }`}>
                              {isFacultyLeave ? 'FACULTY' : 'STUDENT'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                            {isFacultyLeave ? `Dept: ${lv.rollNo || 'Faculty'}` : `Roll: ${lv.rollNo || 'Student'}`} • {lv.type}
                          </p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                          lv.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                          lv.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {lv.status}
                        </span>
                      </div>

                      <p className="text-slate-600 bg-white p-2.5 rounded-xl border border-slate-100 italic">
                        "{lv.reason}"
                      </p>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                        <span className="text-[11px] text-slate-400 font-mono">
                          {lv.startDate} to {lv.endDate} ({lv.days} {lv.days === 1 ? 'Day' : 'Days'})
                        </span>
                        {lv.status === 'PENDING' ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => reviewLeave(lv.id, 'APPROVED')}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => reviewLeave(lv.id, 'REJECTED')}
                              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[11px] cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          lv.reviewedBy && (
                            <span className="text-[11px] text-slate-500">Reviewed by {lv.reviewedBy}</span>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: 75% DEFICIT INTERVENTIONS */}
      {activeTab === 'deficits' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  {minThreshold}% Deficit Interventions & Parent Alerts
                </h2>
              </div>
              <p className="text-xs text-slate-500">Automated disciplinary warnings for students falling below the mandatory attendance threshold</p>
            </div>
            
            <button
              onClick={handleBulkAlertSend}
              disabled={bulkAlertSent || atRiskStudents.length === 0}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors ${
                bulkAlertSent
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  : 'bg-rose-600 hover:bg-rose-700 text-white cursor-pointer'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>{bulkAlertSent ? 'All Parent Notices Dispatched' : `Notify All ${atRiskStudents.length} Parents`}</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 text-xs text-rose-900 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block text-rose-950 font-bold mb-0.5">Academic Ordinance 11.2 (75% Attendance Rule):</strong>
              Students with attendance less than {minThreshold}% are subject to academic debarment unless supported by approved medical dispensation or sanctioned duty leaves.
            </div>
          </div>

          {/* List of at-risk students */}
          <div className="space-y-3">
            {atRiskStudents.length === 0 ? (
              <div className="p-8 text-center text-emerald-600 font-bold">
                ✓ Outstanding Compliance: Zero students currently below the {minThreshold}% attendance threshold!
              </div>
            ) : (
              atRiskStudents.map((st) => (
                <div key={st.id} className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{st.name}</span>
                      <span className="px-2 py-0.5 rounded bg-rose-200 text-rose-900 font-mono font-bold text-[10px]">
                        {st.attendanceRate}%
                      </span>
                    </div>
                    <p className="text-slate-500 font-mono text-[11px]">
                      Roll: <strong>{st.rollNo}</strong> • Email: {st.email}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                      <span>
                        Parent Email: <strong className="text-slate-800">{st.parentEmail || 'parent.' + st.email}</strong>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        Parent Phone: 
                        <a 
                          href={`tel:${st.parentPhone || '+91 98765 43210'}`}
                          className="font-mono font-bold text-indigo-700 hover:underline flex items-center gap-1"
                          title="Call Parent"
                        >
                          <Phone className="w-3 h-3 text-emerald-600 inline" />
                          {st.parentPhone || '+91 98765 43210'}
                        </a>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleSendParentAlert(st.id, st.name)}
                      disabled={alertSentStatus[st.id]}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        alertSentStatus[st.id]
                          ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          : 'bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-xs'
                      }`}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{alertSentStatus[st.id] ? 'Notice Sent' : 'Send Parent Alert'}</span>
                    </button>
                    <button
                      onClick={() => {
                        setSelectedStudentForEdit({ ...st });
                        setShowEditStudentModal(true);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-white text-slate-700 font-semibold text-xs"
                    >
                      Override
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>
      )}


      {/* TAB: FACE AI BIOMETRIC REGISTRATION HUB */}
      {activeTab === 'faceHub' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Scan className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-slate-900">AI Face Recognition & Biometric Hub</h2>
              </div>
              <p className="text-xs text-slate-500">
                128-dimensional facial vector enrollment, NIST PAD liveness telemetry, and edge camera biometric tokens.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-mono font-bold text-xs">
                99.4% Match Accuracy
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200">
                NIST PAD Level 2 Passed
              </span>
            </div>
          </div>

          {/* Privacy & Compliance Banner */}
          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-950 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="block text-indigo-950 font-bold mb-0.5">DPDP Act 2023 & Biometric Privacy Safeguards:</strong>
              Student face dataset photos and 128-dimensional mathematical facial vectors are stored locally to power real-time "Coming vs. Not Coming" classroom attendance verification.
            </div>
          </div>

          {/* Student Face Dataset Management Component */}
          <div className="pt-2">
            <FaceDatasetManager />
          </div>
        </div>
      )}

      {/* TAB 6: CAMPUS & SYSTEM SETTINGS */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Policy Settings Form */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Attendance & Security Policies</h2>
              <p className="text-xs text-slate-500">Configure attendance thresholds, campus boundaries, and dynamic QR refresh rates</p>
            </div>

            <form onSubmit={handleSaveSettings} noValidate className="space-y-4 text-xs">
              {renderFormError('settings')}
              {settingsSavedMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{settingsSavedMsg}</span>
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Minimum Attendance Threshold (%):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="50"
                    max="90"
                    value={settingsForm.minAttendanceThreshold}
                    onChange={(e) => setSettingsForm({ ...settingsForm, minAttendanceThreshold: Number(e.target.value) })}
                    className="w-24 px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <span className="text-slate-500 text-[11px]">Mandatory minimum standard is 75%</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Campus Geo-Fence Radius (Meters):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="10"
                    max="500"
                    value={settingsForm.geoFenceRadius}
                    onChange={(e) => setSettingsForm({ ...settingsForm, geoFenceRadius: Number(e.target.value) })}
                    className="w-24 px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <span className="text-slate-500 text-[11px]">Enforced around LJ Polytechnic Campus, SG Highway</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Dynamic QR Expiration Rate (Seconds):
                </label>
                <div className="flex items-center gap-3">
                  <select
                    value={settingsForm.qrRefreshRate}
                    onChange={(e) => setSettingsForm({ ...settingsForm, qrRefreshRate: Number(e.target.value) })}
                    className="w-32 px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value={15}>15 Seconds (Strict)</option>
                    <option value={30}>30 Seconds (Standard)</option>
                    <option value={60}>60 Seconds (Relaxed)</option>
                  </select>
                  <span className="text-slate-500 text-[11px]">Prevents proxy QR code screenshot sharing</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xs transition-colors"
                >
                  Save Policy Configuration
                </button>
              </div>
            </form>
          </div>

          {/* Registered Accounts & Role Assignment */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Registered Accounts & Role Assignment</h2>
                <p className="text-xs text-slate-500">All users saved in Supabase • Assign STUDENT, FACULTY, PARENT, LIBRARIAN, or ADMIN</p>
              </div>
              <button
                type="button"
                onClick={loadUserProfiles}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
              >
                Refresh
              </button>
            </div>
            {roleUpdateMsg && (
              <p className="text-[11px] font-semibold text-indigo-600">{roleUpdateMsg}</p>
            )}
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {userProfiles.map((u) => (
                <div key={u.id} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{u.name || 'User'}</p>
                    <p className="text-[11px] text-slate-500 font-mono truncate">{u.email}</p>
                  </div>
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="STUDENT">STUDENT</option>
                    <option value="FACULTY">FACULTY</option>
                    <option value="PARENT">PARENT</option>
                    <option value="LIBRARIAN">LIBRARIAN</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
              ))}
              {userProfiles.length === 0 && (
                <p className="text-xs text-slate-400">No user profiles found.</p>
              )}
            </div>
          </div>

          {/* Announcements Publisher */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Institute Notice Board Broadcasts</h2>
                <p className="text-xs text-slate-500">Live announcements visible to students, faculty, and parents</p>
              </div>
              <button
                onClick={() => setShowAddAnnouncementModal(true)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                + New Notice
              </button>
            </div>

            <div className="space-y-3">
              {announcements.map((anc) => (
                <div key={anc.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{anc.title}</span>
                    <button
                      onClick={() => deleteAnnouncement(anc.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                      title="Delete Notice"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-500">
                    <span className="font-semibold text-indigo-700">{anc.category}</span>
                    <span>•</span>
                    <span>{anc.date}</span>
                    <span className={`px-1.5 py-0.2 rounded font-bold ${
                      anc.priority === 'HIGH' ? 'bg-rose-100 text-rose-800' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {anc.priority}
                    </span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">{anc.content}</p>
                </div>
              ))}
            </div>
          </div>

          {/* User Login & Logout Activity (Supabase Live) */}
          <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">User Login & Logout Activity</h2>
                <p className="text-xs text-slate-500">Live authentication events synced from Supabase (`login_activity`)</p>
              </div>
              <button
                type="button"
                onClick={refreshData}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
              >
                Refresh
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {loginActivity.map((act) => (
                <div key={act.id} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {act.name || act.email}{' '}
                      <span className="text-[10px] font-mono font-normal text-slate-500">({act.email})</span>
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {act.role} • {act.auth_method} • {act.created_at ? new Date(act.created_at).toLocaleString() : ''}
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    act.event_type === 'LOGOUT'
                      ? 'bg-amber-100 text-amber-800'
                      : act.event_type === 'SIGNUP'
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {act.event_type}
                  </span>
                </div>
              ))}
              {loginActivity.length === 0 && (
                <p className="text-xs text-slate-400">No login/logout activity recorded yet.</p>
              )}
            </div>
          </div>

        </div>
      )}

      {/* MODAL: ADD STUDENT */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-slate-900">Register New Student</h3>
              <button onClick={() => setShowAddStudentModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStudentSubmit} noValidate className="space-y-3 text-xs">
              {renderFormError('addStudent')}
              {(() => {
                const nameLiveErr = studentForm.name.trim() ? validateLegalName(studentForm.name, 'Full Student Name') : null;
                const rollLiveErr = studentForm.rollNo.trim() && !/^[A-Za-z0-9-]{4,12}$/.test(studentForm.rollNo.trim())
                  ? 'Roll Number must be 4–12 letters/digits.'
                  : null;
                const enrollLiveErr = studentForm.enrollmentNo.length > 0 && studentForm.enrollmentNo.length !== 12
                  ? 'Enrollment No must be exactly 12 digits.'
                  : null;
                const rateNum = Number(studentForm.attendanceRate);
                const rateLiveErr = studentForm.attendanceRate !== '' && (Number.isNaN(rateNum) || rateNum < 0 || rateNum > 100)
                  ? 'Must be 0–100%.'
                  : null;
                const emailLiveErr = studentForm.email.trim() ? validateEmailAddress(studentForm.email, { required: true, label: 'Student Gmail' }) : null;
                const parentEmailLiveErr = studentForm.parentEmail.trim() ? validateEmailAddress(studentForm.parentEmail, { required: false, label: 'Parent Email' }) : null;
                const phoneLiveErr = studentForm.parentPhone.trim() ? validatePhoneNumber(studentForm.parentPhone, { required: false, label: 'Parent Phone', exactTen: true }) : null;

                return (
                  <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Student Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Yashvi Sharma"
                  value={studentForm.name}
                  onChange={(e) => {
                    clearFormError('addStudent');
                    setStudentForm({ ...studentForm, name: e.target.value });
                  }}
                  className={`w-full px-3 py-2 rounded-xl border focus:outline-none focus:ring-2 ${
                    nameLiveErr
                      ? 'border-rose-400 focus:ring-rose-500/20 bg-rose-50/40'
                      : 'border-slate-200 focus:ring-indigo-500/20'
                  }`}
                />
                {nameLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{nameLiveErr}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Roll Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 21IT045"
                    value={studentForm.rollNo}
                    onChange={(e) => {
                      clearFormError('addStudent');
                      setStudentForm({ ...studentForm, rollNo: e.target.value });
                    }}
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${
                      rollLiveErr ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {rollLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{rollLiveErr}</p>}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-700">Enrollment No</label>
                    <span className={`text-[10px] font-mono font-bold ${
                      studentForm.enrollmentNo.length === 12 ? 'text-emerald-600' : enrollLiveErr ? 'text-rose-600' : 'text-slate-400'
                    }`}>
                      {studentForm.enrollmentNo.length}/12
                    </span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    placeholder="210410116045 (12 digits)"
                    value={studentForm.enrollmentNo}
                    onChange={(e) => {
                      clearFormError('addStudent');
                      setStudentForm({ ...studentForm, enrollmentNo: e.target.value.replace(/\D/g, '').slice(0, 12) });
                    }}
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${
                      enrollLiveErr ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {enrollLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{enrollLiveErr}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={studentForm.department}
                    onChange={(e) => setStudentForm({ ...studentForm, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-700"
                  >
                    <option value="Information Technology">Information Technology</option>
                    <option value="Computer Engineering">Computer Engineering</option>
                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                    <option value="Civil Engineering">Civil Engineering</option>
                    <option value="Electrical Engineering">Electrical Engineering</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Initial Attendance %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={studentForm.attendanceRate}
                    onChange={(e) => {
                      clearFormError('addStudent');
                      setStudentForm({ ...studentForm, attendanceRate: e.target.value });
                    }}
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${
                      rateLiveErr ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {rateLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{rateLiveErr}</p>}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student Gmail</label>
                <input
                  type="email"
                  required
                  placeholder="student.name.ljp@gmail.com"
                  value={studentForm.email}
                  onChange={(e) => {
                    clearFormError('addStudent');
                    setStudentForm({ ...studentForm, email: e.target.value });
                  }}
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${
                    emailLiveErr ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                  }`}
                />
                {emailLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{emailLiveErr}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Parent Email</label>
                  <input
                    type="email"
                    placeholder="parent.name.ljp@gmail.com"
                    value={studentForm.parentEmail}
                    onChange={(e) => {
                      clearFormError('addStudent');
                      setStudentForm({ ...studentForm, parentEmail: e.target.value });
                    }}
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${
                      parentEmailLiveErr ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {parentEmailLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{parentEmailLiveErr}</p>}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-700">Parent Phone</label>
                    <span className={`text-[10px] font-mono font-bold ${
                      studentForm.parentPhone.length === 10 ? 'text-emerald-600' : phoneLiveErr ? 'text-rose-600' : 'text-slate-400'
                    }`}>
                      {studentForm.parentPhone.length}/10
                    </span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="9825112345 (10 digits)"
                    value={studentForm.parentPhone}
                    onChange={(e) => {
                      clearFormError('addStudent');
                      setStudentForm({ ...studentForm, parentPhone: e.target.value.replace(/\D/g, '').slice(0, 10) });
                    }}
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${
                      phoneLiveErr ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {phoneLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{phoneLiveErr}</p>}
                </div>
              </div>
                  </>
                );
              })()}

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xs"
                >
                  Save Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT STUDENT / ATTENDANCE OVERRIDE */}
      {showEditStudentModal && selectedStudentForEdit && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">Student Attendance Override</h3>
                <p className="text-xs text-slate-500">Edit details or adjust condonation percentage</p>
              </div>
              <button onClick={() => setShowEditStudentModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditStudentSubmit} noValidate className="space-y-3 text-xs">
              {renderFormError('editStudent')}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student Name</label>
                <input
                  type="text"
                  required
                  value={selectedStudentForEdit.name}
                  onChange={(e) => setSelectedStudentForEdit({ ...selectedStudentForEdit, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Roll No</label>
                  <input
                    type="text"
                    value={selectedStudentForEdit.rollNo}
                    onChange={(e) => setSelectedStudentForEdit({ ...selectedStudentForEdit, rollNo: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-indigo-700 mb-1">
                    Attendance Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={selectedStudentForEdit.attendanceRate}
                    onChange={(e) => setSelectedStudentForEdit({ ...selectedStudentForEdit, attendanceRate: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border-2 border-indigo-400 font-mono font-bold text-indigo-900 bg-indigo-50/50"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student Email</label>
                <input
                  type="email"
                  value={selectedStudentForEdit.email}
                  onChange={(e) => setSelectedStudentForEdit({ ...selectedStudentForEdit, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Parent Email</label>
                  <input
                    type="email"
                    value={selectedStudentForEdit.parentEmail || ''}
                    onChange={(e) => setSelectedStudentForEdit({ ...selectedStudentForEdit, parentEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Parent Phone</label>
                  <input
                    type="tel"
                    value={selectedStudentForEdit.parentPhone || ''}
                    onChange={(e) => setSelectedStudentForEdit({ ...selectedStudentForEdit, parentPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600">
                Updating attendance percentage will recalculate eligibility under {minThreshold}% rule immediately.
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditStudentModal(false)}
                  className="px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xs"
                >
                  Apply Override
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD FACULTY */}
      {showAddFacultyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-slate-900">Add Faculty Member</h3>
              <button onClick={() => setShowAddFacultyModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddFacultySubmit} noValidate className="space-y-3 text-xs">
              {renderFormError('addFaculty')}
              {(() => {
                const facNameLiveErr = facultyForm.name.trim() ? validateLegalName(facultyForm.name, 'Faculty Name') : null;
                const facEmailLiveErr = facultyForm.email.trim() ? validateEmailAddress(facultyForm.email, { required: true, label: 'Faculty Email' }) : null;
                const facDesigLiveErr = facultyForm.designation.trim() ? validateLegalName(facultyForm.designation, 'Designation') : null;
                const rawSubs = facultyForm.subjects.trim();
                const facSubsLiveErr = rawSubs && rawSubs.split(',').map(s => s.trim()).filter(Boolean).some(p => p.replace(/[^A-Za-z]/g, '').length < 2)
                  ? 'Each subject must include at least 2 letters.'
                  : null;

                return (
                  <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Faculty Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Bhavik Shah"
                  value={facultyForm.name}
                  onChange={(e) => {
                    clearFormError('addFaculty');
                    setFacultyForm({ ...facultyForm, name: e.target.value });
                  }}
                  className={`w-full px-3 py-2 rounded-xl border focus:outline-none focus:ring-2 ${
                    facNameLiveErr ? 'border-rose-400 focus:ring-rose-500/20 bg-rose-50/40' : 'border-slate-200 focus:ring-indigo-500/20'
                  }`}
                />
                {facNameLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{facNameLiveErr}</p>}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Faculty Email</label>
                <input
                  type="email"
                  required
                  placeholder="bhavik.shah.ljp@gmail.com"
                  value={facultyForm.email}
                  onChange={(e) => {
                    clearFormError('addFaculty');
                    setFacultyForm({ ...facultyForm, email: e.target.value });
                  }}
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${
                    facEmailLiveErr ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                  }`}
                />
                {facEmailLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{facEmailLiveErr}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    placeholder="Assistant Professor"
                    value={facultyForm.designation}
                    onChange={(e) => {
                      clearFormError('addFaculty');
                      setFacultyForm({ ...facultyForm, designation: e.target.value });
                    }}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      facDesigLiveErr ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {facDesigLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{facDesigLiveErr}</p>}
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={facultyForm.department}
                    onChange={(e) => setFacultyForm({ ...facultyForm, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-700"
                  >
                    <option value="Information Technology">Information Technology</option>
                    <option value="Computer Engineering">Computer Engineering</option>
                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                    <option value="Civil Engineering">Civil Engineering</option>
                    <option value="General Department">General Department</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Subjects (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Cloud Computing, AI Essentials"
                  value={facultyForm.subjects}
                  onChange={(e) => {
                    clearFormError('addFaculty');
                    setFacultyForm({ ...facultyForm, subjects: e.target.value });
                  }}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    facSubsLiveErr ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                  }`}
                />
                {facSubsLiveErr && <p className="text-[10px] text-rose-600 font-semibold mt-1">{facSubsLiveErr}</p>}
              </div>
                  </>
                );
              })()}

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddFacultyModal(false)}
                  className="px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xs"
                >
                  Save Faculty
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD SUBJECT */}
      {showAddSubjectModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-slate-900">Add New Course Subject</h3>
              <button onClick={() => setShowAddSubjectModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubjectSubmit} noValidate className="space-y-3 text-xs">
              {renderFormError('addSubject')}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Subject Code</label>
                  <input
                    type="text"
                    required
                    placeholder="3150715"
                    value={subjectForm.code}
                    onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Credits</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={subjectForm.credits}
                    onChange={(e) => setSubjectForm({ ...subjectForm, credits: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Subject Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Artificial Intelligence & Machine Learning"
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Short Code</label>
                  <input
                    type="text"
                    placeholder="AIML"
                    value={subjectForm.shortName}
                    onChange={(e) => setSubjectForm({ ...subjectForm, shortName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Classroom / Lab</label>
                  <input
                    type="text"
                    placeholder="Lab 402"
                    value={subjectForm.room}
                    onChange={(e) => setSubjectForm({ ...subjectForm, room: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Faculty Professor</label>
                <input
                  type="text"
                  placeholder="Prof. Rajesh Sharma"
                  value={subjectForm.faculty}
                  onChange={(e) => setSubjectForm({ ...subjectForm, faculty: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSubjectModal(false)}
                  className="px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xs"
                >
                  Create Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BROADCAST ANNOUNCEMENT */}
      {showAddAnnouncementModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-slate-900">Broadcast Campus Announcement</h3>
              <button onClick={() => setShowAddAnnouncementModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAnnouncementSubmit} noValidate className="space-y-3 text-xs">
              {renderFormError('announcement')}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Headline Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Winter 2026 Examination Forms"
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={announcementForm.category}
                    onChange={(e) => setAnnouncementForm({ ...announcementForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-700"
                  >
                    <option value="Academic">Academic</option>
                    <option value="Examination">Examination</option>
                    <option value="System">System</option>
                    <option value="Event">Event / Hackathon</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                  <select
                    value={announcementForm.priority}
                    onChange={(e) => setAnnouncementForm({ ...announcementForm, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-700"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">Urgent / High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notice Content</label>
                <textarea
                  rows="4"
                  required
                  placeholder="Detail the notice clearly for students and faculty..."
                  value={announcementForm.content}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 leading-relaxed"
                ></textarea>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddAnnouncementModal(false)}
                  className="px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xs"
                >
                  Publish Announcement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT TIMETABLE SLOT */}
      {isSlotModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden relative animate-in zoom-in-95">
            <div className="p-5 bg-gradient-to-r from-blue-900 to-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-300" />
                <h3 className="font-bold text-sm text-white">
                  {editingSlot ? 'Edit Timetable Lecture Slot' : 'Add New Timetable Lecture Slot'}
                </h3>
              </div>
              <button
                onClick={() => setIsSlotModalOpen(false)}
                className="p-1 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const check = validateScheduleSlotForm(slotForm);
                if (!check.valid) {
                  setFormError('slot', check.error);
                  return;
                }
                clearFormError('slot');
                if (editingSlot) {
                  updateScheduleSlot(editingSlot.id, check.sanitized);
                  setScheduleSuccessMsg(`Updated slot "${check.sanitized.subject}"! Synced to student & faculty dashboards.`);
                } else {
                  addScheduleSlot(check.sanitized);
                  setScheduleSuccessMsg(`New slot "${check.sanitized.subject}" added! Synced to student & faculty dashboards.`);
                }
                setTimeout(() => setScheduleSuccessMsg(''), 3000);
                setIsSlotModalOpen(false);
              }}
              className="p-6 space-y-4 text-xs"
            >
              {renderFormError('slot')}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Time Slot</label>
                <input
                  type="text"
                  value={slotForm.time}
                  onChange={(e) => setSlotForm(prev => ({ ...prev, time: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
                  placeholder="e.g. 09:30 AM - 10:30 AM"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Subject / Course</label>
                <select
                  value={slotForm.subject}
                  onChange={(e) => {
                    const selSub = subjects.find(s => s.name === e.target.value);
                    setSlotForm(prev => ({
                      ...prev,
                      subject: e.target.value,
                      code: selSub?.code || prev.code
                    }));
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.name}>
                      {s.shortName || s.name} ({s.code})
                    </option>
                  ))}
                  <option value="Placement & Aptitude Training">Placement & Aptitude Training</option>
                  <option value="Mini Project Lab / Viva">Mini Project Lab / Viva</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Subject Code</label>
                  <input
                    type="text"
                    value={slotForm.code}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, code: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
                    placeholder="e.g. 3150703"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Session Type</label>
                  <select
                    value={slotForm.type}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  >
                    <option value="Lecture">Lecture</option>
                    <option value="Lab Practical">Lab Practical</option>
                    <option value="Tutorial">Tutorial</option>
                    <option value="Seminar">Seminar</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Classroom / Lab</label>
                  <input
                    type="text"
                    value={slotForm.room}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, room: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
                    placeholder="e.g. Room 402 / Lab 3"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Status</label>
                  <select
                    value={slotForm.status}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, status: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  >
                    <option value="Upcoming">Upcoming</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Faculty In-Charge</label>
                <input
                  type="text"
                  value={slotForm.faculty}
                  onChange={(e) => setSlotForm(prev => ({ ...prev, faculty: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  placeholder="e.g. Prof. Rajesh Sharma"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSlotModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md transition-colors cursor-pointer"
                >
                  {editingSlot ? 'Save Changes' : 'Create Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ASSIGNMENT UPLOAD */}
      {isAssignmentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden relative animate-in zoom-in-95">
            <div className="p-5 bg-gradient-to-r from-indigo-950 to-violet-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-300" />
                <h3 className="font-bold text-sm text-white">
                  Publish Institutional Assignment
                </h3>
              </div>
              <button
                onClick={() => setIsAssignmentModalOpen(false)}
                className="p-1 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const check = validateAssignmentForm(assignmentForm);
                if (!check.valid) {
                  setFormError('assignment', check.error);
                  return;
                }
                clearFormError('assignment');
                addAssignment({
                  title: check.sanitized.title,
                  subject: assignmentForm.subject,
                  code: assignmentForm.code,
                  dueDate: assignmentForm.dueDate,
                  points: check.sanitized.points,
                  faculty: assignmentForm.faculty || 'Prof. Rajesh Sharma',
                  instructions: assignmentForm.instructions,
                  attachmentName: assignmentForm.attachmentName || 'assignment_problem_statement.pdf'
                });
                setAssignmentSuccessMsg(`Assignment "${check.sanitized.title}" published! Visible on all student portals.`);
                setTimeout(() => setAssignmentSuccessMsg(''), 3000);
                setIsAssignmentModalOpen(false);
              }}
              className="p-6 space-y-4 text-xs"
            >
              {renderFormError('assignment')}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Assignment Title</label>
                <input
                  type="text"
                  value={assignmentForm.title}
                  onChange={(e) => setAssignmentForm(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium"
                  placeholder="e.g. Unit 3: Dynamic Programming & Greedy Knapsack Implementation"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Course / Subject</label>
                  <select
                    value={assignmentForm.subject}
                    onChange={(e) => {
                      const selSub = subjects.find(s => s.name === e.target.value);
                      setAssignmentForm(prev => ({
                        ...prev,
                        subject: e.target.value,
                        code: selSub?.code || prev.code
                      }));
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  >
                    {subjects.map(s => (
                      <option key={s.id} value={s.name}>
                        {s.shortName || s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={assignmentForm.dueDate}
                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Total Marks / Points</label>
                  <input
                    type="number"
                    min="5"
                    max="100"
                    value={assignmentForm.points}
                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, points: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Attachment File Name</label>
                  <input
                    type="text"
                    value={assignmentForm.attachmentName}
                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, attachmentName: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
                    placeholder="e.g. ADA_Lab_Sheet_4.pdf"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Evaluation Guidelines</label>
                <textarea
                  rows={3}
                  value={assignmentForm.instructions}
                  onChange={(e) => setAssignmentForm(prev => ({ ...prev, instructions: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  placeholder="Write guidelines for student submissions..."
                />
              </div>

              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-300 text-[11px] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>Publishes in real time to all enrolled students and faculty members.</span>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAssignmentModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Publish Assignment</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Profile & Photo Modal */}
      <UserProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        onNavigate={setCurrentPath}
      />

        </div>
      </div>
    </div>
  );
};

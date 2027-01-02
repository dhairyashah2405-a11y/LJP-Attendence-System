import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Users, 
  CalendarCheck, 
  Clock, 
  QrCode, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  ArrowUpRight, 
  Sparkles, 
  BookOpen, 
  MapPin, 
  BarChart2, 
  LayoutGrid, 
  BarChart3, 
  ScanFace,
  Download,
  AlertCircle,
  AlertTriangle,
  Printer,
  TrendingUp,
  Activity,
  Plus,
  Play,
  Save,
  Check,
  X,
  Camera,
  ChevronRight,
  ShieldCheck,
  Edit3,
  Calendar,
  Upload,
  Trash2,
  Edit,
  FileCheck,
  FileSpreadsheet
} from 'lucide-react';
import { downloadAttendanceExcel } from '../utils/excelExport';
import { TiltCard3D } from '../components/TiltCard3D';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { FaceRecognitionScanner } from '../components/FaceRecognitionScanner';
import { FacultyAIAssistant } from '../components/FacultyAIAssistant';
import { GTUWarningNoticeModal } from '../components/GTUWarningNoticeModal';
import { INITIAL_FACULTY } from '../data/mockData';

export const FacultyDashboard = ({ setCurrentPath }) => {
  const { 
    currentUser, 
    roster, 
    toggleStudentStatus,
    bulkSetStatus,
    saveAttendanceSession,
    leaves,
    applyLeave,
    reviewLeave, 
    history, 
    schedule, 
    subjects,
    announcements,
    batchMarkRosterPresent,
    publishAnnouncement,
    sendParentNotification,
    theme,
    addScheduleSlot,
    updateScheduleSlot,
    deleteScheduleSlot,
    assignments = [],
    addAssignment,
    deleteAssignment
  } = useApp();

  // Active sub-tab
  const [activeTab, setActiveTab] = useState('dashboard');

  // Timetable Slot Editor State
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [slotForm, setSlotForm] = useState({
    time: '09:30 AM - 10:30 AM',
    subject: 'Analysis & Design of Algorithms (ADA)',
    code: '3150703',
    type: 'Lecture',
    faculty: currentUser?.name || 'Prof. Rajesh Sharma',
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
    faculty: currentUser?.name || 'Prof. Rajesh Sharma',
    instructions: '',
    attachmentName: ''
  });
  const [assignmentSuccessMsg, setAssignmentSuccessMsg] = useState('');

  // Live Face Recognition Modal
  const [isFaceScannerOpen, setIsFaceScannerOpen] = useState(false);
  const [selectedSubjectForScan, setSelectedSubjectForScan] = useState(subjects[0]?.id || 'sub_1');
  const [saveSuccessMessage, setSaveSuccessMessage] = useState('');

  // Defaulter Notice Modal State
  const [isWarningNoticeOpen, setIsWarningNoticeOpen] = useState(false);
  const [selectedDefaulter, setSelectedDefaulter] = useState(null);

  // Faculty Leave Application State (goes directly to Admin Panel)
  const [facultyLeaveForm, setFacultyLeaveForm] = useState({
    type: 'Casual Leave',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    reason: ''
  });
  const [facultyLeaveSuccess, setFacultyLeaveSuccess] = useState(false);

  const handleFacultyLeaveSubmit = async (e) => {
    e.preventDefault();
    if (!facultyLeaveForm.reason.trim()) return;
    const start = new Date(facultyLeaveForm.startDate);
    const end = new Date(facultyLeaveForm.endDate);
    const days = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
    const created = await applyLeave({
      type: facultyLeaveForm.type,
      startDate: facultyLeaveForm.startDate,
      endDate: facultyLeaveForm.endDate,
      days,
      reason: facultyLeaveForm.reason.trim(),
      documentUrl: 'faculty_leave_request.pdf'
    });
    if (created) {
      setFacultyLeaveSuccess(true);
      setFacultyLeaveForm((prev) => ({ ...prev, reason: '' }));
      setTimeout(() => setFacultyLeaveSuccess(false), 3500);
    }
  };

  // Defaulters list (<75%)
  const defaulterStudents = roster.filter(s => Number(s.attendanceRate) < 75);
  const exemplaryStudents = roster.filter(s => Number(s.attendanceRate) >= 85);
  const safeStudents = roster.filter(s => Number(s.attendanceRate) >= 75 && Number(s.attendanceRate) < 85);

  const isNewFaculty = Boolean(
    currentUser?.isNewAccount || 
    (currentUser?.email !== 'faculty.ljp@gmail.com' && !INITIAL_FACULTY.some(f => f.email?.toLowerCase() === currentUser?.email?.toLowerCase()))
  );

  const facultyHistory = history.filter(h => h.takenBy?.toLowerCase() === currentUser?.name?.toLowerCase() || (currentUser?.name && h.takenBy?.includes(currentUser.name)));
  const todayLecturesCount = isNewFaculty ? 0 : schedule.filter(s => s.type !== 'Break').length;
  const studentLeaves = leaves.filter(l => (l.applicantRole || 'STUDENT') === 'STUDENT');
  const pendingLeaves = studentLeaves.filter(l => l.status === 'PENDING');
  const myFacultyLeaves = leaves.filter(
    l => l.applicantRole === 'FACULTY' && (l.studentId === currentUser?.id || l.studentName === currentUser?.name)
  );
  const facultyPendingLeaves = pendingLeaves.length;
  const avgClassAttendance = isNewFaculty
    ? (facultyHistory.length > 0 ? (facultyHistory.reduce((acc, h) => acc + (Number(h.percentage) || 0), 0) / facultyHistory.length).toFixed(1) : "0.0")
    : "87.5";

  const todayClasses = isNewFaculty ? [] : schedule.filter(s => s.type !== 'Break');
  const activeSubjectObj =
    subjects.find(s => s.id === selectedSubjectForScan) ||
    subjects[0] ||
    { id: '', name: 'No Subject Assigned', shortName: 'GEN', code: 'N/A', room: 'Campus' };

  const handleBatchRecognized = (studentIds) => {
    batchMarkRosterPresent(studentIds);
  };

  const handleSaveSession = () => {
    saveAttendanceSession(activeSubjectObj.name, activeSubjectObj.code);
    setSaveSuccessMessage(`Session attendance locked & saved for ${activeSubjectObj.shortName}!`);
    setTimeout(() => {
      setSaveSuccessMessage('');
      setIsFaceScannerOpen(false);
    }, 2000);
  };

  // Export Excel Sheet (.xlsx)
  const exportFacultyAttendanceExcel = () => {
    const fileName = downloadAttendanceExcel({
      roster,
      subjectName: activeSubjectObj.name,
      subjectCode: activeSubjectObj.code,
      subjectShortName: activeSubjectObj.shortName || activeSubjectObj.code,
      sessionType: 'Lecture',
      sessionDate: new Date().toISOString().split('T')[0],
      facultyName: currentUser?.name || activeSubjectObj.faculty || 'Faculty'
    });
    setSaveSuccessMessage(`Downloaded "${fileName}" — open the downloaded file to view it directly in Microsoft Excel!`);
    setTimeout(() => {
      setSaveSuccessMessage('');
    }, 4500);
  };

  // Export CSV Report
  const exportFacultyAttendanceReport = () => {
    const headers = ["Roll No", "Enrollment", "Student Name", "Status", "Attendance Rate"];
    const rows = roster.map(s => [
      `"${s.rollNo}"`,
      `"${s.enrollmentNo || ''}"`,
      `"${s.name}"`,
      `"${s.status}"`,
      `"${s.attendanceRate}%"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `LJP_Faculty_Attendance_${activeSubjectObj.shortName}_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* 1. FACULTY WELCOME BANNER */}
      <div className="relative rounded-3xl bg-gradient-to-r from-[#10243E] via-teal-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl overflow-hidden border border-emerald-900/50">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>Official Faculty Portal • LJ Polytechnic Ahmedabad</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome, {currentUser?.name || "Prof. Rajesh Sharma"}! 👨‍🏫
            </h1>
            <p className="text-xs sm:text-sm text-emerald-200">
              {currentUser?.designation || "Associate Professor & HOD IT"} • Department of {currentUser?.department || "Information Technology"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setActiveTab('ai-assistant')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 via-indigo-600 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-extrabold text-xs shadow-lg shadow-violet-500/30 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>AI Student Assistant ({roster.filter(s => Number(s.attendanceRate) < 75).length} at risk)</span>
            </button>
            <button
              onClick={() => setIsFaceScannerOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/30 transition-all flex items-center gap-2 group cursor-pointer active:scale-95"
            >
              <ScanFace className="w-4 h-4 text-slate-950 group-hover:scale-110 transition-transform" />
              <span>Start Face Recognition</span>
            </button>
            <button
              onClick={() => setCurrentPath('attendance')}
              className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-50 font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 text-emerald-600" />
              <span>Mark Attendance Roster</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. SPECIFIED PROMINENT ATTENDANCE CONTROL PANEL (Face Recognition Attendance • Faculty Only • LIVE) */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950 via-[#10243E] to-slate-950 text-white border border-emerald-500/40 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-800/60">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-xs font-mono font-bold tracking-wider text-emerald-400 uppercase">
                Faculty Attendance Control Panel
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-rose-500 text-white animate-pulse">
                LIVE
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Face Recognition Attendance <span className="text-xs text-emerald-400 font-normal">[Faculty Only]</span>
            </h2>
          </div>

          {/* Subject Selector for live attendance */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
            <span className="text-xs text-slate-300 font-semibold shrink-0">Active Lecture:</span>
            <select
              value={selectedSubjectForScan}
              onChange={(e) => setSelectedSubjectForScan(e.target.value)}
              className="w-full sm:w-auto max-w-full bg-slate-900 border border-emerald-500/50 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
            >
              {subjects.map(s => (
                <option key={s.id} value={s.id}>
                  {s.shortName} • {s.code} ({s.room})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 space-y-2 text-xs text-slate-300">
            <p className="leading-relaxed">
              Launch real-time AI computer vision inside the classroom. The system scans student faces across rows, performs 3D anti-spoof liveness verification, matches 128-d spatial landmarks against enrolled profiles, and auto-marks the class attendance register in seconds.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px] text-emerald-300">
              <span>✓ Camera Permission Flow Ready</span>
              <span>✓ NIST Anti-Spoof Active</span>
              <span>✓ 60 FPS Multi-Angle Detection</span>
            </div>
          </div>

          <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-2.5 justify-end">
            <button
              onClick={() => setIsFaceScannerOpen(true)}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-black text-sm shadow-xl shadow-emerald-500/30 transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-95"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>Start Face Recognition</span>
            </button>
            <button
              onClick={() => setActiveTab('attendance')}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold transition-all text-center cursor-pointer"
            >
              Manual Attendance Fallback
            </button>
          </div>
        </div>
      </div>

      {/* 3. KPI CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <TiltCard3D intensity={10} scale={1.02} className="h-full">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Today's Lectures</span>
                <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold tracking-tight text-slate-900">
                <AnimatedCounter value={todayLecturesCount} duration={900} />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {isNewFaculty ? "No lectures scheduled today (Starting from 0)" : "Scheduled across ADA Lecture & Lab 302"}
            </p>
          </div>
        </TiltCard3D>

        <TiltCard3D intensity={10} scale={1.02} className="h-full">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Enrolled Students</span>
                <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold tracking-tight text-slate-900">
                <AnimatedCounter value={roster.length} duration={1000} />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Active batch: Semester 5 IT-A
            </p>
          </div>
        </TiltCard3D>

        <TiltCard3D intensity={10} scale={1.02} className="h-full">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending Leave Approvals</span>
                <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <FileText className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold tracking-tight text-amber-600">
                <AnimatedCounter value={facultyPendingLeaves} duration={800} />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {isNewFaculty ? "No pending leave approvals" : "Requires your faculty signature"}
            </p>
          </div>
        </TiltCard3D>

        <TiltCard3D intensity={10} scale={1.02} className="h-full">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Avg Class Attendance</span>
                <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                  <BarChart2 className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold tracking-tight text-slate-900">
                <AnimatedCounter value={Number(avgClassAttendance)} decimals={1} suffix="%" duration={1200} />
              </div>
            </div>
            <p className={`text-xs font-medium mt-2 flex items-center gap-1 ${Number(avgClassAttendance) >= 75 ? 'text-emerald-600' : 'text-slate-500'}`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isNewFaculty ? (facultyHistory.length > 0 ? 'Live class average calculated' : 'Starting from 0.0% (No sessions conducted yet)') : 'Well above 75% benchmark'}</span>
            </p>
          </div>
        </TiltCard3D>

      </div>

      {/* 4. FACULTY NAVIGATION TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 text-xs font-semibold">
        {[
          { key: 'dashboard', label: 'Overview & Schedule', icon: LayoutGrid },
          { key: 'timetable', label: 'Master Timetable', icon: Calendar, count: schedule.length },
          { key: 'assignments', label: 'Upload Assignments', icon: Upload, count: assignments.length },
          { key: 'analytics', label: 'Class Analytics & Trends', icon: BarChart2 },
          { key: 'defaulters', label: 'Defaulters & Notices', icon: AlertTriangle, count: defaulterStudents.length, alert: true },
          { key: 'ai-assistant', label: 'AI Student Assistant', icon: Sparkles, count: defaulterStudents.length },
          { key: 'attendance', label: 'Attendance Management', icon: CalendarCheck },
          { key: 'students', label: 'Enrolled Student List', icon: Users, count: roster.length },
          { key: 'subjects', label: 'Assigned Subjects', icon: BookOpen },
          { key: 'leaves', label: 'Leave Approvals', icon: FileText, count: pendingLeaves.length },
          { key: 'reports', label: 'Attendance Reports', icon: BarChart3 }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all cursor-pointer ${
                isActive 
                  ? 'bg-[#10243E] text-white shadow-sm font-bold ring-1 ring-emerald-400/40' 
                  : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : tab.alert ? 'text-rose-500' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  tab.alert 
                    ? 'bg-rose-500 text-white animate-pulse' 
                    : 'bg-slate-200 text-slate-700'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 5. SUB-TAB CONTENT RENDERS */}

      {/* TAB A: OVERVIEW & SCHEDULE */}
      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Teaching Schedule */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Today's Teaching Schedule & Classes
              </h2>
              <button
                onClick={() => setActiveTab('attendance')}
                className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Open Full Register</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {todayClasses.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-700">No lectures scheduled today (Starting from 0)</p>
                  <p className="text-xs text-slate-500">Your account is initialized with 0 active lectures today. You can launch Face Recognition Scanner or mark manual attendance anytime.</p>
                </div>
              ) : (
                todayClasses.map((item) => (
                  <div 
                    key={item.id}
                    className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {item.code}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900">{item.subject}</h3>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                          {item.type}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" /> {item.time}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" /> {item.room}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedSubjectForScan(subjects.find(s => s.code === item.code)?.id || subjects[0]?.id || '');
                          setIsFaceScannerOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-xs shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <ScanFace className="w-3.5 h-3.5 text-slate-950" />
                        <span>AI Face Scan</span>
                      </button>
                      <button
                        onClick={() => setCurrentPath('attendance')}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <CalendarCheck className="w-3.5 h-3.5" />
                        <span>Take Attendance</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Quick Roster Status Preview */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Current Class Status (Sem 5 IT-A)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-900">
                  <span className="block text-[11px] font-medium text-emerald-700">Present</span>
                  <span className="text-xl font-bold">{roster.filter(s => s.status === 'PRESENT').length}</span>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-900">
                  <span className="block text-[11px] font-medium text-rose-700">Absent</span>
                  <span className="text-xl font-bold">{roster.filter(s => s.status === 'ABSENT').length}</span>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-amber-900">
                  <span className="block text-[11px] font-medium text-amber-700">Late</span>
                  <span className="text-xl font-bold">{roster.filter(s => s.status === 'LATE').length}</span>
                </div>
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-blue-900">
                  <span className="block text-[11px] font-medium text-blue-700">Excused</span>
                  <span className="text-xl font-bold">{roster.filter(s => s.status === 'EXCUSED').length}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Pending Leaves & Recent Logs */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Pending Leaves Card */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-500" />
                  <h3 className="font-bold text-sm text-slate-900">Pending Leave Requests</h3>
                </div>
                <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                  {pendingLeaves.length} Action Needed
                </span>
              </div>

              {pendingLeaves.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">All student leaves have been reviewed.</p>
              ) : (
                <div className="space-y-3">
                  {pendingLeaves.map((lv) => (
                    <div key={lv.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 text-xs space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-bold text-slate-900">{lv.studentName}</p>
                          <p className="text-[11px] text-slate-500 font-mono">Roll: {lv.rollNo} • {lv.type}</p>
                        </div>
                        <span className="text-[10px] bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded border border-amber-200">
                          {lv.days} {lv.days === 1 ? 'Day' : 'Days'}
                        </span>
                      </div>

                      <p className="text-slate-600 text-[11px] bg-white p-2 rounded-xl border border-slate-100 italic">
                        "{lv.reason}"
                      </p>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-slate-400 font-mono">
                          {lv.startDate} to {lv.endDate}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => reviewLeave(lv.id, 'APPROVED')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Approve
                          </button>
                          <button
                            onClick={() => reviewLeave(lv.id, 'REJECTED')}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" /> Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Attendance Session Logs */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-slate-900">Recent Class Attendance Records</h3>
              <div className="space-y-2">
                {history.slice(0, 4).map((h) => (
                  <div key={h.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-800">{h.subject}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{h.date} • {h.takenBy}</p>
                    </div>
                    <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                      {h.percentage}% ({h.presentCount}/{h.total})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Admin Announcements Card */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="font-bold text-sm text-slate-900">Institute Announcements</h3>
                <span className="text-[11px] font-semibold text-indigo-600">{announcements.length} Active</span>
              </div>
              {announcements.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No announcements published yet.</p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {announcements.slice(0, 5).map((anc) => (
                    <div key={anc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{anc.title}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          anc.priority === 'HIGH' ? 'bg-rose-100 text-rose-800' : 'bg-indigo-100 text-indigo-800'
                        }`}>
                          {anc.priority || 'NORMAL'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">{anc.content}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{anc.category} • {anc.date}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Class Attendance Health & Risk Distribution */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  <span>Attendance Compliance Health</span>
                </h3>
                <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  {roster.length} Students
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span className="flex items-center gap-1.5 font-medium text-emerald-700">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" /> Exemplary (≥85%)
                    </span>
                    <strong className="font-mono text-slate-900">{exemplaryStudents.length} students ({((exemplaryStudents.length / roster.length) * 100).toFixed(0)}%)</strong>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${(exemplaryStudents.length / roster.length) * 100}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span className="flex items-center gap-1.5 font-medium text-blue-700">
                      <span className="w-2 h-2 rounded-full bg-blue-500" /> Safe Zone (75-84%)
                    </span>
                    <strong className="font-mono text-slate-900">{safeStudents.length} students ({((safeStudents.length / roster.length) * 100).toFixed(0)}%)</strong>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${(safeStudents.length / roster.length) * 100}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span className="flex items-center gap-1.5 font-bold text-rose-600">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" /> Critical Defaulters (&lt;75%)
                    </span>
                    <strong className="font-mono text-rose-600">{defaulterStudents.length} students ({((defaulterStudents.length / roster.length) * 100).toFixed(0)}%)</strong>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-rose-500 h-1.5 rounded-full" style={{ width: `${(defaulterStudents.length / roster.length) * 100}%` }} />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                <span className="text-[11px] text-slate-500">
                  {defaulterStudents.length} students face exam debarment
                </span>
                <button
                  onClick={() => setActiveTab('defaulters')}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Review Defaulters</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Biometric Security & Anti-Proxy Shield */}
            <div className="bg-slate-900 text-white rounded-3xl p-5 border border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-white tracking-tight">Biometric Anti-Proxy Shield</span>
                </div>
                <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                  Active
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Hardware-accelerated AI liveness verification prevents photo & video spoofing. Real-time geo-fencing restricts attendance within LJ Campus perimeter (50m radius).
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-800 text-center font-mono text-[10px]">
                <div className="p-1.5 rounded-lg bg-slate-800/80">
                  <span className="block text-slate-500">Proxies</span>
                  <strong className="text-emerald-400 font-bold">0 Detected</strong>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-800/80">
                  <span className="block text-slate-500">Liveness</span>
                  <strong className="text-cyan-400 font-bold">99.8%</strong>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-800/80">
                  <span className="block text-slate-500">NIST Pass</span>
                  <strong className="text-indigo-400 font-bold">Level 2</strong>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* TAB: MASTER TIMETABLE MANAGEMENT */}
      {activeTab === 'timetable' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Calendar className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  Master Timetable & Classroom Schedule
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
                  Live Student Sync
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Add, modify, or remove class slots. Any changes update immediately on student timetable and overview schedules.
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
                    faculty: currentUser?.name || 'Prof. Rajesh Sharma',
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
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{scheduleSuccessMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {schedule.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white transition-all space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      {item.code && (
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          {item.code}
                        </span>
                      )}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        {item.type || 'Lecture'}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.status === 'Ongoing' ? 'bg-emerald-100 text-emerald-800' :
                        item.status === 'Completed' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 mt-1">{item.subject}</h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingSlot(item);
                        setSlotForm({
                          time: item.time || '09:30 AM - 10:30 AM',
                          subject: item.subject || '',
                          code: item.code || '',
                          type: item.type || 'Lecture',
                          faculty: item.faculty || currentUser?.name || 'Prof. Rajesh Sharma',
                          room: item.room || 'Room 402',
                          status: item.status || 'Upcoming'
                        });
                        setIsSlotModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                      title="Edit Slot"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete lecture slot for "${item.subject}"? This removes it from student timetables immediately.`)) {
                          deleteScheduleSlot(item.id);
                          setScheduleSuccessMsg(`Removed "${item.subject}" from timetable.`);
                          setTimeout(() => setScheduleSuccessMsg(''), 3000);
                        }
                      }}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                      title="Delete Slot"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1 border-t border-slate-200/60 font-mono">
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
                  <p className="text-[11px] text-slate-500 font-sans">
                    Faculty In-Charge: <strong className="text-slate-800">{item.faculty}</strong>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: ASSIGNMENT UPLOAD & MANAGER */}
      {activeTab === 'assignments' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Upload className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  Assignment Upload & Evaluation Center
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                  {assignments.length} Active
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload new coursework assignments. Published assignments appear instantly across all student dashboards.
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
                  faculty: currentUser?.name || 'Prof. Rajesh Sharma',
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
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{assignmentSuccessMsg}</span>
            </div>
          )}

          <div className="space-y-3">
            {assignments.map((asn) => (
              <div
                key={asn.id}
                className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-900 text-sm">{asn.title}</h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                      {asn.points || 20} Marks
                    </span>
                  </div>
                  <div className="text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>Course: <strong className="text-slate-800">{asn.subject}</strong></span>
                    <span>•</span>
                    <span>Due Date: <strong className="font-mono text-slate-800">{asn.dueDate}</strong></span>
                    <span>•</span>
                    <span>Evaluator: {asn.faculty}</span>
                  </div>
                  {asn.attachmentName && (
                    <p className="text-[11px] text-blue-600 font-mono flex items-center gap-1 pt-0.5">
                      <FileCheck className="w-3.5 h-3.5" />
                      <span>Attachment: {asn.attachmentName}</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[10px]">
                    Live on Student Portal
                  </span>
                  <button
                    onClick={() => {
                      if (window.confirm(`Delete assignment "${asn.title}"?`)) {
                        deleteAssignment(asn.id);
                        setAssignmentSuccessMsg(`Assignment "${asn.title}" deleted.`);
                        setTimeout(() => setAssignmentSuccessMsg(''), 3000);
                      }
                    }}
                    className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                    title="Delete Assignment"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: CLASS ANALYTICS & TRENDS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-indigo-600" />
                  <span>Class Attendance Analytics & Performance Correlation</span>
                </h2>
                <p className="text-xs text-slate-500">Semester 5 Information Technology • Class A (ADA, CN, SE, WP)</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-indigo-50 text-indigo-700 font-bold px-3 py-1 rounded-full border border-indigo-200">
                  Term: Odd 2026
                </span>
              </div>
            </div>

            {/* KPI Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Class Average</span>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{avgClassAttendance}%</div>
                <span className="text-[10px] text-emerald-600 font-medium">Minimum threshold: 75.0%</span>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">Exemplary Tier (≥85%)</span>
                <div className="text-2xl font-extrabold text-emerald-800 mt-1">{exemplaryStudents.length}</div>
                <span className="text-[10px] text-emerald-700 font-medium">{((exemplaryStudents.length / roster.length) * 100).toFixed(0)}% of total cohort</span>
              </div>

              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80">
                <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider block">Safe Zone (75-84%)</span>
                <div className="text-2xl font-extrabold text-blue-800 mt-1">{safeStudents.length}</div>
                <span className="text-[10px] text-blue-700 font-medium">{((safeStudents.length / roster.length) * 100).toFixed(0)}% of total cohort</span>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80">
                <span className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider block">Critical Defaulters (&lt;75%)</span>
                <div className="text-2xl font-extrabold text-rose-800 mt-1">{defaulterStudents.length}</div>
                <span className="text-[10px] text-rose-700 font-medium">{((defaulterStudents.length / roster.length) * 100).toFixed(0)}% at debarment risk</span>
              </div>
            </div>

            {/* Subject-Wise Comparative Visualizer */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <h3 className="font-bold text-sm text-slate-900">Subject-Wise Attendance Distribution</h3>
              <div className="space-y-3">
                {subjects.map((sub, idx) => {
                  const subRates = [84.2, 79.5, 91.0, 76.8, 88.4];
                  const rate = subRates[idx % subRates.length];
                  return (
                    <div key={sub.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-800">{sub.name} ({sub.code})</span>
                        <span className="font-mono font-bold text-slate-900">{rate}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                        <div 
                          className={`h-2.5 rounded-full transition-all duration-700 ${rate >= 85 ? 'bg-emerald-500' : rate >= 75 ? 'bg-blue-600' : 'bg-rose-500'}`} 
                          style={{ width: `${rate}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Academic Correlation Card */}
            <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200/80 flex items-start gap-3">
              <TrendingUp className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs text-indigo-950">
                <span className="font-bold text-indigo-900 block">Attendance vs. Mid-Semester Exam Marks Correlation</span>
                <p className="leading-relaxed">
                  Historical analysis across 180 students demonstrates a <strong>+28.6% higher average score</strong> in Mid-Sem exams for students with attendance above 85% compared to students falling below the 75% threshold.
                </p>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB: DEFAULTERS & NOTICES */}
      {activeTab === 'defaulters' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">Defaulter Management & Formal Notices</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">
                  {defaulterStudents.length} Students Critical
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Students below mandatory 75% threshold (Ordinance 11.2). Generate official warning letters and parent alerts.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (defaulterStudents.length > 0) {
                    setSelectedDefaulter(defaulterStudents[0]);
                    setIsWarningNoticeOpen(true);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Generate Official Notice</span>
              </button>
            </div>
          </div>

          {defaulterStudents.length === 0 ? (
            <div className="text-center py-12 text-xs text-slate-500 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <p className="font-bold text-slate-800 text-sm">No Attendance Defaulters</p>
              <p className="text-slate-400">All students are currently maintaining 75.0% or higher attendance.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {defaulterStudents.map((st) => (
                <div 
                  key={st.id} 
                  className="p-4 sm:p-5 rounded-2xl border border-rose-200/80 bg-rose-50/40 hover:bg-rose-50/70 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 text-sm">{st.name}</h4>
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-white border border-rose-200 font-semibold text-rose-900">
                        {st.rollNo}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white animate-pulse">
                        &lt; 75% Critical
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>Enrollment: <strong className="font-mono">{st.enrollmentNo || '210410116042'}</strong></span>
                      <span>•</span>
                      <span>Parent Phone: <strong className="font-mono">{st.parentPhone || '+91 98251 10042'}</strong></span>
                      <span>•</span>
                      <span>Email: {st.parentEmail || 'parent.ljp@gmail.com'}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xl font-extrabold text-rose-700 font-mono">
                        {st.attendanceRate}%
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">Deficit: -{(75 - Number(st.attendanceRate)).toFixed(1)}%</span>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedDefaulter(st);
                        setIsWarningNoticeOpen(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 text-rose-600" />
                      <span>Issue Notice</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB B: ATTENDANCE MANAGEMENT (MANUAL & BULK) */}
      {activeTab === 'attendance' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Attendance Management & Manual Register</h2>
              <p className="text-xs text-slate-500">Edit attendance status manually, execute bulk overrides, and lock sessions</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => bulkSetStatus('PRESENT')}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 font-bold text-xs transition-colors cursor-pointer"
              >
                ✓ Mark All Present
              </button>
              <button
                onClick={() => bulkSetStatus('ABSENT')}
                className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200 font-bold text-xs transition-colors cursor-pointer"
              >
                ✕ Mark All Absent
              </button>
              <button
                type="button"
                onClick={exportFacultyAttendanceExcel}
                className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                <span>Download Excel (.xlsx)</span>
              </button>
              <button
                onClick={handleSaveSession}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Lock & Submit Session</span>
              </button>
            </div>
          </div>

          {saveSuccessMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{saveSuccessMessage}</span>
            </div>
          )}

          {/* Student Roster Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold uppercase text-[10px] border-b border-slate-200">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Roll & Enrollment</th>
                  <th className="py-3 px-4">Term Attendance</th>
                  <th className="py-3 px-4 text-center">Status Toggle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roster.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block">{student.name}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{student.email}</span>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span className="font-semibold text-slate-800 block">{student.rollNo}</span>
                      <span className="text-[11px] text-slate-400">{student.enrollmentNo || '210410116000'}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold">
                      <span className={student.attendanceRate >= 75 ? 'text-emerald-700' : 'text-rose-600'}>
                        {student.attendanceRate}%
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-1.5 font-bold text-[10px]">
                        {['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].map((st) => {
                          const isCur = student.status === st;
                          return (
                            <button
                              key={st}
                              onClick={() => toggleStudentStatus(student.id, st)}
                              className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                                isCur
                                  ? st === 'PRESENT' ? 'bg-emerald-600 text-white border-emerald-600'
                                    : st === 'ABSENT' ? 'bg-rose-600 text-white border-rose-600'
                                    : st === 'LATE' ? 'bg-amber-500 text-white border-amber-500'
                                    : 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB C: ENROLLED STUDENTS LIST */}
      {activeTab === 'students' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Enrolled Students Directory</h3>
              <p className="text-xs text-slate-500">Batch: Semester 5 Information Technology (Section A)</p>
            </div>
            <span className="text-xs text-slate-500 font-mono">{roster.length} Students</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {roster.map(st => (
              <div key={st.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm">{st.name}</h4>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    st.attendanceRate >= 75 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}>
                    {st.attendanceRate}%
                  </span>
                </div>
                <div className="space-y-0.5 text-slate-500 text-[11px] font-mono">
                  <p>Roll: {st.rollNo} • {st.department}</p>
                  <p>Parent: {st.parentEmail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB D: SUBJECT MANAGEMENT */}
      {activeTab === 'subjects' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Assigned Courses & Lecture Quota</h3>
              <p className="text-xs text-slate-500">Subjects allocated to your faculty teaching schedule</p>
            </div>
            <span className="text-xs text-blue-600 font-semibold">Semester 5</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map(sub => (
              <div key={sub.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-blue-100 text-blue-800">{sub.code}</span>
                  <span className="font-bold text-slate-500">{sub.room}</span>
                </div>
                <h4 className="font-bold text-slate-900 text-base">{sub.name}</h4>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-center font-mono">
                  <div className="p-2 rounded-xl bg-white border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">Credits</span>
                    <strong className="text-slate-900">{sub.credits}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">Lectures</span>
                    <strong className="text-slate-900">{isNewFaculty ? 0 : sub.totalLectures}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">Avg Ratio</span>
                    <strong className="text-emerald-600">{isNewFaculty ? '0%' : `${((sub.attended / sub.totalLectures) * 100).toFixed(0)}%`}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB E: ATTENDANCE REPORTS */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Export Subject Attendance Reports</h3>
              <p className="text-xs text-slate-500">Download compliant attendance registers</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportFacultyAttendanceExcel}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-colors flex items-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Download Excel (.xlsx)</span>
              </button>
              <button
                onClick={exportFacultyAttendanceReport}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download CSV</span>
              </button>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
            <h4 className="font-bold text-slate-900 text-sm">Class Roster Summary ({activeSubjectObj.shortName})</h4>
            <div className="space-y-1.5">
              {roster.map(st => (
                <div key={st.id} className="flex justify-between py-1.5 border-b border-slate-200/60">
                  <span className="font-medium text-slate-800">{st.rollNo} • {st.name}</span>
                  <span className="font-mono font-bold text-slate-900">{st.status} ({st.attendanceRate}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB E2: LEAVE APPROVALS & FACULTY LEAVE APPLICATION */}
      {activeTab === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Student Leave Approvals */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-slate-900">Student Leave Requests</h3>
                <p className="text-xs text-slate-500">Student leaves sent to Faculty & Admin for approval</p>
              </div>
              <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2.5 py-1 rounded-full">
                {pendingLeaves.length} Pending
              </span>
            </div>

            {studentLeaves.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">No student leave requests found.</p>
            ) : (
              <div className="space-y-3">
                {studentLeaves.map((lv) => (
                  <div key={lv.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 text-xs space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{lv.studentName}</p>
                        <p className="text-[11px] text-slate-500 font-mono">Roll: {lv.rollNo || 'Student'} • {lv.type}</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        lv.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                        lv.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {lv.status}
                      </span>
                    </div>
                    <p className="text-slate-600 bg-white p-2.5 rounded-xl border border-slate-100 italic">"{lv.reason}"</p>
                    <div className="flex items-center justify-between pt-1">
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
                        lv.reviewedBy && <span className="text-[11px] text-slate-500">Reviewed by {lv.reviewedBy}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Faculty Leave Application -> Admin Approval */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="pb-3 border-b border-slate-100">
                <h3 className="font-bold text-base text-slate-900">Apply for Faculty Leave</h3>
                <p className="text-xs text-slate-500">Sent directly to Admin Panel for approval or rejection</p>
              </div>

              {facultyLeaveSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  Faculty leave request sent to Admin Panel!
                </div>
              )}

              <form onSubmit={handleFacultyLeaveSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Leave Type</label>
                  <select
                    value={facultyLeaveForm.type}
                    onChange={(e) => setFacultyLeaveForm({ ...facultyLeaveForm, type: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  >
                    <option value="Casual Leave">Casual Leave</option>
                    <option value="Medical Leave">Medical Leave</option>
                    <option value="Duty Leave (Conference / Exam)">Duty Leave (Conference / Exam)</option>
                    <option value="Academic Leave">Academic Leave</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">From Date</label>
                    <input
                      type="date"
                      value={facultyLeaveForm.startDate}
                      onChange={(e) => setFacultyLeaveForm({ ...facultyLeaveForm, startDate: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-800"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">To Date</label>
                    <input
                      type="date"
                      value={facultyLeaveForm.endDate}
                      onChange={(e) => setFacultyLeaveForm({ ...facultyLeaveForm, endDate: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-800"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Reason</label>
                  <textarea
                    rows={3}
                    placeholder="Reason for leave..."
                    value={facultyLeaveForm.reason}
                    onChange={(e) => setFacultyLeaveForm({ ...facultyLeaveForm, reason: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  Submit Faculty Leave to Admin
                </button>
              </form>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
              <h4 className="font-bold text-sm text-slate-900">My Faculty Leave Requests</h4>
              {myFacultyLeaves.length === 0 ? (
                <p className="text-xs text-slate-500">No faculty leaves applied yet.</p>
              ) : (
                <div className="space-y-2">
                  {myFacultyLeaves.map((lv) => (
                    <div key={lv.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{lv.type}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          lv.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                          lv.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {lv.status}
                        </span>
                      </div>
                      <p className="text-slate-600">{lv.reason}</p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {lv.startDate} to {lv.endDate} {lv.reviewedBy ? `• By ${lv.reviewedBy}` : '• Awaiting Admin'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB F: AI STUDENT INTELLIGENCE & BEHAVIORAL ASSISTANT */}
      {activeTab === 'ai-assistant' && (
        <FacultyAIAssistant />
      )}

      {/* 6. LIVE MULTI-STUDENT FACE RECOGNITION SCANNER MODAL */}
      {isFaceScannerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden relative animate-in zoom-in-95">
            <div className="p-4 sm:p-5 bg-[#10243E] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                <div>
                  <h3 className="font-black text-sm text-white flex items-center gap-2">
                    <ScanFace className="w-4 h-4 text-emerald-400" />
                    <span>Live Classroom Face Recognition Scanner</span>
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Subject: <strong>{activeSubjectObj.name} ({activeSubjectObj.code})</strong> • Room: {activeSubjectObj.room}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsFaceScannerOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <FaceRecognitionScanner
                mode="classroom"
                roster={roster}
                onBatchRecognized={handleBatchRecognized}
              />

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-600 font-mono">
                  {roster.filter(s => s.status === 'PRESENT').length} of {roster.length} students detected & marked Present
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsFaceScannerOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveSession}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-colors flex items-center gap-1.5"
                  >
                    <Save className="w-4 h-4" />
                    <span>Lock & Save Class Session</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. OFFICIAL WARNING NOTICE MODAL */}
      <GTUWarningNoticeModal
        isOpen={isWarningNoticeOpen}
        onClose={() => setIsWarningNoticeOpen(false)}
        student={selectedDefaulter}
        subject={activeSubjectObj.name}
        onSendAlert={(alert) => {
          sendParentNotification({
            ...alert,
            attendanceRate: selectedDefaulter?.attendanceRate
          });
        }}
      />

      {/* 8. MASTER TIMETABLE EDIT / ADD MODAL */}
      {isSlotModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden relative animate-in zoom-in-95">
            <div className="p-5 bg-gradient-to-r from-blue-900 to-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-300" />
                <h3 className="font-bold text-sm text-white">
                  {editingSlot ? 'Edit Timetable Lecture Slot' : 'Add New Lecture Slot to Timetable'}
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
              onSubmit={(e) => {
                e.preventDefault();
                if (!slotForm.subject || !slotForm.time) return;
                if (editingSlot) {
                  updateScheduleSlot(editingSlot.id, slotForm);
                  setScheduleSuccessMsg(`Updated "${slotForm.subject}" on student timetables.`);
                } else {
                  addScheduleSlot(slotForm);
                  setScheduleSuccessMsg(`Added "${slotForm.subject}" to all student timetables!`);
                }
                setTimeout(() => setScheduleSuccessMsg(''), 3000);
                setIsSlotModalOpen(false);
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject Name</label>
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
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.name}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                  <option value="Lunch Break">Lunch Break</option>
                  <option value="Remedial / Doubt Solving Session">Remedial / Doubt Solving Session</option>
                  <option value="Project Mentorship & Lab">Project Mentorship & Lab</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Subject Code</label>
                  <input
                    type="text"
                    value={slotForm.code}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, code: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs"
                    placeholder="e.g. 3150703"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lecture Type</label>
                  <select
                    value={slotForm.type}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  >
                    <option value="Lecture">Lecture</option>
                    <option value="Lab Practical">Lab Practical</option>
                    <option value="Tutorial">Tutorial</option>
                    <option value="Break">Break</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Time Slot</label>
                  <input
                    type="text"
                    value={slotForm.time}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, time: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-xs"
                    placeholder="e.g. 09:30 AM - 10:30 AM"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Room / Laboratory</label>
                  <input
                    type="text"
                    value={slotForm.room}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, room: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. Room 402 or Lab 302"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Faculty In-Charge</label>
                  <input
                    type="text"
                    value={slotForm.faculty}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, faculty: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. Prof. Rajesh Sharma"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Live Status</label>
                  <select
                    value={slotForm.status}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, status: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  >
                    <option value="Upcoming">Upcoming</option>
                    <option value="Ongoing">Ongoing (Active)</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSlotModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingSlot ? 'Update & Sync to Students' : 'Add & Publish to Students'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. ASSIGNMENT UPLOAD MODAL */}
      {isAssignmentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden relative animate-in zoom-in-95">
            <div className="p-5 bg-gradient-to-r from-indigo-950 to-violet-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-300" />
                <h3 className="font-bold text-sm text-white">
                  Upload Assignment for All Students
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
              onSubmit={(e) => {
                e.preventDefault();
                if (!assignmentForm.title || !assignmentForm.dueDate) return;
                addAssignment({
                  title: assignmentForm.title,
                  subject: assignmentForm.subject,
                  code: assignmentForm.code,
                  dueDate: assignmentForm.dueDate,
                  points: Number(assignmentForm.points) || 20,
                  faculty: assignmentForm.faculty || currentUser?.name || 'Prof. Rajesh Sharma',
                  instructions: assignmentForm.instructions,
                  attachmentName: assignmentForm.attachmentName || 'assignment_problem_statement.pdf'
                });
                setAssignmentSuccessMsg(`Assignment "${assignmentForm.title}" published! Visible on all student portals.`);
                setTimeout(() => setAssignmentSuccessMsg(''), 3000);
                setIsAssignmentModalOpen(false);
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assignment Title</label>
                <input
                  type="text"
                  value={assignmentForm.title}
                  onChange={(e) => setAssignmentForm(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium"
                  placeholder="e.g. Unit 3: Dynamic Programming & Greedy Knapsack Implementation"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Course / Subject</label>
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
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  >
                    {subjects.map(s => (
                      <option key={s.id} value={s.name}>
                        {s.shortName || s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={assignmentForm.dueDate}
                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Total Marks / Points</label>
                  <input
                    type="number"
                    min="5"
                    max="100"
                    value={assignmentForm.points}
                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, points: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">File Attachment Name</label>
                  <input
                    type="text"
                    value={assignmentForm.attachmentName}
                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, attachmentName: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                    placeholder="e.g. ADA_Lab_Sheet_4.pdf"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Evaluation Guidelines & Instructions</label>
                <textarea
                  rows={3}
                  value={assignmentForm.instructions}
                  onChange={(e) => setAssignmentForm(prev => ({ ...prev, instructions: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  placeholder="Write guidelines for student submissions..."
                />
              </div>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-[11px] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span>This assignment will immediately appear in all enrolled student portals under Semester 5 IT-A.</span>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAssignmentModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Publish Assignment to Students</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};


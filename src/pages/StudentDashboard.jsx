import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  GraduationCap, 
  CheckCircle2, 
  AlertTriangle, 
  QrCode, 
  Calendar, 
  Clock, 
  MapPin, 
  FileText, 
  TrendingUp, 
  Sparkles, 
  BookOpen, 
  UserCheck,
  ChevronRight,
  Download,
  AlertCircle,
  BarChart3,
  LayoutGrid,
  ShieldCheck,
  ScanFace,
  Plus,
  Send,
  Eye,
  Check,
  X,
  FileCheck,
  User,
  Hash,
  Mail,
  Phone,
  Award,
  FileDown,
  Calculator,
  Zap
} from 'lucide-react';
import { TiltCard3D } from '../components/TiltCard3D';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { UserAvatar } from '../components/UserAvatar';
import { UserProfileModal } from '../components/UserProfileModal';
import { StudentBunkCalculator } from '../components/StudentBunkCalculator';
import { GTUHallTicketModal } from '../components/GTUHallTicketModal';

export const StudentDashboard = ({ setCurrentPath }) => {
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [hallTicketOpen, setHallTicketOpen] = useState(false);
  const { 
    currentUser, 
    subjects, 
    schedule, 
    leaves, 
    applyLeave,
    announcements, 
    history,
    assignments,
    faceProfiles,
    roster,
    overallAttendancePercentage, 
    totalAttendedLectures, 
    totalConductedLectures 
  } = useApp();

  // Active sub-tab: 'overview' | 'attendance' | 'face-ai' | 'history' | 'timetable' | 'assignments' | 'leave' | 'profile'
  const [activeTab, setActiveTab] = useState('overview');

  // Leave modal state
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    type: 'Medical Leave',
    startDate: '',
    endDate: '',
    reason: '',
    days: 1
  });
  const [leaveSuccess, setLeaveSuccess] = useState(false);

  // Assignment detail & submission modal state
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submittedAssignments, setSubmittedAssignments] = useState({});
  const [submissionNote, setSubmissionNote] = useState('');
  const [submissionFile, setSubmissionFile] = useState('');

  // Filter for Face Recognition verified lectures
  const faceVerifiedHistory = history.filter(h => h.isFaceVerified || h.takenBy?.includes('AI') || h.takenBy?.includes('Biometric'));

  const studentInRoster = roster?.find(
    s => s.email?.toLowerCase() === currentUser?.email?.toLowerCase() || 
         s.rollNo === currentUser?.rollNo ||
         s.id === currentUser?.id
  );

  // Particular student attendance metrics: show "Starting from 0%" whenever the student has 0 recorded attendance
  const hasRecordedAttendance =
    Number(currentUser?.attendanceRate || 0) > 0 ||
    Number(studentInRoster?.attendanceRate || 0) > 0 ||
    Number(totalConductedLectures || 0) > 0 && Number(totalAttendedLectures || 0) > 0;

  const isNewStudent = Boolean(currentUser?.isNewAccount || !hasRecordedAttendance);

  const studentRate = isNewStudent
    ? (currentUser?.attendanceRate !== undefined ? Number(currentUser.attendanceRate) : 0)
    : (currentUser?.attendanceRate !== undefined 
        ? Number(currentUser.attendanceRate) 
        : (studentInRoster?.attendanceRate !== undefined ? Number(studentInRoster.attendanceRate) : 83.2));

  const totalLecturesCount = isNewStudent
    ? (currentUser?.totalLectures || 0)
    : (totalConductedLectures > 0 ? totalConductedLectures : 135);

  const presentCount = isNewStudent
    ? (currentUser?.attendedLectures || 0)
    : Math.round((studentRate / 100) * totalLecturesCount);

  const absentCount = isNewStudent
    ? Math.max(0, totalLecturesCount - presentCount)
    : Math.max(0, totalLecturesCount - presentCount);

  const totalAttendancePct = studentRate.toFixed(1);
  const isEligible = isNewStudent ? (totalLecturesCount > 0 && Number(totalAttendancePct) >= 75) : Number(totalAttendancePct) >= 75;

  const currentFaceProfile = faceProfiles[currentUser?.id] || {
    enrolled: true,
    enrolledAt: "10 Aug 2026, 11:30 AM",
    biometricHash: currentUser?.biometricHash || `BIO-HASH-${currentUser?.rollNo || "9812"}-LJP`
  };

  const handleApplyLeaveSubmit = (e) => {
    e.preventDefault();
    if (!leaveForm.startDate || !leaveForm.endDate || !leaveForm.reason) {
      alert("Please fill all required leave details.");
      return;
    }
    applyLeave(leaveForm);
    setLeaveSuccess(true);
    setTimeout(() => {
      setLeaveSuccess(false);
      setShowLeaveModal(false);
      setLeaveForm({ type: 'Medical Leave', startDate: '', endDate: '', reason: '', days: 1 });
    }, 1200);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* 1. STUDENT WELCOME BANNER */}
      <div className="relative rounded-3xl bg-gradient-to-r from-[#10243E] via-blue-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl overflow-hidden border border-blue-900/50">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                <span>Official Student Portal • LJ Polytechnic</span>
              </div>
            </div>

            <div className="space-y-1 pt-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Welcome back, {currentUser?.name || "Shah Dhairya"}! 🎓
              </h1>
              <p className="text-xs sm:text-sm text-blue-200">
                Enrollment: <strong className="text-white font-mono">{currentUser?.enrollmentNo || "210410116042"}</strong> • Roll No: <strong className="text-white font-mono">{currentUser?.rollNo || "21IT042"}</strong> • {currentUser?.department || "Information Technology"} (Sem 5)
              </p>
            </div>
          </div>

          {/* Quick CTA Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setActiveTab('bunk-calc')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/25 transition-all flex items-center gap-2 group cursor-pointer active:scale-95"
            >
              <Calculator className="w-4 h-4 text-slate-950 group-hover:rotate-12 transition-transform" />
              <span>Bunk Calculator</span>
            </button>
            <button
              onClick={() => setHallTicketOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white font-bold text-xs shadow-md shadow-indigo-500/30 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <GraduationCap className="w-4 h-4 text-amber-300" />
              <span>Hall Ticket</span>
            </button>
            <button
              onClick={() => setCurrentPath('face-attendance')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 hover:from-emerald-300 hover:to-teal-300 transition-all flex items-center gap-2 group cursor-pointer"
            >
              <ScanFace className="w-4 h-4 text-slate-950 group-hover:scale-110 transition-transform" />
              <span>AI Face Check-In</span>
            </button>
            <button
              onClick={() => setCurrentPath('attendance-qr')}
              className="px-4 py-2.5 rounded-xl bg-white text-blue-950 hover:bg-blue-50 font-bold text-xs shadow-md transition-all flex items-center gap-2 group cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
              <span>Smart QR Hub</span>
            </button>
            <button
              onClick={() => setShowLeaveModal(true)}
              className="px-4 py-2.5 rounded-xl bg-blue-800/80 hover:bg-blue-700/80 border border-blue-600/50 text-white font-semibold text-xs shadow-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-blue-300" />
              <span>Apply Leave</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. GAMIFIED ATTENDANCE STREAKS & BADGES */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-transparent border border-orange-500/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-orange-500/30">
            🔥
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-slate-900 text-sm font-mono">14 Days</span>
              <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-orange-100 text-orange-800">Hot</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Daily Lecture Streak</p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent border border-emerald-500/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/30">
            <ScanFace className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-slate-900 text-sm">Biometric Pro</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">104 Face ID Verified</p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-transparent border border-blue-500/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/30">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-slate-900 text-sm">Exam Cleared</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">{totalAttendancePct}% ≥ 75.0% Pass</p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-transparent border border-violet-500/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-md shadow-violet-500/30">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-slate-900 text-sm">Zero Late</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">100% Punctuality Score</p>
          </div>
        </div>
      </div>

      {/* 3. SPECIFIED IMPORTANT DASHBOARD KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Attendance */}
        <TiltCard3D intensity={10} scale={1.02} className="h-full">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Attendance</span>
                <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold tracking-tight text-slate-900">
                  <AnimatedCounter value={totalAttendancePct} decimals={1} suffix="%" duration={1100} />
                </span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  isNewStudent ? 'bg-indigo-100 text-indigo-800' : isEligible ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  {isNewStudent ? 'New Account (0%)' : isEligible ? 'Above 75%' : 'Below 75%'}
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 mt-3 overflow-hidden">
                <div 
                  className={`h-2 rounded-full transition-all duration-700 ${isNewStudent ? 'bg-indigo-500' : 'bg-emerald-500'}`}
                  style={{ width: `${totalAttendancePct}%` }}
                ></div>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Mandatory Benchmark: 75.0%
            </p>
          </div>
        </TiltCard3D>

        {/* Card 2: Present Lectures */}
        <TiltCard3D intensity={10} scale={1.02} className="h-full">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Present</span>
                <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold tracking-tight text-emerald-700">
                  <AnimatedCounter value={presentCount} duration={1000} />
                </span>
                <span className="text-sm font-semibold text-slate-500">lectures attended</span>
              </div>
            </div>
            <p className="text-xs text-emerald-600 font-medium mt-3 flex items-center gap-1.5">
              <ScanFace className="w-3.5 h-3.5" />
              <span>Includes {isNewStudent ? (currentUser?.attendedLectures || 0) : 104} verified via AI Face Recognition</span>
            </p>
          </div>
        </TiltCard3D>

        {/* Card 3: Absent Lectures */}
        <TiltCard3D intensity={10} scale={1.02} className="h-full">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Absent</span>
                <span className="p-2 rounded-xl bg-rose-50 text-rose-600">
                  <AlertCircle className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold tracking-tight text-rose-600">
                  <AnimatedCounter value={absentCount} duration={900} />
                </span>
                <span className="text-sm font-semibold text-slate-500">lectures missed</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-3">
              Total {totalLecturesCount} conducted this term
            </p>
          </div>
        </TiltCard3D>

        {/* Card 4: Attendance Warning (< 75%) */}
        <TiltCard3D intensity={10} scale={1.02} className="h-full">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-xl transition-shadow h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Attendance Status</span>
                <span className={`p-2 rounded-xl ${isNewStudent ? 'bg-indigo-50 text-indigo-600' : isEligible ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                  {isNewStudent ? <ShieldCheck className="w-4 h-4" /> : isEligible ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                </span>
              </div>
              <div className="text-xl font-extrabold text-slate-900">
                {isNewStudent ? (
                  <span className="text-indigo-700 flex items-center gap-1">
                    <ShieldCheck className="w-5 h-5 text-indigo-600 inline" /> Status Initialized
                  </span>
                ) : isEligible ? (
                  <span className="text-emerald-700 flex items-center gap-1">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 inline" /> Status Normal
                  </span>
                ) : (
                  <span className="text-rose-600 flex items-center gap-1">
                    <AlertTriangle className="w-5 h-5 text-rose-600 inline" /> Below 75% Warning
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {isNewStudent
                  ? 'Attendance starts from 0.0%. Attend lectures or scan QR codes to build your record.'
                  : isEligible 
                    ? 'Safe cushion: You can miss up to 18 classes and stay above 75%.'
                    : 'Must attend next classes consecutively to be eligible for exams.'}
              </p>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Official exam condonation threshold: 75.0%
            </p>
          </div>
        </TiltCard3D>

      </div>

      {/* 4. STUDENT PORTAL FEATURE NAVIGATION TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 text-xs font-semibold">
        {[
          { key: 'overview', label: 'Dashboard Overview', icon: LayoutGrid },
          { key: 'bunk-calc', label: 'Bunk Calculator', icon: Calculator, badge: 'Simulator' },
          { key: 'hall-ticket', label: 'Hall Ticket', icon: GraduationCap, badge: isEligible ? 'Cleared' : 'Warning' },
          { key: 'attendance', label: 'My Attendance', icon: BarChart3 },
          { key: 'face-ai', label: 'Face Recognition', icon: ScanFace, badge: 'Live AI' },
          { key: 'resources', label: 'Curriculum & Notes', icon: BookOpen },
          { key: 'history', label: 'Attendance History', icon: Clock },
          { key: 'timetable', label: 'Timetable', icon: Calendar },
          { key: 'assignments', label: 'Assignments', icon: FileCheck, count: assignments?.length || 4 },
          { key: 'leave', label: 'Leave Applications', icon: FileText }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                if (tab.key === 'hall-ticket') {
                  setHallTicketOpen(true);
                } else {
                  setActiveTab(tab.key);
                }
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all cursor-pointer ${
                isActive 
                  ? 'bg-[#10243E] text-white shadow-sm font-bold ring-1 ring-blue-400/40' 
                  : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                  tab.badge === 'Simulator' ? 'bg-amber-100 text-amber-800' :
                  tab.badge === 'Cleared' ? 'bg-emerald-100 text-emerald-800' :
                  tab.badge === 'Warning' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-500/20 text-emerald-700'
                }`}>
                  {tab.badge}
                </span>
              )}
              {tab.count !== undefined && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-200 text-slate-700 font-bold">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. TAB CONTENT RENDER */}

      {/* TAB A: OVERVIEW & MY ATTENDANCE BREAKDOWN */}
      {(activeTab === 'overview' || activeTab === 'attendance') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Subject-Wise Attendance Breakdown */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Subject-wise Attendance Breakdown
                </h2>
                <p className="text-xs text-slate-500">Semester 5 Information Technology Curriculum</p>
              </div>
              <span className="text-xs text-slate-500 font-medium">{subjects.length} Enrolled Courses</span>
            </div>

            <div className="space-y-3">
              {subjects.map((sub) => {
                // Calculate particular student attendance for this subject based on their overall performance
                const subLectures = isNewStudent ? (currentUser?.totalLectures ? Math.round(currentUser.totalLectures / subjects.length) : 0) : sub.totalLectures;
                const studentAttended = isNewStudent ? (currentUser?.attendedLectures ? Math.round(currentUser.attendedLectures / subjects.length) : 0) : Math.min(sub.totalLectures, Math.round(sub.attended * (studentRate / 83.2)));
                const subPct = subLectures > 0 ? ((studentAttended / subLectures) * 100).toFixed(1) : "0.0";
                const subEligible = isNewStudent ? (subLectures > 0 && Number(subPct) >= 75) : Number(subPct) >= 75;

                return (
                  <div 
                    key={sub.id}
                    className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {sub.code}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900 truncate">
                          {sub.name}
                        </h3>
                        {!subEligible && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                            isNewStudent ? 'bg-indigo-100 text-indigo-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            {isNewStudent ? <ShieldCheck className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                            {isNewStudent ? 'Starting from 0%' : 'Below 75%'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>Faculty: <strong className="text-slate-700">{sub.faculty}</strong></span>
                        <span>•</span>
                        <span>Room: {sub.room}</span>
                        <span>•</span>
                        <span>Credits: {sub.credits}</span>
                      </div>

                      <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden">
                        <div 
                          className={`h-2 rounded-full transition-all duration-500 ${
                            isNewStudent ? 'bg-indigo-500' :
                            Number(subPct) >= 80 ? 'bg-emerald-500' :
                            Number(subPct) >= 75 ? 'bg-blue-600' : 'bg-rose-500'
                          }`}
                          style={{ width: `${Math.min(100, Number(subPct))}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 min-w-28">
                      <div className={`text-xl font-extrabold ${isNewStudent ? 'text-indigo-700' : subEligible ? 'text-slate-900' : 'text-rose-600'}`}>
                        {subPct}%
                      </div>
                      <div className="text-xs text-slate-500 font-mono">
                        {studentAttended} / {subLectures} lectures
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Today's Schedule & Bulletins */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Daily Lecture Schedule */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <h3 className="font-bold text-sm text-slate-900">Today's Timetable</h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Academic Term 2026</span>
              </div>

              <div className="space-y-3">
                {schedule.map((item) => (
                  <div 
                    key={item.id}
                    className={`p-3 rounded-2xl border text-xs transition-all ${
                      item.status === 'Ongoing' 
                        ? 'border-blue-500/50 bg-blue-50/50 ring-1 ring-blue-500/30' 
                        : 'border-slate-100 bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold mb-1">
                      <span className="text-slate-900">{item.subject}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        item.status === 'Ongoing' ? 'bg-blue-600 text-white' :
                        item.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 mt-1">
                      <span className="flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {item.time}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {item.room}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Attendance & College Updates */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  <h3 className="font-bold text-sm text-slate-900">Notifications & Updates</h3>
                </div>
                <span className="text-xs text-blue-600 font-semibold">Circulars</span>
              </div>

              <div className="space-y-3">
                {announcements.map((item) => (
                  <div key={item.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">{item.title}</span>
                      <span className="text-[10px] text-slate-400">{item.date}</span>
                    </div>
                    <p className="text-slate-500 text-[11px] leading-relaxed">{item.content}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* TAB: BUNKOLOGY & ATTENDANCE GOAL SIMULATOR */}
      {activeTab === 'bunk-calc' && (
        <StudentBunkCalculator
          currentAttended={presentCount}
          currentTotal={totalLecturesCount}
          studentName={currentUser?.name}
        />
      )}

      {/* TAB: CURRICULUM RESOURCES & LECTURE NOTES */}
      {activeTab === 'resources' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <BookOpen className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  Semester 5 Curriculum Resources & Question Bank
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Download verified faculty lecture notes, unit-wise question banks, and previous year papers.
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              5 Courses Enrolled
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map((sub, idx) => {
              const coverageList = [85, 92, 78, 88, 70];
              const coverage = coverageList[idx % coverageList.length];
              return (
                <div key={sub.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-blue-100 text-blue-800">
                      {sub.code}
                    </span>
                    <span className="text-xs text-slate-500 font-semibold">{sub.room} • {sub.faculty}</span>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900">{sub.name}</h3>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Syllabus Covered</span>
                      <strong className="font-mono text-slate-900">{coverage}% Completed</strong>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${coverage}%` }} />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap gap-2 text-xs">
                    <button
                      onClick={() => alert(`Downloading Complete Syllabus & Question Bank for ${sub.shortName || sub.code}...`)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" />
                      <span>Lecture PPTs</span>
                    </button>
                    <button
                      onClick={() => alert(`Opening Previous 5-Year Question Papers for ${sub.shortName || sub.code}...`)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Exam Papers</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB B: FACE RECOGNITION STATUS & VERIFIED LECTURES */}
      {activeTab === 'face-ai' && (
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Status Card */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <ScanFace className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Face Registration Status</h3>
                  <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                    ✓ ENROLLED & ACTIVE
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs pt-2 border-t border-slate-100 font-mono">
                <div className="flex justify-between text-slate-600">
                  <span>Biometric Hash:</span>
                  <span className="font-bold text-slate-900">{currentFaceProfile.biometricHash}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Enrolled On:</span>
                  <span>{currentFaceProfile.enrolledAt}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Anti-Spoof Liveness:</span>
                  <span className="text-emerald-600 font-bold">Enabled (NIST Level 2)</span>
                </div>
              </div>

              <button
                onClick={() => setCurrentPath('face-attendance')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <ScanFace className="w-4 h-4" />
                <span>Launch Live Face Check-In</span>
              </button>
            </div>

            {/* Total Face Verified Stats */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Biometric Attendance Ratio</span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-[#10243E]">104</span>
                <span className="text-sm font-semibold text-slate-500">/ 120 present</span>
              </div>
              <p className="text-xs text-emerald-700 font-medium">
                86.7% of your attended lectures were verified through AI Facial Recognition.
              </p>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden mt-3">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '86.7%' }}></div>
              </div>
            </div>

            {/* Privacy & Anti-Spoof Protection */}
            <div className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                <ShieldCheck className="w-4 h-4" />
                <span>DPDP 2023 BIOMETRIC SHIELD</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your face template is encrypted with SHA-256 salted hashes. Raw photos are destroyed after spatial landmarking.
              </p>
              <div className="text-[11px] font-mono text-cyan-300 pt-2 border-t border-slate-800">
                Liveness: 3D Depth Triangulation Active
              </div>
            </div>

          </div>

          {/* List of Lectures Marked Present through Face Recognition */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  Lectures Marked Present via AI Face Recognition
                </h3>
                <p className="text-xs text-slate-500">
                  Biometrically verified lecture sessions with confidence scores and timestamp logs.
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                {isNewStudent ? 0 : faceVerifiedHistory.length} Verified Sessions
              </span>
            </div>

            {isNewStudent || faceVerifiedHistory.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-xs">
                <ScanFace className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="font-semibold text-slate-700">No AI Face Attendance Recorded Yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Use "AI Face Check-In" or scan classroom QR code to record your first verified lecture.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase text-[10px]">
                      <th className="py-2.5 px-3">Date & Time</th>
                      <th className="py-2.5 px-3">Subject & Code</th>
                      <th className="py-2.5 px-3">Verified By</th>
                      <th className="py-2.5 px-3">Confidence Score</th>
                      <th className="py-2.5 px-3">Verification Badge</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {faceVerifiedHistory.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3 font-mono font-medium text-slate-700">
                          {rec.date}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 block">{rec.subject}</span>
                          <span className="text-[11px] text-slate-400 font-mono">{rec.code}</span>
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {rec.takenBy}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-emerald-600">
                          {rec.confidence || 98.4}% Match
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" /> Face Verified
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB C: ATTENDANCE HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Attendance History Logs</h3>
              <p className="text-xs text-slate-500">Chronological records of all conducted lecture sessions</p>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              {isNewStudent ? 0 : history.length} Total Sessions
            </span>
          </div>

          {isNewStudent || history.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-xs">
              <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-700">No Attendance History Recorded Yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Your lecture history starts from zero. As you attend lectures or scan classroom QRs, presence logs will appear here.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
            {history.map((rec) => (
              <div 
                key={rec.id}
                className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/70 hover:bg-white hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{rec.subject}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-200 text-slate-700">{rec.code}</span>
                    {rec.isFaceVerified && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                        <ScanFace className="w-3 h-3" /> Face Verified
                      </span>
                    )}
                  </div>
                  <div className="text-slate-500 text-[11px] flex items-center gap-3 font-mono">
                    <span>Date: {rec.date}</span>
                    <span>•</span>
                    <span>Proctor: {rec.takenBy}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs">
                    Present
                  </span>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {/* TAB D: TIMETABLE */}
      {activeTab === 'timetable' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Weekly Lecture Timetable</h3>
              <p className="text-xs text-slate-500">Semester 5 Information Technology Schedule</p>
            </div>
            <span className="text-xs text-blue-600 font-semibold">Odd Term 2026</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {schedule.map((item) => (
              <div 
                key={item.id}
                className={`p-4 rounded-2xl border text-xs space-y-2 ${
                  item.status === 'Ongoing' ? 'bg-blue-50/60 border-blue-300' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{item.subject}</span>
                  <span className="font-bold text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                    {item.type}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600 text-[11px]">
                  <span className="flex items-center gap-1.5 font-mono">
                    <Clock className="w-3.5 h-3.5 text-slate-400" /> {item.time}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> {item.room}
                  </span>
                </div>
                {item.faculty && (
                  <p className="text-slate-500 text-[11px] pt-1 border-t border-slate-200/60">
                    Faculty In-Charge: <strong>{item.faculty}</strong>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB E: ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Academic Course Assignments</h3>
              <p className="text-xs text-slate-500">Track pending and submitted continuous evaluations</p>
            </div>
            <span className="text-xs text-blue-600 font-semibold font-mono">Continuous Evaluation</span>
          </div>

          <div className="space-y-3">
            {assignments.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">No assignments uploaded yet.</p>
            ) : assignments.map((asn) => {
              const isSubmitted = Boolean(submittedAssignments[asn.id]) || (asn.status !== 'PENDING' && asn.status !== 'ACTIVE');
              const isPending = !isSubmitted;
              return (
                <div 
                  key={asn.id}
                  onClick={() => setSelectedAssignment(asn)}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 text-sm">{asn.title}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isPending ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {submittedAssignments[asn.id] ? 'SUBMITTED' : asn.status}
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px]">
                      {asn.subject} • Faculty: {asn.faculty || asn.facultyName || 'Faculty'}
                    </p>
                    {(asn.description || asn.instructions) && (
                      <p className="text-slate-600 text-[11px]">{asn.description || asn.instructions}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-slate-400 text-[11px] font-mono">
                      <span>Due: {asn.dueDate || 'TBA'}</span>
                      <span>•</span>
                      <span>Max Points: {asn.points || 20}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setSelectedAssignment(asn)}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      {isPending ? 'Open Assignment' : 'View Submission'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ASSIGNMENT DETAIL & SUBMISSION MODAL */}
          {selectedAssignment && (
            <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
              <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-200 relative space-y-4">
                <button
                  type="button"
                  onClick={() => setSelectedAssignment(null)}
                  className="absolute top-5 right-5 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 uppercase">
                    {selectedAssignment.subject}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 mt-2">{selectedAssignment.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Faculty: <strong>{selectedAssignment.faculty || selectedAssignment.facultyName || 'Faculty'}</strong> • Due: <span className="font-mono">{selectedAssignment.dueDate || 'TBA'}</span> • Max Points: <strong>{selectedAssignment.points || 20}</strong>
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
                  <p className="font-bold text-slate-900">Instructions / Brief</p>
                  <p className="leading-relaxed">
                    {selectedAssignment.description || selectedAssignment.instructions || 'Complete and submit the assignment before the due date.'}
                  </p>
                  {selectedAssignment.attachmentName && (
                    <p className="text-[11px] text-blue-700 font-mono pt-1">
                      Attachment: {selectedAssignment.attachmentName}
                    </p>
                  )}
                </div>

                {submittedAssignments[selectedAssignment.id] ? (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600" />
                      Assignment Submitted
                    </p>
                    <p className="text-emerald-700">
                      File: {submittedAssignments[selectedAssignment.id].file || 'submission.pdf'} • {submittedAssignments[selectedAssignment.id].submittedAt}
                    </p>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setSubmittedAssignments((prev) => ({
                        ...prev,
                        [selectedAssignment.id]: {
                          file: submissionFile || 'assignment_submission.pdf',
                          note: submissionNote,
                          submittedAt: new Date().toLocaleString()
                        }
                      }));
                      setSubmissionNote('');
                      setSubmissionFile('');
                    }}
                    className="space-y-3 text-xs"
                  >
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Attach Submission File</label>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.zip,image/*"
                        onChange={(e) => setSubmissionFile(e.target.files?.[0]?.name || '')}
                        className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-semibold hover:file:bg-blue-100"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Notes (Optional)</label>
                      <textarea
                        rows={2}
                        value={submissionNote}
                        onChange={(e) => setSubmissionNote(e.target.value)}
                        placeholder="Add any notes for your faculty..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedAssignment(null)}
                        className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer"
                      >
                        Close
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm cursor-pointer"
                      >
                        Submit Assignment
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB F: LEAVE APPLICATIONS */}
      {activeTab === 'leave' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Student Leave Applications</h3>
              <p className="text-xs text-slate-500">Apply for medical or duty leaves to protect your 75% attendance record</p>
            </div>
            <button
              onClick={() => setShowLeaveModal(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Apply New Leave</span>
            </button>
          </div>

          <div className="space-y-3">
            {leaves.filter(l => l.studentId === currentUser?.id || l.studentName === currentUser?.name).map((lv) => (
              <div key={lv.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{lv.type}</h4>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Dates: {lv.startDate} to {lv.endDate} ({lv.days} {lv.days === 1 ? 'Day' : 'Days'})
                    </span>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    lv.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                    lv.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {lv.status}
                  </span>
                </div>
                <p className="text-slate-600 text-[11px] italic bg-white p-2.5 rounded-xl border border-slate-100">
                  "{lv.reason}"
                </p>
                {lv.reviewedBy && (
                  <p className="text-[10px] text-slate-400">
                    Reviewed by Faculty: <strong>{lv.reviewedBy}</strong>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LEAVE APPLICATION MODAL */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-slate-200 relative animate-in zoom-in-95">
            <button
              onClick={() => setShowLeaveModal(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-slate-900 mb-1">Apply for Student Leave</h3>
            <p className="text-xs text-slate-500 mb-4">Official medical or duty leave application submission</p>

            {leaveSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                <Check className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-sm">Leave Application Dispatched!</h4>
                <p className="text-xs text-emerald-700">Forwarded to HOD Prof. Rajesh Sharma for review.</p>
              </div>
            ) : (
              <form onSubmit={handleApplyLeaveSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Leave Type</label>
                  <select
                    value={leaveForm.type}
                    onChange={(e) => setLeaveForm({ ...leaveForm, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Medical Leave">Medical Leave (Doctor Certificate)</option>
                    <option value="Duty Leave (Hackathon / Event)">Duty Leave (Hackathon / Competition)</option>
                    <option value="Casual Leave">Casual Leave (Personal Emergency)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Start Date</label>
                    <input
                      type="date"
                      required
                      value={leaveForm.startDate}
                      onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">End Date</label>
                    <input
                      type="date"
                      required
                      value={leaveForm.endDate}
                      onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Reason for Leave</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe reason for leave..."
                    value={leaveForm.reason}
                    onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-blue-500"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  Submit Leave for Faculty Approval
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Student Profile & Photo Modal */}
      <UserProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        onNavigate={setCurrentPath}
      />

      {/* Examination Hall Ticket & Admit Card Modal */}
      <GTUHallTicketModal
        isOpen={hallTicketOpen}
        onClose={() => setHallTicketOpen(false)}
        student={{
          ...currentUser,
          attendanceRate: totalAttendancePct
        }}
        subjects={subjects}
      />

    </div>
  );
};


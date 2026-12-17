import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Sparkles, 
  Bot, 
  AlertTriangle, 
  CheckCircle2, 
  Mail, 
  Phone, 
  Search, 
  Filter, 
  Send, 
  Download, 
  User, 
  ArrowUpRight, 
  FileText, 
  Award, 
  TrendingDown, 
  TrendingUp, 
  Check, 
  X, 
  PhoneCall, 
  Clock, 
  MessageSquare, 
  ChevronDown, 
  ChevronUp, 
  ShieldAlert, 
  RefreshCw,
  Sliders,
  ExternalLink
} from 'lucide-react';
import { TiltCard3D } from './TiltCard3D';

// Deterministic mock marks & behavior generator based on student roll/id
const getStudentAcademicAndBehavior = (student) => {
  const rollNum = parseInt(student.rollNo?.replace(/\D/g, '') || '1', 10);
  const att = Number(student.attendanceRate) || 75;

  let behaviorStatus = "Attentive & Cooperative";
  let behaviorScore = 88;
  let conductRating = "A";
  let midSem = Math.min(30, Math.round(20 + ((att / 100) * 9)));
  let internalMarks = Math.min(50, Math.round(32 + ((att / 100) * 16)));
  let parentPhone = student.phone || `+91 98${(rollNum * 137).toString().padStart(4, '0').slice(0, 4)} ${(rollNum * 251).toString().padStart(4, '0').slice(0, 4)}`;

  if (att < 70) {
    behaviorStatus = "Inattentive / Frequent Latecomer";
    behaviorScore = 54;
    conductRating = "C";
    midSem = Math.max(11, Math.round(14 + (rollNum % 5)));
    internalMarks = Math.max(22, Math.round(26 + (rollNum % 7)));
  } else if (att < 75) {
    behaviorStatus = "Distracted / Irregular Submissions";
    behaviorScore = 68;
    conductRating = "B-";
    midSem = Math.round(18 + (rollNum % 4));
    internalMarks = Math.round(33 + (rollNum % 5));
  } else if (att >= 90) {
    behaviorStatus = "Role Model / Highly Participative";
    behaviorScore = 96;
    conductRating = "A+";
    midSem = Math.min(30, 28 + (rollNum % 3));
    internalMarks = Math.min(50, 47 + (rollNum % 4));
  }

  const isBelow75 = att < 75;

  // AI behavioral observation text
  let aiObservations = "";
  if (isBelow75) {
    aiObservations = `${student.name} is currently flagged at ${att}% attendance, breaching the mandatory 75% GTU exam clearance criterion. Classroom telemetry indicates repeated absences on start-of-week sessions and unsubmitted assignments. Mid-semester score (${midSem}/30) shows comprehension vulnerability in foundational units. Urgent parent conference via phone and formal email warning recommended.`;
  } else {
    aiObservations = `${student.name} maintains a steady ${att}% attendance record, comfortably above the GTU 75% threshold. Demonstrates consistent classroom engagement, punctuality, and scored ${midSem}/30 in mid-terms. Recommended for advanced lab problem sets and peer mentorship.`;
  }

  return {
    ...student,
    attendanceRate: att,
    isBelow75,
    behaviorStatus,
    behaviorScore,
    conductRating,
    midSem,
    internalMarks,
    parentPhone,
    aiObservations
  };
};

export const FacultyAIAssistant = () => {
  const { roster, currentUser, sendParentNotification, parentNotifications } = useApp();

  const [activeView, setActiveView] = useState('audit'); // 'audit' | 'chat' | 'classReport'
  const [filterCriteria, setFilterCriteria] = useState('ALL'); // 'ALL' | 'BELOW_75' | 'ABOVE_75' | 'BEHAVIOR_RISK'
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedStudentId, setExpandedStudentId] = useState(null);

  // Email Notification Modal State
  const [emailModalStudent, setEmailModalStudent] = useState(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailSentToast, setEmailSentToast] = useState(false);

  // Phone Call Modal State
  const [callModalStudent, setCallModalStudent] = useState(null);
  const [callLogNotes, setCallLogNotes] = useState('');
  const [callLoggedToast, setCallLoggedToast] = useState(false);

  // Bulk Notification State
  const [bulkAlertRunning, setBulkAlertRunning] = useState(false);
  const [bulkAlertSuccess, setBulkAlertSuccess] = useState(false);

  // Interactive AI Chat State
  const [chatMessages, setChatMessages] = useState([
    {
      id: 'msg_welcome',
      sender: 'assistant',
      time: 'Just now',
      text: `Hello ${currentUser?.name || 'Professor'}! I am your AI Student Intelligence & Behavioral Assistant. I continuously monitor student attendance against GTU's 75% threshold, evaluate marks, track classroom conduct, and prepare instant parent communications (Email & Phone Call logs). How can I assist your class today?`
    }
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Enriched Student Data
  const enrichedStudents = useMemo(() => {
    return roster.map(getStudentAcademicAndBehavior);
  }, [roster]);

  // Telemetry Aggregates
  const totalStudents = enrichedStudents.length;
  const below75Students = useMemo(() => enrichedStudents.filter(s => s.isBelow75), [enrichedStudents]);
  const above75Students = useMemo(() => enrichedStudents.filter(s => !s.isBelow75), [enrichedStudents]);
  const behaviorRiskStudents = useMemo(() => enrichedStudents.filter(s => s.behaviorScore < 70), [enrichedStudents]);
  const avgClassAttendance = totalStudents > 0 
    ? (enrichedStudents.reduce((acc, s) => acc + s.attendanceRate, 0) / totalStudents).toFixed(1)
    : 0;

  // Filtered List
  const filteredStudents = useMemo(() => {
    return enrichedStudents.filter(s => {
      const matchSearch = 
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.rollNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.enrollmentNo && s.enrollmentNo.includes(searchQuery));

      if (!matchSearch) return false;

      if (filterCriteria === 'BELOW_75') return s.isBelow75;
      if (filterCriteria === 'ABOVE_75') return !s.isBelow75;
      if (filterCriteria === 'BEHAVIOR_RISK') return s.behaviorScore < 70;
      return true;
    });
  }, [enrichedStudents, searchQuery, filterCriteria]);

  // Open Email Modal with AI Draft
  const handleOpenEmailModal = (student) => {
    setEmailModalStudent(student);
    const deficitMsg = student.isBelow75 
      ? `ATTENDANCE DEFICIT ALERT: Your ward ${student.name}'s attendance is currently ${student.attendanceRate}%, which is BELOW the mandatory 75% GTU threshold. Immediate rectification is required to avoid exam debarment.`
      : `Academic & Attendance Progress Update: Your ward ${student.name} has maintained an attendance of ${student.attendanceRate}%.`;

    setEmailSubject(`Urgent Notice: Attendance (${student.attendanceRate}%) & Performance Alert - ${student.name} (${student.rollNo})`);
    setEmailBody(
`Dear Parent/Guardian of ${student.name},

This is an official communication from LJ Polytechnic, Ahmedabad.

Our AI Academic Monitoring System has reviewed ${student.name}'s performance for Semester 5 IT-A:

1. Current Attendance: ${student.attendanceRate}% (${student.isBelow75 ? 'BELOW MANDATORY 75% CRITERIA ⚠️' : 'Satisfactory (Above 75%) ✓'})
2. Classroom Behavior & Conduct: ${student.behaviorStatus} (Score: ${student.behaviorScore}/100)
3. Mid-Semester Academic Marks: ${student.midSem}/30

AI Diagnostic Summary:
"${student.aiObservations}"

${student.isBelow75 ? 'ACTION REQUIRED: Please discuss this urgent attendance gap with your ward. Students with attendance below 75% will not be issued admit cards for the GTU examinations without special dispensation. You are requested to attend a parent-faculty consultation.' : 'We appreciate your ward\'s dedication and encourage maintaining this high standard throughout the semester.'}

Regards,
${currentUser?.name || 'Prof. Rajesh Sharma'}
Faculty In-Charge & HOD
LJ Polytechnic, Ahmedabad`
    );
  };

  // Submit Email Notification
  const handleSendEmailSubmit = (e) => {
    e.preventDefault();
    if (!emailModalStudent) return;

    sendParentNotification({
      studentName: emailModalStudent.name,
      studentRoll: emailModalStudent.rollNo,
      parentEmail: emailModalStudent.parentEmail || 'parent.ljp@gmail.com',
      type: emailModalStudent.isBelow75 ? 'ATTENDANCE_DEFICIT' : 'ACADEMIC_PROGRESS',
      title: emailSubject,
      message: emailBody,
      attendanceRate: emailModalStudent.attendanceRate,
      urgency: emailModalStudent.isBelow75 ? 'HIGH' : 'NORMAL'
    });

    setEmailSentToast(true);
    setTimeout(() => {
      setEmailSentToast(false);
      setEmailModalStudent(null);
    }, 1500);
  };

  // Open Call Parent Modal
  const handleOpenCallModal = (student) => {
    setCallModalStudent(student);
    setCallLogNotes(`Called parent regarding ${student.attendanceRate}% attendance and ${student.behaviorStatus.toLowerCase()}.`);
  };

  // Submit Call Log
  const handleSaveCallLog = (e) => {
    e.preventDefault();
    if (!callModalStudent) return;

    sendParentNotification({
      studentName: callModalStudent.name,
      studentRoll: callModalStudent.rollNo,
      parentEmail: callModalStudent.parentEmail,
      type: 'PARENT_PHONE_CALL_LOG',
      title: `Phone Conference with Parent: ${callModalStudent.name}`,
      message: `Faculty Phone Discussion Completed: ${callLogNotes}. Attendance Status: ${callModalStudent.attendanceRate}% (Target: 75%).`,
      attendanceRate: callModalStudent.attendanceRate,
      urgency: 'HIGH'
    });

    setCallLoggedToast(true);
    setTimeout(() => {
      setCallLoggedToast(false);
      setCallModalStudent(null);
    }, 1500);
  };

  // Bulk Notify All Parents of Students Below 75%
  const handleBulkNotifyBelow75 = () => {
    if (below75Students.length === 0) {
      alert("All students are currently above 75% attendance!");
      return;
    }

    setBulkAlertRunning(true);
    setTimeout(() => {
      below75Students.forEach(st => {
        sendParentNotification({
          studentName: st.name,
          studentRoll: st.rollNo,
          parentEmail: st.parentEmail,
          type: 'ATTENDANCE_DEFICIT',
          title: `URGENT: GTU 75% Attendance Deficit Notice - ${st.name} (${st.rollNo})`,
          message: `Official Notice: ${st.name}'s attendance has fallen to ${st.attendanceRate}%, which is below the mandatory 75% requirement. Behavior rating: ${st.behaviorStatus}. Please contact faculty immediately.`,
          attendanceRate: st.attendanceRate,
          urgency: 'URGENT'
        });
      });

      setBulkAlertRunning(false);
      setBulkAlertSuccess(true);
      setTimeout(() => setBulkAlertSuccess(false), 3000);
    }, 1000);
  };

  // Interactive AI Chat Query Handler
  const handleSendChatQuery = (customText) => {
    const query = customText || inputQuery;
    if (!query.trim()) return;

    const userMsg = {
      id: 'msg_' + Date.now(),
      sender: 'user',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text: query
    };

    setChatMessages(prev => [...prev, userMsg]);
    if (!customText) setInputQuery('');
    setIsTyping(true);

    setTimeout(() => {
      let aiResponseText = '';
      const lower = query.toLowerCase();

      if (lower.includes('below 75') || lower.includes('deficit') || lower.includes('at risk') || lower.includes('shortage')) {
        aiResponseText = `🚨 Attendance Deficit Audit Report:
There are currently ${below75Students.length} students below the mandatory 75% threshold in your class:

${below75Students.map((s, idx) => `${idx + 1}. ${s.name} (${s.rollNo}): ${s.attendanceRate}% Attendance | Behavior: ${s.behaviorStatus} | Mid-Sem: ${s.midSem}/30`).join('\n')}

💡 Recommendation: Use the "Bulk Notify All Parents" button above to send email alerts, or call their parents directly.`;
      } else if (lower.includes('above 75') || lower.includes('eligible') || lower.includes('safe')) {
        aiResponseText = `✅ GTU Eligibility Audit:
${above75Students.length} out of ${totalStudents} students (${((above75Students.length / totalStudents) * 100).toFixed(0)}%) are currently in safe academic standing with attendance ≥ 75%.
Top attendees:
${above75Students.slice(0, 5).map(s => `• ${s.name} (${s.attendanceRate}%) - Conduct: ${s.behaviorStatus}`).join('\n')}`;
      } else if (lower.includes('behavior') || lower.includes('conduct') || lower.includes('marks')) {
        aiResponseText = `📊 Behavior & Marks Correlation Matrix:
• Average Class Behavior Index: ${(enrichedStudents.reduce((acc, s) => acc + s.behaviorScore, 0) / totalStudents).toFixed(0)}/100
• Students with Behavioral Flags: ${behaviorRiskStudents.length} (${behaviorRiskStudents.map(s => s.name).join(', ')})
• Observation: Students with attendance < 75% show a 34% drop in mid-semester marks and higher distraction during 1-hour theory lectures.`;
      } else if (lower.includes('email') || lower.includes('draft') || lower.includes('parent')) {
        aiResponseText = `📧 AI Parent Email Draft Prepared:
Subject: GTU Mandatory 75% Attendance Deficit Notice
Text has been calibrated with institutional policies and is ready in the student cards below. Click "Email Parent" on any student card to preview and send directly.`;
      } else {
        aiResponseText = `I have analyzed the current semester telemetry for all ${totalStudents} students:
• Class Attendance Average: ${avgClassAttendance}%
• GTU Eligible (≥ 75%): ${above75Students.length} students
• GTU Deficit (< 75%): ${below75Students.length} students
• Class Behavior Index: ${(enrichedStudents.reduce((acc, s) => acc + s.behaviorScore, 0) / totalStudents).toFixed(0)}/100

You can filter by "Below 75%" in the Student Audit view to trigger immediate Email warnings and Parent calls.`;
      }

      setChatMessages(prev => [
        ...prev,
        {
          id: 'msg_ai_' + Date.now(),
          sender: 'assistant',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          text: aiResponseText
        }
      ]);
      setIsTyping(false);
    }, 600);
  };

  // Export Complete AI Report
  const handleExportAIReport = () => {
    const reportText = `LJ POLYTECHNIC - AI STUDENT BEHAVIOR & ATTENDANCE AUDIT REPORT
Generated by: AI Faculty Copilot
Faculty In-Charge: ${currentUser?.name || 'Prof. Rajesh Sharma'}
Date: ${new Date().toLocaleString()}
==================================================================
CLASS OVERVIEW TELEMETRY:
Total Students: ${totalStudents}
Average Attendance: ${avgClassAttendance}%
GTU Eligible (>= 75% Attendance): ${above75Students.length} (${((above75Students.length / totalStudents) * 100).toFixed(1)}%)
GTU Deficit Alert (< 75% Attendance): ${below75Students.length} (${((below75Students.length / totalStudents) * 100).toFixed(1)}%)
Behavioral Concerns Flagged: ${behaviorRiskStudents.length}

==================================================================
STUDENT-BY-STUDENT DIAGNOSTIC ROSTER:
${enrichedStudents.map(s => `
[${s.rollNo}] ${s.name}
Attendance: ${s.attendanceRate}% (${s.isBelow75 ? 'DEFICIT < 75%' : 'ELIGIBLE >= 75%'})
Behavior Status: ${s.behaviorStatus} (Score: ${s.behaviorScore}/100)
Mid-Sem Marks: ${s.midSem}/30 | Internal Evaluation: ${s.internalMarks}/50
Parent Contact: ${s.parentPhone} | Email: ${s.parentEmail}
AI Observation: ${s.aiObservations}
------------------------------------------------------------------`).join('\n')}
`;
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `LJP_AI_Student_Behavior_Attendance_Report_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* 1. AI ASSISTANT HERO BANNER */}
      <div className="relative rounded-3xl bg-gradient-to-r from-violet-950 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl overflow-hidden border border-indigo-500/40">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-violet-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/30 text-violet-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>AI Academic & Behavioral Intelligence Copilot</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-3">
              <span>Faculty AI Student Assistant</span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Automated audit of student attendance (<strong className="text-rose-300">&lt; 75% deficit</strong> vs <strong className="text-emerald-300">&ge; 75% GTU eligible</strong>), classroom conduct & behavior analytics, academic marks telemetry, and instant parent communication triggers (Email & Phone call).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleBulkNotifyBelow75}
              disabled={bulkAlertRunning || below75Students.length === 0}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-600 hover:from-rose-600 hover:to-amber-700 text-white font-bold text-xs shadow-lg shadow-rose-500/25 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {bulkAlertRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
              <span>Bulk Notify All Parents (&lt;75%)</span>
            </button>

            <button
              type="button"
              onClick={handleExportAIReport}
              className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4 text-indigo-600" />
              <span>Export Full AI Report</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Alert Success Notification */}
      {bulkAlertSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Success! Official attendance deficit notices have been dispatched to all {below75Students.length} parents via email & registered in the portal.</span>
          </div>
          <button onClick={() => setBulkAlertSuccess(false)} className="text-emerald-600 hover:text-emerald-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Enrolled</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{totalStudents}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Semester 5 IT-A Roster</p>
          </div>
          <div className="p-3 rounded-2xl bg-slate-100 text-slate-700">
            <User className="w-5 h-5" />
          </div>
        </div>

        {/* Above 75% GTU Eligible */}
        <div className="bg-white rounded-2xl p-5 border border-emerald-200 shadow-xs flex items-center justify-between bg-gradient-to-br from-white to-emerald-50/30">
          <div>
            <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Above 75% Eligible</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{above75Students.length}</p>
            <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Safe for GTU Exams ✓</p>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Below 75% At-Risk Deficit */}
        <div className="bg-white rounded-2xl p-5 border border-rose-200 shadow-xs flex items-center justify-between bg-gradient-to-br from-white to-rose-50/40">
          <div>
            <p className="text-xs font-bold text-rose-700 uppercase tracking-wider">Below 75% Deficit</p>
            <p className="text-2xl font-black text-rose-600 mt-1">{below75Students.length}</p>
            <p className="text-[11px] text-rose-600 font-bold mt-0.5">Parent Action Required ⚠️</p>
          </div>
          <div className="p-3 rounded-2xl bg-rose-100 text-rose-700">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        {/* Average Class Behavior Score */}
        <div className="bg-white rounded-2xl p-5 border border-indigo-200 shadow-xs flex items-center justify-between bg-gradient-to-br from-white to-indigo-50/30">
          <div>
            <p className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Behavior & Conduct</p>
            <p className="text-2xl font-black text-indigo-600 mt-1">
              {(enrichedStudents.reduce((acc, s) => acc + s.behaviorScore, 0) / (totalStudents || 1)).toFixed(0)}/100
            </p>
            <p className="text-[11px] text-indigo-600 font-medium mt-0.5">Class Average Rating</p>
          </div>
          <div className="p-3 rounded-2xl bg-indigo-100 text-indigo-700">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. VIEW TOGGLE BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setActiveView('audit')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeView === 'audit'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Student Intelligence Audit ({filteredStudents.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('chat')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeView === 'chat'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Assistant Copilot Chat</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('classReport')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeView === 'classReport'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Executive Class Report</span>
          </button>
        </div>

        {activeView === 'audit' && (
          <div className="flex flex-wrap items-center gap-2 px-1">
            {/* Filter buttons */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-medium">
              <button
                type="button"
                onClick={() => setFilterCriteria('ALL')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition-all ${
                  filterCriteria === 'ALL' ? 'bg-white font-bold text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setFilterCriteria('BELOW_75')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition-all flex items-center gap-1 ${
                  filterCriteria === 'BELOW_75' ? 'bg-rose-500 text-white font-bold shadow-xs' : 'text-rose-600 font-semibold'
                }`}
              >
                <span>&lt; 75% ({below75Students.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterCriteria('ABOVE_75')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition-all flex items-center gap-1 ${
                  filterCriteria === 'ABOVE_75' ? 'bg-emerald-600 text-white font-bold shadow-xs' : 'text-emerald-700 font-semibold'
                }`}
              >
                <span>&ge; 75% ({above75Students.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterCriteria('BEHAVIOR_RISK')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition-all ${
                  filterCriteria === 'BEHAVIOR_RISK' ? 'bg-amber-500 text-white font-bold shadow-xs' : 'text-amber-700'
                }`}
              >
                Behavior Alert
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search student or roll..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-44"
              />
            </div>
          </div>
        )}
      </div>

      {/* 4. MAIN CONTENT AREA */}
      {activeView === 'audit' && (
        /* AUDIT CARD LIST */
        <div className="space-y-3">
          {filteredStudents.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/90 shadow-sm space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No matching students found</h3>
              <p className="text-xs text-slate-500">All students meet the selected criteria or search filter.</p>
            </div>
          ) : (
            filteredStudents.map((student) => {
              const isExpanded = expandedStudentId === student.id;
              return (
                <div 
                  key={student.id} 
                  className={`bg-white rounded-2xl border transition-all overflow-hidden ${
                    student.isBelow75 
                      ? 'border-rose-200 shadow-xs hover:border-rose-300' 
                      : 'border-slate-200/90 shadow-xs hover:border-indigo-200'
                  }`}
                >
                  {/* Card Header Row */}
                  <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Left: Student Identity */}
                    <div className="flex items-start gap-3.5 min-w-[260px]">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 shadow-xs ${
                        student.isBelow75 
                          ? 'bg-rose-100 text-rose-700 border border-rose-200' 
                          : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      }`}>
                        {student.rollNo?.slice(-3) || 'ST'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-sm">{student.name}</h4>
                          <span className="font-mono text-[11px] font-semibold text-slate-500">
                            ({student.rollNo})
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {student.department} • {student.semester}
                        </p>
                      </div>
                    </div>

                    {/* Middle: Attendance Badge (Above 75% vs Below 75%) */}
                    <div className="flex flex-wrap items-center gap-4">
                      {/* Attendance Indicator */}
                      <div className="text-left sm:text-center">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Attendance</span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className={`text-base font-black font-mono ${student.isBelow75 ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {student.attendanceRate}%
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            student.isBelow75 
                              ? 'bg-rose-100 text-rose-700 border border-rose-200' 
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}>
                            {student.isBelow75 ? 'Deficit (<75%)' : 'Eligible (≥75%)'}
                          </span>
                        </div>
                      </div>

                      {/* Behavior & Conduct */}
                      <div className="text-left sm:text-center">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Class Behavior</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-xs font-bold text-slate-800">{student.behaviorStatus}</span>
                          <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${
                            student.behaviorScore >= 80 ? 'bg-emerald-50 text-emerald-700' : student.behaviorScore >= 65 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                          }`}>
                            {student.behaviorScore}/100
                          </span>
                        </div>
                      </div>

                      {/* Marks Telemetry */}
                      <div className="text-left sm:text-center">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Mid-Sem Marks</span>
                        <p className="text-xs font-bold font-mono text-slate-800 mt-0.5">
                          {student.midSem}/30 <span className="text-slate-400 font-normal">({((student.midSem / 30) * 100).toFixed(0)}%)</span>
                        </p>
                      </div>
                    </div>

                    {/* Right: Parent Action Triggers (Call & Email) */}
                    <div className="flex items-center gap-2 self-start lg:self-center">
                      {/* Email Parent Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenEmailModal(student)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
                          student.isBelow75
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200'
                        }`}
                        title="Draft & send email alert to parent"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email Parent</span>
                      </button>

                      {/* Call Parent Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenCallModal(student)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition-all flex items-center gap-1.5 cursor-pointer"
                        title="View phone number & call talking points"
                      >
                        <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Call Parent</span>
                      </button>

                      {/* Toggle Details Chevron */}
                      <button
                        type="button"
                        onClick={() => setExpandedStudentId(isExpanded ? null : student.id)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title="Toggle AI Behavioral Diagnostic Dossier"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Expandable AI Diagnostic Report Section */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-2 bg-slate-50/70 border-t border-slate-100 space-y-3">
                      <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs space-y-1.5">
                        <div className="flex items-center gap-2 font-bold text-slate-900">
                          <Sparkles className="w-4 h-4 text-violet-600" />
                          <span>AI Classroom Behavioral & Academic Diagnostic:</span>
                        </div>
                        <p className="text-slate-600 leading-relaxed pl-6">
                          {student.aiObservations}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                          <span className="text-slate-400 font-semibold block text-[10px] uppercase">Registered Parent Email</span>
                          <span className="font-mono font-medium text-slate-800 truncate block mt-0.5">{student.parentEmail || 'parent.ljp@gmail.com'}</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                          <span className="text-slate-400 font-semibold block text-[10px] uppercase">Parent Contact Phone</span>
                          <a href={`tel:${student.parentPhone}`} className="font-mono font-bold text-indigo-600 hover:underline block mt-0.5">
                            {student.parentPhone}
                          </a>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                          <span className="text-slate-400 font-semibold block text-[10px] uppercase">GTU Clearance Status</span>
                          <span className={`font-bold block mt-0.5 ${student.isBelow75 ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {student.isBelow75 ? '⚠️ Barred From Exams (<75%)' : '✓ Exam Clearance Granted'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 5. INTERACTIVE AI CHAT VIEW */}
      {activeView === 'chat' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col h-[580px]">
          {/* Chat Header */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Faculty Intelligence Assistant</h3>
                <p className="text-[11px] text-slate-500">Live academic inquiry engine • GTU 75% attendance validator</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
              Online & Ready
            </span>
          </div>

          {/* Chat Message Scroll */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {chatMessages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex gap-3 max-w-2xl ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs shrink-0 font-bold ${
                  msg.sender === 'user' 
                    ? 'bg-slate-900 text-white' 
                    : 'bg-violet-600 text-white shadow-xs'
                }`}>
                  {msg.sender === 'user' ? 'You' : <Sparkles className="w-4 h-4" />}
                </div>

                <div className={`p-4 rounded-2xl text-xs space-y-1 ${
                  msg.sender === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : 'bg-slate-50 border border-slate-200/80 text-slate-800 rounded-tl-none'
                }`}>
                  <p className="whitespace-pre-line leading-relaxed font-sans">{msg.text}</p>
                  <span className={`text-[10px] block text-right ${msg.sender === 'user' ? 'text-indigo-200' : 'text-slate-400'}`}>
                    {msg.time}
                  </span>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-2 text-xs text-slate-400 p-2">
                <Sparkles className="w-4 h-4 text-violet-500 animate-spin" />
                <span>AI Assistant is analyzing class attendance and student behavior...</span>
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 flex items-center gap-2 overflow-x-auto text-[11px]">
            <span className="text-slate-400 font-bold shrink-0">Quick Queries:</span>
            {[
              "Which students are below 75% attendance?",
              "List students with behavioral issues",
              "Show top attendees above 90%",
              "Draft urgent parent warning notice"
            ].map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendChatQuery(prompt)}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-400 text-slate-700 whitespace-nowrap cursor-pointer transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Input Bar */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSendChatQuery(); }}
            className="p-3 border-t border-slate-100 flex items-center gap-2 bg-white"
          >
            <input
              type="text"
              placeholder="Ask anything about student attendance, marks, conduct, or parent alerts..."
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              className="flex-1 px-4 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim()}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask AI</span>
            </button>
          </form>
        </div>
      )}

      {/* 6. EXECUTIVE CLASS REPORT VIEW */}
      {activeView === 'classReport' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                Official AI Behavioral & Attendance Audit
              </span>
              <h3 className="text-xl font-bold text-slate-900 mt-1">Classroom Academic Standing Dossier</h3>
              <p className="text-xs text-slate-500">GTU Sem 5 IT-A • Real-Time Attendance & Performance Matrix</p>
            </div>

            <button
              type="button"
              onClick={handleExportAIReport}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
            >
              <Download className="w-4 h-4" />
              <span>Download Printable Summary</span>
            </button>
          </div>

          {/* AI Executive Summary Highlights */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-50 via-violet-50 to-slate-50 border border-indigo-100 space-y-2">
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-600" />
              <span>AI Executive Takeaways for Faculty:</span>
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              • <strong>GTU 75% Compliance Rate:</strong> Currently <strong>{((above75Students.length / totalStudents) * 100).toFixed(1)}%</strong> of students meet the mandatory GTU attendance threshold.
              <br />
              • <strong>At-Risk Group:</strong> <strong>{below75Students.length} students</strong> are barred from examination hall tickets unless attendance is raised via make-up lectures or medical endorsements.
              <br />
              • <strong>Class Behavior Correlation:</strong> Consistent attendees score an average of <strong>27.2/30</strong> on mid-semesters, whereas at-risk students average <strong>15.6/30</strong>.
              <br />
              • <strong>Recommended Action:</strong> Complete the parent notification loop via automated email alerts and schedule guardian teleconferences for students in the bottom 25th percentile.
            </p>
          </div>

          {/* Tabular Matrix */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Roll No</th>
                  <th className="p-3.5">Student Name</th>
                  <th className="p-3.5">Attendance</th>
                  <th className="p-3.5">GTU Eligibility</th>
                  <th className="p-3.5">Classroom Behavior</th>
                  <th className="p-3.5">Mid-Sem Marks</th>
                  <th className="p-3.5">Parent Notification Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrichedStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-slate-900">{s.rollNo}</td>
                    <td className="p-3.5 font-semibold text-slate-800">{s.name}</td>
                    <td className="p-3.5 font-mono font-bold">
                      <span className={s.isBelow75 ? 'text-rose-600' : 'text-emerald-600'}>
                        {s.attendanceRate}%
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.isBelow75 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {s.isBelow75 ? '⚠️ Below 75%' : '✓ Above 75%'}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-700">{s.behaviorStatus}</span>
                        <span className="text-[10px] text-slate-400">({s.behaviorScore}/100)</span>
                      </div>
                    </td>
                    <td className="p-3.5 font-mono font-bold text-slate-800">{s.midSem}/30</td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEmailModal(s)}
                          className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold cursor-pointer transition-colors"
                        >
                          Email
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenCallModal(s)}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer transition-colors"
                        >
                          Call
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. MODAL: DRAFT & SEND PARENT EMAIL NOTIFICATION */}
      {emailModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div 
            className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-100 overflow-hidden relative animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">Send Parent Email Notice</h3>
                  <p className="text-xs text-slate-500">Official GTU Attendance & Behavior Dispatch</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmailModalStudent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSendEmailSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              {emailSentToast && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-600" />
                  Email notice dispatched to parent & recorded in portal!
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
                <div>
                  <span className="text-slate-400 block font-semibold text-[10px] uppercase">Student</span>
                  <span className="font-bold text-slate-800">{emailModalStudent.name} ({emailModalStudent.rollNo})</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold text-[10px] uppercase">Attendance Rate</span>
                  <span className={`font-bold font-mono ${emailModalStudent.isBelow75 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {emailModalStudent.attendanceRate}% ({emailModalStudent.isBelow75 ? 'Below 75% Threshold' : 'Above 75%'})
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Recipient Guardian Email</label>
                <input
                  type="email"
                  value={emailModalStudent.parentEmail || 'parent.ljp@gmail.com'}
                  readOnly
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-100 text-slate-600 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Email Subject</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Official Notice Body (AI Generated)</label>
                <textarea
                  rows={8}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans leading-relaxed text-slate-700"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEmailModalStudent(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Notice to Parent</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. MODAL: CALL PARENT & LOG PHONE CONFERENCE */}
      {callModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div 
            className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden relative animate-in zoom-in-95 duration-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">Call Student's Parent</h3>
                  <p className="text-xs text-slate-500">Telephonic Consultation & Academic Log</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCallModalStudent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSaveCallLog} className="p-6 space-y-4">
              {callLoggedToast && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-600" />
                  Call conference log saved and recorded in parent portal!
                </div>
              )}

              {/* Contact Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Parent / Guardian Contact</span>
                  <h4 className="text-base font-bold text-slate-900 mt-0.5">Parent of {callModalStudent.name}</h4>
                  <p className="text-xs font-mono font-bold text-emerald-800 mt-0.5">{callModalStudent.parentPhone}</p>
                </div>

                <a
                  href={`tel:${callModalStudent.parentPhone}`}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Now</span>
                </a>
              </div>

              {/* AI Talking Points */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                  <span>AI Recommended Discussion Script for Professor:</span>
                </div>
                <ul className="list-disc pl-5 text-slate-600 space-y-1 text-[11px] leading-relaxed">
                  <li>Inform parent that attendance is currently at <strong>{callModalStudent.attendanceRate}%</strong> (GTU requirement is <strong>75%</strong>).</li>
                  <li>Mention student's classroom conduct: <strong>{callModalStudent.behaviorStatus}</strong>.</li>
                  <li>Update on Mid-Semester score: <strong>{callModalStudent.midSem}/30</strong>.</li>
                  <li>Request guardian to counsel student on punctuality for remaining 4 weeks of the term.</li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Faculty Call Notes & Outcome</label>
                <textarea
                  rows={3}
                  value={callLogNotes}
                  onChange={(e) => setCallLogNotes(e.target.value)}
                  placeholder="Record summary of conversation with parent..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCallModalStudent(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Log Call Outcome</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default FacultyAIAssistant;

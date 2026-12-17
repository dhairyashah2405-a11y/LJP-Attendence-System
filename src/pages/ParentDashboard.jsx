import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Users, 
  CheckCircle2, 
  AlertTriangle, 
  Mail, 
  Phone, 
  Calendar, 
  TrendingUp, 
  ShieldCheck, 
  BookOpen, 
  ArrowRight,
  Clock,
  Download,
  Send,
  MessageSquare,
  Sparkles,
  FileText,
  Award,
  AlertCircle,
  ScanFace,
  ChevronRight,
  X
} from 'lucide-react';
import { TiltCard3D } from '../components/TiltCard3D';

export const ParentDashboard = ({ setCurrentPath }) => {
  const { 
    currentUser, 
    subjects, 
    overallAttendancePercentage, 
    leaves, 
    parentNotifications,
    academicMarks,
    sendFacultyMessage
  } = useApp();

  // Active sub-tab: 'overview' | 'daily' | 'notifications' | 'marks' | 'faculty' | 'leaves' | 'monthly'
  const [activeTab, setActiveTab] = useState('overview');

  // Contact Modal state
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [facultyMessage, setFacultyMessage] = useState('');
  const [messageSentStatus, setMessageSentStatus] = useState(false);

  const isEligible = Number(overallAttendancePercentage) >= 75;

  const handleSendMessageSubmit = (e) => {
    e.preventDefault();
    if (!facultyMessage.trim() || !selectedFaculty) return;

    sendFacultyMessage(selectedFaculty.facultyEmail, selectedFaculty.faculty, facultyMessage);
    setMessageSentStatus(true);
    setTimeout(() => {
      setMessageSentStatus(false);
      setSelectedFaculty(null);
      setFacultyMessage('');
      alert(`Message successfully delivered to ${selectedFaculty.faculty}!`);
    }, 1200);
  };

  // Daily attendance mock history for ward
  const dailyAttendanceLog = [
    { date: "Today, 06 Nov 2026", entryTime: "09:00 AM", status: "PRESENT", lectures: [{ subject: "ADA", time: "09:30 AM", status: "PRESENT", method: "AI Face Recognition (99.1%)" }, { subject: "CN", time: "10:30 AM", status: "PRESENT", method: "AI Face Recognition (98.4%)" }] },
    { date: "Yesterday, 05 Nov 2026", entryTime: "08:55 AM", status: "PARTIAL", lectures: [{ subject: "PDS", time: "10:30 AM", status: "PRESENT", method: "AI Face Recognition (97.8%)" }, { subject: "SE", time: "02:30 PM", status: "ABSENT", method: "Missed Session" }] },
    { date: "04 Nov 2026", entryTime: "09:05 AM", status: "PRESENT", lectures: [{ subject: "CN", time: "09:30 AM", status: "PRESENT", method: "AI Face Recognition (98.9%)" }, { subject: "ADA Lab", time: "12:15 PM", status: "PRESENT", method: "AI Face Recognition (99.4%)" }] },
    { date: "03 Nov 2026", entryTime: "08:58 AM", status: "PRESENT", lectures: [{ subject: "IPDC", time: "11:30 AM", status: "PRESENT", method: "AI Face Recognition (98.1%)" }] }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* 1. PARENT WELCOME & WARD OVERVIEW BANNER */}
      <div className="relative rounded-3xl bg-gradient-to-r from-[#10243E] via-amber-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl overflow-hidden border border-amber-800/40">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-amber-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-semibold">
              Parent & Guardian Portal • LJ Polytechnic, Ahmedabad
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Hello, {currentUser?.name || "Mr. Mukesh Shah"}! 👨‍👩‍👧
            </h1>
            <p className="text-sm text-amber-200">
              Ward: <strong className="text-white font-semibold">{currentUser?.wardName || "Shah Dhairya"}</strong> • Roll: <strong className="text-white font-mono">{currentUser?.wardRoll || "21IT042"}</strong> • Enrollment: <strong className="text-white font-mono">{currentUser?.wardEnrollment || "210410116042"}</strong>
            </p>
            <p className="text-xs text-slate-300">
              Branch: {currentUser?.wardDepartment || "Information Technology"} ({currentUser?.wardSemester || "Semester 5 IT-A"})
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-3xl border border-white/20 text-center min-w-[200px]">
            <span className="text-xs text-amber-200 block uppercase font-bold tracking-wider">Ward's Attendance</span>
            <span className={`text-4xl font-black ${isEligible ? 'text-emerald-300' : 'text-rose-300'}`}>
              {overallAttendancePercentage}%
            </span>
            <span className="block text-[11px] text-white/90 mt-1 font-semibold">
              {isEligible ? '✓ Above 75% GTU Criteria' : '⚠️ Below Mandatory 75%'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. SPECIFIED VERIFIED ATTENDANCE NOTIFICATION SPOTLIGHT */}
      <div className="p-5 rounded-3xl bg-emerald-50/90 border border-emerald-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
            <h3 className="font-extrabold text-sm text-emerald-950 flex items-center gap-2">
              <ScanFace className="w-4 h-4 text-emerald-700" />
              <span>Live Verified Attendance Feed</span>
            </h3>
          </div>
          <span className="text-[11px] font-mono text-emerald-800 bg-white px-2.5 py-0.5 rounded-full border border-emerald-300 font-bold">
            Verified by AI Computer Vision
          </span>
        </div>

        {/* The Exact Notification Example from User Spec */}
        <div className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-xs space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900 text-sm">
              Attendance Marked: <span className="text-emerald-600 font-extrabold">PRESENT</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400">Today • 10:32 AM</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1 font-mono text-slate-700">
            <div>
              <span className="text-slate-400 text-[10px] block uppercase">Student Entered College</span>
              <strong className="text-slate-900 font-bold">09:00 AM (Main Gate)</strong>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] block uppercase">Subject</span>
              <strong className="text-slate-900 font-bold">Computer Networks (CN)</strong>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] block uppercase">Faculty In-Charge</span>
              <strong className="text-slate-900 font-bold">Dr. Anjali Mehta</strong>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] block uppercase">Biometric Match</span>
              <strong className="text-emerald-600 font-bold">98.4% Confidence</strong>
            </div>
          </div>

          {/* Important Requirement Callout */}
          <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Important Policy:</strong> Notifications are dispatched only after lecture attendance has been officially locked and verified. A student is never shown as present merely because they entered the college campus perimeter.
            </span>
          </div>
        </div>
      </div>

      {/* 3. PARENT SUB-TABS NAVIGATION */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 text-xs font-semibold">
        {[
          { key: 'overview', label: 'Child Overview', icon: Users },
          { key: 'daily', label: 'Daily Attendance', icon: Clock },
          { key: 'notifications', label: 'Live Notifications & Alerts', icon: AlertCircle, count: parentNotifications.length },
          { key: 'marks', label: 'Academic Performance', icon: Award },
          { key: 'faculty', label: 'Faculty Communication', icon: MessageSquare },
          { key: 'leaves', label: 'Leave Applications', icon: FileText },
          { key: 'monthly', label: 'Monthly Report', icon: Download }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all cursor-pointer ${
                isActive 
                  ? 'bg-[#10243E] text-white shadow-sm font-bold' 
                  : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-200 text-slate-700 font-bold">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. SUB-TAB CONTENT RENDERS */}

      {/* TAB 1: CHILD OVERVIEW & SUBJECT ATTENDANCE */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Eligibility Alert Card */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
            isEligible ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}>
            <div className="flex items-center gap-3">
              {isEligible ? <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0" />}
              <div className="text-xs">
                <p className="font-bold">
                  {isEligible ? 'GTU Academic Eligibility Status: Satisfactory (85.6%)' : 'Action Required: Attendance Deficiency Warning'}
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {isEligible 
                    ? 'Shah Dhairya is eligible to appear for the upcoming GTU Semester 5 final examinations.'
                    : 'Attendance is below 75%. Please ensure your ward attends upcoming lectures or submits medical proof.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('monthly')}
              className="px-3 py-1.5 rounded-xl bg-white text-slate-800 border border-slate-200 font-semibold text-xs shadow-xs hover:bg-slate-50 transition-colors shrink-0 cursor-pointer"
            >
              Download PDF Report
            </button>
          </div>

          {/* Subject Breakdown */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Ward Subject-Wise Attendance Breakdown</h2>
                <p className="text-xs text-slate-500">Continuous evaluation of lectures conducted vs attended</p>
              </div>
              <span className="text-xs font-mono text-slate-400">GTU Benchmark: 75%</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjects.map((sub) => {
                const pct = sub.totalLectures > 0 ? ((sub.attended / sub.totalLectures) * 100).toFixed(1) : 0;
                const ok = Number(pct) >= 75;

                return (
                  <TiltCard3D key={sub.id} intensity={8} scale={1.02} className="h-full">
                    <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/80 hover:bg-white hover:shadow-lg transition-all text-xs space-y-2 h-full flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{sub.shortName}</span>
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {pct}%
                          </span>
                        </div>
                        <p className="text-slate-600 text-[11px] truncate">{sub.name}</p>
                        <div className="text-slate-500 text-[11px] flex justify-between">
                          <span>Attended: <strong>{sub.attended}/{sub.totalLectures}</strong></span>
                          <span>Faculty: {sub.faculty}</span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden mt-2">
                        <div 
                          className={`h-1.5 rounded-full ${ok ? 'bg-emerald-500' : 'bg-rose-500'}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        ></div>
                      </div>
                    </div>
                  </TiltCard3D>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DAILY ATTENDANCE LOG */}
      {activeTab === 'daily' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Daily Attendance Log</h3>
              <p className="text-xs text-slate-500">Per-day entry times and individual lecture presence</p>
            </div>
            <span className="text-xs text-slate-500 font-mono">Real-time sync</span>
          </div>

          <div className="space-y-3">
            {dailyAttendanceLog.map((log, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900 text-sm">{log.date}</span>
                    <span className="text-[11px] text-slate-500 font-mono">Campus Entry: {log.entryTime}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    log.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {log.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                  {log.lectures.map((lec, lIdx) => (
                    <div key={lIdx} className="p-2.5 rounded-xl bg-white border border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900">{lec.subject} ({lec.time})</span>
                        <span className="text-[10px] text-slate-400 block font-mono">{lec.method}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        lec.status === 'PRESENT' ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'
                      }`}>
                        {lec.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: LIVE NOTIFICATIONS & ABSENCE ALERTS */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Parent Alerts & Verified Notifications</h3>
              <p className="text-xs text-slate-500">Instant alerts dispatched following official lecture lock</p>
            </div>
            <span className="text-xs text-slate-500 font-mono">{parentNotifications.length} Messages</span>
          </div>

          <div className="space-y-3">
            {parentNotifications.map((notif) => {
              const isAlert = notif.type === 'ABSENCE_ALERT';
              return (
                <div 
                  key={notif.id}
                  className={`p-4 rounded-2xl border text-xs space-y-2 transition-all ${
                    isAlert ? 'bg-rose-50/70 border-rose-200 text-rose-950' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {isAlert ? (
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      <h4 className="font-bold text-sm">{notif.title}</h4>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {notif.date} • {notif.time}
                    </span>
                  </div>

                  <p className="text-[12px] leading-relaxed bg-white p-3 rounded-xl border border-slate-200/70">
                    {notif.message}
                  </p>

                  {notif.verificationMethod && (
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1">
                      <span>Method: <strong>{notif.verificationMethod}</strong></span>
                      {notif.confidence && <span>Confidence: <strong>{notif.confidence}</strong></span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: ACADEMIC PERFORMANCE (MARKS & PROGRESS) */}
      {activeTab === 'marks' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Academic Marks & Internal Progress</h3>
              <p className="text-xs text-slate-500">Official mid-semester and continuous evaluation marks</p>
            </div>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
              GTU Term 2026
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold uppercase text-[10px]">
                  <th className="py-3 px-4">Subject & Code</th>
                  <th className="py-3 px-4">Mid-Sem Marks</th>
                  <th className="py-3 px-4">Internal Marks</th>
                  <th className="py-3 px-4">Grade</th>
                  <th className="py-3 px-4">Faculty Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {academicMarks.map((m, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900 block">{m.subjectName}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{m.subjectCode}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {m.midSemMarks} / {m.totalMidSem}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {m.internalMarks} / {m.totalInternal}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full font-bold bg-blue-100 text-blue-800 text-[10px]">
                        {m.grade}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 italic">
                      "{m.remarks}"
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: FACULTY COMMUNICATION */}
      {activeTab === 'faculty' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Course Faculty Directory & Messaging</h3>
              <p className="text-xs text-slate-500">Contact professors directly regarding your ward's attendance or academic performance</p>
            </div>
            <span className="text-xs text-slate-500">LJ Campus Faculty</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.map((sub) => (
              <div key={sub.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 text-xs space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <h4 className="font-bold text-slate-900 text-sm">{sub.faculty}</h4>
                  <p className="text-[11px] text-slate-500">{sub.name} ({sub.shortName})</p>
                  <div className="space-y-1 pt-1 text-[11px] font-mono text-slate-600">
                    <div className="flex items-center gap-1.5 text-blue-600">
                      <Mail className="w-3.5 h-3.5" />
                      <span>{sub.facultyEmail}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <Phone className="w-3.5 h-3.5" />
                      <span>+91 79 2685 0001 (Ext. 402)</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedFaculty(sub)}
                  className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Send Direct Message</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: LEAVE STATUS MONITOR */}
      {activeTab === 'leaves' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Ward Leave Applications</h3>
              <p className="text-xs text-slate-500">Review leave applications submitted by your ward</p>
            </div>
            <span className="text-xs font-mono text-slate-500">{leaves.length} Applications</span>
          </div>

          <div className="space-y-3">
            {leaves.map((lv) => (
              <div key={lv.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm">{lv.type}</h4>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    lv.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {lv.status}
                  </span>
                </div>
                <p className="text-slate-500 text-[11px] font-mono">
                  Applied for: {lv.startDate} to {lv.endDate} ({lv.days} {lv.days === 1 ? 'Day' : 'Days'})
                </p>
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

      {/* TAB 7: MONTHLY REPORT */}
      {activeTab === 'monthly' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Official Monthly Attendance Report</h3>
              <p className="text-xs text-slate-500">October - November 2026 Academic Term Summary</p>
            </div>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-[#10243E] hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Print / Download PDF</span>
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Ward Legal Name</span>
                <strong className="text-slate-900 text-sm">Shah Dhairya</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Enrollment Number</span>
                <strong className="text-slate-900 text-sm font-mono">210410116042</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Total Term Lectures</span>
                <strong className="text-slate-900 text-sm font-mono">135 Conducted</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Verified Attendance</span>
                <strong className="text-emerald-700 text-sm font-mono">85.6% (120 Present)</strong>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <span className="font-bold text-slate-900 block mb-2">Subject Performance Summary:</span>
              <div className="space-y-1.5">
                {subjects.map(s => (
                  <div key={s.id} className="flex justify-between py-1 border-b border-slate-100 text-[11px]">
                    <span className="text-slate-700">{s.name} ({s.code})</span>
                    <span className="font-mono font-bold text-slate-900">{s.attended}/{s.totalLectures} ({((s.attended / s.totalLectures) * 100).toFixed(1)}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FACULTY MESSAGING MODAL */}
      {selectedFaculty && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-slate-200 relative animate-in zoom-in-95">
            <button
              onClick={() => setSelectedFaculty(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-slate-900 mb-1">Message {selectedFaculty.faculty}</h3>
            <p className="text-xs text-slate-500 mb-4">Course: {selectedFaculty.name}</p>

            {messageSentStatus ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-sm">Message Successfully Relayed!</h4>
                <p className="text-xs text-emerald-700">Forwarded to professor's portal inbox.</p>
              </div>
            ) : (
              <form onSubmit={handleSendMessageSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Parent Message / Note</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Enter your query regarding attendance or class progress..."
                    value={facultyMessage}
                    onChange={(e) => setFacultyMessage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-blue-500"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  Send Message to Faculty
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};


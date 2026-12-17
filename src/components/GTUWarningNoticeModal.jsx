import React, { useState } from 'react';
import { 
  X, 
  Printer, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  Download, 
  FileText,
  Mail,
  Phone
} from 'lucide-react';

export const GTUWarningNoticeModal = ({ isOpen, onClose, student, subject = "Information Technology Curriculum", onSendAlert }) => {
  const [smsSent, setSmsSent] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  if (!isOpen || !student) return null;

  const handlePrint = () => {
    window.print();
  };

  const currentRate = Number(student.attendanceRate) || 64.5;
  const totalLectures = 42;
  const attendedLectures = Math.round((currentRate / 100) * totalLectures);
  // Lectures needed consecutively to reach 75%
  // (attended + x) / (total + x) >= 0.75 => attended + x >= 0.75*total + 0.75x => 0.25x >= 0.75*total - attended
  const neededToPass = Math.max(0, Math.ceil((0.75 * totalLectures - attendedLectures) / 0.25));

  const noticeDate = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const refNumber = `LJP/DIT/ATT-NOT/${new Date().getFullYear()}/${student.rollNo || '042'}`;

  const handleSendParentSms = () => {
    setSmsSent(true);
    if (onSendAlert) {
      onSendAlert({
        studentName: student.name,
        studentRoll: student.rollNo,
        parentPhone: student.parentPhone || '+91 98251 10042',
        type: 'SMS',
        message: `GTU Official Notice: Student ${student.name} (${student.rollNo}) has attendance of ${student.attendanceRate}%, below GTU mandatory 75%. Debarment warning issued.`
      });
    }
    setTimeout(() => setSmsSent(false), 3000);
  };

  const handleSendParentEmail = () => {
    setEmailSent(true);
    if (onSendAlert) {
      onSendAlert({
        studentName: student.name,
        studentRoll: student.rollNo,
        parentEmail: student.parentEmail || 'parent.ljp@gmail.com',
        type: 'EMAIL',
        message: `GTU Attendance Warning Notice: ${student.name} attendance is ${student.attendanceRate}%. Immediate meeting requested.`
      });
    }
    setTimeout(() => setEmailSent(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden relative max-h-[92vh] flex flex-col animate-in zoom-in-95">
        
        {/* Top Control Bar (Non-printable) */}
        <div className="no-print p-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <span>GTU Official Attendance Defaulter Notice</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/30 text-rose-300 font-mono font-bold">
                  {student.attendanceRate}% (Critical &lt; 75%)
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">Formal Academic Warning Generator</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action quick bar */}
        <div className="no-print bg-slate-50 px-5 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-slate-600 font-mono text-[11px]">
            Parent: <strong className="text-slate-800">{student.parentPhone || '+91 98251 10042'}</strong> • {student.parentEmail || 'parent.ljp@gmail.com'}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSendParentSms}
              disabled={smsSent}
              className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                smsSent 
                  ? 'bg-emerald-100 text-emerald-800' 
                  : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs'
              }`}
            >
              {smsSent ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Phone className="w-3 h-3 text-slate-500" />}
              <span>{smsSent ? 'SMS Dispatched!' : 'Send Parent SMS'}</span>
            </button>

            <button
              onClick={handleSendParentEmail}
              disabled={emailSent}
              className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                emailSent 
                  ? 'bg-emerald-100 text-emerald-800' 
                  : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs'
              }`}
            >
              {emailSent ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Mail className="w-3 h-3 text-slate-500" />}
              <span>{emailSent ? 'Email Sent!' : 'Send Email Copy'}</span>
            </button>
          </div>
        </div>

        {/* Formatted Official Letter (Printable) */}
        <div className="printable-notice p-6 sm:p-8 overflow-y-auto space-y-5 text-slate-800 font-serif leading-relaxed text-xs sm:text-sm bg-white">
          
          {/* Institutional Letterhead */}
          <div className="border-b-2 border-slate-900 pb-4 text-center space-y-1">
            <h1 className="text-lg sm:text-xl font-bold uppercase tracking-wider text-slate-950 font-sans">
              L.J. Institute of Engineering & Technology / LJ Polytechnic
            </h1>
            <p className="text-xs text-slate-600 font-sans">
              Affiliated to Gujarat Technological University (GTU) • Approved by AICTE, New Delhi
            </p>
            <p className="text-[11px] text-slate-500 font-sans">
              Near Sarkhej-Sanand Circle, Off S.G. Road, Ahmedabad - 382210, Gujarat
            </p>
            <div className="pt-2 text-xs font-mono font-bold tracking-tight text-slate-800 font-sans">
              DEPARTMENT OF INFORMATION TECHNOLOGY • ACADEMIC YEAR 2026-2027
            </div>
          </div>

          {/* Letter Meta */}
          <div className="flex justify-between items-center text-xs font-sans text-slate-700 pt-1">
            <div>
              <span className="font-semibold">Ref No:</span> <span className="font-mono">{refNumber}</span>
            </div>
            <div>
              <span className="font-semibold">Date:</span> <span>{noticeDate}</span>
            </div>
          </div>

          {/* Addressee */}
          <div className="space-y-0.5 font-sans text-xs">
            <p className="font-bold">To,</p>
            <p className="font-semibold">{student.name}</p>
            <p>Roll No: <strong className="font-mono">{student.rollNo}</strong> | Enrollment: <strong className="font-mono">{student.enrollmentNo || '210410116042'}</strong></p>
            <p>Semester 5, Information Technology (Div A)</p>
            <p>Parent/Guardian Contact: {student.parentPhone || '+91 98251 10042'}</p>
          </div>

          {/* Subject Line */}
          <div className="bg-slate-100 p-2.5 rounded-lg border-l-4 border-rose-600 font-sans text-xs font-bold text-slate-900">
            SUBJECT: Official Warning Notice - Attendance Shortfall Below GTU Mandatory 75.0%
          </div>

          {/* Body Content */}
          <div className="space-y-3 font-sans text-xs text-slate-700 leading-relaxed text-justify">
            <p>
              Dear Student / Respected Parent,
            </p>
            <p>
              This is to officially notify that upon auditing the verified biometric and academic register of <strong>Semester 5 Information Technology</strong>, your current cumulative attendance stands at <strong className="text-rose-700 font-mono">{student.attendanceRate}%</strong>, which is critically below the <strong>mandatory 75.0% GTU threshold</strong> prescribed under GTU Academic Ordinance 11.2.
            </p>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-3 gap-2 text-center font-sans">
              <div>
                <span className="block text-[10px] text-slate-500 uppercase font-semibold">Current Attendance</span>
                <strong className="text-sm font-mono text-rose-700">{student.attendanceRate}%</strong>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 uppercase font-semibold">GTU Benchmark</span>
                <strong className="text-sm font-mono text-slate-800">75.0%</strong>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 uppercase font-semibold">Deficit Lectures</span>
                <strong className="text-sm font-mono text-amber-700">+{neededToPass} Consecutive</strong>
              </div>
            </div>

            <p>
              Under Gujarat Technological University exam regulations, any student whose final attendance falls short of 75% without valid medical condonation approved by the Dean will be <strong>debarred from appearing in the End-Semester Winter 2026 University Examinations</strong> and may be detained for the term.
            </p>
            <p>
              You are required to attend all upcoming scheduled lectures and laboratory practicals without absence. A mandatory parent-teacher meeting is scheduled with the Head of Department.
            </p>
          </div>

          {/* Signatures */}
          <div className="pt-8 flex justify-between items-end font-sans text-xs">
            <div className="text-center space-y-1">
              <div className="w-32 border-b border-slate-400 mb-1 mx-auto" />
              <p className="font-semibold text-slate-800">Class Counselor / Tutor</p>
              <p className="text-[10px] text-slate-500">Dept. of IT, LJP</p>
            </div>

            <div className="text-center space-y-1">
              <div className="w-36 border-b border-slate-900 mb-1 mx-auto" />
              <p className="font-bold text-slate-950">Prof. Rajesh Sharma</p>
              <p className="text-[10px] text-slate-600 font-semibold">Head of Department (IT) & Dean Academics</p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

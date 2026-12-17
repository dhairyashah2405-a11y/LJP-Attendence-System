import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Printer, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  GraduationCap, 
  Download, 
  RefreshCw
} from 'lucide-react';
import { downloadHallTicketPdf, printHallTicket } from '../utils/hallTicketPdf';

export const GTUHallTicketModal = ({ isOpen, onClose, student, subjects = [] }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState('');

  if (!isOpen || !student) return null;

  const isEligible = Number(student.attendanceRate) >= 75.0;

  const handleDownloadPdf = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setDownloadMsg('');
    try {
      const savedFile = await downloadHallTicketPdf({ student, subjects });
      setDownloadMsg(`Downloaded "${savedFile}"`);
      setTimeout(() => setDownloadMsg(''), 4000);
    } catch (err) {
      setDownloadMsg(err?.message || 'Could not generate PDF. Try Print instead.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    printHallTicket({ student, subjects });
  };

  const modalMarkup = (
    <div className="print-modal-root fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="print-modal-card bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden relative max-h-[92vh] flex flex-col animate-in zoom-in-95">
        
        {/* Top Control Bar (Non-printable) */}
        <div className="no-print p-3.5 sm:p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-xs sm:text-sm text-white flex flex-wrap items-center gap-2">
                <span>GTU End-Semester Examination Admit Card</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                  isEligible ? 'bg-emerald-500/30 text-emerald-300' : 'bg-rose-500/30 text-rose-300'
                }`}>
                  {isEligible ? 'CLEARED (75%+)' : 'ATTENDANCE SHORTFALL'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 truncate">Gujarat Technological University Official Hall Ticket</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 justify-end">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              {isDownloading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isDownloading ? 'Generating...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              title="Print Hall Ticket"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close hall ticket modal"
              className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {downloadMsg && (
          <div className="no-print px-4 py-2 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{downloadMsg}</span>
          </div>
        )}

        {/* Printable Hall Ticket Document */}
        <div className="printable-notice p-6 sm:p-8 overflow-y-auto space-y-5 text-slate-900 font-sans leading-relaxed text-xs sm:text-sm bg-white">
          
          {/* Official Letterhead */}
          <div className="border-b-2 border-slate-900 pb-3 text-center space-y-1">
            <h1 className="text-base sm:text-lg font-black uppercase tracking-wider text-slate-950">
              GUJARAT TECHNOLOGICAL UNIVERSITY (GTU)
            </h1>
            <p className="text-xs font-semibold text-slate-700">
              LJ Polytechnic (Institute Code: 634), Ahmedabad
            </p>
            <div className="inline-block px-3 py-0.5 rounded-md bg-slate-100 border border-slate-300 font-mono text-xs font-bold text-slate-800">
              EXAMINATION HALL TICKET • WINTER 2026 TERM
            </div>
          </div>

          {/* Student & Verification Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            {/* Student Photo */}
            <div className="sm:col-span-3 flex flex-col items-center justify-center space-y-1">
              <div className="w-24 h-28 rounded-xl bg-slate-200 border-2 border-slate-300 overflow-hidden flex items-center justify-center">
                {student.avatar ? (
                  <img src={student.avatar} alt={student.name} className="w-full h-full object-cover" />
                ) : (
                  <GraduationCap className="w-10 h-10 text-slate-400" />
                )}
              </div>
              <span className="text-[10px] font-mono text-slate-500 font-semibold">GTU VERIFIED</span>
            </div>

            {/* Student Particulars */}
            <div className="sm:col-span-6 space-y-1.5 text-xs text-slate-700">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Candidate Name</span>
                <strong className="text-sm text-slate-950 font-bold">{student.name}</strong>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block">Enrollment No</span>
                  <strong>{student.enrollmentNo || '210410116042'}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block">Roll Number</span>
                  <strong>{student.rollNo || '21IT042'}</strong>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block">Branch / Semester</span>
                  <span className="font-semibold text-slate-900">{student.department || 'IT'} (Sem 5)</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block">Exam Center</span>
                  <span className="font-semibold text-slate-900">LJ Campus, Block A</span>
                </div>
              </div>
            </div>

            {/* Barcode & Clearance Stamp */}
            <div className="sm:col-span-3 flex flex-col items-center justify-center text-center border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-3 space-y-2">
              <div className={`p-2.5 rounded-xl border font-bold text-xs ${
                isEligible 
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800' 
                  : 'bg-rose-50 border-rose-300 text-rose-800'
              }`}>
                {isEligible ? (
                  <>
                    <ShieldCheck className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                    <span>ADMITTED FOR EXAM</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-5 h-5 text-rose-600 mx-auto mb-1" />
                    <span>PROVISIONAL HOLD</span>
                  </>
                )}
              </div>
              
              <div className="space-y-0.5">
                <span className="font-mono text-[10px] text-slate-500 font-semibold block">Attendance Ratio</span>
                <span className={`text-base font-extrabold font-mono ${isEligible ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {student.attendanceRate}%
                </span>
              </div>
            </div>
          </div>

          {/* Subject Schedule & Exam Clearance Table */}
          <div className="space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
              Enrolled Course Schedule & Exam Verification
            </h4>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-semibold uppercase text-[10px]">
                    <th className="py-2.5 px-3">Subject Code</th>
                    <th className="py-2.5 px-3">Subject Name</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Time</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(subjects.length > 0 ? subjects : [
                    { code: "3150703", name: "Analysis & Design of Algorithms (ADA)", date: "15 Dec 2026", time: "10:30 AM" },
                    { code: "3150710", name: "Computer Networks (CN)", date: "18 Dec 2026", time: "10:30 AM" },
                    { code: "3150711", name: "Software Engineering (SE)", date: "21 Dec 2026", time: "10:30 AM" },
                    { code: "3150713", name: "Web Programming (WP)", date: "24 Dec 2026", time: "10:30 AM" }
                  ]).map((sub, i) => (
                    <tr key={sub.code || i} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-bold text-slate-800">{sub.code}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">{sub.name}</td>
                      <td className="py-2 px-3 text-slate-600 font-mono">{sub.date || `Dec ${15 + i*3}, 2026`}</td>
                      <td className="py-2 px-3 text-slate-600 font-mono">{sub.time || '10:30 AM'}</td>
                      <td className="py-2 px-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" /> Cleared
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Barcode & Security Hologram simulation */}
          <div className="pt-2 flex items-center justify-between border-t border-slate-200 text-xs">
            <div className="space-y-1">
              <div className="font-mono tracking-widest text-slate-900 font-bold text-sm">
                ||| | ||||| || |||| |||| ||| |||| | |||
              </div>
              <p className="text-[10px] text-slate-500 font-mono">
                SEC-TOKEN: GTU-W26-{student.rollNo || '21IT042'}-LJP-634
              </p>
            </div>

            <div className="text-right space-y-0.5">
              <div className="w-32 border-b border-slate-800 mb-1 ml-auto" />
              <p className="text-[11px] font-bold text-slate-900">Controller of Examinations</p>
              <p className="text-[10px] text-slate-500">Gujarat Technological University</p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalMarkup, document.body) : modalMarkup;
};

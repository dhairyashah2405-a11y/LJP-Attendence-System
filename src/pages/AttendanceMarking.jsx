import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  CalendarCheck, 
  Users, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle, 
  Save, 
  Download, 
  ArrowLeft,
  CheckCheck,
  Search,
  Filter,
  ScanFace,
  FileSpreadsheet
} from 'lucide-react';
import { downloadAttendanceExcel } from '../utils/excelExport';

export const AttendanceMarking = ({ setCurrentPath }) => {
  const { currentUser, roster, toggleStudentStatus, bulkSetStatus, saveAttendanceSession, subjects } = useApp();
  
  const [selectedSubject, setSelectedSubject] = useState(subjects[0]?.id || '');
  const [sessionType, setSessionType] = useState('Lecture');
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const [saveSuccessMessage, setSaveSuccessMessage] = useState('');

  const activeSubjectObj = subjects.find(s => s.id === selectedSubject) || subjects[0] || { name: 'General Lecture', shortName: 'GEN', code: '0000000' };

  const presentCount = roster.filter(s => s.status === 'PRESENT').length;
  const absentCount = roster.filter(s => s.status === 'ABSENT').length;
  const lateCount = roster.filter(s => s.status === 'LATE').length;
  const excusedCount = roster.filter(s => s.status === 'EXCUSED').length;
  const totalCount = roster.length;
  const sessionPct = totalCount > 0 ? (((presentCount + lateCount) / totalCount) * 100).toFixed(1) : 0;

  const filteredRoster = roster.filter(s => {
    const q = searchTerm.toLowerCase();
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.rollNo || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q)
    );
  });

  const handleSave = () => {
    saveAttendanceSession(activeSubjectObj.name, activeSubjectObj.code, sessionDate);
    setSaveSuccessMessage(`Attendance successfully locked for ${activeSubjectObj.shortName} on ${sessionDate} (${presentCount + lateCount}/${totalCount} students marked present).`);
    setTimeout(() => {
      setSaveSuccessMessage('');
    }, 4000);
  };

  const handleDownloadExcel = () => {
    const fileName = downloadAttendanceExcel({
      roster: filteredRoster,
      subjectName: activeSubjectObj.name,
      subjectCode: activeSubjectObj.code,
      subjectShortName: activeSubjectObj.shortName || activeSubjectObj.code,
      sessionType,
      sessionDate,
      facultyName: currentUser?.name || activeSubjectObj.faculty || 'Faculty'
    });
    setSaveSuccessMessage(`Downloaded "${fileName}" — open the downloaded file to view it directly in Microsoft Excel!`);
    setTimeout(() => {
      setSaveSuccessMessage('');
    }, 5000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentPath('dashboard')}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <CalendarCheck className="w-6 h-6 text-emerald-600" />
              <span>Manual Class Attendance Register</span>
            </h1>
            <p className="text-xs text-slate-500">
              Department of Information Technology • Semester 5 IT-A
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300 font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Download Excel (.xlsx)</span>
          </button>
          <button
            onClick={() => setCurrentPath('face-attendance')}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-600 hover:to-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <ScanFace className="w-4 h-4" />
            <span>AI Face Scanner</span>
          </button>
          <button
            onClick={handleSave}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lock & Save</span>
          </button>
        </div>
      </div>

      {/* Success Notification */}
      {saveSuccessMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{saveSuccessMessage}</span>
        </div>
      )}

      {/* Class & Subject Selector Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Subject</label>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
          >
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.code} - {sub.shortName} ({sub.room})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Session Type</label>
          <select
            value={sessionType}
            onChange={(e) => setSessionType(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
          >
            <option value="Lecture">Classroom Lecture</option>
            <option value="Lab">Lab Practical</option>
            <option value="Tutorial">Tutorial Session</option>
            <option value="Remedial">Remedial Class</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Date</label>
          <input
            type="date"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Search Student</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Filter by name / roll..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Live Attendance Counter & Quick Mark Actions */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        
        {/* Counter Pills */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs">
          <div className="bg-slate-800/80 px-3 py-2 rounded-xl border border-slate-700">
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Total</span>
            <span className="text-base font-bold font-mono">{totalCount}</span>
          </div>

          <div className="bg-emerald-950/60 px-3 py-2 rounded-xl border border-emerald-800/50 text-emerald-300">
            <span className="text-emerald-400 block text-[10px] uppercase font-semibold">Present (P)</span>
            <span className="text-base font-bold font-mono">{presentCount}</span>
          </div>

          <div className="bg-rose-950/60 px-3 py-2 rounded-xl border border-rose-800/50 text-rose-300">
            <span className="text-rose-400 block text-[10px] uppercase font-semibold">Absent (A)</span>
            <span className="text-base font-bold font-mono">{absentCount}</span>
          </div>

          <div className="bg-amber-950/60 px-3 py-2 rounded-xl border border-amber-800/50 text-amber-300">
            <span className="text-amber-400 block text-[10px] uppercase font-semibold">Late (L)</span>
            <span className="text-base font-bold font-mono">{lateCount}</span>
          </div>

          <div className="bg-blue-950/60 px-3 py-2 rounded-xl border border-blue-800/50 text-blue-300">
            <span className="text-blue-400 block text-[10px] uppercase font-semibold">Excused (E)</span>
            <span className="text-base font-bold font-mono">{excusedCount}</span>
          </div>

          <div className="pl-2 border-l border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Session Rate</span>
            <span className="text-lg font-extrabold text-indigo-300 font-mono">{sessionPct}%</span>
          </div>
        </div>

        {/* Bulk Toggle & Excel Export Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => bulkSetStatus('PRESENT')}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center gap-1 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark All Present</span>
          </button>
          <button
            onClick={() => bulkSetStatus('ABSENT')}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors flex items-center gap-1 cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Mark All Absent</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Open in Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Student Roster Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Roll No</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4 hidden md:table-cell">Gmail Address</th>
                <th className="py-3 px-4 text-center">Avg Attendance</th>
                <th className="py-3 px-4 text-center">Current Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRoster.map((student) => {
                const isBelow75 = student.attendanceRate < 75;
                return (
                  <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {student.rollNo}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {student.name}
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono hidden md:table-cell">
                      {student.email}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${
                        isBelow75 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {student.attendanceRate}%
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {/* Attendance 4-State Toggle Button Group */}
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleStudentStatus(student.id, 'PRESENT')}
                          className={`w-8 h-8 rounded-lg font-bold transition-all ${
                            student.status === 'PRESENT'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-500 hover:bg-emerald-100 hover:text-emerald-700'
                          }`}
                          title="Present"
                        >
                          P
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStudentStatus(student.id, 'ABSENT')}
                          className={`w-8 h-8 rounded-lg font-bold transition-all ${
                            student.status === 'ABSENT'
                              ? 'bg-rose-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-500 hover:bg-rose-100 hover:text-rose-700'
                          }`}
                          title="Absent"
                        >
                          A
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStudentStatus(student.id, 'LATE')}
                          className={`w-8 h-8 rounded-lg font-bold transition-all ${
                            student.status === 'LATE'
                              ? 'bg-amber-500 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-500 hover:bg-amber-100 hover:text-amber-700'
                          }`}
                          title="Late"
                        >
                          L
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStudentStatus(student.id, 'EXCUSED')}
                          className={`w-8 h-8 rounded-lg font-bold transition-all ${
                            student.status === 'EXCUSED'
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-500 hover:bg-blue-100 hover:text-blue-700'
                          }`}
                          title="Excused / On Leave"
                        >
                          E
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  BarChart3, 
  Download, 
  Printer, 
  FileSpreadsheet, 
  ArrowLeft, 
  Calendar, 
  CheckCircle2, 
  Search,
  Filter
} from 'lucide-react';

export const ReportsPage = ({ setCurrentPath }) => {
  const { currentUser, history, subjects, roster, overallAttendancePercentage } = useApp();
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('ALL');

  const filteredHistory = selectedSubjectFilter === 'ALL'
    ? history
    : history.filter(h => h.subject.includes(selectedSubjectFilter));

  // Generate downloadable CSV
  const handleExportCSV = () => {
    const headers = ["Roll No", "Student Name", "Gmail Address", "Avg Attendance (%)", "Status"];
    const rows = roster.map(s => {
      const cleanName = s.name.replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""');
      return [
        s.rollNo,
        `"${cleanName}"`,
        s.email,
        s.attendanceRate,
        s.attendanceRate >= 75 ? "ELIGIBLE" : "DEFICIT"
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `LJP_Attendance_Report_Sem5_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Top Header */}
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
              <BarChart3 className="w-6 h-6 text-indigo-600" />
              <span>Attendance Reports & Audit Logs</span>
            </h1>
            <p className="text-xs text-slate-500">
              Export certified GTU attendance records, student percentages, and deficiency logs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentUser?.role === 'FACULTY' && (
            <button
              onClick={handleExportCSV}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Roster CSV</span>
            </button>
          )}
          <button
            onClick={handlePrint}
            className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Sheet</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-slate-500">Filter Course:</span>
          <select
            value={selectedSubjectFilter}
            onChange={(e) => setSelectedSubjectFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Subjects</option>
            {subjects.map(s => (
              <option key={s.id} value={s.shortName}>{s.shortName} ({s.code})</option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500">
          Showing <strong className="text-slate-900">{filteredHistory.length}</strong> logged sessions
        </div>
      </div>

      {/* Past Attendance Sessions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Session Attendance History</h2>
          <span className="text-[11px] text-slate-400">Classroom Attendance Verification Logs</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Subject & Code</th>
                <th className="py-3 px-4">Faculty In-Charge</th>
                <th className="py-3 px-4 text-center">Present / Total</th>
                <th className="py-3 px-4 text-center">Percentage</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHistory.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-medium text-slate-600">
                    {item.date}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{item.subject}</p>
                    <span className="text-[10px] text-slate-400 font-mono">{item.code}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700">
                    {item.takenBy}
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono">
                    {item.presentCount} / {item.total}
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono font-bold">
                    <span className={`px-2 py-0.5 rounded-full ${
                      item.percentage >= 75 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {item.percentage}%
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <span className="text-emerald-700 font-semibold text-[11px]">
                      Locked & Submitted
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complete Semester 5 Student Eligibility Roster (Visible Only to Faculty) */}
      {currentUser?.role === 'FACULTY' ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Current Semester 5 IT-A Eligibility Roster</h2>
              <p className="text-[11px] text-slate-400">Full audit table with GTU 75% cutoff indicator (Faculty Restricted)</p>
            </div>
            <button
              onClick={handleExportCSV}
              className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download Roster CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Roll</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Registered Gmail</th>
                  <th className="py-3 px-4 text-center">Avg Attendance</th>
                  <th className="py-3 px-4 text-right">GTU Eligibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roster.map((s) => {
                  const ok = s.attendanceRate >= 75;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-800">{s.rollNo}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{s.name}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{s.email}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold">
                        <span className={ok ? 'text-emerald-700' : 'text-rose-600'}>
                          {s.attendanceRate}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {ok ? 'ELIGIBLE' : 'DEFICIT (< 75%)'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* For Student / Parent: Personal Candidate Eligibility Certification */
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {currentUser?.role === 'PARENT' ? "Ward's GTU Examination Eligibility Status" : "Your GTU Examination Eligibility Status"}
              </h2>
              <p className="text-[11px] text-slate-400">Official individual GTU attendance certification report</p>
            </div>
            <span className={`self-start sm:self-auto px-3 py-1 rounded-full text-xs font-bold ${
              Number(overallAttendancePercentage) >= 75 
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                : 'bg-rose-100 text-rose-800 border border-rose-200'
            }`}>
              {Number(overallAttendancePercentage) >= 75 ? '✓ ELIGIBLE FOR GTU EXAMINATIONS' : '⚠️ ATTENDANCE DEFICIT (< 75%)'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[11px] text-slate-500 block font-medium">Candidate Name</span>
              <span className="font-bold text-slate-900 text-sm">{currentUser?.name || 'Shah Dhairya'}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[11px] text-slate-500 block font-medium">Roll No • Semester</span>
              <span className="font-bold text-slate-900 text-sm">{currentUser?.rollNo || '21IT042'} • Sem 5 IT-A</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[11px] text-slate-500 block font-medium">Current Aggregate</span>
              <span className={`font-extrabold text-sm ${Number(overallAttendancePercentage) >= 75 ? 'text-emerald-700' : 'text-rose-600'}`}>
                {overallAttendancePercentage}%
              </span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

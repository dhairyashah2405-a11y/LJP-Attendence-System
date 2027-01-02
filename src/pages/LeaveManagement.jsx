import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  FileText, 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  UploadCloud, 
  ArrowLeft, 
  AlertCircle,
  FileCheck,
  Send
} from 'lucide-react';

export const LeaveManagement = ({ setCurrentPath }) => {
  const { currentUser, leaves, applyLeave, reviewLeave, uploadLeaveDocument } = useApp();
  const [uploadedDocPath, setUploadedDocPath] = useState('');

  const [leaveType, setLeaveType] = useState('Medical Leave');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleApply = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!reason.trim()) return;

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      setErrorMsg('End date must be on or after the start date.');
      return;
    }

    const diffDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);

    applyLeave({
      type: leaveType,
      startDate,
      endDate,
      days: diffDays,
      reason: reason.trim(),
      documentUrl: uploadedDocPath || attachmentName || "supporting_document.pdf"
    });

    setReason('');
    setAttachmentName('');
    setUploadedDocPath('');
    setSuccessMsg('Leave application submitted successfully for faculty review!');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const isFacultyOrAdmin = currentUser?.role === 'FACULTY' || currentUser?.role === 'ADMIN';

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
              <FileText className="w-6 h-6 text-indigo-600" />
              <span>Leave & Exemption Management</span>
            </h1>
            <p className="text-xs text-slate-500">
              Apply for medical, duty, or casual leave and track faculty approvals
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Apply for Leave Form (For Students) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              Apply for Leave / Attendance Exemption
            </h2>
            <p className="text-xs text-slate-500">
              Approved leaves will not affect your 75% academic eligibility minimum.
            </p>
          </div>

          <form onSubmit={handleApply} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Leave Category</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
              >
                <option value="Medical Leave">Medical Leave (Doctor Certificate)</option>
                <option value="Duty Leave (Hackathon / Event)">Duty Leave (Hackathon / Competition)</option>
                <option value="Casual Leave">Casual Leave (Family Event)</option>
                <option value="Academic Leave">Academic Leave (Project Work / Seminar)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">From Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">To Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Reason Description</label>
              <textarea
                rows={3}
                placeholder="Specify the reason for absence..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              ></textarea>
            </div>

            {/* Document Upload */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Supporting Document (PDF / Image)</label>
              <label className="block border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:bg-slate-50 transition-colors cursor-pointer">
                <UploadCloud className="w-6 h-6 text-indigo-500 mx-auto mb-1" />
                <p className="text-[11px] text-slate-500">Tap to attach medical prescription or invitation letter</p>
                <span className="text-[10px] text-indigo-600 font-semibold">
                  {attachmentName ? `Attached: ${attachmentName}` : 'Optional: Attach PDF, JPG, or PNG'}
                </span>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setAttachmentName(file.name);
                      const res = await uploadLeaveDocument(file);
                      if (res?.success && res.path) {
                        setUploadedDocPath(res.path);
                      }
                    }
                  }}
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Application</span>
            </button>
          </form>
        </div>

        {/* Right Column: Applications History & Approval Queue */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isFacultyOrAdmin ? 'Leave Applications & Approvals Queue' : 'My Leave Applications'}
              </h2>
              <p className="text-xs text-slate-500">
                {leaves.length} Total records on file
              </p>
            </div>
            {isFacultyOrAdmin && (
              <span className="text-[11px] bg-indigo-50 text-indigo-700 font-bold px-2.5 py-1 rounded-full border border-indigo-200">
                Faculty Review Mode
              </span>
            )}
          </div>

          <div className="space-y-3">
            {leaves.map((item) => (
              <div 
                key={item.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-2.5 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{item.studentName}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.applicantRole === 'FACULTY'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {item.applicantRole === 'FACULTY' ? 'FACULTY' : 'STUDENT'}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                        {item.rollNo}
                      </span>
                    </div>
                    <p className="text-[11px] text-indigo-600 font-semibold mt-0.5">{item.type}</p>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    item.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                    item.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {item.status}
                  </span>
                </div>

                <p className="text-slate-600 text-xs bg-white p-2.5 rounded-lg border border-slate-100">
                  {item.reason}
                </p>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-200/60 text-slate-500 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono">{item.startDate} to {item.endDate} ({item.days} days)</span>
                    {item.reviewedBy && (
                      <span className="text-emerald-700 font-medium">• Reviewed by {item.reviewedBy}</span>
                    )}
                  </div>

                  {(currentUser?.role === 'ADMIN' || (currentUser?.role === 'FACULTY' && item.applicantRole !== 'FACULTY')) && item.status === 'PENDING' && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => reviewLeave(item.id, 'APPROVED')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold text-[11px] hover:bg-emerald-700 transition-colors cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => reviewLeave(item.id, 'REJECTED')}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold text-[11px] hover:bg-rose-700 transition-colors cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

        </div>

      </div>

    </div>
  );
};

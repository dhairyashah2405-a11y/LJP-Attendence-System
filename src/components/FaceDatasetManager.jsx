import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ScanFace, 
  Camera, 
  Upload, 
  Trash2, 
  Plus, 
  CheckCircle2, 
  AlertCircle, 
  Search, 
  Users, 
  Sparkles, 
  X, 
  Maximize2,
  RefreshCw,
  ShieldCheck,
  Eye
} from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { CameraCaptureModal } from './CameraCaptureModal';
import { readAndCompressImageFile } from '../utils/cameraApi';

export const FaceDatasetManager = ({ onSelectStudentToScan = null }) => {
  const { 
    roster = [], 
    faceDataset = {}, 
    addFaceToDataset, 
    removeFaceFromDataset 
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'ENROLLED' | 'PENDING'
  const [activeStudentModal, setActiveStudentModal] = useState(null);
  const [cameraModalStudent, setCameraModalStudent] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const fileInputRef = useRef(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  // Filter students based on search and enrollment status
  const filteredStudents = roster.filter(st => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = 
      !q ||
      st.name.toLowerCase().includes(q) ||
      st.rollNo.toLowerCase().includes(q) ||
      (st.email && st.email.toLowerCase().includes(q));

    const datasetEntry = faceDataset[st.id] || faceDataset[st.rollNo];
    const isEnrolled = datasetEntry && Array.isArray(datasetEntry.photos) && datasetEntry.photos.length > 0;

    if (filterMode === 'ENROLLED') return matchesSearch && isEnrolled;
    if (filterMode === 'PENDING') return matchesSearch && !isEnrolled;
    return matchesSearch;
  });

  const enrolledCount = roster.filter(st => {
    const entry = faceDataset[st.id] || faceDataset[st.rollNo];
    return entry && Array.isArray(entry.photos) && entry.photos.length > 0;
  }).length;

  // Handle File Upload from device
  const handleFileUpload = async (e, studentId) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const dataUrl = await readAndCompressImageFile(file, { maxWidth: 720, quality: 0.85 });
      addFaceToDataset(studentId, dataUrl);
      showToast('Face photo added successfully to dataset!');
      if (activeStudentModal && activeStudentModal.id === studentId) {
        const student = roster.find(s => s.id === studentId);
        setActiveStudentModal({ ...student });
      }
    } catch (err) {
      alert(err.message || 'Please upload a valid image file under 5MB.');
    }
  };

  // Open Webcam Snapshot Modal
  const openCameraModal = (student) => {
    setCameraModalStudent(student);
  };

  const closeCameraModal = () => {
    setCameraModalStudent(null);
  };

  // Quick seed sample face photos to remaining students
  const seedRemainingFaces = () => {
    const sampleAvatars = [
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=300&auto=format&fit=crop&q=80"
    ];

    roster.forEach((st, idx) => {
      const existing = faceDataset[st.id] || faceDataset[st.rollNo];
      if (!existing || !existing.photos || existing.photos.length === 0) {
        const photoUrl = sampleAvatars[idx % sampleAvatars.length];
        addFaceToDataset(st.id, photoUrl);
      }
    });

    showToast('Sample biometric face dataset populated for all students!');
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-slate-900 text-white border border-emerald-500/50 shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* Dataset Statistics Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Class Roster Total</span>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">{roster.length}</div>
            <p className="text-[11px] text-slate-500">Registered students</p>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-emerald-50/60 dark:bg-emerald-950/30 p-4 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/80 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Faces Enrolled</span>
            <div className="text-2xl font-black text-emerald-900 dark:text-emerald-300 mt-0.5">{enrolledCount}</div>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
              {roster.length > 0 ? Math.round((enrolledCount / roster.length) * 100) : 0}% Dataset Coverage
            </p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
            <ScanFace className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-amber-50/60 dark:bg-amber-950/30 p-4 rounded-2xl border border-amber-200/80 dark:border-amber-800/80 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">Pending Enrollment</span>
            <div className="text-2xl font-black text-amber-900 dark:text-amber-300 mt-0.5">{roster.length - enrolledCount}</div>
            <p className="text-[11px] text-amber-600 dark:text-amber-400">Require face capture</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300">
            <Camera className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Control Bar: Search, Filters & Quick Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student name or roll number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold focus:outline-none"
          >
            <option value="ALL">All Students ({roster.length})</option>
            <option value="ENROLLED">Enrolled in Dataset ({enrolledCount})</option>
            <option value="PENDING">Missing Photo ({roster.length - enrolledCount})</option>
          </select>
        </div>

        {roster.length - enrolledCount > 0 && (
          <button
            onClick={seedRemainingFaces}
            className="px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition-all border border-indigo-200 dark:border-indigo-800 flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Auto-Seed Sample Faces</span>
          </button>
        )}
      </div>

      {/* Students Dataset Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredStudents.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
            <ScanFace className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-xs font-semibold">No students found matching your criteria</p>
          </div>
        ) : (
          filteredStudents.map((st) => {
            const entry = faceDataset[st.id] || faceDataset[st.rollNo];
            const photos = entry?.photos || [];
            const isEnrolled = photos.length > 0;

            return (
              <div 
                key={st.id}
                className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:shadow-md transition-all flex flex-col justify-between space-y-3"
              >
                {/* Header: Student Info & Status */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {/* Primary Photo or Avatar */}
                    {isEnrolled ? (
                      <img 
                        src={photos[0]} 
                        alt={st.name} 
                        className="w-10 h-10 rounded-xl object-cover ring-2 ring-emerald-500/40 shadow-xs"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 border border-dashed border-slate-300 dark:border-slate-700">
                        <ScanFace className="w-5 h-5" />
                      </div>
                    )}
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-tight">
                        {st.name.replace(" (You)", "")}
                      </h4>
                      <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {st.rollNo} • {st.department || 'IT'}
                      </p>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    isEnrolled
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                  }`}>
                    {isEnrolled ? `${photos.length} Photo${photos.length > 1 ? 's' : ''}` : 'No Face Data'}
                  </span>
                </div>

                {/* Photo Previews Ribbon */}
                {isEnrolled && (
                  <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                    {photos.map((p, idx) => (
                      <div key={idx} className="relative group shrink-0">
                        <img 
                          src={p} 
                          alt={`Angle ${idx + 1}`} 
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700" 
                        />
                        <button
                          onClick={() => removeFaceFromDataset(st.id, idx)}
                          title="Remove this photo"
                          className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-rose-600 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shadow-xs cursor-pointer"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Actions: Snap, Upload */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2 text-xs">
                  {/* Snap Live from Webcam */}
                  <button
                    onClick={() => openCameraModal(st)}
                    className="flex-1 py-2 sm:py-1.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-[11px]"
                  >
                    <Camera className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Live Snap</span>
                  </button>

                  {/* Upload from Computer */}
                  <label className="flex-1 py-2 sm:py-1.5 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-[11px]">
                    <Upload className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Upload</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={(e) => handleFileUpload(e, st.id)}
                    />
                  </label>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Webcam Snapshot Capture Modal */}
      <CameraCaptureModal
        isOpen={Boolean(cameraModalStudent)}
        onClose={closeCameraModal}
        onCapture={(dataUrl) => {
          if (!cameraModalStudent) return;
          addFaceToDataset(cameraModalStudent.id, dataUrl);
          showToast(`Captured face photo for ${cameraModalStudent.name}!`);
        }}
        title={cameraModalStudent ? `Capture Face: ${cameraModalStudent.name}` : 'Capture Face'}
        subtitle={cameraModalStudent ? `${cameraModalStudent.name} (${cameraModalStudent.rollNo}) • Align face inside the oval` : ''}
        defaultFacingMode="user"
        guideOverlay={true}
      />
    </div>
  );
};

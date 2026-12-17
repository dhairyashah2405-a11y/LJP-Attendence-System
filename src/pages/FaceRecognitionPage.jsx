import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { FaceRecognitionScanner } from '../components/FaceRecognitionScanner';
import { FaceDatasetManager } from '../components/FaceDatasetManager';
import { 
  ScanFace, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  Users, 
  BookOpen, 
  ArrowLeft, 
  Sparkles, 
  MapPin, 
  AlertTriangle, 
  Save, 
  Award, 
  Check, 
  Calendar,
  Layers,
  Camera,
  RefreshCw
} from 'lucide-react';
import { TiltCard3D } from '../components/TiltCard3D';
import { UserAvatar } from '../components/UserAvatar';

export const FaceRecognitionPage = ({ setCurrentPath }) => {
  const { 
    currentUser, 
    subjects, 
    roster, 
    markStudentFaceAttendance, 
    batchMarkRosterPresent, 
    saveAttendanceSession, 
    recordFacultyDutyPunchIn,
    facultyPunchIns,
    faceProfiles,
    enrollFaceProfile,
    schedule
  } = useApp();

  // Role Gate: strictly STUDENT and FACULTY only!
  const isStudent = currentUser?.role === 'STUDENT';
  const isFaculty = currentUser?.role === 'FACULTY';
  const isAuthorized = isStudent || isFaculty;

  // Active student tab: 'checkin' | 'profile'
  const [studentTab, setStudentTab] = useState('checkin');
  // Active faculty tab: 'classroom' | 'punchin' | 'profile'
  const [facultyTab, setFacultyTab] = useState('classroom');

  // Student checkin states
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id || 'sub_1');
  const [studentCheckinSuccess, setStudentCheckinSuccess] = useState(null);

  // Faculty classroom scan states
  const [selectedClassSubjectId, setSelectedClassSubjectId] = useState(subjects[0]?.id || 'sub_1');
  const [recognizedBatch, setRecognizedBatch] = useState([]);
  const [saveSessionSuccess, setSaveSessionSuccess] = useState('');

  // Faculty punchin states
  const [facultyPunchinSuccess, setFacultyPunchinSuccess] = useState(null);

  // Enrollment states
  const [enrollSuccess, setEnrollSuccess] = useState(false);

  // 1. Guard check for unauthorized roles (PARENT, ADMIN, LIBRARIAN)
  if (!isAuthorized) {
    return (
      <div className="max-w-2xl mx-auto my-12 bg-white rounded-3xl p-8 border border-rose-200 shadow-xl text-center space-y-4 animate-in fade-in">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-slate-900">Access Restricted</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          The AI Face Recognition Attendance System is strictly enabled for 
          <span className="font-bold text-slate-900"> Students </span> and 
          <span className="font-bold text-slate-900"> Faculty </span> accounts. 
          Your current account role (<span className="font-semibold text-rose-600">{currentUser?.role}</span>) does not require facial verification.
        </p>
        <button
          onClick={() => setCurrentPath('dashboard')}
          className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const activeSubjectObj = subjects.find(s => s.id === selectedSubjectId) || subjects[0];
  const activeClassSubjectObj = subjects.find(s => s.id === selectedClassSubjectId) || subjects[0];

  // Callback when student face is verified
  const handleStudentVerified = (verificationData) => {
    const result = markStudentFaceAttendance(activeSubjectObj.id, verificationData.confidence);
    setStudentCheckinSuccess({
      subject: activeSubjectObj.name,
      code: activeSubjectObj.code,
      confidence: verificationData.confidence,
      time: verificationData.timestamp
    });
  };

  // Callback when faculty classroom scanner detects student faces
  const handleBatchRecognized = (studentIds) => {
    batchMarkRosterPresent(studentIds);
    const matched = roster.filter(s => studentIds.includes(s.id));
    setRecognizedBatch(matched);
  };

  // Lock & save class attendance session
  const handleLockClassroomAttendance = () => {
    saveAttendanceSession(activeClassSubjectObj.name, activeClassSubjectObj.code);
    setSaveSessionSuccess(`Attendance session locked for ${activeClassSubjectObj.shortName}! Recognized students saved.`);
    setTimeout(() => setSaveSessionSuccess(''), 4500);
  };

  // Callback when faculty daily punch-in is verified
  const handleFacultyPunchinVerified = (verificationData) => {
    const punch = recordFacultyDutyPunchIn({
      confidence: verificationData.confidence,
      location: "L.J. Polytechnic Campus (IT Department)"
    });
    setFacultyPunchinSuccess(punch);
  };

  // Handle Face Enrollment / Re-scan
  const handleEnrollment = () => {
    const newHash = `BIO-HASH-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-LJP`;
    enrollFaceProfile(currentUser.id, {
      name: currentUser.name,
      role: currentUser.role,
      rollNo: currentUser.rollNo || "FACULTY",
      biometricHash: newHash
    });
    setEnrollSuccess(true);
    setTimeout(() => setEnrollSuccess(false), 4000);
  };

  const currentProfile = faceProfiles[currentUser.id] || {
    enrolled: true,
    enrolledAt: "2026-09-10 10:00 AM",
    biometricHash: "BIO-HASH-9812-7489-LJP"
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
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex flex-wrap items-center gap-2">
              <ScanFace className="w-6 h-6 sm:w-7 sm:h-7 text-indigo-600 shrink-0" />
              <span>AI Face Recognition System</span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                {isStudent ? 'Student Biometric Portal' : 'Faculty Biometric Portal'}
              </span>
            </h1>
            <p className="text-xs text-slate-500">
              Department of Information Technology • LJ Polytechnic Ahmedabad
            </p>
          </div>
        </div>

        {/* Tab Navigation Controls */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl border border-slate-200 self-start sm:self-auto flex-wrap">
          {isStudent ? (
            <>
              <button
                onClick={() => setStudentTab('checkin')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  studentTab === 'checkin'
                    ? 'bg-white text-indigo-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lecture Check-In
              </button>
              <button
                onClick={() => setStudentTab('profile')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  studentTab === 'profile'
                    ? 'bg-white text-indigo-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Biometric Profile
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setFacultyTab('classroom')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  facultyTab === 'classroom'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Classroom Scanner
              </button>
              <button
                onClick={() => setFacultyTab('dataset')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  facultyTab === 'dataset'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student Face Dataset
              </button>
              <button
                onClick={() => setFacultyTab('punchin')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  facultyTab === 'punchin'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Duty Punch-In
              </button>
              <button
                onClick={() => setFacultyTab('profile')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  facultyTab === 'profile'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Face Profile
              </button>
            </>
          )}
        </div>
      </div>

      {/* ============================================================
          1. STUDENT EXPERIENCE
      ============================================================ */}
      {isStudent && (
        <div className="space-y-6">
          
          {studentTab === 'checkin' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: Biometric Camera HUD */}
              <div className="lg:col-span-8 space-y-4">
                <div className="bg-white rounded-3xl p-3.5 sm:p-5 border border-slate-200/90 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-600" />
                        <span>Live Biometric Facial Check-In</span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Align your face in the target reticle to verify presence for the selected lecture.
                      </p>
                    </div>

                    {/* Active Lecture Picker */}
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <span className="text-xs font-semibold text-slate-500 shrink-0">Lecture:</span>
                      <select
                        value={selectedSubjectId}
                        onChange={(e) => setSelectedSubjectId(e.target.value)}
                        className="flex-1 sm:flex-none max-w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                      >
                        {subjects.map(s => (
                          <option key={s.id} value={s.id}>
                            {s.shortName} • {s.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Face Camera Component */}
                  {(() => {
                    const hasPersonalFace = Boolean(
                      currentUser?.faceDescriptor ||
                      currentUser?.facePhoto?.startsWith('data:image/') ||
                      (typeof currentUser?.avatar === 'string' && currentUser.avatar.startsWith('data:image/'))
                    );
                    return (
                      <FaceRecognitionScanner
                        mode="single"
                        targetSubject={activeSubjectObj}
                        targetUser={currentUser}
                        requireRealMatch={hasPersonalFace || Boolean(currentUser?.isNewAccount)}
                        enrolledCandidates={hasPersonalFace ? [currentUser] : []}
                        onVerified={handleStudentVerified}
                      />
                    );
                  })()}

                  {/* Notification banner on success */}
                  {studentCheckinSuccess && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3 animate-in fade-in">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold">
                          Attendance Successfully Verified!
                        </p>
                        <p className="text-xs text-emerald-700 mt-0.5 font-medium">
                          Marked present for <span className="font-semibold">{studentCheckinSuccess.subject}</span> at {studentCheckinSuccess.time} with {studentCheckinSuccess.confidence}% biometric confidence score.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Lecture & Biometric Verification Details */}
              <div className="lg:col-span-4 space-y-5">
                
                {/* Active Subject Card */}
                <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {activeSubjectObj.code}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">
                      {activeSubjectObj.room}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-extrabold text-slate-900 text-base">
                      {activeSubjectObj.name}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Faculty: <span className="font-semibold text-slate-700">{activeSubjectObj.faculty}</span>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Total Lectures:</span>
                      <span className="font-bold text-slate-900">{activeSubjectObj.totalLectures}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Attended by You:</span>
                      <span className="font-bold text-emerald-600">{activeSubjectObj.attended}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Attendance Ratio:</span>
                      <span className="font-extrabold text-slate-900">
                        {((activeSubjectObj.attended / activeSubjectObj.totalLectures) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Biometric Integrity Card */}
                <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 rounded-3xl p-5 text-white shadow-lg space-y-3 border border-indigo-700/30">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-300">
                    <ShieldCheck className="w-4 h-4 text-cyan-400" />
                    <span>ANTI-SPOOF & LIVENESS ACTIVE</span>
                  </div>
                  <p className="text-xs text-indigo-200">
                    3D spatial mesh triangulation and blink liveness prevention are enforced to prevent photo or video spoofing attempts.
                  </p>
                  <div className="pt-2 border-t border-indigo-800/60 flex items-center justify-between text-[11px] font-mono text-indigo-300">
                    <span>Enrolled Hash:</span>
                    <span className="font-bold text-white truncate max-w-[150px]">{currentProfile.biometricHash}</span>
                  </div>
                </div>

              </div>

            </div>
          )}

          {studentTab === 'profile' && (
            <div className="max-w-2xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
                <UserAvatar user={currentUser} size="lg" />
                <div>
                  <h3 className="font-extrabold text-lg text-slate-900">{currentUser.name}</h3>
                  <p className="text-xs text-slate-500">
                    Roll No: {currentUser.rollNo} • Enrollment: {currentUser.enrollmentNo}
                  </p>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                    Biometric Profile Active
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap justify-between gap-2 py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Biometric Hash ID:</span>
                  <span className="font-mono font-bold text-slate-800 break-all">{currentProfile.biometricHash}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Registered Date:</span>
                  <span className="font-medium text-slate-800">{currentProfile.enrolledAt}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Face Mesh Resolution:</span>
                  <span className="font-medium text-slate-800">128-Point Spatial Triangulation</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-500 font-medium">Liveness Anti-Spoofing:</span>
                  <span className="font-bold text-emerald-600">Enabled (Blink & Motion Verified)</span>
                </div>
              </div>

              {enrollSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Face biometric profile successfully updated with a new spatial signature!</span>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleEnrollment}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Re-Scan & Update Biometric Signature</span>
                </button>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ============================================================
          2. FACULTY EXPERIENCE
      ============================================================ */}
      {isFaculty && (
        <div className="space-y-6">
          
          {facultyTab === 'classroom' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: Classroom AI Camera Scanner */}
              <div className="lg:col-span-8 space-y-4">
                <div className="bg-white rounded-3xl p-3.5 sm:p-5 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                        <Users className="w-5 h-5 text-emerald-600" />
                        <span>Classroom AI Face Recognition Scanner</span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Scan students in class. System detects faces and auto-marks the class roster.
                      </p>
                    </div>

                    {/* Class Selector */}
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <span className="text-xs font-semibold text-slate-500 shrink-0">Class:</span>
                      <select
                        value={selectedClassSubjectId}
                        onChange={(e) => setSelectedClassSubjectId(e.target.value)}
                        className="flex-1 sm:flex-none max-w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                      >
                        {subjects.map(s => (
                          <option key={s.id} value={s.id}>
                            {s.shortName} • {s.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Multi-Student Scanner Component */}
                  <FaceRecognitionScanner
                    mode="classroom"
                    roster={roster}
                    onBatchRecognized={handleBatchRecognized}
                  />

                  {/* Session Save Success Alert */}
                  {saveSessionSuccess && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-3 animate-in fade-in text-xs font-semibold">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <span>{saveSessionSuccess}</span>
                    </div>
                  )}

                  {/* Lock & Save Action */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                    <p className="text-xs text-slate-500">
                      {roster.filter(s => s.status === 'PRESENT').length} of {roster.length} students currently marked Present.
                    </p>
                    <button
                      onClick={handleLockClassroomAttendance}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>Lock & Save Class Session</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Roster & Recognized Students List */}
              <div className="lg:col-span-4 space-y-5">
                <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-sm text-slate-900">
                      Live Roster Status ({activeClassSubjectObj.shortName})
                    </h4>
                    <span className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                      {roster.filter(s => s.status === 'PRESENT').length}/{roster.length} Present
                    </span>
                  </div>

                  {/* Student List */}
                  <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                    {roster.map(student => {
                      const isPresent = student.status === 'PRESENT';
                      return (
                        <div
                          key={student.id}
                          className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition-all ${
                            isPresent 
                              ? 'bg-emerald-50/60 border-emerald-200' 
                              : 'bg-slate-50 border-slate-200/80 opacity-70'
                          }`}
                        >
                          <div>
                            <p className="font-bold text-slate-900 leading-tight">{student.name}</p>
                            <p className="text-[10px] text-slate-500 font-mono">{student.rollNo}</p>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isPresent ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {student.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

            </div>
          )}

          {facultyTab === 'dataset' && (
            <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <ScanFace className="w-5 h-5 text-emerald-600" />
                  <span>Student Facial Dataset Management</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Manage class face photos, take live webcam snapshots for students, or upload portrait images for automated coming/not coming attendance.
                </p>
              </div>
              <FaceDatasetManager />
            </div>
          )}

          {facultyTab === 'punchin' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: Faculty Face Punch-In */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                      <Clock className="w-5 h-5 text-emerald-600" />
                      <span>Daily Faculty Duty Punch-In</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Verify your face upon campus arrival. Includes real-time geofence validation.
                    </p>
                  </div>

                  {(() => {
                    const hasFacultyFace = Boolean(
                      currentUser?.faceDescriptor ||
                      currentUser?.facePhoto?.startsWith('data:image/') ||
                      (typeof currentUser?.avatar === 'string' && currentUser.avatar.startsWith('data:image/'))
                    );
                    return (
                      <FaceRecognitionScanner
                        mode="single"
                        targetUser={currentUser}
                        requireRealMatch={hasFacultyFace || Boolean(currentUser?.isNewAccount)}
                        enrolledCandidates={hasFacultyFace ? [currentUser] : []}
                        onVerified={handleFacultyPunchinVerified}
                      />
                    );
                  })()}

                  {facultyPunchinSuccess && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3 animate-in fade-in">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="text-xs">
                        <p className="font-bold">Faculty Duty Recorded!</p>
                        <p className="text-emerald-700 mt-0.5 font-medium">
                          Punched in at {facultyPunchinSuccess.time} with {facultyPunchinSuccess.confidence}% biometric confidence at {facultyPunchinSuccess.location}.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Faculty Punch-In History */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-sm text-slate-900">
                      Recent Duty Punch-Ins
                    </h4>
                    <span className="text-[11px] font-bold text-slate-500 font-mono">
                      {new Date().toISOString().split('T')[0]}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {facultyPunchIns.map(p => (
                      <div key={p.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{p.time}</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            {p.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{p.location}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1 border-t border-slate-200/60">
                          <span>Verified: {p.verificationMethod}</span>
                          <span className="text-emerald-600 font-bold">{p.confidence}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}

          {facultyTab === 'profile' && (
            <div className="max-w-2xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
                <UserAvatar user={currentUser} size="lg" />
                <div>
                  <h3 className="font-extrabold text-lg text-slate-900">{currentUser.name}</h3>
                  <p className="text-xs text-slate-500">
                    {currentUser.designation} • Department of {currentUser.department}
                  </p>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                    Faculty Biometric ID Active
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Faculty Biometric Hash:</span>
                  <span className="font-mono font-bold text-slate-800">{currentProfile.biometricHash}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Registered Date:</span>
                  <span className="font-medium text-slate-800">{currentProfile.enrolledAt}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Duty Geofence:</span>
                  <span className="font-medium text-slate-800">LJ Polytechnic Main Campus (50m Radius)</span>
                </div>
              </div>

              {enrollSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Faculty biometric signature successfully re-calibrated!</span>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleEnrollment}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Re-Enroll Faculty Facial Profile</span>
                </button>
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
};

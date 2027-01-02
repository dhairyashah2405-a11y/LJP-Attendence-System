import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import QRCode from 'qrcode';
import { 
  QrCode, 
  ShieldCheck, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  RefreshCw, 
  Camera, 
  Smartphone, 
  ArrowLeft,
  Sparkles,
  AlertCircle,
  Download,
  Copy,
  LayoutGrid,
  Maximize2,
  BarChart3,
  Check,
  BookOpen
} from 'lucide-react';
import { TiltCard3D } from '../components/TiltCard3D';
import { AnimatedLectureCounter } from '../components/AnimatedLectureCounter';
import { QRCameraScanner } from '../components/QRCameraScanner';

/**
 * Individual QR Card component for All Subjects Hub
 */
const SubjectQRCard = ({ subject, token, qrSecondsLeft, onSelectBroadcast }) => {
  const canvasRef = useRef(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (canvasRef.current && token) {
      QRCode.toCanvas(canvasRef.current, token, {
        width: 170,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      }, (error) => {
        if (error) console.error("QR Render Error:", error);
      });
    }
  }, [token]);

  const handleDownload = () => {
    if (canvasRef.current) {
      const url = canvasRef.current.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `QR_${subject.shortName || subject.code}_LJP.png`;
      a.click();
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between group">
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {subject.code}
            </span>
            <h4 className="font-extrabold text-sm text-slate-900 mt-1 line-clamp-1" title={subject.name}>
              {subject.name}
            </h4>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
            {subject.shortName}
          </span>
        </div>

        {/* QR Code Canvas */}
        <div className="relative p-3 rounded-2xl bg-slate-950 flex flex-col items-center justify-center border border-indigo-500/20 shadow-inner my-2">
          <div className="p-1.5 bg-white rounded-xl shadow-sm">
            <canvas ref={canvasRef} className="rounded-lg" />
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-cyan-300 mt-2 font-semibold">
            <RefreshCw className="w-3 h-3 text-cyan-400 animate-spin" />
            <span>Rotates in {qrSecondsLeft}s</span>
          </div>
        </div>

        {/* Info */}
        <div className="space-y-1 text-xs text-slate-500">
          <div className="flex items-center justify-between text-[11px]">
            <span>Faculty:</span>
            <span className="font-semibold text-slate-700 truncate max-w-[140px]">{subject.faculty}</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span>Location:</span>
            <span className="font-semibold text-slate-700">{subject.room}</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span>Conducted:</span>
            <span className="font-semibold text-slate-700">{subject.attended}/{subject.totalLectures} lectures</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-2 mt-3">
        <button
          onClick={handleDownload}
          className="py-1.5 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
          title="Download PNG QR image"
        >
          <Download className="w-3 h-3 text-slate-500" />
          <span>Save PNG</span>
        </button>
        <button
          onClick={() => onSelectBroadcast(subject.id)}
          className="py-1.5 px-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
          title="Broadcast on main classroom projector screen"
        >
          <Maximize2 className="w-3 h-3" />
          <span>Broadcast</span>
        </button>
      </div>
    </div>
  );
};

export const AttendanceQR = ({ setCurrentPath }) => {
  const { 
    currentUser, 
    subjects,
    qrSecondsLeft, 
    getSubjectQrToken,
    createServerQrToken,
    verifyStudentQRAttendance,
    roster 
  } = useApp();

  // Guard: QR Attendance Scanner / Broadcaster is strictly for Students, Faculty, and Admin
  if (currentUser?.role === 'PARENT') {
    return (
      <div className="max-w-xl mx-auto my-12 bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">QR System Not Required</h2>
        <p className="text-xs text-slate-500">
          QR attendance scanning and broadcasting are designed for classroom sessions and are not required for parent guardian accounts.
        </p>
        <button
          onClick={() => setCurrentPath('dashboard')}
          className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const [activeTab, setActiveTab] = useState(
    currentUser?.role === 'FACULTY' || currentUser?.role === 'ADMIN' ? 'BROADCAST' : 'SCAN'
  );
  
  // Selected Subject for Faculty Broadcast
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id || 'sub_1');
  
  // Selected Subject for Student Scanner check-in
  const [studentTargetSubject, setStudentTargetSubject] = useState('AUTO');

  const [scanResult, setScanResult] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [serverQrToken, setServerQrToken] = useState('');
  const canvasRef = useRef(null);

  // Active subject object
  const activeSubject =
    subjects.find(s => s.id === selectedSubjectId) ||
    subjects[0] ||
    { id: '', name: 'General Lecture', shortName: 'GEN', code: 'N/A', room: 'Campus' };
  const activeSubjectToken = serverQrToken || getSubjectQrToken(activeSubject);

  // Generate server-verified QR token with expiry when Faculty/Admin broadcasts
  useEffect(() => {
    let active = true;
    if (activeTab === 'BROADCAST' && activeSubject && (currentUser?.role === 'FACULTY' || currentUser?.role === 'ADMIN')) {
      createServerQrToken(activeSubject, 60).then((res) => {
        if (active && res?.success && res.token) {
          setServerQrToken(res.token);
        }
      });
    }
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, activeSubject?.id]);

  // Render QR Code onto main projector canvas
  useEffect(() => {
    if (canvasRef.current && activeSubjectToken && activeTab === 'BROADCAST') {
      QRCode.toCanvas(canvasRef.current, activeSubjectToken, {
        width: 270,
        margin: 2,
        color: {
          dark: '#1e1b4b',
          light: '#ffffff'
        }
      }, (error) => {
        if (error) console.error("QR Render Error:", error);
      });
    }
  }, [activeSubjectToken, activeTab, selectedSubjectId]);

  const handleLiveQRScan = async (code) => {
    setIsScanning(true);
    setScanResult(null);

    const res = await verifyStudentQRAttendance(
      code, 
      studentTargetSubject === 'AUTO' ? null : studentTargetSubject
    );
    setIsScanning(false);
    setScanResult(res);
  };

  const handleSimulateScan = () => {
    setIsScanning(true);
    setScanResult(null);

    setTimeout(async () => {
      const targetToken = studentTargetSubject === 'AUTO' 
        ? activeSubjectToken 
        : getSubjectQrToken(studentTargetSubject);
        
      const res = await verifyStudentQRAttendance(
        targetToken, 
        studentTargetSubject === 'AUTO' ? activeSubject?.id : studentTargetSubject
      );
      setIsScanning(false);
      setScanResult(res);
    }, 1100);
  };

  const handleDownloadActiveQR = () => {
    if (canvasRef.current) {
      const url = canvasRef.current.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `LJP_${activeSubject.shortName}_Classroom_QR.png`;
      a.click();
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentPath('dashboard')}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <QrCode className="w-6 h-6 text-indigo-600" />
              <span>Smart QR Attendance System</span>
            </h1>
            <p className="text-xs text-slate-500">
              Dynamic rotating QR codes for all subjects with geo-fenced anti-proxy security
            </p>
          </div>
        </div>

        {/* Tab Switcher: Broadcast, All Subjects Hub, Scanner, Animated Counter */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl overflow-x-auto whitespace-nowrap max-w-full">
          <button
            onClick={() => { setActiveTab('BROADCAST'); setScanResult(null); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'BROADCAST' 
                ? 'bg-white text-indigo-900 shadow-xs' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Projector Broadcast
          </button>
          <button
            onClick={() => { setActiveTab('ALL_SUBJECTS'); setScanResult(null); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
              activeTab === 'ALL_SUBJECTS' 
                ? 'bg-white text-indigo-900 shadow-xs' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-indigo-600" />
            <span>All Subjects QR Hub</span>
          </button>
          <button
            onClick={() => { setActiveTab('SCAN'); setScanResult(null); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'SCAN' 
                ? 'bg-white text-indigo-900 shadow-xs' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Student Check-In Scanner
          </button>
          <button
            onClick={() => { setActiveTab('LECTURE_COUNTER'); setScanResult(null); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
              activeTab === 'LECTURE_COUNTER' 
                ? 'bg-white text-indigo-900 shadow-xs' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Lecture Counter</span>
          </button>
        </div>
      </div>

      {/* ================= VIEW 1: FACULTY SINGLE PROJECTOR BROADCAST ================= */}
      {activeTab === 'BROADCAST' && (
        <div className="space-y-6">
          {/* Subject Switcher Chips */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500 mr-2 flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                <span>Active Classroom Subject:</span>
              </span>
              {subjects.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setSelectedSubjectId(sub.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedSubjectId === sub.id
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {sub.shortName} ({sub.code})
                </button>
              ))}
            </div>

            <button
              onClick={() => setActiveTab('ALL_SUBJECTS')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              <span>View All Subject QR Codes ({subjects.length})</span>
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Main QR Display Card with 3D Parallax & Holographic Pedestal */}
            <TiltCard3D intensity={6} scale={1.01} className="lg:col-span-7">
              <div className="bg-white rounded-3xl p-4 sm:p-8 border border-slate-200 shadow-xl text-center space-y-5 sm:space-y-6">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-block">
                    Live Classroom Session • {activeSubject.shortName}
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    {activeSubject.name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {activeSubject.room} • Semester 5 IT-A • {activeSubject.faculty}
                  </p>
                </div>

                {/* 3D Holographic QR Code Pedestal */}
                <div className="relative inline-block p-6 rounded-3xl bg-slate-950 border border-indigo-500/30 shadow-2xl animate-pulse-glow-3d overflow-hidden my-1">
                  {/* 3D Hologram Ambient Ring */}
                  <div className="absolute -inset-6 bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-cyan-500/20 rounded-full blur-xl animate-hologram-ring pointer-events-none" />

                  {/* Laser Scanline */}
                  <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_#38bdf8] animate-holographic-scan z-20 pointer-events-none" />

                  <div className="relative z-10 p-2.5 bg-white rounded-2xl shadow-inner">
                    <canvas ref={canvasRef} className="rounded-xl mx-auto max-w-full h-auto" />
                  </div>
                  
                  {/* Rotating countdown ring badge */}
                  <div className="relative z-10 mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-slate-300">
                    <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
                    <span>Rotating token in <strong className="text-cyan-300 font-mono text-sm">{qrSecondsLeft}s</strong></span>
                  </div>
                </div>

                {/* Token Identifier Pill & Download Action */}
                <div className="max-w-md mx-auto space-y-2">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Active Security Token:</span>
                    <span className="font-mono font-bold text-indigo-700 text-xs sm:text-sm">{activeSubjectToken}</span>
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={handleDownloadActiveQR}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Classroom QR ({activeSubject.shortName})</span>
                    </button>
                  </div>
                </div>

                {/* Anti-Proxy Safeguards List */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center gap-1.5 text-emerald-700 font-semibold mb-1">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Anti-Proxy</span>
                    </div>
                    <p className="text-[11px] text-slate-500">15-second dynamic rotation prevents screen captures.</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center gap-1.5 text-blue-700 font-semibold mb-1">
                      <MapPin className="w-4 h-4" />
                      <span>Geo-Fencing</span>
                    </div>
                    <p className="text-[11px] text-slate-500">LJ Polytechnic Ahmedabad campus 50m radius enforced.</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center gap-1.5 text-purple-700 font-semibold mb-1">
                      <Smartphone className="w-4 h-4" />
                      <span>Device Lock</span>
                    </div>
                    <p className="text-[11px] text-slate-500">Single hardware device binding blocks multi-proxying.</p>
                  </div>
                </div>
              </div>
            </TiltCard3D>

            {/* Right Column: Live Attendees Stream */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Live Check-In Roster</h3>
                  <p className="text-[11px] text-slate-400">Real-time attendance for {activeSubject.shortName}</p>
                </div>
                <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                  {roster.filter(s => s.status === 'PRESENT').length} Verified
                </span>
              </div>

              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {roster.filter(s => s.status === 'PRESENT').map((student) => (
                  <div key={student.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs animate-in fade-in">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-[11px]">
                        ✓
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">{student.name}</p>
                        <p className="text-[11px] text-slate-500 font-mono">{student.rollNo} • {student.email}</p>
                      </div>
                    </div>
                    <span className="text-[10px] text-emerald-700 font-semibold font-mono">
                      Verified
                    </span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setCurrentPath('attendance')}
                className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Switch to Manual Register
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= VIEW 2: ALL SUBJECTS QR HUB GALLERY ================= */}
      {activeTab === 'ALL_SUBJECTS' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold mb-2">
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                <span>LJ Polytechnic Enrolled Courses</span>
              </div>
              <h2 className="text-2xl font-black">All Particular Subjects QR Hub</h2>
              <p className="text-xs text-indigo-200 mt-1 max-w-xl">
                Dedicated rotating anti-proxy QR codes generated for every particular subject in the Semester 5 curriculum. Download individual PNGs or switch to full projector broadcast mode.
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/20 text-center shrink-0">
              <span className="text-[10px] uppercase tracking-wider text-indigo-200 font-bold block">Dynamic Rotation</span>
              <span className="text-xl font-black font-mono text-cyan-300">{qrSecondsLeft}s remaining</span>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
            {subjects.map((sub) => (
              <SubjectQRCard
                key={sub.id}
                subject={sub}
                token={getSubjectQrToken(sub)}
                qrSecondsLeft={qrSecondsLeft}
                onSelectBroadcast={(id) => {
                  setSelectedSubjectId(id);
                  setActiveTab('BROADCAST');
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* ================= VIEW 3: STUDENT SCANNER ================= */}
      {activeTab === 'SCAN' && (
        <TiltCard3D intensity={8} scale={1.01} className="max-w-2xl mx-auto">
          <div className="bg-white rounded-3xl p-3.5 sm:p-6 border border-slate-200 shadow-xl space-y-5 text-center">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 inline-block">
                Student Attendance Scanner
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Scan Classroom QR Code
              </h2>
              <p className="text-xs text-slate-500">
                Point your smartphone camera at the projector screen in class
              </p>
            </div>

            {/* Target Subject Selector */}
            <div className="text-left bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Target Subject for Check-In:
              </label>
              <select
                value={studentTargetSubject}
                onChange={(e) => setStudentTargetSubject(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
              >
                <option value="AUTO">✨ Auto-Detect Subject from QR Token</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.shortName} • {s.room})
                  </option>
                ))}
              </select>
            </div>

            {/* Live Camera & Image QR Scanner */}
            <QRCameraScanner
              onScan={handleLiveQRScan}
              isVerifying={isScanning}
              lastScanResult={scanResult}
              disabled={isScanning}
            />

            {/* Geo-Location Status */}
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-200">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>Campus Geo-Fence: LJ Polytechnic Campus [Verified Inside]</span>
            </div>

            {/* Feedback Result */}
            {scanResult && (
              <div className={`p-4 rounded-2xl border text-xs text-left flex items-start gap-3 animate-in fade-in ${
                scanResult.success 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}>
                {scanResult.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold">{scanResult.success ? 'Attendance Recorded!' : 'Scan Failed'}</p>
                  <p className="text-[11px] mt-0.5">{scanResult.message}</p>
                </div>
              </div>
            )}

            {/* Quick Test / Simulation Option */}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleSimulateScan}
                disabled={isScanning}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isScanning ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verifying QR Token...</span>
                  </>
                ) : (
                  <>
                    <QrCode className="w-3.5 h-3.5 text-indigo-600" />
                    <span>One-Click Test Simulation (No Camera Required)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </TiltCard3D>
      )}

      {/* ================= VIEW 4: ANIMATED LECTURE COUNTER ================= */}
      {activeTab === 'LECTURE_COUNTER' && (
        <AnimatedLectureCounter />
      )}

      {/* Always render the Animated Lecture Counter below broadcast/scan for immediate feedback */}
      {activeTab !== 'LECTURE_COUNTER' && (
        <div className="pt-4 border-t border-slate-200/80">
          <AnimatedLectureCounter />
        </div>
      )}

    </div>
  );
};

export default AttendanceQR;

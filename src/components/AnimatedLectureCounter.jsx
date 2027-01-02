import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { AnimatedCounter } from './AnimatedCounter';
import { 
  Sparkles, 
  RotateCcw, 
  TrendingUp, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  BookOpen, 
  Award,
  Zap,
  ChevronDown,
  ChevronUp,
  BarChart3
} from 'lucide-react';

/**
 * AnimatedLectureCounter
 * Visually counts attendance across all lectures and each particular subject
 * with smooth count-up physics, SVG radial gauge, and lecture bead visualizations.
 */
export const AnimatedLectureCounter = ({ onAttendLecture }) => {
  const { 
    subjects, 
    totalAttendedLectures, 
    totalConductedLectures, 
    overallAttendancePercentage,
    recordLectureAttendance
  } = useApp();

  // Animation trigger key for replay effect
  const [triggerKey, setTriggerKey] = useState(0);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('ALL');
  const [expandedSubject, setExpandedSubject] = useState(null);
  const [justAttendedSub, setJustAttendedSub] = useState(null);

  // SVG Radial Gauge calculation
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const pctValue = Math.min(100, Math.max(0, Number(overallAttendancePercentage) || 0));
  const strokeDashoffset = circumference - (pctValue / 100) * circumference;

  const handleReplay = () => {
    setTriggerKey(prev => prev + 1);
  };

  const handleSimulateAttend = (subjectId) => {
    if (recordLectureAttendance) {
      recordLectureAttendance(subjectId);
    }
    setJustAttendedSub(subjectId);
    setTriggerKey(prev => prev + 1);
    setTimeout(() => {
      setJustAttendedSub(null);
    }, 2500);
  };

  const filteredSubjects = selectedSubjectFilter === 'ALL' 
    ? subjects 
    : subjects.filter(s => s.id === selectedSubjectFilter);

  const totalMissed = Math.max(0, totalConductedLectures - totalAttendedLectures);
  const isEligible = Number(overallAttendancePercentage) >= 75;

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xl space-y-8 animate-in fade-in duration-300 relative overflow-hidden">
      
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-72 h-72 bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* Header section with Replay & Info */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
            <span>Interactive Real-Time Tally</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Animated Lecture Attendance Counter</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Live animated odometer tallying all lectures, attendance benchmarks, and exam eligibility
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleReplay}
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
            title="Replay count animation from zero"
          >
            <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
            <span>Replay Counting</span>
          </button>
        </div>
      </div>

      {/* Top Main Animated Metrics Display */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
        
        {/* Metric 1: Overall Percentage with Animated Radial Ring */}
        <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white rounded-2xl p-5 shadow-lg flex items-center justify-between gap-4 border border-indigo-900/50">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300/90 block">
              Overall Attendance Rate
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <AnimatedCounter
                key={`pct-${triggerKey}`}
                value={overallAttendancePercentage}
                decimals={1}
                suffix="%"
                duration={1400}
                triggerKey={triggerKey}
                className="text-3xl font-extrabold text-white"
              />
            </div>
            <span className={`inline-block mt-2 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
              isEligible ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
            }`}>
              {isEligible ? 'Exam Eligible (≥75%)' : 'Attendance Deficit'}
            </span>
          </div>

          {/* SVG Animated Circular Gauge */}
          <div className="relative w-20 h-20 shrink-0">
            <svg className="w-20 h-20 -rotate-90 transform" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                className="stroke-slate-800"
                strokeWidth="8"
                fill="transparent"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                className={`transition-all duration-1000 ease-out ${
                  isEligible ? 'stroke-emerald-400' : 'stroke-rose-400'
                }`}
                strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <Award className={`w-5 h-5 ${isEligible ? 'text-emerald-400' : 'text-rose-400'}`} />
            </div>
          </div>
        </div>

        {/* Metric 2: Attended Lectures */}
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Lectures Attended
            </span>
            <span className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-1.5">
              <AnimatedCounter
                key={`att-${triggerKey}`}
                value={totalAttendedLectures}
                duration={1200}
                triggerKey={triggerKey}
                className="text-3xl font-extrabold text-emerald-950"
              />
              <span className="text-xs text-emerald-700 font-semibold font-mono">Present</span>
            </div>
            <p className="text-[11px] text-emerald-700 mt-1">
              Verified sessions across all 5 courses
            </p>
          </div>
        </div>

        {/* Metric 3: Total Conducted Lectures */}
        <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Total Conducted
            </span>
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-1.5">
              <AnimatedCounter
                key={`tot-${triggerKey}`}
                value={totalConductedLectures}
                duration={1100}
                triggerKey={triggerKey}
                className="text-3xl font-extrabold text-slate-900"
              />
              <span className="text-xs text-slate-500 font-semibold font-mono">Lectures</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Timetable hours delivered to date
            </p>
          </div>
        </div>

        {/* Metric 4: Missed Lectures */}
        <div className="bg-rose-50/70 border border-rose-200/80 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800">
              Missed / Absent
            </span>
            <span className="p-2 rounded-xl bg-rose-100 text-rose-700">
              <XCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-1.5">
              <AnimatedCounter
                key={`mis-${triggerKey}`}
                value={totalMissed}
                duration={1300}
                triggerKey={triggerKey}
                className="text-3xl font-extrabold text-rose-950"
              />
              <span className="text-xs text-rose-700 font-semibold font-mono">Missed</span>
            </div>
            <p className="text-[11px] text-rose-600 mt-1">
              {isEligible ? 'Safe within bunk allowance' : 'Action required: submit medical leave'}
            </p>
          </div>
        </div>

      </div>

      {/* Filter Chips by Subject */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-500 mr-2 flex items-center gap-1">
            <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Filter Subject:</span>
          </span>
          <button
            onClick={() => setSelectedSubjectFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              selectedSubjectFilter === 'ALL'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Subjects ({subjects.length})
          </button>
          {subjects.map(s => (
            <button
              key={s.id}
              onClick={() => setSelectedSubjectFilter(s.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedSubjectFilter === s.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s.shortName}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-400">
          Click any subject to inspect individual lecture matrix
        </span>
      </div>

      {/* Subject-Wise Animated Lecture Cards Grid */}
      <div className="space-y-4">
        {filteredSubjects.map((sub, index) => {
          const subPct = sub.totalLectures > 0 
            ? ((sub.attended / sub.totalLectures) * 100).toFixed(1)
            : 0;
          const subEligible = Number(subPct) >= 75;
          const isExpanded = expandedSubject === sub.id;
          const isJustAttended = justAttendedSub === sub.id;

          // Generate simulated lecture beads array
          const lectureBeads = Array.from({ length: sub.totalLectures }, (_, i) => {
            const lectureNum = i + 1;
            const isAttended = lectureNum <= sub.attended;
            const isLatest = lectureNum === sub.totalLectures;
            return {
              num: lectureNum,
              attended: isAttended,
              isLatest: isLatest
            };
          });

          return (
            <div
              key={sub.id}
              className={`rounded-2xl p-5 border transition-all duration-300 ${
                isJustAttended
                  ? 'bg-emerald-50/80 border-emerald-400 shadow-lg scale-[1.005]'
                  : 'bg-slate-50/70 hover:bg-white border-slate-200 shadow-xs hover:shadow-md'
              }`}
            >
              {/* Header row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-200/80 text-slate-800">
                      {sub.code}
                    </span>
                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                      {sub.name}
                    </h3>
                    <span className="text-xs font-bold text-slate-400">
                      ({sub.shortName})
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Faculty: <strong className="text-slate-700">{sub.faculty}</strong> • Room: {sub.room} • Credits: {sub.credits}
                  </p>
                </div>

                {/* Right side stats + Interactive simulate count button */}
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="flex items-baseline justify-end gap-1">
                      <AnimatedCounter
                        key={`${sub.id}-pct-${triggerKey}`}
                        value={subPct}
                        decimals={1}
                        suffix="%"
                        duration={1200 + index * 100}
                        triggerKey={triggerKey}
                        className={`text-2xl font-black ${
                          subEligible ? 'text-slate-900' : 'text-rose-600'
                        }`}
                      />
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      <AnimatedCounter
                        key={`${sub.id}-att-${triggerKey}`}
                        value={sub.attended}
                        duration={1000 + index * 100}
                        triggerKey={triggerKey}
                        className="font-bold text-slate-800"
                      />
                      {' / '}
                      <AnimatedCounter
                        key={`${sub.id}-tot-${triggerKey}`}
                        value={sub.totalLectures}
                        duration={1000 + index * 100}
                        triggerKey={triggerKey}
                        className="font-bold text-slate-600"
                      />
                      {' lectures'}
                    </div>
                  </div>

                  {/* Simulate Attend Button */}
                  <button
                    onClick={() => handleSimulateAttend(sub.id)}
                    className="px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
                    title={`Count +1 lecture attendance for ${sub.shortName}`}
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    <span>Count +1</span>
                  </button>

                  {/* Toggle Lecture Matrix button */}
                  <button
                    onClick={() => setExpandedSubject(isExpanded ? null : sub.id)}
                    className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                    title={isExpanded ? 'Collapse lecture matrix' : 'Expand lecture matrix'}
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full bg-slate-200/80 rounded-full h-2.5 mt-4 overflow-hidden relative">
                <div
                  className={`h-2.5 rounded-full transition-all duration-1000 ease-out ${
                    Number(subPct) >= 80 ? 'bg-gradient-to-r from-emerald-500 to-teal-500' :
                    Number(subPct) >= 75 ? 'bg-gradient-to-r from-indigo-500 to-blue-500' :
                    'bg-gradient-to-r from-rose-500 to-red-500'
                  }`}
                  style={{ width: `${Math.min(100, subPct)}%` }}
                />
              </div>

              {/* Expanded Lecture Beads Visualizer */}
              {isExpanded && (
                <div className="mt-5 pt-4 border-t border-slate-200/80 space-y-3 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Lecture-by-Lecture Attendance Timeline Matrix ({sub.totalLectures} Total Sessions)</span>
                    </span>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 font-medium">
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Attended ({sub.attended})
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block" /> Missed ({sub.totalLectures - sub.attended})
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block animate-ping" /> Today's Session
                      </span>
                    </div>
                  </div>

                  {/* Beads Grid with staggered animations */}
                  <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-14 lg:grid-cols-21 gap-2 pt-1">
                    {lectureBeads.map((bead) => (
                      <div
                        key={bead.num}
                        className={`h-7 rounded-lg text-[10px] font-bold font-mono flex items-center justify-center transition-all cursor-pointer hover:scale-110 shadow-xs ${
                          bead.attended
                            ? 'bg-emerald-500 text-white shadow-emerald-500/20'
                            : 'bg-rose-100 text-rose-700 border border-rose-300'
                        } ${bead.isLatest ? 'ring-2 ring-cyan-400 ring-offset-1 animate-pulse' : ''}`}
                        title={`Lecture #${bead.num}: ${bead.attended ? 'Attended' : 'Absent'}`}
                      >
                        {bead.num}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

    </div>
  );
};

export default AnimatedLectureCounter;

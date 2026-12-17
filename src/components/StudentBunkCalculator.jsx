import React, { useState } from 'react';
import { 
  Calculator, 
  Sparkles, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  Minus, 
  Plus, 
  RotateCcw,
  ShieldCheck,
  Zap
} from 'lucide-react';

export const StudentBunkCalculator = ({ currentAttended, currentTotal, studentName }) => {
  const [attended, setAttended] = useState(currentAttended || 112);
  const [total, setTotal] = useState(currentTotal || 135);

  // Simulation offsets
  const [simMissed, setSimMissed] = useState(0);
  const [simAttended, setSimAttended] = useState(0);
  const [targetGoal, setTargetGoal] = useState(80); // Target % to achieve

  // Base current percentage
  const basePct = total > 0 ? (attended / total) * 100 : 0;

  // Simulated projected percentage
  const projAttended = attended + simAttended;
  const projTotal = total + simMissed + simAttended;
  const projPct = projTotal > 0 ? (projAttended / projTotal) * 100 : 0;

  // Maximum safe lectures to miss without dropping below 75%
  // (attended) / (total + x) >= 0.75  => attended >= 0.75*(total + x) => 0.75*x <= attended - 0.75*total => x <= (attended - 0.75*total)/0.75
  const maxSafeToBunk = Math.max(0, Math.floor((attended - 0.75 * total) / 0.75));

  // Required consecutive lectures to reach targetGoal %
  // (attended + y) / (total + y) >= targetGoal/100
  // (attended + y) >= (targetGoal/100)*(total + y)
  // y*(1 - targetGoal/100) >= (targetGoal/100)*total - attended
  const targetFraction = targetGoal / 100;
  let neededForTarget = 0;
  if (basePct < targetGoal) {
    if (targetFraction < 1) {
      neededForTarget = Math.max(0, Math.ceil((targetFraction * total - attended) / (1 - targetFraction)));
    } else {
      neededForTarget = 99;
    }
  }

  const isProjectedEligible = projPct >= 75.0;

  const handleResetSimulation = () => {
    setSimMissed(0);
    setSimAttended(0);
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Calculator className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Attendance Goal & Bunk Calculator (Bunkology)
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Simulate future lecture attendance, calculate safe skip limits, and plan GTU 75% exam compliance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleResetSimulation}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Simulation</span>
          </button>
        </div>
      </div>

      {/* Main KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Card 1: Safe Bunk Limit */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent border border-emerald-500/30 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Safe Skip Buffer
            </span>
            <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-emerald-700 font-mono">
              {maxSafeToBunk}
            </span>
            <span className="text-xs font-semibold text-emerald-800">classes can be skipped</span>
          </div>

          <p className="text-[11px] text-slate-600 leading-relaxed">
            {maxSafeToBunk > 0 ? (
              <>You can miss up to <strong>{maxSafeToBunk} more lectures</strong> consecutively and still maintain above the mandatory 75.0% GTU threshold.</>
            ) : (
              <span className="text-rose-600 font-semibold">Zero cushion left. You cannot afford to miss any upcoming class without falling below 75%.</span>
            )}
          </p>
        </div>

        {/* Card 2: Projected Attendance */}
        <div className={`p-5 rounded-2xl border transition-all space-y-2 ${
          isProjectedEligible 
            ? 'bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-transparent border-blue-500/30' 
            : 'bg-gradient-to-br from-rose-500/10 via-orange-500/5 to-transparent border-rose-500/30'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isProjectedEligible ? 'text-blue-800' : 'text-rose-800'}`}>
              Simulated Attendance
            </span>
            <span className={`p-1.5 rounded-lg ${isProjectedEligible ? 'bg-blue-500/20 text-blue-700' : 'bg-rose-500/20 text-rose-700'}`}>
              {isProjectedEligible ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-extrabold font-mono ${isProjectedEligible ? 'text-blue-700' : 'text-rose-600'}`}>
              {projPct.toFixed(1)}%
            </span>
            <span className="text-xs font-medium text-slate-500">
              ({projAttended} / {projTotal})
            </span>
          </div>

          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                projPct >= 85 ? 'bg-emerald-500' : projPct >= 75 ? 'bg-blue-600' : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(100, projPct)}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-600">
            Current Baseline: <strong className="font-mono">{basePct.toFixed(1)}%</strong> ({attended}/{total})
          </p>
        </div>

        {/* Card 3: Target Recovery Calculator */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-violet-500/10 via-purple-500/5 to-transparent border border-violet-500/30 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-violet-800 uppercase tracking-wider">
              Goal Target ({targetGoal}%)
            </span>
            <span className="p-1.5 rounded-lg bg-violet-500/20 text-violet-700">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-violet-700 font-mono">
              {basePct >= targetGoal ? 0 : neededForTarget}
            </span>
            <span className="text-xs font-semibold text-violet-800">
              {basePct >= targetGoal ? 'Goal already achieved!' : 'consecutive classes needed'}
            </span>
          </div>

          <p className="text-[11px] text-slate-600 leading-relaxed">
            {basePct >= targetGoal ? (
              <>Your current rate ({basePct.toFixed(1)}%) is already above your selected {targetGoal}% target!</>
            ) : (
              <>Must attend the next <strong>{neededForTarget} lectures without missing</strong> to reach {targetGoal}.0%.</>
            )}
          </p>
        </div>

      </div>

      {/* Interactive Sliders & Quick Simulators */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        
        {/* Simulator A: What happens if I miss lectures? */}
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4 text-rose-500" />
              <span>Simulate Skipping Next Lectures</span>
            </h3>
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800">
              +{simMissed} Missed
            </span>
          </div>

          <div className="space-y-2">
            <input 
              type="range"
              min="0"
              max="20"
              value={simMissed}
              onChange={(e) => setSimMissed(Number(e.target.value))}
              className="w-full accent-rose-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0 (No misses)</span>
              <span>10 classes</span>
              <span>20 classes</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSimMissed(prev => Math.max(0, prev - 1))}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setSimMissed(prev => prev + 1)}
              className="flex-1 py-2 rounded-xl bg-white border border-slate-200 hover:bg-rose-50 text-rose-700 font-bold text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Skip 1 More Lecture</span>
            </button>
          </div>
        </div>

        {/* Simulator B: What happens if I attend consecutive lectures? */}
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Simulate Attending Extra Lectures</span>
            </h3>
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              +{simAttended} Attended
            </span>
          </div>

          <div className="space-y-2">
            <input 
              type="range"
              min="0"
              max="30"
              value={simAttended}
              onChange={(e) => setSimAttended(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0 (None)</span>
              <span>15 classes</span>
              <span>30 classes</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSimAttended(prev => Math.max(0, prev - 1))}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setSimAttended(prev => prev + 1)}
              className="flex-1 py-2 rounded-xl bg-white border border-slate-200 hover:bg-emerald-50 text-emerald-700 font-bold text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Attend 1 Extra Lecture</span>
            </button>
          </div>
        </div>

      </div>

      {/* Target Goal Selector */}
      <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5">
          <span className="font-bold text-indigo-950">Set Your Target Attendance Goal:</span>
          <p className="text-[11px] text-indigo-800">Adjust your desired target to compute recovery lectures</p>
        </div>

        <div className="flex items-center gap-1.5">
          {[75, 80, 85, 90].map((t) => (
            <button
              key={t}
              onClick={() => setTargetGoal(t)}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                targetGoal === t 
                  ? 'bg-indigo-600 text-white shadow-xs' 
                  : 'bg-white hover:bg-indigo-100/70 text-indigo-900 border border-indigo-200'
              }`}
            >
              {t}%
            </button>
          ))}
        </div>
      </div>

    </div>
  );
};

import React, { useState } from 'react';
import { 
  ScanFace, 
  ShieldCheck, 
  GraduationCap, 
  Users, 
  Lock, 
  BarChart3, 
  CheckCircle2, 
  Clock, 
  FileText, 
  ArrowRight, 
  ChevronDown, 
  ChevronUp, 
  Sparkles, 
  Building2, 
  Phone, 
  Mail, 
  MapPin, 
  AlertTriangle,
  Award,
  Zap,
  Eye,
  FileSpreadsheet,
  Layers,
  ChevronRight
} from 'lucide-react';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { TiltCard3D } from '../components/TiltCard3D';

export const HomePage = ({ onNavigateToLogin }) => {
  // Active FAQ accordion state
  const [openFaq, setOpenFaq] = useState(0);

  // Contact form submission state
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const faqs = [
    {
      q: "How does the AI face recognition system ensure student privacy under the DPDP Act 2023?",
      a: "Our system strictly complies with India's Digital Personal Data Protection (DPDP) Act, 2023 and DPDP Rules, 2025. We never store raw facial photographs or biometric video streams. Instead, facial features are converted into 128-dimensional encrypted mathematical vector hashes (SHA-256 salted). Data is hosted securely with role-based access control and strict data retention limits."
    },
    {
      q: "Can a student spoof attendance using a printed photograph or smartphone replay video?",
      a: "No. The system incorporates Presentation Attack Detection (PAD) conforming to ISO/IEC 30107-3 and NIST guidelines. It performs real-time 3D spatial depth checks, natural micro-blinking verification, and active texture liveness analysis. Any 2D photo print or screen replay is flagged as a Presentation Attack and immediately blocked."
    },
    {
      q: "What happens if face recognition fails due to poor lighting or camera malfunction?",
      a: "The system provides an automated failover workflow. Faculty members have authorized access to take manual attendance or generate dynamic 15-second expiring classroom QR tokens. Every manual override is logged with a mandatory faculty digital signature for institutional audit integrity."
    },
    {
      q: "When are parents notified about their ward's presence or absence?",
      a: "Parents receive live, verified notifications only after the classroom attendance session has been officially locked and validated by the subject professor. To eliminate false alarms, entering the campus perimeter does not mark a student present until verified inside the assigned lecture hall."
    },
    {
      q: "How does the platform enforce the GTU mandatory 75% attendance rule?",
      a: "The dashboard continuously evaluates each student's semester quota. If a student drops below 75%, an automated 'Deficit Warning' alert is dispatched to both student and parent portals with calculated guidance on exactly how many consecutive classes must be attended to regain examination eligibility."
    }
  ];

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setContactSubmitted(true);
    setTimeout(() => {
      setContactSubmitted(false);
      setContactForm({ name: '', email: '', message: '' });
      alert("Thank you! Your institutional inquiry has been received. Our administration will contact you shortly.");
    }, 1200);
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-blue-600 selection:text-white">
      
      {/* 1. PUBLIC TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-50 bg-[#10243E]/95 backdrop-blur-md border-b border-slate-800 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            
            {/* Brand Logo */}
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
                <ScanFace className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xl tracking-tight text-white">SmartAttend</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-400/30">
                    AI Biometrics
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 font-medium">L.J. Polytechnic, Ahmedabad</p>
              </div>
            </div>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold tracking-wide text-slate-300">
              <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="hover:text-white transition-colors cursor-pointer">Home</button>
              <button onClick={() => scrollToSection('about')} className="hover:text-white transition-colors cursor-pointer">About Us</button>
              <button onClick={() => scrollToSection('features')} className="hover:text-white transition-colors cursor-pointer">Features</button>
              <button onClick={() => scrollToSection('how-it-works')} className="hover:text-white transition-colors cursor-pointer">How It Works</button>
              <button onClick={() => scrollToSection('portals')} className="hover:text-white transition-colors cursor-pointer">Portals</button>
              <button onClick={() => scrollToSection('security')} className="hover:text-white transition-colors cursor-pointer">Security & DPDP</button>
              <button onClick={() => scrollToSection('faq')} className="hover:text-white transition-colors cursor-pointer">FAQ</button>
              <button onClick={() => scrollToSection('contact')} className="hover:text-white transition-colors cursor-pointer">Contact Us</button>
            </nav>

            {/* Login CTA with quick dropdown / direct action */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => onNavigateToLogin('STUDENT')}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-200 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              >
                <span>Student Login</span>
              </button>

              <button
                onClick={() => onNavigateToLogin('STUDENT')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2 group cursor-pointer"
              >
                <span>Login to Portal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* 2. HERO SECTION WITH 3D ANIMATION */}
      <section className="relative bg-[#10243E] text-white overflow-hidden pt-12 pb-24 lg:pt-20 lg:pb-32">
        {/* 3D WebGL Canvas Layer */}
        <ThreeCanvas variant="hero3D" className="opacity-70 pointer-events-none" />

        {/* Ambient Glow Orbs */}
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[140px] pointer-events-none"></div>
        <div className="absolute bottom-10 right-1/4 w-[400px] h-[400px] bg-cyan-500/15 rounded-full blur-[120px] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>AI-Powered Biometric Campus Intelligence</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
                Smarter Attendance. <br />
                <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-teal-300 bg-clip-text text-transparent">
                  Faster Recognition.
                </span> <br />
                Better Education.
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
                An intelligent attendance management platform that uses AI-powered facial recognition to automate student attendance, provide real-time updates, and simplify academic monitoring for students, parents, faculty, and administration.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                <button
                  onClick={() => onNavigateToLogin('STUDENT')}
                  className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-sm shadow-xl shadow-blue-600/30 transition-all flex items-center gap-2 group cursor-pointer active:scale-95"
                >
                  <span>Login to Portal</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  onClick={() => scrollToSection('features')}
                  className="px-7 py-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-white font-bold text-sm shadow-md transition-all cursor-pointer"
                >
                  Explore Features
                </button>
              </div>

              {/* Trust Badges */}
              <div className="pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>DPDP Act 2023 Compliant</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                  <span>NIST Liveness Anti-Spoof</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-400" />
                  <span>GTU Affiliated Polytechnic</span>
                </div>
              </div>
            </div>

            {/* Right Interactive 3D Card Simulation */}
            <div className="lg:col-span-5 flex justify-center">
              <TiltCard3D intensity={15} scale={1.03} className="w-full max-w-md">
                <div className="bg-slate-900/90 border border-blue-500/30 rounded-3xl p-6 shadow-2xl backdrop-blur-xl space-y-5 relative overflow-hidden">
                  
                  {/* Glowing header banner */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                        Live Biometric Stream
                      </span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-400/30">
                      60 FPS • 128-Point Mesh
                    </span>
                  </div>

                  {/* Simulated 3D Face Wireframe Graphic */}
                  <div className="relative rounded-2xl bg-gradient-to-b from-slate-950 to-slate-900 p-6 border border-slate-800 flex flex-col items-center justify-center min-h-[220px]">
                    <div className="w-24 h-28 rounded-full border-2 border-dashed border-cyan-400 flex items-center justify-center relative animate-pulse">
                      <ScanFace className="w-14 h-14 text-cyan-300" />
                      <div className="absolute top-2 w-3 h-3 rounded-full bg-emerald-400"></div>
                      <div className="absolute bottom-2 w-3 h-3 rounded-full bg-cyan-400"></div>
                    </div>
                    <div className="mt-4 text-center">
                      <span className="text-xs font-mono text-cyan-300 font-bold block">
                        MATCH VERIFIED • 98.7% CONFIDENCE
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Shah Dhairya (21IT042) • ADA Lecture
                      </span>
                    </div>
                  </div>

                  {/* Telemetry pill row */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                    <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-300 flex justify-between">
                      <span className="text-slate-400">Latency:</span>
                      <span className="text-emerald-400 font-bold">18ms</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-300 flex justify-between">
                      <span className="text-slate-400">Liveness:</span>
                      <span className="text-cyan-400 font-bold">Passed (3D)</span>
                    </div>
                  </div>

                  {/* 1-Click Role Direct Launch */}
                  <div className="pt-2">
                    <span className="block text-[11px] font-semibold text-slate-400 mb-2 text-center uppercase tracking-wider">
                      Quick Portal Access
                    </span>
                    <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold">
                      <button onClick={() => onNavigateToLogin('STUDENT')} className="p-2 rounded-xl bg-blue-600/20 hover:bg-blue-600 text-blue-200 hover:text-white border border-blue-500/30 transition-all cursor-pointer">Student</button>
                      <button onClick={() => onNavigateToLogin('PARENT')} className="p-2 rounded-xl bg-amber-600/20 hover:bg-amber-600 text-amber-200 hover:text-white border border-amber-500/30 transition-all cursor-pointer">Parent</button>
                      <button onClick={() => onNavigateToLogin('FACULTY')} className="p-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-200 hover:text-white border border-emerald-500/30 transition-all cursor-pointer">Faculty</button>
                      <button onClick={() => onNavigateToLogin('ADMIN')} className="p-2 rounded-xl bg-purple-600/20 hover:bg-purple-600 text-purple-200 hover:text-white border border-purple-500/30 transition-all cursor-pointer">Admin</button>
                    </div>
                  </div>

                </div>
              </TiltCard3D>
            </div>

          </div>
        </div>
      </section>

      {/* 3. LIVE STATISTICS STRIP */}
      <section className="bg-white border-y border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <div className="space-y-1">
              <span className="text-3xl sm:text-4xl font-extrabold text-[#10243E] tracking-tight">1,080+</span>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Enrolled Students</p>
            </div>
            <div className="space-y-1">
              <span className="text-3xl sm:text-4xl font-extrabold text-blue-600 tracking-tight">98.4%</span>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recognition Accuracy</p>
            </div>
            <div className="space-y-1">
              <span className="text-3xl sm:text-4xl font-extrabold text-[#10243E] tracking-tight">5</span>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Engineering Programs</p>
            </div>
            <div className="space-y-1">
              <span className="text-3xl sm:text-4xl font-extrabold text-emerald-600 tracking-tight">&lt; 0.4s</span>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Verification Speed</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. ABOUT THE SYSTEM */}
      <section id="about" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              Institutional Excellence
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#10243E] tracking-tight">
              About the Smart Attendance Platform
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Designed specifically for modern engineering colleges and universities, SmartAttend replaces outdated paper rolls and easily bypassed proxy attendance with AI computer vision, presentation-attack liveness verification, and instant cloud ledger synchronization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white rounded-3xl p-7 border border-slate-200/80 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Zero Proxy Guarantee</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Biometric 3D facial triangulation prevents proxy marking, buddy-punching, or forged signatures, ensuring 100% genuine classroom presence.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/80 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">10-Second Batch Recognition</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Faculty can scan entire classroom rows simultaneously using our multi-face vision scanner, saving 15 minutes of lecture time every hour.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/80 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">GTU 75% Regulatory Compliance</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Automated eligibility algorithms track and warn students before semester cutoffs, facilitating swift condonation and leave verification.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CORE FEATURES SECTION */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              Platform Features
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#10243E] tracking-tight">
              Features Built for Every Stakeholder
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Purpose-built capabilities engineered to provide transparent, tamper-proof, and real-time attendance management.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            
            {/* Feature 1 */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <ScanFace className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">1. AI Face Recognition</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Automatically recognizes registered students and marks attendance for the correct active lecture in milliseconds.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">2. Real-Time Attendance Sync</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Updates attendance records immediately after successful verification, reflecting live on student, parent, and admin portals.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all space-y-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">3. Attendance Analytics</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Comprehensive daily, weekly, monthly, and semester-wise analytics with GTU 75% cutoff threshold indicators.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">4. Instant Parent Notifications</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sends verified attendance notifications and absence alerts to parents immediately after lecture verification is locked.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">5. Automatic Reports Export</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Download official GTU university reports in PDF and Excel formats with student-wise condonation calculations.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all space-y-3">
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center">
                <Eye className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">6. Face Liveness Detection</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Detects and blocks attempts to use printed photos, masks, or replayed videos through 3D presentation-attack verification.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* 6. HOW IT WORKS (4-STEP WORKFLOW) */}
      <section id="how-it-works" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              Architecture & Flow
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#10243E] tracking-tight">
              How the System Works in 4 Steps
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              A seamless, zero-friction verification pipeline from classroom entry to parent notification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Step 1 */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm relative space-y-3">
              <span className="text-3xl font-black text-blue-600 font-mono block">01</span>
              <h3 className="text-base font-bold text-slate-900">Face Registration</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Student biometric face geometry is captured once during admission and converted into an encrypted 128-d vector hash.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm relative space-y-3">
              <span className="text-3xl font-black text-blue-600 font-mono block">02</span>
              <h3 className="text-base font-bold text-slate-900">AI Camera Scan</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Faculty activates the classroom face recognition scanner, detecting students simultaneously across the lecture hall.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm relative space-y-3">
              <span className="text-3xl font-black text-blue-600 font-mono block">03</span>
              <h3 className="text-base font-bold text-slate-900">Liveness Verification</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Active presentation-attack detection validates depth and natural blinking, preventing spoof attempts and proxy attendance.
              </p>
            </div>

            {/* Step 4 */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm relative space-y-3">
              <span className="text-3xl font-black text-blue-600 font-mono block">04</span>
              <h3 className="text-base font-bold text-slate-900">Verified Sync & Alert</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Attendance locks to the official ledger and instant verified notifications are sent to parents and student dashboards.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* 7. DEDICATED USER PORTALS SHOWCASE */}
      <section id="portals" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              Role-Based Access Control
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#10243E] tracking-tight">
              Distinct Portals for Every Role
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              No generic shared views. Each user role enjoys dedicated features, specific permissions, and tailored information.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Student Portal Card */}
            <div className="bg-gradient-to-b from-blue-50/80 to-white rounded-3xl p-6 border border-blue-200/90 shadow-sm hover:shadow-xl transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Student Portal</h3>
                <ul className="text-xs text-slate-600 space-y-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>85% Total attendance & lecture count</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>View lectures marked via Face AI</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Daily timetable & lecture schedule</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Pending assignments & leave applications</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => onNavigateToLogin('STUDENT')}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Enter Student Portal</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Parent Portal Card */}
            <div className="bg-gradient-to-b from-amber-50/80 to-white rounded-3xl p-6 border border-amber-200/90 shadow-sm hover:shadow-xl transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Parent Portal</h3>
                <ul className="text-xs text-slate-600 space-y-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Child overview & GTU eligibility</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Live verified attendance notices</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Deficit alerts & monthly reports</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Direct faculty communication & marks</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => onNavigateToLogin('PARENT')}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Enter Parent Portal</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Faculty Portal Card */}
            <div className="bg-gradient-to-b from-emerald-50/80 to-white rounded-3xl p-6 border border-emerald-200/90 shadow-sm hover:shadow-xl transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                  <Users className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Faculty Portal</h3>
                <ul className="text-xs text-slate-600 space-y-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Prominent Face Recognition LIVE button</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Multi-student classroom AI recognition</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Student roster & manual corrections</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Leave approvals & subject management</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => onNavigateToLogin('FACULTY')}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Enter Faculty Portal</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Admin Portal Card */}
            <div className="bg-gradient-to-b from-purple-50/80 to-white rounded-3xl p-6 border border-purple-200/90 shadow-sm hover:shadow-xl transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-500/20">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Admin Portal</h3>
                <ul className="text-xs text-slate-600 space-y-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>College-wide telemetry & statistics</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>Manage students, faculty & parents</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>Biometric enrollment & failure logs</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>Audit logs, departments & policies</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => onNavigateToLogin('ADMIN')}
                className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Enter Admin Portal</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* 8. SECURITY & DPDP ACT COMPLIANCE */}
      <section id="security" className="py-20 bg-[#10243E] text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            <div className="lg:col-span-6 space-y-5">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 bg-cyan-950/60 px-3 py-1 rounded-full border border-cyan-800">
                Data Privacy & Compliance
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Institutional Security & DPDP Act 2023 Compliance
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Biometric facial data demands the highest regulatory safeguards. Our architecture is designed in strict adherence with India's Digital Personal Data Protection Act (DPDP Act, 2023) and NIST presentation-attack guidelines.
              </p>

              <div className="space-y-3 pt-2 text-xs">
                <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-900/60 border border-slate-800">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-white">No Raw Image Storage</h4>
                    <p className="text-slate-400 text-[11px] mt-0.5">Faces are instantly vectorized into 128-dimensional encrypted hashes. Raw photos are never stored on disk.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-900/60 border border-slate-800">
                  <Lock className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-white">Role-Based Access Control (RBAC)</h4>
                    <p className="text-slate-400 text-[11px] mt-0.5">Parents access only their linked child. Students cannot alter attendance. Administrative overrides are digitally audited.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-900/60 border border-slate-800">
                  <Eye className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-white">Liveness & Anti-Spoof Detection</h4>
                    <p className="text-slate-400 text-[11px] mt-0.5">3D presentation-attack verification prevents print, video, and mask replays with instant failure logging.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-cyan-400" />
                <span>Regulatory References</span>
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                SmartAttend adheres to the following national and global frameworks:
              </p>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-300">India DPDP Act 2023 & DPDP Rules 2025</span>
                  <span className="text-emerald-400 font-bold">Compliant</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-300">NIST Presentation Attack Detection (PAD)</span>
                  <span className="text-emerald-400 font-bold">Level 1 & 2</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-300">GTU Academic Attendance By-Laws</span>
                  <span className="text-emerald-400 font-bold">75% Cutoff</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-300">TLS 1.3 End-to-End Encryption</span>
                  <span className="text-emerald-400 font-bold">256-Bit AES</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 9. FREQUENTLY ASKED QUESTIONS (FAQ ACCORDION) */}
      <section id="faq" className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              Got Questions?
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#10243E] tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-slate-600">
              Clear answers regarding privacy, recognition speed, liveness, and institutional workflow.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full p-4 sm:p-5 text-left font-bold text-sm text-slate-900 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-100/50"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-blue-600 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-200/50 bg-white">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. CONTACT US SECTION */}
      <section id="contact" className="py-20 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            <div className="lg:col-span-5 space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                Get in Touch
              </span>
              <h2 className="text-3xl font-extrabold text-[#10243E] tracking-tight">
                Connect with LJ Polytechnic Administration
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Have questions about student enrolment, biometric registration, or institutional onboarding? Reach out to our campus office.
              </p>

              <div className="space-y-4 text-xs text-slate-700 pt-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold block text-slate-900">Campus Location</span>
                    <span>LJ Campus, S.G. Road, Ahmedabad, Gujarat 382210</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold block text-slate-900">Academic Office Helpline</span>
                    <span>+91 79 2685 0001 / +91 94280 12345</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold block text-slate-900">Official Portal Email</span>
                    <span>attendance.ljp@gmail.com</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7 bg-white rounded-3xl p-7 border border-slate-200 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-4">Send an Institutional Inquiry</h3>
              
              {contactSubmitted ? (
                <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-sm">Message Successfully Dispatched</h4>
                  <p className="text-xs text-emerald-700">Thank you for reaching out. We will respond within 24 business hours.</p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Your Full Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rajesh Shah"
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. rajesh@gmail.com"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Inquiry / Note</label>
                    <textarea
                      rows={4}
                      required
                      placeholder="Please enter your inquiry regarding attendance or system access..."
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                  >
                    Submit Inquiry
                  </button>
                </form>
              )}
            </div>

          </div>
        </div>
      </section>

      {/* 11. FOOTER */}
      <footer className="bg-[#10243E] text-slate-400 text-xs py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                <ScanFace className="w-6 h-6" />
              </div>
              <div>
                <span className="font-extrabold text-base text-white">SmartAttend</span>
                <span className="text-[10px] text-slate-400 block font-mono">L.J. Polytechnic (LJP) Attendance System</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
              <button onClick={() => onNavigateToLogin('STUDENT')} className="hover:text-white transition-colors cursor-pointer">Student Portal</button>
              <button onClick={() => onNavigateToLogin('PARENT')} className="hover:text-white transition-colors cursor-pointer">Parent Portal</button>
              <button onClick={() => onNavigateToLogin('FACULTY')} className="hover:text-white transition-colors cursor-pointer">Faculty Portal</button>
              <button onClick={() => onNavigateToLogin('ADMIN')} className="hover:text-white transition-colors cursor-pointer">Admin Suite</button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
            <span>© 2026 L.J. Polytechnic, Ahmedabad. Affiliated with Gujarat Technological University (GTU) & AICTE.</span>
            <span>Privacy Policy • Terms of Service • Biometric Data Retention</span>
          </div>
        </div>
      </footer>

    </div>
  );
};


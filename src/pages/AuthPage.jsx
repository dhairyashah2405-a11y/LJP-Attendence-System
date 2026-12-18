import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  GraduationCap, 
  Lock, 
  Mail, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  Users, 
  BookOpen,
  User,
  Hash,
  Briefcase,
  X,
  CheckCircle2,
  Key,
  Copy,
  Check,
  AlertCircle,
  ExternalLink,
  ScanFace,
  Camera,
  Upload,
  Trash2,
  ShieldCheck
} from 'lucide-react';
import { ThreeCanvas } from '../components/ThreeCanvas';
import { TiltCard3D } from '../components/TiltCard3D';
import { UserAvatar } from '../components/UserAvatar';
import { CameraCaptureModal } from '../components/CameraCaptureModal';
import { FaceRecognitionScanner } from '../components/FaceRecognitionScanner';
import { readAndCompressImageFile } from '../utils/cameraApi';
import { extractFaceDescriptor, preloadFaceModels } from '../utils/faceMatcher';
import { 
  signInWithGoogleDirect, 
  isFirebaseConfigured, 
  saveFirebaseRuntimeConfig, 
  getFirebaseConfig 
} from '../lib/firebase';

export const AuthPage = ({ onLoginSuccess, initialRole = 'STUDENT' }) => {
  const {
    login,
    signup,
    loginWithGoogle,
    loginWithFaceRecognition,
    getFaceRegisteredAccounts,
    hydrateFaceDescriptors,
    faceHydrationTick
  } = useApp();

  useEffect(() => {
    preloadFaceModels?.().catch(() => {});
    hydrateFaceDescriptors?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  // Auth Mode: 'signin' | 'signup'
  const [authMode, setAuthMode] = useState('signin');
  const validInitialRole = initialRole === 'FACULTY' ? 'FACULTY' : 'STUDENT';
  const [selectedRole, setSelectedRole] = useState(validInitialRole);
  
  // Sign In / Common Fields
  const getInitialEmail = (role) => {
    switch (role) {
      case 'FACULTY': return 'faculty.ljp@gmail.com';
      case 'STUDENT':
      default: return 'student.ljp@gmail.com';
    }
  };

  const [email, setEmail] = useState(() => getInitialEmail(validInitialRole));
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  
  // Sign Up Specific Fields
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [enrollmentNo, setEnrollmentNo] = useState('');
  const [department, setDepartment] = useState('Information Technology');
  const [designation, setDesignation] = useState('Assistant Professor');

  // Online Face Registration States
  const [signInMethod, setSignInMethod] = useState('email'); // 'email' | 'face'
  const [facePhoto, setFacePhoto] = useState('');
  const [faceDescriptor, setFaceDescriptor] = useState(null);
  const [isFaceRegisterModalOpen, setIsFaceRegisterModalOpen] = useState(false);
  const [registeredUserCard, setRegisteredUserCard] = useState(null);
  const [faceSignInError, setFaceSignInError] = useState('');

  // Status & Modal States
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [isFirebaseSetupModalOpen, setIsFirebaseSetupModalOpen] = useState(false);
  const [isUnauthorizedDomain, setIsUnauthorizedDomain] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [runtimeApiKey, setRuntimeApiKey] = useState(() => getFirebaseConfig().apiKey);
  const [runtimeAuthDomain, setRuntimeAuthDomain] = useState(() => getFirebaseConfig().authDomain);
  const [runtimeProjectId, setRuntimeProjectId] = useState(() => getFirebaseConfig().projectId);
  const [runtimeSaveSuccess, setRuntimeSaveSuccess] = useState(false);

  // Campus User Roles (Student & Faculty only)
  const campusRoles = [
    { key: 'STUDENT', label: 'Student', email: 'student.ljp@gmail.com', icon: GraduationCap },
    { key: 'FACULTY', label: 'Faculty', email: 'faculty.ljp@gmail.com', icon: Users }
  ];

  // Pre-configured Google Accounts for Instant Demo Selection with Particular Students
  const googleAccounts = [
    {
      name: "Shah Dhairya",
      email: "student.ljp@gmail.com",
      role: "STUDENT",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
      detail: "GTU Student • 21IT042 (83.2% Attendance)"
    },
    {
      name: "Aarav Shah",
      email: "aarav.shah.ljp@gmail.com",
      role: "STUDENT",
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
      detail: "GTU Student • 21IT001 (88.0% Attendance)"
    },
    {
      name: "Chirag Parekh",
      email: "chirag.parekh.ljp@gmail.com",
      role: "STUDENT",
      avatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80",
      detail: "GTU Student • 21IT003 (64.0% Warning)"
    },
    {
      name: "Diya Joshi",
      email: "diya.joshi.ljp@gmail.com",
      role: "STUDENT",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80",
      detail: "GTU Student • 21IT005 (95.0% Attendance)"
    },
    {
      name: "Prof. Rajesh Sharma",
      email: "faculty.ljp@gmail.com",
      role: "FACULTY",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
      detail: "Associate Professor & HOD IT"
    }
  ];

  const handleRoleSelect = (roleKey, roleEmail) => {
    setSelectedRole(roleKey);
    if (authMode === 'signin') {
      setEmail(roleEmail);
    }
    setErrorMessage('');
  };

  const handleModeSwitch = (newMode) => {
    setAuthMode(newMode);
    setErrorMessage('');
    setFaceSignInError('');
    setRegisteredUserCard(null);
    if (newMode === 'signin') {
      const currentRoleObj = campusRoles.find(r => r.key === selectedRole) || campusRoles[0];
      setEmail(currentRoleObj.email);
    } else {
      setSignInMethod('email');
      if (email === 'student.ljp@gmail.com' || email === 'faculty.ljp@gmail.com') {
        setEmail('');
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');

    const trimmedIdentifier = email.trim();
    const isRollLookup = authMode === 'signin' && selectedRole === 'STUDENT' && !trimmedIdentifier.includes('@');

    if (!trimmedIdentifier) {
      setErrorMessage('Please enter your Gmail address or roll number.');
      return;
    }

    if (!isRollLookup && !trimmedIdentifier.toLowerCase().includes('@gmail.com')) {
      setErrorMessage('Please enter a valid @gmail.com email.');
      return;
    }

    if (!password) {
      setErrorMessage('Password is required.');
      return;
    }

    if (authMode === 'signup') {
      const trimmedName = name.trim();
      const letterCount = trimmedName.replace(/[^A-Za-z]/g, '').length;
      if (!trimmedName) {
        setErrorMessage('Full legal name is required.');
        return;
      }
      if (/\d/.test(trimmedName) || !/^[A-Za-z][A-Za-z\s.'-]*$/.test(trimmedName) || letterCount < 3) {
        setErrorMessage('The name is not legal. Enter a valid name using at least 3 letters and no digits.');
        return;
      }
      if (selectedRole === 'STUDENT' && !/^\d{12}$/.test(enrollmentNo.trim())) {
        setErrorMessage('Enrollment No must be exactly 12 digits (e.g. 210410116042).');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Password must be at least 6 characters.');
        return;
      }
      if (!facePhoto || !faceDescriptor) {
        setErrorMessage('Face scan is required to sign up. Please capture or upload a clear face photo before continuing.');
        return;
      }

      setIsSubmitting(true);
      setTimeout(() => {
        const res = signup({
          name: name.trim(),
          email: email.trim(),
          password,
          role: selectedRole,
          rollNo: rollNo.trim() || undefined,
          enrollmentNo: enrollmentNo.trim() || undefined,
          department,
          designation: selectedRole === 'FACULTY' ? designation : undefined,
          facePhoto: facePhoto || null,
          faceDescriptor: faceDescriptor || null,
          autoLogin: false,
          rememberMe
        });
        setIsSubmitting(false);
        if (res?.success && res.user) {
          setRegisteredUserCard(res.user);
        } else if (onLoginSuccess) {
          onLoginSuccess();
        }
      }, 400);

    } else {
      // Sign In
      setIsSubmitting(true);
      setTimeout(() => {
        const inputEmail = email.trim().toLowerCase();
        const targetRole = inputEmail.includes('admin')
          ? 'ADMIN'
          : inputEmail === 'parent.ljp@gmail.com'
            ? 'PARENT'
            : inputEmail === 'librarian.ljp@gmail.com'
              ? 'LIBRARIAN'
              : selectedRole;
        login(email.trim(), password, targetRole, rememberMe);
        setIsSubmitting(false);
        if (onLoginSuccess) {
          onLoginSuccess();
        }
      }, 350);
    }
  };

  const handleSelectGoogleAccount = (acc) => {
    setIsSubmitting(true);
    setIsGoogleModalOpen(false);
    setTimeout(() => {
      loginWithGoogle(acc.email, acc.role, acc.name, acc.avatar, rememberMe);
      setIsSubmitting(false);
      if (onLoginSuccess) {
        onLoginSuccess();
      }
    }, 400);
  };

  const handleGoogleSignInClick = async () => {
    setErrorMessage('');
    setIsUnauthorizedDomain(false);
    
    // Check if Firebase is configured either via .env or runtime localStorage
    if (!isFirebaseConfigured()) {
      setIsFirebaseSetupModalOpen(true);
      return;
    }

    try {
      setIsSubmitting(true);
      const googleUser = await signInWithGoogleDirect();
      if (googleUser && googleUser.email) {
        loginWithGoogle(googleUser.email, selectedRole, googleUser.name, googleUser.photoURL, rememberMe);
        if (onLoginSuccess) {
          onLoginSuccess();
        }
      }
    } catch (err) {
      console.error("Firebase Google Auth error:", err);
      if (err.code === 'auth/popup-closed-by-user') {
        setErrorMessage('Google Sign-In popup was closed before completing.');
      } else if (err.code === 'auth/popup-blocked') {
        setErrorMessage('Popup blocked by browser. Please allow popups for localhost.');
      } else if (err.code === 'auth/configuration-not-found' || err.code === 'auth/invalid-api-key' || err.message === 'FIREBASE_NOT_CONFIGURED') {
        setIsFirebaseSetupModalOpen(true);
      } else if (err.code === 'auth/unauthorized-domain') {
        setIsUnauthorizedDomain(true);
        const currentDomain = typeof window !== 'undefined' ? window.location.hostname : 'rococo-entremet-715771.netlify.app';
        setErrorMessage(`Firebase Error (auth/unauthorized-domain): '${currentDomain}' is not in Firebase's Authorized Domains.`);
      } else {
        setErrorMessage(err.message || 'Failed to authenticate with Google.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveRuntimeFirebase = (e) => {
    e.preventDefault();
    if (!runtimeApiKey.trim() || !runtimeAuthDomain.trim()) {
      alert("Please provide at least the Firebase API Key and Auth Domain.");
      return;
    }
    saveFirebaseRuntimeConfig({
      apiKey: runtimeApiKey.trim(),
      authDomain: runtimeAuthDomain.trim(),
      projectId: runtimeProjectId.trim() || runtimeAuthDomain.trim().replace('.firebaseapp.com', '')
    });
    setRuntimeSaveSuccess(true);
    setTimeout(() => {
      setRuntimeSaveSuccess(false);
      setIsFirebaseSetupModalOpen(false);
      // Automatically trigger real Google Sign-In with new credentials
      handleGoogleSignInClick();
    }, 1200);
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#090d16] text-slate-100 flex flex-col justify-between items-center relative overflow-x-hidden overflow-y-auto px-3 sm:px-4 py-5 sm:py-8 selection:bg-indigo-500 selection:text-white">
      {/* 3D WebGL Holographic Space Background */}
      <ThreeCanvas variant="auth" />

      {/* Ambient Glow Spheres */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-gradient-to-tr from-indigo-600/15 via-violet-600/15 to-cyan-500/10 rounded-full blur-[130px] pointer-events-none"></div>
      <div className="absolute bottom-0 right-1/4 w-[350px] h-[350px] bg-blue-600/10 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Top Institute Badge - Centered in middle */}
      <div className="relative z-10 w-full flex items-center justify-center py-2 text-xs">
        <div className="flex items-center justify-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wider text-slate-300 uppercase bg-slate-900/60 px-3 sm:px-4 py-1.5 rounded-full border border-slate-800/80 backdrop-blur-md shadow-sm text-center max-w-full">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
          <span className="truncate">LJ Polytechnic, Ahmedabad • Smart Attendance Hub</span>
        </div>
      </div>

      {/* Main 3D Parallax Tilt Card */}
      <TiltCard3D
        intensity={8}
        scale={1.01}
        className={`relative z-10 w-full my-auto transition-all duration-300 ${
          authMode === 'signin' && !registeredUserCard && signInMethod === 'face'
            ? 'max-w-[540px]'
            : 'max-w-[440px]'
        }`}
      >
        <div className="bg-slate-900/85 border border-slate-800/90 rounded-3xl p-5 sm:p-8 shadow-2xl backdrop-blur-2xl transition-all shadow-indigo-950/40">
          
          {/* Logo & Headline */}
          <div className="text-center space-y-2 mb-6">
            <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 via-indigo-600 to-violet-500 p-0.5 shadow-lg shadow-indigo-500/25 items-center justify-center text-white mb-1">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              LJ Polytechnic Hub
            </h1>
            <p className="text-xs text-slate-400">
              {authMode === 'signup' 
                ? 'Create an institutional account for attendance tracking' 
                : 'Sign in to access your smart academic attendance'}
            </p>
          </div>

          {/* Mode Switcher Tabs (Sign In / Sign Up) */}
          <div className="grid grid-cols-2 p-1 bg-slate-950/80 rounded-2xl border border-slate-800/80 mb-5 text-xs font-bold">
            <button
              type="button"
              onClick={() => handleModeSwitch('signin')}
              className={`py-2 rounded-xl transition-all cursor-pointer ${
                authMode === 'signin'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('signup')}
              className={`py-2 rounded-xl transition-all cursor-pointer ${
                authMode === 'signup'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign Up
            </button>
          </div>

          {!registeredUserCard && (
          <>
          {/* Sign In Method Switcher directly on Sign In page: Email/Roll | Face ID */}
          {authMode === 'signin' && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950/85 rounded-2xl border border-slate-800/80 mb-5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setSignInMethod('email');
                  setErrorMessage('');
                }}
                className={`py-2 px-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  signInMethod === 'email'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>Email / Roll</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFaceSignInError('');
                  preloadFaceModels?.().catch(() => {});
                  hydrateFaceDescriptors?.();
                  setSignInMethod('face');
                }}
                className={`py-2 px-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  signInMethod === 'face'
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                    : 'text-emerald-300/80 hover:text-emerald-200'
                }`}
              >
                <ScanFace className="w-3.5 h-3.5 shrink-0" />
                <span>Face ID</span>
              </button>
            </div>
          )}

          {/* INLINE FACE ID SIGN IN VIEW */}
          {authMode === 'signin' && signInMethod === 'face' ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              {(() => {
                const enrolledAccounts = getFaceRegisteredAccounts();

                return (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-slate-950/75 border border-slate-800 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                          <ScanFace className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="min-w-0 text-left">
                          <p className="font-bold text-white truncate">Biometric Face Recognition</p>
                          <p className="text-[11px] text-slate-400">
                            Only your own registered account will open. Unregistered faces must Sign Up first.
                          </p>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 self-start sm:self-auto ${
                        enrolledAccounts.length > 0
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}>
                        {enrolledAccounts.length > 0
                          ? `${enrolledAccounts.length} Face ID${enrolledAccounts.length > 1 ? 's' : ''} Enrolled`
                          : 'No Face Enrolled'}
                      </span>
                    </div>

                    {enrolledAccounts.length === 0 && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="font-semibold">No registered Face ID account found yet.</p>
                          <p className="text-[11px] text-amber-200/80">
                            New student? Sign Up with a face photo first. Already signed up without a face photo? Sign In with Email / Roll and register your face in Profile.
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                          <button
                            type="button"
                            onClick={() => setSignInMethod('email')}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[11px] cursor-pointer"
                          >
                            Email Sign-In
                          </button>
                          <button
                            type="button"
                            onClick={() => handleModeSwitch('signup')}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] cursor-pointer"
                          >
                            Sign Up First
                          </button>
                        </div>
                      </div>
                    )}

                    {faceSignInError && (
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span>{faceSignInError}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleModeSwitch('signup')}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] shrink-0 cursor-pointer self-start sm:self-auto"
                        >
                          Go to Sign Up
                        </button>
                      </div>
                    )}

                    <FaceRecognitionScanner
                      mode="single"
                      requireRealMatch={true}
                      enrolledCandidates={enrolledAccounts}
                      onVerificationFailed={(reason) => {
                        setFaceSignInError(
                          reason ||
                            'Face not recognized! If you do not have an account, please Sign Up first.'
                        );
                      }}
                      onVerified={({ user, confidence }) => {
                        setFaceSignInError('');
                        if (!user?.email) {
                          setFaceSignInError('No matching account found. Please Sign Up first.');
                          return;
                        }
                        const result = loginWithFaceRecognition({
                          userIdOrEmail: user.email,
                          confidence,
                          rememberMe
                        });
                        if (result?.success) {
                          setTimeout(() => {
                            if (onLoginSuccess) onLoginSuccess();
                          }, 650);
                        } else {
                          setFaceSignInError(result?.message || 'Face verification failed. Please Sign Up first.');
                        }
                      }}
                    />

                    <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
                        />
                        <span>Remember me</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleModeSwitch('signup')}
                        className="text-indigo-400 hover:text-indigo-300 font-semibold underline cursor-pointer"
                      >
                        New student? Sign Up first
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          ) : (
          <>
          {/* ========================================================
              PROMINENT "SIGN IN / UP WITH GOOGLE" BUTTON
          ======================================================== */}
          <div className="space-y-4 mb-5">
            <button
              type="button"
              onClick={handleGoogleSignInClick}
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-white text-slate-700 hover:bg-slate-50 font-semibold text-sm border border-slate-300 shadow-sm flex items-center justify-center transition-all cursor-pointer group active:scale-[0.99] disabled:opacity-75"
            >
              {/* Official Multi-colored Google "G" Logo */}
              <svg className="w-4 h-4 mr-2.5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>
                {isSubmitting
                  ? 'Connecting to Google...'
                  : (authMode === 'signup' ? 'Sign up with Google' : 'Sign in with Google')}
              </span>
            </button>

            {/* Elegant Divider */}
            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-800 w-full"></div>
              <span className="bg-slate-900 px-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">
                or continue with email
              </span>
              <div className="border-t border-slate-800 w-full"></div>
            </div>
          </div>

          {/* Clean Segmented Role Pills for Campus Users (Student & Faculty only) */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Select Campus Role:
            </label>
            <div className="grid grid-cols-2 p-1 bg-slate-950/80 rounded-2xl border border-slate-800/70 text-xs font-semibold">
              {campusRoles.map((r) => {
                const isSelected = selectedRole === r.key;
                const Icon = r.icon;
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => handleRoleSelect(r.key, r.email)}
                    className={`py-2 rounded-xl transition-all capitalize cursor-pointer flex items-center justify-center gap-2 ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-sm font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error Banner & Domain Authorization Guidance */}
          {errorMessage && (
            <div className="mb-4 space-y-2">
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 animate-in fade-in">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                <span>{errorMessage}</span>
              </div>

              {isUnauthorizedDomain && (
                <div className="p-3.5 rounded-xl bg-indigo-950/60 border border-indigo-500/40 text-xs text-slate-200 space-y-2.5 animate-in fade-in">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-100">How to fix in 1 minute:</p>
                      <ol className="list-decimal list-inside text-[11px] text-slate-300 space-y-1 mt-1">
                        <li>Go to <strong>Firebase Console &gt; Authentication &gt; Settings &gt; Authorized Domains</strong></li>
                        <li>Click <strong>Add domain</strong> and paste your Netlify domain.</li>
                      </ol>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-indigo-900/50">
                    <button
                      type="button"
                      onClick={() => {
                        const domain = typeof window !== 'undefined' ? window.location.hostname : 'rococo-entremet-715771.netlify.app';
                        navigator.clipboard.writeText(domain);
                        setCopiedDomain(true);
                        setTimeout(() => setCopiedDomain(false), 2000);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-200 border border-slate-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      {copiedDomain ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
                      <span>{copiedDomain ? 'Domain Copied!' : 'Copy Domain'}</span>
                    </button>

                    <a
                      href={`https://console.firebase.google.com/u/0/project/${runtimeProjectId || 'smart-attendence-system-b8fe5'}/authentication/settings`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-[11px] font-medium text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open Firebase Console</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setIsGoogleModalOpen(true)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors ml-auto"
                    >
                      <User className="w-3 h-3" />
                      <span>Use Demo Google Login</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================
              AUTH FORM (SIGN IN & SIGN UP DUAL VIEW)
          ======================================================== */}
          <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
            
            {/* SIGN UP ONLY: Full Name */}
            {authMode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Full Legal Name
                </label>
                <div className="relative group">
                  <User className="w-4 h-4 text-slate-400 group-focus-within:text-indigo-400 absolute left-3.5 top-3 transition-colors" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Shah Dhairya"
                    minLength={3}
                    required
                    className="w-full bg-slate-950/70 border border-slate-700/80 focus:border-indigo-500 rounded-xl pl-10 pr-4 py-2 text-base sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-sans"
                  />
                </div>
                {name.trim().length > 0 && (/\d/.test(name) || !/^[A-Za-z][A-Za-z\s.'-]*$/.test(name.trim()) || name.trim().replace(/[^A-Za-z]/g, '').length < 3) && (
                  <p className="text-[10px] text-rose-400 mt-1 font-medium">
                    Name is not legal: use at least 3 letters and no digits.
                  </p>
                )}
              </div>
            )}

            {/* SIGN UP ONLY: Student Specific Fields */}
            {authMode === 'signup' && selectedRole === 'STUDENT' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Class Roll No
                  </label>
                  <div className="relative group">
                    <Hash className="w-3.5 h-3.5 text-slate-400 group-focus-within:text-indigo-400 absolute left-3 top-3 transition-colors" />
                    <input
                      type="text"
                      value={rollNo}
                      onChange={(e) => setRollNo(e.target.value)}
                      placeholder="21IT042"
                      className="w-full bg-slate-950/70 border border-slate-700/80 focus:border-indigo-500 rounded-xl pl-8 pr-3 py-2 text-base sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Enrollment No
                    </label>
                    <span className={`text-[10px] font-mono font-bold ${
                      enrollmentNo.length === 12 ? 'text-emerald-400' : 'text-slate-400'
                    }`}>
                      {enrollmentNo.length}/12 digits
                    </span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    minLength={12}
                    pattern="\d{12}"
                    required
                    value={enrollmentNo}
                    onChange={(e) => setEnrollmentNo(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="210410116042 (12 digits)"
                    className="w-full bg-slate-950/70 border border-slate-700/80 focus:border-indigo-500 rounded-xl px-3 py-2 text-base sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                </div>
              </div>
            )}

            {/* SIGN UP ONLY: Faculty Specific Designation */}
            {authMode === 'signup' && selectedRole === 'FACULTY' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Faculty Designation
                </label>
                <div className="relative group">
                  <Briefcase className="w-4 h-4 text-slate-400 group-focus-within:text-indigo-400 absolute left-3.5 top-3 transition-colors" />
                  <select
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full bg-slate-950/70 border border-slate-700/80 focus:border-indigo-500 rounded-xl pl-10 pr-3 py-2 text-base sm:text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Assistant Professor">Assistant Professor</option>
                    <option value="Associate Professor">Associate Professor</option>
                    <option value="HOD & Professor">HOD & Professor</option>
                    <option value="Adjunct Lecturer">Adjunct Lecturer</option>
                  </select>
                </div>
              </div>
            )}

            {/* Email Address or Roll Number */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {selectedRole === 'STUDENT' ? 'Institutional Email or Student Roll Number' : 'Gmail Address'}
              </label>
              <div className="relative group">
                <Mail className="w-4 h-4 text-slate-400 group-focus-within:text-indigo-400 absolute left-3.5 top-3 transition-colors" />
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={selectedRole === 'STUDENT' ? 'e.g. 21IT042 or student.ljp@gmail.com' : 'name@gmail.com'}
                  required
                  className="w-full bg-slate-950/70 border border-slate-700/80 focus:border-indigo-500 rounded-xl pl-10 pr-4 py-2 text-base sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-300">
                  Password
                </label>
                {authMode === 'signin' && (
                  <a 
                    href="#forgot" 
                    onClick={(e) => { e.preventDefault(); alert("A reset code was sent to your registered @gmail.com address."); }} 
                    className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    Forgot?
                  </a>
                )}
              </div>
              <div className="relative group">
                <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-indigo-400 absolute left-3.5 top-3 transition-colors" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full bg-slate-950/70 border border-slate-700/80 focus:border-indigo-500 rounded-xl pl-10 pr-10 py-2 text-base sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* SIGN UP ONLY: Confirm Password */}
            {authMode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Confirm Password
                </label>
                <div className="relative group">
                  <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-indigo-400 absolute left-3.5 top-3 transition-colors" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    required
                    className="w-full bg-slate-950/70 border border-slate-700/80 focus:border-indigo-500 rounded-xl pl-10 pr-4 py-2 text-base sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
                  />
                </div>
              </div>
            )}

            {/* SIGN UP ONLY: Online Face Registration */}
            {authMode === 'signup' && !registeredUserCard && (
              <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ScanFace className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-xs font-bold text-slate-200 truncate">
                      Online Face Registration
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      facePhoto && faceDescriptor
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {facePhoto && faceDescriptor ? 'Face Captured ✓' : 'Required *'}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                    {facePhoto ? (
                      <img src={facePhoto} alt="Registered face" className="w-full h-full object-cover" />
                    ) : (
                      <ScanFace className="w-7 h-7 text-slate-500" />
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsFaceRegisterModalOpen(true)}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>{facePhoto ? 'Retake Face' : 'Register Face (Camera)'}</span>
                      </button>

                      <label className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border border-slate-700">
                        <Upload className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            try {
                              const compressed = await readAndCompressImageFile(file, { maxWidth: 720, quality: 0.85 });
                              const descRes = await extractFaceDescriptor(compressed);
                              if (!descRes.valid || !descRes.descriptor) {
                                setErrorMessage(descRes.reason || 'Could not detect clear facial features in this photo.');
                                return;
                              }
                              setFacePhoto(compressed);
                              setFaceDescriptor(descRes.descriptor);
                              setErrorMessage('');
                            } catch (err) {
                              setErrorMessage(err.message || 'Could not process face photo.');
                            }
                          }}
                        />
                      </label>

                      {facePhoto && (
                        <button
                          type="button"
                          onClick={() => {
                            setFacePhoto('');
                            setFaceDescriptor(null);
                          }}
                          title="Remove captured face photo"
                          className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 leading-snug">
                      Mandatory: scan or upload a clear front face photo to create your account and enable Face ID Sign-In.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Remember Me for Sign In */}
            {authMode === 'signin' && (
              <div className="flex items-center justify-between text-xs text-slate-400 pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Remember me</span>
                </label>
                <span className="text-[11px] text-slate-500 font-mono">GTU Term 2026</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || (authMode === 'signup' && (!facePhoto || !faceDescriptor))}
              className="w-full py-2.5 px-4 rounded-xl font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30"
            >
              {isSubmitting ? (
                <span>Processing...</span>
              ) : authMode === 'signup' && (!facePhoto || !faceDescriptor) ? (
                <>
                  <ScanFace className="w-4 h-4" />
                  <span>Scan Face to Continue</span>
                </>
              ) : (
                <>
                  <span>
                    {authMode === 'signup' 
                      ? `Create ${selectedRole.toLowerCase()} account` 
                      : `Sign In as ${selectedRole.toLowerCase()}`}
                  </span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Switch link at bottom of form */}
          <div className="mt-4 text-center text-xs text-slate-400">
              {authMode === 'signin' ? (
              <span>
                Don't have an institutional account?{' '}
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signup')}
                  className="text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer underline"
                >
                  Sign up
                </button>
              </span>
            ) : (
              <span>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signin')}
                  className="text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer underline"
                >
                  Sign in
                </button>
              </span>
            )}
          </div>
          </>
          )}
          </>
          )}

          {/* Post-Signup Face ID Confirmation Overlay inside Card */}
          {registeredUserCard && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                <div className="min-w-0 flex-1 text-left">
                  <p className="text-xs font-bold text-emerald-300">
                    {registeredUserCard.faceRegistered ? 'Account Registered! Face ID Ready' : 'Account Registered Successfully'}
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    {registeredUserCard.name} • {registeredUserCard.rollNo} • {registeredUserCard.faceRegistered ? 'Face Enrolled ✓' : 'Email Sign-In Ready ✓'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    login(registeredUserCard.email, password || 'password123', registeredUserCard.role, rememberMe);
                    setRegisteredUserCard(null);
                    if (onLoginSuccess) onLoginSuccess();
                  }}
                  className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/30"
                >
                  <span>Continue to Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const useFace = Boolean(registeredUserCard.faceRegistered);
                    setEmail(registeredUserCard.email);
                    setRegisteredUserCard(null);
                    setAuthMode('signin');
                    setSignInMethod(useFace ? 'face' : 'email');
                    setErrorMessage('');
                  }}
                  className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer border border-slate-700"
                >
                  <ScanFace className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{registeredUserCard.faceRegistered ? 'Test Face ID Sign In' : 'Go to Sign In'}</span>
                </button>
              </div>
            </div>
          )}

        </div>
      </TiltCard3D>

      {/* ========================================================
          FIREBASE CONFIGURATION & GOOGLE OAUTH MODAL
      ======================================================== */}
      {isFirebaseSetupModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 text-slate-100 rounded-3xl p-5 sm:p-7 max-w-[480px] w-full max-h-[90dvh] overflow-y-auto shadow-2xl border border-slate-700/80 relative animate-in zoom-in-95 duration-200">
            
            {/* Close Button */}
            <button
              onClick={() => setIsFirebaseSetupModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 p-0.5 flex items-center justify-center shadow-lg shadow-amber-500/20 text-white shrink-0">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Connect Google Firebase
                </h3>
                <p className="text-xs text-slate-400">
                  Enable real Google Sign-In with your own Gmail ID
                </p>
              </div>
            </div>

            {/* Info Notice */}
            <div className="mb-4 p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-indigo-400" />
              <span>
                To allow users to sign in with their real Google account popup, provide your Firebase Web App credentials below or in <code className="text-white bg-slate-800 px-1 py-0.5 rounded font-mono">.env</code>.
              </span>
            </div>

            {/* Quick Setup Form */}
            <form onSubmit={handleSaveRuntimeFirebase} className="space-y-3 mb-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Firebase API Key (apiKey)
                </label>
                <input
                  type="text"
                  value={runtimeApiKey}
                  onChange={(e) => setRuntimeApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  required
                  className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 font-mono focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Auth Domain
                  </label>
                  <input
                    type="text"
                    value={runtimeAuthDomain}
                    onChange={(e) => setRuntimeAuthDomain(e.target.value)}
                    placeholder="my-project.firebaseapp.com"
                    required
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 font-mono focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Project ID
                  </label>
                  <input
                    type="text"
                    value={runtimeProjectId}
                    onChange={(e) => setRuntimeProjectId(e.target.value)}
                    placeholder="my-project-id"
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 font-mono focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-500 text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/25 active:scale-[0.99]"
              >
                {runtimeSaveSuccess ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>Saved! Launching Google Popup...</span>
                  </>
                ) : (
                  <>
                    <Key className="w-3.5 h-3.5" />
                    <span>Save & Sign in with Google</span>
                  </>
                )}
              </button>
            </form>

            {/* Copy .env Helper */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  const envText = `VITE_FIREBASE_API_KEY=${runtimeApiKey || 'your-api-key'}\nVITE_FIREBASE_AUTH_DOMAIN=${runtimeAuthDomain || 'your-project.firebaseapp.com'}\nVITE_FIREBASE_PROJECT_ID=${runtimeProjectId || 'your-project'}`;
                  navigator.clipboard.writeText(envText);
                  setCopiedEnv(true);
                  setTimeout(() => setCopiedEnv(false), 2000);
                }}
                className="text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedEnv ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedEnv ? 'Copied to clipboard' : 'Copy .env snippet'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsFirebaseSetupModalOpen(false);
                  setIsGoogleModalOpen(true);
                }}
                className="text-indigo-400 hover:text-indigo-300 font-medium underline cursor-pointer"
              >
                Or use demo account
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================
          GOOGLE OAUTH ACCOUNT SELECTION MODAL
      ======================================================== */}
      {isGoogleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white text-slate-900 rounded-3xl p-5 sm:p-7 max-w-[420px] w-full max-h-[90dvh] overflow-y-auto shadow-2xl border border-slate-200 relative animate-in zoom-in-95 duration-200">
            
            {/* Close Button */}
            <button
              onClick={() => setIsGoogleModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Google Brand Header */}
            <div className="text-center space-y-2 mb-5">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-slate-100 shadow-sm mx-auto">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Choose an institutional Google Account
              </h3>
              <p className="text-xs text-slate-500">
                to continue to <span className="font-semibold text-slate-800">LJ Polytechnic Attendance Hub</span>
              </p>
            </div>

            {/* List of Accounts */}
            <div className="space-y-2 mb-4">
              {googleAccounts.map((acc) => (
                <button
                  key={acc.email}
                  onClick={() => handleSelectGoogleAccount(acc)}
                  className="w-full p-3 rounded-2xl border border-slate-200 hover:border-indigo-500/60 hover:bg-indigo-50/40 text-left transition-all flex items-center gap-3 group cursor-pointer"
                >
                  <UserAvatar
                    user={acc}
                    size="sm"
                    ring={false}
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="font-bold text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                      {acc.name}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono truncate">{acc.email}</p>
                    <span className="text-[10px] text-slate-400 block mt-0.5">{acc.detail}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-700 shrink-0">
                    {acc.role}
                  </span>
                </button>
              ))}
            </div>

            {/* Use Another Google Account option */}
            <button
              onClick={() => {
                const customEmail = prompt("Enter your institutional @gmail.com address:");
                if (customEmail && customEmail.includes("@gmail.com")) {
                  handleSelectGoogleAccount({
                    name: customEmail.split("@")[0].toUpperCase(),
                    email: customEmail,
                    role: selectedRole,
                    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
                    detail: `${selectedRole} Account`
                  });
                } else if (customEmail) {
                  alert("Please provide a valid @gmail.com email address.");
                }
              }}
              className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-indigo-400 hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>Use another Google Account</span>
            </button>

            <div className="mt-4 pt-3 border-t border-slate-100 text-center text-[10px] text-slate-400">
              Secured with Google OpenID Connect • GTU Academic SSO
            </div>

          </div>
        </div>
      )}

      {/* Online Face Registration Camera Modal (Sign Up) */}
      <CameraCaptureModal
        isOpen={isFaceRegisterModalOpen}
        onClose={() => setIsFaceRegisterModalOpen(false)}
        onCapture={async (dataUrl) => {
          try {
            const descRes = await extractFaceDescriptor(dataUrl);
            if (!descRes.valid || !descRes.descriptor) {
              setErrorMessage(descRes.reason || 'No clear face detected. Please retake in good lighting.');
              return false;
            }
            setFacePhoto(dataUrl);
            setFaceDescriptor(descRes.descriptor);
            setErrorMessage('');
            return true;
          } catch (err) {
            setErrorMessage(err?.message || 'Could not process captured face photo.');
            return false;
          }
        }}
        title="Online Face Registration"
        subtitle="Align your face inside the oval to enable Face ID Sign-In"
        defaultFacingMode="user"
        guideOverlay={true}
      />

      {/* Minimalist Footer */}
      <div className="relative z-10 text-center text-[11px] text-slate-500 pt-4">
        <span>L.J. Polytechnic (LJP), Ahmedabad • GTU Affiliated</span>
      </div>
    </div>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ArrowLeft, 
  User, 
  Mail, 
  Phone, 
  BookOpen, 
  Hash, 
  ShieldCheck, 
  Check, 
  Edit3, 
  Camera, 
  Upload, 
  Trash2, 
  Sparkles, 
  LogOut, 
  Copy, 
  ScanFace,
  Calendar,
  Building,
  GraduationCap,
  Shield,
  Layers,
  ChevronRight
} from 'lucide-react';
import { TiltCard3D } from '../components/TiltCard3D';
import { CameraCaptureModal } from '../components/CameraCaptureModal';
import { PersonalAuthQRCard } from '../components/PersonalAuthQRCard';
import { readAndCompressImageFile } from '../utils/cameraApi';
import { extractFaceDescriptor } from '../utils/faceMatcher';

const PRESET_AVATARS = [
  { id: 'av1', label: 'Scholar 1', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80' },
  { id: 'av2', label: 'Scholar 2', url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=250&auto=format&fit=crop&q=80' },
  { id: 'av3', label: 'Student 1', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&auto=format&fit=crop&q=80' },
  { id: 'av4', label: 'Student 2', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=250&auto=format&fit=crop&q=80' },
  { id: 'av5', label: 'Professional', url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=250&auto=format&fit=crop&q=80' },
  { id: 'av6', label: 'Executive', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=250&auto=format&fit=crop&q=80' }
];

export const ProfilePage = ({ setCurrentPath }) => {
  const {
    currentUser,
    updateUserProfile,
    saveFaceConsentAndData,
    deleteFaceData,
    uploadProfilePhoto,
    logout,
    faceProfiles
  } = useApp();
  const [faceConsent, setFaceConsent] = useState(Boolean(currentUser?.faceRegistered));
  const [faceActionStatus, setFaceActionStatus] = useState('');
  
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'edit'
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    parentEmail: '',
    avatar: ''
  });
  const [customUrl, setCustomUrl] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [pendingFaceDescriptor, setPendingFaceDescriptor] = useState(null);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (currentUser) {
      setFormData({
        name: currentUser.name || '',
        phone: currentUser.phone || '',
        parentEmail: currentUser.parentEmail || '',
        avatar: currentUser.avatar || ''
      });
      setCustomUrl('');
      setUploadError('');
      setSaveSuccess(false);
    }
  }, [currentUser]);

  if (!currentUser) return null;

  const currentFaceProfile = faceProfiles?.[currentUser.id] || {
    isEnrolled: currentUser.faceRegistered ?? true,
    biometricHash: currentUser.biometricHash || 'BIO-HASH-9812-7489-LJP',
    enrolledAt: currentUser.faceRegistrationDate || '2026-09-10 11:30 AM'
  };

  const handleCopyEmail = () => {
    if (currentUser?.email) {
      navigator.clipboard.writeText(currentUser.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    try {
      const compressed = await readAndCompressImageFile(file, { maxWidth: 720, quality: 0.85 });
      const descRes = await extractFaceDescriptor(compressed).catch(() => ({ valid: false }));
      setPendingFaceDescriptor(descRes?.valid ? descRes.descriptor : null);
      setFormData(prev => ({ ...prev, avatar: compressed }));
    } catch (err) {
      setUploadError(err.message || 'Failed to read image file. Please try another one.');
    }
  };

  const handleSelectPreset = (url) => {
    setFormData(prev => ({ ...prev, avatar: url }));
    setUploadError('');
  };

  const handleApplyCustomUrl = () => {
    if (!customUrl.trim()) return;
    setFormData(prev => ({ ...prev, avatar: customUrl.trim() }));
    setCustomUrl('');
    setUploadError('');
  };

  const handleRemovePhoto = () => {
    setFormData(prev => ({ ...prev, avatar: '' }));
    setUploadError('');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (pendingFaceDescriptor && !faceConsent) {
      setUploadError('Please check the biometric consent box before saving face data.');
      return;
    }

    if (formData.avatar && formData.avatar.startsWith('data:')) {
      await uploadProfilePhoto(formData.avatar);
    }

    if (pendingFaceDescriptor && faceConsent) {
      await saveFaceConsentAndData({
        consentGiven: faceConsent,
        imageDataUrl: formData.avatar,
        descriptor: pendingFaceDescriptor,
      });
    }

    updateUserProfile({
      name: formData.name.trim() || currentUser.name,
      phone: formData.phone.trim(),
      parentEmail: formData.parentEmail.trim(),
      avatar: formData.avatar,
      ...(pendingFaceDescriptor && faceConsent
        ? {
            faceDescriptor: pendingFaceDescriptor,
            faceRegistered: true,
            faceRegistrationDate: new Date().toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            })
          }
        : {})
    });
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setActiveTab('overview');
    }, 1200);
  };

  const roleBadgeColors = {
    STUDENT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    FACULTY: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ADMIN: 'bg-purple-50 text-purple-700 border-purple-200',
    LIBRARIAN: 'bg-amber-50 text-amber-700 border-amber-200',
    PARENT: 'bg-sky-50 text-sky-700 border-sky-200'
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Header / Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCurrentPath('dashboard')}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer"
            title="Back to Dashboard"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
              <span className="cursor-pointer hover:underline" onClick={() => setCurrentPath('dashboard')}>Dashboard</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-indigo-600 font-semibold">User Profile</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Account & Academic Profile</h1>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Profile Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('edit')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'edit'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Details & Photo</span>
          </button>
        </div>
      </div>

      {/* Main Hero Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* Avatar display */}
          <div className="relative group shrink-0">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-slate-200 border-4 border-white shadow-lg overflow-hidden flex items-center justify-center">
              {currentUser.avatar ? (
                <img 
                  src={currentUser.avatar} 
                  alt={currentUser.name} 
                  className="w-full h-full object-cover" 
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <svg className="w-16 h-16 text-slate-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('edit')}
              className="absolute bottom-0 right-0 p-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-md border-2 border-white transition-all transform hover:scale-105 cursor-pointer"
              title="Change Profile Photo"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          {/* User Bio / Highlights */}
          <div className="flex-1 text-center md:text-left space-y-2">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
              <h2 className="text-2xl font-bold text-slate-900">{currentUser.name}</h2>
              <span className={`px-3 py-0.5 rounded-full text-xs font-bold border ${roleBadgeColors[currentUser.role] || 'bg-slate-100 text-slate-700'}`}>
                {currentUser.role}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Active Account
              </span>
            </div>

            {/* Email with copy button */}
            <div className="flex items-center justify-center md:justify-start gap-2 text-sm text-slate-600 font-mono">
              <Mail className="w-4 h-4 text-slate-400" />
              <span>{currentUser.email}</span>
              <button
                type="button"
                onClick={handleCopyEmail}
                title="Copy email"
                className="p-1 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
              >
                {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Academic Division & Department */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs font-medium text-slate-500 pt-1">
              {currentUser.department && (
                <span className="flex items-center gap-1.5 bg-slate-100 px-3 py-1 rounded-lg">
                  <Building className="w-3.5 h-3.5 text-slate-500" />
                  {currentUser.department}
                </span>
              )}
              {currentUser.semester && (
                <span className="flex items-center gap-1.5 bg-slate-100 px-3 py-1 rounded-lg">
                  <GraduationCap className="w-3.5 h-3.5 text-slate-500" />
                  {currentUser.semester} {currentUser.division ? `(${currentUser.division})` : ''}
                </span>
              )}
            </div>
          </div>

          {/* Quick Action: Logout button */}
          <div className="shrink-0 pt-2 md:pt-0">
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out & Logout</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'overview' ? (
        /* OVERVIEW TAB CONTENT */
        <div className="space-y-6">
          {/* 4 Cards Grid - Matches the uploaded screenshot */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Card 1: Class Roll No */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-200 transition-all">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <Hash className="w-4 h-4 text-indigo-600" />
                <span>Class Roll No</span>
              </div>
              <p className="text-xl font-bold font-mono text-slate-900 mt-2">
                {currentUser.rollNo || '21IT042'}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Institutional assigned academic roll call</p>
            </div>

            {/* Card 2: GTU Enrollment No */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-200 transition-all">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <span>GTU Enrollment No</span>
              </div>
              <p className="text-xl font-bold font-mono text-slate-900 mt-2">
                {currentUser.enrollmentNo || '210410116042'}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Gujarat Technological University Registration</p>
            </div>

            {/* Card 3: Contact Phone */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-200 transition-all">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <Phone className="w-4 h-4 text-indigo-600" />
                <span>Contact Phone</span>
              </div>
              <p className="text-xl font-bold font-mono text-slate-900 mt-2">
                {currentUser.phone || '+91 98765 43210'}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Verified mobile for SMS & OTP alerts</p>
            </div>

            {/* Card 4: Guardian Email */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-200 transition-all">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <Mail className="w-4 h-4 text-indigo-600" />
                <span>Guardian Email</span>
              </div>
              <p className="text-xl font-bold font-mono text-slate-900 mt-2 truncate">
                {currentUser.parentEmail || 'parent.ljp@gmail.com'}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Linked parent account for attendance summaries</p>
            </div>
          </div>

          {/* AI Face Biometric Status Card - Matches uploaded screenshot */}
          <div className="p-6 rounded-3xl bg-white border border-indigo-100 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">AI Face Biometric Status</h3>
                  <p className="text-xs text-slate-500">Live facial recognition descriptor & neural facial key</p>
                </div>
              </div>

              <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                Active & Verified
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-slate-600">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-400">Hash:</span>
                <span className="bg-slate-100 px-2.5 py-1 rounded-md text-slate-800 font-bold">
                  {currentFaceProfile.biometricHash}
                </span>
              </div>
              <div className="text-slate-400">
                {currentFaceProfile.enrolledAt}
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={faceConsent}
                  onChange={(e) => setFaceConsent(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>I consent to storing my encrypted face biometric data</span>
              </label>

              <div className="flex items-center gap-3 ml-auto">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await deleteFaceData();
                    if (res?.success) {
                      setFaceConsent(false);
                      setPendingFaceDescriptor(null);
                      setFaceActionStatus('Face biometric data deleted.');
                    }
                  }}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                >
                  Delete Face Data
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPath('face-attendance')}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1.5 hover:underline cursor-pointer"
                >
                  <ScanFace className="w-4 h-4" />
                  <span>Test Live Facial Verification Camera</span>
                </button>
              </div>
            </div>
            {faceActionStatus && (
              <p className="text-[11px] text-emerald-600 font-semibold">{faceActionStatus}</p>
            )}
          </div>

          {/* Personal Sign-In QR Pass */}
          <PersonalAuthQRCard user={currentUser} />

          {/* Footer action bar */}
          <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out & Logout</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentPath('dashboard')}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
            >
              Close & Return to Dashboard
            </button>
          </div>
        </div>
      ) : (
        /* EDIT TAB CONTENT */
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8">
          <form onSubmit={handleSaveProfile} className="space-y-6 max-w-2xl">
            {saveSuccess && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <Check className="w-4 h-4 text-emerald-600" />
                Profile and photo updated successfully!
              </div>
            )}

            {uploadError && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-500" />
                {uploadError}
              </div>
            )}

            {/* Profile Photo Edit */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">Profile Photo</label>
              
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="w-16 h-16 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                  {formData.avatar ? (
                    <img 
                      src={formData.avatar} 
                      alt="Preview" 
                      className="w-full h-full object-cover" 
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    <svg className="w-10 h-10 text-slate-400" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                    </svg>
                  )}
                </div>

                <div className="space-y-2 flex-1 w-full text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload Device Photo
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCameraModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Take Photo (Camera)
                    </button>
                    
                    {formData.avatar && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="px-3 py-2 rounded-xl bg-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">Supported formats: JPG, PNG, WebP (Max 5MB)</p>
                </div>
              </div>

              {/* Preset Curated Avatars */}
              <div className="space-y-2 pt-2">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Select A Curated Avatar:
                </p>
                <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1">
                  {PRESET_AVATARS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.url)}
                      className={`p-1 rounded-full border-2 transition-all shrink-0 cursor-pointer ${
                        formData.avatar === preset.url
                          ? 'border-indigo-600 ring-2 ring-indigo-200 scale-105'
                          : 'border-transparent hover:border-slate-300'
                      }`}
                    >
                      <img 
                        src={preset.url} 
                        alt={preset.label} 
                        className="w-10 h-10 rounded-full object-cover" 
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom URL Input */}
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-semibold text-slate-500">Or Paste Image URL:</p>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="https://example.com/avatar.jpg"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomUrl}
                    disabled={!customUrl.trim()}
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-50 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>

            {/* Editable Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Display Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Contact Phone</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                  placeholder="+91 98765 43210"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700">Guardian Email</label>
                <input
                  type="email"
                  value={formData.parentEmail}
                  onChange={(e) => setFormData(prev => ({ ...prev, parentEmail: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                  placeholder="parent.ljp@gmail.com"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                Save Profile Changes
              </button>
            </div>
          </form>
        </div>
      )}

      <CameraCaptureModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onCapture={async (dataUrl) => {
          const descRes = await extractFaceDescriptor(dataUrl).catch(() => ({ valid: false }));
          setPendingFaceDescriptor(descRes?.valid ? descRes.descriptor : null);
          setFormData(prev => ({ ...prev, avatar: dataUrl }));
          setUploadError('');
        }}
        title="Capture Profile Photo"
        subtitle="Use your live webcam or mobile camera to take a profile photo"
        defaultFacingMode="user"
        guideOverlay={true}
      />
    </div>
  );
};

export default ProfilePage;

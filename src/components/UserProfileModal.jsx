import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { UserAvatar } from './UserAvatar';
import { CameraCaptureModal } from './CameraCaptureModal';
import { PersonalAuthQRCard } from './PersonalAuthQRCard';
import { readAndCompressImageFile } from '../utils/cameraApi';
import { extractFaceDescriptor } from '../utils/faceMatcher';
import { 
  X, 
  Upload, 
  Camera,
  Trash2, 
  Check, 
  LogOut, 
  Mail, 
  Phone, 
  BookOpen, 
  ShieldCheck, 
  Hash, 
  User, 
  Edit3, 
  Sparkles,
  Link as LinkIcon,
  Copy,
  ScanFace
} from 'lucide-react';

const PRESET_AVATARS = [
  { id: 'av1', label: 'Student 1', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80' },
  { id: 'av2', label: 'Student 2', url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=250&auto=format&fit=crop&q=80' },
  { id: 'av3', label: 'Scholar 1', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&auto=format&fit=crop&q=80' },
  { id: 'av4', label: 'Scholar 2', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=250&auto=format&fit=crop&q=80' },
  { id: 'av5', label: 'Professional', url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=250&auto=format&fit=crop&q=80' },
  { id: 'av6', label: 'Executive', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=250&auto=format&fit=crop&q=80' }
];

export const UserProfileModal = ({ isOpen, onClose, onNavigate }) => {
  const { currentUser, updateUserProfile, logout, faceProfiles } = useApp();
  
  const [activeTab, setActiveTab] = useState('view'); // 'view' | 'edit'
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    avatar: ''
  });
  const [customUrl, setCustomUrl] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [pendingFaceDescriptor, setPendingFaceDescriptor] = useState(null);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  
  const fileInputRef = useRef(null);

  // Sync state whenever modal opens or currentUser updates
  useEffect(() => {
    if (currentUser) {
      setFormData({
        name: currentUser.name || '',
        phone: currentUser.phone || '',
        avatar: currentUser.avatar || ''
      });
      setCustomUrl('');
      setUploadError('');
      setSaveSuccess(false);
    }
  }, [currentUser, isOpen]);

  if (!isOpen || !currentUser) return null;

  const currentFaceProfile = faceProfiles?.[currentUser.id] || {
    isEnrolled: currentUser.faceRegistered ?? false,
    biometricHash: currentUser.biometricHash || 'BIO-HASH-9812-7489-LJP',
    enrolledAt: currentUser.faceRegistrationDate || 'Enrolled for 2026 Academic Term'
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

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateUserProfile({
      name: formData.name.trim() || currentUser.name,
      phone: formData.phone.trim(),
      avatar: formData.avatar,
      ...(pendingFaceDescriptor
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
      setActiveTab('view');
    }, 1200);
  };

  const handleLogout = () => {
    onClose();
    logout();
  };

  const roleBadgeColors = {
    STUDENT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    FACULTY: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ADMIN: 'bg-purple-50 text-purple-700 border-purple-200',
    LIBRARIAN: 'bg-amber-50 text-amber-700 border-amber-200',
    PARENT: 'bg-sky-50 text-sky-700 border-sky-200'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-100 overflow-hidden relative animate-in zoom-in-95 duration-200 max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">User Profile</h2>
              <p className="text-xs text-slate-500">Manage account information & profile photo</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-100 px-4 sm:px-6 bg-white gap-4 sm:gap-6">
          <button
            onClick={() => setActiveTab('view')}
            className={`py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'view'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Profile Overview
          </button>
          <button
            onClick={() => setActiveTab('edit')}
            className={`py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'edit'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Photo & Details</span>
          </button>
        </div>

        {/* Body content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {activeTab === 'view' ? (
            /* VIEW TAB */
            <div className="space-y-6">
              {/* Profile Card Header */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 rounded-2xl bg-gradient-to-r from-slate-50 to-indigo-50/30 border border-slate-100">
                <UserAvatar 
                  user={currentUser} 
                  size="xl" 
                  showEditOverlay={true}
                  onEditClick={() => setActiveTab('edit')}
                />
                <div className="text-center sm:text-left space-y-1 flex-1">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h3 className="text-lg font-bold text-slate-900">{currentUser.name}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${roleBadgeColors[currentUser.role] || 'bg-slate-100 text-slate-700'}`}>
                      {currentUser.role}
                    </span>
                  </div>
                  <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-slate-500 font-mono">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{currentUser.email}</span>
                    <button
                      onClick={handleCopyEmail}
                      title="Copy email"
                      className="p-1 hover:text-indigo-600 rounded cursor-pointer transition-colors"
                    >
                      {copiedEmail ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                  {currentUser.department && (
                    <p className="text-xs text-slate-600 font-medium">
                      {currentUser.department} {currentUser.semester ? `• ${currentUser.semester}` : ''}
                    </p>
                  )}
                  <button
                    onClick={() => setActiveTab('edit')}
                    className="inline-flex items-center gap-1.5 mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Change Profile Photo
                  </button>
                </div>
              </div>

              {/* Information Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {currentUser.rollNo && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-slate-400 text-[11px] font-medium flex items-center gap-1">
                      <Hash className="w-3.5 h-3.5" /> Class Roll No
                    </p>
                    <p className="font-mono font-bold text-slate-800 mt-0.5">{currentUser.rollNo}</p>
                  </div>
                )}

                {currentUser.enrollmentNo && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-slate-400 text-[11px] font-medium flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" /> GTU Enrollment No
                    </p>
                    <p className="font-mono font-bold text-slate-800 mt-0.5">{currentUser.enrollmentNo}</p>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-slate-400 text-[11px] font-medium flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> Contact Phone
                  </p>
                  <p className="font-mono text-slate-800 mt-0.5">{currentUser.phone || 'Not configured'}</p>
                </div>

                {currentUser.parentEmail && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-slate-400 text-[11px] font-medium flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" /> Guardian Email
                    </p>
                    <p className="font-mono text-slate-800 truncate mt-0.5">{currentUser.parentEmail}</p>
                  </div>
                )}
              </div>

              {/* Face Biometric Security Card */}
              <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-slate-900">AI Face Biometric Status</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    Active & Verified
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-slate-600 font-mono">
                  <span>Hash: {currentFaceProfile.biometricHash}</span>
                  <span className="text-slate-400">{currentFaceProfile.enrolledAt}</span>
                </div>
              </div>

              {/* Personal Sign-In QR Pass */}
              <PersonalAuthQRCard user={currentUser} compact={true} />
            </div>
          ) : (
            /* EDIT TAB */
            <form onSubmit={handleSaveProfile} className="space-y-6">
              {saveSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-600" />
                  Profile and photo updated successfully!
                </div>
              )}

              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                  <X className="w-4 h-4 text-rose-500" />
                  {uploadError}
                </div>
              )}

              {/* Photo Edit Section */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700">Profile Photo</label>
                
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <UserAvatar 
                    user={{ name: formData.name || currentUser.name, avatar: formData.avatar }} 
                    size="xl" 
                  />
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
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload Device Photo
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsCameraModalOpen(true)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Take Photo
                      </button>
                      
                      {formData.avatar && (
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">Supported: JPG, PNG, WebP (Max 5MB)</p>
                  </div>
                </div>

                {/* Preset Avatars */}
                <div className="space-y-2 pt-1">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    Or Select a Curated Avatar:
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
                  <p className="text-[11px] font-semibold text-slate-500">Or Paste Image URL:</p>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="https://example.com/avatar.jpg"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      className="flex-1 px-3 py-1.5 text-base sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCustomUrl}
                      disabled={!customUrl.trim()}
                      className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-50 cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>

              {/* Name & Phone fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">Display Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">Contact Phone</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('view')}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Changes
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer with Direct Logout */}
        <div className="p-4 sm:px-6 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out & Logout</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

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
        subtitle="Take a new profile photo directly with your camera"
        defaultFacingMode="user"
        guideOverlay={true}
      />
    </div>
  );
};

export default UserProfileModal;

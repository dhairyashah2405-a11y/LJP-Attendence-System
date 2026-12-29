import React, { useState } from 'react';
import { useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { AuthPage } from './pages/AuthPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { FacultyDashboard } from './pages/FacultyDashboard';
import { AttendanceMarking } from './pages/AttendanceMarking';
import { AttendanceQR } from './pages/AttendanceQR';
import { LeaveManagement } from './pages/LeaveManagement';
import { ParentDashboard } from './pages/ParentDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { ReportsPage } from './pages/ReportsPage';
import { FaceRecognitionPage } from './pages/FaceRecognitionPage';
import { ProfilePage } from './pages/ProfilePage';
import { ThreeCanvas } from './components/ThreeCanvas';
import { InstallAppPrompt } from './components/InstallAppPrompt';

export function App() {
  const {
    currentUser,
    authLoading,
    isPasswordRecovery,
    dataLoading,
    dataError,
    clearDataError,
    refreshData,
    theme
  } = useApp();
  const [initialLoginRole, setInitialLoginRole] = useState('STUDENT');
  const [currentPath, setCurrentPath] = useState('dashboard');

  const getThemeBgClass = () => {
    switch (theme) {
      case 'dark':
      case 'midnight':
        return 'bg-[#090d16] text-slate-100';
      case 'emerald':
        return 'bg-[#051310] text-emerald-50';
      case 'sapphire':
        return 'bg-[#080e21] text-slate-100';
      case 'light':
      case 'academic':
      default:
        return 'bg-slate-50 text-slate-900';
    }
  };

  if (authLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${getThemeBgClass()}`}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          <p className="text-sm text-slate-400 font-medium">Restoring session...</p>
        </div>
      </div>
    );
  }

  // Handle unauthenticated state or password recovery - render AuthPage
  if (!currentUser || isPasswordRecovery) {
    return (
      <>
        <AuthPage 
          initialRole={initialLoginRole} 
          onLoginSuccess={() => {
            setCurrentPath('dashboard');
          }} 
        />
        <InstallAppPrompt />
      </>
    );
  }

  // Render role-specific dashboard if on 'dashboard'
  const renderDashboard = () => {
    switch (currentUser.role) {
      case 'FACULTY':
        return <FacultyDashboard setCurrentPath={setCurrentPath} />;
      case 'PARENT':
        return <ParentDashboard setCurrentPath={setCurrentPath} />;
      case 'ADMIN':
      case 'LIBRARIAN':
        return <AdminDashboard setCurrentPath={setCurrentPath} />;
      case 'STUDENT':
      default:
        return <StudentDashboard setCurrentPath={setCurrentPath} />;
    }
  };

  const renderContent = () => {
    switch (currentPath) {
      case 'attendance':
        return <AttendanceMarking setCurrentPath={setCurrentPath} />;
      case 'face-attendance':
        return <FaceRecognitionPage setCurrentPath={setCurrentPath} />;
      case 'attendance-qr':
        if (currentUser.role === 'PARENT') {
          return renderDashboard();
        }
        return <AttendanceQR setCurrentPath={setCurrentPath} />;
      case 'leave':
        return <LeaveManagement setCurrentPath={setCurrentPath} />;
      case 'reports':
        return <ReportsPage setCurrentPath={setCurrentPath} />;
      case 'profile':
        return <ProfilePage setCurrentPath={setCurrentPath} />;
      case 'dashboard':
      default:
        return renderDashboard();
    }
  };

  const dataStatusBanner = (dataLoading || dataError) ? (
    <div className="w-full px-3 sm:px-8 pt-3 relative z-30">
      {dataLoading && (
        <div className="mb-2 px-4 py-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs flex items-center gap-2.5">
          <div className="w-3.5 h-3.5 border-2 border-indigo-400/40 border-t-indigo-400 rounded-full animate-spin shrink-0" />
          <span>Syncing live data from Supabase...</span>
        </div>
      )}
      {dataError && (
        <div className="mb-2 px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-3">
          <span>Supabase error: {dataError}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={refreshData}
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={clearDataError}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  ) : null;

  // If authenticated as ADMIN or LIBRARIAN, render dedicated Sistara-style Institutional Admin Portal (unless viewing profile)
  if ((currentUser.role === 'ADMIN' || currentUser.role === 'LIBRARIAN') && currentPath !== 'profile') {
    return (
      <>
        {dataStatusBanner}
        <AdminDashboard setCurrentPath={setCurrentPath} />
        <InstallAppPrompt />
      </>
    );
  }

  return (
    <div className={`min-h-screen ${getThemeBgClass()} flex flex-col font-sans relative overflow-x-hidden transition-colors duration-300`}>
      {/* Interactive 3D Ambient Constellation Background */}
      <ThreeCanvas variant="ambient" className="opacity-35 fixed inset-0 z-0" />

      {/* Top Main Navigation for Students/Faculty/Parents */}
      <Navbar 
        currentPath={currentPath} 
        setCurrentPath={setCurrentPath} 
      />

      {dataStatusBanner}

      {/* Main Container */}
      <main className="w-full px-3 sm:px-8 py-5 sm:py-8 pb-24 lg:pb-8 flex-1 relative z-10">
        {renderContent()}
      </main>

      {/* Install Mobile & Desktop App Banner */}
      <InstallAppPrompt hasBottomNav={true} />
    </div>
  );
}

export default App;

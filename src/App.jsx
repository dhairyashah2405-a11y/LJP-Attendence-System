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
  const { currentUser, theme } = useApp();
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

  // Handle unauthenticated state - directly render AuthPage
  if (!currentUser) {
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

  // If authenticated as ADMIN or LIBRARIAN, render dedicated Sistara-style Institutional Admin Portal (unless viewing profile)
  if ((currentUser.role === 'ADMIN' || currentUser.role === 'LIBRARIAN') && currentPath !== 'profile') {
    return (
      <>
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

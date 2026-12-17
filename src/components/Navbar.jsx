import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { UserAvatar } from './UserAvatar';
import { UserProfileModal } from './UserProfileModal';
import { ThemeSelector } from './ThemeSelector';
import { 
  GraduationCap, 
  QrCode, 
  CalendarCheck, 
  FileText, 
  BarChart3, 
  LogOut, 
  UserCheck, 
  ChevronDown, 
  Menu, 
  X,
  Bell,
  ShieldAlert,
  ScanFace,
  User,
  Wifi,
  Smartphone,
  Download,
  Sparkles
} from 'lucide-react';

export const Navbar = ({ currentPath, setCurrentPath }) => {
  const { currentUser, logout } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [attendanceMenuOpen, setAttendanceMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const userDropdownRef = useRef(null);

  // Close user dropdown when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setUserDropdownOpen(false);
      }
    };
    if (userDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userDropdownOpen]);

  if (!currentUser) return null;

  const showAttendanceDropdown = currentUser.role !== 'PARENT';

  const attendanceDropdownItems = [
    { 
      path: 'face-attendance', 
      label: 'Face Recognition', 
      icon: ScanFace,
      desc: 'AI facial scan & live verification'
    },
    { 
      path: 'attendance-qr', 
      label: 'Smart QR & Counter', 
      icon: QrCode,
      desc: 'Dynamic rotating QR scanner & counter'
    },
    ...(currentUser.role === 'FACULTY' || currentUser.role === 'ADMIN'
      ? [{ 
          path: 'attendance', 
          label: 'Mark Attendance', 
          icon: CalendarCheck,
          desc: 'Manual roll call sheet'
        }]
      : [])
  ];

  const isAttendanceActive = attendanceDropdownItems.some(item => item.path === currentPath);

  return (
    <>
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      {/* Main Navbar */}
      <div className="w-full px-3 sm:px-8">
        <div className="flex items-center justify-between gap-2 h-16">
          {/* Logo & Branding */}
          <div className="flex items-center gap-2.5 sm:gap-3 cursor-pointer shrink-0 select-none min-w-0" onClick={() => setCurrentPath('dashboard')}>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 shrink-0">
              <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="flex flex-col justify-center min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base sm:text-lg tracking-tight bg-gradient-to-r from-indigo-900 via-indigo-700 to-violet-800 bg-clip-text text-transparent whitespace-nowrap">
                  LJ Polytechnic
                </span>
                <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 whitespace-nowrap">
                  Attendance Hub
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block whitespace-nowrap font-medium">
                Smart Academic Monitoring & ERP Portal
              </p>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center space-x-1">
            {/* Dashboard Link */}
            <button
              onClick={() => setCurrentPath('dashboard')}
              className={`flex items-center gap-2 px-2.5 xl:px-3.5 py-2 rounded-lg text-xs xl:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                currentPath === 'dashboard' 
                  ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
              }`}
            >
              {currentUser.role === 'ADMIN' ? (
                <ShieldAlert className={`w-4 h-4 ${currentPath === 'dashboard' ? 'text-indigo-600' : 'text-slate-500'}`} />
              ) : (
                <GraduationCap className={`w-4 h-4 ${currentPath === 'dashboard' ? 'text-indigo-600' : 'text-slate-500'}`} />
              )}
              <span>{currentUser.role === 'ADMIN' ? 'Admin Panel' : 'Dashboard'}</span>
            </button>

            {/* Attendance Dropdown with Hover Effect */}
            {showAttendanceDropdown && (
              <div 
                className="relative group py-1"
                onMouseEnter={() => setAttendanceMenuOpen(true)}
                onMouseLeave={() => setAttendanceMenuOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setAttendanceMenuOpen(prev => !prev)}
                  className={`flex items-center gap-1.5 px-2.5 xl:px-3.5 py-2 rounded-lg text-xs xl:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                    isAttendanceActive 
                      ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 group-hover:text-slate-900'
                  }`}
                >
                  <CalendarCheck className={`w-4 h-4 ${isAttendanceActive ? 'text-indigo-600' : 'text-slate-500 group-hover:text-indigo-600'}`} />
                  <span>Attendance</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    attendanceMenuOpen ? 'rotate-180 text-indigo-600' : 'text-slate-400 group-hover:rotate-180 group-hover:text-slate-600'
                  }`} />
                </button>

                {/* Dropdown Floating Menu with Invisible Hover Bridge */}
                <div 
                  className={`absolute left-0 top-full pt-1.5 z-50 min-w-[260px] transition-all duration-200 ${
                    attendanceMenuOpen 
                      ? 'opacity-100 visible translate-y-0 pointer-events-auto' 
                      : 'opacity-0 invisible -translate-y-1 pointer-events-none group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:pointer-events-auto'
                  }`}
                >
                  <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/90 p-2 space-y-1">
                    <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                      <span>Attendance Modes</span>
                      <Sparkles className="w-3 h-3 text-indigo-500" />
                    </div>

                    {attendanceDropdownItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = currentPath === item.path;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => {
                            setCurrentPath(item.path);
                            setAttendanceMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all cursor-pointer group/item ${
                            isActive 
                              ? 'bg-indigo-50 text-indigo-900 font-semibold shadow-xs' 
                              : 'hover:bg-slate-50 text-slate-700 hover:text-indigo-600'
                          }`}
                        >
                          <div className={`p-2 rounded-xl shrink-0 transition-all ${
                            isActive 
                              ? 'bg-indigo-600 text-white shadow-sm' 
                              : 'bg-slate-100 text-slate-600 group-hover/item:bg-indigo-100/70 group-hover/item:text-indigo-600'
                          }`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className={`text-xs font-bold leading-none ${isActive ? 'text-indigo-900' : 'text-slate-800 group-hover/item:text-indigo-600'}`}>
                                {item.label}
                              </span>
                              {isActive && (
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 leading-tight mt-1 truncate">
                              {item.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Leave Management */}
            <button
              onClick={() => setCurrentPath('leave')}
              className={`flex items-center gap-2 px-2.5 xl:px-3.5 py-2 rounded-lg text-xs xl:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                currentPath === 'leave' 
                  ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
              }`}
            >
              <FileText className={`w-4 h-4 ${currentPath === 'leave' ? 'text-indigo-600' : 'text-slate-500'}`} />
              <span>Leave Management</span>
            </button>

            {/* Reports & Analytics */}
            <button
              onClick={() => setCurrentPath('reports')}
              className={`flex items-center gap-2 px-2.5 xl:px-3.5 py-2 rounded-lg text-xs xl:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                currentPath === 'reports' 
                  ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
              }`}
            >
              <BarChart3 className={`w-4 h-4 ${currentPath === 'reports' ? 'text-indigo-600' : 'text-slate-500'}`} />
              <span>Reports & Analytics</span>
            </button>
          </nav>

          {/* Theme Switcher, User Profile Dropdown & Mobile Menu */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div className="relative flex items-center gap-1.5 sm:gap-3" ref={userDropdownRef}>
            {/* Theme Selector */}
            <ThemeSelector />

            {/* Green Wifi Icon */}
            <div 
              className="hidden sm:flex items-center justify-center text-emerald-500"
              title="System Connected • Real-time Sync Active"
            >
              <Wifi className="w-5 h-5 stroke-[2.2]" />
            </div>

            {/* Profile Capsule Pill Button */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setUserDropdownOpen(prev => !prev);
              }}
              className="flex items-center gap-1.5 sm:gap-2 p-1 sm:p-1.5 pr-2 sm:pr-2.5 rounded-2xl sm:rounded-full bg-[#dbe7fd] hover:bg-[#d0e0fb] border border-[#c4d7f8] shadow-xs transition-all cursor-pointer select-none"
              aria-expanded={userDropdownOpen}
              aria-label="User menu"
            >
              {/* Circular Avatar with online dot */}
              <div className="relative w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center shrink-0">
                <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-slate-300">
                  {currentUser.avatar ? (
                    <img 
                      src={currentUser.avatar} 
                      alt={currentUser.name} 
                      className="w-full h-full object-cover" 
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                    </svg>
                  )}
                </div>
                {/* Green Status Dot Indicator */}
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white" />
              </div>

              {/* Chevron Arrow */}
              <ChevronDown 
                className={`w-4 h-4 text-slate-800 transition-transform duration-200 ${
                  userDropdownOpen ? 'rotate-180' : ''
                }`} 
                strokeWidth={2.5} 
              />
            </button>

            {/* Dropdown Menu Popup */}
            {userDropdownOpen && (
              <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[68px] sm:top-full mt-0 sm:mt-2.5 z-50 sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-200/90 p-5 animate-in fade-in zoom-in-95 duration-150">
                {/* User Info Header */}
                <div className="flex items-center gap-3.5 px-1 py-1">
                  <div className="w-14 h-14 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                    {currentUser.avatar ? (
                      <img 
                        src={currentUser.avatar} 
                        alt={currentUser.name} 
                        className="w-full h-full object-cover" 
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : (
                      <svg className="w-9 h-9 text-slate-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xl font-bold text-slate-900 leading-tight truncate">
                      {currentUser.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium truncate mt-1">
                      {currentUser.email}
                    </p>
                  </div>
                </div>

                {/* Divider Line */}
                <hr className="border-slate-200 my-4" />

                {/* Profile Item */}
                <button
                  type="button"
                  onClick={() => {
                    setUserDropdownOpen(false);
                    setCurrentPath('profile');
                  }}
                  className="w-full flex items-center gap-3.5 px-2 py-2 rounded-xl text-left hover:bg-slate-50 transition-colors cursor-pointer group"
                >
                  <User className="w-5 h-5 text-blue-500 shrink-0" strokeWidth={1.8} />
                  <span className="text-sm font-semibold text-slate-700 group-hover:text-blue-600 transition-colors">
                    Profile
                  </span>
                </button>

                {/* Install App Button */}
                <button
                  type="button"
                  onClick={() => {
                    setUserDropdownOpen(false);
                    sessionStorage.removeItem('ljp_install_prompt_dismissed');
                    window.dispatchEvent(new Event('open-install-guide'));
                  }}
                  className="w-full flex items-center gap-3.5 px-2 py-2 rounded-xl text-left hover:bg-indigo-50/70 transition-colors cursor-pointer group"
                >
                  <Smartphone className="w-5 h-5 text-indigo-600 shrink-0" strokeWidth={1.8} />
                  <span className="text-sm font-semibold text-slate-700 group-hover:text-indigo-600 transition-colors flex items-center justify-between flex-1">
                    <span>Install App</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-700">PWA</span>
                  </span>
                </button>

                {/* Divider Line */}
                <hr className="border-slate-200 my-4" />

                {/* Log Out Item */}
                <button
                  type="button"
                  onClick={() => {
                    setUserDropdownOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-3.5 px-2 py-2 rounded-xl text-left hover:bg-rose-50/70 transition-colors cursor-pointer group"
                >
                  <LogOut className="w-5 h-5 text-rose-500 shrink-0" strokeWidth={1.8} />
                  <span className="text-sm font-semibold text-slate-700 group-hover:text-rose-600 transition-colors">
                    Log Out
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex lg:hidden items-center">
            <button
              type="button"
              onClick={() => {
                setUserDropdownOpen(false);
                setMobileMenuOpen(!mobileMenuOpen);
              }}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCurrentPath('profile');
              }}
              className="flex items-center gap-2 text-left cursor-pointer hover:opacity-80 transition-opacity"
            >
              <UserAvatar user={currentUser} size="sm" />
              <div>
                <p className="text-xs font-semibold text-slate-900">{currentUser.name}</p>
                <p className="text-[11px] text-slate-500 font-mono truncate max-w-[170px]">{currentUser.email}</p>
              </div>
            </button>
            <button
              onClick={logout}
              className="text-xs text-rose-600 font-medium px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => {
                setCurrentPath('dashboard');
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentPath === 'dashboard' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {currentUser.role === 'ADMIN' ? (
                <ShieldAlert className="w-4 h-4 text-indigo-600" />
              ) : (
                <GraduationCap className="w-4 h-4 text-indigo-600" />
              )}
              <span>{currentUser.role === 'ADMIN' ? 'Admin Panel' : 'Dashboard'}</span>
            </button>

            {showAttendanceDropdown && (
              <div className="pt-2 pb-1 space-y-1 border-t border-slate-100 my-1">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Attendance Modes
                </div>
                {attendanceDropdownItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentPath === item.path;
                  return (
                    <button
                      key={item.path}
                      onClick={() => {
                        setCurrentPath(item.path);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium pl-6 ${
                        isActive ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-indigo-600" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              onClick={() => {
                setCurrentPath('leave');
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentPath === 'leave' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>Leave Management</span>
            </button>

            <button
              onClick={() => {
                setCurrentPath('reports');
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentPath === 'reports' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <span>Reports & Analytics</span>
            </button>

            {/* Install App Mobile Entry */}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                sessionStorage.removeItem('ljp_install_prompt_dismissed');
                window.dispatchEvent(new Event('open-install-guide'));
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-bold bg-indigo-600 text-white shadow-xs cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4" />
                <span>Install Mobile App</span>
              </div>
              <Download className="w-4 h-4 text-indigo-200" />
            </button>
          </div>
        </div>
      )}

      {/* Profile Overview & Photo Editor Modal */}
      <UserProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        onNavigate={setCurrentPath}
      />
    </header>

    {/* Mobile Bottom Navigation Bar */}
    <nav
      aria-label="Mobile quick navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className={`grid ${showAttendanceDropdown ? 'grid-cols-5' : 'grid-cols-3'} h-16 px-1`}>
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setCurrentPath('dashboard');
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
            currentPath === 'dashboard' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          {currentUser.role === 'ADMIN' ? (
            <ShieldAlert className="w-5 h-5" />
          ) : (
            <GraduationCap className="w-5 h-5" />
          )}
          <span>Home</span>
        </button>

        {showAttendanceDropdown && (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setCurrentPath('face-attendance');
            }}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              currentPath === 'face-attendance' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ScanFace className="w-5 h-5" />
            <span>Face ID</span>
          </button>
        )}

        {showAttendanceDropdown && (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setCurrentPath('attendance-qr');
            }}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              currentPath === 'attendance-qr' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <QrCode className="w-5 h-5" />
            <span>Smart QR</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setCurrentPath('leave');
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
            currentPath === 'leave' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-5 h-5" />
          <span>Leave</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setCurrentPath('reports');
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
            currentPath === 'reports' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          <span>Reports</span>
        </button>
      </div>
    </nav>
    </>
  );
};

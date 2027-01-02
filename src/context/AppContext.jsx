import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  INITIAL_USERS, 
  SUBJECTS as DEFAULT_SUBJECTS, 
  CLASS_ROSTER as DEFAULT_ROSTER, 
  INITIAL_FACULTY,
  TODAY_SCHEDULE, 
  INITIAL_LEAVES, 
  ANNOUNCEMENTS,
  INITIAL_ASSIGNMENTS,
  ACADEMIC_PERFORMANCE,
  PARENT_NOTIFICATIONS,
  SYSTEM_ACTIVITIES,
  FACE_FAILURE_LOGS
} from '../data/mockData';
import { supabaseService, calculateAttendanceFromRecords } from '../services/supabaseService';
import { supabase } from '../lib/supabase';
import {
  signUpWithFirebaseEmail,
  signInWithFirebaseEmail,
  resetFirebasePassword,
  signOutFirebase
} from '../lib/firebase';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { extractFaceDescriptor } from '../utils/faceMatcher';

const AppContext = createContext();

const SESSION_USER_KEY = 'ljp_session_user';
const REMEMBER_USER_KEY = 'ljp_user';
const REMEMBER_FLAG_KEY = 'ljp_remember_me';
const REGISTERED_USERS_KEY = 'ljp_registered_users';

export const buildUserAuthQrToken = (user) => {
  if (user?.authQrToken) return user.authQrToken;
  const tag = String(user?.rollNo || user?.id || 'USER')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  return `LJP-AUTH-${tag}`;
};

const safeReadLocalJson = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    return parsed ?? fallback;
  } catch (err) {
    console.warn(`Invalid ${key} in localStorage, using fallback:`, err);
    return fallback;
  }
};

const normalizeStoredUser = (parsed) => {
  if (!parsed || typeof parsed !== 'object' || !parsed.email) {
    return null;
  }
  if (parsed.name === "Dean Academic Office" || parsed.name === "Dhairya Patel") {
    return { ...parsed, name: "Shah Dhairya" };
  }
  return parsed;
};

const readInitialUser = () => {
  try {
    const sessionSaved = sessionStorage.getItem(SESSION_USER_KEY);
    if (sessionSaved) {
      const normalized = normalizeStoredUser(JSON.parse(sessionSaved));
      if (normalized) return normalized;
    }

    if (localStorage.getItem(REMEMBER_FLAG_KEY) === 'true') {
      const rememberedSaved = localStorage.getItem(REMEMBER_USER_KEY);
      if (rememberedSaved) {
        const normalized = normalizeStoredUser(JSON.parse(rememberedSaved));
        if (normalized) {
          sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(normalized));
          return normalized;
        }
      }
    } else {
      // Clear any stale auto-saved user from prior builds so users start on Login / Sign Up
      localStorage.removeItem(REMEMBER_USER_KEY);
    }
  } catch (err) {
    console.warn("Invalid saved user session, starting unauthenticated:", err);
  }
  return null;
};

const persistUserSession = (user, rememberMeOption) => {
  try {
    if (typeof rememberMeOption === 'boolean') {
      if (rememberMeOption) {
        localStorage.setItem(REMEMBER_FLAG_KEY, 'true');
      } else {
        localStorage.removeItem(REMEMBER_FLAG_KEY);
        localStorage.removeItem(REMEMBER_USER_KEY);
      }
    }

    if (!user) {
      sessionStorage.removeItem(SESSION_USER_KEY);
      localStorage.removeItem(REMEMBER_USER_KEY);
      localStorage.removeItem(REMEMBER_FLAG_KEY);
      return;
    }

    const serialized = JSON.stringify(user);
    sessionStorage.setItem(SESSION_USER_KEY, serialized);

    if (localStorage.getItem(REMEMBER_FLAG_KEY) === 'true') {
      localStorage.setItem(REMEMBER_USER_KEY, serialized);
    }
  } catch (err) {
    console.warn("Failed to persist user session:", err);
  }
};

const mapProfileToAppUser = (authUser, profile = null) => {
  if (!authUser) return null;
  const meta = authUser.user_metadata || {};
  const email = profile?.email || authUser.email || '';
  const name =
    profile?.name ||
    meta.name ||
    meta.full_name ||
    (email ? email.split('@')[0] : 'Student');
  const rollNo = profile?.roll_no || meta.roll_no || '';
  const enrollmentNo = profile?.enrollment_no || meta.enrollment_no || '';
  const department = profile?.department || meta.department || 'Information Technology';
  const avatar = profile?.avatar_url || meta.avatar_url || meta.picture || '';
  const role = profile?.role || 'STUDENT';
  const cleanTag = String(rollNo || authUser.id || 'USER')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();

  return {
    id: authUser.id,
    email,
    name,
    role,
    rollNo,
    enrollmentNo,
    department,
    semester: 'Semester 5',
    division: rollNo || 'IT-A',
    avatar,
    phone: meta.phone || '',
    attendanceRate: 0,
    attendedLectures: 0,
    totalLectures: 0,
    sessionsCount: 0,
    faceRegistered: false,
    biometricHash: `BIO-HASH-${cleanTag}-LJP`,
    authQrToken: `LJP-AUTH-${cleanTag}`
  };
};

export const AppProvider = ({ children }) => {
  // 1. Current Authenticated User (Managed by Supabase Auth session)
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loginActivity, setLoginActivity] = useState([]);
  const [faceHydrationTick, setFaceHydrationTick] = useState(0);

  const clearDataError = () => setDataError(null);

  const loadUserProfile = async (authUser) => {
    if (!authUser || !supabase) return null;
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (error) {
        console.warn('Could not load user profile:', error.message);
      }

      const mapped = mapProfileToAppUser(authUser, profile);
      const savedFacePhoto = getFacePhotoForUser(mapped);
      const enriched = {
        ...mapped,
        avatar: mapped.avatar || savedFacePhoto || '',
        ...(savedFacePhoto ? { facePhoto: savedFacePhoto, faceRegistered: true } : {}),
      };
      setCurrentUser(enriched);
      return enriched;
    } catch (err) {
      console.warn('Error loading user profile:', err);
      const fallback = mapProfileToAppUser(authUser, null);
      setCurrentUser(fallback);
      return fallback;
    }
  };

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let isMounted = true;

    const initAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('Supabase getSession error:', error.message);
        }
        if (isMounted && session?.user) {
          await loadUserProfile(session.user);
        }
      } catch (err) {
        console.warn('Auth initialization failed:', err);
      } finally {
        if (isMounted) setAuthLoading(false);
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      if (session?.user) {
        await loadUserProfile(session.user);
      } else if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setIsPasswordRecovery(false);
        persistUserSession(null);
      }
      setAuthLoading(false);
    });

    let appUrlListener = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appUrlOpen', async ({ url }) => {
        if (!url || !url.startsWith('edu.ljpolytechnic.attendancehub://auth-callback')) return;
        try {
          await Browser.close().catch(() => {});
          const parsedUrl = new URL(url);
          const code = parsedUrl.searchParams.get('code');
          if (code) {
            await supabase.auth.exchangeCodeForSession(code);
            return;
          }
          if (parsedUrl.hash) {
            const hashParams = new URLSearchParams(parsedUrl.hash.replace(/^#/, ''));
            const accessToken = hashParams.get('access_token');
            const refreshToken = hashParams.get('refresh_token');
            if (accessToken && refreshToken) {
              await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken,
              });
            }
          }
        } catch (err) {
          console.warn('Failed to handle Android OAuth callback:', err);
        }
      }).then((handle) => {
        appUrlListener = handle;
      });
    }

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
      appUrlListener?.remove();
    };
  }, []);

  // 2. Active Subjects & Student Attendance
  const [subjects, setSubjects] = useState(() => {
    try {
      const saved = localStorage.getItem('ljp_subjects');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.warn("Invalid ljp_subjects in localStorage:", err);
    }
    return DEFAULT_SUBJECTS;
  });

  // 3. Class Roster for Faculty Attendance Marking
  const [roster, setRoster] = useState(() => {
    try {
      const saved = localStorage.getItem('ljp_roster');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((s, idx) => ({
            ...s,
            parentPhone: s.parentPhone || (DEFAULT_ROSTER[idx]?.parentPhone || `+91 98251 ${String(10001 + idx).slice(-5)}`)
          }));
        }
      }
    } catch (err) {
      console.warn("Invalid ljp_roster in localStorage:", err);
    }
    return DEFAULT_ROSTER;
  });

  // 4. Leave Applications
  const [leaves, setLeaves] = useState(() => {
    try {
      const saved = localStorage.getItem('ljp_leaves');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.warn("Invalid ljp_leaves in localStorage:", err);
    }
    return INITIAL_LEAVES;
  });

  // 5. Active Schedule
  const [schedule, setSchedule] = useState(() => {
    try {
      const saved = localStorage.getItem('ljp_schedule');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.warn("Invalid ljp_schedule in localStorage:", err);
    }
    return TODAY_SCHEDULE;
  });

  // 6. Attendance Sessions History
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('ljp_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.warn("Invalid ljp_history in localStorage:", err);
    }
    return [
      {
        id: "att_101",
        date: "2026-10-24",
        subject: "Analysis & Design of Algorithms (ADA)",
        code: "3150703",
        takenBy: "Prof. Rajesh Sharma",
        presentCount: 10,
        absentCount: 2,
        total: 12,
        percentage: 83.3
      },
      {
        id: "att_102",
        date: "2026-10-23",
        subject: "Computer Networks (CN)",
        code: "3150710",
        takenBy: "Dr. Anjali Mehta",
        presentCount: 11,
        absentCount: 1,
        total: 12,
        percentage: 91.6
      }
    ];
  });

  // 7. Dynamic QR Security Token (rotates every 15 seconds for all subjects)
  const [tokenSeed, setTokenSeed] = useState(() => Math.floor(100000 + Math.random() * 900000));
  const [qrToken, setQrToken] = useState(() => "LJP-ADA-" + Math.floor(100000 + Math.random() * 900000));
  const [qrSecondsLeft, setQrSecondsLeft] = useState(15);

  // Helper to generate dynamic QR token for any specific subject
  const getSubjectQrToken = (subjectOrId) => {
    const sub = typeof subjectOrId === 'string' 
      ? subjects.find(s => s.id === subjectOrId || s.code === subjectOrId || s.shortName === subjectOrId)
      : subjectOrId;
    const tag = (sub?.shortName || sub?.code || 'GEN').replace(/[^a-zA-Z0-9]/g, '');
    return `LJP-${tag}-${tokenSeed}`;
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setQrSecondsLeft((prev) => {
        if (prev <= 1) {
          const newSeed = Math.floor(100000 + Math.random() * 900000);
          setTokenSeed(newSeed);
          setQrToken("LJP-ADA-" + newSeed);
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch live data from Supabase whenever authenticated user changes (no silent mock fallback)
  const refreshData = async () => {
    if (!currentUser || !supabaseService.isAvailable()) return;
    if (supabase) {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token && (currentUser?.authMode === 'face' || currentUser?.authMode === 'qr')) {
        setDataError(null);
        setDataLoading(false);
        return;
      }
    }
    setDataLoading(true);
    setDataError(null);
    const { data, error } = await supabaseService.fetchInitialData();
    if (error) {
      setDataError(error);
      setDataLoading(false);
      return;
    }
    if (data) {
      setSubjects(data.subjects || []);
      setRoster(data.roster || []);
      setHistory(data.history || []);
      setAttendanceRecords(data.attendanceRecords || []);
      setLeaves(data.leaves || []);
      setAnnouncements(data.announcements || []);
      setFacultyList(data.facultyList || []);
      setFacultyPunchIns(data.facultyPunchIns || []);
      setAssignments(data.assignments || []);
      setParentNotifications(data.parentNotifications || []);
      if (data.adminSettings) setAdminSettings(data.adminSettings);
    }
    const actRes = await supabaseService.fetchLoginActivity(50);
    if (!actRes.error) {
      setLoginActivity(actRes.data || []);
    }
    setDataLoading(false);
  };

  useEffect(() => {
    if (currentUser?.id && supabaseService.isAvailable()) {
      refreshData();
      const unsubscribe = supabaseService.subscribeRealtime(() => {
        refreshData();
      });
      return () => unsubscribe();
    } else if (!currentUser) {
      setDataError(null);
      setAttendanceRecords([]);
      setLoginActivity([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  // Save active user session changes
  useEffect(() => {
    persistUserSession(currentUser);
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('ljp_subjects', JSON.stringify(subjects));
  }, [subjects]);

  useEffect(() => {
    localStorage.setItem('ljp_roster', JSON.stringify(roster));
  }, [roster]);

  useEffect(() => {
    localStorage.setItem('ljp_leaves', JSON.stringify(leaves));
  }, [leaves]);

  useEffect(() => {
    localStorage.setItem('ljp_history', JSON.stringify(history));
  }, [history]);

  // 8. Faculty Members List
  const [facultyList, setFacultyList] = useState(() => safeReadLocalJson('ljp_faculty', INITIAL_FACULTY));

  useEffect(() => {
    localStorage.setItem('ljp_faculty', JSON.stringify(facultyList));
  }, [facultyList]);

  // 9. Institutional Announcements
  const [announcements, setAnnouncements] = useState(() => safeReadLocalJson('ljp_announcements', ANNOUNCEMENTS));

  useEffect(() => {
    localStorage.setItem('ljp_announcements', JSON.stringify(announcements));
  }, [announcements]);

  // 10. Admin Configuration / Policy Settings
  const [adminSettings, setAdminSettings] = useState(() => safeReadLocalJson('ljp_admin_settings', {
    minAttendanceThreshold: 75,
    geoFenceRadius: 50,
    qrRefreshRate: 15,
    instituteName: "L.J. Polytechnic (LJP)",
    academicYear: "2026-2027",
    semester: "Odd (Sem 5)"
  }));

  useEffect(() => {
    localStorage.setItem('ljp_admin_settings', JSON.stringify(adminSettings));
  }, [adminSettings]);

  // 11. Student Assignments
  const [assignments, setAssignments] = useState(() => safeReadLocalJson('ljp_assignments', INITIAL_ASSIGNMENTS));

  useEffect(() => {
    localStorage.setItem('ljp_assignments', JSON.stringify(assignments));
  }, [assignments]);

  // Timetable Schedule Management Methods
  const addScheduleSlot = (newSlot) => {
    const slot = {
      id: "sch_" + Date.now(),
      status: "Upcoming",
      ...newSlot
    };
    setSchedule(prev => [...prev, slot]);
    return slot;
  };

  const updateScheduleSlot = (slotId, updatedFields) => {
    setSchedule(prev => prev.map(s => s.id === slotId ? { ...s, ...updatedFields } : s));
  };

  const deleteScheduleSlot = (slotId) => {
    setSchedule(prev => prev.filter(s => s.id !== slotId));
  };

  // Assignment Management Methods
  const addAssignment = async (newAsn) => {
    const asn = {
      id: "asn_" + Date.now(),
      status: "ACTIVE",
      department: currentUser?.department || "Information Technology",
      facultyName: currentUser?.name || "Faculty",
      facultyEmail: currentUser?.email || "",
      createdAt: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      ...newAsn
    };
    setAssignments(prev => [asn, ...prev]);
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.addAssignment(asn);
      if (!res.success) {
        setDataError(res.error);
        setAssignments(prev => prev.filter(a => a.id !== asn.id));
        return null;
      }
    }
    return asn;
  };

  const deleteAssignment = async (asnId) => {
    const prevList = assignments;
    setAssignments(prev => prev.filter(a => a.id !== asnId));
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.deleteAssignment(asnId);
      if (!res.success) {
        setDataError(res.error);
        setAssignments(prevList);
      }
    }
  };

  // 12. Academic Performance Marks
  const [academicMarks] = useState(() => safeReadLocalJson('ljp_academic_marks', ACADEMIC_PERFORMANCE));

  // 13. Parent Verified Notifications Log
  const [parentNotifications, setParentNotifications] = useState(() => safeReadLocalJson('ljp_parent_notifs', PARENT_NOTIFICATIONS));

  useEffect(() => {
    localStorage.setItem('ljp_parent_notifs', JSON.stringify(parentNotifications));
  }, [parentNotifications]);

  // Theme Management
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem('ljp_theme');
      if (saved === 'light' || saved === 'academic') return 'light';
      if (saved === 'dark' || saved === 'emerald' || saved === 'sapphire' || saved === 'midnight') return 'dark';
    } catch (e) {
      console.warn("Theme load error:", e);
    }
    return 'dark';
  });

  const setTheme = (newTheme) => {
    const normalized = (newTheme === 'light' || newTheme === 'academic') ? 'light' : 'dark';
    setThemeState(normalized);
    try {
      localStorage.setItem('ljp_theme', normalized);
    } catch (e) {
      console.warn("Theme save error:", e);
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    ['theme-light', 'theme-dark', 'theme-emerald', 'theme-sapphire', 'theme-midnight', 'theme-academic', 'dark'].forEach(cls => {
      root.classList.remove(cls);
      body.classList.remove(cls);
    });
    root.classList.add(`theme-${theme}`);
    body.classList.add(`theme-${theme}`);
    root.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      root.classList.add('dark');
      body.classList.add('dark');
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
    }
  }, [theme]);

  // 14. Admin Telemetry & Activity Logs
  const [systemActivities] = useState(() => safeReadLocalJson('ljp_system_activities', SYSTEM_ACTIVITIES));

  const [faceFailureLogs] = useState(() => safeReadLocalJson('ljp_face_failures', FACE_FAILURE_LOGS));

  const sendFacultyMessage = async (facultyEmail, facultyName, messageText) => {
    const newNotif = {
      id: "msg_" + Date.now(),
      studentId: currentUser?.id || "",
      studentName: currentUser?.name || "Parent",
      rollNo: currentUser?.rollNo || "",
      parentEmail: currentUser?.email || "",
      senderName: currentUser?.name || "Parent",
      senderRole: currentUser?.role || "PARENT",
      type: "FACULTY_COMMUNICATION",
      title: `Message sent to ${facultyName}`,
      date: "Just now",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      message: `Parent note: "${messageText}" successfully relayed to ${facultyName} (${facultyEmail}).`
    };
    setParentNotifications(prev => [newNotif, ...prev]);
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.addParentNotification(newNotif);
      if (!res.success) setDataError(res.error);
    }
    return newNotif;
  };

  const sendParentNotification = async ({ studentName, studentRoll, parentEmail, type, title, message, attendanceRate, urgency = "HIGH" }) => {
    const newNotif = {
      id: "alert_" + Date.now(),
      studentName: studentName || "Student",
      rollNo: studentRoll || "",
      studentRoll: studentRoll || "",
      parentEmail: parentEmail || "",
      senderName: currentUser?.name || "Faculty",
      senderRole: currentUser?.role || "FACULTY",
      type: type || "ATTENDANCE_DEFICIT",
      title: title || `Official Attendance & Academic Alert: ${studentName}`,
      date: new Date().toLocaleDateString("en-GB", { day: 'numeric', month: 'short', year: 'numeric' }),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      message,
      attendanceRate,
      urgency,
      sender: currentUser?.name || "Faculty"
    };
    setParentNotifications(prev => [newNotif, ...prev]);
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.addParentNotification(newNotif);
      if (!res.success) {
        setDataError(res.error);
        setParentNotifications(prev => prev.filter(n => n.id !== newNotif.id));
        return null;
      }
    }
    return newNotif;
  };

  // 15. Face Biometric Profiles & Verification Records (Student & Faculty Only)
  const [faceProfiles, setFaceProfiles] = useState(() => safeReadLocalJson('ljp_face_profiles', {
    "usr_student_1": {
      enrolled: true,
      enrolledAt: "2026-09-10 11:30 AM",
      name: "Shah Dhairya",
      rollNo: "21IT042",
      role: "STUDENT",
      biometricHash: "BIO-HASH-9812-7489-LJP"
    },
    "usr_faculty_1": {
      enrolled: true,
      enrolledAt: "2026-09-08 09:15 AM",
      name: "Prof. Rajesh Sharma",
      role: "FACULTY",
      biometricHash: "BIO-HASH-4412-9901-LJP"
    }
  }));

  useEffect(() => {
    localStorage.setItem('ljp_face_profiles', JSON.stringify(faceProfiles));
  }, [faceProfiles]);

  const [facultyPunchIns, setFacultyPunchIns] = useState(() => safeReadLocalJson('ljp_faculty_punch_ins', [
    {
      id: "pnc_1",
      facultyId: "usr_faculty_1",
      facultyName: "Prof. Rajesh Sharma",
      date: new Date().toISOString().split("T")[0],
      time: "09:05 AM",
      status: "PRESENT",
      verificationMethod: "AI Face Recognition",
      confidence: 98.7,
      location: "L.J. Polytechnic Campus (IT Department)"
    }
  ]));

  useEffect(() => {
    localStorage.setItem('ljp_faculty_punch_ins', JSON.stringify(facultyPunchIns));
  }, [facultyPunchIns]);

  const getFacePhotoForUser = (userObj) => {
    if (!userObj) return '';
    const dsById = userObj.id ? faceDataset[userObj.id] : null;
    const dsByRoll = userObj.rollNo ? faceDataset[userObj.rollNo] : null;
    const fpById = userObj.id ? faceProfiles[userObj.id] : null;
    const regUsers = safeReadLocalJson(REGISTERED_USERS_KEY, []);
    const regMatch = regUsers.find(
      (u) =>
        (userObj.id && u?.id === userObj.id) ||
        (userObj.rollNo && u?.rollNo?.toLowerCase() === userObj.rollNo.toLowerCase()) ||
        (userObj.email && u?.email?.toLowerCase() === userObj.email.toLowerCase())
    );
    return (
      dsById?.photos?.[0] ||
      dsByRoll?.photos?.[0] ||
      fpById?.facePhoto ||
      regMatch?.facePhoto ||
      regMatch?.avatar ||
      ''
    );
  };

  const enrollFaceProfile = (userId, profileData) => {
    setFaceProfiles(prev => ({
      ...prev,
      [userId]: {
        ...profileData,
        enrolled: true,
        enrolledAt: new Date().toLocaleString()
      }
    }));
  };

  // 16. Face Dataset for Real-time Facial Attendance & Recognition
  const [faceDataset, setFaceDataset] = useState(() => {
    try {
      const saved = localStorage.getItem('ljp_face_dataset');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {
      console.warn("Failed to load ljp_face_dataset from localStorage:", e);
    }
    // Default pre-enrolled student reference photos
    return {
      "std_4": {
        studentId: "std_4",
        rollNo: "21IT004",
        name: "Shah Dhairya",
        photos: [
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80"
        ],
        enrolledAt: "2026-08-10 10:30 AM",
        features: { eyeDistance: 64, faceRatio: 1.34 }
      },
      "std_1": {
        studentId: "std_1",
        rollNo: "21IT001",
        name: "Aarav Shah",
        photos: [
          "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fit=crop&q=80"
        ],
        enrolledAt: "2026-08-11 11:15 AM",
        features: { eyeDistance: 62, faceRatio: 1.31 }
      },
      "std_2": {
        studentId: "std_2",
        rollNo: "21IT002",
        name: "Bhavya Trivedi",
        photos: [
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80"
        ],
        enrolledAt: "2026-08-12 02:20 PM",
        features: { eyeDistance: 65, faceRatio: 1.36 }
      },
      "std_5": {
        studentId: "std_5",
        rollNo: "21IT005",
        name: "Diya Joshi",
        photos: [
          "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&auto=format&fit=crop&q=80"
        ],
        enrolledAt: "2026-08-14 09:45 AM",
        features: { eyeDistance: 61, faceRatio: 1.29 }
      },
      "std_7": {
        studentId: "std_7",
        rollNo: "21IT007",
        name: "Falguni Dave",
        photos: [
          "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80"
        ],
        enrolledAt: "2026-08-15 01:10 PM",
        features: { eyeDistance: 63, faceRatio: 1.32 }
      }
    };
  });

  useEffect(() => {
    localStorage.setItem('ljp_face_dataset', JSON.stringify(faceDataset));
  }, [faceDataset]);

  const addFaceToDataset = (studentId, photoDataUrl, faceDescriptor = null) => {
    const student = roster.find(s => s.id === studentId || s.rollNo === studentId);
    setFaceDataset(prev => {
      const existing = prev[studentId] || {
        studentId,
        rollNo: student?.rollNo || studentId,
        name: student?.name ? student.name.replace(" (You)", "") : "Enrolled Student",
        photos: [],
        enrolledAt: new Date().toLocaleString()
      };
      return {
        ...prev,
        [studentId]: {
          ...existing,
          photos: [photoDataUrl, ...(existing.photos || [])].slice(0, 5),
          ...(faceDescriptor ? { faceDescriptor } : {}),
          enrolledAt: new Date().toLocaleString()
        }
      };
    });
    if (
      photoDataUrl &&
      currentUser &&
      (currentUser.id === studentId ||
        (currentUser.rollNo && currentUser.rollNo === studentId) ||
        (student?.email && currentUser.email?.toLowerCase() === student.email.toLowerCase()))
    ) {
      setCurrentUser(prev =>
        prev
          ? {
              ...prev,
              facePhoto: photoDataUrl,
              avatar: prev.avatar || photoDataUrl,
              faceRegistered: true
            }
          : prev
      );
    }
  };

  const removeFaceFromDataset = (studentId, photoIndex = 0) => {
    setFaceDataset(prev => {
      if (!prev[studentId]) return prev;
      const updatedPhotos = (prev[studentId].photos || []).filter((_, idx) => idx !== photoIndex);
      if (updatedPhotos.length === 0) {
        const next = { ...prev };
        delete next[studentId];
        return next;
      }
      return {
        ...prev,
        [studentId]: {
          ...prev[studentId],
          photos: updatedPhotos
        }
      };
    });
  };

  const finalizeFaceAttendanceSession = (presentStudentIds = [], absentStudentIds = [], subjectId = null) => {
    // 1. Update roster statuses
    setRoster(prev => prev.map(s => {
      if (presentStudentIds.includes(s.id) || presentStudentIds.includes(s.rollNo)) {
        return { ...s, status: 'PRESENT' };
      }
      if (absentStudentIds.includes(s.id) || absentStudentIds.includes(s.rollNo)) {
        return { ...s, status: 'ABSENT' };
      }
      return s;
    }));

    // 2. Target Subject
    const targetSub = subjects.find(s => s.id === subjectId || s.code === subjectId) || subjects[0];
    
    // 3. Create session record
    const presentCount = presentStudentIds.length;
    const absentCount = absentStudentIds.length;
    const total = presentCount + absentCount;
    const percentage = total > 0 ? Number(((presentCount / total) * 100).toFixed(1)) : 100;

    const newRecord = {
      id: "att_face_" + Date.now(),
      date: new Date().toISOString().split("T")[0],
      subject: targetSub?.name || "Classroom Session",
      code: targetSub?.code || "3150703",
      takenBy: currentUser?.name || targetSub?.faculty || "Prof. Rajesh Sharma",
      presentCount: presentCount,
      absentCount: absentCount,
      total: total,
      percentage: percentage,
      method: "AI Face Recognition (Dataset Matched)"
    };

    setHistory(prev => [newRecord, ...prev]);

    // 4. Update subject metrics
    if (targetSub) {
      setSubjects(prev => prev.map(sub => {
        if (sub.id === targetSub.id) {
          return {
            ...sub,
            totalLectures: (sub.totalLectures || 0) + 1,
            attended: presentStudentIds.includes(currentUser?.id) ? (sub.attended || 0) + 1 : (sub.attended || 0)
          };
        }
        return sub;
      }));
    }

    return newRecord;
  };

  const markStudentFaceAttendance = (subjectId, confidence = 98.4) => {
    const targetSub = subjects.find(s => s.id === subjectId || s.code === subjectId || s.shortName === subjectId) || subjects[0];
    
    // Increment student subject attendance
    setSubjects(prev => prev.map(sub => {
      if (sub.id === targetSub.id) {
        return {
          ...sub,
          attended: sub.attended + 1,
          totalLectures: sub.totalLectures + 1
        };
      }
      return sub;
    }));

    // Update student status in class roster and live metrics
    setRoster(prev => prev.map(s => {
      if (s.email?.toLowerCase() === currentUser?.email?.toLowerCase() || s.id === currentUser?.id) {
        return { ...s, status: 'PRESENT' };
      }
      return s;
    }));

    if (currentUser && currentUser.role === 'STUDENT') {
      const newAttended = (currentUser.attendedLectures || 0) + 1;
      const newTotal = (currentUser.totalLectures || 0) + 1;
      const newRate = Number(((newAttended / newTotal) * 100).toFixed(1));
      const updatedUser = {
        ...currentUser,
        attendedLectures: newAttended,
        totalLectures: newTotal,
        attendanceRate: newRate
      };
      setCurrentUser(updatedUser);
      persistUserSession(updatedUser);
      setRoster(prev => prev.map(s => s.id === currentUser.id || s.email?.toLowerCase() === currentUser.email?.toLowerCase() ? { ...s, attendanceRate: newRate, status: 'PRESENT' } : s));
    }

    if (!targetSub) {
      return { success: false, message: 'No subject available to record attendance.' };
    }

    // Append to attendance history with biometric metadata
    const newRecord = {
      id: "att_face_" + Date.now(),
      date: new Date().toISOString().split("T")[0],
      subject: targetSub.name,
      code: targetSub?.code || 'GEN',
      takenBy: "AI Biometric Verification Engine",
      presentCount: 1,
      absentCount: 0,
      total: 1,
      percentage: 100,
      isFaceVerified: true,
      confidence: confidence,
      studentName: currentUser?.name || "Shah Dhairya",
      rollNo: currentUser?.rollNo || "21IT042"
    };

    setHistory(prev => [newRecord, ...prev]);
    return { success: true, subject: targetSub, record: newRecord };
  };

  const batchMarkRosterPresent = (studentIds) => {
    if (!Array.isArray(studentIds) || studentIds.length === 0) return;
    setRoster(prev => prev.map(s => {
      if (studentIds.includes(s.id) || studentIds.includes(s.rollNo)) {
        return { ...s, status: 'PRESENT' };
      }
      return s;
    }));
  };

  const recordFacultyDutyPunchIn = async ({ confidence = 98.9, location = "L.J. Polytechnic Campus" } = {}) => {
    const punchRecord = {
      id: "pnc_" + Date.now(),
      facultyId: currentUser?.id || "",
      facultyName: currentUser?.name || "Faculty",
      facultyEmail: currentUser?.email || "",
      department: currentUser?.department || "Information Technology",
      type: "DUTY_PUNCH_IN",
      timestamp: new Date().toISOString(),
      date: new Date().toISOString().split("T")[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: "PRESENT",
      verificationMethod: "AI Face Recognition",
      confidence: confidence,
      location: location
    };

    setFacultyPunchIns(prev => [punchRecord, ...prev]);
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.addFacultyPunchIn(punchRecord);
      if (!res.success) setDataError(res.error);
    }
    return punchRecord;
  };

  // Auth Functions (Supabase Auth)
  const login = async (email, password) => {
    if (!supabase) {
      return { success: false, message: 'Supabase is not configured. Check your environment variables.' };
    }
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { success: false, message: 'Please enter both email and password.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        return {
          success: false,
          message: error.message || 'Invalid email or password.'
        };
      }

      if (!data?.user) {
        return {
          success: false,
          message: 'Sign in failed. Please check your credentials and try again.'
        };
      }

      const mapped = await loadUserProfile(data.user);

      // Sync sign-in with Firebase Auth (smart-attendence-system-b8fe5)
      const fbRes = await signInWithFirebaseEmail(cleanEmail, password);
      if (!fbRes.success && fbRes.code === 'auth/user-not-found') {
        await signUpWithFirebaseEmail(cleanEmail, password, mapped?.name || '');
      }

      if (mapped) {
        supabaseService.recordLoginActivity({
          userId: mapped.id,
          email: mapped.email,
          name: mapped.name,
          role: mapped.role,
          eventType: 'LOGIN',
          authMethod: 'EMAIL',
        });
      }

      return { success: true, user: mapped };
    } catch (err) {
      return {
        success: false,
        message: err?.message || 'Unable to sign in right now. Please try again.'
      };
    }
  };

  const signup = async ({
    name,
    email,
    password,
    rollNo,
    enrollmentNo,
    department,
    facePhoto = null,
    faceDescriptor = null,
  }) => {
    if (!supabase) {
      return { success: false, message: 'Supabase is not configured. Check your environment variables.' };
    }

    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = (name || '').trim();
    if (!cleanEmail || !password || !cleanName) {
      return { success: false, message: 'Name, email, and password are required.' };
    }

    try {
      const redirectTo = Capacitor.isNativePlatform()
        ? 'edu.ljpolytechnic.attendancehub://auth-callback'
        : window.location.origin;

      // Never pass role from client; DB trigger handle_new_user() enforces 'STUDENT'
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            name: cleanName,
            roll_no: rollNo || '',
            enrollment_no: enrollmentNo || '',
            department: department || 'Information Technology',
          },
        },
      });

      if (error) {
        return { success: false, message: error.message || 'Could not create account.' };
      }

      if (!data?.user) {
        return { success: false, message: 'Sign up failed. Please try again.' };
      }

      // Sync new account to Firebase Auth (smart-attendence-system-b8fe5)
      await signUpWithFirebaseEmail(cleanEmail, password, cleanName);

      if (!data.session) {
        return {
          success: true,
          requiresEmailConfirmation: true,
          message: 'Account created! Please check your email to confirm your account before signing in.',
        };
      }

      const mapped = await loadUserProfile(data.user);

      if (mapped) {
        supabaseService.recordLoginActivity({
          userId: mapped.id,
          email: mapped.email,
          name: mapped.name,
          role: mapped.role,
          eventType: 'SIGNUP',
          authMethod: 'EMAIL',
        });
      }

      if (facePhoto && faceDescriptor && mapped) {
        const flatDescriptor = Array.isArray(faceDescriptor?.neural)
          ? faceDescriptor.neural
          : Array.isArray(faceDescriptor)
            ? faceDescriptor
            : [];

        const faceSave = await supabaseService.saveFaceEnrollment({
          userId: mapped.id,
          consentGiven: true,
          imageDataUrl: facePhoto,
          descriptor: flatDescriptor,
        });

        if (faceSave?.success && faceSave.path) {
          const signed = await supabaseService.getSignedFileUrl('face-images', faceSave.path, 60 * 60 * 24 * 7);
          if (signed?.success && signed.url && supabase) {
            await supabase.from('profiles').update({ avatar_url: signed.url }).eq('id', mapped.id);
            setCurrentUser((prev) => (prev ? { ...prev, avatar: signed.url, faceRegistered: true } : prev));
          }
        }

        enrollFaceProfile(mapped.id, {
          name: mapped.name,
          role: mapped.role,
          rollNo: mapped.rollNo || 'STUDENT',
          biometricHash: mapped.biometricHash,
          faceDescriptor,
        });
        addFaceToDataset(mapped.id, facePhoto, faceDescriptor);

        try {
          const existingReg = safeReadLocalJson(REGISTERED_USERS_KEY, []);
          const filteredReg = existingReg.filter(
            (u) => u.email?.toLowerCase() !== mapped.email?.toLowerCase()
          );
          localStorage.setItem(
            REGISTERED_USERS_KEY,
            JSON.stringify([{ ...mapped, facePhoto, faceDescriptor, faceRegistered: true }, ...filteredReg])
          );
        } catch (e) {
          console.warn('Could not cache Face ID user locally:', e);
        }
      }

      return { success: true, user: mapped };
    } catch (err) {
      return {
        success: false,
        message: err?.message || 'Unable to create account right now.'
      };
    }
  };

  const getFaceRegisteredAccounts = () => {
    const registeredUsers = safeReadLocalJson(REGISTERED_USERS_KEY, []);
    const byEmail = new Map();

    const addCandidate = (u) => {
      if (!u || !u.email) return;
      const key = u.email.toLowerCase();
      const datasetEntry = faceDataset[u.id] || faceDataset[u.rollNo];
      const profileEntry = faceProfiles[u.id];
      const descriptor =
        u.faceDescriptor || datasetEntry?.faceDescriptor || profileEntry?.faceDescriptor || null;
      const rawPhoto =
        datasetEntry?.photos?.[0] ||
        u.facePhoto ||
        (typeof u.avatar === 'string' && u.avatar.startsWith('data:image/') ? u.avatar : null);
      const hasDescriptor = Boolean(
        descriptor &&
          ((Array.isArray(descriptor.neural) && descriptor.neural.length === 128) ||
            Array.isArray(descriptor.lum))
      );
      const hasRawPhoto = typeof rawPhoto === 'string' && rawPhoto.startsWith('data:image/');

      // Only include accounts that actually enrolled a real face photo or biometric descriptor
      if (!hasDescriptor && !hasRawPhoto) return;

      if (!byEmail.has(key)) {
        byEmail.set(key, {
          ...u,
          authQrToken: buildUserAuthQrToken(u),
          biometricHash: u.biometricHash || profileEntry?.biometricHash || `BIO-HASH-${u.rollNo || u.id}-LJP`,
          facePhoto: rawPhoto || u.avatar,
          faceDescriptor: descriptor,
          faceRegistered: true
        });
      }
    };

    registeredUsers.forEach(addCandidate);

    // Also include enrolled faces from faceProfiles, faceDataset, and roster
    Object.entries(faceProfiles || {}).forEach(([pid, prof]) => {
      if (!prof) return;
      const rosterMatch = (roster || []).find(
        (r) => r.id === pid || r.rollNo === prof.rollNo
      );
      const email = prof.email || rosterMatch?.email || (pid === 'usr_student_1' ? 'student.ljp@gmail.com' : null);
      if (!email) return;
      addCandidate({
        id: pid,
        name: prof.name || rosterMatch?.name || 'Student',
        email,
        role: prof.role || 'STUDENT',
        rollNo: prof.rollNo || rosterMatch?.rollNo || '',
        biometricHash: prof.biometricHash,
        faceDescriptor: prof.faceDescriptor,
      });
    });

    Object.entries(faceDataset || {}).forEach(([did, ds]) => {
      if (!ds) return;
      const rosterMatch = (roster || []).find(
        (r) => r.id === did || r.rollNo === did
      );
      const email = rosterMatch?.email || (did === 'std_4' || did === 'usr_student_1' ? 'student.ljp@gmail.com' : null);
      if (!email) return;
      addCandidate({
        id: rosterMatch?.id || did,
        name: rosterMatch?.name?.replace(' (You)', '') || 'Student',
        email,
        role: 'STUDENT',
        rollNo: rosterMatch?.rollNo || did,
        facePhoto: ds.photos?.[0],
        faceDescriptor: ds.faceDescriptor,
      });
    });

    return Array.from(byEmail.values());
  };

  // Upgrade legacy registered accounts (v1/v2 descriptors or raw data:image photos) to v3 128-D neural descriptors
  const hydrateFaceDescriptors = async () => {
    const registeredUsers = safeReadLocalJson(REGISTERED_USERS_KEY, []);
    if (!Array.isArray(registeredUsers) || registeredUsers.length === 0) {
      return { totalUsers: 0, enrolledCount: 0, upgradedCount: 0 };
    }

    let upgradedCount = 0;
    const datasetUpdates = {};
    const profileUpdates = {};

    const nextUsers = await Promise.all(
      registeredUsers.map(async (u) => {
        if (!u || !u.email) return u;
        const datasetEntry = faceDataset[u.id] || faceDataset[u.rollNo];
        const profileEntry = faceProfiles[u.id];
        const existingDesc =
          u.faceDescriptor || datasetEntry?.faceDescriptor || profileEntry?.faceDescriptor || null;

        if (existingDesc?.version === 4 && Array.isArray(existingDesc.neural) && existingDesc.neural.length === 128) {
          return u;
        }

        const photo = datasetEntry?.photos?.[0] || u.facePhoto || u.avatar;
        if (typeof photo !== 'string' || !photo.startsWith('data:image/')) {
          return u;
        }

        try {
          const extracted = await extractFaceDescriptor(photo);
          if (extracted?.valid && extracted.descriptor) {
            upgradedCount += 1;
            if (datasetEntry) {
              const dsKey = faceDataset[u.id] ? u.id : u.rollNo;
              datasetUpdates[dsKey] = {
                ...datasetEntry,
                faceDescriptor: extracted.descriptor
              };
            }
            if (profileEntry) {
              profileUpdates[u.id] = {
                ...profileEntry,
                faceDescriptor: extracted.descriptor
              };
            }
            return {
              ...u,
              facePhoto: photo,
              faceDescriptor: extracted.descriptor,
              faceRegistered: true
            };
          }
        } catch (err) {
          console.warn('Could not hydrate face descriptor for', u.email, err);
        }
        return u;
      })
    );

    if (upgradedCount > 0) {
      try {
        localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(nextUsers));
      } catch (e) {
        console.warn('Could not persist hydrated face descriptors:', e);
      }
      if (Object.keys(datasetUpdates).length > 0) {
        setFaceDataset(prev => ({ ...prev, ...datasetUpdates }));
      }
      if (Object.keys(profileUpdates).length > 0) {
        setFaceProfiles(prev => ({ ...prev, ...profileUpdates }));
      }
      setFaceHydrationTick(t => t + 1);
    }

    const enrolledCount = nextUsers.filter(
      u =>
        u?.faceDescriptor &&
        ((Array.isArray(u.faceDescriptor.neural) && u.faceDescriptor.neural.length === 128) ||
          Array.isArray(u.faceDescriptor.lum))
    ).length;

    return {
      totalUsers: nextUsers.length,
      enrolledCount,
      upgradedCount
    };
  };

  useEffect(() => {
    hydrateFaceDescriptors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loginWithFaceRecognition = ({ userIdOrEmail = null, confidence = null, rememberMe = false } = {}) => {
    const candidates = getFaceRegisteredAccounts();
    if (candidates.length === 0) {
      return {
        success: false,
        message: 'No registered Face ID accounts found. Please Sign Up and register your face first.'
      };
    }

    const query = String(userIdOrEmail || '').trim().toLowerCase();
    if (!query) {
      return {
        success: false,
        message: 'Face verification did not identify an enrolled account. Please Sign Up first.'
      };
    }

    const matched = candidates.find(
      u =>
        u.id?.toLowerCase() === query ||
        u.email?.toLowerCase() === query ||
        u.rollNo?.toLowerCase() === query
    );

    if (!matched) {
      return {
        success: false,
        message: 'Face profile not found. If you do not have an account, please Sign Up first.'
      };
    }

    const facePhoto = matched.facePhoto || getFacePhotoForUser(matched);
    const authenticatedUser = {
      ...matched,
      avatar: matched.avatar || facePhoto || '',
      ...(facePhoto ? { facePhoto } : {}),
      authMode: 'face',
      lastFaceLoginAt: new Date().toISOString(),
      ...(confidence ? { lastFaceConfidence: confidence } : {})
    };
    persistUserSession(authenticatedUser, rememberMe);
    setCurrentUser(authenticatedUser);
    return { success: true, user: authenticatedUser };
  };

  const loginWithQRCode = (scannedCode, rememberMe = false) => {
    if (!scannedCode || typeof scannedCode !== 'string' || !scannedCode.trim()) {
      return { success: false, message: 'No QR code detected. Please scan your personal Sign-In QR Pass.' };
    }

    let token = scannedCode.trim();
    if (token.startsWith('{')) {
      try {
        const parsed = JSON.parse(token);
        if (parsed?.authQrToken) token = String(parsed.authQrToken).trim();
        else if (parsed?.email) token = String(parsed.email).trim();
      } catch {
        // Keep raw scanned token
      }
    }

    const tokenLower = token.toLowerCase();
    const registeredUsers = safeReadLocalJson(REGISTERED_USERS_KEY, []);

    const matchUser = (u) => {
      const authToken = buildUserAuthQrToken(u).toLowerCase();
      return (
        authToken === tokenLower ||
        u.authQrToken?.toLowerCase() === tokenLower ||
        u.email?.toLowerCase() === tokenLower ||
        u.rollNo?.toLowerCase() === tokenLower ||
        (u.rollNo && tokenLower === `ljp-auth-${u.rollNo.toLowerCase()}`)
      );
    };

    let matched = registeredUsers.find(matchUser) || INITIAL_USERS.find(matchUser);

    if (!matched) {
      const rosterStudent = roster.find(
        s =>
          `ljp-auth-${(s.rollNo || '').toLowerCase()}` === tokenLower ||
          s.rollNo?.toLowerCase() === tokenLower ||
          s.email?.toLowerCase() === tokenLower
      );
      if (rosterStudent) {
        matched = {
          id: rosterStudent.id,
          name: rosterStudent.name.replace(" (You)", ""),
          email: rosterStudent.email,
          role: "STUDENT",
          department: rosterStudent.department || "Information Technology",
          semester: rosterStudent.semester || "Semester 5",
          division: "IT-A",
          rollNo: rosterStudent.rollNo,
          enrollmentNo: rosterStudent.enrollmentNo,
          avatar: rosterStudent.id === 'std_4'
            ? "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
            : "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
          phone: "+91 98765 " + (rosterStudent.rollNo?.slice(-4) || "43210"),
          parentEmail: rosterStudent.parentEmail,
          attendanceRate: rosterStudent.attendanceRate,
          faceRegistered: true,
          biometricHash: `BIO-HASH-${rosterStudent.rollNo}-LJP`,
          authQrToken: `LJP-AUTH-${rosterStudent.rollNo}`
        };
      }
    }

    if (!matched) {
      return {
        success: false,
        message: `QR Pass "${token.slice(0, 32)}" is not linked to any registered account. Please sign up first to generate your personal QR Pass.`
      };
    }

    const authenticatedUser = {
      ...matched,
      authMode: 'qr',
      authQrToken: buildUserAuthQrToken(matched)
    };
    persistUserSession(authenticatedUser, rememberMe);
    setCurrentUser(authenticatedUser);
    return { success: true, user: authenticatedUser };
  };

  const loginWithGoogle = async () => {
    if (!supabase) {
      return { success: false, message: 'Supabase is not configured.' };
    }
    try {
      const isNative = Capacitor.isNativePlatform();
      const redirectTo = isNative
        ? 'edu.ljpolytechnic.attendancehub://auth-callback'
        : window.location.origin;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: isNative,
        },
      });

      if (error) {
        return { success: false, message: error.message || 'Google Sign-In failed.' };
      }

      if (isNative && data?.url) {
        await Browser.open({ url: data.url });
      }

      return { success: true, pendingOAuth: true };
    } catch (err) {
      return {
        success: false,
        message: err?.message || 'Unable to start Google Sign-In.'
      };
    }
  };

  const resetPassword = async (email) => {
    if (!supabase) {
      return { success: false, message: 'Supabase is not configured.' };
    }
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, message: 'Please enter a valid email address.' };
    }
    try {
      const redirectTo = Capacitor.isNativePlatform()
        ? 'edu.ljpolytechnic.attendancehub://auth-callback'
        : window.location.origin;

      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo,
      });
      await resetFirebasePassword(cleanEmail);

      if (error) {
        return { success: false, message: error.message };
      }
      return {
        success: true,
        message: `Password reset link sent to ${cleanEmail}. Check your inbox.`
      };
    } catch (err) {
      return {
        success: false,
        message: err?.message || 'Failed to send password reset email.'
      };
    }
  };

  const updatePassword = async (newPassword) => {
    if (!supabase) {
      return { success: false, message: 'Supabase is not configured.' };
    }
    if (!newPassword || newPassword.length < 6) {
      return { success: false, message: 'Password must be at least 6 characters.' };
    }
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        return { success: false, message: error.message };
      }
      setIsPasswordRecovery(false);
      return { success: true, message: 'Password updated successfully!' };
    } catch (err) {
      return {
        success: false,
        message: err?.message || 'Failed to update password.'
      };
    }
  };

  const switchRole = () => {
    console.warn('Role switching is disabled: roles are managed in Supabase profiles by Admins.');
    return { success: false, message: 'Only an Admin can change user roles.' };
  };

  const logout = async () => {
    try {
      if (currentUser?.id && supabaseService.isAvailable()) {
        await supabaseService.recordLoginActivity({
          userId: currentUser.id,
          email: currentUser.email,
          name: currentUser.name,
          role: currentUser.role,
          eventType: 'LOGOUT',
          authMethod: 'SESSION',
        });
      }
      if (supabase) {
        await supabase.auth.signOut();
      }
      await signOutFirebase();
    } catch (err) {
      console.warn('Supabase signOut error:', err);
    } finally {
      setCurrentUser(null);
      setIsPasswordRecovery(false);
      persistUserSession(null);
    }
  };

  const updateUserProfile = (updatedFields) => {
    setCurrentUser(prev => {
      if (!prev) return prev;
      const updated = { ...prev, ...updatedFields };
      persistUserSession(updated);

      try {
        const reg = safeReadLocalJson(REGISTERED_USERS_KEY, []);
        const exists = reg.some(u => u.email?.toLowerCase() === updated.email?.toLowerCase());
        if (exists) {
          const nextReg = reg.map(u =>
            u.email?.toLowerCase() === updated.email?.toLowerCase() ? { ...u, ...updatedFields } : u
          );
          localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(nextReg));
        } else if (updatedFields.faceDescriptor) {
          localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify([updated, ...reg]));
        }
      } catch (e) {
        console.warn("Could not update registered user:", e);
      }

      if (updatedFields.faceDescriptor && updatedFields.avatar) {
        enrollFaceProfile(updated.id, {
          name: updated.name,
          role: updated.role,
          rollNo: updated.rollNo || "FACULTY",
          biometricHash: updated.biometricHash || `BIO-HASH-${updated.rollNo || updated.id}-LJP`,
          faceDescriptor: updatedFields.faceDescriptor
        });
        addFaceToDataset(updated.id, updatedFields.avatar, updatedFields.faceDescriptor);
      }

      return updated;
    });

    if (updatedFields.avatar || updatedFields.name) {
      if (currentUser?.email) {
        setRoster(prev => prev.map(student => {
          if (student.email?.toLowerCase() === currentUser.email.toLowerCase()) {
            return {
              ...student,
              ...(updatedFields.name ? { name: updatedFields.name } : {}),
              ...(updatedFields.avatar ? { avatar: updatedFields.avatar } : {})
            };
          }
          return student;
        }));

        setFacultyList(prev => prev.map(faculty => {
          if (faculty.email?.toLowerCase() === currentUser.email.toLowerCase()) {
            return {
              ...faculty,
              ...(updatedFields.name ? { name: updatedFields.name } : {}),
              ...(updatedFields.phone ? { phone: updatedFields.phone } : {})
            };
          }
          return faculty;
        }));
      }
    }
  };

  // Roster attendance status toggle (PRESENT, ABSENT, LATE, EXCUSED)
  const toggleStudentStatus = (studentId, nextStatus) => {
    setRoster(prev => prev.map(student => {
      if (student.id === studentId) {
        return { ...student, status: nextStatus };
      }
      return student;
    }));
  };

  const bulkSetStatus = (status) => {
    setRoster(prev => prev.map(student => ({ ...student, status })));
  };

  // Submit and save class attendance session + records atomically
  const saveAttendanceSession = async (subjectName, code, sessionDate = null) => {
    const present = roster.filter(s => s.status === 'PRESENT' || s.status === 'LATE').length;
    const absent = roster.filter(s => s.status === 'ABSENT').length;
    const total = roster.length;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : 0;

    const newRecord = {
      id: "att_" + Date.now(),
      date: sessionDate || new Date().toISOString().split("T")[0],
      subject: subjectName,
      code: code,
      takenBy: currentUser?.name || "Faculty",
      presentCount: present,
      absentCount: absent,
      total,
      percentage: Number(percentage)
    };

    if (supabaseService.isAvailable()) {
      const res = await supabaseService.saveAttendanceSession(newRecord, roster);
      if (!res.success) {
        setDataError(res.error);
        return null;
      }
    }

    setHistory(prev => [newRecord, ...prev]);
    const newRecords = roster.map(r => ({
      id: `rec_${newRecord.id}_${r.id}`,
      sessionId: newRecord.id,
      studentId: r.id,
      student_id: r.id,
      studentName: r.name,
      rollNo: r.rollNo,
      roll_no: r.rollNo,
      status: r.status || 'PRESENT',
      timestamp: new Date().toISOString()
    }));
    setAttendanceRecords(prev => [...newRecords, ...prev]);

    if (currentUser?.role === 'FACULTY') {
      setCurrentUser(prev => prev ? { ...prev, sessionsCount: (prev.sessionsCount || 0) + 1 } : prev);
      setFacultyList(prev => prev.map(f => f.email?.toLowerCase() === currentUser?.email?.toLowerCase() ? { ...f, sessionsCount: (f.sessionsCount || 0) + 1 } : f));
    }

    return newRecord;
  };

  // Apply Leave
  const applyLeave = async (data) => {
    const applicantRole =
      currentUser?.role === 'FACULTY'
        ? 'FACULTY'
        : currentUser?.role === 'ADMIN'
          ? 'ADMIN'
          : 'STUDENT';
    const newLeave = {
      id: "lv_" + Date.now(),
      studentId: currentUser?.id || "",
      studentName: currentUser?.name || (applicantRole === 'FACULTY' ? "Faculty" : "Student"),
      rollNo:
        applicantRole === 'FACULTY'
          ? (currentUser?.department || "FACULTY")
          : (currentUser?.rollNo || ""),
      applicantRole,
      type: data.type,
      startDate: data.startDate,
      endDate: data.endDate,
      days: data.days || 1,
      reason: data.reason,
      documentUrl: data.documentUrl || "supporting_document.pdf",
      status: "PENDING",
      appliedOn: new Date().toISOString().split("T")[0],
      reviewedBy: null
    };

    if (supabaseService.isAvailable()) {
      let hasSession = false;
      if (supabase) {
        const { data: { session } } = await supabase.auth.getSession();
        hasSession = Boolean(session?.user?.id);
        if (hasSession) {
          newLeave.studentId = session.user.id;
        }
      }

      if (hasSession || (currentUser?.authMode !== 'face' && currentUser?.authMode !== 'qr')) {
        const res = await supabaseService.applyLeave(newLeave);
        if (!res.success) {
          setDataError(res.error);
          return null;
        }
      }
    }

    setLeaves(prev => [newLeave, ...prev]);
    return newLeave;
  };

  // Review Leave (Faculty/Admin approval)
  const reviewLeave = async (leaveId, status) => {
    const reviewerName = currentUser?.name || "Faculty";
    const prevLeaves = leaves;
    setLeaves(prev => prev.map(l => (l.id === leaveId ? { ...l, status, reviewedBy: reviewerName } : l)));

    if (supabaseService.isAvailable()) {
      const res = await supabaseService.updateLeaveStatus(leaveId, status, reviewerName);
      if (!res.success) {
        setDataError(res.error);
        setLeaves(prevLeaves);
      }
    }
  };

  // Record or simulate single lecture attendance for a particular subject
  const recordLectureAttendance = (subjectId, status = 'PRESENT') => {
    const affectedSub = subjects.find(
      sub => sub.id === subjectId || sub.code === subjectId || sub.shortName === subjectId
    ) || null;

    if (!affectedSub) return null;

    setSubjects(prev => prev.map(sub => {
      if (sub.id === affectedSub.id) {
        const newAttended = status === 'PRESENT' ? sub.attended + 1 : sub.attended;
        return {
          ...sub,
          attended: newAttended,
          totalLectures: sub.totalLectures + 1
        };
      }
      return sub;
    }));

    // Mark student as present in roster
    setRoster(prev => prev.map(s => {
      if (s.email === currentUser?.email || s.id === 'std_4') {
        return { ...s, status: 'PRESENT' };
      }
      return s;
    }));

    // Append session to history
    const newHistoryEntry = {
      id: "att_" + Date.now(),
      date: new Date().toISOString().split("T")[0],
      subject: affectedSub.name,
      code: affectedSub.code,
      takenBy: affectedSub.faculty || "Faculty",
      presentCount: 11,
      absentCount: 1,
      total: 12,
      percentage: 91.7
    };
    setHistory(prev => [newHistoryEntry, ...prev]);

    return affectedSub;
  };

  // Create server-verified QR session with expiry (Faculty/Admin)
  const createServerQrToken = async (subject, ttlSeconds = 60) => {
    if (!supabaseService.isAvailable()) {
      return { success: false, message: 'Supabase is not configured.' };
    }
    return supabaseService.createQrAttendanceSession({
      subjectId: subject?.id || '',
      subjectName: subject?.name || 'Lecture',
      subjectCode: subject?.code || 'GEN',
      ttlSeconds,
    });
  };

  // Student QR Attendance Verification (server-verified with expiry & no duplicate marking)
  const verifyStudentQRAttendance = async (scannedCode, targetSubjectId = null) => {
    if (!scannedCode || typeof scannedCode !== 'string' || !scannedCode.trim()) {
      return { success: false, message: "No QR code detected. Please align camera with screen." };
    }

    const codeStr = scannedCode.trim();

    if (supabaseService.isAvailable()) {
      const serverRes = await supabaseService.verifyQrAttendanceServer(codeStr);
      if (serverRes?.success) {
        await refreshData();
        const matchedSubject =
          subjects.find((s) => s.code === serverRes.subject_code || s.name === serverRes.subject_name) ||
          subjects[0] ||
          { name: serverRes.subject_name, code: serverRes.subject_code, room: 'Classroom' };
        return {
          success: true,
          subject: matchedSubject,
          token: codeStr,
          message: serverRes.message,
        };
      }
      return {
        success: false,
        duplicate: Boolean(serverRes?.duplicate),
        expired: Boolean(serverRes?.expired),
        token: codeStr,
        message: serverRes?.message || 'Invalid or expired QR token.',
      };
    }

    return {
      success: false,
      token: codeStr,
      message: 'Supabase is not configured. Server QR verification is required.',
    };
  };

  // Face Data with User Consent, Strict Access, & Delete Option
  const saveFaceConsentAndData = async ({ consentGiven, imageDataUrl, descriptor }) => {
    if (!currentUser?.id) return { success: false, error: 'Please sign in first.' };
    if (!consentGiven) return { success: false, error: 'Please accept biometric face data consent.' };

    const res = await supabaseService.saveFaceEnrollment({
      userId: currentUser.id,
      consentGiven,
      imageDataUrl,
      descriptor,
    });
    if (!res.success) {
      setDataError(res.error);
      return res;
    }

    enrollFaceProfile(currentUser.id, {
      name: currentUser.name,
      role: currentUser.role,
      rollNo: currentUser.rollNo || 'USER',
      biometricHash: currentUser.biometricHash,
      faceDescriptor: descriptor,
    });
    if (imageDataUrl) {
      addFaceToDataset(currentUser.id, imageDataUrl, descriptor);
    }
    setCurrentUser((prev) =>
      prev
        ? {
            ...prev,
            faceRegistered: true,
            ...(imageDataUrl ? { facePhoto: imageDataUrl, avatar: prev.avatar || imageDataUrl } : {}),
          }
        : prev
    );
    return { success: true };
  };

  const deleteFaceData = async () => {
    if (!currentUser?.id) return { success: false, error: 'Please sign in first.' };
    const res = await supabaseService.deleteFaceEnrollment(currentUser.id);
    if (!res.success) {
      setDataError(res.error);
      return res;
    }
    setFaceProfiles((prev) => {
      const next = { ...prev };
      delete next[currentUser.id];
      return next;
    });
    removeFaceFromDataset(currentUser.id);
    setCurrentUser((prev) => (prev ? { ...prev, faceRegistered: false } : prev));
    return { success: true };
  };

  // Private Storage Helpers (leave documents & profile photos)
  const uploadLeaveDocument = async (file) => {
    if (!currentUser?.id || !file) return { success: false, error: 'File and user session required.' };
    const res = await supabaseService.uploadPrivateFile('leave-documents', currentUser.id, file, file.name);
    if (!res.success) setDataError(res.error);
    return res;
  };

  const uploadProfilePhoto = async (fileOrDataUrl) => {
    if (!currentUser?.id || !fileOrDataUrl) return { success: false, error: 'Photo and user session required.' };
    const up = await supabaseService.uploadPrivateFile('profile-photos', currentUser.id, fileOrDataUrl, 'avatar.jpg');
    if (!up.success) {
      setDataError(up.error);
      return up;
    }
    const signed = await supabaseService.getSignedFileUrl('profile-photos', up.path, 60 * 60 * 24);
    if (signed.success && signed.url) {
      updateUserProfile({ avatar: signed.url });
      if (supabase) {
        await supabase.from('profiles').update({ avatar_url: signed.url }).eq('id', currentUser.id);
      }
    }
    return { success: true, path: up.path, url: signed.url };
  };

  const getSignedFileUrl = (bucket, path) => supabaseService.getSignedFileUrl(bucket, path);

  // Overall attendance calculation from attendance_records (falls back to subject counts only if no records yet)
  const safeSubjectList = Array.isArray(subjects) ? subjects : [];
  const recordCalc = calculateAttendanceFromRecords(
    attendanceRecords,
    currentUser?.role === 'STUDENT' ? currentUser?.rollNo : '',
    currentUser?.role === 'STUDENT' ? currentUser?.id : ''
  );
  const subjectAttended = safeSubjectList.reduce((acc, curr) => acc + (Number(curr?.attended) || 0), 0);
  const subjectTotal = safeSubjectList.reduce((acc, curr) => acc + (Number(curr?.totalLectures) || 0), 0);

  const totalAttendedLectures = recordCalc.total > 0 ? recordCalc.attended : subjectAttended;
  const totalConductedLectures = recordCalc.total > 0 ? recordCalc.total : subjectTotal;
  const overallAttendancePercentage = totalConductedLectures > 0
    ? ((totalAttendedLectures / totalConductedLectures) * 100).toFixed(1)
    : 0;

  // Admin Operations: Student Management
  const addStudentToRoster = async (student) => {
    const newStudent = {
      id: "std_" + Date.now(),
      rollNo: student.rollNo,
      enrollmentNo: student.enrollmentNo || "210410116" + Math.floor(100 + Math.random() * 900),
      name: student.name,
      department: student.department || "Information Technology",
      semester: student.semester || "Sem 5",
      email: student.email,
      parentEmail: student.parentEmail || "parent." + student.email,
      parentPhone: student.parentPhone || "+91 98765 43210",
      status: "PRESENT",
      attendanceRate: Number(student.attendanceRate) || 0
    };

    if (supabaseService.isAvailable()) {
      const res = await supabaseService.addStudent(newStudent);
      if (!res.success) {
        setDataError(res.error);
        return null;
      }
    }

    setRoster(prev => [newStudent, ...prev]);
    return newStudent;
  };

  const updateStudentInRoster = async (studentId, updatedFields) => {
    const prevRoster = roster;
    setRoster(prev => prev.map(s => (s.id === studentId ? { ...s, ...updatedFields } : s)));
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.updateStudent(studentId, updatedFields);
      if (!res.success) {
        setDataError(res.error);
        setRoster(prevRoster);
      }
    }
  };

  const deleteStudentFromRoster = async (studentId) => {
    const prevRoster = roster;
    setRoster(prev => prev.filter(s => s.id !== studentId));
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.deleteStudent(studentId);
      if (!res.success) {
        setDataError(res.error);
        setRoster(prevRoster);
      }
    }
  };

  // Admin Operations: Faculty Management
  const addFaculty = async (facultyData) => {
    const newFac = {
      id: "fac_" + Date.now(),
      name: facultyData.name,
      email: facultyData.email,
      designation: facultyData.designation || "Assistant Professor",
      department: facultyData.department || "Information Technology",
      phone: facultyData.phone || "+91 98000 00000",
      subjects: Array.isArray(facultyData.subjects) ? facultyData.subjects : [facultyData.subjects || "General Course"],
      sessionsCount: 0
    };
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.addFaculty(newFac);
      if (!res.success) {
        setDataError(res.error);
        return null;
      }
    }
    setFacultyList(prev => [newFac, ...prev]);
    return newFac;
  };

  const deleteFaculty = async (facultyId) => {
    const prevList = facultyList;
    setFacultyList(prev => prev.filter(f => f.id !== facultyId));
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.deleteFaculty(facultyId);
      if (!res.success) {
        setDataError(res.error);
        setFacultyList(prevList);
      }
    }
  };

  // Admin Operations: Subject Management
  const addSubject = async (subjectData) => {
    const newSub = {
      id: "sub_" + Date.now(),
      code: subjectData.code || "31500" + Math.floor(10 + Math.random() * 90),
      name: subjectData.name,
      shortName: subjectData.shortName || subjectData.name.split(" ")[0],
      department: subjectData.department || "Information Technology",
      semester: subjectData.semester || "Sem 5",
      faculty: subjectData.faculty || "Prof. In-Charge",
      facultyEmail: subjectData.facultyEmail || "",
      credits: Number(subjectData.credits) || 4,
      room: subjectData.room || "Room 201",
      totalLectures: Number(subjectData.totalLectures) || 0,
      attended: Number(subjectData.attended) || 0,
      color: "from-indigo-600 to-purple-600"
    };

    if (supabaseService.isAvailable()) {
      const res = await supabaseService.addSubject(newSub);
      if (!res.success) {
        setDataError(res.error);
        return null;
      }
    }

    setSubjects(prev => [...prev, newSub]);
    return newSub;
  };

  // Admin Operations: Announcements
  const publishAnnouncement = async (annData) => {
    const newAnc = {
      id: "anc_" + Date.now(),
      title: annData.title,
      author: currentUser?.name || "Academic Office",
      date: new Date().toISOString().split("T")[0],
      category: annData.category || "Academic",
      priority: annData.priority || "NORMAL",
      targetRole: annData.targetRole || "ALL",
      content: annData.content
    };

    if (supabaseService.isAvailable()) {
      const res = await supabaseService.publishAnnouncement(newAnc);
      if (!res.success) {
        setDataError(res.error);
        return null;
      }
    }

    setAnnouncements(prev => [newAnc, ...prev]);
    return newAnc;
  };

  const deleteAnnouncement = async (annId) => {
    const prevList = announcements;
    setAnnouncements(prev => prev.filter(a => a.id !== annId));
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.deleteAnnouncement(annId);
      if (!res.success) {
        setDataError(res.error);
        setAnnouncements(prevList);
      }
    }
  };

  // Admin Operations: System Settings
  const updateAdminSettings = async (newSettings) => {
    const prevSettings = adminSettings;
    const merged = { ...adminSettings, ...newSettings };
    setAdminSettings(merged);
    if (supabaseService.isAvailable()) {
      const res = await supabaseService.updateAdminSettings(merged);
      if (!res.success) {
        setDataError(res.error);
        setAdminSettings(prevSettings);
      }
    }
  };

  return (
    <AppContext.Provider
      value={{
        isSupabaseConnected: supabaseService.isAvailable(),
        currentUser,
        authLoading,
        isPasswordRecovery,
        dataLoading,
        dataError,
        clearDataError,
        refreshData,
        attendanceRecords,
        loginActivity,
        updateUserProfile,
        login,
        signup,
        loginWithGoogle,
        resetPassword,
        updatePassword,
        loginWithFaceRecognition,
        loginWithQRCode,
        getFaceRegisteredAccounts,
        hydrateFaceDescriptors,
        faceHydrationTick,
        logout,
        switchRole,
        subjects,
        roster,
        toggleStudentStatus,
        bulkSetStatus,
        saveAttendanceSession,
        leaves,
        applyLeave,
        reviewLeave,
        schedule,
        history,
        qrToken,
        qrSecondsLeft,
        tokenSeed,
        getSubjectQrToken,
        createServerQrToken,
        verifyStudentQRAttendance,
        saveFaceConsentAndData,
        deleteFaceData,
        uploadLeaveDocument,
        uploadProfilePhoto,
        getSignedFileUrl,
        recordLectureAttendance,
        overallAttendancePercentage,
        totalAttendedLectures,
        totalConductedLectures,
        announcements,
        facultyList,
        adminSettings,
        addStudentToRoster,
        updateStudentInRoster,
        deleteStudentFromRoster,
        addFaculty,
        deleteFaculty,
        addSubject,
        publishAnnouncement,
        deleteAnnouncement,
        updateAdminSettings,
        faceProfiles,
        faceDataset,
        addFaceToDataset,
        removeFaceFromDataset,
        finalizeFaceAttendanceSession,
        facultyPunchIns,
        enrollFaceProfile,
        markStudentFaceAttendance,
        batchMarkRosterPresent,
        recordFacultyDutyPunchIn,
        assignments,
        setAssignments,
        academicMarks,
        parentNotifications,
        sendFacultyMessage,
        sendParentNotification,
        systemActivities,
        faceFailureLogs,
        theme,
        setTheme,
        addScheduleSlot,
        updateScheduleSlot,
        deleteScheduleSlot,
        addAssignment,
        deleteAssignment
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);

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
import { supabaseService } from '../services/supabaseService';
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

export const AppProvider = ({ children }) => {
  // 1. Current Authenticated User (Starts null so users see Login / Sign Up first)
  const [currentUser, setCurrentUser] = useState(readInitialUser);
  const [faceHydrationTick, setFaceHydrationTick] = useState(0);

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

  // Fetch initial data from Supabase if configured
  useEffect(() => {
    async function loadRemoteData() {
      if (supabaseService.isAvailable()) {
        const remote = await supabaseService.fetchInitialData();
        if (remote) {
          if (remote.subjects?.length) setSubjects(remote.subjects);
          if (remote.roster?.length) setRoster(remote.roster);
          if (remote.history?.length) setHistory(remote.history);
          if (remote.leaves?.length) setLeaves(remote.leaves);
          if (remote.announcements?.length) setAnnouncements(remote.announcements);
        }
      }
    }
    loadRemoteData();
  }, []);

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
  const addAssignment = (newAsn) => {
    const asn = {
      id: "asn_" + Date.now(),
      status: "PENDING",
      createdAt: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      ...newAsn
    };
    setAssignments(prev => [asn, ...prev]);
    return asn;
  };

  const deleteAssignment = (asnId) => {
    setAssignments(prev => prev.filter(a => a.id !== asnId));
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

  const sendFacultyMessage = (facultyEmail, facultyName, messageText) => {
    const newNotif = {
      id: "msg_" + Date.now(),
      studentName: currentUser?.name || "Shah Dhairya",
      type: "FACULTY_COMMUNICATION",
      title: `Message sent to ${facultyName}`,
      date: "Just now",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      message: `Parent note: "${messageText}" successfully relayed to ${facultyName} (${facultyEmail}).`
    };
    setParentNotifications(prev => [newNotif, ...prev]);
    return newNotif;
  };

  const sendParentNotification = ({ studentName, studentRoll, parentEmail, type, title, message, attendanceRate, urgency = "HIGH" }) => {
    const newNotif = {
      id: "alert_" + Date.now(),
      studentName: studentName || "Shah Dhairya",
      studentRoll: studentRoll || "21IT042",
      parentEmail: parentEmail || "parent.ljp@gmail.com",
      type: type || "ATTENDANCE_DEFICIT",
      title: title || `Official Attendance & Academic Alert: ${studentName}`,
      date: new Date().toLocaleDateString("en-GB", { day: 'numeric', month: 'short', year: 'numeric' }),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      message,
      attendanceRate,
      urgency,
      sender: currentUser?.name || "Prof. Rajesh Sharma (Faculty HOD)"
    };
    setParentNotifications(prev => [newNotif, ...prev]);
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

    // Append to attendance history with biometric metadata
    const newRecord = {
      id: "att_face_" + Date.now(),
      date: new Date().toISOString().split("T")[0],
      subject: targetSub.name,
      code: targetSub.code,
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

  const recordFacultyDutyPunchIn = ({ confidence = 98.9, location = "L.J. Polytechnic Campus" } = {}) => {
    const punchRecord = {
      id: "pnc_" + Date.now(),
      facultyId: currentUser?.id || "usr_faculty_1",
      facultyName: currentUser?.name || "Prof. Rajesh Sharma",
      date: new Date().toISOString().split("T")[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: "PRESENT",
      verificationMethod: "AI Face Recognition",
      confidence: confidence,
      location: location
    };

    setFacultyPunchIns(prev => [punchRecord, ...prev]);
    return punchRecord;
  };

  // Auth Functions
  const login = (emailOrRoll, password, role, rememberMe = false) => {
    const input = (emailOrRoll || '').trim().toLowerCase();
    const registeredUsers = safeReadLocalJson(REGISTERED_USERS_KEY, []);

    // 1. Check in registered users first (preserves signed-up accounts)
    let found = registeredUsers.find(
      u => (u.email?.toLowerCase() === input || u.rollNo?.toLowerCase() === input) && (!role || u.role === role)
    );

    // 2. Check in INITIAL_USERS (match exact email/roll, preferring requested role when provided)
    if (!found) {
      found = INITIAL_USERS.find(
        u => (u.email?.toLowerCase() === input || u.rollNo?.toLowerCase() === input) && (!role || u.role === role)
      ) || INITIAL_USERS.find(
        u => u.email?.toLowerCase() === input || u.rollNo?.toLowerCase() === input
      );
    }

    // 2. If not found in INITIAL_USERS, search within the class roster
    if (!found) {
      const rosterStudent = roster.find(
        s => s.email?.toLowerCase() === input || 
             s.rollNo?.toLowerCase() === input || 
             s.enrollmentNo?.toLowerCase() === input ||
             s.name?.toLowerCase().includes(input)
      );

      if (rosterStudent) {
        found = {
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
            : `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
          phone: "+91 98765 " + (rosterStudent.rollNo?.slice(-4) || "43210"),
          parentEmail: rosterStudent.parentEmail,
          attendanceRate: rosterStudent.attendanceRate,
          faceRegistered: true,
          faceRegistrationDate: "10 Aug 2026",
          biometricHash: `BIO-HASH-${rosterStudent.rollNo}-LJP`
        };
      }
    }

    if (found) {
      persistUserSession(found, rememberMe);
      setCurrentUser(found);
      return { success: true, user: found };
    }

    const isFaculty = (role === 'FACULTY' || emailOrRoll.toLowerCase().includes('faculty'));
    const generatedRoll = "21IT" + String(Math.floor(100 + Math.random() * 899));
    const generatedEnroll = "210410116" + String(Math.floor(100 + Math.random() * 899));

    const newUser = {
      id: "usr_" + Date.now(),
      name: emailOrRoll.split("@")[0].replace(".", " ").toUpperCase(),
      email: emailOrRoll,
      role: isFaculty ? "FACULTY" : (role || "STUDENT"),
      department: "Information Technology",
      semester: "Semester 5",
      division: "IT-A",
      rollNo: generatedRoll,
      enrollmentNo: generatedEnroll,
      avatar: isFaculty 
        ? "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80"
        : "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
      phone: "+91 99999 88888",
      attendanceRate: 0,
      attendedLectures: 0,
      totalLectures: 0,
      sessionsCount: 0,
      isNewAccount: true
    };

    if (newUser.role === 'STUDENT') {
      setRoster(prev => {
        if (prev.some(s => s.email?.toLowerCase() === emailOrRoll.toLowerCase())) return prev;
        return [
          ...prev,
          {
            id: newUser.id,
            rollNo: newUser.rollNo,
            enrollmentNo: newUser.enrollmentNo,
            name: newUser.name,
            department: newUser.department,
            semester: newUser.semester,
            email: newUser.email,
            parentEmail: "parent." + newUser.email,
            status: "PRESENT",
            attendanceRate: 0
          }
        ];
      });
    } else if (newUser.role === 'FACULTY') {
      setFacultyList(prev => {
        if (prev.some(f => f.email?.toLowerCase() === emailOrRoll.toLowerCase())) return prev;
        return [
          ...prev,
          {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            designation: "Assistant Professor",
            department: newUser.department,
            phone: newUser.phone,
            subjects: ["Analysis & Design of Algorithms (ADA)"],
            sessionsCount: 0
          }
        ];
      });
    }

    try {
      const existingReg = safeReadLocalJson(REGISTERED_USERS_KEY, []);
      const filteredReg = existingReg.filter(u => u.email?.toLowerCase() !== newUser.email.toLowerCase());
      localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify([newUser, ...filteredReg]));
    } catch (e) {
      console.warn("Could not store registered user:", e);
    }

    persistUserSession(newUser, rememberMe);
    setCurrentUser(newUser);
    return { success: true, user: newUser };
  };

  const signup = ({
    name,
    email,
    password,
    role = 'STUDENT',
    rollNo,
    enrollmentNo,
    department,
    designation,
    phone,
    facePhoto = null,
    faceDescriptor = null,
    autoLogin = true,
    rememberMe = false
  }) => {
    const existing = INITIAL_USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      const enrichedExisting = {
        ...existing,
        authQrToken: buildUserAuthQrToken(existing),
        ...(facePhoto
          ? {
              avatar: facePhoto,
              faceRegistered: true,
              faceDescriptor: faceDescriptor || undefined,
              faceRegistrationDate: new Date().toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              })
            }
          : {})
      };
      if (facePhoto) {
        enrollFaceProfile(enrichedExisting.id, {
          name: enrichedExisting.name,
          role: enrichedExisting.role,
          rollNo: enrichedExisting.rollNo || 'FACULTY',
          biometricHash: enrichedExisting.biometricHash || `BIO-HASH-${enrichedExisting.rollNo || enrichedExisting.id}-LJP`,
          faceDescriptor: faceDescriptor || undefined
        });
        addFaceToDataset(enrichedExisting.id, facePhoto, faceDescriptor);
        try {
          const existingReg = safeReadLocalJson(REGISTERED_USERS_KEY, []);
          const filteredReg = existingReg.filter(u => u.email?.toLowerCase() !== enrichedExisting.email.toLowerCase());
          localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify([enrichedExisting, ...filteredReg]));
        } catch (e) {
          console.warn("Could not store registered user:", e);
        }
      }
      if (autoLogin) {
        persistUserSession(enrichedExisting, rememberMe);
        setCurrentUser(enrichedExisting);
      }
      return { success: true, user: enrichedExisting };
    }

    const assignedRoll = rollNo || ("21IT0" + Math.floor(10 + Math.random() * 89));
    const assignedEnroll = enrollmentNo || ("2104101160" + Math.floor(10 + Math.random() * 89));
    const randomPin = String(Math.floor(1000 + Math.random() * 9000));
    const userId = "usr_" + Date.now();
    const cleanRollTag = String(assignedRoll || userId).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const biometricHash = `BIO-HASH-${cleanRollTag}-${randomPin}-LJP`;
    const authQrToken = `LJP-AUTH-${cleanRollTag}-${randomPin}`;

    const newUser = {
      id: userId,
      name: name || email.split("@")[0].replace(".", " ").toUpperCase(),
      email: email,
      role: role,
      department: department || "Information Technology",
      semester: "Semester 5",
      division: "IT-A",
      rollNo: assignedRoll,
      enrollmentNo: assignedEnroll,
      designation: designation || (role === 'FACULTY' ? 'Assistant Professor' : undefined),
      avatar: facePhoto || (role === 'FACULTY' 
        ? "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80"
        : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"),
      phone: phone || "+91 98765 43210",
      attendanceRate: 0,
      attendedLectures: 0,
      totalLectures: 0,
      sessionsCount: 0,
      isNewAccount: true,
      faceRegistered: Boolean(facePhoto && faceDescriptor),
      faceDescriptor: faceDescriptor || undefined,
      faceRegistrationDate: facePhoto
        ? new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        : undefined,
      biometricHash,
      authQrToken
    };

    if (role === 'STUDENT') {
      setRoster(prev => {
        if (prev.some(s => s.email.toLowerCase() === email.toLowerCase())) return prev;
        return [
          ...prev,
          {
            id: newUser.id,
            rollNo: newUser.rollNo,
            enrollmentNo: newUser.enrollmentNo,
            name: newUser.name,
            department: newUser.department,
            semester: newUser.semester,
            email: newUser.email,
            parentEmail: "parent." + newUser.email,
            parentPhone: newUser.phone || "+91 98765 43210",
            status: "PRESENT",
            attendanceRate: 0
          }
        ];
      });
    } else if (role === 'FACULTY') {
      setFacultyList(prev => {
        if (prev.some(f => f.email?.toLowerCase() === email.toLowerCase())) return prev;
        return [
          ...prev,
          {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            designation: newUser.designation || "Assistant Professor",
            department: newUser.department,
            phone: newUser.phone,
            subjects: ["Analysis & Design of Algorithms (ADA)"],
            sessionsCount: 0
          }
        ];
      });
    }

    if (facePhoto) {
      enrollFaceProfile(newUser.id, {
        name: newUser.name,
        role: newUser.role,
        rollNo: newUser.rollNo || "FACULTY",
        biometricHash,
        faceDescriptor: faceDescriptor || undefined
      });
      addFaceToDataset(newUser.id, facePhoto, faceDescriptor);
    }

    try {
      const existingReg = safeReadLocalJson(REGISTERED_USERS_KEY, []);
      const filteredReg = existingReg.filter(u => u.email?.toLowerCase() !== newUser.email.toLowerCase());
      localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify([newUser, ...filteredReg]));
    } catch (e) {
      console.warn("Could not store registered user:", e);
    }

    if (autoLogin) {
      persistUserSession(newUser, rememberMe);
      setCurrentUser(newUser);
    }
    return { success: true, user: newUser };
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

    const authenticatedUser = {
      ...matched,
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
      authQrToken: buildUserAuthQrToken(matched)
    };
    persistUserSession(authenticatedUser, rememberMe);
    setCurrentUser(authenticatedUser);
    return { success: true, user: authenticatedUser };
  };

  const loginWithGoogle = (email = 'student.ljp@gmail.com', role = 'STUDENT', name = null, avatar = null, rememberMe = false) => {
    const found = INITIAL_USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (found) {
      const updatedUser = avatar ? { ...found, avatar } : found;
      persistUserSession(updatedUser, rememberMe);
      setCurrentUser(updatedUser);
      return { success: true, user: updatedUser };
    }
    const signedUp = signup({
      name: name || email.split('@')[0].replace('.', ' ').toUpperCase(),
      email,
      role,
      rememberMe
    });
    if (signedUp && avatar) {
      const withAvatar = { ...signedUp.user, avatar };
      persistUserSession(withAvatar, rememberMe);
      setCurrentUser(withAvatar);
    }
    return signedUp;
  };

  const switchRole = (newRole) => {
    const targetUser = INITIAL_USERS.find(u => u.role === newRole) || {
      ...currentUser,
      role: newRole
    };
    setCurrentUser(targetUser);
  };

  const logout = () => {
    setCurrentUser(null);
    persistUserSession(null);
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

  // Submit and save class attendance session
  const saveAttendanceSession = (subjectName, code, sessionDate = null) => {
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

    setHistory(prev => [newRecord, ...prev]);

    // If active faculty submitted attendance, increment their live conducted session count
    if (currentUser?.role === 'FACULTY') {
      setCurrentUser(prev => {
        if (!prev) return prev;
        const updated = {
          ...prev,
          sessionsCount: (prev.sessionsCount || 0) + 1
        };
        persistUserSession(updated);
        return updated;
      });
      setFacultyList(prev => prev.map(f => f.email?.toLowerCase() === currentUser?.email?.toLowerCase() ? { ...f, sessionsCount: (f.sessionsCount || 0) + 1 } : f));
    }

    // Background sync to Supabase if configured
    if (supabaseService.isAvailable()) {
      supabaseService.saveAttendanceSession(newRecord, roster);
    }

    // Also update student subjects attended count if the logged-in student was marked present
    const activeStudentEmail = currentUser?.email?.toLowerCase();
    const myRosterEntry = roster.find(s => s.email?.toLowerCase() === activeStudentEmail || s.email === "student.ljp@gmail.com");
    if (myRosterEntry && (myRosterEntry.status === 'PRESENT' || myRosterEntry.status === 'LATE')) {
      setSubjects(prev => prev.map(sub => {
        if (sub.name.includes(subjectName) || sub.code === code) {
          return {
            ...sub,
            totalLectures: sub.totalLectures + 1,
            attended: sub.attended + 1
          };
        }
        return sub;
      }));
    }

    return newRecord;
  };

  // Apply Leave
  const applyLeave = (data) => {
    const newLeave = {
      id: "lv_" + Date.now(),
      studentId: currentUser?.id || "usr_student_1",
      studentName: currentUser?.name || "Shah Dhairya",
      rollNo: currentUser?.rollNo || "21IT042",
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
    setLeaves(prev => [newLeave, ...prev]);

    // Background sync to Supabase if configured
    if (supabaseService.isAvailable()) {
      supabaseService.applyLeave(newLeave);
    }

    return newLeave;
  };

  // Review Leave (Faculty/Admin approval)
  const reviewLeave = (leaveId, status) => {
    const reviewerName = currentUser?.name || "Prof. Rajesh Sharma";
    setLeaves(prev => prev.map(l => {
      if (l.id === leaveId) {
        return {
          ...l,
          status,
          reviewedBy: reviewerName
        };
      }
      return l;
    }));

    // Background sync to Supabase if configured
    if (supabaseService.isAvailable()) {
      supabaseService.updateLeaveStatus(leaveId, status, reviewerName);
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

  // Student QR Attendance Verification for any particular subject
  const verifyStudentQRAttendance = (scannedCode, targetSubjectId = null) => {
    if (!scannedCode || typeof scannedCode !== 'string' || !scannedCode.trim()) {
      return { success: false, message: "No QR code detected. Please align camera with screen." };
    }

    const codeStr = scannedCode.trim();

    // Try to match subject from explicit selection first (if not AUTO)
    let matchedSubject = null;

    if (targetSubjectId && targetSubjectId !== 'AUTO') {
      matchedSubject = subjects.find(s => 
        s.id === targetSubjectId || 
        s.code?.toLowerCase() === targetSubjectId.toLowerCase() || 
        s.shortName?.toLowerCase() === targetSubjectId.toLowerCase()
      );
    }

    // Auto-detect from scanned payload
    if (!matchedSubject) {
      for (const sub of subjects) {
        const cleanTag = (sub.shortName || sub.code || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const codeLower = codeStr.toLowerCase();
        if (
          codeLower.includes(`ljp-${cleanTag}`) || 
          (sub.code && codeLower.includes(sub.code.toLowerCase())) || 
          (sub.shortName && codeLower.includes(sub.shortName.toLowerCase())) ||
          (sub.name && codeLower.includes(sub.name.toLowerCase()))
        ) {
          matchedSubject = sub;
          break;
        }
      }
    }

    // Default to first subject if code starts with LJP- or matches current qrToken
    if (!matchedSubject && (codeStr === qrToken || codeStr.toUpperCase().startsWith("LJP-"))) {
      matchedSubject = subjects[0];
    }

    if (matchedSubject) {
      // Mark subject attended
      setSubjects(prev => prev.map(sub => {
        if (sub.id === matchedSubject.id) {
          return {
            ...sub,
            attended: sub.attended + 1,
            totalLectures: sub.totalLectures + 1
          };
        }
        return sub;
      }));

      // Mark user present in current roster and update metrics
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

      return { 
        success: true, 
        subject: matchedSubject,
        token: codeStr,
        message: `Attendance verified successfully! Recorded for ${matchedSubject.name} (${matchedSubject.room}).` 
      };
    }

    return { 
      success: false, 
      token: codeStr,
      message: `Scanned code ("${codeStr.slice(0, 30)}${codeStr.length > 30 ? '...' : ''}") does not match any enrolled classroom subject. Please choose your target subject from the dropdown above or scan the official classroom QR.` 
    };
  };

  // Overall attendance calculation for Student
  const safeSubjectList = Array.isArray(subjects) ? subjects : DEFAULT_SUBJECTS;
  const totalAttendedLectures = safeSubjectList.reduce((acc, curr) => acc + (Number(curr?.attended) || 0), 0);
  const totalConductedLectures = safeSubjectList.reduce((acc, curr) => acc + (Number(curr?.totalLectures) || 0), 0);
  const overallAttendancePercentage = totalConductedLectures > 0 
    ? ((totalAttendedLectures / totalConductedLectures) * 100).toFixed(1)
    : 0;

  // Admin Operations: Student Management
  const addStudentToRoster = (student) => {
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
      attendanceRate: Number(student.attendanceRate) || 85
    };
    setRoster(prev => [newStudent, ...prev]);

    // Background sync to Supabase if configured
    if (supabaseService.isAvailable()) {
      supabaseService.addStudent(newStudent);
    }

    return newStudent;
  };

  const updateStudentInRoster = (studentId, updatedFields) => {
    setRoster(prev => prev.map(s => {
      if (s.id === studentId) {
        return { ...s, ...updatedFields };
      }
      return s;
    }));
    if (supabaseService.isAvailable()) {
      supabaseService.updateStudent(studentId, updatedFields);
    }
  };

  const deleteStudentFromRoster = (studentId) => {
    setRoster(prev => prev.filter(s => s.id !== studentId));
    if (supabaseService.isAvailable()) {
      supabaseService.deleteStudent(studentId);
    }
  };

  // Admin Operations: Faculty Management
  const addFaculty = (facultyData) => {
    const newFac = {
      id: "fac_" + Date.now(),
      name: facultyData.name,
      email: facultyData.email,
      designation: facultyData.designation || "Assistant Professor",
      department: facultyData.department || "Information Technology",
      phone: facultyData.phone || "+91 98000 00000",
      subjects: Array.isArray(facultyData.subjects) ? facultyData.subjects : [facultyData.subjects || "General Course"]
    };
    setFacultyList(prev => [newFac, ...prev]);
    return newFac;
  };

  const deleteFaculty = (facultyId) => {
    setFacultyList(prev => prev.filter(f => f.id !== facultyId));
  };

  // Admin Operations: Subject Management
  const addSubject = (subjectData) => {
    const newSub = {
      id: "sub_" + Date.now(),
      code: subjectData.code || "31500" + Math.floor(10 + Math.random() * 90),
      name: subjectData.name,
      shortName: subjectData.shortName || subjectData.name.split(" ")[0],
      faculty: subjectData.faculty || "Prof. In-Charge",
      facultyEmail: subjectData.facultyEmail || "faculty.ljp@gmail.com",
      credits: Number(subjectData.credits) || 4,
      room: subjectData.room || "Room 201",
      totalLectures: Number(subjectData.totalLectures) || 30,
      attended: Number(subjectData.attended) || 28,
      color: "from-indigo-600 to-purple-600"
    };
    setSubjects(prev => [...prev, newSub]);

    // Background sync to Supabase if configured
    if (supabaseService.isAvailable()) {
      supabaseService.addSubject(newSub);
    }

    return newSub;
  };

  // Admin Operations: Announcements
  const publishAnnouncement = (annData) => {
    const newAnc = {
      id: "anc_" + Date.now(),
      title: annData.title,
      date: new Date().toLocaleDateString("en-GB", { day: 'numeric', month: 'short', year: 'numeric' }),
      category: annData.category || "Academic",
      priority: annData.priority || "NORMAL",
      content: annData.content
    };
    setAnnouncements(prev => [newAnc, ...prev]);

    // Background sync to Supabase if configured
    if (supabaseService.isAvailable()) {
      supabaseService.publishAnnouncement(newAnc);
    }

    return newAnc;
  };

  const deleteAnnouncement = (annId) => {
    setAnnouncements(prev => prev.filter(a => a.id !== annId));
    if (supabaseService.isAvailable()) {
      supabaseService.deleteAnnouncement(annId);
    }
  };

  // Admin Operations: System Settings
  const updateAdminSettings = (newSettings) => {
    setAdminSettings(prev => ({ ...prev, ...newSettings }));
  };

  return (
    <AppContext.Provider
      value={{
        isSupabaseConnected: supabaseService.isAvailable(),
        currentUser,
        updateUserProfile,
        login,
        signup,
        loginWithGoogle,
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
        verifyStudentQRAttendance,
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

// Initial Mock Data for LJ Polytechnic Attendance Hub with gmail.com accounts
export const INITIAL_USERS = [
  {
    id: "usr_student_1",
    name: "Shah Dhairya",
    email: "student.ljp@gmail.com",
    role: "STUDENT",
    department: "Information Technology",
    semester: "Semester 5",
    division: "IT-A",
    rollNo: "21IT042",
    enrollmentNo: "210410116042",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    phone: "+91 98765 43210",
    parentEmail: "parent.ljp@gmail.com",
    faceRegistered: true,
    faceRegistrationDate: "10 Aug 2026",
    biometricHash: "BIO-HASH-9812-7489-LJP"
  },
  {
    id: "usr_faculty_1",
    name: "Prof. Rajesh Sharma",
    email: "faculty.ljp@gmail.com",
    role: "FACULTY",
    department: "Information Technology",
    designation: "Associate Professor & HOD IT",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    phone: "+91 94280 12345",
    subjects: ["sub_1", "sub_2", "sub_3"],
    faceRegistered: true
  },
  {
    id: "usr_parent_1",
    name: "Mr. Mukesh Shah",
    email: "parent.ljp@gmail.com",
    role: "PARENT",
    wardId: "usr_student_1",
    wardName: "Shah Dhairya",
    wardRoll: "21IT042",
    wardEnrollment: "210410116042",
    wardDepartment: "Information Technology",
    wardSemester: "Semester 5 (IT-A)",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
    phone: "+91 98980 54321"
  },
  {
    id: "usr_admin_1",
    name: "Shah Dhairya",
    email: "admin.ljp@gmail.com",
    role: "ADMIN",
    department: "Institutional Administration",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
    phone: "+91 79 2685 0001"
  },
  {
    id: "usr_librarian_1",
    name: "Smt. Neha Joshi",
    email: "librarian.ljp@gmail.com",
    role: "LIBRARIAN",
    department: "Central Library",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    phone: "+91 79 2685 0002"
  }
];

export const SUBJECTS = [
  {
    id: "sub_1",
    code: "3150703",
    name: "Analysis & Design of Algorithms (ADA)",
    shortName: "ADA",
    faculty: "Prof. Rajesh Sharma",
    facultyEmail: "faculty.ljp@gmail.com",
    credits: 5,
    room: "Lab 302",
    totalLectures: 42,
    attended: 37,
    color: "from-blue-600 to-indigo-600"
  },
  {
    id: "sub_2",
    code: "3150710",
    name: "Computer Networks (CN)",
    shortName: "CN",
    faculty: "Dr. Anjali Mehta",
    facultyEmail: "anjali.mehta.ljp@gmail.com",
    credits: 4,
    room: "Classroom 405",
    totalLectures: 38,
    attended: 31,
    color: "from-emerald-600 to-teal-600"
  },
  {
    id: "sub_3",
    code: "3150711",
    name: "Software Engineering (SE)",
    shortName: "SE",
    faculty: "Prof. K. R. Dave",
    facultyEmail: "kr.dave.ljp@gmail.com",
    credits: 4,
    room: "Classroom 408",
    totalLectures: 36,
    attended: 25, // <75% for at-risk alert demo
    color: "from-amber-500 to-orange-600"
  },
  {
    id: "sub_4",
    code: "3150713",
    name: "Python for Data Science",
    shortName: "PDS",
    faculty: "Prof. Sneha Verma",
    facultyEmail: "sneha.verma.ljp@gmail.com",
    credits: 4,
    room: "IoT Lab",
    totalLectures: 40,
    attended: 36,
    color: "from-purple-600 to-pink-600"
  },
  {
    id: "sub_5",
    code: "3150005",
    name: "Integrated Personality Development Course (IPDC)",
    shortName: "IPDC",
    faculty: "Prof. H. B. Vyas",
    facultyEmail: "hb.vyas.ljp@gmail.com",
    credits: 2,
    room: "Seminar Hall 1",
    totalLectures: 20,
    attended: 18,
    color: "from-rose-500 to-red-600"
  }
];

export const CLASS_ROSTER = [
  { id: "std_1", rollNo: "21IT001", enrollmentNo: "210410116001", name: "Aarav Shah", department: "Information Technology", semester: "Sem 5", email: "aarav.shah.ljp@gmail.com", parentEmail: "parent.aarav@gmail.com", parentPhone: "+91 98251 10001", status: "PRESENT", attendanceRate: 88 },
  { id: "std_2", rollNo: "21IT002", enrollmentNo: "210410116002", name: "Bhavya Trivedi", department: "Information Technology", semester: "Sem 5", email: "bhavya.trivedi.ljp@gmail.com", parentEmail: "parent.bhavya@gmail.com", parentPhone: "+91 98251 10002", status: "PRESENT", attendanceRate: 92 },
  { id: "std_3", rollNo: "21IT003", enrollmentNo: "210410116003", name: "Chirag Parekh", department: "Information Technology", semester: "Sem 5", email: "chirag.parekh.ljp@gmail.com", parentEmail: "parent.chirag@gmail.com", parentPhone: "+91 98251 10003", status: "ABSENT", attendanceRate: 64 },
  { id: "std_4", rollNo: "21IT004", enrollmentNo: "210410116042", name: "Shah Dhairya (You)", department: "Information Technology", semester: "Sem 5", email: "student.ljp@gmail.com", parentEmail: "parent.ljp@gmail.com", parentPhone: "+91 98765 43210", status: "PRESENT", attendanceRate: 83.2 },
  { id: "std_5", rollNo: "21IT005", enrollmentNo: "210410116005", name: "Diya Joshi", department: "Information Technology", semester: "Sem 5", email: "diya.joshi.ljp@gmail.com", parentEmail: "parent.diya@gmail.com", parentPhone: "+91 98251 10005", status: "PRESENT", attendanceRate: 95 },
  { id: "std_6", rollNo: "21IT006", enrollmentNo: "210410116006", name: "Eshaan Desai", department: "Computer Engineering", semester: "Sem 5", email: "eshaan.desai.ljp@gmail.com", parentEmail: "parent.eshaan@gmail.com", parentPhone: "+91 98251 10006", status: "LATE", attendanceRate: 76 },
  { id: "std_7", rollNo: "21IT007", enrollmentNo: "210410116007", name: "Falguni Dave", department: "Computer Engineering", semester: "Sem 5", email: "falguni.dave.ljp@gmail.com", parentEmail: "parent.falguni@gmail.com", parentPhone: "+91 98251 10007", status: "PRESENT", attendanceRate: 89 },
  { id: "std_8", rollNo: "21IT008", enrollmentNo: "210410116008", name: "Gautam Mehta", department: "Mechanical Engineering", semester: "Sem 5", email: "gautam.mehta.ljp@gmail.com", parentEmail: "parent.gautam@gmail.com", parentPhone: "+91 98251 10008", status: "EXCUSED", attendanceRate: 71 },
  { id: "std_9", rollNo: "21IT009", enrollmentNo: "210410116009", name: "Harshil Vora", department: "Civil Engineering", semester: "Sem 5", email: "harshil.vora.ljp@gmail.com", parentEmail: "parent.harshil@gmail.com", parentPhone: "+91 98251 10009", status: "PRESENT", attendanceRate: 84 },
  { id: "std_10", rollNo: "21IT010", enrollmentNo: "210410116010", name: "Isha Raval", department: "Electrical Engineering", semester: "Sem 5", email: "isha.raval.ljp@gmail.com", parentEmail: "parent.isha@gmail.com", parentPhone: "+91 98251 10010", status: "PRESENT", attendanceRate: 91 },
  { id: "std_11", rollNo: "21IT011", enrollmentNo: "210410116011", name: "Jay Solanki", department: "Information Technology", semester: "Sem 5", email: "jay.solanki.ljp@gmail.com", parentEmail: "parent.jay@gmail.com", parentPhone: "+91 98251 10011", status: "ABSENT", attendanceRate: 68 },
  { id: "std_12", rollNo: "21IT012", enrollmentNo: "210410116012", name: "Kavya Panchal", department: "Computer Engineering", semester: "Sem 5", email: "kavya.panchal.ljp@gmail.com", parentEmail: "parent.kavya@gmail.com", parentPhone: "+91 98251 10012", status: "PRESENT", attendanceRate: 86 }
];

export const INITIAL_FACULTY = [
  { id: "fac_1", name: "Prof. Rajesh Sharma", email: "faculty.ljp@gmail.com", designation: "HOD & Associate Professor", department: "Information Technology", phone: "+91 94280 12345", subjects: ["Analysis & Design of Algorithms (ADA)"] },
  { id: "fac_2", name: "Dr. Anjali Mehta", email: "anjali.mehta.ljp@gmail.com", designation: "Assistant Professor", department: "Information Technology", phone: "+91 98251 22334", subjects: ["Computer Networks (CN)"] },
  { id: "fac_3", name: "Prof. K. R. Dave", email: "kr.dave.ljp@gmail.com", designation: "Assistant Professor", department: "Computer Engineering", phone: "+91 99099 33445", subjects: ["Software Engineering (SE)"] },
  { id: "fac_4", name: "Prof. Sneha Verma", email: "sneha.verma.ljp@gmail.com", designation: "Assistant Professor", department: "Information Technology", phone: "+91 97243 44556", subjects: ["Python for Data Science"] },
  { id: "fac_5", name: "Prof. H. B. Vyas", email: "hb.vyas.ljp@gmail.com", designation: "Assistant Professor", department: "General Department", phone: "+91 94265 55667", subjects: ["Integrated Personality Development Course (IPDC)"] }
];

export const TODAY_SCHEDULE = [
  {
    id: "sch_1",
    time: "09:30 AM - 10:30 AM",
    subject: "Analysis & Design of Algorithms (ADA)",
    code: "3150703",
    type: "Lecture",
    faculty: "Prof. Rajesh Sharma",
    room: "Room 402",
    status: "Completed",
    attended: true
  },
  {
    id: "sch_2",
    time: "10:30 AM - 11:30 AM",
    subject: "Computer Networks (CN)",
    code: "3150710",
    type: "Lecture",
    faculty: "Dr. Anjali Mehta",
    room: "Room 405",
    status: "Ongoing",
    attended: true
  },
  {
    id: "sch_3",
    time: "11:30 AM - 12:15 PM",
    subject: "Lunch Break",
    type: "Break",
    room: "Cafeteria & Campus Garden",
    status: "Upcoming"
  },
  {
    id: "sch_4",
    time: "12:15 PM - 02:15 PM",
    subject: "ADA Lab (Batch A1)",
    code: "3150703",
    type: "Lab Practical",
    faculty: "Prof. Rajesh Sharma",
    room: "Lab 302",
    status: "Upcoming"
  },
  {
    id: "sch_5",
    time: "02:30 PM - 03:30 PM",
    subject: "Software Engineering (SE)",
    code: "3150711",
    type: "Lecture",
    faculty: "Prof. K. R. Dave",
    room: "Room 408",
    status: "Upcoming"
  }
];

export const INITIAL_LEAVES = [
  {
    id: "lv_1",
    studentId: "usr_student_1",
    studentName: "Shah Dhairya",
    rollNo: "21IT042",
    type: "Medical Leave",
    startDate: "2026-10-28",
    endDate: "2026-10-29",
    days: 2,
    reason: "Severe viral fever and physician consultation prescribed bed rest.",
    documentUrl: "medical_certificate_patel.pdf",
    status: "APPROVED",
    appliedOn: "2026-10-22",
    reviewedBy: "Prof. Rajesh Sharma"
  },
  {
    id: "lv_2",
    studentId: "usr_student_1",
    studentName: "Shah Dhairya",
    rollNo: "21IT042",
    type: "Duty Leave (Hackathon)",
    startDate: "2026-11-05",
    endDate: "2026-11-06",
    days: 2,
    reason: "Representing LJ Polytechnic in Smart India Hackathon Grand Finale.",
    documentUrl: "sih_invitation_letter.pdf",
    status: "PENDING",
    appliedOn: "2026-10-24",
    reviewedBy: null
  },
  {
    id: "lv_3",
    studentId: "std_3",
    studentName: "Chirag Parekh",
    rollNo: "21IT003",
    type: "Casual Leave",
    startDate: "2026-10-25",
    endDate: "2026-10-25",
    days: 1,
    reason: "Sister's wedding ceremony in Ahmedabad.",
    documentUrl: null,
    status: "PENDING",
    appliedOn: "2026-10-24",
    reviewedBy: null
  }
];

export const ANNOUNCEMENTS = [
  {
    id: "anc_1",
    title: "Mandatory 75% Attendance GTU Eligibility Notice",
    date: "24 Oct 2026",
    category: "Academic",
    priority: "HIGH",
    content: "All Semester 5 students must maintain a minimum of 75% overall attendance. Students with attendance between 65-75% must submit medical or duty leave proofs by Friday."
  },
  {
    id: "anc_2",
    title: "Mid-Semester Examination Schedule Declared",
    date: "22 Oct 2026",
    category: "Examination",
    priority: "NORMAL",
    content: "Mid-sem examinations for Diploma Sem 5 IT & CE will commence from November 10th. Timetable is available on the institute notice board."
  },
  {
    id: "anc_3",
    title: "AI Face Recognition Attendance System Enabled",
    date: "18 Oct 2026",
    category: "Biometric AI",
    priority: "NORMAL",
    content: "Live multi-angle face recognition and presentation-attack liveness detection are now active across all lecture halls."
  }
];

// Student Assignments
export const INITIAL_ASSIGNMENTS = [
  {
    id: "asn_1",
    title: "Dynamic Programming: 0/1 Knapsack & Bellman Ford",
    subject: "Analysis & Design of Algorithms (ADA)",
    code: "3150703",
    dueDate: "2026-11-12",
    faculty: "Prof. Rajesh Sharma",
    status: "PENDING",
    points: 20
  },
  {
    id: "asn_2",
    title: "Cisco Packet Tracer Subnetting Lab (VLSM)",
    subject: "Computer Networks (CN)",
    code: "3150710",
    dueDate: "2026-11-15",
    faculty: "Dr. Anjali Mehta",
    status: "PENDING",
    points: 25
  },
  {
    id: "asn_3",
    title: "Agile Scrum Sprint Documentation & Jira Backlog",
    subject: "Software Engineering (SE)",
    code: "3150711",
    dueDate: "2026-10-28",
    faculty: "Prof. K. R. Dave",
    status: "SUBMITTED",
    points: 20,
    grade: "19/20"
  },
  {
    id: "asn_4",
    title: "Pandas & Matplotlib Exploratory Data Analysis",
    subject: "Python for Data Science",
    code: "3150713",
    dueDate: "2026-10-20",
    faculty: "Prof. Sneha Verma",
    status: "SUBMITTED",
    points: 20,
    grade: "20/20"
  }
];

// Academic Performance Marks for Parent & Student Portals
export const ACADEMIC_PERFORMANCE = [
  {
    subjectCode: "3150703",
    subjectName: "Analysis & Design of Algorithms",
    midSemMarks: 28,
    totalMidSem: 30,
    internalMarks: 47,
    totalInternal: 50,
    grade: "AA",
    remarks: "Outstanding problem solving and algorithmic reasoning."
  },
  {
    subjectCode: "3150710",
    subjectName: "Computer Networks",
    midSemMarks: 26,
    totalMidSem: 30,
    internalMarks: 44,
    totalInternal: 50,
    grade: "AB",
    remarks: "Solid theoretical understanding of OSI layers and TCP/IP."
  },
  {
    subjectCode: "3150711",
    subjectName: "Software Engineering",
    midSemMarks: 21,
    totalMidSem: 30,
    internalMarks: 38,
    totalInternal: 50,
    grade: "BB",
    remarks: "Needs to participate more actively in team sprint ceremonies."
  },
  {
    subjectCode: "3150713",
    subjectName: "Python for Data Science",
    midSemMarks: 29,
    totalMidSem: 30,
    internalMarks: 49,
    totalInternal: 50,
    grade: "AA",
    remarks: "Exceptional code quality in NumPy and Pandas data analysis."
  },
  {
    subjectCode: "3150005",
    subjectName: "IPDC Course",
    midSemMarks: 27,
    totalMidSem: 30,
    internalMarks: 46,
    totalInternal: 50,
    grade: "AA",
    remarks: "Regular attendance and exemplary community leadership."
  }
];

// Real-Time Verified Parent Notifications Log (Strictly verified attendance only)
export const PARENT_NOTIFICATIONS = [
  {
    id: "pnotif_1",
    studentName: "Shah Dhairya",
    rollNo: "21IT042",
    type: "ATTENDANCE_VERIFIED",
    title: "Attendance Verified • Computer Networks",
    date: "Today",
    time: "10:32 AM",
    subject: "Computer Networks (CN)",
    faculty: "Dr. Anjali Mehta",
    entryTime: "09:00 AM",
    status: "PRESENT",
    verificationMethod: "AI Face Recognition",
    confidence: "98.4%",
    message: "Student entered campus: 09:00 AM • Attendance marked: Present • Subject: Computer Networks • Faculty: Dr. Anjali Mehta (Verified via AI Facial Recognition)"
  },
  {
    id: "pnotif_2",
    studentName: "Shah Dhairya",
    rollNo: "21IT042",
    type: "ATTENDANCE_VERIFIED",
    title: "Attendance Verified • Algorithms (ADA)",
    date: "Today",
    time: "09:35 AM",
    subject: "Analysis & Design of Algorithms (ADA)",
    faculty: "Prof. Rajesh Sharma",
    entryTime: "09:00 AM",
    status: "PRESENT",
    verificationMethod: "AI Face Recognition",
    confidence: "99.1%",
    message: "Student entered campus: 09:00 AM • Attendance marked: Present • Subject: Analysis & Design of Algorithms • Faculty: Prof. Rajesh Sharma (Verified via AI Facial Recognition)"
  },
  {
    id: "pnotif_3",
    studentName: "Shah Dhairya",
    rollNo: "21IT042",
    type: "ABSENCE_ALERT",
    title: "Absence Notice • Software Engineering (SE)",
    date: "Yesterday",
    time: "02:35 PM",
    subject: "Software Engineering (SE)",
    faculty: "Prof. K. R. Dave",
    status: "ABSENT",
    verificationMethod: "Roster Audit",
    message: "Attention: Shah Dhairya was marked Absent for Software Engineering lecture at 02:30 PM. Current SE attendance is 69.4% (Below 75% threshold)."
  },
  {
    id: "pnotif_4",
    studentName: "Shah Dhairya",
    rollNo: "21IT042",
    type: "LEAVE_STATUS",
    title: "Medical Leave Approved",
    date: "23 Oct 2026",
    time: "11:20 AM",
    message: "Leave application for 28-29 Oct 2026 (Medical) was APPROVED by HOD Prof. Rajesh Sharma."
  }
];

// Telemetry & Audit logs for Admin dashboard
export const SYSTEM_ACTIVITIES = [
  { id: "act_1", time: "10:32 AM", user: "AI Engine", event: "Biometric face verification completed for Shah Dhairya (98.4%)", status: "SUCCESS" },
  { id: "act_2", time: "10:30 AM", user: "Dr. Anjali Mehta", event: "Class session opened for CN (Classroom 405)", status: "INFO" },
  { id: "act_3", time: "09:35 AM", user: "AI Engine", event: "Multi-face batch recognition matched 10 students in Lab 302", status: "SUCCESS" },
  { id: "act_4", time: "08:58 AM", user: "Security Gateway", event: "Presentation-attack spoofing attempt blocked at Gate 2 (Photo print detected)", status: "WARNING" },
  { id: "act_5", time: "08:50 AM", user: "Admin System", event: "Daily GTU attendance ledger synchronized to database", status: "SUCCESS" }
];

export const FACE_FAILURE_LOGS = [
  { id: "fail_1", time: "08:58 AM", location: "Gate 2 Scanner", reason: "Presentation-Attack Liveness Failed (Static 2D image rejected)", confidence: "14.2%" },
  { id: "fail_2", time: "Yesterday 03:15 PM", location: "Room 408", reason: "Insufficient ambient lighting (<20 lux)", confidence: "45.0%" },
  { id: "fail_3", time: "23 Oct 11:45 AM", location: "Lab 302", reason: "Extreme angle occlusion (>45 deg yaw)", confidence: "52.8%" }
];

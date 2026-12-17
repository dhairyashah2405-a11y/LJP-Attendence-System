-- ==============================================================================
-- LJ POLYTECHNIC ATTENDANCE HUB - COMPLETE SUPABASE POSTGRESQL SCHEMA (FREE TIER)
-- Copy and paste this entire script into your Supabase SQL Editor and click "RUN"
-- ==============================================================================

-- 1. DROP EXISTING TABLES IF RE-INITIALIZING
DROP TABLE IF EXISTS attendance_records CASCADE;
DROP TABLE IF EXISTS attendance_sessions CASCADE;
DROP TABLE IF EXISTS leaves CASCADE;
DROP TABLE IF EXISTS announcements CASCADE;
DROP TABLE IF EXISTS class_roster CASCADE;
DROP TABLE IF EXISTS subjects CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 2. USERS TABLE
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('STUDENT', 'FACULTY', 'PARENT', 'ADMIN', 'LIBRARIAN')),
    department TEXT,
    semester TEXT,
    division TEXT,
    roll_no TEXT,
    enrollment_no TEXT,
    avatar TEXT,
    phone TEXT,
    parent_email TEXT,
    ward_id TEXT,
    ward_name TEXT,
    designation TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. SUBJECTS TABLE
CREATE TABLE subjects (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    department TEXT NOT NULL,
    semester TEXT NOT NULL,
    credits INTEGER DEFAULT 4,
    faculty TEXT,
    room TEXT,
    total_lectures INTEGER DEFAULT 0,
    attended INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. CLASS ROSTER TABLE
CREATE TABLE class_roster (
    id TEXT PRIMARY KEY,
    roll_no TEXT NOT NULL,
    enrollment_no TEXT NOT NULL,
    name TEXT NOT NULL,
    department TEXT NOT NULL,
    semester TEXT NOT NULL,
    email TEXT NOT NULL,
    parent_email TEXT,
    status TEXT DEFAULT 'PRESENT',
    attendance_rate NUMERIC(5,2) DEFAULT 85.0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. ATTENDANCE SESSIONS TABLE
CREATE TABLE attendance_sessions (
    id TEXT PRIMARY KEY,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    subject TEXT NOT NULL,
    code TEXT NOT NULL,
    taken_by TEXT NOT NULL,
    present_count INTEGER DEFAULT 0,
    absent_count INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    percentage NUMERIC(5,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. ATTENDANCE RECORDS (PER STUDENT LOG)
CREATE TABLE attendance_records (
    id TEXT PRIMARY KEY,
    session_id TEXT REFERENCES attendance_sessions(id) ON DELETE CASCADE,
    student_id TEXT,
    student_name TEXT,
    roll_no TEXT,
    status TEXT DEFAULT 'PRESENT',
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- 7. LEAVES TABLE
CREATE TABLE leaves (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    student_name TEXT NOT NULL,
    roll_no TEXT NOT NULL,
    type TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days INTEGER DEFAULT 1,
    reason TEXT,
    document_url TEXT,
    status TEXT DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    applied_on DATE DEFAULT CURRENT_DATE,
    reviewed_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. ANNOUNCEMENTS TABLE
CREATE TABLE announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    author TEXT NOT NULL,
    date DATE DEFAULT CURRENT_DATE,
    priority TEXT DEFAULT 'NORMAL' CHECK (priority IN ('HIGH', 'NORMAL', 'LOW')),
    target_role TEXT DEFAULT 'ALL',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES FOR DEMO ACCESS (PUBLIC READ & WRITE)
-- ==============================================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_roster ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaves ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public Read/Write Users" ON users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read/Write Subjects" ON subjects FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read/Write Class Roster" ON class_roster FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read/Write Sessions" ON attendance_sessions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read/Write Records" ON attendance_records FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read/Write Leaves" ON leaves FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read/Write Announcements" ON announcements FOR ALL USING (true) WITH CHECK (true);

-- ==============================================================================
-- INITIAL SEED DATA
-- ==============================================================================

-- Seed Users
INSERT INTO users (id, name, email, role, department, semester, division, roll_no, enrollment_no, avatar, phone, parent_email, ward_id, ward_name, designation) VALUES
('usr_student_1', 'Shah Dhairya', 'student.ljp@gmail.com', 'STUDENT', 'Information Technology', 'Semester 5', 'IT-A', '21IT042', '210410116042', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', '+91 98765 43210', 'parent.ljp@gmail.com', NULL, NULL, NULL),
('usr_faculty_1', 'Prof. Rajesh Sharma', 'faculty.ljp@gmail.com', 'FACULTY', 'Information Technology', NULL, NULL, NULL, NULL, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', '+91 94280 12345', NULL, NULL, NULL, 'Associate Professor & HOD IT'),
('usr_parent_1', 'Mr. Mukesh Shah', 'parent.ljp@gmail.com', 'PARENT', NULL, NULL, NULL, NULL, NULL, 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150', '+91 98980 54321', NULL, 'usr_student_1', 'Shah Dhairya', NULL),
('usr_admin_1', 'Shah Dhairya', 'admin.ljp@gmail.com', 'ADMIN', 'Administration', NULL, NULL, NULL, NULL, 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150', '+91 79 2685 0001', NULL, NULL, NULL, 'Dean Academic Office'),
('usr_librarian_1', 'Smt. Neha Joshi', 'librarian.ljp@gmail.com', 'LIBRARIAN', 'Central Library', NULL, NULL, NULL, NULL, 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', '+91 79 2685 0002', NULL, NULL, NULL, 'Head Librarian');

-- Seed Subjects
INSERT INTO subjects (id, code, name, short_name, department, semester, credits, faculty, room, total_lectures, attended) VALUES
('sub_1', '3150703', 'Analysis and Design of Algorithms', 'ADA', 'Information Technology', 'Sem 5', 4, 'Prof. Rajesh Sharma', 'Lab 302', 36, 32),
('sub_2', '3150711', 'Software Engineering & Agile Methodologies', 'SE', 'Information Technology', 'Sem 5', 4, 'Prof. Anjali Patel', 'Classroom 204', 32, 28),
('sub_3', '3150713', 'Python for Data Science & ML', 'Python', 'Information Technology', 'Sem 5', 3, 'Dr. Manish Trivedi', 'Computing Lab 1', 28, 21),
('sub_4', '3150714', 'Cyber Security & Cryptography Essentials', 'CS', 'Information Technology', 'Sem 5', 3, 'Prof. Kavita Desai', 'Classroom 206', 24, 20),
('sub_5', '3150715', 'Professional Ethics & Indian Constitution', 'IPDC', 'Information Technology', 'Sem 5', 2, 'Prof. Harsh Vora', 'Seminar Hall B', 16, 14);

-- Seed Class Roster
INSERT INTO class_roster (id, roll_no, enrollment_no, name, department, semester, email, parent_email, status, attendance_rate) VALUES
('std_1', '21IT001', '210410116001', 'Aarav Shah', 'Information Technology', 'Sem 5', 'aarav.shah.ljp@gmail.com', 'parent.aarav@gmail.com', 'PRESENT', 88.0),
('std_2', '21IT002', '210410116002', 'Bhavya Trivedi', 'Information Technology', 'Sem 5', 'bhavya.trivedi.ljp@gmail.com', 'parent.bhavya@gmail.com', 'PRESENT', 92.0),
('std_3', '21IT003', '210410116003', 'Chirag Parekh', 'Information Technology', 'Sem 5', 'chirag.parekh.ljp@gmail.com', 'parent.chirag@gmail.com', 'ABSENT', 64.0),
('std_4', '21IT004', '210410116042', 'Shah Dhairya (You)', 'Information Technology', 'Sem 5', 'student.ljp@gmail.com', 'parent.ljp@gmail.com', 'PRESENT', 83.2),
('std_5', '21IT005', '210410116005', 'Diya Joshi', 'Information Technology', 'Sem 5', 'diya.joshi.ljp@gmail.com', 'parent.diya@gmail.com', 'PRESENT', 95.0),
('std_6', '21IT006', '210410116006', 'Eshaan Desai', 'Computer Engineering', 'Sem 5', 'eshaan.desai.ljp@gmail.com', 'parent.eshaan@gmail.com', 'LATE', 76.0),
('std_7', '21IT007', '210410116007', 'Falguni Dave', 'Computer Engineering', 'Sem 5', 'falguni.dave.ljp@gmail.com', 'parent.falguni@gmail.com', 'PRESENT', 89.0),
('std_8', '21IT008', '210410116008', 'Gautam Mehta', 'Mechanical Engineering', 'Sem 5', 'gautam.mehta.ljp@gmail.com', 'parent.gautam@gmail.com', 'EXCUSED', 71.0),
('std_9', '21IT009', '210410116009', 'Harshil Vora', 'Civil Engineering', 'Sem 5', 'harshil.vora.ljp@gmail.com', 'parent.harshil@gmail.com', 'PRESENT', 84.0),
('std_10', '21IT010', '210410116010', 'Isha Raval', 'Electrical Engineering', 'Sem 5', 'isha.raval.ljp@gmail.com', 'parent.isha@gmail.com', 'PRESENT', 91.0);

-- Seed Attendance Sessions
INSERT INTO attendance_sessions (id, date, subject, code, taken_by, present_count, absent_count, total, percentage) VALUES
('att_101', '2026-10-24', 'Analysis & Design of Algorithms (ADA)', '3150703', 'Prof. Rajesh Sharma', 10, 2, 12, 83.3),
('att_102', '2026-10-23', 'Software Engineering & Agile Methodologies (SE)', '3150711', 'Prof. Anjali Patel', 11, 1, 12, 91.7),
('att_103', '2026-10-22', 'Python for Data Science Lab', '3150713', 'Dr. Manish Trivedi', 9, 3, 12, 75.0);

-- Seed Leaves
INSERT INTO leaves (id, student_id, student_name, roll_no, type, start_date, end_date, days, reason, document_url, status, applied_on, reviewed_by) VALUES
('lv_1', 'usr_student_1', 'Shah Dhairya', '21IT042', 'Medical Leave', '2026-10-28', '2026-10-29', 2, 'Severe viral fever and physician consultation prescribed bed rest.', 'medical_certificate.pdf', 'APPROVED', '2026-10-22', 'Prof. Rajesh Sharma'),
('lv_2', 'usr_student_1', 'Shah Dhairya', '21IT042', 'Duty Leave (Hackathon)', '2026-11-05', '2026-11-06', 2, 'Representing LJ Polytechnic in Smart India Hackathon Grand Finale.', 'sih_invitation_letter.pdf', 'PENDING', '2026-10-24', NULL);

-- Seed Announcements
INSERT INTO announcements (id, title, content, author, date, priority, target_role) VALUES
('ann_1', 'Mandatory 75% GTU Attendance Rule Notification', 'As per Gujarat Technological University (GTU) academic ordinances, minimum 75% aggregate attendance is mandatory for semester end exam Hall Tickets.', 'Office of Dean Academic', '2026-10-20', 'HIGH', 'ALL'),
('ann_2', 'Diwali Vacation & Mid-Semester Evaluation Schedule', 'Mid-term continuous internal evaluation commences from November 12, 2026. Hall schedules posted on departmental notice boards.', 'Controller of Examinations', '2026-10-18', 'NORMAL', 'ALL'),
('ann_3', 'Smart India Hackathon 2026 Campus Selections', 'Shortlisted Polytechnic teams report to Computing Lab 2 at 10:00 AM on Saturday for presentation round.', 'HOD Information Technology', '2026-10-15', 'NORMAL', 'STUDENT');

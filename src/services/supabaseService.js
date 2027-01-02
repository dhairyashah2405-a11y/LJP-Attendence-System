import { supabase, isSupabaseConfigured } from '../lib/supabase';

const formatError = (err, fallback = 'Database operation failed') => {
  if (!err) return fallback;
  return err.message || err.details || err.hint || fallback;
};

export const calculateAttendanceFromRecords = (records = [], studentRollNo = '', studentId = '') => {
  const safeRecords = Array.isArray(records) ? records : [];
  const relevant = (studentRollNo || studentId)
    ? safeRecords.filter(
        (r) =>
          (studentId && r.student_id === studentId) ||
          (studentRollNo && r.roll_no === studentRollNo)
      )
    : safeRecords;

  const total = relevant.length;
  const attended = relevant.filter((r) => {
    const st = String(r.status || '').toUpperCase();
    return st === 'PRESENT' || st === 'LATE';
  }).length;

  const percentage = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;
  return { attended, total, percentage };
};

export const supabaseService = {
  isAvailable() {
    return isSupabaseConfigured() && supabase !== null;
  },

  async fetchInitialData() {
    if (!this.isAvailable()) {
      return { data: null, error: 'Supabase is not configured.' };
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        return {
          data: null,
          error: 'No active Supabase session. Please Sign Out and Sign In with Email/Password or Google.',
        };
      }

      const [
        subjectsRes,
        rosterRes,
        sessionsRes,
        recordsRes,
        leavesRes,
        announcementsRes,
        facultyRes,
        punchInsRes,
        assignmentsRes,
        notificationsRes,
        settingsRes
      ] = await Promise.all([
        supabase.from('subjects').select('*').order('code'),
        supabase.from('class_roster').select('*').order('roll_no'),
        supabase.from('attendance_sessions').select('*').order('date', { ascending: false }),
        supabase.from('attendance_records').select('*').order('timestamp', { ascending: false }),
        supabase.from('leaves').select('*').order('applied_on', { ascending: false }),
        supabase.from('announcements').select('*').order('date', { ascending: false }),
        supabase.from('faculty').select('*').order('name'),
        supabase.from('faculty_punch_ins').select('*').order('timestamp', { ascending: false }),
        supabase.from('assignments').select('*').order('created_at', { ascending: false }),
        supabase.from('parent_notifications').select('*').order('created_at', { ascending: false }),
        supabase.from('admin_settings').select('*').eq('id', 'global').maybeSingle()
      ]);

      const firstError = [
        subjectsRes,
        rosterRes,
        sessionsRes,
        recordsRes,
        leavesRes,
        announcementsRes,
        facultyRes,
        punchInsRes,
        assignmentsRes,
        notificationsRes,
        settingsRes
      ].find((r) => r.error)?.error;

      if (firstError) {
        return { data: null, error: formatError(firstError, 'Failed to load data from Supabase.') };
      }

      const rawRecords = recordsRes.data || [];

      const subjects = (subjectsRes.data || []).map((s) => ({
        ...s,
        shortName: s.short_name,
        facultyEmail: s.faculty_email || '',
        totalLectures: Number(s.total_lectures) || 0,
        attended: Number(s.attended) || 0,
      }));

      const roster = (rosterRes.data || []).map((r) => {
        const calc = calculateAttendanceFromRecords(rawRecords, r.roll_no, r.id);
        return {
          ...r,
          rollNo: r.roll_no,
          enrollmentNo: r.enrollment_no,
          parentEmail: r.parent_email || '',
          parentPhone: r.parent_phone || '',
          attendanceRate: calc.total > 0 ? calc.percentage : Number(r.attendance_rate) || 0,
        };
      });

      const history = (sessionsRes.data || []).map((s) => ({
        ...s,
        takenBy: s.taken_by,
        presentCount: Number(s.present_count) || 0,
        absentCount: Number(s.absent_count) || 0,
        total: Number(s.total) || 0,
        percentage: Number(s.percentage) || 0,
      }));

      const attendanceRecords = rawRecords.map((r) => ({
        ...r,
        sessionId: r.session_id,
        studentId: r.student_id,
        studentName: r.student_name,
        rollNo: r.roll_no,
      }));

      const leaves = (leavesRes.data || []).map((l) => ({
        ...l,
        studentId: l.student_id,
        studentName: l.student_name,
        rollNo: l.roll_no,
        applicantRole: l.applicant_role || (l.roll_no === 'FACULTY' ? 'FACULTY' : 'STUDENT'),
        startDate: l.start_date,
        endDate: l.end_date,
        documentUrl: l.document_url,
        appliedOn: l.applied_on,
        reviewedBy: l.reviewed_by,
      }));

      const announcements = (announcementsRes.data || []).map((a) => ({
        ...a,
        category: a.category || 'Academic',
        targetRole: a.target_role || 'ALL',
      }));

      const facultyList = (facultyRes.data || []).map((f) => ({
        ...f,
        sessionsCount: Number(f.sessions_count) || 0,
        subjects: Array.isArray(f.subjects) ? f.subjects : [],
      }));

      const facultyPunchIns = (punchInsRes.data || []).map((p) => ({
        ...p,
        facultyId: p.faculty_id,
        facultyName: p.faculty_name,
        facultyEmail: p.faculty_email,
        confidence: Number(p.confidence) || 98,
      }));

      const assignments = (assignmentsRes.data || []).map((a) => ({
        ...a,
        dueDate: a.due_date,
        faculty: a.faculty_name || 'Faculty',
        facultyName: a.faculty_name,
        facultyEmail: a.faculty_email,
      }));

      const parentNotifications = (notificationsRes.data || []).map((n) => ({
        ...n,
        studentId: n.student_id,
        studentName: n.student_name,
        rollNo: n.roll_no,
        parentEmail: n.parent_email,
        senderName: n.sender_name,
        senderRole: n.sender_role,
        isRead: Boolean(n.is_read),
      }));

      const sRow = settingsRes.data;
      const adminSettings = sRow
        ? {
            minAttendanceThreshold: Number(sRow.min_attendance_threshold) || 75,
            geoFenceRadius: Number(sRow.geo_fence_radius) || 50,
            qrRefreshRate: Number(sRow.qr_refresh_rate) || 15,
            instituteName: sRow.institute_name || 'L.J. Polytechnic (LJP)',
            academicYear: sRow.academic_year || '2026-2027',
            semester: sRow.semester || 'Odd (Sem 5)',
          }
        : null;

      return {
        data: {
          subjects,
          roster,
          history,
          attendanceRecords,
          leaves,
          announcements,
          facultyList,
          facultyPunchIns,
          assignments,
          parentNotifications,
          adminSettings,
        },
        error: null,
      };
    } catch (err) {
      return { data: null, error: formatError(err, 'Failed to fetch data from Supabase.') };
    }
  },

  // Atomic save of attendance session + records in a single Postgres transaction
  async saveAttendanceSession(session, studentRecords = []) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };

    try {
      const recordsPayload = (studentRecords || []).map((r) => ({
        id: `rec_${session.id}_${r.id}`,
        student_id: r.id,
        student_name: r.name,
        roll_no: r.rollNo,
        status: r.status || 'PRESENT',
      }));

      const { data, error } = await supabase.rpc('save_attendance_session_with_records', {
        p_session: {
          id: session.id,
          date: session.date,
          subject: session.subject,
          code: session.code,
          taken_by: session.takenBy,
          present_count: session.presentCount,
          absent_count: session.absentCount,
          total: session.total,
          percentage: session.percentage,
        },
        p_records: recordsPayload,
      });

      if (error) return { success: false, error: formatError(error, 'Failed to save attendance session.') };
      return { success: true, data };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to save attendance session.') };
    }
  },

  async deleteAttendanceSession(sessionId) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('attendance_sessions').delete().eq('id', sessionId);
      if (error) return { success: false, error: formatError(error, 'Failed to delete session.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to delete session.') };
    }
  },

  // Leaves
  async applyLeave(leave) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.id) {
        return { success: false, error: 'No active Supabase session. Please Sign In with Email/Password or Google.' };
      }
      const { error } = await supabase.from('leaves').insert([{
        id: leave.id,
        student_id: session.user.id,
        student_name: leave.studentName,
        roll_no: leave.rollNo,
        applicant_role: leave.applicantRole || 'STUDENT',
        type: leave.type,
        start_date: leave.startDate,
        end_date: leave.endDate,
        days: leave.days,
        reason: leave.reason,
        document_url: leave.documentUrl,
        status: leave.status,
        applied_on: leave.appliedOn,
        reviewed_by: leave.reviewedBy,
      }]);
      if (error) return { success: false, error: formatError(error, 'Failed to submit leave request.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to submit leave request.') };
    }
  },

  async updateLeaveStatus(leaveId, status, reviewedBy) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase
        .from('leaves')
        .update({ status, reviewed_by: reviewedBy })
        .eq('id', leaveId);
      if (error) return { success: false, error: formatError(error, 'Failed to update leave status.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to update leave status.') };
    }
  },

  async deleteLeave(leaveId) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('leaves').delete().eq('id', leaveId);
      if (error) return { success: false, error: formatError(error, 'Failed to delete leave.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to delete leave.') };
    }
  },

  // Announcements
  async publishAnnouncement(announcement) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('announcements').insert([{
        id: announcement.id,
        title: announcement.title,
        content: announcement.content,
        author: announcement.author || 'Academic Office',
        category: announcement.category || 'Academic',
        date: announcement.date,
        priority: announcement.priority || 'NORMAL',
        target_role: announcement.targetRole || 'ALL',
      }]);
      if (error) return { success: false, error: formatError(error, 'Failed to publish announcement.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to publish announcement.') };
    }
  },

  async updateAnnouncement(annId, updatedFields) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const payload = {};
      if (updatedFields.title !== undefined) payload.title = updatedFields.title;
      if (updatedFields.content !== undefined) payload.content = updatedFields.content;
      if (updatedFields.priority !== undefined) payload.priority = updatedFields.priority;
      if (updatedFields.category !== undefined) payload.category = updatedFields.category;
      if (updatedFields.targetRole !== undefined) payload.target_role = updatedFields.targetRole;

      const { error } = await supabase.from('announcements').update(payload).eq('id', annId);
      if (error) return { success: false, error: formatError(error, 'Failed to update announcement.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to update announcement.') };
    }
  },

  async deleteAnnouncement(annId) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('announcements').delete().eq('id', annId);
      if (error) return { success: false, error: formatError(error, 'Failed to delete announcement.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to delete announcement.') };
    }
  },

  // Students (class_roster)
  async addStudent(student) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('class_roster').insert([{
        id: student.id,
        roll_no: student.rollNo,
        enrollment_no: student.enrollmentNo,
        name: student.name,
        department: student.department,
        semester: student.semester,
        email: student.email,
        parent_email: student.parentEmail || '',
        parent_phone: student.parentPhone || '',
        status: student.status || 'PRESENT',
        attendance_rate: Number(student.attendanceRate) || 0,
      }]);
      if (error) return { success: false, error: formatError(error, 'Failed to add student.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to add student.') };
    }
  },

  async updateStudent(studentId, updatedFields) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const payload = {};
      if (updatedFields.rollNo !== undefined) payload.roll_no = updatedFields.rollNo;
      if (updatedFields.enrollmentNo !== undefined) payload.enrollment_no = updatedFields.enrollmentNo;
      if (updatedFields.name !== undefined) payload.name = updatedFields.name;
      if (updatedFields.department !== undefined) payload.department = updatedFields.department;
      if (updatedFields.semester !== undefined) payload.semester = updatedFields.semester;
      if (updatedFields.email !== undefined) payload.email = updatedFields.email;
      if (updatedFields.parentEmail !== undefined) payload.parent_email = updatedFields.parentEmail;
      if (updatedFields.parentPhone !== undefined) payload.parent_phone = updatedFields.parentPhone;
      if (updatedFields.status !== undefined) payload.status = updatedFields.status;
      if (updatedFields.attendanceRate !== undefined) payload.attendance_rate = Number(updatedFields.attendanceRate);

      const { error } = await supabase.from('class_roster').update(payload).eq('id', studentId);
      if (error) return { success: false, error: formatError(error, 'Failed to update student.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to update student.') };
    }
  },

  async deleteStudent(studentId) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('class_roster').delete().eq('id', studentId);
      if (error) return { success: false, error: formatError(error, 'Failed to delete student.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to delete student.') };
    }
  },

  // Subjects
  async addSubject(subject) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('subjects').insert([{
        id: subject.id,
        code: subject.code,
        name: subject.name,
        short_name: subject.shortName,
        department: subject.department || 'Information Technology',
        semester: subject.semester || 'Sem 5',
        credits: Number(subject.credits) || 4,
        faculty: subject.faculty || '',
        faculty_email: subject.facultyEmail || '',
        room: subject.room || '',
        total_lectures: Number(subject.totalLectures) || 0,
        attended: Number(subject.attended) || 0,
      }]);
      if (error) return { success: false, error: formatError(error, 'Failed to add subject.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to add subject.') };
    }
  },

  async updateSubject(subjectId, updatedFields) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const payload = {};
      if (updatedFields.code !== undefined) payload.code = updatedFields.code;
      if (updatedFields.name !== undefined) payload.name = updatedFields.name;
      if (updatedFields.shortName !== undefined) payload.short_name = updatedFields.shortName;
      if (updatedFields.department !== undefined) payload.department = updatedFields.department;
      if (updatedFields.semester !== undefined) payload.semester = updatedFields.semester;
      if (updatedFields.credits !== undefined) payload.credits = Number(updatedFields.credits);
      if (updatedFields.faculty !== undefined) payload.faculty = updatedFields.faculty;
      if (updatedFields.facultyEmail !== undefined) payload.faculty_email = updatedFields.facultyEmail;
      if (updatedFields.room !== undefined) payload.room = updatedFields.room;
      if (updatedFields.totalLectures !== undefined) payload.total_lectures = Number(updatedFields.totalLectures);
      if (updatedFields.attended !== undefined) payload.attended = Number(updatedFields.attended);

      const { error } = await supabase.from('subjects').update(payload).eq('id', subjectId);
      if (error) return { success: false, error: formatError(error, 'Failed to update subject.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to update subject.') };
    }
  },

  async deleteSubject(subjectId) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('subjects').delete().eq('id', subjectId);
      if (error) return { success: false, error: formatError(error, 'Failed to delete subject.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to delete subject.') };
    }
  },

  // Faculty
  async addFaculty(faculty) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('faculty').insert([{
        id: faculty.id,
        name: faculty.name,
        email: faculty.email,
        designation: faculty.designation || 'Assistant Professor',
        department: faculty.department || 'Information Technology',
        phone: faculty.phone || '',
        subjects: Array.isArray(faculty.subjects) ? faculty.subjects : [],
        sessions_count: Number(faculty.sessionsCount) || 0,
      }]);
      if (error) return { success: false, error: formatError(error, 'Failed to add faculty.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to add faculty.') };
    }
  },

  async deleteFaculty(facultyId) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('faculty').delete().eq('id', facultyId);
      if (error) return { success: false, error: formatError(error, 'Failed to delete faculty.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to delete faculty.') };
    }
  },

  // Faculty Punch-Ins
  async addFacultyPunchIn(punch) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('faculty_punch_ins').insert([{
        id: punch.id,
        faculty_id: punch.facultyId || '',
        faculty_name: punch.facultyName,
        faculty_email: punch.facultyEmail || '',
        department: punch.department || 'Information Technology',
        type: punch.type,
        timestamp: punch.timestamp,
        confidence: Number(punch.confidence) || 98.0,
        location: punch.location || 'LJ Polytechnic Campus',
      }]);
      if (error) return { success: false, error: formatError(error, 'Failed to record punch-in.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to record punch-in.') };
    }
  },

  // Assignments
  async addAssignment(asn) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('assignments').insert([{
        id: asn.id,
        title: asn.title,
        subject: asn.subject,
        code: asn.code || '',
        department: asn.department || 'Information Technology',
        due_date: asn.dueDate || '',
        description: asn.description || asn.instructions || '',
        status: asn.status || 'ACTIVE',
        faculty_name: asn.facultyName || '',
        faculty_email: asn.facultyEmail || '',
      }]);
      if (error) return { success: false, error: formatError(error, 'Failed to create assignment.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to create assignment.') };
    }
  },

  async deleteAssignment(asnId) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('assignments').delete().eq('id', asnId);
      if (error) return { success: false, error: formatError(error, 'Failed to delete assignment.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to delete assignment.') };
    }
  },

  // Parent Notifications
  async addParentNotification(notif) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('parent_notifications').insert([{
        id: notif.id,
        student_id: notif.studentId || '',
        student_name: notif.studentName || '',
        roll_no: notif.rollNo || '',
        parent_email: notif.parentEmail || '',
        sender_name: notif.senderName || '',
        sender_role: notif.senderRole || 'FACULTY',
        title: notif.title,
        message: notif.message,
        type: notif.type || 'INFO',
        is_read: Boolean(notif.isRead),
      }]);
      if (error) return { success: false, error: formatError(error, 'Failed to send parent notification.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to send parent notification.') };
    }
  },

  // Admin Settings
  async updateAdminSettings(settings) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    try {
      const { error } = await supabase.from('admin_settings').upsert({
        id: 'global',
        min_attendance_threshold: Number(settings.minAttendanceThreshold) || 75,
        geo_fence_radius: Number(settings.geoFenceRadius) || 50,
        qr_refresh_rate: Number(settings.qrRefreshRate) || 15,
        institute_name: settings.instituteName || 'L.J. Polytechnic (LJP)',
        academic_year: settings.academicYear || '2026-2027',
        semester: settings.semester || 'Odd (Sem 5)',
        updated_at: new Date().toISOString(),
      });
      if (error) return { success: false, error: formatError(error, 'Failed to save admin settings.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to save admin settings.') };
    }
  },

  // Private Storage Buckets ('leave-documents', 'profile-photos', 'face-images')
  async uploadPrivateFile(bucket, userId, fileOrDataUrl, fileName) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    if (!userId) return { success: false, error: 'User ID is required for private storage upload.' };

    try {
      let body = fileOrDataUrl;
      let contentType = undefined;

      if (typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:')) {
        const res = await fetch(fileOrDataUrl);
        body = await res.blob();
        contentType = body.type || 'image/jpeg';
      } else if (fileOrDataUrl instanceof File) {
        contentType = fileOrDataUrl.type;
      }

      const safeName = String(fileName || `file_${Date.now()}`).replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${userId}/${Date.now()}_${safeName}`;

      const { error } = await supabase.storage
        .from(bucket)
        .upload(path, body, { upsert: true, contentType });

      if (error) return { success: false, error: formatError(error, 'Failed to upload file.') };
      return { success: true, path };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to upload file.') };
    }
  },

  async getSignedFileUrl(bucket, path, expiresIn = 3600) {
    if (!this.isAvailable() || !path) return { success: false, url: null };
    try {
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
      if (error) return { success: false, error: formatError(error, 'Failed to create signed URL.') };
      return { success: true, url: data?.signedUrl || null };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to create signed URL.') };
    }
  },

  async deletePrivateFile(bucket, path) {
    if (!this.isAvailable() || !path) return { success: false };
    try {
      const { error } = await supabase.storage.from(bucket).remove([path]);
      if (error) return { success: false, error: formatError(error, 'Failed to delete file.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to delete file.') };
    }
  },

  // Face Data with User Consent, Strict Access & Delete Option
  async saveFaceEnrollment({ userId, consentGiven, imageDataUrl, descriptor }) {
    if (!this.isAvailable()) return { success: false, error: 'Supabase is not configured.' };
    if (!consentGiven) {
      return { success: false, error: 'Explicit user consent is required to store face biometric data.' };
    }
    try {
      let faceImagePath = '';
      if (imageDataUrl) {
        const up = await this.uploadPrivateFile('face-images', userId, imageDataUrl, 'face_enroll.jpg');
        if (!up.success) return up;
        faceImagePath = up.path;
      }

      const { error } = await supabase.from('face_enrollments').upsert({
        user_id: userId,
        consent_given: true,
        consent_at: new Date().toISOString(),
        face_image_path: faceImagePath,
        descriptor: Array.isArray(descriptor) ? descriptor : Array.from(descriptor || []),
        updated_at: new Date().toISOString(),
      });

      if (error) return { success: false, error: formatError(error, 'Failed to save face enrollment.') };
      return { success: true, path: faceImagePath };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to save face enrollment.') };
    }
  },

  async getOwnFaceEnrollment(userId) {
    if (!this.isAvailable() || !userId) return { success: false, data: null };
    try {
      const { data, error } = await supabase
        .from('face_enrollments')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) return { success: false, error: formatError(error, 'Failed to fetch face enrollment.') };
      return { success: true, data };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to fetch face enrollment.') };
    }
  },

  async deleteFaceEnrollment(userId) {
    if (!this.isAvailable() || !userId) return { success: false, error: 'User ID required.' };
    try {
      const { data: existing } = await supabase
        .from('face_enrollments')
        .select('face_image_path')
        .eq('user_id', userId)
        .maybeSingle();

      if (existing?.face_image_path) {
        await this.deletePrivateFile('face-images', existing.face_image_path);
      }

      const { error } = await supabase.from('face_enrollments').delete().eq('user_id', userId);
      if (error) return { success: false, error: formatError(error, 'Failed to delete face data.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to delete face data.') };
    }
  },

  // Server-verified QR Attendance (with expiry & no duplicate marking)
  async createQrAttendanceSession({ subjectId, subjectName, subjectCode, ttlSeconds = 60 }) {
    if (!this.isAvailable()) return { success: false, message: 'Supabase is not configured.' };
    try {
      const { data, error } = await supabase.rpc('create_qr_attendance_session', {
        p_subject_id: subjectId || '',
        p_subject_name: subjectName,
        p_subject_code: subjectCode,
        p_ttl_seconds: ttlSeconds,
      });
      if (error) return { success: false, message: formatError(error, 'Failed to create QR session.') };
      return data;
    } catch (err) {
      return { success: false, message: formatError(err, 'Failed to create QR session.') };
    }
  },

  async verifyQrAttendanceServer(token) {
    if (!this.isAvailable()) return { success: false, message: 'Supabase is not configured.' };
    try {
      const { data, error } = await supabase.rpc('verify_qr_attendance', {
        p_token: String(token || '').trim(),
      });
      if (error) return { success: false, message: formatError(error, 'Failed to verify QR attendance.') };
      return data;
    } catch (err) {
      return { success: false, message: formatError(err, 'Failed to verify QR attendance.') };
    }
  },

  // Login & Logout Activity Tracking
  async recordLoginActivity({ userId, email, name, role, eventType, authMethod = 'EMAIL' }) {
    if (!this.isAvailable() || !userId || !email) return { success: false };
    try {
      const { error } = await supabase.from('login_activity').insert([{
        user_id: userId,
        email: String(email).trim().toLowerCase(),
        name: name || '',
        role: role || 'STUDENT',
        event_type: eventType,
        auth_method: authMethod,
      }]);
      if (error) return { success: false, error: formatError(error, 'Failed to record login activity.') };
      return { success: true };
    } catch (err) {
      return { success: false, error: formatError(err, 'Failed to record login activity.') };
    }
  },

  async fetchLoginActivity(limit = 50) {
    if (!this.isAvailable()) return { data: [], error: null };
    try {
      const { data, error } = await supabase
        .from('login_activity')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) return { data: [], error: formatError(error, 'Failed to load login activity.') };
      return { data: data || [], error: null };
    } catch (err) {
      return { data: [], error: formatError(err, 'Failed to load login activity.') };
    }
  },

  // Realtime subscriptions for attendance, leaves, announcements, notifications, and login activity
  subscribeRealtime(onTableChange) {
    if (!this.isAvailable()) return () => {};
    const channel = supabase
      .channel('ljp-live-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_sessions' }, () => onTableChange('attendance_sessions'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_records' }, () => onTableChange('attendance_records'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leaves' }, () => onTableChange('leaves'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => onTableChange('announcements'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'parent_notifications' }, () => onTableChange('parent_notifications'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'login_activity' }, () => onTableChange('login_activity'))
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};

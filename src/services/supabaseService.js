import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const supabaseService = {
  // Check connection status
  isAvailable() {
    return isSupabaseConfigured() && supabase !== null;
  },

  // 1. Fetch all initial data from Supabase
  async fetchInitialData() {
    if (!this.isAvailable()) return null;

    try {
      const [
        usersRes,
        subjectsRes,
        rosterRes,
        sessionsRes,
        leavesRes,
        announcementsRes
      ] = await Promise.all([
        supabase.from('users').select('*'),
        supabase.from('subjects').select('*').order('code'),
        supabase.from('class_roster').select('*').order('roll_no'),
        supabase.from('attendance_sessions').select('*').order('date', { ascending: false }),
        supabase.from('leaves').select('*').order('applied_on', { ascending: false }),
        supabase.from('announcements').select('*').order('date', { ascending: false })
      ]);

      return {
        users: usersRes.data && usersRes.data.length > 0 ? usersRes.data : null,
        subjects: subjectsRes.data && subjectsRes.data.length > 0 ? subjectsRes.data.map(s => ({
          ...s,
          shortName: s.short_name,
          totalLectures: s.total_lectures
        })) : null,
        roster: rosterRes.data && rosterRes.data.length > 0 ? rosterRes.data.map(r => ({
          ...r,
          rollNo: r.roll_no,
          enrollmentNo: r.enrollment_no,
          parentEmail: r.parent_email,
          attendanceRate: r.attendance_rate
        })) : null,
        history: sessionsRes.data && sessionsRes.data.length > 0 ? sessionsRes.data.map(s => ({
          ...s,
          takenBy: s.taken_by,
          presentCount: s.present_count,
          absentCount: s.absent_count
        })) : null,
        leaves: leavesRes.data && leavesRes.data.length > 0 ? leavesRes.data.map(l => ({
          ...l,
          studentId: l.student_id,
          studentName: l.student_name,
          rollNo: l.roll_no,
          startDate: l.start_date,
          endDate: l.end_date,
          documentUrl: l.document_url,
          appliedOn: l.applied_on,
          reviewedBy: l.reviewed_by
        })) : null,
        announcements: announcementsRes.data && announcementsRes.data.length > 0 ? announcementsRes.data.map(a => ({
          ...a,
          targetRole: a.target_role
        })) : null
      };
    } catch (err) {
      console.warn('Failed to fetch from Supabase. Falling back to local state:', err);
      return null;
    }
  },

  // 2. Save Attendance Session
  async saveAttendanceSession(session, studentRecords = []) {
    if (!this.isAvailable()) return { success: false, offline: true };

    try {
      const { error: sessionError } = await supabase.from('attendance_sessions').insert([{
        id: session.id,
        date: session.date,
        subject: session.subject,
        code: session.code,
        taken_by: session.takenBy,
        present_count: session.presentCount,
        absent_count: session.absentCount,
        total: session.total,
        percentage: session.percentage
      }]);

      if (sessionError) throw sessionError;

      if (studentRecords.length > 0) {
        const recordsToInsert = studentRecords.map(r => ({
          id: `rec_${Date.now()}_${r.id}`,
          session_id: session.id,
          student_id: r.id,
          student_name: r.name,
          roll_no: r.rollNo,
          status: r.status
        }));
        await supabase.from('attendance_records').insert(recordsToInsert);
      }

      return { success: true };
    } catch (err) {
      console.error('Error saving session to Supabase:', err);
      return { success: false, error: err };
    }
  },

  // 3. Apply Leave
  async applyLeave(leave) {
    if (!this.isAvailable()) return { success: false, offline: true };

    try {
      const { error } = await supabase.from('leaves').insert([{
        id: leave.id,
        student_id: leave.studentId,
        student_name: leave.studentName,
        roll_no: leave.rollNo,
        type: leave.type,
        start_date: leave.startDate,
        end_date: leave.endDate,
        days: leave.days,
        reason: leave.reason,
        document_url: leave.documentUrl,
        status: leave.status,
        applied_on: leave.appliedOn,
        reviewed_by: leave.reviewedBy
      }]);

      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Error applying leave to Supabase:', err);
      return { success: false, error: err };
    }
  },

  // 4. Update Leave Status
  async updateLeaveStatus(leaveId, status, reviewedBy) {
    if (!this.isAvailable()) return { success: false, offline: true };

    try {
      const { error } = await supabase.from('leaves').update({
        status: status,
        reviewed_by: reviewedBy
      }).eq('id', leaveId);

      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Error updating leave in Supabase:', err);
      return { success: false, error: err };
    }
  },

  // 5. Publish Announcement
  async publishAnnouncement(announcement) {
    if (!this.isAvailable()) return { success: false, offline: true };

    try {
      const { error } = await supabase.from('announcements').insert([{
        id: announcement.id,
        title: announcement.title,
        content: announcement.content,
        author: announcement.author,
        date: announcement.date,
        priority: announcement.priority,
        target_role: announcement.targetRole || 'ALL'
      }]);

      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Error publishing announcement to Supabase:', err);
      return { success: false, error: err };
    }
  },

  // 6. Add Student
  async addStudent(student) {
    if (!this.isAvailable()) return { success: false, offline: true };

    try {
      const { error } = await supabase.from('class_roster').insert([{
        id: student.id,
        roll_no: student.rollNo,
        enrollment_no: student.enrollmentNo,
        name: student.name,
        department: student.department,
        semester: student.semester,
        email: student.email,
        parent_email: student.parentEmail,
        status: student.status || 'PRESENT',
        attendance_rate: student.attendanceRate || 85.0
      }]);

      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Error adding student to Supabase:', err);
      return { success: false, error: err };
    }
  },

  // 7. Update Student
  async updateStudent(studentId, updatedFields) {
    if (!this.isAvailable()) return { success: false, offline: true };

    try {
      const payload = {};
      if (updatedFields.rollNo !== undefined) payload.roll_no = updatedFields.rollNo;
      if (updatedFields.enrollmentNo !== undefined) payload.enrollment_no = updatedFields.enrollmentNo;
      if (updatedFields.name !== undefined) payload.name = updatedFields.name;
      if (updatedFields.department !== undefined) payload.department = updatedFields.department;
      if (updatedFields.semester !== undefined) payload.semester = updatedFields.semester;
      if (updatedFields.email !== undefined) payload.email = updatedFields.email;
      if (updatedFields.parentEmail !== undefined) payload.parent_email = updatedFields.parentEmail;
      if (updatedFields.status !== undefined) payload.status = updatedFields.status;
      if (updatedFields.attendanceRate !== undefined) payload.attendance_rate = Number(updatedFields.attendanceRate);

      const { error } = await supabase.from('class_roster').update(payload).eq('id', studentId);
      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Error updating student in Supabase:', err);
      return { success: false, error: err };
    }
  },

  // 8. Delete Student
  async deleteStudent(studentId) {
    if (!this.isAvailable()) return { success: false, offline: true };

    try {
      const { error } = await supabase.from('class_roster').delete().eq('id', studentId);
      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Error deleting student from Supabase:', err);
      return { success: false, error: err };
    }
  },

  // 9. Add Subject
  async addSubject(subject) {
    if (!this.isAvailable()) return { success: false, offline: true };

    try {
      const { error } = await supabase.from('subjects').insert([{
        id: subject.id,
        code: subject.code,
        name: subject.name,
        short_name: subject.shortName,
        department: subject.department || 'Information Technology',
        semester: subject.semester || 'Sem 5',
        credits: subject.credits,
        faculty: subject.faculty,
        room: subject.room,
        total_lectures: subject.totalLectures || 0,
        attended: subject.attended || 0
      }]);

      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Error adding subject to Supabase:', err);
      return { success: false, error: err };
    }
  },

  // 10. Delete Announcement
  async deleteAnnouncement(annId) {
    if (!this.isAvailable()) return { success: false, offline: true };

    try {
      const { error } = await supabase.from('announcements').delete().eq('id', annId);
      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Error deleting announcement from Supabase:', err);
      return { success: false, error: err };
    }
  }
};

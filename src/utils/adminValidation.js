/**
 * Centralized A-to-Z validation helpers for all Admin Panel forms.
 * Returns { valid: boolean, error?: string, sanitized?: object }.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLL_RE = /^[A-Za-z0-9-]{4,12}$/;
const ENROLLMENT_RE = /^\d{12}$/;
const SUBJECT_CODE_RE = /^[A-Za-z0-9-]{4,10}$/;

export const validateLegalName = (rawName, label = 'Full Name') => {
  const value = String(rawName || '').trim();
  if (!value) {
    return `${label} is required.`;
  }
  if (/\d/.test(value)) {
    return `${label} is not legal: numbers/digits are not allowed.`;
  }
  if (!/^[A-Za-z][A-Za-z\s.'()-]*$/.test(value)) {
    return `${label} is not legal: use alphabetic letters and spaces only.`;
  }
  const letters = value.replace(/[^A-Za-z]/g, '');
  if (letters.length < 3) {
    return `${label} must contain at least 3 letters.`;
  }
  return null;
};

export const validateEmailAddress = (rawEmail, { required = true, label = 'Email' } = {}) => {
  const value = String(rawEmail || '').trim();
  if (!value) {
    return required ? `${label} is required.` : null;
  }
  if (!EMAIL_RE.test(value)) {
    return `Please enter a valid ${label} address.`;
  }
  return null;
};

export const validatePhoneNumber = (
  rawPhone,
  { required = false, label = 'Phone Number', exactTen = false } = {}
) => {
  const value = String(rawPhone || '').trim();
  if (!value) {
    return required ? `${label} is required.` : null;
  }
  const digits = value.replace(/\D/g, '');
  if (exactTen) {
    if (digits.length !== 10) {
      return `${label} must be exactly 10 digits.`;
    }
    return null;
  }
  if (digits.length < 10 || digits.length > 13) {
    return `${label} must contain 10 to 13 digits.`;
  }
  return null;
};

export const validateStudentForm = (
  form,
  { roster = [], excludeId = null, requireEnrollment = true } = {}
) => {
  const nameErr = validateLegalName(form?.name, 'Student Name');
  if (nameErr) return { valid: false, error: nameErr };

  const rollNo = String(form?.rollNo || '').trim().toUpperCase();
  if (!ROLL_RE.test(rollNo)) {
    return { valid: false, error: 'Roll Number must be 4–12 letters/digits (e.g. 21IT042).' };
  }

  const enrollmentNo = String(form?.enrollmentNo || '').trim();
  if (requireEnrollment || enrollmentNo.length > 0) {
    if (!ENROLLMENT_RE.test(enrollmentNo)) {
      return { valid: false, error: 'Enrollment No must be exactly 12 digits (not 11 or 13).' };
    }
  }

  const email = String(form?.email || '').trim().toLowerCase();
  const emailErr = validateEmailAddress(email, { required: true, label: 'Student Email' });
  if (emailErr) return { valid: false, error: emailErr };

  const parentEmailErr = validateEmailAddress(form?.parentEmail, {
    required: false,
    label: 'Parent Email'
  });
  if (parentEmailErr) return { valid: false, error: parentEmailErr };

  const phoneErr = validatePhoneNumber(form?.parentPhone, {
    required: false,
    label: 'Parent Phone',
    exactTen: true
  });
  if (phoneErr) return { valid: false, error: phoneErr };

  const rate = Number(form?.attendanceRate);
  if (Number.isNaN(rate) || rate < 0 || rate > 100) {
    return { valid: false, error: 'Attendance Rate must be between 0% and 100%.' };
  }

  const duplicateRoll = roster.some(
    (s) => s.id !== excludeId && String(s.rollNo || '').trim().toUpperCase() === rollNo
  );
  if (duplicateRoll) {
    return { valid: false, error: `Roll Number "${rollNo}" is already assigned to another student.` };
  }

  const duplicateEmail = roster.some(
    (s) => s.id !== excludeId && String(s.email || '').trim().toLowerCase() === email
  );
  if (duplicateEmail) {
    return { valid: false, error: `Student email "${email}" already exists in the roster.` };
  }

  return {
    valid: true,
    sanitized: {
      ...form,
      name: String(form.name).trim(),
      rollNo,
      enrollmentNo,
      email,
      parentEmail: String(form?.parentEmail || '').trim().toLowerCase(),
      parentPhone: String(form?.parentPhone || '').trim(),
      attendanceRate: Number(rate.toFixed(1))
    }
  };
};

export const validateFacultyForm = (form, { facultyList = [] } = {}) => {
  const nameErr = validateLegalName(form?.name, 'Faculty Name');
  if (nameErr) return { valid: false, error: nameErr };

  const email = String(form?.email || '').trim().toLowerCase();
  const emailErr = validateEmailAddress(email, { required: true, label: 'Faculty Email' });
  if (emailErr) return { valid: false, error: emailErr };

  const duplicateEmail = facultyList.some(
    (f) => String(f.email || '').trim().toLowerCase() === email
  );
  if (duplicateEmail) {
    return { valid: false, error: `Faculty email "${email}" is already registered.` };
  }

  const designation = String(form?.designation || '').trim();
  if (designation) {
    const desigErr = validateLegalName(designation, 'Designation');
    if (desigErr) return { valid: false, error: desigErr };
  }

  const phoneErr = validatePhoneNumber(form?.phone, { required: false, label: 'Faculty Phone' });
  if (phoneErr) return { valid: false, error: phoneErr };

  const rawSubjects = String(form?.subjects || '').trim();
  if (rawSubjects) {
    const parts = rawSubjects.split(',').map((s) => s.trim()).filter(Boolean);
    const invalidSub = parts.find((p) => p.replace(/[^A-Za-z]/g, '').length < 2);
    if (parts.length === 0 || invalidSub) {
      return {
        valid: false,
        error: 'Assigned Subjects must contain valid subject names (at least 2 letters each, comma separated).'
      };
    }
  }

  return {
    valid: true,
    sanitized: {
      ...form,
      name: String(form.name).trim(),
      email,
      designation: designation || 'Assistant Professor'
    }
  };
};

export const validateSubjectForm = (form, { subjects = [] } = {}) => {
  const code = String(form?.code || '').trim().toUpperCase();
  if (!SUBJECT_CODE_RE.test(code)) {
    return { valid: false, error: 'Subject Code must be 4–10 letters/digits (e.g. 3150715).' };
  }

  const duplicateCode = subjects.some(
    (s) => String(s.code || '').trim().toUpperCase() === code
  );
  if (duplicateCode) {
    return { valid: false, error: `Subject Code "${code}" already exists.` };
  }

  const name = String(form?.name || '').trim();
  if (name.replace(/[^A-Za-z]/g, '').length < 3) {
    return { valid: false, error: 'Subject Title must contain at least 3 alphabetic letters.' };
  }

  const credits = Number(form?.credits);
  if (!Number.isInteger(credits) || credits < 1 || credits > 6) {
    return { valid: false, error: 'Credits must be a whole number between 1 and 6.' };
  }

  if (String(form?.faculty || '').trim()) {
    const facErr = validateLegalName(form.faculty, 'Assigned Faculty');
    if (facErr) return { valid: false, error: facErr };
  }

  return {
    valid: true,
    sanitized: {
      ...form,
      code,
      name,
      shortName: String(form?.shortName || '').trim() || name.split(/\s+/)[0],
      room: String(form?.room || '').trim() || 'Room 301',
      credits
    }
  };
};

export const validateAnnouncementForm = (form) => {
  const title = String(form?.title || '').trim();
  if (title.length < 5 || title.replace(/[^A-Za-z]/g, '').length < 3) {
    return { valid: false, error: 'Announcement Headline must be at least 5 characters and include words.' };
  }
  const content = String(form?.content || '').trim();
  if (content.length < 10) {
    return { valid: false, error: 'Announcement Notice Content must be at least 10 characters.' };
  }
  return { valid: true, sanitized: { ...form, title, content } };
};

export const validateSettingsForm = (form) => {
  const minThreshold = Number(form?.minAttendanceThreshold);
  if (Number.isNaN(minThreshold) || minThreshold < 50 || minThreshold > 90) {
    return { valid: false, error: 'Minimum Attendance Threshold must be between 50% and 90%.' };
  }
  const geoRadius = Number(form?.geoFenceRadius);
  if (Number.isNaN(geoRadius) || geoRadius < 10 || geoRadius > 500) {
    return { valid: false, error: 'Campus Geo-Fence Radius must be between 10 and 500 meters.' };
  }
  const qrRefresh = Number(form?.qrRefreshRate);
  if (![15, 30, 60].includes(qrRefresh)) {
    return { valid: false, error: 'Dynamic QR Expiration Rate must be 15, 30, or 60 seconds.' };
  }
  return {
    valid: true,
    sanitized: {
      minAttendanceThreshold: minThreshold,
      geoFenceRadius: geoRadius,
      qrRefreshRate: qrRefresh
    }
  };
};

export const validateScheduleSlotForm = (form) => {
  const time = String(form?.time || '').trim();
  if (time.length < 5 || !/\d/.test(time)) {
    return { valid: false, error: 'Please enter a valid Time Slot (e.g. 09:30 AM - 10:30 AM).' };
  }
  const subject = String(form?.subject || '').trim();
  if (!subject) {
    return { valid: false, error: 'Please select a Subject / Course.' };
  }
  return { valid: true, sanitized: { ...form, time, subject } };
};

export const validateAssignmentForm = (form) => {
  const title = String(form?.title || '').trim();
  if (title.length < 4 || title.replace(/[^A-Za-z]/g, '').length < 3) {
    return { valid: false, error: 'Assignment Title must be at least 4 characters and contain letters.' };
  }
  if (!String(form?.dueDate || '').trim()) {
    return { valid: false, error: 'Please select a valid Due Date.' };
  }
  const points = Number(form?.points);
  if (Number.isNaN(points) || points < 1 || points > 200) {
    return { valid: false, error: 'Assignment Points must be between 1 and 200.' };
  }
  return { valid: true, sanitized: { ...form, title, points } };
};

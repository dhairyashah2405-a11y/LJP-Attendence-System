/**
 * Pure client-side A4 PDF generator for the GTU Examination Hall Ticket.
 * Renders a high-resolution (1240x1754) Admit Card canvas, exports as JPEG,
 * and packages it inside a valid PDF 1.4 binary so students can download
 * a real .pdf file directly on desktop and mobile browsers without print-dialog issues.
 */

const PDF_PAGE_WIDTH_PT = 595.28; // A4 width in points
const PDF_PAGE_HEIGHT_PT = 841.89; // A4 height in points
const CANVAS_WIDTH = 1240;
const CANVAS_HEIGHT = 1754;

/**
 * Packages raw JPEG bytes into a single-page A4 PDF 1.4 binary Uint8Array.
 */
export const buildSingleImagePdfBytes = (
  jpegBytes,
  imageWidth = CANVAS_WIDTH,
  imageHeight = CANVAS_HEIGHT
) => {
  const encoder = new TextEncoder();
  const contentStreamStr = `q\n${PDF_PAGE_WIDTH_PT.toFixed(2)} 0 0 ${PDF_PAGE_HEIGHT_PT.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStreamStr);

  const chunks = [];
  const offsets = [];
  let currentLength = 0;

  const pushBytes = (bytes) => {
    chunks.push(bytes);
    currentLength += bytes.length;
  };

  const pushStr = (str) => {
    pushBytes(encoder.encode(str));
  };

  // PDF 1.4 Header + binary marker bytes
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Object 1: Catalog
  offsets[1] = currentLength;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages
  offsets[2] = currentLength;
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // Object 3: Page
  offsets[3] = currentLength;
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 ${PDF_PAGE_WIDTH_PT.toFixed(2)} ${PDF_PAGE_HEIGHT_PT.toFixed(2)}] /Contents 5 0 R >>\nendobj\n`
  );

  // Object 4: Embedded JPEG Image XObject
  offsets[4] = currentLength;
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // Object 5: Page Content Stream
  offsets[5] = currentLength;
  pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('endstream\nendobj\n');

  // Cross-reference table
  const xrefStart = currentLength;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    const padded = String(offsets[i]).padStart(10, '0');
    pushStr(`${padded} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  );

  const output = new Uint8Array(currentLength);
  let pos = 0;
  for (const chunk of chunks) {
    output.set(chunk, pos);
    pos += chunk.length;
  }
  return output;
};

const base64DataUrlToBytes = (dataUrl) => {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const loadTaintSafeImage = (src) =>
  new Promise((resolve) => {
    if (!src || typeof src !== 'string') {
      resolve(null);
      return;
    }

    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };

    const timeout = setTimeout(() => finish(null), 2500);

    img.onload = () => {
      clearTimeout(timeout);
      try {
        // Verify drawing onto a 1x1 canvas will not taint JPEG export
        const probe = document.createElement('canvas');
        probe.width = 1;
        probe.height = 1;
        const pCtx = probe.getContext('2d');
        pCtx.drawImage(img, 0, 0, 1, 1);
        probe.toDataURL('image/jpeg');
        finish(img);
      } catch {
        finish(null);
      }
    };

    img.onerror = () => {
      clearTimeout(timeout);
      finish(null);
    };

    img.src = src;
  });

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

const truncateText = (ctx, text, maxWidth) => {
  const str = String(text || '');
  if (ctx.measureText(str).width <= maxWidth) return str;
  let clipped = str;
  while (clipped.length > 3 && ctx.measureText(`${clipped}...`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}...`;
};

const DEFAULT_SUBJECTS = [
  { code: '3150703', name: 'Analysis & Design of Algorithms (ADA)', date: '15 Dec 2026', time: '10:30 AM' },
  { code: '3150710', name: 'Computer Networks (CN)', date: '18 Dec 2026', time: '10:30 AM' },
  { code: '3150711', name: 'Software Engineering (SE)', date: '21 Dec 2026', time: '10:30 AM' },
  { code: '3150713', name: 'Web Programming (WP)', date: '24 Dec 2026', time: '10:30 AM' }
];

export const renderHallTicketCanvas = async (student, subjects = []) => {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');

  // 1. White A4 page + institutional double border
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, CANVAS_WIDTH - 96, CANVAS_HEIGHT - 96);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 62, CANVAS_WIDTH - 124, CANVAS_HEIGHT - 124);

  const centerX = CANVAS_WIDTH / 2;

  // 2. University Letterhead
  ctx.textAlign = 'center';
  ctx.fillStyle = '#020617';
  ctx.font = '800 34px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText('GUJARAT TECHNOLOGICAL UNIVERSITY (GTU)', centerX, 138);

  ctx.fillStyle = '#334155';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText('LJ Polytechnic (Institute Code: 634), Ahmedabad', centerX, 178);

  drawRoundedRect(ctx, centerX - 270, 200, 540, 44, 10);
  ctx.fillStyle = '#f1f5f9';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('EXAMINATION HALL TICKET • WINTER 2026 TERM', centerX, 229);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(92, 272);
  ctx.lineTo(CANVAS_WIDTH - 92, 272);
  ctx.stroke();

  // 3. Candidate Particulars Card
  const cardX = 92;
  const cardY = 308;
  const cardW = CANVAS_WIDTH - 184;
  const cardH = 310;

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Candidate Avatar Photo Frame
  const photoX = cardX + 32;
  const photoY = cardY + 34;
  const photoW = 176;
  const photoH = 212;

  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 16);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();

  const safeImg = await loadTaintSafeImage(student?.avatar);
  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 16);
  ctx.clip();
  if (safeImg) {
    const imgRatio = safeImg.width / safeImg.height;
    const boxRatio = photoW / photoH;
    let drawW = photoW;
    let drawH = photoH;
    let drawX = photoX;
    let drawY = photoY;
    if (imgRatio > boxRatio) {
      drawW = photoH * imgRatio;
      drawX = photoX - (drawW - photoW) / 2;
    } else {
      drawH = photoW / imgRatio;
      drawY = photoY - (drawH - photoH) / 2;
    }
    ctx.drawImage(safeImg, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(photoX, photoY, photoW, photoH);
    const initials = String(student?.name || 'ST')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(initials || 'ST', photoX + photoW / 2, photoY + photoH / 2 + 18);
  }
  ctx.restore();

  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 16);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = '700 16px ui-monospace, monospace';
  ctx.fillText('GTU VERIFIED', photoX + photoW / 2, photoY + photoH + 28);

  // Student Text Particulars
  const infoX = photoX + photoW + 38;
  ctx.textAlign = 'left';

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('CANDIDATE NAME', infoX, cardY + 56);
  ctx.fillStyle = '#020617';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, student?.name || 'Student Name', 450), infoX, cardY + 90);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('ENROLLMENT NO', infoX, cardY + 138);
  ctx.fillText('ROLL NUMBER', infoX + 240, cardY + 138);

  ctx.fillStyle = '#1e293b';
  ctx.font = '700 22px ui-monospace, monospace';
  ctx.fillText(String(student?.enrollmentNo || '210410116042'), infoX, cardY + 170);
  ctx.fillText(String(student?.rollNo || '21IT042'), infoX + 240, cardY + 170);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('BRANCH / SEMESTER', infoX, cardY + 220);
  ctx.fillText('EXAM CENTER', infoX + 240, cardY + 220);

  ctx.fillStyle = '#0f172a';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(
    truncateText(ctx, `${student?.department || 'Information Technology'} (Sem 5)`, 225),
    infoX,
    cardY + 252
  );
  ctx.fillText('LJ Campus, Block A', infoX + 240, cardY + 252);

  // Divider & Right Clearance Stamp
  const stampDividerX = cardX + cardW - 260;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(stampDividerX, cardY + 28);
  ctx.lineTo(stampDividerX, cardY + cardH - 28);
  ctx.stroke();

  const attendancePct = Number(student?.attendanceRate ?? 0);
  const isEligible = attendancePct >= 75.0;
  const badgeX = stampDividerX + 24;
  const badgeW = 212;
  const badgeY = cardY + 46;
  const badgeH = 122;

  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 16);
  ctx.fillStyle = isEligible ? '#ecfdf5' : '#fff1f2';
  ctx.fill();
  ctx.strokeStyle = isEligible ? '#6ee7b7' : '#fda4af';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  const badgeCenterX = badgeX + badgeW / 2;
  ctx.fillStyle = isEligible ? '#059669' : '#e11d48';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillText(isEligible ? '✓' : '!', badgeCenterX, badgeY + 44);

  ctx.fillStyle = isEligible ? '#065f46' : '#9f1239';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(isEligible ? 'ADMITTED FOR' : 'PROVISIONAL', badgeCenterX, badgeY + 78);
  ctx.fillText(isEligible ? 'EXAM' : 'HOLD', badgeCenterX, badgeY + 104);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 16px ui-monospace, monospace';
  ctx.fillText('Attendance Ratio', badgeCenterX, cardY + 218);

  ctx.fillStyle = isEligible ? '#047857' : '#be123c';
  ctx.font = '800 30px ui-monospace, monospace';
  ctx.fillText(`${attendancePct.toFixed(1)}%`, badgeCenterX, cardY + 258);

  // 4. Enrolled Course Schedule Table
  const tableX = 92;
  const tableY = 678;
  const tableW = CANVAS_WIDTH - 184;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('ENROLLED COURSE SCHEDULE & EXAM VERIFICATION', tableX, tableY - 20);

  const courseList = (Array.isArray(subjects) && subjects.length > 0 ? subjects : DEFAULT_SUBJECTS).slice(0, 8);
  const headerH = 58;
  const rowH = 68;
  const totalTableH = headerH + courseList.length * rowH;

  drawRoundedRect(ctx, tableX, tableY, tableW, totalTableH, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Table header background
  ctx.save();
  drawRoundedRect(ctx, tableX, tableY, tableW, totalTableH, 16);
  ctx.clip();
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(tableX, tableY, tableW, headerH);

  ctx.fillStyle = '#475569';
  ctx.font = '700 17px system-ui, sans-serif';
  const colCodeX = tableX + 24;
  const colNameX = tableX + 180;
  const colDateX = tableX + 610;
  const colTimeX = tableX + 785;
  const colStatusX = tableX + tableW - 110;

  ctx.textAlign = 'left';
  ctx.fillText('SUBJECT CODE', colCodeX, tableY + 36);
  ctx.fillText('SUBJECT NAME', colNameX, tableY + 36);
  ctx.fillText('DATE', colDateX, tableY + 36);
  ctx.fillText('TIME', colTimeX, tableY + 36);
  ctx.textAlign = 'center';
  ctx.fillText('STATUS', colStatusX, tableY + 36);

  courseList.forEach((sub, idx) => {
    const ry = tableY + headerH + idx * rowH;
    if (idx % 2 === 1) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(tableX, ry, tableW, rowH);
    }

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tableX, ry);
    ctx.lineTo(tableX + tableW, ry);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 19px ui-monospace, monospace';
    ctx.fillText(String(sub.code || `31507${idx + 1}`), colCodeX, ry + 41);

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(truncateText(ctx, sub.name || 'Course Subject', 405), colNameX, ry + 41);

    ctx.fillStyle = '#475569';
    ctx.font = '500 18px ui-monospace, monospace';
    ctx.fillText(String(sub.date || `Dec ${15 + idx * 3}, 2026`), colDateX, ry + 41);
    ctx.fillText(String(sub.time || '10:30 AM'), colTimeX, ry + 41);

    drawRoundedRect(ctx, colStatusX - 58, ry + 16, 116, 36, 8);
    ctx.fillStyle = '#dcfce7';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#166534';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText('✓ Cleared', colStatusX, ry + 40);
  });
  ctx.restore();

  // Re-stroke rounded table outer border cleanly
  drawRoundedRect(ctx, tableX, tableY, tableW, totalTableH, 16);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 5. General Examination Guidelines Strip
  const instY = Math.max(tableY + totalTableH + 46, 1290);
  drawRoundedRect(ctx, 92, instY, CANVAS_WIDTH - 184, 152, 16);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('IMPORTANT EXAMINATION INSTRUCTIONS:', 118, instY + 38);

  ctx.fillStyle = '#475569';
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillText('1. Candidates must report to the Examination Center 30 minutes prior to commencement.', 118, instY + 72);
  ctx.fillText('2. Carry this official Hall Ticket along with valid College Photo ID card to the exam hall.', 118, instY + 102);
  ctx.fillText('3. Mobile phones, smartwatches, and programmable devices are strictly prohibited.', 118, instY + 132);

  // 6. Barcode & Controller Signature Footer
  const footerY = 1545;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(92, footerY);
  ctx.lineTo(CANVAS_WIDTH - 92, footerY);
  ctx.stroke();

  // Vector Barcode bars
  const barWidths = [4, 2, 6, 3, 2, 5, 4, 2, 7, 3, 2, 4, 6, 2, 3, 5, 2, 6, 4, 2, 3, 5, 2, 6, 3, 4];
  let bx = 96;
  ctx.fillStyle = '#0f172a';
  barWidths.forEach((bw, idx) => {
    if (idx % 2 === 0) {
      ctx.fillRect(bx, footerY + 26, bw * 3, 44);
    }
    bx += bw * 4 + 4;
  });

  const cleanRoll = String(student?.rollNo || '21IT042').toUpperCase();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748b';
  ctx.font = '600 17px ui-monospace, monospace';
  ctx.fillText(`SEC-TOKEN: GTU-W26-${cleanRoll}-LJP-634`, 96, footerY + 96);

  // Signature block on right
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(CANVAS_WIDTH - 392, footerY + 56);
  ctx.lineTo(CANVAS_WIDTH - 96, footerY + 56);
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('Controller of Examinations', CANVAS_WIDTH - 96, footerY + 86);

  ctx.fillStyle = '#64748b';
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillText('Gujarat Technological University', CANVAS_WIDTH - 96, footerY + 114);

  return canvas;
};

/**
 * Generates and downloads the GTU Hall Ticket as a valid A4 PDF file.
 * Returns the saved filename.
 */
export const downloadHallTicketPdf = async ({ student, subjects = [] }) => {
  const canvas = await renderHallTicketCanvas(student, subjects);
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const jpegBytes = base64DataUrlToBytes(jpegDataUrl);
  const pdfBytes = buildSingleImagePdfBytes(jpegBytes, CANVAS_WIDTH, CANVAS_HEIGHT);

  const safeRoll = String(student?.rollNo || student?.name || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `GTU_Hall_Ticket_${safeRoll}.pdf`;

  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);

  return fileName;
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const sanitizeAvatarUrl = (src) => {
  if (typeof src !== 'string') return '';
  const trimmed = src.trim();
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
};

/**
 * Builds a clean, self-contained HTML5 A4 printable document for the GTU Hall Ticket
 * so browser Print Preview renders reliably without React modal/backdrop/overflow clipping.
 */
export const buildHallTicketPrintHtml = ({ student, subjects = [] }) => {
  const attendancePct = Number(student?.attendanceRate ?? 0);
  const isEligible = attendancePct >= 75.0;
  const cleanName = escapeHtml(student?.name || 'Student Name');
  const cleanEnroll = escapeHtml(student?.enrollmentNo || '210410116042');
  const cleanRoll = escapeHtml(student?.rollNo || '21IT042');
  const cleanDept = escapeHtml(student?.department || 'Information Technology');
  const safeAvatar = sanitizeAvatarUrl(student?.avatar);
  const initials = escapeHtml(
    String(student?.name || 'ST')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'ST'
  );

  const courseList = Array.isArray(subjects) && subjects.length > 0 ? subjects : DEFAULT_SUBJECTS;
  const rowsHtml = courseList
    .map((sub, i) => {
      const code = escapeHtml(sub?.code || `31507${i + 1}`);
      const name = escapeHtml(sub?.name || 'Course Subject');
      const date = escapeHtml(sub?.date || `Dec ${15 + i * 3}, 2026`);
      const time = escapeHtml(sub?.time || '10:30 AM');
      return `
        <tr>
          <td class="mono bold">${code}</td>
          <td class="bold">${name}</td>
          <td class="mono">${date}</td>
          <td class="mono">${time}</td>
          <td class="center"><span class="cleared-pill">&#10003; Cleared</span></td>
        </tr>`;
    })
    .join('');

  const avatarMarkup = safeAvatar
    ? `<img src="${escapeHtml(safeAvatar)}" alt="${cleanName}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div class="avatar-fallback" style="display:none;">${initials}</div>`
    : `<div class="avatar-fallback">${initials}</div>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>GTU Hall Ticket - ${cleanRoll}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { margin: 0; padding: 0; background: #ffffff; color: #0f172a; font-family: "Plus Jakarta Sans", system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
    .sheet { width: 100%; max-width: 780px; margin: 0 auto; padding: 24px 28px; border: 2px solid #0f172a; border-radius: 12px; background: #ffffff; }
    .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 18px; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 900; letter-spacing: 0.04em; color: #020617; text-transform: uppercase; }
    .header .sub { margin: 4px 0 8px; font-size: 12px; font-weight: 600; color: #334155; }
    .term-badge { display: inline-block; padding: 4px 12px; border-radius: 6px; background: #f1f5f9; border: 1px solid #cbd5e1; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 700; color: #1e293b; }
    .card { display: grid; grid-template-columns: 110px 1fr 165px; gap: 16px; padding: 16px; border-radius: 14px; background: #f8fafc; border: 1px solid #e2e8f0; margin-bottom: 20px; align-items: center; }
    .photo-col { text-align: center; }
    .photo-box { width: 96px; height: 114px; margin: 0 auto 5px; border-radius: 10px; overflow: hidden; border: 2px solid #cbd5e1; background: #e2e8f0; position: relative; }
    .photo-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .avatar-fallback { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: #1e293b; color: #f8fafc; font-weight: 800; font-size: 28px; }
    .verified-lbl { font-family: ui-monospace, monospace; font-size: 9px; font-weight: 700; color: #64748b; letter-spacing: 0.05em; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; }
    .info-full { grid-column: 1 / -1; }
    .lbl { display: block; font-size: 9px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 2px; letter-spacing: 0.04em; }
    .val { font-size: 12px; font-weight: 600; color: #0f172a; }
    .val.name { font-size: 15px; font-weight: 800; color: #020617; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .bold { font-weight: 700; }
    .stamp-col { border-left: 1px solid #e2e8f0; padding-left: 14px; text-align: center; }
    .stamp { padding: 10px 8px; border-radius: 10px; font-size: 11px; font-weight: 800; margin-bottom: 8px; border: 1.5px solid; }
    .stamp.ok { background: #ecfdf5; border-color: #6ee7b7; color: #065f46; }
    .stamp.hold { background: #fff1f2; border-color: #fda4af; color: #9f1239; }
    .ratio-lbl { font-family: ui-monospace, monospace; font-size: 10px; color: #64748b; display: block; }
    .ratio-val { font-family: ui-monospace, monospace; font-size: 16px; font-weight: 800; color: ${isEligible ? '#047857' : '#be123c'}; }
    .section-title { margin: 0 0 8px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #334155; }
    table { width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; margin-bottom: 18px; font-size: 11.5px; }
    thead th { background: #f1f5f9; color: #475569; font-size: 10px; font-weight: 700; text-transform: uppercase; text-align: left; padding: 9px 10px; border-bottom: 1px solid #cbd5e1; }
    thead th.center, td.center { text-align: center; }
    tbody td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #1e293b; }
    tbody tr:nth-child(even) { background: #f8fafc; }
    .cleared-pill { display: inline-block; padding: 2px 8px; border-radius: 4px; background: #dcfce7; color: #166534; font-size: 10px; font-weight: 700; }
    .instructions { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 14px; font-size: 10.5px; color: #475569; line-height: 1.5; margin-bottom: 18px; }
    .instructions strong { display: block; color: #1e293b; margin-bottom: 4px; font-size: 11px; }
    .footer { border-top: 1px solid #cbd5e1; padding-top: 12px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 11px; }
    .barcode { font-family: ui-monospace, monospace; font-weight: 800; font-size: 15px; letter-spacing: 2px; color: #0f172a; }
    .sec-token { font-family: ui-monospace, monospace; font-size: 10px; color: #64748b; margin-top: 3px; }
    .sig { text-align: right; }
    .sig-line { width: 150px; border-bottom: 1.5px solid #0f172a; margin: 0 0 4px auto; height: 20px; }
    .sig strong { font-size: 11px; color: #0f172a; display: block; }
    .sig span { font-size: 10px; color: #64748b; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <h1>GUJARAT TECHNOLOGICAL UNIVERSITY (GTU)</h1>
      <p class="sub">LJ Polytechnic (Institute Code: 634), Ahmedabad</p>
      <span class="term-badge">EXAMINATION HALL TICKET &bull; WINTER 2026 TERM</span>
    </div>

    <div class="card">
      <div class="photo-col">
        <div class="photo-box">${avatarMarkup}</div>
        <span class="verified-lbl">GTU VERIFIED</span>
      </div>
      <div class="info-grid">
        <div class="info-full">
          <span class="lbl">Candidate Name</span>
          <span class="val name">${cleanName}</span>
        </div>
        <div>
          <span class="lbl">Enrollment No</span>
          <span class="val mono bold">${cleanEnroll}</span>
        </div>
        <div>
          <span class="lbl">Roll Number</span>
          <span class="val mono bold">${cleanRoll}</span>
        </div>
        <div>
          <span class="lbl">Branch / Semester</span>
          <span class="val">${cleanDept} (Sem 5)</span>
        </div>
        <div>
          <span class="lbl">Exam Center</span>
          <span class="val">LJ Campus, Block A</span>
        </div>
      </div>
      <div class="stamp-col">
        <div class="stamp ${isEligible ? 'ok' : 'hold'}">
          ${isEligible ? '&#10003; ADMITTED FOR EXAM' : '! PROVISIONAL HOLD'}
        </div>
        <span class="ratio-lbl">Attendance Ratio</span>
        <span class="ratio-val">${attendancePct.toFixed(1)}%</span>
      </div>
    </div>

    <h4 class="section-title">Enrolled Course Schedule &amp; Exam Verification</h4>
    <table>
      <thead>
        <tr>
          <th>Subject Code</th>
          <th>Subject Name</th>
          <th>Date</th>
          <th>Time</th>
          <th class="center">Status</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="instructions">
      <strong>Important Examination Instructions</strong>
      1. Report to the Examination Center 30 minutes prior to the scheduled time.<br/>
      2. Carry this official Hall Ticket along with a valid College Photo ID card.<br/>
      3. Mobile phones, smartwatches, and electronic gadgets are strictly prohibited.
    </div>

    <div class="footer">
      <div>
        <div class="barcode">||| | ||||| || |||| |||| ||| |||| | |||</div>
        <div class="sec-token">SEC-TOKEN: GTU-W26-${cleanRoll}-LJP-634</div>
      </div>
      <div class="sig">
        <div class="sig-line"></div>
        <strong>Controller of Examinations</strong>
        <span>Gujarat Technological University</span>
      </div>
    </div>
  </div>
</body>
</html>`;
};

/**
 * Prints the GTU Hall Ticket using a dedicated hidden same-origin iframe so Chrome/Edge/Safari
 * always display the complete full-color admit card instead of a blank or clipped modal backdrop.
 */
export const printHallTicket = ({ student, subjects = [] }) => {
  if (typeof document === 'undefined') return;

  document.querySelectorAll('iframe[data-gtu-print-frame="true"]').forEach((el) => el.remove());

  const html = buildHallTicketPrintHtml({ student, subjects });

  const iframe = document.createElement('iframe');
  iframe.setAttribute('data-gtu-print-frame', 'true');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '1px';
  iframe.style.height = '1px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  let triggered = false;
  const triggerIframePrint = () => {
    if (triggered) return;
    triggered = true;
    try {
      const win = iframe.contentWindow;
      if (!win) {
        window.print();
        setTimeout(cleanup, 60000);
        return;
      }
      win.onafterprint = cleanup;
      win.focus();
      win.print();
      setTimeout(cleanup, 60000);
    } catch {
      window.print();
      setTimeout(cleanup, 60000);
    }
  };

  iframe.onload = () => {
    setTimeout(triggerIframePrint, 120);
  };

  const doc = iframe.contentWindow?.document || iframe.contentDocument;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
  } else {
    iframe.srcdoc = html;
  }

  setTimeout(triggerIframePrint, 450);
};

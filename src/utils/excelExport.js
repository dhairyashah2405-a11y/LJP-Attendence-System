/**
 * Generates and downloads a true Microsoft Excel (.xlsx OOXML) workbook
 * directly in the browser with zero external dependencies.
 * Opens cleanly in Microsoft Excel, LibreOffice Calc, Google Sheets, and Mobile Excel.
 */

const textEncoder = new TextEncoder();

// Standard IEEE 802.3 CRC-32 lookup table
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

const crc32 = (bytes) => {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const createZipBytes = (entries) => {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = textEncoder.encode(entry.name);
    const dataBytes =
      typeof entry.content === 'string'
        ? textEncoder.encode(entry.content)
        : entry.content;
    const checksum = crc32(dataBytes);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE (uncompressed)
    lv.setUint16(10, 0x0000, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0x0000, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralDirSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralDirSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralDirSize + eocd.length;
  const result = new Uint8Array(totalLength);
  let pos = 0;
  for (const part of localParts) {
    result.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    result.set(part, pos);
    pos += part.length;
  }
  result.set(eocd, pos);
  return result;
};

const sanitizeCellText = (value) => {
  const raw = String(value ?? '');
  // Neutralize Excel formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return safe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
};

const toColumnLetter = (colIndex) => {
  let n = colIndex + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
};

const inlineCell = (colIndex, rowNum, value, styleId = 0) => {
  const ref = `${toColumnLetter(colIndex)}${rowNum}`;
  return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t>${sanitizeCellText(value)}</t></is></c>`;
};

const numberCell = (colIndex, rowNum, numValue, styleId = 0) => {
  const ref = `${toColumnLetter(colIndex)}${rowNum}`;
  return `<c r="${ref}" s="${styleId}"><v>${Number(numValue) || 0}</v></c>`;
};

const getStatusStyleIndex = (status) => {
  switch (String(status || '').toUpperCase()) {
    case 'PRESENT':
      return 5; // Green
    case 'ABSENT':
      return 6; // Red
    case 'LATE':
      return 7; // Amber
    case 'EXCUSED':
      return 8; // Blue
    default:
      return 4;
  }
};

export const buildAttendanceXlsxParts = ({
  roster = [],
  subjectName = 'Class Attendance',
  subjectCode = '',
  sessionType = 'Lecture',
  sessionDate = new Date().toISOString().split('T')[0],
  facultyName = 'Faculty'
}) => {
  const safeRoster = Array.isArray(roster) ? roster : [];
  const presentCount = safeRoster.filter((s) => s.status === 'PRESENT').length;
  const absentCount = safeRoster.filter((s) => s.status === 'ABSENT').length;
  const lateCount = safeRoster.filter((s) => s.status === 'LATE').length;
  const excusedCount = safeRoster.filter((s) => s.status === 'EXCUSED').length;
  const totalCount = safeRoster.length;
  const sessionRate =
    totalCount > 0 ? (((presentCount + lateCount) / totalCount) * 100).toFixed(1) : '0.0';

  const sheetRows = [];

  // Row 1: Title banner
  sheetRows.push(
    `<row r="1" ht="26" customHeight="1">${inlineCell(0, 1, 'LJ Polytechnic, Ahmedabad — Class Attendance Register', 1)}</row>`
  );

  // Row 2: Subject & Date metadata
  sheetRows.push(
    `<row r="2" ht="20" customHeight="1">${inlineCell(0, 2, 'Subject', 2)}${inlineCell(1, 2, `${subjectName}${subjectCode ? ` (${subjectCode})` : ''}`, 4)}${inlineCell(4, 2, 'Date & Type', 2)}${inlineCell(5, 2, `${sessionDate} • ${sessionType}`, 4)}</row>`
  );

  // Row 3: Faculty & Summary metadata
  sheetRows.push(
    `<row r="3" ht="20" customHeight="1">${inlineCell(0, 3, 'Faculty', 2)}${inlineCell(1, 3, facultyName, 4)}${inlineCell(4, 3, 'Summary', 2)}${inlineCell(5, 3, `Present: ${presentCount} | Absent: ${absentCount} | Late: ${lateCount} | Excused: ${excusedCount} | Rate: ${sessionRate}%`, 4)}</row>`
  );

  // Row 4: Blank spacer
  sheetRows.push(`<row r="4" ht="10" customHeight="1"/>`);

  // Row 5: Table headers
  const headers = [
    'Sr. No.',
    'Roll No',
    'Enrollment No',
    'Student Name',
    'Gmail Address',
    'Avg Attendance (%)',
    'Session Status',
    'Exam Eligibility'
  ];
  sheetRows.push(
    `<row r="5" ht="24" customHeight="1">${headers.map((h, idx) => inlineCell(idx, 5, h, 3)).join('')}</row>`
  );

  // Data rows starting at Row 6
  safeRoster.forEach((student, idx) => {
    const r = idx + 6;
    const rate = Number(student.attendanceRate) || 0;
    const status = String(student.status || 'PRESENT').toUpperCase();
    const eligibility = rate >= 75 ? 'ELIGIBLE' : 'DEFICIT (<75%)';
    const statusStyle = getStatusStyleIndex(status);
    const eligStyle = rate >= 75 ? 5 : 6;

    sheetRows.push(
      `<row r="${r}" ht="20" customHeight="1">` +
        numberCell(0, r, idx + 1, 9) +
        inlineCell(1, r, student.rollNo || '', 9) +
        inlineCell(2, r, student.enrollmentNo || '', 9) +
        inlineCell(3, r, (student.name || '').replace(' (You)', ''), 4) +
        inlineCell(4, r, student.email || '', 4) +
        inlineCell(5, r, `${rate}%`, 9) +
        inlineCell(6, r, status, statusStyle) +
        inlineCell(7, r, eligibility, eligStyle) +
      `</row>`
    );
  });

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Attendance Sheet" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  // Styles: 0=default, 1=Title, 2=MetaLabel, 3=Header, 4=CellLeft, 5=Present, 6=Absent, 7=Late, 8=Excused, 9=CellCenter
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="7">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF065F46"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF9F1239"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF92400E"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF1E40AF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="9">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E1B4B"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF312E81"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD1FAE5"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFE4E6"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDBEAFE"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left/><right/><top/><bottom style="thin"><color rgb="FFE2E8F0"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="10">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="left"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="left"/></xf>
    <xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="left"/></xf>
    <xf numFmtId="0" fontId="3" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf>
  </cellXfs>
</styleSheet>`;

  const worksheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="9" customWidth="1"/>
    <col min="2" max="2" width="13" customWidth="1"/>
    <col min="3" max="3" width="17" customWidth="1"/>
    <col min="4" max="4" width="24" customWidth="1"/>
    <col min="5" max="5" width="28" customWidth="1"/>
    <col min="6" max="6" width="18" customWidth="1"/>
    <col min="7" max="7" width="16" customWidth="1"/>
    <col min="8" max="8" width="18" customWidth="1"/>
  </cols>
  <sheetData>
    ${sheetRows.join('\n    ')}
  </sheetData>
  <mergeCells count="5">
    <mergeCell ref="A1:H1"/>
    <mergeCell ref="B2:D2"/>
    <mergeCell ref="F2:H2"/>
    <mergeCell ref="B3:D3"/>
    <mergeCell ref="F3:H3"/>
  </mergeCells>
</worksheet>`;

  return [
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: rootRelsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/styles.xml', content: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', content: worksheetXml }
  ];
};

export const buildAttendanceXlsxBytes = (options) => {
  const parts = buildAttendanceXlsxParts(options);
  return createZipBytes(parts);
};

export const downloadAttendanceExcel = ({
  roster = [],
  subjectName = 'Class Attendance',
  subjectCode = '',
  subjectShortName = 'Sheet',
  sessionType = 'Lecture',
  sessionDate = new Date().toISOString().split('T')[0],
  facultyName = 'Faculty',
  fileName = null
}) => {
  const xlsxBytes = buildAttendanceXlsxBytes({
    roster,
    subjectName,
    subjectCode,
    sessionType,
    sessionDate,
    facultyName
  });

  const safeShort = String(subjectShortName || 'Sheet').replace(/[^a-zA-Z0-9_-]/g, '_');
  const resolvedName = fileName || `LJP_Attendance_${safeShort}_${sessionDate}.xlsx`;

  const blob = new Blob([xlsxBytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', resolvedName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  return resolvedName;
};

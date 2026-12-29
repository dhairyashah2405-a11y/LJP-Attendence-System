const GMAIL_TYPO_DOMAINS = new Map([
  ['gmial.com', 'gmail.com'],
  ['gmai.com', 'gmail.com'],
  ['gamil.com', 'gmail.com'],
  ['gmaill.com', 'gmail.com'],
  ['gmai1.com', 'gmail.com'],
  ['gnail.com', 'gmail.com'],
  ['gmail.co', 'gmail.com'],
  ['gmail.cm', 'gmail.com'],
  ['gmail.con', 'gmail.com'],
  ['gmail.om', 'gmail.com'],
  ['gmail.in', 'gmail.com'],
  ['googlemail.co', 'googlemail.com'],
]);

const VALID_GOOGLE_DOMAINS = new Set(['gmail.com', 'googlemail.com']);

/**
 * Validates that an email is a properly formatted Google Account (@gmail.com / @googlemail.com).
 * Checks syntax, Gmail local-part rules, and common typo/spoofed domains.
 */
export function validateGoogleAccountEmail(rawEmail) {
  const email = String(rawEmail || '').trim().toLowerCase();

  if (!email) {
    return { valid: false, code: 'EMPTY', message: '' };
  }

  if (/\s/.test(email)) {
    return {
      valid: false,
      code: 'WHITESPACE',
      message: 'Email address cannot contain spaces.',
    };
  }

  const atParts = email.split('@');
  if (atParts.length !== 2 || !atParts[0] || !atParts[1]) {
    return {
      valid: false,
      code: 'INVALID_SYNTAX',
      message: 'Enter a valid Google email address (e.g. name@gmail.com).',
    };
  }

  const [localPart, domain] = atParts;

  if (GMAIL_TYPO_DOMAINS.has(domain)) {
    const suggestion = GMAIL_TYPO_DOMAINS.get(domain);
    return {
      valid: false,
      code: 'TYPO_DOMAIN',
      message: `Did you mean ${localPart}@${suggestion}? "${domain}" is not a valid Google domain.`,
    };
  }

  if (!VALID_GOOGLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      code: 'NOT_GOOGLE_DOMAIN',
      message: 'Please use a valid Google Account email ending in @gmail.com.',
    };
  }

  if (localPart.startsWith('.') || localPart.endsWith('.') || localPart.includes('..')) {
    return {
      valid: false,
      code: 'INVALID_LOCAL_PART',
      message: 'Google email username cannot start/end with a dot or have consecutive dots (..).',
    };
  }

  const baseLocal = localPart.split('+')[0];
  if (baseLocal.length < 3 || !/^[a-z0-9.+]+$/.test(localPart)) {
    return {
      valid: false,
      code: 'INVALID_CHARACTERS',
      message: 'Use only letters (a-z), numbers (0-9), and dots (.) with at least 3 characters before @gmail.com.',
    };
  }

  return {
    valid: true,
    email,
    message: 'Valid Google Account (@gmail.com)',
  };
}

/**
 * Validates that a user's Full Legal Name is a proper name (First & Last name, letters only, no digits/gibberish).
 */
export function validateProperName(rawName) {
  const normalized = String(rawName || '').trim().replace(/\s+/g, ' ');

  if (!normalized) {
    return { valid: false, message: 'Full legal name is required.' };
  }

  if (/\d/.test(normalized)) {
    return { valid: false, message: 'The name is not legal: numbers are not allowed in a name.' };
  }

  if (!/^[A-Za-z][A-Za-z\s.'-]*[A-Za-z.]$/.test(normalized)) {
    return { valid: false, message: 'Use only letters, spaces, apostrophes, or hyphens.' };
  }

  if (/(\.\.|--|'')/.test(normalized) || /([a-zA-Z])\1\1/i.test(normalized)) {
    return { valid: false, message: 'Enter a real proper name (no repeated characters).' };
  }

  const words = normalized.split(' ').filter(Boolean);
  if (words.length < 2 || words.some((w) => w.replace(/[^A-Za-z]/g, '').length < 2)) {
    return { valid: false, message: 'Enter your proper full name (First & Last name, e.g. Shah Dhairya).' };
  }

  return { valid: true, name: normalized, message: 'Valid Full Name' };
}

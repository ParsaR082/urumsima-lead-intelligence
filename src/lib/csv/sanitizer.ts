/**
 * Escapes a cell value for CSV output and prevents formula injection attacks (RFC 4180 + OWASP).
 * If a value starts with =, +, -, @, \t, or \r, prefix with a single quote.
 */
export function sanitizeCsvCell(value: any): string {
  if (value === null || value === undefined) return "";
  let str = String(value);

  // Formula injection defense: prevent Excel/Calc execution
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  // If contains delimiter, quote, or newline, escape and quote
  if (/[",\n\r]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}


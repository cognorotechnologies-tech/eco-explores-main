/**
 * Client-side validation utilities for form inputs.
 */

/**
 * Validates an email address format.
 *
 * Rules:
 * - Must have a local-part and domain separated by @
 * - Domain must contain at least one dot
 * - TLD (part after last dot) must be at least 2 characters
 * - Local part must be non-empty
 *
 * @param email - The email string to validate
 * @returns true if the email format is valid, false otherwise
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;

  const trimmed = email.trim();
  if (trimmed.length === 0) return false;

  // Must contain exactly one @
  const atIndex = trimmed.indexOf('@');
  if (atIndex === -1) return false;
  if (trimmed.indexOf('@', atIndex + 1) !== -1) return false;

  const localPart = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);

  // Local part must be non-empty
  if (localPart.length === 0) return false;

  // Domain must be non-empty
  if (domain.length === 0) return false;

  // Domain must contain at least one dot
  const lastDotIndex = domain.lastIndexOf('.');
  if (lastDotIndex === -1) return false;

  // Dot cannot be first or last character in domain
  if (lastDotIndex === 0 || lastDotIndex === domain.length - 1) return false;

  // TLD must be at least 2 characters
  const tld = domain.slice(lastDotIndex + 1);
  if (tld.length < 2) return false;

  // TLD must be alphabetic
  if (!/^[a-zA-Z]+$/.test(tld)) return false;

  return true;
}

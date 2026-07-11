/**
 * Normalize and validate optional referral codes.
 * Allows letters, numbers, hyphens, underscores; max 64 chars; preserves case.
 */
export function normalizeReferralCode(input: unknown): string | null {
  if (input == null || input === '') {
    return null;
  }

  const trimmed = String(input).trim();
  if (!trimmed) {
    return null;
  }

  const sanitized = trimmed.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!sanitized) {
    return null;
  }

  return sanitized.slice(0, 64);
}

const GHANA_COUNTRY_CODE = '233';

/**
 * Converts a Ghanaian phone number into the E.164 format Supabase expects.
 * Accepts local (`024 123 4567`) and international (`+233241234567`) input.
 */
export function normalizePhone(input: string): string | null {
  const compact = input.replace(/[\s().-]/g, '');

  if (/^\+233\d{9}$/.test(compact)) return compact;
  if (/^233\d{9}$/.test(compact)) return `+${compact}`;
  if (/^0\d{9}$/.test(compact)) return `+${GHANA_COUNTRY_CODE}${compact.slice(1)}`;

  return null;
}

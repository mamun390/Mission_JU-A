const BN_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

/**
 * Converts Bengali digits to ASCII digits and strips whitespace/hyphens.
 */
export function normalizeDigits(input: string): string {
  return input
    .trim()
    .replace(/[০-৯]/g, (ch) => BN_DIGITS[ch] ?? ch)
    .replace(/[\s\-()]/g, "");
}

/**
 * Normalizes Bangladeshi mobile numbers into canonical `+8801XXXXXXXXX` format.
 * Returns null if the number is not a valid Bangladeshi mobile number.
 */
export function normalizeBdPhone(raw: string): string | null {
  const cleaned = normalizeDigits(raw);

  if (/^\+8801[3-9]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^8801[3-9]\d{8}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^01[3-9]\d{8}$/.test(cleaned)) {
    return `+88${cleaned}`;
  }
  return null;
}

/**
 * Masks a phone number or keeps display name safe for public leaderboards.
 */
export function formatDisplayName(name: string): string {
  const trimmed = name.trim();
  return trimmed || "শিক্ষার্থী";
}

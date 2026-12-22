import {
  type CountryCode,
  getCountries,
  getCountryCallingCode,
  isSupportedCountry,
  parsePhoneNumberFromString,
} from 'libphonenumber-js/max';

export interface CountryOption {
  code: string;
  callingCode: string;
}

export function listCountries(): CountryOption[] {
  return getCountries().map((code) => ({
    code,
    callingCode: `+${getCountryCallingCode(code)}`,
  }));
}

/**
 * Spec 001 R3. Returns the number in E.164 format, or null when it has anything
 * other than digits and a leading "+", or breaks the selected country's rules.
 */
export function toE164(phoneNumber: string, country: string): string | null {
  if (!/^\+?\d+$/.test(phoneNumber) || !isSupportedCountry(country)) return null;
  const parsed = parsePhoneNumberFromString(phoneNumber, country as CountryCode);
  return parsed?.isValid() && parsed.country === country ? parsed.number : null;
}

// Masks personal contact details in fetched text before it reaches a model or the
// archive. Procurement pages name officers with e-mail and phone; the brief forbids
// using them, so they never leave the fetch step.
//
// Phones are matched only with a "+" country code or after a phone label, so dates,
// amounts and reference numbers stay intact. Names are not detected.

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu;
const INTERNATIONAL_PHONE =
  /\+\d{1,3}[\s.-]?(?:\(?\d{1,4}\)?[\s.-]?){2,5}\d{2,4}/g;
const LABELLED_PHONE =
  /\b(puh(?:elin)?|tel(?:efon)?|tfn|phone|gsm|mob(?:ile|il)?|matkapuhelin|handy)\.?:?\s*[\d()][\d\s().-]{5,}\d/giu;

export const REDACTED_EMAIL = '[email]';
export const REDACTED_PHONE = '[phone]';

export function redactContacts(text: string): string {
  return text
    .replace(EMAIL, REDACTED_EMAIL)
    .replace(
      LABELLED_PHONE,
      (_match, label: string) => `${label} ${REDACTED_PHONE}`,
    )
    .replace(INTERNATIONAL_PHONE, REDACTED_PHONE);
}

// Optional Nepal contact numbers. Store the domestic form for searching.
export function domesticPhone(value: string) {
  const raw = value.trim();
  if (!raw) return "";
  if (!/^(?:[+]977[ -]?)?[0-9]+(?:[ -][0-9]+)*$/.test(raw)) return null;
  const clean = raw.replace(/[ -]/g, "");
  const international = clean.startsWith("+977");
  const digits = international ? clean.slice(4) : clean;
  if (/^9[678][0-9]{8}$/.test(digits)) return digits;
  const fixed = international ? "0" + digits : digits;
  return /^0(?:1[456][0-9]{6}|[2-9][0-9][456][0-9]{5})$/.test(fixed)
    ? fixed
    : null;
}
export const phoneHint = "Enter a Nepal mobile or landline with area code";
export const validPan = (value: string) =>
  !value.trim() || /^[0-9]{9}$/.test(value.trim());
export function percentageAmount(subtotal: number, basisPoints: number) {
  return Math.round((subtotal * basisPoints) / 10000);
}

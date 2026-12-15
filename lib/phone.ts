/** 0712 345 678 / 254712345678 / +254712345678 -> +254712345678, or null if invalid. */
export function normalizeKePhone(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(d)) return "+254" + d.slice(1);
  if (/^254[17]\d{8}$/.test(d)) return "+" + d;
  if (/^[17]\d{8}$/.test(d)) return "+254" + d;
  return null;
}

/** +254712345678 -> 0712 345 678 (how people write numbers locally). */
export function displayPhone(e164: string): string {
  const local = "0" + e164.replace(/^\+254/, "");
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

export function whatsappLink(e164: string, message: string): string {
  return `https://wa.me/${e164.replace(/^\+/, "")}?text=${encodeURIComponent(message)}`;
}

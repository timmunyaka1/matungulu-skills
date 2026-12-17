/** 14000 -> "KSh 14,000" (same output on server and phone). */
export function ksh(n: number): string {
  return "KSh " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

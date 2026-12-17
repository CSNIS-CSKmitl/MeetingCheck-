const THAI_MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

const THAI_MONTHS_SHORT = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

const THAI_DAYS = [
  "อาทิตย์",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
];

export function formatThaiDateFull(yyyyMmDd: string): string {
  if (!yyyyMmDd) return "";
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  if (!y || !m || !d) return yyyyMmDd;
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  const dayName = THAI_DAYS[dateObj.getUTCDay()];
  const monthName = THAI_MONTHS[m - 1];
  const beYear = y + 543;
  return `วัน${dayName}ที่ ${d} ${monthName} ${beYear}`;
}

export function formatThaiDateShort(yyyyMmDd: string): string {
  if (!yyyyMmDd) return "";
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  if (!y || !m || !d) return yyyyMmDd;
  const monthShort = THAI_MONTHS_SHORT[m - 1];
  const beYearShort = String(y + 543).slice(-2);
  return `${d} ${monthShort} ${beYearShort}`;
}

export function formatThaiMonthYear(year: number, monthIndex0: number): string {
  return `${THAI_MONTHS[monthIndex0]} ${year + 543}`;
}

export function getTodayBangkok(): string {
  const bangkok = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return bangkok.toISOString().slice(0, 10);
}

export function formatTimeFromIso(iso: string | null | undefined): string {
  if (!iso) return "-";
  if (iso.length >= 16 && iso.includes("T")) {
    return `${iso.slice(11, 16)} น.`;
  }
  return iso;
}

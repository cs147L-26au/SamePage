/**
 * Helpers for the weekly availability grid.
 *
 * The day is split into 30 half-hour slots from 7:00 AM to 10:00 PM, matching
 * the three columns of time blocks in the Figma "Monday" screen
 * (7:00–11:30, 12:00–4:30, 5:00–9:30).
 */
import type { Availability, DayIndex } from "./types";

export const FIRST_HOUR = 7;
export const SLOT_COUNT = 30;
export const DAYS: { index: DayIndex; short: string; long: string; letter: string }[] = [
  { index: 0, short: "Mon", long: "Monday", letter: "M" },
  { index: 1, short: "Tue", long: "Tuesday", letter: "Tu" },
  { index: 2, short: "Wed", long: "Wednesday", letter: "W" },
  { index: 3, short: "Thu", long: "Thursday", letter: "Th" },
  { index: 4, short: "Fri", long: "Friday", letter: "F" },
  { index: 5, short: "Sat", long: "Saturday", letter: "S" },
  { index: 6, short: "Sun", long: "Sunday", letter: "Su" },
];

/** Minutes after midnight for a slot index. */
export function slotStartMinutes(slot: number): number {
  return FIRST_HOUR * 60 + slot * 30;
}

/** "7:00", "12:30", ... (no AM/PM). */
export function formatClock(minutes: number): string {
  const h24 = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, "0")}`;
}

export function meridiem(minutes: number): "AM" | "PM" {
  return Math.floor(minutes / 60) % 24 < 12 ? "AM" : "PM";
}

/** "7:00 AM" */
export function formatTime(minutes: number): string {
  return `${formatClock(minutes)} ${meridiem(minutes)}`;
}

/** Spoken label for screen readers, e.g. "7:30 AM to 8:00 AM". */
export function slotA11yLabel(slot: number, blockMinutes: 30 | 60): string {
  const start = slotStartMinutes(slot);
  return `${formatTime(start)} to ${formatTime(start + blockMinutes)}`;
}

/** Collapse sorted slot indices into [start, endExclusive] runs. */
export function slotRuns(slots: number[]): [number, number][] {
  const sorted = [...new Set(slots)].sort((a, b) => a - b);
  const runs: [number, number][] = [];
  for (const s of sorted) {
    const last = runs[runs.length - 1];
    if (last && last[1] === s) last[1] = s + 1;
    else runs.push([s, s + 1]);
  }
  return runs;
}

/** "7:00–9:00 AM" or "11:00 AM–1:00 PM" */
export function formatRun([start, end]: [number, number]): string {
  const a = slotStartMinutes(start);
  const b = slotStartMinutes(end);
  if (meridiem(a) === meridiem(b)) return `${formatClock(a)}–${formatClock(b)} ${meridiem(b)}`;
  return `${formatTime(a)}–${formatTime(b)}`;
}

/** One line per day that has free time, e.g. { day: "Mon", ranges: "7:00–9:00 AM, 5:00–5:30 PM" }. */
export function summarizeAvailability(av: Availability | null): { day: string; ranges: string }[] {
  if (!av) return [];
  return DAYS.filter((d) => (av.slots[d.index] ?? []).length > 0).map((d) => ({
    day: d.short,
    ranges: slotRuns(av.slots[d.index]).map(formatRun).join(", "),
  }));
}

/** Plain-text version saved with a buddy request. */
export function availabilitySummaryText(av: Availability | null): string {
  return summarizeAvailability(av)
    .map((r) => `${r.day} ${r.ranges}`)
    .join("; ");
}

export function totalFreeMinutes(av: Availability | null): number {
  if (!av) return 0;
  return DAYS.reduce((sum, d) => sum + (av.slots[d.index]?.length ?? 0) * 30, 0);
}

/** Monday of the current week as "YYYY-MM-DD" in local time. */
export function currentWeekStart(now = new Date()): string {
  const d = new Date(now);
  const day = (d.getDay() + 6) % 7; // 0 = Monday
  d.setDate(d.getDate() - day);
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, "0");
  const dd = d.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

/** Today's day index (0 = Monday). */
export function todayIndex(now = new Date()): DayIndex {
  return ((now.getDay() + 6) % 7) as DayIndex;
}

export function emptySlots(): Record<DayIndex, number[]> {
  return { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
}

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Los_Angeles";
  } catch {
    return "America/Los_Angeles";
  }
}

/** Time zones offered in the picker. The device's own zone is added if missing. */
export const COMMON_TIME_ZONES: { id: string; label: string }[] = [
  { id: "Pacific/Honolulu", label: "Hawaii (HT)" },
  { id: "America/Anchorage", label: "Alaska (AKT)" },
  { id: "America/Los_Angeles", label: "Pacific (PT)" },
  { id: "America/Denver", label: "Mountain (MT)" },
  { id: "America/Phoenix", label: "Arizona (MST)" },
  { id: "America/Chicago", label: "Central (CT)" },
  { id: "America/New_York", label: "Eastern (ET)" },
  { id: "Europe/London", label: "London (GMT/BST)" },
  { id: "Europe/Paris", label: "Central Europe (CET)" },
  { id: "Asia/Kolkata", label: "India (IST)" },
  { id: "Asia/Shanghai", label: "China (CST)" },
  { id: "Asia/Tokyo", label: "Japan (JST)" },
  { id: "Australia/Sydney", label: "Sydney (AET)" },
];

export function timeZoneLabel(id: string): string {
  return COMMON_TIME_ZONES.find((z) => z.id === id)?.label ?? id.replace(/_/g, " ");
}

/** "Wed 11/25 at 4 PM" for buddy requests. */
export function formatProposedAt(iso: string | null): string {
  if (!iso) return "a time that works for you both";
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const time = m === 0 ? `${h12} ${h < 12 ? "AM" : "PM"}` : `${h12}:${m.toString().padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  return `${time} on ${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}

/** "4 PM Thu 12/3" for compact request cards. */
export function formatMeetupShort(iso: string | null): string {
  if (!iso) return "Time to be decided";
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const ampm = h < 12 ? "AM" : "PM";
  const time = m === 0 ? `${h12} ${ampm}` : `${h12}:${m.toString().padStart(2, "0")} ${ampm}`;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
  return `${time} ${day} ${d.getMonth() + 1}/${d.getDate()}`;
}

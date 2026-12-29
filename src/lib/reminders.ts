const pad = (n: number) => String(n).padStart(2, "0");
const stamp = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;

/** A calendar file, so reminders arrive even while the app is closed. Times are the device's local time. */
export function buildReminderCalendar(weekday: number, time: string, from = new Date()): string {
  const [hour = 18, minute = 0] = time.split(":").map(Number);
  const weekly = new Date(from.getFullYear(), from.getMonth(), from.getDate(), hour, minute);
  weekly.setDate(weekly.getDate() + ((weekday - weekly.getDay() + 7) % 7));
  const monthly = new Date(from.getFullYear(), from.getMonth() + 1, 1, hour, minute);
  const event = (uid: string, start: Date, rule: string, title: string) => [
    "BEGIN:VEVENT", `UID:${uid}@project365`, `DTSTAMP:${stamp(from)}`, `DTSTART:${stamp(start)}`, "DURATION:PT15M", `RRULE:${rule}`, `SUMMARY:${title}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT",
  ];
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Project 365//EN",
    ...event("weekly", weekly, `FREQ=WEEKLY;BYDAY=${DAYS[weekday] ?? "SU"}`, "Project 365: a gentle weekly look back"),
    ...event("monthly", monthly, "FREQ=MONTHLY;BYMONTHDAY=1", "Project 365: a new month, choose your focus"),
    "END:VCALENDAR", "",
  ].join("\r\n");
}

export function downloadFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

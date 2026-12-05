export const eventTimeZone = "Europe/Rome";

const romeDateTime = new Intl.DateTimeFormat("sv-SE", {
  timeZone: eventTimeZone,
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

export function romeDate(now: number) {
  return romeDateTime.format(now).slice(0, 10);
}

export function safeDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : '';
}

export function safeTime(value: string) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : '';
}

function eventStart(date: string, time: string) {
  const wallTime = `${date} ${time}`;
  const utc = Date.parse(`${wallTime.replace(' ', 'T')}:00Z`);
  // Match the Rome wall clock across both CET and CEST. On the autumn clock change use the first occurrence.
  return [utc - 7200000, utc - 3600000].find(value => romeDateTime.format(value) === wallTime);
}

export function eventTiming(date: string, time: string, now: number) {
  if (!safeDate(date)) return { phase: 'unset' } as const;
  const today = romeDate(now);
  if (date < today) return { phase: 'past' } as const;
  const target = eventStart(date, safeTime(time) || '00:00');
  if (target === undefined) return { phase: 'unset' } as const;
  if (target <= now) return { phase: 'today' } as const;
  return { phase: 'future', remaining: target - now } as const;
}

function calendarText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, '\\$&');
}

function calendarTimestamp(value: number) {
  return new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
}

export function calendarFile(event: { date: string; time: string; names: string; place: string; slug: string }, now = Date.now()) {
  const date = safeDate(event.date);
  if (!date) return undefined;
  const time = safeTime(event.time);
  const startsAt = time && eventStart(date, time);
  if (time && typeof startsAt !== 'number') return undefined;
  const start = typeof startsAt === 'number'
    ? `DTSTART:${calendarTimestamp(startsAt)}`
    : `DTSTART;VALUE=DATE:${date.replace(/-/g, '')}`;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PelliniDigital//Invitation PRO//IT', 'BEGIN:VEVENT',
    `UID:${calendarText(`${event.slug}-${date}@invitation.pellinidigital.it`)}`, `DTSTAMP:${calendarTimestamp(now)}`, start,
    `SUMMARY:${calendarText(event.names)}`, `LOCATION:${calendarText(event.place)}`, 'END:VEVENT', 'END:VCALENDAR', ''
  ].join('\r\n');
}

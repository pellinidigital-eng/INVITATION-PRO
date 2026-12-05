import { safeDate } from "@/lib/event-time";

export type RsvpAnswer = {
  name: string;
  attending: boolean;
  adults: number;
  children: number;
  notes: string;
};
export type RsvpSettings = { enabled: boolean; deadline: string; invited?: number };
export const emptyRsvp: RsvpSettings = { enabled: false, deadline: "" };

export function parseRsvpSettings(input: unknown): RsvpSettings | null {
  const values = input as Partial<RsvpSettings> | null;
  if (typeof values?.enabled !== "boolean" || typeof values.deadline !== "string") return null;
  if (values.deadline && !safeDate(values.deadline)) return null;
  if (values.invited !== undefined && (!Number.isInteger(values.invited) || values.invited < 0 || values.invited > 10000)) return null;
  return { enabled: values.enabled, deadline: values.deadline, invited:values.invited };
}

export function acceptsResponses(settings: RsvpSettings, now = new Date()) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone:"Europe/Rome", year:"numeric", month:"2-digit", day:"2-digit" }).format(now);
  return settings.enabled && (!settings.deadline || settings.deadline >= today);
}

export function parseRsvpAnswer(input: unknown): RsvpAnswer | null {
  const answer = input as Partial<RsvpAnswer> | null;
  if (typeof answer?.name !== "string" || typeof answer.attending !== "boolean" || typeof answer.notes !== "string") return null;
  const name = answer.name.trim();
  const notes = answer.notes.trim();
  if (!name || name.length > 90 || notes.length > 240) return null;
  const { adults, children } = answer;
  if (typeof adults !== "number" || typeof children !== "number" ||
      ![adults,children].every(value => Number.isInteger(value) && value >= 0 && value <= 25) ||
      (answer.attending && adults + children === 0)) return null;
  return { name, notes, attending:answer.attending, adults:answer.attending ? adults : 0, children:answer.attending ? children : 0 };
}

export function rsvpCsv(answers: RsvpAnswer[]) {
  const quote = (value: string | number) => {
    const text = String(value).replace(/[\r\n]/g, " ");
    const safe = /^\s*[=+\-@]/.test(text) ? "'" + text : text;
    return '"' + safe.replace(/"/g, '""') + '"';
  };
  return "\uFEFFNome e cognome,Partecipazione,Adulti,Bambini,Note\r\n" + answers.map(answer =>
    [answer.name, answer.attending ? "Confermata" : "Rifiutata", answer.adults, answer.children, answer.notes].map(quote).join(",")
  ).join("\r\n");
}

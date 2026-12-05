import { blankInvitation, defaultInvitation, envelopeColorPattern, EventType, Invitation, invitationOpenings, openingSpeeds, palettes, smartCopy, templates } from "@/lib/invitation-data";

import { romeDate, safeDate, safeTime } from "@/lib/event-time";

import { normalizeBirthday } from "@/lib/birthday-themes";

const MAX_TEXT = 180;
const MAX_LONG_TEXT = 620;

export function cleanText(value: string, fallback = "", max = MAX_TEXT) {
  const compact = value.replace(/\s+/g, " ").trim();
  return (compact || fallback).slice(0, max);
}

export function cleanWhatsApp(value: string) {
  const compact = value.trim().replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(compact)) return "";
  const international = compact.replace(/^(?:\+|00)/, "");
  const explicitlyInternational = compact.startsWith("+") || compact.startsWith("00");
  const alreadyItalian = /^39(?:0|3)\d{7,10}$/.test(international);
  const national = /^(?:3\d{9}|0\d{5,10})$/.test(international);
  const normalized = explicitlyInternational || alreadyItalian ? international : national ? `39${international}` : international;
  return /^[1-9]\d{7,14}$/.test(normalized) ? normalized : "";
}

export function cleanSealMonogram(value: string) {
  const letters = value.normalize("NFC").match(/\p{L}/gu) ?? [];
  return Array.from(letters.join("").toLocaleUpperCase("it-IT")).slice(0, 3).join("");
}

export function normalizeInvitation(invitation: Invitation): Invitation {
  const eventType = smartCopy[invitation.eventType] ? invitation.eventType : defaultInvitation.eventType;
  const template = templates.some((item) => item.id === invitation.template) ? invitation.template : defaultInvitation.template;
  const palette = palettes[invitation.palette as keyof typeof palettes] ? invitation.palette : defaultInvitation.palette;

  return {
    ...blankInvitation,
    ...invitation,
    ...normalizeBirthday(invitation),
    eventType: eventType as EventType,
    template,
    palette,
    names: cleanText(invitation.names, "", 86),
    story: typeof invitation.story === "string" ? invitation.story.trim().slice(0, 360) : undefined,
    opening: invitation.opening && Object.hasOwn(invitationOpenings, invitation.opening) ? invitation.opening : "direct",
    envelopeColor: typeof invitation.envelopeColor === "string" && envelopeColorPattern.test(invitation.envelopeColor) ? invitation.envelopeColor : undefined,
    sealMonogram: typeof invitation.sealMonogram === "string" ? cleanSealMonogram(invitation.sealMonogram) || undefined : undefined,
    sealColor: typeof invitation.sealColor === "string" && envelopeColorPattern.test(invitation.sealColor) ? invitation.sealColor : undefined,
    openingSpeed: invitation.openingSpeed && Object.hasOwn(openingSpeeds, invitation.openingSpeed) ? invitation.openingSpeed : undefined,
    date: safeDate(invitation.date),
    time: safeTime(invitation.time),
    place: cleanText(invitation.place, "", 120),
    description: cleanText(invitation.description, "", MAX_LONG_TEXT),
    dressCode: cleanText(invitation.dressCode, "", 72),
    whatsapp: cleanWhatsApp(invitation.whatsapp),
    font: cleanText(invitation.font, defaultInvitation.font, 40),
    style: cleanText(invitation.style, defaultInvitation.style, 40),
    tone: cleanText(invitation.tone, defaultInvitation.tone, 40),
    images: Array.isArray(invitation.images) ? invitation.images.slice(0, 6) : []
  };
}

export function invitationStatus(invitation: Invitation) {
  const missing = [
    ["nomi", invitation.names.trim()],
    ["data", invitation.date.trim()],
    ["luogo", invitation.place.trim()]
  ].filter(([, value]) => !value);

  const pastDate = invitation.date ? invitation.date < romeDate(Date.now()) : false;
  return {
    missing: missing.map(([label]) => label),
    pastDate
  };
}

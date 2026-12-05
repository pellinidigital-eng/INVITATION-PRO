import type { Metadata } from "next";
import { blankInvitation, EventType, Invitation, ProductPlan } from "@/lib/invitation-data";

export const shareCodePattern = /^[A-Za-z0-9_-]{16}$/;

export function publishedInviteCode(invitation: Invitation, plan: ProductPlan) {
  const link = invitation.publishedLink;
  const hasMedia = invitation.images.length > 0 || invitation.logo || invitation.video || invitation.themeArtwork || invitation.themeBadge || invitation.themeCharacter || (plan === "premium" && invitation.music);
  return link && (!hasMedia || link.mediaIncluded) && shareCodePattern.test(link.code) && link.plan === plan && link.payload === encodeInvitation(invitation)
    ? link.code : undefined;
}

const shareEventCopy = {
  matrimonio: { title: "Il matrimonio", phrase: "al matrimonio" },
  compleanno: { title: "Il compleanno", phrase: "al compleanno" },
  battesimo: { title: "Il battesimo", phrase: "al battesimo" },
  comunione: { title: "La Prima Comunione", phrase: "alla Prima Comunione" },
  cresima: { title: "La Cresima", phrase: "alla Cresima" },
  "baby-shower": { title: "Il baby shower", phrase: "al baby shower" },
  laurea: { title: "La festa di laurea", phrase: "alla festa di laurea" },
  anniversario: { title: "L’anniversario", phrase: "all’anniversario" },
  business: { title: "L’evento", phrase: "all’evento" }
} satisfies Record<EventType, { title: string; phrase: string }>;

export function invitationShareTitle(invitation: Invitation) {
  const event = shareEventCopy[invitation.eventType];
  const name = invitation.names.trim();
  return event && name ? `${event.title} di ${name}` : event?.title ?? "Invito digitale";
}

export function guestInvitationMetadata(invitation?: Invitation): Metadata {
  const title = invitation ? invitationShareTitle(invitation) : "Invito digitale";
  const brandedTitle = `${title} | PelliniDigital`;
  const description = "Apri l’invito digitale per scoprire i dettagli dell’evento.";
  return {
    title: { absolute: brandedTitle },
    description,
    robots: { index: false, follow: false },
    openGraph: { title: brandedTitle, description, siteName: "PelliniDigital", locale: "it_IT", type: "website" }
  };
}

export function invitationShareMessage(invitation: Invitation) {
  const phrase = shareEventCopy[invitation.eventType]?.phrase;
  const name = invitation.names.trim();
  return phrase && name ? `💌 Sei invitato ${phrase} di ${name}!` : "💌 Sei invitato!";
}

export function whatsappInviteLink(invitation: Invitation, url: string) {
  return `https://wa.me/?text=${encodeURIComponent(`${invitationShareMessage(invitation)}\n${url}`)}`;
}

export function emailInviteLink(invitation: Invitation, url: string) {
  const subject = encodeURIComponent(invitationShareTitle(invitation));
  const body = encodeURIComponent(`${invitationShareMessage(invitation)}\n${url}`);
  return `mailto:?subject=${subject}&body=${body}`;
}

const shareKeys: (keyof Invitation)[] = [
  "eventType",
  "template",
  "names",
  "date",
  "time",
  "place",
  "description",
  "story",
  "opening",
  "envelopeColor",
  "sealColor",
  "sealMonogram",
  "openingSpeed",
  "birthdayVariant", "themeRights", "birthdayTheme", "footballPalette", "birthdayAge", "balloonNumber", "balloonMode", "balloonMaterial", "balloonColor",
  "birthdayPrimary", "birthdaySecondary", "birthdayBackground", "birthdayBurst", "birthdayFrame", "birthdayDecoration",
  "birthdayCountdown", "birthdayButton", "birthdaySeparator", "birthdayFarewell", "birthdaySound",
  "dressCode",
  "whatsapp",
  "palette",
  "font",
  "style",
  "tone",
  "writingStyle",
  "rsvpDefault"
];

export function encodeInvitation(invitation: Invitation) {
  const compact = shareKeys.reduce<Record<string, string>>((acc, key) => {
    const value = invitation[key];
    if (typeof value === "string") acc[key] = value.slice(0, key === "description" || key === "story" ? 360 : key === "birthdayFarewell" ? 170 : 120);
    return acc;
  }, {});
  return btoa(unescape(encodeURIComponent(JSON.stringify(compact)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeInvitation(payload: string | null, fallback: Invitation = blankInvitation) {
  if (payload === null) return fallback;
  try {
    const decoded = JSON.parse(decodeURIComponent(escape(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))))) as Partial<Invitation>;
    if (!decoded || typeof decoded.names !== "string" || !decoded.names.trim()) return undefined;
    const fields = Object.fromEntries(shareKeys.flatMap((key) =>
      typeof decoded[key] === "string" ? [[key, decoded[key]]] : []
    ));
    return {
      ...fallback,
      ...fields,
      id: fallback.id,
      slug: fallback.slug,
      images: fallback.images ?? [],
      visits: fallback.visits ?? 0,
      createdAt: fallback.createdAt
    };
  } catch {
    return undefined;
  }
}

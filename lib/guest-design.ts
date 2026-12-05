import type { Invitation } from "@/lib/invitation-data";
import { getInvitationFont } from "@/lib/invitation-fonts";

import { resolveBirthday } from "@/lib/birthday-themes";

const ceremonyFont = "Great Vibes";
const designByEvent = {
  matrimonio: { label: "Partecipazione di nozze", ornament: "❦", motif: "botanical", font: ceremonyFont, farewell: "Grazie per essere parte della nostra storia." },
  compleanno: { label: "Una festa di compleanno", ornament: "✦", motif: "confetti", font: "Dancing Script", farewell: "Grazie per festeggiare con me!" },
  battesimo: { label: "Celebrazione del battesimo", ornament: "✦", motif: "baptism-water", font: "Cormorant Garamond", farewell: "Grazie per condividere questa gioia con noi." },
  comunione: { label: "Prima Comunione", ornament: "✧", motif: "communion-wheat", font: "Cormorant Garamond", farewell: "Grazie per esserci in questo giorno speciale." },
  cresima: { label: "Cresima", ornament: "✦", motif: "confirmation-light", font: "Cormorant Garamond", farewell: "Grazie per esserci in questo giorno speciale." },
  "baby-shower": { label: "Baby shower", ornament: "☾", motif: "starlight", font: "Caveat", farewell: "Grazie per accompagnarci in questa dolce attesa." },
  laurea: { label: "Festa di laurea", ornament: "✦", motif: "geometric", font: "Playfair Display", farewell: "Grazie per aver fatto parte di questo percorso." },
  anniversario: { label: "Festa di anniversario", ornament: "❧", motif: "botanical", font: ceremonyFont, farewell: "Grazie per celebrare con noi un altro capitolo della nostra storia." },
  business: { label: "Invito all’evento", ornament: "◆", motif: "geometric", font: "Modern grotesk", farewell: "Grazie, saremo lieti di accogliervi." }
} satisfies Record<Invitation["eventType"], { label: string; ornament: string; motif: string; font: string; farewell: string }>;

const reveal = { label: "Gender reveal", ornament: "✦", motif: "gender-reveal", font: "Caveat", farewell: "Grazie per aver condiviso con noi la sorpresa!" };

export function guestDesign(invitation: Pick<Invitation, "eventType" | "template">) {
  return invitation.eventType === "baby-shower" && invitation.template === "mongolfiera-rosa-celeste"
    ? reveal : designByEvent[invitation.eventType] ?? designByEvent.matrimonio;
}

export function guestHeadlineFont(invitation: Pick<Invitation, "eventType" | "template" | "font" | "birthdayTheme">) {
  if (invitation.font !== "Coordinato all’evento") return getInvitationFont(invitation.font);
  return getInvitationFont(invitation.eventType === "compleanno" && invitation.birthdayTheme ? resolveBirthday(invitation).font : guestDesign(invitation).font);
}

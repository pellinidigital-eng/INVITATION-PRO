import { guestRsvp, saveRsvpAnswer } from "@/lib/rsvp-store";
import { rsvpBody, rsvpJson } from "@/lib/rsvp-http";
import { parseRsvpAnswer } from "@/lib/rsvp-values";
import { shareCodePattern } from "@/lib/share";

export async function POST(request: Request, { params }: { params:{ code:string } }) {
  const { code } = params;
  if (!shareCodePattern.test(code)) return rsvpJson({ error:"Invito non trovato." },404);
  const input = await rsvpBody(request);
  if (!input || typeof input.key !== "string" || !/^[a-f0-9]{48}$/.test(input.key) || input.website)
    return rsvpJson({ error:"Richiesta non valida." },422);
  try {
    if (input.action === "load") {
      const answer = await guestRsvp(code,input.key);
      return answer ? rsvpJson({ answer }) : rsvpJson({ error:"Risposta non disponibile." },404);
    }
    const answer = parseRsvpAnswer(input.answer);
    if (input.action !== "save" || !answer) return rsvpJson({ error:"Controlla i dati della risposta." },422);
    const outcome = await saveRsvpAnswer(code,input.key,answer);
    if (outcome === "closed") return rsvpJson({ error:"Le risposte sono chiuse." },409);
    if (outcome !== "ok") return rsvpJson({ error:"Impossibile salvare ora. Riprova o contatta l’organizzatore." },503);
    return rsvpJson({ saved:true });
  } catch {
    return rsvpJson({ error:"Il servizio risposte è temporaneamente indisponibile." },503);
  }
}

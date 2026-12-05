import { cookies } from "next/headers";
import { ACCESS_COOKIE_NAME, verifySessionCookie } from "@/lib/protected-access";
import { ownsPublishedInvitation } from "@/lib/published-invitation";
import { configureRsvp, organizerRsvp } from "@/lib/rsvp-store";
import { rsvpBody, rsvpJson } from "@/lib/rsvp-http";
import { parseRsvpSettings } from "@/lib/rsvp-values";

export async function GET(_request: Request, { params }: { params:{ code:string } }) {
  return handle(params.code);
}

export async function PUT(request: Request, { params }: { params:{ code:string } }) {
  return handle(params.code,request);
}

async function handle(code: string, request?: Request) {
  const cookie = cookies().get(ACCESS_COOKIE_NAME)?.value;
  const session = cookie && await verifySessionCookie(cookie);
  if (!session || !session.ok) return rsvpJson({ error:"Accedi allo Studio per gestire le risposte." },401);
  try {
    if (!await ownsPublishedInvitation(code,session.value.sub))
      return rsvpJson({ error:"Invito non disponibile per questo account. Per i vecchi link genera un nuovo invito." },404);
    if (request) {
      const input = await rsvpBody(request);
      const settings = parseRsvpSettings(input?.settings);
      if (!settings) return rsvpJson({ error:"Impostazioni non valide." },422);
      if (await configureRsvp(code,settings,input.erase === true) !== "ok")
        return rsvpJson({ error:"Riprova tra poco." },503);
    }
    return rsvpJson(await organizerRsvp(code));
  } catch {
    return rsvpJson({ error:"Il servizio risposte è temporaneamente indisponibile." },503);
  }
}

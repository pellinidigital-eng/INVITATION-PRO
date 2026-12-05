import { BlobPreconditionFailedError, put } from "@vercel/blob";
import { createHash } from "node:crypto";
import { readPrivateBlob } from "@/lib/private-blob";
import { acceptsResponses, emptyRsvp, type RsvpAnswer, type RsvpSettings } from "@/lib/rsvp-values";
import { publishedRsvpDefault } from "@/lib/published-invitation";
import { shareCodePattern } from "@/lib/share";

type RsvpRecord = { settings: RsvpSettings; answers: Record<string, RsvpAnswer> };
type StoredRsvp = { record: RsvpRecord; etag?: string };
type WriteResult = "ok" | "closed" | "full" | "busy";
const path = (code: string) => `rsvp/v1/${code}.json`;
const answerKey = (secret: string) => createHash("sha256").update(secret).digest("hex");

async function read(code: string): Promise<StoredRsvp> {
  if (!shareCodePattern.test(code)) throw new Error("Invalid invitation code");
  const result = await readPrivateBlob(path(code),false);
  return result?.statusCode === 200
    ? { record:await new Response(result.stream).json() as RsvpRecord, etag:result.blob.etag }
    : { record:{ settings: { ...emptyRsvp, enabled: await publishedRsvpDefault(code) }, answers:{} } };
}

async function change(code: string, callback: (record: RsvpRecord) => WriteResult) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { record, etag } = await read(code);
    const status = callback(record);
    if (status !== "ok") return status;
    try {
      await put(path(code), JSON.stringify(record), {
        access:"private", addRandomSuffix:false, contentType:"application/json",
        ...(etag ? { ifMatch:etag } : { allowOverwrite:false })
      });
      return status;
    } catch (error) {
      // A parallel write or the initial creation may have won the race.
      if (!(error instanceof BlobPreconditionFailedError) && !(error instanceof Error && error.message.includes("already exists"))) throw error;
    }
  }
  return "busy";
}

export async function publishedRsvp(code: string) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  try {
    const { record } = await read(code);
    return record.settings.enabled ? record.settings : null;
  } catch {
    return null;
  }
}

export async function organizerRsvp(code: string) {
  const { record } = await read(code);
  return { settings:record.settings, answers:Object.values(record.answers) };
}

export function configureRsvp(code: string, settings: RsvpSettings, erase = false) {
  return change(code, record => {
    record.settings = settings;
    if (erase) record.answers = {};
    return "ok";
  });
}

export async function guestRsvp(code: string, secret: string) {
  const { record } = await read(code);
  return acceptsResponses(record.settings) ? record.answers[answerKey(secret)] ?? null : null;
}

export function saveRsvpAnswer(code: string, secret: string, answer: RsvpAnswer) {
  const key = answerKey(secret);
  return change(code, record => {
    if (!acceptsResponses(record.settings)) return "closed";
    if (!record.answers[key] && Object.keys(record.answers).length >= 300) return "full";
    record.answers[key] = answer;
    return "ok";
  });
}

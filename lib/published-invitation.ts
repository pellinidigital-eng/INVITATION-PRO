import { put } from "@vercel/blob";
import { randomBytes } from "node:crypto";
import { cache } from "react";
import type { ProductPlan } from "@/lib/invitation-data";
import { readPrivateBlob } from "@/lib/private-blob";
import { normalizeInvitation } from "@/lib/invitation-utils";
import { decodeInvitation, encodeInvitation, shareCodePattern } from "@/lib/share";
import { decodeSharedMedia, sharedMediaKind } from "@/lib/shared-media";

type PublishedRecord = { payload: string; plan: ProductPlan; media?: Record<string, string>; owner?: string; rsvpDefaultEnabled?: boolean };
const blobPath = (code: string) => `invitations/v1/${code}.json`;

export function createPublishedRecord(payload: string, plan: ProductPlan, media: Record<string, string>): PublishedRecord | null {
  const decoded = decodeInvitation(payload);
  return decoded ? { payload: encodeInvitation(normalizeInvitation(decoded)), plan, media } : null;
}

export async function publishInvitation(payload: string, plan: ProductPlan, media: Record<string, string>, owner?: string) {
  const record = createPublishedRecord(payload, plan, media);
  if (!record) return null;
  const code = randomBytes(12).toString("base64url");
  await put(blobPath(code), JSON.stringify({ ...record, owner, rsvpDefaultEnabled: owner ? decodeInvitation(record.payload)?.rsvpDefault !== "off" : undefined }), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false
  });
  return code;
}

const getPublishedRecord = cache(async (code: string) => {
  if (!shareCodePattern.test(code) || !process.env.BLOB_READ_WRITE_TOKEN) return null;
  const result = await readPrivateBlob(blobPath(code));
  if (result?.statusCode !== 200) return null;
  return await new Response(result.stream).json() as PublishedRecord;
});

export async function publishedRsvpDefault(code: string) {
  return (await getPublishedRecord(code))?.rsvpDefaultEnabled === true;
}

export function resolvePublishedInvitation(record: PublishedRecord, code: string) {
  const decoded = decodeInvitation(record.payload);
  if (!decoded || (record.plan !== "free" && record.plan !== "premium")) return null;
  const media = record.media ?? {};
  const customTheme = record.plan === "premium" && decoded.eventType === "compleanno" && decoded.themeRights === "confirmed";
  const url = (key: string) => `/media/${code}/${key}`;
  return {
    invitation: normalizeInvitation({
      ...decoded,
      slug: code,
      images: Object.keys(media).filter((key) => /^image-[0-5]$/.test(key)).sort().map(url),
      themeArtwork: customTheme && media["theme-art"] ? url("theme-art") : undefined,
      themeBadge: customTheme && media["theme-badge"] ? url("theme-badge") : undefined,
      themeCharacter: customTheme && media["theme-character"] ? url("theme-character") : undefined,
      logo: media.logo ? url("logo") : undefined,
      video: media.video ? url("video") : undefined,
      music: record.plan === "premium" && media.music ? url("music") : undefined
    }),
    plan: record.plan
  };
}

export const getPublishedInvitation = cache(async (code: string) => {
  const record = await getPublishedRecord(code);
  return record ? resolvePublishedInvitation(record, code) : null;
});

export async function getPublishedMedia(code: string, key: string) {
  const kind = sharedMediaKind(key);
  if (!kind) return null;
  const record = await getPublishedRecord(code);
  if (!record || (key === "music" && record.plan !== "premium")) return null;
  if (key === "theme-art" || key === "theme-badge" || key === "theme-character") {
    const decoded = decodeInvitation(record.payload);
    if (record.plan !== "premium" || decoded?.eventType !== "compleanno" || decoded.themeRights !== "confirmed") return null;
  }
  return decodeSharedMedia(record.media?.[key], kind);
}

export async function ownsPublishedInvitation(code: string, owner: string) {
  const record = await getPublishedRecord(code);
  return Boolean(record?.owner && record.owner === owner);
}

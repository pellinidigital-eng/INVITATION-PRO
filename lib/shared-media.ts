export const maxShareBytes = 3_800_000;
export const maxMediaBytes = 2_700_000;

export type SharedMediaInput = { images?: string[]; logo?: string; video?: string; music?: string; themeArtwork?: string; themeBadge?: string; themeCharacter?: string };
type MediaKind = "image" | "audio" | "video";

const formats: Record<string, { kind: MediaKind; signature: (data: Uint8Array) => boolean }> = {
  "image/jpeg": { kind: "image", signature: (data) => data[0] === 255 && data[1] === 216 && data[2] === 255 },
  "image/png": { kind: "image", signature: (data) => data[0] === 137 && text(data, 1, 4) === "PNG" && data[4] === 13 && data[5] === 10 && data[6] === 26 && data[7] === 10 },
  "image/webp": { kind: "image", signature: (data) => text(data, 0, 4) === "RIFF" && text(data, 8, 12) === "WEBP" },
  "audio/mpeg": { kind: "audio", signature: (data) => text(data, 0, 3) === "ID3" || (data[0] === 255 && (data[1] & 224) === 224) },
  "audio/mp4": { kind: "audio", signature: (data) => text(data, 4, 8) === "ftyp" },
  "audio/x-m4a": { kind: "audio", signature: (data) => text(data, 4, 8) === "ftyp" },
  "video/mp4": { kind: "video", signature: (data) => text(data, 4, 8) === "ftyp" },
  "video/webm": { kind: "video", signature: (data) => data[0] === 26 && data[1] === 69 && data[2] === 223 && data[3] === 163 }
};

function text(data: Uint8Array, from: number, to: number) {
  return String.fromCharCode(...data.slice(from, to));
}

export function decodeSharedMedia(value: unknown, kind: MediaKind) {
  if (typeof value !== "string" || value.length > maxShareBytes) return null;
  const match = /^data:([a-z0-9/+.-]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return null;
  const [, mime, content] = match;
  const format = Object.prototype.hasOwnProperty.call(formats, mime) ? formats[mime] : undefined;
  if (!format || format.kind !== kind || content.length % 4 !== 0) return null;
  try {
    const bytes = Uint8Array.from(atob(content), (character) => character.charCodeAt(0));
    return bytes.length <= maxMediaBytes && format.signature(bytes) ? { mime: mime === "audio/x-m4a" ? "audio/mp4" : mime, bytes } : null;
  } catch {
    return null;
  }
}

export function validateSharedMedia(input: unknown, includeMusic: boolean, includeTheme = false) {
  if (input === undefined) return {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const values = input as Record<string, unknown>;
  if (Object.keys(values).some((key) => !["images", "logo", "video", "music", "themeArtwork", "themeBadge", "themeCharacter"].includes(key))) return null;
  const images = values.images ?? [];
  if (!Array.isArray(images) || images.length > 6) return null;
  if (!includeMusic && values.music !== undefined) return null;
  if (!includeTheme && (values.themeArtwork !== undefined || values.themeBadge !== undefined || values.themeCharacter !== undefined)) return null;

  const media: Record<string, string> = {};
  let total = 0;
  const entries = [
    ...images.map((image, index) => [`image-${index}`, image, "image"] as const),
    ["logo", values.logo, "image"],
    ["video", values.video, "video"],
    ["music", values.music, "audio"],
    ["theme-art", values.themeArtwork, "image"],
    ["theme-badge", values.themeBadge, "image"],
    ["theme-character", values.themeCharacter, "image"]
  ] as const;
  for (const [key, value, kind] of entries) {
    if (value === undefined) continue;
    const decoded = decodeSharedMedia(value, kind);
    if (!decoded || typeof value !== "string") return null;
    total += decoded.bytes.length;
    if (total > maxMediaBytes) return null;
    media[key] = value;
  }
  return media;
}

export function sharedMediaKind(key: string) {
  if (/^image-[0-5]$/.test(key) || key === "logo" || key === "theme-art" || key === "theme-badge" || key === "theme-character") return "image";
  if (key === "video") return "video";
  if (key === "music") return "audio";
  return null;
}

export function mediaResponse(media: { mime: string; bytes: Uint8Array }, range: string | null) {
  const size = media.bytes.length;
  const headers = new Headers({
    "Content-Type": media.mime,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cache-Control": "private, max-age=300",
    "Referrer-Policy": "no-referrer",
    "Accept-Ranges": "bytes"
  });
  let start = 0;
  let end = size - 1;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match?.[1]) {
      start = Number(match[1]);
      if (match[2]) end = Math.min(end, Number(match[2]));
    } else if (match?.[2]) {
      start = Math.max(0, size - Number(match[2]));
    } else {
      start = size;
    }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) {
      headers.set("Content-Range", `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  return new Response(new Uint8Array(media.bytes.slice(start, end + 1)), { status: range ? 206 : 200, headers });
}

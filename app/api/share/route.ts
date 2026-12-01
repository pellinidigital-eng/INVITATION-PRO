import { publishInvitation } from "@/lib/published-invitation";
import { maxShareBytes, validateSharedMedia } from "@/lib/shared-media";

async function readShareBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let length = 0;
  let body = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return body + decoder.decode();
    length += value.byteLength;
    if (length > maxShareBytes) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
}

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return Response.json({ error: "Formato non valido" }, { status: 415 });
  }
  if (Number(request.headers.get("content-length")) > maxShareBytes) {
    return Response.json({ error: "Invito troppo lungo" }, { status: 413 });
  }
  let input;
  try {
    const body = await readShareBody(request);
    if (body === null) return Response.json({ error: "Invito troppo lungo" }, { status: 413 });
    input = JSON.parse(body);
  } catch {
    return Response.json({ error: "Invito non valido" }, { status: 400 });
  }
  if (typeof input?.payload !== "string" || input.payload.length > 12_000 ||
      !/^[A-Za-z0-9_-]+$/.test(input.payload) || (input.plan !== "free" && input.plan !== "premium")) {
    return Response.json({ error: "Invito non valido" }, { status: 400 });
  }
  const media = validateSharedMedia(input.media, input.plan === "premium");
  if (!media) {
    return Response.json({ error: "File non supportati o troppo grandi" }, { status: 422 });
  }
  try {
    const code = await publishInvitation(input.payload, input.plan, media);
    return code
      ? Response.json({ code }, { status: 201 })
      : Response.json({ error: "Invito non valido" }, { status: 400 });
  } catch {
    return Response.json({ error: "Link breve temporaneamente non disponibile" }, { status: 503 });
  }
}

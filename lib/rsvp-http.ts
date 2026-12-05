export function rsvpJson(value: unknown, status = 200) {
  return Response.json(value, { status, headers:{ "Cache-Control":"no-store", "X-Robots-Tag":"noindex" } });
}

export async function rsvpBody(request: Request) {
  if (request.headers.get("content-type")?.split(";",1)[0].trim().toLowerCase() !== "application/json") return null;
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const url = new URL(origin);
      const host = request.headers.get("host") ?? new URL(request.url).host;
      if (url.origin !== origin || !["http:","https:"].includes(url.protocol) || url.host !== host) return null;
    } catch {
      return null;
    }
  }
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let length = 0;
  let body = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 4096) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value,{ stream:true });
  }
  try {
    const value = JSON.parse(body + decoder.decode());
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

import { getPublishedMedia } from "@/lib/published-invitation";
import { mediaResponse } from "@/lib/shared-media";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: { code: string; key: string } }) {
  try {
    const media = await getPublishedMedia(params.code, params.key);
    return media ? mediaResponse(media, request.headers.get("range")) : new Response(null, { status: 404 });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

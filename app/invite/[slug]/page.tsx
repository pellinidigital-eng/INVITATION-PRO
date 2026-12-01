import { cookies } from "next/headers";
import { ACCESS_COOKIE_NAME, verifySessionCookie } from "@/lib/protected-access";
import { decodeInvitation, guestInvitationMetadata } from "@/lib/share";
import { InvitePage } from "@/components/InvitePage";

type Props = {
  params: { slug: string };
  searchParams: { editor?: string | string[]; d?: string | string[] };
};

export function generateMetadata({ searchParams }: Props) {
  const payload = searchParams.d;
  const invitation = typeof payload === "string" && payload.length <= 12000 ? decodeInvitation(payload) : undefined;
  return guestInvitationMetadata(invitation);
}

export default async function Page({ params, searchParams }: Props) {
  const cookie = searchParams.editor === "1" ? cookies().get(ACCESS_COOKIE_NAME)?.value : undefined;
  const canEdit = cookie ? (await verifySessionCookie(cookie)).ok : false;
  return <InvitePage slug={params.slug} canEdit={canEdit} />;
}


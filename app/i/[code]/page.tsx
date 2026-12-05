import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitePage } from "@/components/InvitePage";
import { getPublishedInvitation } from "@/lib/published-invitation";
import { publishedRsvp } from "@/lib/rsvp-store";
import { guestInvitationMetadata } from "@/lib/share";

export const dynamic = "force-dynamic";

type Props = { params: { code: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const shared = await getPublishedInvitation(params.code);
  if (!shared) notFound();
  return guestInvitationMetadata(shared.invitation);
}

export default async function Page({ params }: Props) {
  const shared = await getPublishedInvitation(params.code);
  if (!shared) notFound();
  const rsvp = await publishedRsvp(params.code);
  return <InvitePage slug={params.code} published={shared} rsvp={rsvp ?? undefined} />;
}

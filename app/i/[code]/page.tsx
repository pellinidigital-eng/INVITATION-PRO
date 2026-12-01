import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitePage } from "@/components/InvitePage";
import { getPublishedInvitation } from "@/lib/published-invitation";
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
  return <InvitePage slug={params.code} published={shared} />;
}

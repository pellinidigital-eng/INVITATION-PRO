import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitePage } from "@/components/InvitePage";
import { demoInvitations } from "@/lib/invitation-data";

export const metadata: Metadata = {
  title: "Demo invito digitale",
  description: "Scopri come gli ospiti ricevono e aprono un invito digitale PelliniDigital.",
  robots: { index: false, follow: false }
};

const photoDemo = "mario-giulia-foto";

export function generateStaticParams() {
  return [...demoInvitations.map(({ slug }) => ({ slug })), { slug: photoDemo }];
}

export default function Page({ params }: { params: { slug: string } }) {
  const withPhotos = params.slug === photoDemo;
  const demo = demoInvitations.find(({ slug }) => slug === (withPhotos ? "mario-giulia" : params.slug));
  if (!demo) notFound();

  const invitation = {
    ...demo,
    slug: params.slug,
    font: "Coordinato all’evento",
    images: withPhotos ? ["/demo/villa-garden.webp", "/demo/villa-detail.webp"] : [],
    whatsapp: ""
  };

  return <InvitePage slug={invitation.slug} published={{ invitation, plan: "premium" }} />;
}
